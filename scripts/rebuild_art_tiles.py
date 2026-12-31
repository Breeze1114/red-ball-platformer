"""
草原主题（meadow）美术资产规范化与无缝平铺处理脚本（对应 docs/VISUAL_OVERHAUL.md 第 6 节）：
- bg-far.webp:       2048x1024 不透明 RGB WebP，水平首尾无缝，<= 400KB
- bg-mid.webp:       2048x768  带透明 RGBA WebP，水平无缝，上空与下半部分透明，<= 400KB
- terrain-cap.webp:  1024x128  带透明 RGBA WebP，水平无缝，草簇向上伸出，<= 400KB
- terrain-body.webp: 512x512   不透明 RGB WebP，四方向无缝，<= 400KB

同时在 scratch 目录输出 3x1 / 3x3 无缝平铺验收图以便人工目检接缝。
"""

import math
import os
from collections import deque
from pathlib import Path
from PIL import Image, ImageEnhance, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "assets" / "art" / "meadow"
SCRATCH_VERIFY = Path(os.environ.get("TILE_VERIFY_DIR", str(ROOT / ".tmp" / "tile-verify")))

RAW_DIR = Path(os.environ.get("MEADOW_RAW_DIR", str(ROOT / "assets" / "art" / "_raw" / "meadow-refs")))
BG_FAR_SRC = RAW_DIR / "bg-far.png"
BG_MID_SRC = RAW_DIR / "bg-mid.png"
TERRAIN_BODY_SRC = RAW_DIR / "terrain-body.png"
TERRAIN_CAP_SRC = ROOT / "assets" / "art" / "_raw" / "meadow" / "terrain-cap-gemini.png"


def lerp_rgba_premul(p0, p1, t: float):
    """预乘 Alpha 交叉混合，避免半透明区域出现黑边或脏边"""
    inv = 1.0 - t
    a0 = p0[3] / 255.0
    a1 = p1[3] / 255.0
    a = a0 * inv + a1 * t
    if a <= 1e-4:
        return (0, 0, 0, 0)
    r = (p0[0] * a0 * inv + p1[0] * a1 * t) / a
    g = (p0[1] * a0 * inv + p1[1] * a1 * t) / a
    b = (p0[2] * a0 * inv + p1[2] * a1 * t) / a
    return (
        max(0, min(255, int(round(r)))),
        max(0, min(255, int(round(g)))),
        max(0, min(255, int(round(b)))),
        max(0, min(255, int(round(a * 255)))),
    )


def horizontal_crossfade_loop(img: Image.Image, blend_w: int) -> Image.Image:
    rgba = img.convert("RGBA")
    w, h = rgba.size
    out_w = w - blend_w
    assert out_w > blend_w
    src = rgba.load()
    out = Image.new("RGBA", (out_w, h))
    dst = out.load()
    for x in range(out_w):
        if x < blend_w:
            t = (x + 0.5) / blend_w
            alpha = 0.5 * (1.0 - math.cos(math.pi * t))
            for y in range(h):
                dst[x, y] = lerp_rgba_premul(src[out_w + x, y], src[x, y], alpha)
        else:
            for y in range(h):
                dst[x, y] = src[x, y]
    return out


def vertical_crossfade_loop(img: Image.Image, blend_h: int) -> Image.Image:
    rgba = img.convert("RGBA")
    w, h = rgba.size
    out_h = h - blend_h
    assert out_h > blend_h
    src = rgba.load()
    out = Image.new("RGBA", (w, out_h))
    dst = out.load()
    for y in range(out_h):
        if y < blend_h:
            t = (y + 0.5) / blend_h
            alpha = 0.5 * (1.0 - math.cos(math.pi * t))
            for x in range(w):
                dst[x, y] = lerp_rgba_premul(src[x, out_h + y], src[x, y], alpha)
        else:
            for x in range(w):
                dst[x, y] = src[x, y]
    return out


def save_webp_under_limit(img: Image.Image, dst: Path, max_kb: int = 395, start_q: int = 86) -> None:
    dst.parent.mkdir(parents=True, exist_ok=True)
    for q in range(start_q, 45, -4):
        img.save(dst, "WEBP", quality=q, method=6)
        size_kb = dst.stat().st_size / 1024.0
        if size_kb <= max_kb:
            print(f"Saved {dst.name}: {img.size[0]}x{img.size[1]} {img.mode}, q={q}, {size_kb:.1f} KB")
            return
    size_kb = dst.stat().st_size / 1024.0
    print(f"Warning: {dst.name} is {size_kb:.1f} KB (> {max_kb} KB)")


def remove_watercolor_white_bg(img: Image.Image) -> Image.Image:
    """
    针对水彩/水粉中景图的白底抠图与去白晕反混合：
    - 从四周边界进行外围 BFS 连通域扫描，绝不伤及山坡内部浅色小屋墙面
    - 对外围连通的浅白过渡像素计算真实水彩透明度，并对白色底做反混合消除白边
    """
    rgba = img.convert("RGBA")
    w, h = rgba.size
    px = rgba.load()

    def is_outer_candidate(r: int, g: int, b: int) -> bool:
        min_c = min(r, g, b)
        max_c = max(r, g, b)
        return min_c >= 208 and (max_c - min_c) <= 36

    visited = bytearray(w * h)
    q = deque()
    for x in range(w):
        for y in (0, h - 1):
            r, g, b, _ = px[x, y]
            if is_outer_candidate(r, g, b):
                idx = y * w + x
                if not visited[idx]:
                    visited[idx] = 1
                    q.append((x, y))
    for y in range(1, h - 1):
        for x in (0, w - 1):
            r, g, b, _ = px[x, y]
            if is_outer_candidate(r, g, b):
                idx = y * w + x
                if not visited[idx]:
                    visited[idx] = 1
                    q.append((x, y))

    while q:
        cx, cy = q.popleft()
        for nx, ny in ((cx - 1, cy), (cx + 1, cy), (cx, cy - 1), (cx, cy + 1)):
            if 0 <= nx < w and 0 <= ny < h:
                nidx = ny * w + nx
                if not visited[nidx]:
                    r, g, b, _ = px[nx, ny]
                    if is_outer_candidate(r, g, b):
                        visited[nidx] = 1
                        q.append((nx, ny))

    # 膨胀 2px 作为半透明羽化过渡环
    fringe = bytearray(visited)
    for _ in range(2):
        nxt = bytearray(fringe)
        for y in range(1, h - 1):
            for x in range(1, w - 1):
                idx = y * w + x
                if fringe[idx]:
                    continue
                if (
                    fringe[idx - 1]
                    or fringe[idx + 1]
                    or fringe[idx - w]
                    or fringe[idx + w]
                ):
                    r, g, b, _ = px[x, y]
                    if min(r, g, b) >= 188:
                        nxt[idx] = 1
        fringe = nxt

    for y in range(h):
        for x in range(w):
            idx = y * w + x
            r, g, b, _ = px[x, y]
            if visited[idx] or fringe[idx]:
                min_c = min(r, g, b)
                if min_c >= 244:
                    px[x, y] = (0, 0, 0, 0)
                else:
                    # 按水彩在白纸上的覆盖率反求真实 alpha 与去白边前景色
                    a_f = max(0.0, min(1.0, (248.0 - min_c) / 56.0))
                    a_f = a_f ** 1.15
                    if a_f < 0.03:
                        px[x, y] = (0, 0, 0, 0)
                    else:
                        nr = max(0, min(255, int(round((r - 255.0 * (1.0 - a_f)) / a_f))))
                        ng = max(0, min(255, int(round((g - 255.0 * (1.0 - a_f)) / a_f))))
                        nb = max(0, min(255, int(round((b - 255.0 * (1.0 - a_f)) / a_f))))
                        px[x, y] = (nr, ng, nb, int(round(a_f * 255)))
    return rgba


def build_bg_far() -> Image.Image:
    raw = Image.open(BG_FAR_SRC).convert("RGB")
    blend_w = 240
    target_w = 2048
    target_h = 1024
    # 缩放到覆盖 (target_w + blend_w) x target_h
    scale = max((target_w + blend_w) / raw.width, target_h / raw.height)
    nw = int(round(raw.width * scale))
    nh = int(round(raw.height * scale))
    resized = raw.resize((nw, nh), Image.Resampling.LANCZOS)
    # 水平居中、垂直略偏下保留完整云顶与底部淡雾
    left = (nw - (target_w + blend_w)) // 2
    top = max(0, (nh - target_h) // 2)
    cropped = resized.crop((left, top, left + target_w + blend_w, top + target_h))
    seamless = horizontal_crossfade_loop(cropped, blend_w=blend_w).convert("RGB")
    save_webp_under_limit(seamless, OUT_DIR / "bg-far.webp", max_kb=390, start_q=84)
    return seamless


def build_bg_mid() -> Image.Image:
    raw = Image.open(BG_MID_SRC).convert("RGB")
    cut = remove_watercolor_white_bg(raw)
    w, h = cut.size

    # 先缩放使水平宽为 2048 + blend_w，然后放入 2048x768 画布，确保下半部分平滑渐隐为透明
    blend_w = 220
    target_w = 2048
    target_h = 768
    work_w = target_w + blend_w
    scale = work_w / w
    scaled_h = int(round(h * scale))
    scaled = cut.resize((work_w, scaled_h), Image.Resampling.LANCZOS)

    # 找到非透明内容上下边界，合理排布在中景 768px 高度的中上部，下缘留出干净透明区
    bbox = scaled.getbbox()
    if bbox:
        content = scaled.crop((0, bbox[1], work_w, bbox[3]))
    else:
        content = scaled

    # 限制内容高度约 540px（占 768 的约 70%，底部 26~30% 柔和透明，不与游戏地面打架）
    max_content_h = 540
    if content.height > max_content_h:
        content = content.resize((work_w, max_content_h), Image.Resampling.LANCZOS)

    # 对内容最底端 95px 做柔和余弦透明度渐隐，保证底部绝无硬切线
    cpx = content.load()
    fade_h = min(105, content.height // 3)
    y_fade_start = content.height - fade_h
    for y in range(y_fade_start, content.height):
        t = (y - y_fade_start) / max(1, fade_h)
        mul = 0.5 * (1.0 + math.cos(math.pi * t))
        for x in range(work_w):
            r, g, b, a = cpx[x, y]
            if a > 0:
                cpx[x, y] = (r, g, b, int(round(a * mul)))

    canvas = Image.new("RGBA", (work_w, target_h), (0, 0, 0, 0))
    paste_y = 68  # 上方留出少量透明天空隙，底部留约 160px+ 全透明区
    canvas.paste(content, (0, paste_y), content)

    # 轻微向远景大气靠拢：柔化暗部并加入约 18% 淡蓝白空气透视雾，确保灰度明度分层清晰低于前景地形与角色
    r_ch, g_ch, b_ch, a_ch = canvas.split()
    rgb = Image.merge("RGB", (r_ch, g_ch, b_ch))
    rgb = ImageEnhance.Color(rgb).enhance(0.84)
    rgb = ImageEnhance.Contrast(rgb).enhance(0.84)
    mist_tint = Image.new("RGB", rgb.size, (214, 232, 240))
    rgb = Image.blend(rgb, mist_tint, 0.20)
    canvas = Image.merge("RGBA", (*rgb.split(), a_ch))

    seamless = horizontal_crossfade_loop(canvas, blend_w=blend_w)
    save_webp_under_limit(seamless, OUT_DIR / "bg-mid.webp", max_kb=390, start_q=84)
    return seamless


def build_terrain_body() -> Image.Image:
    raw = Image.open(TERRAIN_BODY_SRC).convert("RGB")
    blend = 88
    target = 512
    work = raw.resize((target + blend, target + blend), Image.Resampling.LANCZOS)
    h_loop = horizontal_crossfade_loop(work, blend_w=blend)
    hv_loop = vertical_crossfade_loop(h_loop, blend_h=blend).convert("RGB")

    # 稍微增强对比度与暖土清晰度，确保明度分层高于远中景（3.4 规范）
    hv_loop = ImageEnhance.Contrast(hv_loop).enhance(1.06)
    save_webp_under_limit(hv_loop, OUT_DIR / "terrain-body.webp", max_kb=380, start_q=86)
    return hv_loop


def build_terrain_cap() -> Image.Image:
    """
    基于 Gemini 新绘水粉厚涂草皮图（assets/art/_raw/meadow/terrain-cap-gemini.png）制作：
    - 外围纯白去背 + 水彩反混合去白晕，完整保留上方草叶与淡黄/天蓝小野花
    - 截取草叶顶至厚实草皮上中段（1024x128，草面线落在 y≈48）
    - 底部做自然有机波状草缘柔化收边，与土壤主体贴图紧密咬合
    - 水平 96px 预乘透明余弦无缝衔接
    """
    raw = Image.open(TERRAIN_CAP_SRC).convert("RGB")
    cut = remove_watercolor_white_bg(raw)
    w, h = cut.size
    cpx = cut.load()

    # 找到草尖最高点与实体草面起始行
    grass_top = 0
    for y in range(h):
        if any(cpx[x, y][3] > 28 for x in range(w)):
            grass_top = y
            break
    solid_y = grass_top + 20
    for y in range(grass_top, h):
        opaque_cnt = sum(1 for x in range(w) if cpx[x, y][3] > 210)
        if opaque_cnt > w * 0.92:
            solid_y = y
            break

    # 截取草尖上方 8px 到草面下方 76px 的黄金比例带，缩放到 (1024 + blend_w) x 128
    # 使 grass_top 约在 y=8，solid_y 约在 y=46，草皮主体覆盖 y=46..124
    y0 = max(0, grass_top - 8)
    y1 = min(h, solid_y + 78)
    band = cut.crop((0, y0, w, y1))

    blend_w = 96
    target_w = 1024
    target_h = 128
    scaled = band.resize((target_w + blend_w, target_h), Image.Resampling.LANCZOS)

    # 略微提升 8% 对比与饱和，确保前景草皮在 3.4 明度分层中高于中景树林
    r_ch, g_ch, b_ch, a_ch = scaled.split()
    rgb = Image.merge("RGB", (r_ch, g_ch, b_ch))
    rgb = ImageEnhance.Color(rgb).enhance(1.08)
    rgb = ImageEnhance.Contrast(rgb).enhance(1.07)
    scaled = Image.merge("RGBA", (*rgb.split(), a_ch))

    # 先水平无缝拼接，再对底缘做周期连续的有机草丛收边（与地形泥土自然衔接且 0 接缝）
    seamless = horizontal_crossfade_loop(scaled, blend_w=blend_w)
    spx = seamless.load()
    sw, sh = seamless.size

    for x in range(sw):
        t_x = (x / sw) * math.pi * 2.0
        # 周期性多频草缘波浪（保证 x=0 与 x=sw 严格连续），底缘落在 y=112..123
        edge_y = (
            116.5
            + math.sin(t_x * 9.0 + 0.4) * 3.2
            + math.cos(t_x * 17.0 + 1.1) * 2.1
            + math.sin(t_x * 29.0 + 2.3) * 1.4
        )
        # 底部靠近泥土处微加深冷蓝绿接触影，增强厚涂体积感
        for y in range(88, sh):
            r, g, b, a = spx[x, y]
            if a == 0:
                continue
            if y >= edge_y + 4:
                spx[x, y] = (0, 0, 0, 0)
            else:
                depth_t = max(0.0, min(1.0, (y - 88) / 34.0))
                nr = int(round(r * (1.0 - 0.18 * depth_t)))
                ng = int(round(g * (1.0 - 0.14 * depth_t)))
                nb = int(round(b * (1.0 - 0.06 * depth_t)))
                na = a
                if y > edge_y - 2:
                    fade = max(0.0, min(1.0, (edge_y + 4 - y) / 6.0))
                    na = int(round(a * fade))
                spx[x, y] = (nr, ng, nb, na)

    save_webp_under_limit(seamless, OUT_DIR / "terrain-cap.webp", max_kb=380, start_q=88)
    return seamless


def build_verification_sheets(far_img, mid_img, cap_img, body_img) -> None:
    SCRATCH_VERIFY.mkdir(parents=True, exist_ok=True)

    # 3x1 水平无缝验证：bg-far / bg-mid（叠加在蓝天底上）/ terrain-cap
    for name, img, scale_down in [
        ("verify_3x1_bg_far.png", far_img, 0.25),
        ("verify_3x1_bg_mid.png", mid_img, 0.25),
        ("verify_3x1_terrain_cap.png", cap_img, 0.5),
    ]:
        tw = int(img.width * scale_down)
        th = int(img.height * scale_down)
        small = img.resize((tw, th), Image.Resampling.LANCZOS)
        sheet = Image.new("RGBA", (tw * 3, th), (140, 190, 222, 255))
        for i in range(3):
            sheet.paste(small, (i * tw, 0), small if small.mode == "RGBA" else None)
        sheet.save(SCRATCH_VERIFY / name)

    # 3x3 四方向无缝验证：terrain-body
    bs = body_img.resize((256, 256), Image.Resampling.LANCZOS)
    b_sheet = Image.new("RGB", (768, 768))
    for r in range(3):
        for c in range(3):
            b_sheet.paste(bs, (c * 256, r * 256))
    b_sheet.save(SCRATCH_VERIFY / "verify_3x3_terrain_body.png")
    print(f"Saved seamless tile verification sheets into {SCRATCH_VERIFY}")


if __name__ == "__main__":
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    far_img = build_bg_far()
    mid_img = build_bg_mid()
    body_img = build_terrain_body()
    cap_img = build_terrain_cap()
    build_verification_sheets(far_img, mid_img, cap_img, body_img)
