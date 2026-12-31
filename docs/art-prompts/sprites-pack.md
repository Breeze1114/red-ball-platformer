# 方向 1 · 主角、敌人、Boss 与高频物理道具厚涂精灵提示词（16 张）

> **统一美术锚点**：与现有 6 大主题水粉厚涂背景（参考 `assets/art/meadow/bg-far.webp`、`terrain-body.webp`）保持同一本绘本的质感。
> **通用核心规则（务必遵守，方便 `scripts/process_assets.py` 一键无损抠图）**：
> 1. **纯白底隔离**：所有 16 张均要求**完全均匀的纯白背景 `#FFFFFF`**，物体外部**绝不画地面投影/灰影/棋盘格/发光外晕**。
> 2. **闭合有色描边**：物体最外轮廓必须有一圈清晰、闭合的**深色有色描边**（深棕/深红/深钢蓝，不用死黑），这样自动漫水抠图绝不会误伤物体内部的眼白或高光。
> 3. **统一受光**：主光来自**左上方（暖色柔光）**，阴影落在**右下方（微偏冷蓝紫）**，整体哑光水粉质感（不要塑料反光、不要 3D 渲染感）。
> 4. **生图存放目录**：请将生好的原图保存到 `prototypes/red-ball/assets/art/_raw/sprites/`，文件名按下文每节标题命名（`.png` / `.jpg` / `.webp` 均可），放好后告诉我即可一键批处理裁剪并接入游戏。

---

## A 组 · 核心主角与敌人（最高优先级 · 8 张，先出这 8 张质感立刻翻天覆地）

> **设计巧思**：3 个主角球体与 Boss 主体均要求**不画眼睛/五官**，这样球体在游戏中随物理高速旋转时不会出现“脸跟着倒转”的穿帮，同时完美叠加程序实时眨眼、看速度方向、受击/开心/眩晕的活体表情层！

### 1. 红球本体 `hero-flesh.png`（纯净无纹路版）
- **生图比例**：`1:1`（推荐 1024×1024）
- **参考图**：`assets/art/illustrations/story-panel-1.webp`（参考里面那颗干净明亮的纯红小球！）

**中文提示词**
```text
用途：2D 横版平台游戏主角“红球”的纯红球体贴图（不含五官、不含任何条纹或图案）
画法：手绘水粉与水彩厚涂，可见柔和细腻笔触与纸面颗粒，明亮鲜活的暖樱桃红（#E04634），闭合深红棕色手绘外描边，光源来自左上方暖阳光，右下方为柔和自然的绯红阴影与微弱暖光底边反光
内容：画面正中一颗圆润饱满、干净纯粹的哑光鲜红色橡胶小球，表面**完全纯净没有任何条纹、色带、斑点或纹理**，只在左上方有一小块清透柔和的浅粉白高光；球面上绝对不要画任何眼睛、嘴巴、五官或文字
构图：严格正圆居中，四周留约 15% 空白；背景必须是完全均匀的纯白 (#FFFFFF)，无地面投影、无外发光
禁止：条纹、色带、花纹、疤痕、暗斑、眼睛、嘴巴、五官、地面阴影、灰色背景、棋盘格、3D塑料反光、文字
```

**英文直出提示词**
```text
2D platformer game sprite of a single clean, smooth, bright cherry-crimson bouncy rubber ball (#E04634), COMPLETELY PLAIN SOLID RED SURFACE WITH NO STRIPES, NO BANDS, NO PATTERNS, NO SPOTS, AND NO FACE/EYES/MOUTH. Hand-painted traditional gouache and watercolor storybook style matching the adorable red ball in the attached meadow story reference: cheerful bright warm crimson-red body, one soft matte pale-peach upper-left sunlight highlight, gentle warm ruby lower-right shading with a subtle warm bounced-light rim at the bottom, enclosed by a clean continuous dark-crimson hand-painted outline. Strictly centered perfect circle with 15% clean margin on a completely flat uniform pure solid white (#FFFFFF) background. NO stripes, NO bands, NO markings, NO face, NO eyes, NO drop shadow, NO glow halo, NO 3D glossy plastic look, NO checkerboard, NO text.
```

---

### 2. 气球形态本体 `hero-balloon.png`（轻盈纯圆无嘴无纹版）
- **生图比例**：`1:1`
- **参考图**：`assets/art/illustrations/story-panel-3.webp`（参考左侧那颗清透轻盈的粉气球！）

**中文提示词**
```text
用途：2D 横版平台游戏主角“气球形态”的纯圆球体贴图（不含五官、不含条纹、不含气球嘴和绳子，靠清透轻盈质感体现漂浮感）
画法：手绘水粉与水彩厚涂，细腻纸纹与温柔通透笔触，明快粉嫩的樱花莓粉色（#F48FB1），闭合柔和深玫红色手绘外描边，光源来自左上方柔光
内容：画面正中一颗完美正圆、饱满轻盈、微微半透明的粉嫩空气气球圆球，表面完全纯净没有任何条纹、色带或斑点；左上方有一大块清透明亮的乳白月牙形空气光泽高光和一个小圆亮点，右下方是极柔和的浅莓粉过渡阴影，边缘透出轻飘飘的充气轻盈感；绝对不要画气球嘴、气球结、系绳或任何五官眼睛
构图：严格正圆居中，四周留 15% 白边；背景必须是完全均匀的纯白 (#FFFFFF)，无阴影、无外光晕
禁止：气球嘴、气球结、绳子、条纹、色带、眼睛、嘴巴、五官、地面阴影、外发光、3D玻璃球、棋盘格、文字
```

**英文直出提示词**
```text
2D platformer game sprite of a single clean, airy, buoyant pastel sakura-pink balloon sphere (#F48FB1), PERFECT SMOOTH CIRCLE WITH NO BALLOON KNOT, NO NOZZLE, NO STRING, NO STRIPES, NO BANDS, AND NO FACE/EYES/MOUTH. Hand-painted traditional gouache and watercolor storybook style matching the airy pink balloon form on the left of the attached story-panel-3 reference: lightweight semi-translucent puffed pastel-pink surface conveying extreme lightness and floatiness, one crisp bright milky-white crescent sheen highlight plus a tiny sparkle dot on the upper-left, very soft rosy-berry lower-right shading with a luminous airy bottom rim, enclosed by a clean continuous soft dark-rose hand-painted outline. Strictly centered perfect circle with 15% margin on a completely flat uniform pure solid white (#FFFFFF) background. NO knot, NO nozzle, NO string, NO stripes, NO bands, NO face, NO eyes, NO drop shadow, NO outer glow, NO 3D render, NO checkerboard, NO text.
```

---

### 3. 铁球形态本体 `hero-iron.png`
- **生图比例**：`1:1`

**中文提示词**
```text
用途：2D 横版平台游戏主角“铁球形态”的纯球体贴图（不含五官）
画法：手绘水粉厚涂，有锻打金属笔触和微弱纸纹颗粒，哑光冷钢蓝灰色（#718193），闭合深铁蓝色手绘描边，左上清脆金属受光、右下深冷铁影
内容：画面正中一颗沉重扎实的锻铁圆球，表面交叉包覆十字形深钢带并钉有 8 颗精致厚实的手绘金属铆钉，左上方有一道利落的手绘哑光钢白高光；球面上绝对不要画任何眼睛、嘴巴或五官
构图：严格正圆居中，留 15% 白边；完全均匀纯白背景 (#FFFFFF)，无投影、无火花
禁止：眼睛、嘴巴、五官、地面阴影、锈迹杂乱、3D写实金属球、棋盘格、文字
```

**英文直出提示词**
```text
2D platformer game sprite of a heavy forged iron ball (matte cool steel blue-gray #718193), NO FACE, NO EYES, NO MOUTH. Hand-painted traditional gouache impasto illustration style with visible painterly brushwork, subtle hammered metal texture, crisscrossed dark-iron riveted straps with 8 sturdy hand-painted rivets, crisp upper-left matte pale-steel highlight, deep slate-indigo lower-right shadow, and a clean closed dark-iron outline. Strictly centered perfect circle with 15% margin on a completely flat uniform pure solid white (#FFFFFF) background. NO drop shadow, NO sparks, NO 3D photorealistic chrome, NO checkerboard, NO text, NO face.
```

---

### 4. 普通石块小怪 `enemy-minion.png`
- **生图比例**：`1:1`

**中文提示词**
```text
用途：2D 横版平台游戏普通敌怪“坏石块小兵”单张精灵
画法：手绘水粉厚涂，可见柔和笔触与细纸纹，哑光炭紫灰色岩石质感（#4F4C54），闭合深紫黑有色描边，左上暖灰受光、右下冷紫阴影
内容：一只正面略偏右侧视的圆角正方形石块小怪物，性格暴躁可爱；表面有轻微手绘石纹与磕碰小缺口，正中画两只紧皱粗眉下的怒视大眼（米白眼白 + 深红瞳孔）和一张倔强抿起的锯齿小嘴；整体轮廓方正紧凑、无手脚
构图：正面正交居中，四周留 15% 白边；完全均匀纯白背景 (#FFFFFF)，无阴影
禁止：手脚、武器、地面阴影、纯黑死块、3D渲染、多个角色、棋盘格、文字
```

**英文直出提示词**
```text
2D side-scrolling platformer enemy sprite of a single grumpy matte charcoal-slate stone cube minion (#4F4C54), strictly front-facing orthographic 2D view, slightly rounded square silhouette with NO arms and NO legs. Hand-painted traditional gouache storybook illustration style with painterly rock brushwork, tiny chipped edge details, warm upper-left ash highlight, cool deep plum-slate lower-right shadow, and a clean closed dark-plum outline. Expressive angry cartoon face: furrowed heavy brows, cream-white eyes with fierce crimson pupils, small clenched grumpy frown. Centered with 15% margin on a completely flat uniform pure solid white (#FFFFFF) background. NO drop shadow, NO extra characters, NO 3D render, NO checkerboard, NO text.
```

---

### 5. 铁甲刺盔怪 `enemy-armored.png`
- **生图比例**：`1:1`

**中文提示词**
```text
用途：2D 横版平台游戏重装敌怪“铁甲刺盔方块怪”单张精灵（需铁球才能踩碎）
画法：手绘水粉厚涂，可见笔触与锻铁颗粒，冷钢灰装甲配暗红钢刺，闭合深钢蓝描边，左上受光右下冷影
内容：一只圆角方形重装甲钢铁方块怪，四周有铆钉铁板边框，头顶牢固焊着三根醒目的暗绯红色金属尖刺（直观传达不可轻易踩头），正面护目缝里露出一双凶狠发红的发光怒眼；无手脚
构图：正面正交居中，留 15% 白边；完全均匀纯白背景 (#FFFFFF)，无投影
禁止：手脚、地面阴影、火焰特效、3D渲染、棋盘格、文字
```

**英文直出提示词**
```text
2D platformer enemy sprite of a single armored spiked-helmet metal cube enemy, strictly orthographic front view, NO arms, NO legs. Hand-painted traditional gouache storybook style matching painterly brushwork and paper grain: heavy riveted cool steel-gray square armor body (#5E6A7A), topped with three bold matte crimson-red metal spikes (#C9473A) clearly signaling danger from above, fierce glowing red eyes glaring from a narrow dark visor slot, warm upper-left metallic bevel highlight, cool deep navy-slate shadow, clean closed dark-steel outline. Centered with 15% margin on a completely flat uniform pure solid white (#FFFFFF) background. NO ground shadow, NO glow outside outline, NO 3D render, NO checkerboard, NO text.
```

---

### 6. 浮空晶翼怪 `enemy-drone.png`
- **生图比例**：`4:3` 或 `1:1`

**中文提示词**
```text
用途：2D 横版平台游戏空中巡逻敌怪“浮空晶翼小怪”单张精灵
画法：手绘水粉与水彩厚涂，细腻纸纹与温柔笔触，紫蓝水晶质感主体配半透明浅银蓝双翼，闭合深靛紫描边
内容：一只漂浮在空中的小巧紫蓝色宝石方块小精灵，两侧长着一对轻盈灵动的手绘昆虫/水晶小翅膀（自然张开呈对称剪影），正面是一双明亮暖金色的好奇大圆眼；整体造型灵巧可爱又带一点调皮
构图：严格居中，留 15% 白边；完全均匀纯白背景 (#FFFFFF)，无外发光晕、无地面阴影
禁止：外围荧光晕染、激光、地面阴影、3D渲染、棋盘格、文字
```

**英文直出提示词**
```text
2D platformer flying enemy sprite of a single floating winged crystal cube sprite, orthographic front view. Hand-painted traditional gouache and watercolor storybook style: compact rounded square amethyst-indigo crystal body (#645A9E) with warm upper-left lavender facet highlights and deep violet-slate shadows, a pair of delicate symmetrical pale ice-blue translucent hand-painted wings extending to left and right, two bright warm-gold mischievous round eyes, clean closed dark-indigo outline around both body and wings. Centered with 15% margin on a completely flat uniform pure solid white (#FFFFFF) background. NO outer glow, NO drop shadow, NO 3D render, NO checkerboard, NO text.
```

---

### 7. 狂奔牛角方块怪 `enemy-charger.png`
- **生图比例**：`1:1`

**中文提示词**
```text
用途：2D 横版平台游戏冲锋敌怪“狂奔牛角方块怪”单张精灵
画法：手绘水粉厚涂，厚实笔触与纸纹，深赤陶红棕岩甲质感，闭合深褐红描边
内容：一只性格暴躁的方形红褐岩石牛角怪，左右顶角长出一对向上弯曲的象牙白厚实弯牛角，正面有凶悍倒八字怒眉、瞪大的米白怒眼和一个精致的暗金色金属鼻环；无手脚，造型敦实极具冲撞力量感
构图：正面正交居中，留 15% 白边；完全均匀纯白背景 (#FFFFFF)，无阴影
禁止：手脚、火焰烟雾、地面阴影、3D渲染、棋盘格、文字
```

**英文直出提示词**
```text
2D platformer charging enemy sprite of a single fierce horned bull-cube monster, orthographic front view, NO arms, NO legs. Hand-painted traditional gouache storybook style: sturdy rounded-square terracotta-burgundy stone body (#7D3830) with painterly rock brushwork, a pair of thick ivory-cream curved bull horns sprouting from the upper-left and upper-right corners, intense furrowed brows, wide cream eyes, and a warm antique-gold nose ring at the lower center, enclosed by a clean closed dark-mahogany outline. Centered with 15% margin on a completely flat uniform pure solid white (#FFFFFF) background. NO smoke, NO fire, NO drop shadow, NO 3D render, NO checkerboard, NO text.
```

---

### 8. 终局巨型机械方块王本体 `boss-body.png`
- **生图比例**：`1:1`（推荐 1024×1024）

**中文提示词**
```text
用途：2D 横版平台游戏终局 Boss“巨型机械方块王”的装甲主体精灵（中央预留暗色护目槽，不画具体瞳孔以便程序切换怒目/眩晕表情）
画法：手绘水粉厚涂，质感厚重精致，可见丰富笔触与纸纹，深炭紫钢装甲配古铜暗金王冠，闭合深紫黑描边，左上暖光右下冷影
内容：一座威严霸气的巨型圆角方形机械堡垒方块王：头顶镶嵌一顶锯齿尖角暗金色钢铁王冠（点缀红宝石），机身由多层铆钉铁板与深灰紫装甲拼接而成，正面中央是一条宽阔凹陷的深黑炭色机械护目面罩槽（槽内保持深暗纯净，不画眼睛），下方是一张威严的钢铁格栅嘴部；无手脚
构图：正面正交居中，留 12% 白边；完全均匀纯白背景 (#FFFFFF)，无阴影、无光效
禁止：眼睛、瞳孔、激光、外发光、地面阴影、3D写实金属、棋盘格、文字
```

**英文直出提示词**
```text
2D platformer final BOSS sprite of a towering Mechanical Cube King fortress monster, strictly orthographic front view, NO arms, NO legs, NO eyes (leave the wide recessed dark mechanical visor slot across the upper-center face completely dark and empty so dynamic glowing/stunned eyes can be overlaid in-game). Hand-painted traditional gouache storybook illustration style: massive heavily riveted slate-violet iron cube body (#4A4558) with layered armor plates, bolts, and weathered gouache brushwork, crowned on top with an imposing jagged antique-gold iron crown set with a muted crimson gem, and a fierce metal grille jaw along the lower front. Clean closed dark-charcoal outline. Centered with 12% margin on a completely flat uniform pure solid white (#FFFFFF) background. NO eyes, NO lasers, NO outer glow, NO drop shadow, NO 3D render, NO checkerboard, NO text.
```

---

## B 组 · 核心高频道具与 4 种物理机关（8 张）

### 9. 收集金星 `prop-star.png`
- **生图比例**：`1:1`

**中文提示词**
```text
用途：2D 横版平台游戏核心收集品“暖金五角星”精灵
画法：手绘水粉厚涂，温暖复古童话绘本质感，可见细微笔触，柔和暖金黄色（#E8B339）与焦糖金暗部，闭合暖深棕描边
内容：一颗饱满圆润、带微微立体鼓起感的手绘五角星，左上方有奶油浅金哑光高光，右下方有暖琥珀阴影，形态可爱讨喜像手工雕刻的木金星辰
构图：正面居中，留 18% 白边；完全均匀纯白背景 (#FFFFFF)，绝不画外部光晕或星芒散点
禁止：外发光光晕、周围飘浮小亮点、地面阴影、刺眼霓虹黄、3D金属、棋盘格、文字
```

**英文直出提示词**
```text
2D platformer collectible sprite of a single plump hand-carved warm golden five-pointed star (#E8B339), orthographic front view. Hand-painted traditional gouache storybook style with soft painterly brush texture, slightly rounded friendly star tips, creamy pale-gold upper-left highlight, warm caramel-amber lower-right bevel shading, and a clean closed warm-brown outline. Centered with 18% margin on a completely flat uniform pure solid white (#FFFFFF) background. NO outer glow halo, NO floating sparkles outside the outline, NO drop shadow, NO 3D metallic render, NO checkerboard, NO text.
```

---

### 10. 可推松木箱 `prop-crate.png`
- **生图比例**：`1:1`

**中文提示词**
```text
用途：2D 横版平台游戏物理道具“可推松木箱”精灵
画法：手绘水粉厚涂，清晰可见温暖木纹笔触与细纸纹，蜂蜜松木暖褐色调，闭合深木棕描边，左上受光右下微暗
内容：严格二维正交正视图的正方形手工木箱，四边有厚实木框架、四角带小颗深灰铁钉，中间凹陷木板配一条斜向加固木条，整体扎实干净、绘本风浓郁
构图：严格正方形居中，留 12% 白边；完全均匀纯白背景 (#FFFFFF)，无透视斜角、无阴影
禁止：3D透视侧面、地面阴影、破损碎片、文字数字、棋盘格
```

**英文直出提示词**
```text
2D platformer physics prop sprite of a single square wooden pushable crate, strictly flat 2D orthographic front elevation (no 3D perspective sides). Hand-painted traditional gouache storybook illustration style: warm honey-pine wooden boards (#C98A4B) with painterly wood grain texture, sturdy outer frame, diagonal cross-brace timber plank, tiny matte dark-iron corner nails, warm upper-left highlights, deeper umber lower-right inner bevel shadows, and a clean closed dark-brown outline. Centered square with 12% margin on a completely flat uniform pure solid white (#FFFFFF) background. NO perspective tilt, NO drop shadow, NO text, NO checkerboard.
```

---

### 11. 可推炸药箱 `prop-bomb-crate.png`
- **生图比例**：`1:1`

**中文提示词**
```text
用途：2D 横版平台游戏物理机关“炼金炸药木箱”精灵
画法：手绘水粉厚涂，复古童话绘本风，砖红木箱配暖黄警示横带，闭合深褐红描边
内容：严格二维正交正视图的正方形砖红色加固炸药木箱，中部横贯一条手绘暖金黄色金属腰带，腰带正中画一枚简洁醒目的复古黑铁圆炸弹图标（带一丁点小火花，无任何字母如 TNT），四角有铁钉铆固
构图：严格正方形居中，留 12% 白边；完全均匀纯白背景 (#FFFFFF)，无透视、无外部火花、无阴影
禁止：TNT字母、任何文字、3D透视、箱外爆炸火焰、地面阴影、棋盘格
```

**英文直出提示词**
```text
2D platformer physics prop sprite of a single square red wooden bomb crate, strictly flat 2D orthographic front view (NO letters, NO "TNT" text). Hand-painted traditional gouache storybook style: deep brick-red painted wooden crate (#B83B2C) reinforced with iron corner bolts, a horizontal warm ochre-yellow warning band across the middle bearing a simple iconic dark-iron round bomb emblem with a tiny painted spark inside the band. Clean closed dark-mahogany outline. Centered square with 12% margin on a completely flat uniform pure solid white (#FFFFFF) background. NO text, NO letters, NO perspective sides, NO outer flames, NO drop shadow, NO checkerboard.
```

---

### 12. 铁球可砸裂纹石砖 `prop-cracked-block.png`
- **生图比例**：`1:1`

**中文提示词**
```text
用途：2D 横版平台游戏可破坏机关“裂纹风化石砖”精灵（可被铁球重砸或炸药箱轰碎）
画法：手绘水粉厚涂，清晰粗糙石料笔触，暖灰褐风化古石配裂缝里透出的克制暖金微光，闭合深石棕描边
内容：严格二维正交正视图的正方形古旧风化石块，表面布满明显交错的深色蜘蛛网裂纹，裂纹深处隐约透出一缕温暖的琥珀金光（一眼即可看出“脆弱可击碎”），边缘略有凿痕
构图：严格正方形居中，留 10% 白边；完全均匀纯白背景 (#FFFFFF)，无外部光晕、无阴影
禁止：3D透视、箱外碎石飞溅、外发光晕、文字、棋盘格
```

**英文直出提示词**
```text
2D platformer destructible block sprite of a single square weathered cracked stone block, strictly flat 2D orthographic front view. Hand-painted traditional gouache storybook style: warm taupe-sandstone masonry block (#99846B) with rich stone brush texture, dramatic crisscrossing deep dark cracks across the face with subtle warm golden-amber glimmer tucked inside the crevices (instantly readable as breakable), enclosed by a clean closed dark-umber outline. Centered square with 10% margin on a completely flat uniform pure solid white (#FFFFFF) background. NO outer glow, NO flying debris, NO perspective tilt, NO drop shadow, NO text, NO checkerboard.
```

---

### 13. 危险荆棘尖刺排 `prop-spikes.png`
- **生图比例**：`16:9` 或 `2:1`（横长条）

**中文提示词**
```text
用途：2D 横版平台游戏陷阱“铁红危险尖刺排”贴图
画法：手绘水粉厚涂，利落干净笔触，暗铁底座配绯红金属尖刺，闭合深紫红描边
内容：严格二维正交侧视图的一排整齐尖刺（共 4 根等高锋利三角铁刺），底部固定在一块低矮厚实的深灰铁条底座上，尖刺为醒目哑光危险赤红色（#BD3B2E），左侧受光偏暖亮红、右侧为深红冷影，底边完全水平整齐
构图：水平横置居中，四周留 15% 空白；完全均匀纯白背景 (#FFFFFF)，无阴影
禁止：血迹、3D透视、地面泥土、杂乱背景、棋盘格、文字
```

**英文直出提示词**
```text
2D platformer hazard sprite of a horizontal row of 4 sharp crimson-red metal spikes mounted on a low dark-iron base bar, strictly flat 2D orthographic side elevation. Hand-painted traditional gouache storybook style: four uniform sharp matte danger-red triangular spikes (#BD3B2E) with warm pale-coral upper-left lit edge and deep wine-red right shadow, anchored to a flat-bottomed dark charcoal-iron strip, enclosed by a clean closed dark-burgundy outline. Horizontally centered with 15% margin on a completely flat uniform pure solid white (#FFFFFF) background. NO blood, NO dirt, NO drop shadow, NO 3D perspective, NO checkerboard, NO text.
```

---

### 14. 弹簧跳板 `prop-spring.png`
- **生图比例**：`4:3` 或 `1:1`

**中文提示词**
```text
用途：2D 横版平台游戏机关“蓝顶机械弹簧跳板”精灵
画法：手绘水粉厚涂，复古机械绘本风，钢蓝圆润缓冲垫 + 暖银金属螺旋弹簧 + 灰铁底座，闭合深蓝灰描边
内容：严格二维正交侧视图的弹性跳板：顶部是一块圆润厚实的哑光钢蓝色（#4B7AA6）缓冲顶盖，中间是两圈清晰的暖银灰金属弹簧线圈，底部是平直沉稳的深铁灰固定底座
构图：正面居中，留 15% 白边；完全均匀纯白背景 (#FFFFFF)，无阴影、无运动线
禁止：动作速度线、箭头文字、地面阴影、3D透视、棋盘格
```

**英文直出提示词**
```text
2D platformer bounce pad sprite of a mechanical spring pad, strictly flat 2D orthographic side view. Hand-painted traditional gouache storybook style: a cushioned rounded matte steel-blue top cap (#4B7AA6) with pale sky-blue upper-left highlight, supported by visible thick warm-silver coiled metal spring rings in the middle, resting on a flat dark-iron base plate, clean closed dark-navy outline. Centered with 15% margin on a completely flat uniform pure solid white (#FFFFFF) background. NO motion lines, NO arrows, NO drop shadow, NO 3D perspective, NO checkerboard, NO text.
```

---

### 15. 巨型滚石 `prop-boulder.png`
- **生图比例**：`1:1`

**中文提示词**
```text
用途：2D 横版平台游戏追逐机关“巨型花岗岩滚石”精灵
画法：手绘水粉厚涂，粗犷有力岩石笔触与丰富纸纹，暖灰岩与冷褐紫阴影，闭合深褐黑描边
内容：一颗轮廓近似正圆、表面略有天然凿刻感与深色岩纹裂隙的巨型花岗岩滚石，带有几处浅灰岩斑和微小青苔点缀（滚动旋转时极其有份量感），左上方受暖光、右下方偏冷暗
构图：严格居中近似正圆，留 12% 白边；完全均匀纯白背景 (#FFFFFF)，无尘埃、无阴影
禁止：五官人脸、烟尘粒子、地面阴影、3D写实照片、棋盘格、文字
```

**英文直出提示词**
```text
2D platformer hazard sprite of a massive rolling granite boulder, nearly circular silhouette with natural chiseled rock facets, orthographic view. Hand-painted traditional gouache impasto storybook style: weathered warm gray-taupe stone (#857C73) with rich painterly rock cracks, pale mineral patches, and subtle mossy crevices so rotation reads dramatically, warm upper-left light, cool deep brown-violet lower-right shadow, enclosed by a clean closed dark-charcoal outline. Centered with 12% margin on a completely flat uniform pure solid white (#FFFFFF) background. NO face, NO dust clouds, NO drop shadow, NO 3D photorealism, NO checkerboard, NO text.
```

---

### 16. 跷跷板 / 风车木梁 `prop-seesaw-plank.png`
- **生图比例**：`21:9` 或 `16:9`（超扁水平长木板）

**中文提示词**
```text
用途：2D 横版平台游戏物理机关“加固长木板”（用于跷跷板与风车踏板）
画法：手绘水粉厚涂，暖橡木厚实纹理笔触与纸纹，左右两端包铁箍，闭合深木棕描边
内容：严格二维正交侧视图的一根水平修长厚实木梁，两端与正中央各包着一圈铆钉深钢灰铁箍，木板顶面受左上暖阳呈浅蜜糖木色、底面偏暖深褐阴影，整体平直工整
构图：水平居中横贯画面中段（宽高比约 8:1），上下左右留足纯白空白；完全均匀纯白背景 (#FFFFFF)，无支架、无阴影
禁止：三角底座支架、3D透视倾斜、地面阴影、棋盘格、文字
```

**英文直出提示词**
```text
2D platformer physics prop sprite of a single long horizontal reinforced timber beam plank (for seesaw and windmill blades), strictly flat 2D orthographic side elevation, aspect ratio roughly 8:1 wide and flat. Hand-painted traditional gouache storybook style: sturdy warm oak wood plank (#C28645) with painterly grain, wrapped with riveted matte dark-steel metal bands at both ends and the exact center, warm pale-honey top highlight, deeper umber bottom edge, clean closed dark-brown outline. Centered horizontally on a completely flat uniform pure solid white (#FFFFFF) background. NO fulcrum stand, NO pivot triangle, NO perspective tilt, NO drop shadow, NO checkerboard, NO text.
```
