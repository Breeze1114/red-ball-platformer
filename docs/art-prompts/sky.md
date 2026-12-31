# 云巅主题（sky）厚涂出图提示词（4 张）

> 严格遵守 `docs/VISUAL_OVERHAUL.md` 第 3.2 节版权红线（严禁复刻任何既有作品的浮空巨树城或机器人形象）与第 5、6 节规格。
> **主题氛围**：午后金色阳光，高耸的积雨云；主色调：暖金、天蓝、苔绿。
> **重要**：每张均以已确认的草原基准图对应层作为风格参考。

---

## 1. 远景层 `assets/art/sky/bg-far.webp`

- **规格**：2048×1024，不透明 WebP，水平首尾无缝（生图比例 `16:9` 或 `2:1`）
- **参考图**：`assets/art/meadow/bg-far.webp`

### 中文提示词

```text
用途：2D 横版平台游戏的远景层，云巅高空（午后金色阳光与高耸云山）
画法：手绘水粉与水彩厚涂，可见柔和笔触和温润纸面颗粒，边缘柔和，自然色系（清澈高空天蓝、暖金奶油白受光云顶、淡蓝紫与暖桃灰云影），光源左上方午后金色阳光
内容：开阔壮丽的高空午后云海，画面中上部为清朗天蓝中拔地而起的高耸积雨云山（受午后金色阳光照耀的暖金白圆润云顶，底部泛淡冷紫蓝云影）；下半部分为层层远退的淡蓝白柔和云海雾气，空气透视极强、低对比，底部 25% 为轻柔淡暖金白与淡蓝云雾
构图：横向首尾无缝可平铺；远景低对比、宏阔通透；底部 25% 保持轻盈云雾，不画硬边石台或可踩踏地面
尺寸：2048×1024（宽画幅）
禁止：文字、logo、人物、动物角色、飞船、机器人、巨树空中城堡、彩色大彩虹、黑色描边、霓虹色、锐利前景物体
参考：附上已确认的草原远景基准图（meadow/bg-far.webp），要求水粉积云笔触、纸纹与低对比高空景深保持一致
```

### 英文直出提示词

```text
2D side-scrolling platformer FAR BACKGROUND panoramic illustration (16:9 / 2:1 landscape), afternoon golden sunlit cloud peaks theme. Hand-painted traditional gouache and watercolor impasto style matching the attached meadow far-background reference in brushwork, soft painterly edges, and warm paper grain. Upper 65%: radiant clear azure-cerulean afternoon sky filled with towering, majestic sunlit cumulonimbus cloud mountains — glowing warm golden-cream sunlit tops and soft cool periwinkle-blue undersides. Lower 35%: distant receding seas of pale airy clouds fading with strong aerial perspective into soft misty pale gold-and-blue cloud vapor across the bottom 25%, with NO solid platforms or sharp foreground edges. Horizontally seamless left-to-right edges. Forbidden: text, logo, characters, airships, robots, floating tree-castles, neon rainbows, black outlines, sharp foreground objects.
```

---

## 2. 中景层 `assets/art/sky/bg-mid.webp`

- **规格**：2048×768，带透明 WebP，水平无缝，上空与下半部分透明（生图比例 `16:9`）
- **参考图**：`assets/art/meadow/bg-mid.webp`

### 中文提示词

```text
用途：2D 横版平台游戏的中景层，云巅爬满藤蔓青苔的浮空石砌遗迹
画法：手绘水粉与水彩厚涂，可见笔触和纸面颗粒，边缘柔和，自然午后色系（风化暖米石块、青翠与金色苔藓、柔垂绿藤、冷蓝紫石影），光源左上方午后金色阳光
内容：画面中部一条疏朗有致的云巅中景带，几座原创的、彼此错落的古朴风化浮空小石岛与半塌石砌拱门残柱，石块表面爬满青苔与垂落藤蔓，底部收尖处柔和隐入云雾；中对比度、细节丰富，整体轻盈柔和低于前景地形对比度
构图：横向首尾无缝可平铺；遗迹上方天空必须为完全均匀纯白 (#FFFFFF)，底部 30% 平滑淡入纯白 (#FFFFFF) 以便透明抠出，与游戏地面同高的区域留空
尺寸：2048×768（宽画幅）
禁止：文字、logo、人物、机器人、巨树空中城堡、飞船、希腊神庙尖顶剪贴画、黑色描边、霓虹色、蓝天背景填充、假透明棋盘格
参考：附上已确认的草原中景基准图（meadow/bg-mid.webp），要求水粉笔触、光源、细节密度与上下纯白隔离方式保持一致
```

### 英文直出提示词

```text
Wide panoramic 2D side-scrolling platformer MIDGROUND scenic layer (16:9 landscape), sunlit floating weathered stone ruins draped in vines and moss, matching the attached meadow midground reference in gouache brushwork, soft painterly edges, band layout, and medium contrast. Across the middle horizontal band: scattered small original weathered limestone floating islets and ruined mossy stone archways draped with hanging green vines and golden-olive moss, softly tapered rock bottoms dissolving gently into mist, bathed in warm upper-left golden afternoon light with cool blue-violet shadows. CRITICAL ISOLATION: entire upper area above the floating stone ruins MUST be completely empty flat uniform pure solid white (#FFFFFF); bottom 30% smoothly fades downward into completely flat pure solid white (#FFFFFF). Left and right edges match in height for seamless horizontal tiling. Forbidden: text, logo, characters, robots, giant tree-castles, airships, generic white temple clip-art, black outlines, neon colors, blue sky fill, checkerboard grid.
```

---

## 3. 地形表皮条带 `assets/art/sky/terrain-cap.webp`

- **规格**：1024×128，带透明 WebP，水平无缝，风化石阶带金色苔藓，底边平直（生图比例 `21:9` 或 `16:9`）
- **参考图**：`assets/art/meadow/bg-mid.webp` 与 `assets/art/meadow/terrain-body.webp`

### 中文提示词

```text
用途：2D 横版平台游戏的地形表皮条带，云巅风化石阶与金色苔藓
画法：手绘水粉厚涂，可见利落笔触与细纸纹，明度对比和饱和度高于背景，形状干净扎实；光源左上方午后暖金阳光，阴影偏冷灰紫
内容：严格二维正交侧视的水平连续古老风化石阶顶沿表皮条带，贯穿左右边缘且高度平齐；主体为温润暖米色风化石板顶缘，石缝与上沿自然生长着一簇簇毛绒感金色苔藓、嫩青绿草芽与细小垂藤；下半部分为扎实风化石缘，底边平直利落
构图：横向首尾无缝可平铺；石缘与苔藓上方空白区域完全留纯白 (#FFFFFF) 以便透明抠出，底边平直整齐，左右两端厚度与高度一致
尺寸：宽横幅（最终规范为 1024×128）
禁止：文字、logo、人物、动物角色、亮金金属条、黑色粗描边、霓虹色、透视斜角、假透明棋盘格
参考：附上已确认的草原基准图，要求水粉笔触、光源与细节密度保持一致
```

### 英文直出提示词

```text
Wide panoramic 2D side-scrolling platformer TERRAIN TOP WEATHERED STONE & GOLDEN MOSS CAP strip texture, strictly flat 2D orthographic side elevation. Hand-painted traditional gouache impasto style matching the attached meadow reference brushwork and paper grain, with crisp readable contrast. Spanning edge-to-edge across the lower half at uniform height: a solid horizontal band of ancient weathered warm-ivory limestone flagstones and stone edging, topped with organic tufts of warm sunlit golden-olive moss, tiny soft green shoots, and delicate moss patches along stone cracks (warm golden afternoon top-left light, cool soft violet-gray underside shadow), ending cleanly in a straight flat horizontal bottom edge. Entire empty region above the mossy stone top MUST be completely flat uniform pure solid white (#FFFFFF) with no gradient or checkerboard. Left and right ends match in height for seamless horizontal tiling. Forbidden: text, logo, characters, shiny metallic gold bars, thick black outlines, neon colors, perspective tilt, checkerboard.
```

---

## 4. 地形主体贴图 `assets/art/sky/terrain-body.webp`

- **规格**：512×512，不透明 WebP，四方向无缝（生图比例 `1:1`）
- **参考图**：`assets/art/meadow/terrain-body.webp`

### 中文提示词

```text
用途：2D 横版平台游戏的地形主体贴图，云巅风化古石砌块截面
画法：手绘水粉厚涂，清晰可见丰厚笔触与细纸纹，明度对比和饱和度高于背景（避免惨白米色与云层混淆），形状扎实干净；光源左上方午后暖金光，阴影偏冷灰紫褐
内容：严格二维正交侧视的风化古老石砌墙与岩石截面铺满整幅正方形画面，包含错缝叠砌的暖赭石米灰风化石块、细碎风化裂纹、石缝间少量沉稳苔绿与冷灰紫阴影，整体明度中等偏实以便在亮云背景下清晰可读，分布均匀无特大中心主体
构图：四方向无缝可平铺（上下左右均可衔接），无顶部石阶、无天空、无暗角边框
尺寸：512×512（1:1 正方形）
禁止：惨白发亮大理石、霓虹金线、天空、文字、logo、人物、黑色描边、暗角边框
参考：附上已确认的草原主体基准图（meadow/terrain-body.webp），要求水粉笔触尺度、石块疏密与明度对比保持一致
```

### 英文直出提示词

```text
1:1 square seamless tileable 2D platformer TERRAIN BODY cross-section texture, weathered ancient warm sandstone and mossy limestone masonry, strictly flat 2D orthographic side view filling 100% edge-to-edge. Hand-painted traditional gouache impasto style matching the attached meadow terrain-body reference in brushwork scale, paper grain, and solid readable mid-tone contrast (rich warm weathered travertine, ochre-stone, and muted taupe masonry so it stands out clearly against bright clouds, NOT blinding pale white). Irregular weathered coursed stone blocks with subtle chipped edges, cool slate-violet mortar shadows, and tiny traces of aged olive moss in crevices. Even visual density across the full square for 4-way seamless tiling. Forbidden: blinding pure white marble, shiny gold trim, sky, vignette, borders, text, logo, characters, black outlines.
```
