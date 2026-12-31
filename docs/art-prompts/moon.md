# 月面主题（moon）厚涂出图提示词（4 张）

> 严格遵守 `docs/VISUAL_OVERHAUL.md` 第 3.2 节版权红线与第 5、6 节规格。
> **主题氛围**：月夜，画成**温柔诗意的夜景画而不是科幻风**；主色调：深蓝紫、银白；彻底去掉霓虹金属条。
> **重要**：每张均以已确认的草原基准图对应层作为风格参考。

---

## 1. 远景层 `assets/art/moon/bg-far.webp`

- **规格**：2048×1024，不透明 WebP，水平首尾无缝（生图比例 `16:9` 或 `2:1`）
- **参考图**：`assets/art/meadow/bg-far.webp`

### 中文提示词

```text
用途：2D 横版平台游戏的远景层，月面静谧月夜（手绘夜景画，非科幻风）
画法：手绘水粉与水彩厚涂，可见柔和笔触和温润水彩纸面颗粒，边缘柔和，自然夜色系（深靛蓝紫夜空、柔和银白星光、淡蓝银星球），光源左上方清冷柔月光
内容：诗意手绘夜景画风格（绝非硬核科幻或太空站）。上半部分 65% 为温润深蓝紫色手绘水粉星空，点缀大小不一、带手绘笔触感的银白星辰与极柔和的淡蓝紫星云晕染，天空偏上方悬着一颗温润手绘水彩质感的巨大蔚蓝银白星球；下半部分 35% 为极淡的深灰蓝远方月面山脊轮廓与静谧夜雾，低对比、只留轮廓
构图：横向首尾无缝可平铺；远景低对比、静谧柔和；底部 25% 保持柔和深蓝灰薄雾，不画清晰前景月面或金属设施
尺寸：2048×1024（宽画幅）
禁止：文字、logo、人物、动物角色、太空站、宇宙飞船、科幻发光线条、黑色描边、霓虹色、锐利前景物体
参考：附上已确认的草原远景基准图（meadow/bg-far.webp），要求手绘水粉笔触、纸纹质感与安静的远景层次保持一致
```

### 英文直出提示词

```text
2D side-scrolling platformer FAR BACKGROUND panoramic illustration (16:9 / 2:1 landscape), poetic painted moonlit night sky theme (storybook gouache night landscape painting, NOT sci-fi). Hand-painted traditional gouache and watercolor impasto style matching the attached meadow far-background reference in brushwork, soft edges, and warm cold-pressed paper texture. Upper 65%: tranquil deep indigo-violet hand-painted night sky dusted with organic hand-painted silver-cream stars, soft painterly lavender-blue celestial washes, and one large serene hand-painted pale blue-and-silver planet hanging softly in the sky (lit from the upper left). Lower 35%: very distant soft low-contrast slate-indigo lunar ridges fading into quiet misty twilight haze across the bottom 25% with NO foreground ledges or metallic structures. Horizontally seamless left-to-right edges. Forbidden: text, logo, characters, spaceships, sci-fi stations, neon lights, laser grids, black outlines, sharp foreground elements.
```

---

## 2. 中景层 `assets/art/moon/bg-mid.webp`

- **规格**：2048×768，带透明 WebP，水平无缝，上空与下半部分透明（生图比例 `16:9`）
- **参考图**：`assets/art/meadow/bg-mid.webp`

### 中文提示词

```text
用途：2D 横版平台游戏的中景层，月面柔和环形山丘陵
画法：手绘水粉与水彩厚涂，可见笔触和纸面颗粒，边缘柔和，静谧月夜色系（淡银灰、柔和蓝紫阴影、微暖银白月光受光面），光源左上方柔和银光
内容：画面中部一条连续舒展的静谧月面起伏丘陵带，点缀着圆润柔和的月面环形山坑沿、平滑银灰月尘坡与少量温润孤石；画风温柔如绘本夜景，中对比度、比前景月壤更淡更柔和
构图：横向首尾无缝可平铺；环形山脊上方空白区必须为完全均匀纯白 (#FFFFFF)，底部 30% 平滑淡入纯白 (#FFFFFF) 以便透明抠出，与游戏地面同高的区域留空
尺寸：2048×768（宽画幅）
禁止：文字、logo、人物、宇航员、太空基地、金属管线、霓虹灯条、黑色描边、夜空蓝色背景填充、假透明棋盘格
参考：附上已确认的草原中景基准图（meadow/bg-mid.webp），要求笔触、光源、细节密度与上下纯白隔离方式保持一致
```

### 英文直出提示词

```text
Wide panoramic 2D side-scrolling platformer MIDGROUND scenic layer (16:9 landscape), poetic moonlit lunar craters and hills theme (painted night landscape, NOT sci-fi), matching the attached meadow midground reference in gouache brushwork, soft painterly edges, band layout, and medium contrast. Across the middle horizontal band: gentle rolling silver-gray lunar hills, soft rounded crater rims, and quiet moonstone outcrops lit from the upper left with soft pearly silver light and cool dusty-indigo shadows. CRITICAL ISOLATION: entire upper area above the crater hills MUST be completely empty flat uniform pure solid white (#FFFFFF); bottom 30% smoothly fades downward into completely flat pure solid white (#FFFFFF). Left and right edges match in height for seamless horizontal tiling. Forbidden: text, logo, characters, astronauts, sci-fi bases, metallic strips, neon colors, dark sky fill, checkerboard grid.
```

---

## 3. 地形表皮条带 `assets/art/moon/terrain-cap.webp`

- **规格**：1024×128，带透明 WebP，水平无缝，柔和银灰月壤表皮，底边平直（生图比例 `21:9` 或 `16:9`）
- **参考图**：`assets/art/meadow/bg-mid.webp` 与 `assets/art/meadow/terrain-body.webp`

### 中文提示词

```text
用途：2D 横版平台游戏的地形表皮条带，银灰月壤表层
画法：手绘水粉厚涂，可见利落笔触与细纸纹，明度对比高于背景，形状干净柔和；光源左上方银白月光，阴影偏冷蓝紫
内容：严格二维正交侧视的水平连续银灰月壤表皮条带，贯穿左右边缘且高度平齐；顶面为细腻柔缓起伏的银白月尘与零星嵌入的小月岩颗粒、微小浅坑缘（受光面呈清亮暖银白，下缘带冷蓝紫灰阴影），底边平直利落
构图：横向首尾无缝可平铺；月壤顶缘上方空白区域完全留纯白 (#FFFFFF) 以便透明抠出，底边平直整齐，左右两端厚度与高度一致
尺寸：宽横幅（最终规范为 1024×128）
禁止：文字、logo、人物、金属板条、铆钉、霓虹蓝线、黑色粗描边、透视斜角、假透明棋盘格
参考：附上已确认的草原基准图，要求水粉笔触、光源与细节密度保持一致
```

### 英文直出提示词

```text
Wide panoramic 2D side-scrolling platformer TERRAIN TOP LUNAR REGOLITH CAP strip texture, strictly flat 2D orthographic side elevation. Hand-painted traditional gouache impasto style matching the attached meadow reference brushwork and paper grain, with crisp readable contrast. Spanning edge-to-edge across the lower half at uniform height: a soft yet solid horizontal band of fine silver-gray moon dust and powdery lunar soil with gentle undulating crests, tiny embedded pale moon pebbles, pearly-silver upper-left sunlit rim, and cool slate-violet shaded base ending cleanly in a straight flat horizontal bottom edge. Entire empty region above the lunar soil crest MUST be completely flat uniform pure solid white (#FFFFFF) with no gradient or checkerboard. Left and right ends match in height for seamless horizontal tiling. Forbidden: text, logo, characters, metallic trim, rivets, neon blue strips, thick black outlines, perspective tilt, checkerboard.
```

---

## 4. 地形主体贴图 `assets/art/moon/terrain-body.webp`

- **规格**：512×512，不透明 WebP，四方向无缝（生图比例 `1:1`）
- **参考图**：`assets/art/meadow/terrain-body.webp`

### 中文提示词

```text
用途：2D 横版平台游戏的地形主体贴图，银灰月岩与蓝紫阴影月壤截面
画法：手绘水粉厚涂，清晰可见丰厚笔触与细纸纹，明度对比高于背景，形状扎实干净；光源左上方微银光，阴影偏冷靛紫灰
内容：严格二维正交侧视的月面岩壤截面铺满整幅正方形画面，包含自然层叠的哑光银灰月壤、冷蓝灰月岩块、微凹小陨石孔洞肌理与柔和冷紫影，分布均匀无特大中心主体
构图：四方向无缝可平铺（上下左右均可衔接），无顶部表皮、无金属面板、无天空、无暗角边框
尺寸：512×512（1:1 正方形）
禁止：科幻金属板、霓虹发光条、铆钉、天空、文字、logo、人物、黑色描边、暗角边框
参考：附上已确认的草原主体基准图（meadow/terrain-body.webp），要求水粉笔触尺度、岩块疏密与明度对比保持一致
```

### 英文直出提示词

```text
1:1 square seamless tileable 2D platformer TERRAIN BODY cross-section texture, painted silver-gray lunar rock and moon soil strata (painterly night style, NOT sci-fi metal), strictly flat 2D orthographic side view filling 100% edge-to-edge. Hand-painted traditional gouache impasto style matching the attached meadow terrain-body reference in brushwork scale, paper grain, and solid readable contrast. Natural horizontal-leaning layers of matte silver-gray regolith, cool dusty slate-blue moonstones, embedded smooth pebbles, and subtle shallow pitted lunar rock pockets (soft pale-silver upper-left highlights, cool indigo-violet shadows). Even visual density across the full square for 4-way seamless tiling. Forbidden: sci-fi metal panels, rivets, neon strips, sky, vignette, borders, text, logo, characters, black outlines.
```
