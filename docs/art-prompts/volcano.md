# 火山主题（volcano）厚涂出图提示词（4 张）

> 严格遵守 `docs/VISUAL_OVERHAUL.md` 第 3.2 节版权红线与第 5、6 节规格。
> **主题氛围**：黄昏，烟雾弥漫的紫天；主色调：灰紫、炭黑。
> **关键红线（第 2、5 节）**：熔岩橙**只**用在游戏层的熔岩！远景和中景严禁大面积亮红或亮橙天空，否则会淹没红球主角！
> **重要**：每张均以已确认的草原基准图对应层作为风格参考。

---

## 1. 远景层 `assets/art/volcano/bg-far.webp`

- **规格**：2048×1024，不透明 WebP，水平首尾无缝（生图比例 `16:9` 或 `2:1`）
- **参考图**：`assets/art/meadow/bg-far.webp`

### 中文提示词

```text
用途：2D 横版平台游戏的远景层，火山地带（烟雾弥漫的黄昏紫天）
画法：手绘水粉与水彩厚涂，可见柔和笔触和纸面颗粒，边缘柔和，低饱和自然色系（灰紫暮空、烟灰褐、淡冷紫雾），光源左上方微弱黄昏余晖
内容：上半部分 60% 为烟雾弥漫的灰紫色黄昏天空与厚重舒缓的灰紫火山烟云（顶部带极克制的浅暖灰粉余光，底部偏冷灰紫）；下半部分 40% 为空气透视极强的灰紫远山与远处冒着淡灰青烟的火山锥剪影，低对比、只留剪影，底部 25% 保持淡灰紫火山薄雾
构图：横向首尾无缝可平铺；远景低对比、偏灰紫偏淡、只留轮廓；绝不画大面积鲜红或炽橙色火焰与熔岩，以免干扰红色主角；底部 25% 留空为薄雾
尺寸：2048×1024（宽画幅）
禁止：文字、logo、人物、动物角色、火焰角色、鲜红天空、大片亮橙熔岩瀑布、黑色描边、霓虹色、锐利前景物体
参考：附上已确认的草原远景基准图（meadow/bg-far.webp），要求水粉笔触、云烟体积感与低对比远景层次保持一致
```

### 英文直出提示词

```text
2D side-scrolling platformer FAR BACKGROUND panoramic illustration (16:9 / 2:1 landscape), volcanic dusk theme. Hand-painted traditional gouache and watercolor impasto style matching the attached meadow far-background reference in brushwork, soft edges, paper grain, and calm low-contrast depth. Upper 60%: smoky dusty-violet and muted lavender-slate dusk sky with heavy, billowing volcanic ash clouds (subtle pale dusty-rose top-left dusk light, cool gray-purple undersides). Lower 40%: very distant pale muted gray-violet volcanic mountain ridges and a distant smoking volcano cone silhouette releasing soft gray plume smoke, low contrast only. Bottom 25% stays pale smoky dusty-purple haze with NO foreground rock or ledges. CRITICAL COLOR RULE: keep the entire sky and mountains muted dusty-violet and smoky slate gray — NO bright red sky, NO bright orange lava flows, so a red player character stands out clearly. Horizontally seamless left-to-right edges. Forbidden: text, logo, characters, fire creatures, bright red/orange sky, glowing lava falls, black outlines, neon colors.
```

---

## 2. 中景层 `assets/art/volcano/bg-mid.webp`

- **规格**：2048×768，带透明 WebP，水平无缝，上空与下半部分透明（生图比例 `16:9`）
- **参考图**：`assets/art/meadow/bg-mid.webp`

### 中文提示词

```text
用途：2D 横版平台游戏的中景层，火山灰坡与焦黑枯树
画法：手绘水粉与水彩厚涂，可见笔触和纸面颗粒，边缘柔和，自然火山灰紫色系（炭紫灰、烟褐灰、浅紫灰火山灰坡、左上方极淡暖灰余晖），避免高饱和红色
内容：画面中部一条连续舒展的火山灰丘陵带，坡上散落着姿态苍劲的焦黑枯树枝干与风化灰褐岩堆；中对比度、细节比远景丰富，但整体保持灰紫薄雾感，比前景玄武岩地形更淡更轻
构图：横向首尾无缝可平铺；枯树梢与山坡上方空白区必须为完全均匀纯白 (#FFFFFF)，底部 30% 平滑淡入纯白 (#FFFFFF) 以便透明抠出，与游戏地面同高的区域留空
尺寸：2048×768（宽画幅）
禁止：文字、logo、人物、动物角色、亮红熔岩、火焰、黑色描边、霓虹色、紫灰天空背景填充、假透明棋盘格
参考：附上已确认的草原中景基准图（meadow/bg-mid.webp），要求笔触、光源、细节密度与上下纯白隔离方式保持一致
```

### 英文直出提示词

```text
Wide panoramic 2D side-scrolling platformer MIDGROUND scenic layer (16:9 landscape), volcanic ash hills and charred dead trees theme, matching the attached meadow midground reference in gouache brushwork, soft painterly edges, band layout, and medium contrast. Across the middle horizontal band: rolling smoky gray-violet volcanic ash slopes, weathered muted charcoal-brown rock outcrops, and sparse gnarled charred dead tree silhouettes softly lit from the upper left by muted dusk light. Keep values medium and slightly hazy (lighter than foreground terrain), with NO glowing red/orange lava. CRITICAL ISOLATION: entire upper area above the dead trees and ash hills MUST be completely empty flat uniform pure solid white (#FFFFFF); bottom 30% smoothly fades downward into completely flat pure solid white (#FFFFFF). Left and right edges match in height for seamless horizontal tiling. Forbidden: text, logo, characters, animals, flames, bright red or orange glow, black outlines, neon colors, sky fill, checkerboard grid.
```

---

## 3. 地形表皮条带 `assets/art/volcano/terrain-cap.webp`

- **规格**：1024×128，带透明 WebP，水平无缝，棱角分明的玄武岩表层、裂缝透出极克制微光，底边平直（生图比例 `21:9` 或 `16:9`）
- **参考图**：`assets/art/meadow/bg-mid.webp` 与 `assets/art/meadow/terrain-body.webp`

### 中文提示词

```text
用途：2D 横版平台游戏的地形表皮条带，火山玄武岩表层（裂缝透微光）
画法：手绘水粉厚涂，可见利落笔触与细纸纹，明度对比高于背景，形状干净硬朗；光源左上方淡暖灰，阴影偏深灰紫炭黑
内容：严格二维正交侧视的水平连续玄武岩顶层表皮条带，贯穿左右边缘且高度平齐；顶面为风化平缓但略有起伏的炭灰玄武岩块边缘（受光面偏浅暖灰紫），岩块细缝深处偶尔透出一丝极克制的暗琥珀微光；下半部分为扎实玄武岩缘，底边平直利落
构图：横向首尾无缝可平铺；岩石顶缘上方空白区域完全留纯白 (#FFFFFF) 以便透明抠出，底边平直整齐，左右两端高度与密度一致
尺寸：宽横幅（最终规范为 1024×128）
禁止：文字、logo、人物、动物角色、熊熊明火、大面积亮红橙色、黑色纯黑死块、霓虹色、透视斜角、假透明棋盘格
参考：附上已确认的草原基准图，要求水粉笔触、光源与细节密度保持一致
```

### 英文直出提示词

```text
Wide panoramic 2D side-scrolling platformer TERRAIN TOP BASALT CAP strip texture, strictly flat 2D orthographic side elevation. Hand-painted traditional gouache impasto style matching the attached meadow reference brushwork and paper grain, with crisp readable contrast. Spanning edge-to-edge across the lower half at uniform height: a solid horizontal band of dark matte charcoal-slate volcanic basalt slabs with slightly craggy flat-topped upper rim (warm pale ash-gray upper-left lit bevels, cool deep purple-charcoal shadows) and tiny restrained subtle amber-ochre embers glimmering deep inside a few narrow cracks (NO bright flames, NO loud orange wash). Bottom edge ends cleanly in a straight horizontal line. Entire empty region above the rock rim MUST be completely flat uniform pure solid white (#FFFFFF) with no gradient or checkerboard. Left and right ends match in height for seamless horizontal tiling. Forbidden: text, logo, characters, flames, bright red-orange glow, pure black, neon colors, perspective tilt, checkerboard.
```

---

## 4. 地形主体贴图 `assets/art/volcano/terrain-body.webp`

- **规格**：512×512，不透明 WebP，四方向无缝（生图比例 `1:1`）
- **参考图**：`assets/art/meadow/terrain-body.webp`

### 中文提示词

```text
用途：2D 横版平台游戏的地形主体贴图，火山深炭玄武岩截面
画法：手绘水粉厚涂，清晰可见厚重笔触与细纸纹，明度对比高于背景，形状扎实干净；光源左上方微灰暖光，阴影偏深紫黑炭色
内容：严格二维正交侧视的深炭灰玄武岩层截面铺满整幅正方形画面，包含自然层叠的哑光炭灰火山岩、冷紫灰碎石块与少量内敛深岩缝（仅极细微隐约暗暖色岩脉，不刺眼），分布均匀无特大中心主体
构图：四方向无缝可平铺（上下左右均可衔接），无顶部岩缘、无天空、无暗角边框
尺寸：512×512（1:1 正方形）
禁止：大面积亮红或亮橙熔岩、天空、文字、logo、人物、动物角色、纯黑死块、霓虹色、暗角边框
参考：附上已确认的草原主体基准图（meadow/terrain-body.webp），要求水粉笔触尺度、岩块疏密与明度对比保持一致
```

### 英文直出提示词

```text
1:1 square seamless tileable 2D platformer TERRAIN BODY cross-section texture, dark volcanic basalt rock strata, strictly flat 2D orthographic side view filling 100% edge-to-edge. Hand-painted traditional gouache impasto style matching the attached meadow terrain-body reference in brushwork scale, paper grain, and solid readable contrast. Natural layered matte charcoal-gray basalt rock, angular volcanic stones with muted ash-gray upper-left highlights and cool deep violet-charcoal shadows, plus a few very subtle hairline dark-ochre heat seams (restrained, never bright neon orange). Even visual density across the full square for 4-way seamless tiling. Forbidden: large glowing lava pools, flames, sky, vignette, borders, text, logo, characters, pure flat black, neon colors.
```
