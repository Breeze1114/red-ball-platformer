# 深海主题（underwater）厚涂出图提示词（4 张）

> 严格遵守 `docs/VISUAL_OVERHAUL.md` 第 3.2 节版权红线与第 5、6 节规格。
> **主题氛围**：**浅海**，阳光从海面透下（不是漆黑深渊）；主色调：青绿、碧蓝、暖色焦散光。
> **重要**：每张均以已确认的草原基准图对应层作为风格参考。

---

## 1. 远景层 `assets/art/underwater/bg-far.webp`

- **规格**：2048×1024，不透明 WebP，水平首尾无缝（生图比例 `16:9` 或 `2:1`）
- **参考图**：`assets/art/meadow/bg-far.webp`

### 中文提示词

```text
用途：2D 横版平台游戏的远景层，浅海海底（阳光透下）
画法：手绘水粉与水彩厚涂，可见柔和笔触与纸面颗粒，边缘柔和，自然海色系（澄澈碧蓝、浅青绿、淡暖金阳光束、冷海蓝阴影），光源左上方穿透海面的暖色阳光
内容：通透的浅海海底视野（非漆黑深渊），上半部分为泛着微光的波纹海面底景与从左上方斜射而下的柔和阳光光柱；下半部分 40% 为空气/水体透视极强的淡青蓝远处岩礁与柔和海床轮廓，低对比、只留剪影，底部 25% 保持柔和淡青蓝水雾
构图：横向首尾无缝可平铺；远景低对比、偏青蓝偏淡、只留轮廓；底部 25% 留空为清透水雾，不画锐利前景海床或可踩踏礁石
尺寸：2048×1024（宽画幅）
禁止：文字、logo、人物、鱼群或海洋生物角色、建筑特写、黑色描边、霓虹荧光色、漆黑恐怖深渊
参考：附上已确认的草原远景基准图（meadow/bg-far.webp），要求水粉笔触、光源方向与层次通透感保持一致
```

### 英文直出提示词

```text
2D side-scrolling platformer FAR BACKGROUND panoramic illustration (16:9 / 2:1 landscape), sunlit shallow sea underwater theme (bright tranquil coastal waters, NOT pitch-black abyss). Hand-painted traditional gouache and watercolor impasto style matching the attached meadow far-background reference in brushwork, soft painterly edges, and paper grain. Upper 60%: translucent turquoise and cerulean sunlit water with gentle warm golden-white sunbeams streaming diagonally from the upper left beneath a softly shimmering water surface. Lower 40%: very distant pale teal-blue underwater reef ridges and rocky silhouettes fading into aquatic perspective with very low contrast. Bottom 25% stays soft, misty pale blue-green water haze with NO foreground seabed or sharp ledges. Horizontally seamless left-to-right edges. Forbidden: text, logo, characters, fish or sea creatures, close-up ruins, black outlines, neon colors, pitch-black darkness.
```

---

## 2. 中景层 `assets/art/underwater/bg-mid.webp`

- **规格**：2048×768，带透明 WebP，水平无缝，上空与下半部分透明（生图比例 `16:9`）
- **参考图**：`assets/art/meadow/bg-mid.webp`

### 中文提示词

```text
用途：2D 横版平台游戏的中景层，浅海海底遗迹与海带林
画法：手绘水粉与水彩厚涂，可见笔触和纸面颗粒，边缘柔和，自然浅海色系（碧蓝青绿、暖苔绿海带、风化浅灰石柱、淡金焦散光斑、冷靛蓝阴影），光源左上方暖色阳光
内容：画面中部一条连续舒展的海底中景带，包含零散分布、长满藤壶与青苔的古老风化石柱残垣、随水流轻柔摇曳的高挑海带林与柔和海礁坡；中对比度、细节丰富，整体比前景地形更轻更透
构图：横向首尾无缝可平铺；海带与石柱上方空白区必须为完全均匀纯白 (#FFFFFF)，底部 30% 平滑淡入纯白 (#FFFFFF) 以便透明抠出，与游戏地面同高的区域留空
尺寸：2048×768（宽画幅）
禁止：文字、logo、人物、鱼群或海洋生物角色、黑色描边、霓虹色、蓝色背景填充、假透明棋盘格
参考：附上已确认的草原中景基准图（meadow/bg-mid.webp），要求笔触、光源、细节密度与上下纯白隔离方式保持一致
```

### 英文直出提示词

```text
Wide panoramic 2D side-scrolling platformer MIDGROUND scenic layer (16:9 landscape), shallow sunlit underwater ruins and kelp forest theme, matching the attached meadow midground reference in gouache brushwork, soft edges, band composition, and medium contrast. Across the middle horizontal band: weathered ancient submerged stone pillars crusted with barnacles and green sea moss, swaying tall olive-teal kelp fronds, and gentle soft-edged coral-reef mounds kissed by warm upper-left underwater caustics. CRITICAL ISOLATION: entire upper area above the stone pillars and kelp MUST be completely empty flat uniform pure solid white (#FFFFFF); bottom 30% smoothly fades downward into completely flat pure solid white (#FFFFFF) with no foreground ground. Left and right edges match in height for seamless horizontal tiling. Forbidden: text, logo, characters, fish, sea creatures, black outlines, neon colors, blue water background fill, checkerboard grid.
```

---

## 3. 地形表皮条带 `assets/art/underwater/terrain-cap.webp`

- **规格**：1024×128，带透明 WebP，水平无缝，海苔与珊瑚向上伸出，底边平直（生图比例 `21:9` 或 `16:9`）
- **参考图**：`assets/art/meadow/bg-mid.webp` 与 `assets/art/meadow/terrain-body.webp`

### 中文提示词

```text
用途：2D 横版平台游戏的地形表皮条带，浅海苔藓与小珊瑚
画法：手绘水粉厚涂，可见利落笔触与细纸纹，明度对比和饱和度高于背景，自然色系（偏暖青绿海苔、柔和暖珊瑚红与赭黄小珊瑚枝、深蓝绿阴影），光源左上方暖色透水阳光
内容：严格二维正交侧视的水平连续海底苔藓与珊瑚表皮条带，贯穿左右边缘且高度平齐；上沿自然向上伸出饱满的青绿海苔簇、小片海草叶与零星几株低饱和暖色小珊瑚；下半部分为扎实青绿苔藓垫，底边平直利落，下方不带岩石块
构图：横向首尾无缝可平铺；上方空白区域完全留纯白 (#FFFFFF) 以便透明抠出，底边平直整齐，左右两端高度与密度一致
尺寸：宽横幅（最终规范为 1024×128）
禁止：文字、logo、人物、海洋生物角色、黑色粗描边、荧光霓虹色、底部深色岩块、透视斜角、假透明棋盘格
参考：附上已确认的草原基准图，要求水粉笔触、光源与细节密度保持一致
```

### 英文直出提示词

```text
Wide panoramic 2D side-scrolling platformer TERRAIN TOP SEA MOSS AND CORAL CAP strip texture, strictly flat 2D orthographic side elevation. Hand-painted traditional gouache impasto style matching the attached meadow reference brushwork and paper grain, with crisp readable contrast. Spanning edge-to-edge across the lower half at uniform height: a lush horizontal band of painted coastal sea moss (warm olive-teal sunlit upper-left tips, deep blue-green shaded base) with organic little seagrass tufts and sparse natural muted coral-terracotta and ochre small coral sprigs sticking upward. The bottom edge ends cleanly in a straight flat horizontal line with NO rock beneath. Entire empty region above the moss and coral MUST be completely flat uniform pure solid white (#FFFFFF) with no gradient or checkerboard. Left and right ends match in height and density for seamless horizontal tiling. Forbidden: text, logo, characters, fish, thick black outlines, neon pink/cyan, stone chunks below, perspective tilt, checkerboard.
```

---

## 4. 地形主体贴图 `assets/art/underwater/terrain-body.webp`

- **规格**：512×512，不透明 WebP，四方向无缝（生图比例 `1:1`）
- **参考图**：`assets/art/meadow/terrain-body.webp`

### 中文提示词

```text
用途：2D 横版平台游戏的地形主体贴图，浅海岩礁与水蚀古石截面
画法：手绘水粉厚涂，清晰可见笔触与细纸纹，明度对比和饱和度高于背景，形状扎实干净；光源左上方微暖焦散光，阴影偏深海蓝紫
内容：严格二维正交侧视的湿润海底岩礁截面铺满整幅正方形画面，包含水蚀圆润青灰海岩、沉稳灰蓝古石砌块肌理、细小贝壳化石斑点与微量深青苔缝，分布均匀无特大中心主体
构图：四方向无缝可平铺（上下左右均可衔接），无顶部苔藓、无水体天空、无暗角边框
尺寸：512×512（1:1 正方形）
禁止：顶部海苔珊瑚、天空、文字、logo、人物、海洋动物、黑色描边、霓虹色、暗角边框
参考：附上已确认的草原主体基准图（meadow/terrain-body.webp），要求水粉笔触尺度、石块疏密与明度对比保持一致
```

### 英文直出提示词

```text
1:1 square seamless tileable 2D platformer TERRAIN BODY cross-section texture, submerged coastal sea reef rock and water-worn ancient masonry, strictly flat 2D orthographic side view filling 100% edge-to-edge. Hand-painted traditional gouache impasto style matching the attached meadow terrain-body reference in brushwork scale, paper grain, and solid readable contrast. Natural horizontal-leaning layers of wet blue-gray coastal limestone, weathered sunken stone blocks, smooth sea-worn pebbles, tiny subtle shell flecks, and faint dark teal crevices (subtle warm sunlit upper-left edges, deep cool navy-violet shadows). Even visual density across the full square for 4-way seamless tiling. Forbidden: top moss/coral, open water, vignette, borders, text, logo, characters, sea creatures, black outlines, neon colors.
```
