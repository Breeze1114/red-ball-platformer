# 冰原主题（ice）厚涂出图提示词（4 张）

> 严格遵守 `docs/VISUAL_OVERHAUL.md` 第 3.2 节版权红线与第 5、6 节规格。
> **主题氛围**：冬日清晨，低角度淡金阳光；主色调：淡金、雪白、冷蓝阴影；左上暖色晨光、右下冷蓝紫影。
> **重要**：生成以下 4 张图时，**每张都以已确认的草原基准图对应层为风格参考**（不要拿上一张输出当参考）。

---

## 1. 远景层 `assets/art/ice/bg-far.webp`

- **规格**：2048×1024，不透明 WebP，水平首尾无缝（生图比例 `16:9` 或 `2:1`）
- **参考图**：`assets/art/meadow/bg-far.webp`（保持相同水粉厚涂笔触、空气透视雾感与构图重心）

### 中文提示词

```text
用途：2D 横版平台游戏的远景层，冰原（冬日清晨）
画法：手绘水粉与水彩厚涂，可见柔和笔触和温润纸面颗粒，边缘柔和，自然色系（淡金晨曦、暖雪白、淡晴灰蓝、冷蓝紫阴影），光源左上方低角度淡金阳光
内容：上半部分 60% 为澄澈冬日清晨天空，带有受低角度淡金晨光染暖的层云与松软积云（顶部暖淡金白，底部淡冷蓝灰）；下半部分 40% 为空气透视极强的淡蓝灰远方雪峰轮廓，山脊柔和、低对比，底部 25% 柔和淡入淡蓝白清晨雪雾
构图：横向首尾无缝可平铺；远景低对比、偏蓝偏淡、只留轮廓；底部 25% 为柔和空旷雪雾，不画可踩踏前景雪地或硬边地形
尺寸：2048×1024（宽画幅）
禁止：文字、logo、人物、动物角色、建筑特写、黑色描边、霓虹色、极光荧光绿、锐利前景物体
参考：附上已确认的草原远景基准图（meadow/bg-far.webp），要求水粉笔触、光源方向、空气透视强度和细节密度保持一致
```

### 英文直出提示词

```text
2D side-scrolling platformer FAR BACKGROUND panoramic illustration (16:9 / 2:1 landscape), winter dawn snowfields theme. Hand-painted traditional gouache and watercolor impasto style matching the attached meadow far-background reference in brushwork, soft edges, warm paper grain, and aerial perspective. Upper 60%: clear winter morning sky with soft sunlit clouds tinted warm pale gold on upper-left edges and cool pale blue-gray underneath. Lower 40%: very distant pale cool-blue snow-capped mountain peaks in soft low-contrast silhouettes fading with strong atmospheric haze. Bottom 25% must remain pale misty morning snow haze with NO foreground ground, NO sharp ledges, and NO walkable-looking slopes. Horizontally seamless matching left and right horizon height. Forbidden: text, logo, characters, animals, close-up buildings, black outlines, neon aurora colors, sharp foreground objects.
```

---

## 2. 中景层 `assets/art/ice/bg-mid.webp`

- **规格**：2048×768，带透明 WebP，水平无缝，上空与下半部分透明（生图比例 `16:9`）
- **参考图**：`assets/art/meadow/bg-mid.webp`（保持相同横带构图、纯白隔离与空气雾感）

### 中文提示词

```text
用途：2D 横版平台游戏的中景层，冰原（冬日清晨）
画法：手绘水粉与水彩厚涂，可见笔触和纸面颗粒，边缘柔和，自然冬日色系（暖白积雪、苍绿灰蓝杉树、淡金晨光高光、冷蓝紫阴影），光源左上方低角度淡金阳光
内容：画面中部一条连续舒展的冬日丘陵带，覆盖厚雪的杉树林疏密有致地分布于柔和雪坡之间，树冠向阳面带一点淡金晨光、背光面偏冷蓝灰；中对比度、细节比远景丰富，但整体比前景地形更轻更柔
构图：横向首尾无缝可平铺；树梢与雪坡上方天空完全留纯白 (#FFFFFF)，底部 30% 平滑淡入纯白 (#FFFFFF) 以便透明抠出，与游戏地面同高的区域留空
尺寸：2048×768（宽画幅）
禁止：文字、logo、人物、动物角色、建筑特写、黑色描边、霓虹色、天空蓝色背景、假透明棋盘格
参考：附上已确认的草原中景基准图（meadow/bg-mid.webp），要求笔触、光源、细节密度与上下纯白隔离方式保持一致
```

### 英文直出提示词

```text
Wide panoramic 2D side-scrolling platformer MIDGROUND scenic layer (16:9 landscape), winter dawn theme, matching the attached meadow midground reference in gouache brushwork, soft painterly edges, layout band, and medium atmospheric contrast. Across the middle horizontal band: gentle rolling snow-covered hills and groves of snow-laden spruce and fir conifers, sunlit on upper-left tips with warm pale golden morning light and cool slate-blue shadows. CRITICAL ISOLATION: entire upper sky above the treetops MUST be completely empty uniform pure solid white (#FFFFFF); bottom 30% below the snow hills smoothly fades into completely flat pure solid white (#FFFFFF) with no foreground ledges. Left and right edges match in height for seamless horizontal tiling. Forbidden: text, logo, characters, animals, black outlines, neon colors, blue sky fill, clouds, checkerboard grid.
```

---

## 3. 地形表皮条带 `assets/art/ice/terrain-cap.webp`

- **规格**：1024×128，带透明 WebP，水平无缝，雪檐向上隆起、底边可带少量细短冰棱或平直（生图比例 `21:9` 或 `16:9`）
- **参考图**：`assets/art/meadow/bg-mid.webp` 与 `assets/art/meadow/terrain-body.webp`

### 中文提示词

```text
用途：2D 横版平台游戏的地形表皮条带，冰原雪檐与冰棱
画法：手绘水粉厚涂，可见清晰笔触与纸面颗粒，明度对比和饱和度高于背景，形状干净利落；光源左上方低角度淡金晨光，阴影偏冷蓝紫
内容：严格二维正交侧视的水平连续积雪表皮条带，贯穿左右边缘且高度平齐；顶面为厚实饱满、轻微起伏的暖白雪檐（向阳面微暖淡金白），下缘略带自然冷蓝阴影与零星小冰晶冰棱，底边整体平齐规整
构图：横向首尾无缝可平铺；雪檐上方空白区域完全留纯白 (#FFFFFF) 以便透明抠出，底边平直不带深色岩石，左右两端厚度与高度一致
尺寸：宽横幅（最终规范为 1024×128）
禁止：文字、logo、人物、动物角色、黑色粗描边、霓虹青蓝、底部岩石泥土、透视斜角、假透明棋盘格
参考：附上已确认的草原基准图，要求水粉笔触、光源与细节密度保持一致
```

### 英文直出提示词

```text
Wide panoramic 2D side-scrolling platformer TERRAIN TOP SNOW CAP strip texture, strictly flat 2D orthographic side elevation. Hand-painted traditional gouache impasto style matching the attached meadow reference brushwork and paper grain, with clean readable contrast. Spanning edge-to-edge across the lower half at uniform height: a thick, lush band of hand-painted snow crust and snowdrifts, warm creamy sunlit white on top-left ridges, cool pale cerulean-violet shadows beneath, with subtle tiny crystalline icicle accents along a clean straight bottom edge (NO dark rock below). Entire empty area above the snow crest MUST be flat uniform pure solid white (#FFFFFF) with no gradient or checkerboard. Left and right ends match in thickness for seamless horizontal tiling. Forbidden: text, logo, characters, animals, thick black outlines, neon cyan, dark stone below, perspective tilt, checkerboard.
```

---

## 4. 地形主体贴图 `assets/art/ice/terrain-body.webp`

- **规格**：512×512，不透明 WebP，四方向无缝（生图比例 `1:1`）
- **参考图**：`assets/art/meadow/terrain-body.webp`（保持相同层理节奏、笔触大小与对比度）

### 中文提示词

```text
用途：2D 横版平台游戏的地形主体贴图，冰原冻岩与冰层截面
画法：手绘水粉厚涂，清晰可见笔触与细纸纹，明度对比和饱和度高于背景，形状扎实干净；光源左上方微暖淡金，阴影偏冷蓝灰紫
内容：严格二维正交侧视的冰川岩层与蓝灰坚冰截面铺满整幅正方形画面，包含自然层叠的冷灰蓝页岩、磨圆寒地石块与夹杂其中的半透明冰脉纹理（左上受淡暖光、底部偏冷靛蓝阴影），分布均匀无特大中心主体
构图：四方向无缝可平铺（上下左右衔接自然），无雪檐、无天空、无暗角与边框
尺寸：512×512（1:1 正方形）
禁止：顶面积雪、天空、文字、logo、人物、动物角色、黑色描边、荧光亮蓝、暗角边框
参考：附上已确认的草原主体基准图（meadow/terrain-body.webp），要求水粉笔触尺度、层理密度与明度对比保持一致
```

### 英文直出提示词

```text
1:1 square seamless tileable 2D platformer TERRAIN BODY cross-section texture, winter glacier rock and frozen ice strata, strictly flat 2D orthographic side view filling 100% edge-to-edge. Hand-painted traditional gouache impasto style matching the attached meadow terrain-body reference in brushwork scale, paper grain, and solid readable contrast. Natural horizontal-leaning layers of cool slate-blue glacial rock, muted blue-gray frozen shale, embedded rounded cold stones, and subtle matte pale-ice veins (subtle warm-pale upper-left edge light, deep cool indigo-violet underside shadows). Even visual density across the full square for 4-way seamless tiling (top-bottom and left-right). Forbidden: top snow cap, sky, vignette, borders, text, logo, characters, black outlines, neon cyan.
```
