"""
通用主题厚涂资产处理与 3×1 / 3×3 无缝测试脚本（支持 ice / underwater / volcano / moon / sky）：
从 assets/art/_raw/<theme>/{bg-far,bg-mid,terrain-cap,terrain-body}.{png,jpg,jpeg,webp} 读取原图，
生成符合 docs/VISUAL_OVERHAUL.md 第 6.1 与 6.3 节规格的 WebP：
- bg-far.webp       2048x1024 RGB  水平首尾无缝  <= 400KB
- bg-mid.webp       2048x768  RGBA 水平首尾无缝  <= 400KB (上空与下半部分透明)
- terrain-cap.webp  1024x128  RGBA 水平首尾无缝  <= 400KB (上方透明，底缘干净)
- terrain-body.webp 512x512   RGB  四方向无缝    <= 400KB
"""

import math
import os
import sys
from collections import deque
from pathlib import Path
from PIL import Image, ImageEnhance

ROOT = Path(__file__).resolve().parent.parent
RAW_ROOT = ROOT / "assets" / "art" / "_raw"
OUT_ROOT = ROOT / "assets" / "art"
VERIFY_ROOT = Path(os.environ.get("TILE_VERIFY_DIR", str(ROOT / ".tmp" / "tile-verify")))

THEME_CFG = {
    "ice": {
        "white_min": 247,
        "white_spread": 12,
        "mid_bottom_fade_frac": 0.28,
        "mid_haze_rgb": (214, 228, 240),
        "mid_haze_alpha": 0.22,
        "mid_sat": 0.86,
        "mid_con": 0.84,
        "cap_crop_mode": "full_icicles",  # 保留绘制出的真实冰棱
        "cap_organic_bottom": False,
        "cap_boost_sat": 1.06,
        "cap_boost_con": 1.08,
        "mid_blend_w": 220,
        "far_blend_w": 240,
    },
    "underwater": {
        "white_min": 238,
        "white_spread": 22,
        "mid_bottom_fade_frac": 0.24,
        "mid_haze_rgb": (136, 202, 212),
        "mid_haze_alpha": 0.30,
        "mid_sat": 0.78,
        "mid_con": 0.76,
        "cap_crop_mode": "full_band",  # 切掉底边白留白，保留整条海苔珊瑚
        "cap_organic_bottom": True,
        "cap_boost_sat": 1.08,
        "cap_boost_con": 1.08,
        "mid_blend_w": 220,
        "far_blend_w": 240,
    },
    "volcano": {
        "white_min": 236,
        "white_spread": 22,
        "mid_bottom_fade_frac": 0.28,
        "mid_haze_rgb": (196, 182, 194),
        "mid_haze_alpha": 0.24,
        "mid_sat": 0.84,
        "mid_con": 0.82,
        "cap_crop_mode": "full_band",
        "cap_organic_bottom": False,
        "cap_boost_sat": 1.04,
        "cap_boost_con": 1.08,
        "mid_blend_w": 220,
        "far_blend_w": 240,
    },
    "moon": {
        "white_min": 240,
        "white_spread": 18,
        "mid_bottom_fade_frac": 0.28,
        "mid_haze_rgb": (106, 110, 146),
        "mid_haze_alpha": 0.28,
        "mid_sat": 0.84,
        "mid_con": 0.78,
        "cap_crop_mode": "upper_band",
        "cap_band_px": 390,
        "cap_organic_bottom": True,
        "cap_boost_sat": 1.05,
        "cap_boost_con": 1.10,
        "mid_blend_w": 220,
        "far_blend_w": 240,
    },
    "sky": {
        "white_min": 242,
        "white_spread": 16,
        "mid_bottom_fade_frac": 0.10,  # 浮空遗迹石底收尖需要完整保留
        "mid_haze_rgb": (222, 232, 238),
        "mid_haze_alpha": 0.28,
        "mid_sat": 0.80,
        "mid_con": 0.78,
        "cap_crop_mode": "upper_band",
        "cap_band_px": 436,
        "cap_organic_bottom": False,
        "cap_boost_sat": 1.08,
        "cap_boost_con": 1.10,
        "mid_blend_w": 200,
        "far_blend_w": 240,
    },
}


def find_raw_file(theme_dir: Path, stem: str) -> Path | None:
    for ext in (".png", ".jpg", ".jpeg", ".webp"):
        p = theme_dir / f"{stem}{ext}"
        if p.exists():
            return p
    return None


def lerp_rgba_premul(p0, p1, t: float):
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


def remove_outer_white(img: Image.Image, white_min: int = 238, white_spread: int = 22) -> Image.Image:
    """
    外围四边 BFS 漫水抠白底 + 反混合去白晕；
    冰原使用高阈值 (247, 12)，避免漏进带淡暖/淡蓝反光的内部积雪。
    """
    rgba = img.convert("RGBA")
    w, h = rgba.size
    px = rgba.load()
    cand_min = max(210, white_min - 18)
    cand_spread = white_spread + 8

    def is_bg(r: int, g: int, b: int) -> bool:
        lo = min(r, g, b)
        hi = max(r, g, b)
        return lo >= cand_min and (hi - lo) <= cand_spread

    visited = bytearray(w * h)
    q = deque()
    for x in range(w):
        for y in (0, h - 1):
            if is_bg(*px[x, y][:3]):
                idx = y * w + x
                if not visited[idx]:
                    visited[idx] = 1
                    q.append((x, y))
    for y in range(1, h - 1):
        for x in (0, w - 1):
            if is_bg(*px[x, y][:3]):
                idx = y * w + x
                if not visited[idx]:
                    visited[idx] = 1
                    q.append((x, y))

    while q:
        cx, cy = q.popleft()
        for nx, ny in ((cx - 1, cy), (cx + 1, cy), (cx, cy - 1), (cx, cy + 1)):
            if 0 <= nx < w and 0 <= ny < h:
                nidx = ny * w + nx
                if not visited[nidx] and is_bg(*px[nx, ny][:3]):
                    visited[nidx] = 1
                    q.append((nx, ny))

    soft_lo = white_min + 2
    denom = max(14.0, (white_min + 6) - cand_min)
    for y in range(h):
        for x in range(w):
            if visited[y * w + x]:
                r, g, b, _ = px[x, y]
                lo = min(r, g, b)
                if lo >= soft_lo:
                    px[x, y] = (0, 0, 0, 0)
                else:
                    a_f = max(0.0, min(1.0, (soft_lo - lo) / denom))
                    if a_f < 0.04:
                        px[x, y] = (0, 0, 0, 0)
                    else:
                        nr = max(0, min(255, int(round((r - 255.0 * (1.0 - a_f)) / a_f))))
                        ng = max(0, min(255, int(round((g - 255.0 * (1.0 - a_f)) / a_f))))
                        nb = max(0, min(255, int(round((b - 255.0 * (1.0 - a_f)) / a_f))))
                        px[x, y] = (nr, ng, nb, int(round(a_f * 255)))
    return rgba


def save_webp_under_limit(img: Image.Image, dst: Path, max_kb: int = 390, start_q: int = 86) -> float:
    dst.parent.mkdir(parents=True, exist_ok=True)
    for q in range(start_q, 45, -4):
        img.save(dst, "WEBP", quality=q, method=6)
        kb = dst.stat().st_size / 1024.0
        if kb <= max_kb:
            print(f"  Saved {dst.relative_to(ROOT)}: {img.size[0]}x{img.size[1]} {img.mode}, q={q}, {kb:.1f} KB")
            return kb
    kb = dst.stat().st_size / 1024.0
    print(f"  WARNING {dst.relative_to(ROOT)}: {kb:.1f} KB (> {max_kb} KB)")
    return kb


def horiz_seam_mae(img: Image.Image) -> float:
    rgba = img.convert("RGBA")
    w, h = rgba.size
    px = rgba.load()
    total = 0.0
    cnt = 0
    for y in range(h):
        p0 = px[0, y]
        p1 = px[w - 1, y]
        if p0[3] < 20 and p1[3] < 20:
            continue
        total += abs(p0[0] - p1[0]) + abs(p0[1] - p1[1]) + abs(p0[2] - p1[2])
        cnt += 3
    return total / max(1, cnt)


def process_theme(theme: str) -> dict | None:
    raw_dir = RAW_ROOT / theme
    out_dir = OUT_ROOT / theme
    cfg = THEME_CFG.get(theme, THEME_CFG["sky"])

    missing = [s for s in ("bg-far", "bg-mid", "terrain-cap", "terrain-body") if not find_raw_file(raw_dir, s)]
    if missing:
        print(f"[{theme}] Skipping - missing raw files: {missing}")
        return None

    print(f"[{theme}] Processing 4 assets...")
    vdir = VERIFY_ROOT / theme
    vdir.mkdir(parents=True, exist_ok=True)
    stats = {}

    # 1. bg-far.webp (2048x1024 RGB, horizontal seamless)
    raw = Image.open(find_raw_file(raw_dir, "bg-far")).convert("RGB")
    bw = cfg["far_blend_w"]
    scale = max((2048 + bw) / raw.width, 1024 / raw.height)
    nw, nh = int(round(raw.width * scale)), int(round(raw.height * scale))
    rs = raw.resize((nw, nh), Image.Resampling.LANCZOS)
    left = (nw - (2048 + bw)) // 2
    top = max(0, (nh - 1024) // 2)
    crop = rs.crop((left, top, left + 2048 + bw, top + 1024))
    bg_far = horizontal_crossfade_loop(crop, bw).convert("RGB")
    kb_far = save_webp_under_limit(bg_far, out_dir / "bg-far.webp", 390, 84)
    mae_far = horiz_seam_mae(bg_far)
    stats["bg-far"] = (kb_far, mae_far)

    # 2. bg-mid.webp (2048x768 RGBA, horizontal seamless, transparent sky & lower band)
    raw_m = Image.open(find_raw_file(raw_dir, "bg-mid")).convert("RGB")
    cut_m = remove_outer_white(raw_m, cfg["white_min"], cfg["white_spread"])
    bw_m = cfg["mid_blend_w"]
    work_w = 2048 + bw_m
    scaled_m = cut_m.resize(
        (work_w, int(round(cut_m.height * (work_w / cut_m.width)))),
        Image.Resampling.LANCZOS,
    )
    bbox = scaled_m.getbbox()
    content = scaled_m.crop((0, bbox[1], work_w, bbox[3])) if bbox else scaled_m
    if content.height > 540:
        content = content.resize((work_w, 540), Image.Resampling.LANCZOS)
    cpx = content.load()
    fade_h = max(24, int(content.height * cfg["mid_bottom_fade_frac"]))
    for y in range(content.height - fade_h, content.height):
        t = (y - (content.height - fade_h)) / max(1, fade_h)
        mul = 0.5 * (1.0 + math.cos(math.pi * t))
        for x in range(work_w):
            r, g, b, a = cpx[x, y]
            if a > 0:
                cpx[x, y] = (r, g, b, int(round(a * mul)))
    canvas_m = Image.new("RGBA", (work_w, 768), (0, 0, 0, 0))
    canvas_m.paste(content, (0, 70), content)

    # 与草原基准一致的空气透视柔化：适度降对比、降饱和并混入主题雾色，确保中景绝不抢前景主角与地形
    if cfg.get("mid_haze_alpha", 0) > 0:
        rm, gm, bm, am = canvas_m.split()
        rgbm = Image.merge("RGB", (rm, gm, bm))
        rgbm = ImageEnhance.Color(rgbm).enhance(cfg.get("mid_sat", 0.85))
        rgbm = ImageEnhance.Contrast(rgbm).enhance(cfg.get("mid_con", 0.82))
        haze = Image.new("RGB", rgbm.size, cfg["mid_haze_rgb"])
        rgbm = Image.blend(rgbm, haze, cfg["mid_haze_alpha"])
        canvas_m = Image.merge("RGBA", (*rgbm.split(), am))

    bg_mid = horizontal_crossfade_loop(canvas_m, bw_m)
    kb_mid = save_webp_under_limit(bg_mid, out_dir / "bg-mid.webp", 390, 84)
    mae_mid = horiz_seam_mae(bg_mid)
    stats["bg-mid"] = (kb_mid, mae_mid)

    # 3. terrain-cap.webp (1024x128 RGBA, horizontal seamless)
    raw_c = Image.open(find_raw_file(raw_dir, "terrain-cap")).convert("RGB")
    cut_c = remove_outer_white(raw_c, cfg["white_min"], cfg["white_spread"])
    cw, ch = cut_c.size
    cpx = cut_c.load()

    def row_opaque_ratio(y):
        cnt = 0
        tot = 0
        for x in range(0, cw, 4):
            tot += 1
            if cpx[x, y][3] > 32:
                cnt += 1
        return cnt / tot

    top_y = next((y for y in range(ch) if row_opaque_ratio(y) > 0.01), 0)
    solid_y = next((y for y in range(top_y, ch) if row_opaque_ratio(y) > 0.85), top_y + 20)
    last_any_y = next((y for y in range(ch - 1, solid_y - 1, -1) if row_opaque_ratio(y) > 0.01), ch - 1)

    y0 = max(0, top_y - 6)
    mode = cfg["cap_crop_mode"]
    if mode == "full_icicles":
        y1 = min(ch, last_any_y + 4)
    elif mode == "upper_band":
        y1 = min(last_any_y + 1, top_y + cfg["cap_band_px"])
    else:
        y1 = min(ch, last_any_y + 1)

    band = cut_c.crop((0, y0, cw, y1))
    bw_c = 96
    scaled_c = band.resize((1024 + bw_c, 128), Image.Resampling.LANCZOS)
    rc, gc, bc, ac = scaled_c.split()
    rgbc = Image.merge("RGB", (rc, gc, bc))
    rgbc = ImageEnhance.Color(rgbc).enhance(cfg["cap_boost_sat"])
    rgbc = ImageEnhance.Contrast(rgbc).enhance(cfg["cap_boost_con"])
    scaled_c = Image.merge("RGBA", (*rgbc.split(), ac))
    cap = horizontal_crossfade_loop(scaled_c, bw_c)

    # 输出真实缩放后的物理顶面偏移（供 palette.js 对齐校验）
    scaled_solid_offset = int(round((solid_y - y0) * (128.0 / max(1, y1 - y0))))
    print(f"    cap crop y={y0}..{y1} (h={y1 - y0}), scaled solid crest y={scaled_solid_offset}")

    if cfg.get("cap_organic_bottom"):
        spx = cap.load()
        for x in range(1024):
            tx = (x / 1024.0) * math.pi * 2.0
            edge_y = 117.0 + math.sin(tx * 9.0 + 0.4) * 3.0 + math.cos(tx * 17.0 + 1.1) * 2.0
            for y in range(96, 128):
                r, g, b, a = spx[x, y]
                if a == 0:
                    continue
                if y >= edge_y + 4:
                    spx[x, y] = (0, 0, 0, 0)
                elif y > edge_y - 2:
                    fade = max(0.0, min(1.0, (edge_y + 4 - y) / 6.0))
                    spx[x, y] = (r, g, b, int(round(a * fade)))

    kb_cap = save_webp_under_limit(cap, out_dir / "terrain-cap.webp", 380, 88)
    mae_cap = horiz_seam_mae(cap)
    stats["terrain-cap"] = (kb_cap, mae_cap)

    # 4. terrain-body.webp (512x512 RGB, 4-way seamless)
    raw_b = Image.open(find_raw_file(raw_dir, "terrain-body")).convert("RGB")
    bb = 88
    work_b = raw_b.resize((512 + bb, 512 + bb), Image.Resampling.LANCZOS)
    body = vertical_crossfade_loop(horizontal_crossfade_loop(work_b, bb), bb).convert("RGB")
    body = ImageEnhance.Contrast(body).enhance(1.06)
    kb_body = save_webp_under_limit(body, out_dir / "terrain-body.webp", 380, 86)
    mae_body = horiz_seam_mae(body)
    stats["terrain-body"] = (kb_body, mae_body)
    print(f"    seam MAE: far={mae_far:.2f}, mid={mae_mid:.2f}, cap={mae_cap:.2f}, body={mae_body:.2f}")

    # 输出 3x1 与 3x3 无缝平铺验收图
    for name, img, sd, bgcol in [
        ("verify_3x1_bg_far.png", bg_far, 0.25, (60, 70, 85, 255)),
        ("verify_3x1_bg_mid.png", bg_mid, 0.25, (140, 175, 200, 255)),
        ("verify_3x1_terrain_cap.png", cap, 0.5, (90, 120, 145, 255)),
    ]:
        tw, th = int(img.width * sd), int(img.height * sd)
        sm = img.resize((tw, th), Image.Resampling.LANCZOS)
        sheet = Image.new("RGBA", (tw * 3, th), bgcol)
        for i in range(3):
            sheet.paste(sm, (i * tw, 0), sm if sm.mode == "RGBA" else None)
        sheet.save(vdir / name)

    bs = body.resize((256, 256), Image.Resampling.LANCZOS)
    bsheet = Image.new("RGB", (768, 768))
    for r in range(3):
        for c in range(3):
            bsheet.paste(bs, (c * 256, r * 256))
    bsheet.save(vdir / "verify_3x3_terrain_body.png")
    return stats


def build_all_seams_contact(themes: list[str]) -> None:
    rows = []
    for th in themes:
        vdir = VERIFY_ROOT / th
        if not vdir.exists():
            continue
        p_far = Image.open(vdir / "verify_3x1_bg_far.png").convert("RGB")
        p_mid = Image.open(vdir / "verify_3x1_bg_mid.png").convert("RGB")
        p_cap = Image.open(vdir / "verify_3x1_terrain_cap.png").convert("RGB")
        p_body = Image.open(vdir / "verify_3x3_terrain_body.png").convert("RGB")
        row_h = 128
        parts = []
        for im, max_w in [(p_far, 460), (p_mid, 460), (p_cap, 460), (p_body, 128)]:
            s = min(max_w / im.width, row_h / im.height)
            parts.append(im.resize((int(im.width * s), int(im.height * s)), Image.Resampling.LANCZOS))
        rows.append((th, parts))

    if not rows:
        return
    W = 1560
    H = len(rows) * 140 + 16
    sheet = Image.new("RGB", (W, H), (36, 40, 48))
    y = 8
    for th, parts in rows:
        x = 8
        for p in parts:
            sheet.paste(p, (x, y + (128 - p.height) // 2))
            x += p.width + 10
        y += 140
    out_p = VERIFY_ROOT / "all_5_seams_contact.png"
    sheet.save(out_p)
    print(f"Saved combined 3x1/3x3 seam verification sheet: {out_p}")


if __name__ == "__main__":
    targets = sys.argv[1:] or ["ice", "underwater", "volcano", "moon", "sky"]
    done = []
    for t in targets:
        if process_theme(t):
            done.append(t)
    build_all_seams_contact(done)
