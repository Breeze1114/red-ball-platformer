"""
批量处理方向 1（16 张厚涂精灵）与方向 3（6 张绘本插画）原始美术资产：
- 复用 scripts/process_assets.py 的外边界 BFS 纯白抠图 + 去白晕抗锯齿算法
- 统一裁剪、居中/底对齐缩放并输出为轻量高画质 WebP（assets/art/sprites/ 与 assets/art/illustrations/）
- 自动拼合一张审核总览图 docs/screens-after/art_pack_contact_sheet.png 供质量检查
"""

from pathlib import Path
from PIL import Image, ImageDraw
from process_assets import remove_outer_white_matte

ROOT = Path(__file__).resolve().parent.parent
RAW_SPRITES = ROOT / "assets" / "art" / "_raw" / "sprites"
RAW_ILLUST = ROOT / "assets" / "art" / "_raw" / "illustrations"
OUT_SPRITES = ROOT / "assets" / "art" / "sprites"
OUT_ILLUST = ROOT / "assets" / "art" / "illustrations"
SHEET_OUT = ROOT / "docs" / "screens-after" / "art_pack_contact_sheet.png"

SPRITE_SPECS = [
    # (stem, (w, h), padding, align_bottom, white_thresh)
    ("hero-flesh", (192, 192), 16, False, 234),
    ("hero-balloon", (192, 192), 16, False, 234),
    ("hero-iron", (192, 192), 16, False, 234),
    ("enemy-minion", (192, 192), 8, False, 234),
    ("enemy-armored", (192, 192), 6, False, 234),
    ("enemy-drone", (240, 180), 8, False, 234),
    ("enemy-charger", (192, 192), 6, False, 234),
    ("boss-body", (320, 320), 8, False, 234),
    ("prop-star", (160, 160), 8, False, 234),
    ("prop-crate", (192, 192), 4, False, 234),
    ("prop-bomb-crate", (192, 192), 4, False, 234),
    ("prop-cracked-block", (192, 192), 4, False, 234),
    ("prop-spikes", (256, 96), 2, True, 234),
    ("prop-spring", (192, 128), 4, True, 234),
    ("prop-boulder", (256, 256), 8, False, 234),
    ("prop-seesaw-plank", (512, 64), 2, False, 234),
]

ILLUST_SPECS = [
    # (stem, (w, h), cutout, padding)
    ("world-map", (1920, 1080), False, 0),
    ("story-panel-1", (1368, 464), False, 0),
    ("story-panel-2", (1368, 464), False, 0),
    ("story-panel-3", (1368, 464), False, 0),
    ("story-panel-4", (1368, 464), False, 0),
    ("title-logo-emblem", (1024, 384), True, 10),
]


def find_raw(folder: Path, stem: str) -> Path | None:
    for ext in (".png", ".webp", ".jpeg", ".jpg"):
        p = folder / f"{stem}{ext}"
        if p.exists():
            return p
    return None


def fit_rgba(img: Image.Image, size: tuple[int, int], padding: int, align_bottom: bool) -> Image.Image:
    tw, th = size
    inner_w = max(1, tw - padding * 2)
    inner_h = max(1, th - padding * 2)
    scale = min(inner_w / img.width, inner_h / img.height)
    nw = max(1, int(round(img.width * scale)))
    nh = max(1, int(round(img.height * scale)))
    resized = img.resize((nw, nh), Image.Resampling.LANCZOS)
    canvas = Image.new("RGBA", (tw, th), (0, 0, 0, 0))
    ox = (tw - nw) // 2
    oy = (th - nh - padding) if align_bottom else (th - nh) // 2
    canvas.paste(resized, (ox, oy), resized)
    return canvas


def fit_cover(img: Image.Image, size: tuple[int, int]) -> Image.Image:
    tw, th = size
    scale = max(tw / img.width, th / img.height)
    nw = int(round(img.width * scale))
    nh = int(round(img.height * scale))
    resized = img.convert("RGB").resize((nw, nh), Image.Resampling.LANCZOS)
    left = (nw - tw) // 2
    top = (nh - th) // 2
    return resized.crop((left, top, left + tw, top + th))


def process_all():
    OUT_SPRITES.mkdir(parents=True, exist_ok=True)
    OUT_ILLUST.mkdir(parents=True, exist_ok=True)
    SHEET_OUT.parent.mkdir(parents=True, exist_ok=True)

    processed_sprites = []
    for stem, size, pad, align_bot, thresh in SPRITE_SPECS:
        src = find_raw(RAW_SPRITES, stem)
        if not src:
            print(f"[SKIP] Missing raw sprite: {stem}")
            continue
        im = Image.open(src)
        # 先缩到 <= 1024px 再做 BFS 抠图，速度更快且抗锯齿更干净
        max_side = max(im.size)
        if max_side > 1024:
            r = 1024 / max_side
            im = im.resize((max(1, int(im.width * r)), max(1, int(im.height * r))), Image.Resampling.LANCZOS)
        cut = remove_outer_white_matte(im, white_thresh=thresh, soft_band=28)
        bbox = cut.getbbox()
        if bbox:
            cut = cut.crop(bbox)
        out_im = fit_rgba(cut, size, pad, align_bot)
        dst = OUT_SPRITES / f"{stem}.webp"
        out_im.save(dst, "WEBP", quality=92, method=6)
        kb = dst.stat().st_size / 1024
        print(f"[OK] sprite {stem:20s} -> {dst.name} ({size[0]}x{size[1]}, {kb:.1f} KB)")
        processed_sprites.append((stem, out_im))

    processed_illusts = []
    for stem, size, cutout, pad in ILLUST_SPECS:
        src = find_raw(RAW_ILLUST, stem)
        if not src:
            print(f"[SKIP] Missing raw illust: {stem}")
            continue
        im = Image.open(src)
        if cutout:
            max_side = max(im.size)
            if max_side > 1280:
                r = 1280 / max_side
                im = im.resize((max(1, int(im.width * r)), max(1, int(im.height * r))), Image.Resampling.LANCZOS)
            cut = remove_outer_white_matte(im, white_thresh=234, soft_band=28)
            bbox = cut.getbbox()
            if bbox:
                cut = cut.crop(bbox)
            out_im = fit_rgba(cut, size, pad, False)
            dst = OUT_ILLUST / f"{stem}.webp"
            out_im.save(dst, "WEBP", quality=92, method=6)
        else:
            out_im = fit_cover(im, size)
            dst = OUT_ILLUST / f"{stem}.webp"
            out_im.save(dst, "WEBP", quality=86, method=6)
        kb = dst.stat().st_size / 1024
        print(f"[OK] illust {stem:20s} -> {dst.name} ({size[0]}x{size[1]}, {kb:.1f} KB)")
        processed_illusts.append((stem, out_im))

    # 拼合一张清晰总览图（上半 4x4 精灵棋盘格检查白边，下半 6 张插画）
    sheet_w, sheet_h = 1600, 1520
    sheet = Image.new("RGB", (sheet_w, sheet_h), (46, 54, 68))
    draw = ImageDraw.Draw(sheet)

    # 棋盘格绘制辅助（清楚暴露任何残留白晕）
    def paste_on_checker(im: Image.Image, x: int, y: int, bw: int, bh: int, label: str):
        sq = 16
        for yy in range(0, bh, sq):
            for xx in range(0, bw, sq):
                col = (76, 86, 102) if ((xx // sq + yy // sq) % 2 == 0) else (62, 71, 86)
                draw.rectangle([x + xx, y + yy, x + min(bw, xx + sq), y + min(bh, yy + sq)], fill=col)
        thumb = im.copy()
        thumb.thumbnail((bw - 16, bh - 26), Image.Resampling.LANCZOS)
        ox = x + (bw - thumb.width) // 2
        oy = y + (bh - 18 - thumb.height) // 2
        if thumb.mode == "RGBA":
            sheet.paste(thumb, (ox, oy), thumb)
        else:
            sheet.paste(thumb, (ox, oy))
        draw.rectangle([x, y + bh - 20, x + bw, y + bh], fill=(28, 34, 44))
        draw.text((x + 6, y + bh - 17), label, fill=(240, 236, 224))

    cell_w, cell_h = 380, 195
    for idx, (stem, im) in enumerate(processed_sprites):
        c = idx % 4
        r = idx // 4
        paste_on_checker(im, 20 + c * (cell_w + 12), 16 + r * (cell_h + 10), cell_w, cell_h, stem)

    y_base = 845
    for idx, (stem, im) in enumerate(processed_illusts):
        c = idx % 3
        r = idx // 3
        bw, bh = 510, 315
        paste_on_checker(im, 20 + c * (bw + 15), y_base + r * (bh + 15), bw, bh, stem)

    sheet.save(SHEET_OUT, "PNG")
    print(f"Saved contact sheet: {SHEET_OUT}")


if __name__ == "__main__":
    process_all()
