"""
游戏美术资产规范化工具（基于 Pillow）：
1. 从图像外边界进行 BFS 漫水填充扣除纯白/浅灰背景，完整保留物体内部眼白与高光；
2. 对轮廓半透明过渡像素执行去白晕（defringe）与柔和抗锯齿羽化；
3. 紧密裁剪（保留 padding）并以 LANCZOS 重采样至规范目标尺寸，保存为真 RGBA 透明 PNG。
"""

import argparse
from collections import deque
from pathlib import Path
from PIL import Image


def remove_outer_white_matte(img: Image.Image, white_thresh: int = 236, soft_band: int = 24) -> Image.Image:
    rgba = img.convert("RGBA")
    w, h = rgba.size
    px = rgba.load()

    def is_bg_candidate(r: int, g: int, b: int) -> bool:
        lum = (r + g + b) / 3.0
        spread = max(r, g, b) - min(r, g, b)
        return lum >= white_thresh - soft_band and spread <= 22

    # 1. 四周边缘 BFS 标记外围背景连通域（绝不误伤闭合轮廓内部的眼白/高光）
    visited = bytearray(w * h)
    q = deque()

    for x in range(w):
        for y in (0, h - 1):
            r, g, b, _ = px[x, y]
            if is_bg_candidate(r, g, b):
                idx = y * w + x
                visited[idx] = 1
                q.append((x, y))
    for y in range(1, h - 1):
        for x in (0, w - 1):
            r, g, b, _ = px[x, y]
            if is_bg_candidate(r, g, b):
                idx = y * w + x
                visited[idx] = 1
                q.append((x, y))

    while q:
        cx, cy = q.popleft()
        for nx, ny in ((cx - 1, cy), (cx + 1, cy), (cx, cy - 1), (cx, cy + 1)):
            if 0 <= nx < w and 0 <= ny < h:
                nidx = ny * w + nx
                if not visited[nidx]:
                    r, g, b, _ = px[nx, ny]
                    if is_bg_candidate(r, g, b):
                        visited[nidx] = 1
                        q.append((nx, ny))

    # 2. 对连通背景像素置透明；对紧邻背景边缘的半白过渡像素做柔化去白晕
    for y in range(h):
        for x in range(w):
            idx = y * w + x
            if visited[idx]:
                r, g, b, _ = px[x, y]
                lum = (r + g + b) / 3.0
                if lum >= white_thresh:
                    px[x, y] = (0, 0, 0, 0)
                else:
                    # 半透明边缘去白边：压缩亮度并计算过渡 alpha
                    alpha_f = max(0.0, min(1.0, (white_thresh - lum) / max(1, soft_band)))
                    # 防止白色反污染，按 alpha_f 恢复边缘深色
                    a = int(round(alpha_f * 255))
                    px[x, y] = (int(r * 0.45), int(g * 0.45), int(b * 0.45), a)

    # 3. 二次清理孤立半透明白边毛刺：若像素紧邻完全透明背景且亮度极高，进一步去晕
    out = rgba.copy()
    opx = out.load()
    for y in range(1, h - 1):
        for x in range(1, w - 1):
            r, g, b, a = px[x, y]
            if a == 0:
                continue
            touches_transparent = (
                px[x - 1, y][3] == 0
                or px[x + 1, y][3] == 0
                or px[x, y - 1][3] == 0
                or px[x, y + 1][3] == 0
            )
            if touches_transparent:
                lum = (r + g + b) / 3.0
                spread = max(r, g, b) - min(r, g, b)
                if lum > 175 and spread < 26:
                    opx[x, y] = (int(r * 0.35), int(g * 0.35), int(b * 0.35), int(a * 0.35))
    return out


def normalize_sprite(
    src_path: Path,
    dst_path: Path,
    size: tuple[int, int],
    cutout: bool = True,
    padding: int = 6,
    fit_mode: str = "contain",
    white_thresh: int = 236,
) -> None:
    img = Image.open(src_path)
    if cutout:
        img = remove_outer_white_matte(img, white_thresh=white_thresh)
        bbox = img.getbbox()
        if bbox:
            img = img.crop(bbox)
    else:
        img = img.convert("RGBA")

    tw, th = size
    dst_path.parent.mkdir(parents=True, exist_ok=True)

    if fit_mode == "cover":
        scale = max(tw / img.width, th / img.height)
        nw, nh = int(round(img.width * scale)), int(round(img.height * scale))
        resized = img.resize((nw, nh), Image.Resampling.LANCZOS)
        left = (nw - tw) // 2
        top = (nh - th) // 2
        canvas = resized.crop((left, top, left + tw, top + th))
    elif fit_mode == "stretch":
        canvas = img.resize((tw, th), Image.Resampling.LANCZOS)
    else:
        inner_w = max(1, tw - padding * 2)
        inner_h = max(1, th - padding * 2)
        scale = min(inner_w / img.width, inner_h / img.height)
        nw, nh = max(1, int(round(img.width * scale))), max(1, int(round(img.height * scale)))
        resized = img.resize((nw, nh), Image.Resampling.LANCZOS)
        canvas = Image.new("RGBA", (tw, th), (0, 0, 0, 0))
        ox = (tw - nw) // 2
        oy = (th - nh) // 2
        canvas.paste(resized, (ox, oy), resized)

    canvas.save(dst_path, "PNG")
    print(f"Saved normalized asset: {dst_path} ({tw}x{th})")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("src", type=Path)
    parser.add_argument("dst", type=Path)
    parser.add_argument("--width", type=int, required=True)
    parser.add_argument("--height", type=int, required=True)
    parser.add_argument("--no-cutout", action="store_true")
    parser.add_argument("--padding", type=int, default=6)
    parser.add_argument("--fit", choices=["contain", "cover", "stretch"], default="contain")
    parser.add_argument("--white-thresh", type=int, default=236)
    args = parser.parse_args()

    normalize_sprite(
        args.src,
        args.dst,
        (args.width, args.height),
        cutout=not args.no_cutout,
        padding=args.padding,
        fit_mode=args.fit,
        white_thresh=args.white_thresh,
    )


if __name__ == "__main__":
    main()
