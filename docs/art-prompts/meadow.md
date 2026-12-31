# 草原主题（meadow）厚涂出图提示词

> 严格遵守 `docs/VISUAL_OVERHAUL.md` 第 3.2 节版权红线与第 6.1、6.2 节规格。
> 进度：**4/4 全部新绘完成**（`bg-far`、`bg-mid`、`terrain-body`、`terrain-cap` 均为全新 AI 水粉厚涂图，可作为第 2 阶段其余 5 关的完整风格基准）。

## 已完成（可作其余 5 关的基准参考图）

- `assets/art/meadow/bg-far.webp`（2048×1024，不透明，水平无缝）
- `assets/art/meadow/bg-mid.webp`（2048×768，带透明，水平无缝）
- `assets/art/meadow/terrain-body.webp`（512×512，不透明，四方向无缝）

---

## 待重绘（1 张）：`assets/art/meadow/terrain-cap.webp`

- **目标规格**：1024×128，带透明 WebP，水平无缝，草簇向上伸出，底边平直，≤400KB
- **建议参考图**：附上 `assets/art/meadow/bg-mid.webp` 与 `assets/art/meadow/terrain-body.webp`（要求笔触、光源、厚涂质感保持一致）
- **生成比例**：宽横幅（如 `21:9` 或 `16:9`），生成后由脚本裁剪抠图并规范为 `1024×128`

### 中文提示词（按 6.2 模板）

```text
用途：2D 横版平台游戏的地形表皮条带，草原（初夏正午）
画法：手绘水粉厚涂，可见利落笔触和细水彩纸面颗粒，自然色系但明度对比和饱和度高于背景，草尖偏暖黄绿（左上方暖阳受光），草根与阴影偏冷蓝绿
内容：严格二维正交侧视的水平连续草皮表皮条带，贯穿画面左右边缘且高度平齐；草皮上沿自然向上伸出疏密有致的草簇、草叶、三叶草以及零星几朵淡金黄与淡天蓝小野花；下半部分为扎实饱满的厚涂绿色草皮，底边平直利落，下方不带褐色泥土块
构图：横向首尾无缝可平铺；草尖上方空白区域必须为完全均匀的纯白 (#FFFFFF) 以便透明抠出，底边平直整齐，左右两端草高与密度一致
尺寸：宽横幅（最终规范为 1024×128）
禁止：文字、logo、人物、动物角色、建筑特写、黑色粗描边、荧光青柠色、霓虹色、底部褐色泥土、透视斜角、假透明棋盘格
参考：附上已确认的草原基准图（meadow/bg-mid.webp、meadow/terrain-body.webp），要求水粉笔触、左上暖阳光源、自然黄绿草色与细节密度保持一致
```

### 英文直出提示词（可直接粘贴到生图模型）

```text
Wide panoramic 2D side-scrolling platformer TERRAIN TOP GRASS CAP strip texture, strictly flat 2D orthographic side elevation (no perspective tilt). Hand-painted traditional gouache impasto painting matching the attached reference brushwork, paper grain, and warm upper-left early-summer sunlight, with slightly higher saturation and crispness than the background. Across the lower half of the frame, spanning edge-to-edge at uniform level height: a dense, lush band of painted meadow grass turf (warm yellow-leaning olive sunlit tips, rich mid-green foliage, cool blue-green shaded base) with natural grass tufts, blades, small clovers, and sparse tiny golden-yellow and pale-blue wildflowers sticking upward organically. The bottom edge of the green turf band ends in a clean, straight horizontal line with NO brown dirt below. The entire empty region above the grass tips MUST be completely flat, uniform solid pure white (#FFFFFF) with no sky tint, no gradient, no shadow, and no checkerboard pattern. Left and right edges match in height and foliage density for seamless horizontal tiling. Forbidden: text, logo, characters, animals, thick black cartoon outlines, neon lime-yellow stripe, brown soil, perspective angle, checkerboard grid.
```
