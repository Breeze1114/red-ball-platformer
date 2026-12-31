"""
从项目源码与 UI 文案自动提取全部所需字符，使用 fontTools (pyftsubset)
将霞鹜文楷 (LXGW WenKai, OFL) 裁切为轻量 woff2 子集放入 assets/fonts/。
"""

import os
from pathlib import Path
from fontTools.subset import main as pyftsubset_main

ROOT = Path(__file__).resolve().parent.parent
SRC_DIR = ROOT / "src"
FONTS_DST = ROOT / "assets" / "fonts"
SCRATCH_FONTS = Path(os.environ.get("FONT_SRC_DIR", str(ROOT / ".tmp" / "fonts")))

EXTRA_CHARS = (
    "0123456789"
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz"
    " !\"#$%&'()*+,-./:;<=>?@[\\]^_`{|}~"
    "，。！？、：；“”‘’（）【】《》—…·•★☆♥♡⏸▶←→↑↓↔✓✕×"
    "蹦球大冒险暂停继续游玩重新开始选择关卡声音开关调试信息操作说明"
    "滚动跳跃空格水中连按划水重置本关静音下一关重玩通关全关大捷"
    "第一二三四五六七八九十零关绿野弹跳坡凛冬冰川谷幽蓝深海遗迹"
    "赤焰熔岩工坊月面低重星站云巅重力神殿晴空草原原冰海火山月云"
    "本关收集星星用时踩灭怪物失误次数累计总进度已未点击试玩当前"
    "压感开关触发大门已升起检查点激活生命耗尽返回掉入深潭坠熔岩"
    "碰触尖刺落深渊感受斜坡冲刺弹簧光滑面易碎桥力环进入自由借气"
    "泡流冲上高处热滑翔小心脚下发烫的轻体验超大弧线滞空飞跃最终"
    "穿梭星域与浮空登顶标教学极试炼出发按键提示菜单返回主界面"
)


def collect_project_chars() -> str:
    chars = set(EXTRA_CHARS)
    for path in list(SRC_DIR.rglob("*.js")) + [ROOT / "index.html"]:
        text = path.read_text(encoding="utf-8")
        for ch in text:
            if ord(ch) >= 32:
                chars.add(ch)
    return "".join(sorted(chars))


def build_subsets() -> None:
    FONTS_DST.mkdir(parents=True, exist_ok=True)
    text = collect_project_chars()
    charset_file = SCRATCH_FONTS / "charset.txt"
    charset_file.write_text(text, encoding="utf-8")
    print(f"Collected {len(text)} unique characters for LXGW WenKai subset.")

    for src_name, dst_name in [
        ("LXGWWenKai-Regular.ttf", "LXGWWenKai-Regular-subset.woff2"),
        ("LXGWWenKai-Bold.ttf", "LXGWWenKai-Bold-subset.woff2"),
    ]:
        src = SCRATCH_FONTS / src_name
        dst = FONTS_DST / dst_name
        pyftsubset_main([
            str(src),
            f"--text-file={charset_file}",
            "--flavor=woff2",
            f"--output-file={dst}",
            "--layout-features=*",
            "--no-hinting",
            "--desubroutinize",
        ])
        kb = dst.stat().st_size / 1024
        print(f"Created {dst.name}: {kb:.1f} KB")


if __name__ == "__main__":
    build_subsets()
