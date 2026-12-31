/**
 * 第 9 关：《终极星野大合集》（终极多段大关 · 全部球体与机关集大成！）
 * 尺寸：5600 × 2200 · 主题：晴空草原（meadow） · 初始已解锁：肉球 + 气球 + 铁球
 * 结构：
 *   1. 草原起跑坡 → 冰面易碎桥星环段 → 浮空水泡 + 0.42G 轻重力圣域
 *   2. 铁球逆风刺廊（取橙印 #0）+ 推箱机关大厅（取蓝印 #1）
 *   3. 传送门飞跃至左上高空云塔 → 单向平台攀爬（取紫印 #2）
 *   4. 集齐三印开启高空星野天桥 → 加速斜坡 + 星环连弹冲刺终极荣耀旗！
 */
export const LEVEL_9 = {
  id: 'level-9',
  index: 8,
  title: '第九关 · 星野试炼合集',
  shortTitle: '星野试炼合集',
  theme: 'meadow',
  mechanicTag: '中章三球连切 · 冲锋方块王 Boss 战',
  introToast: '第九关：在星野试炼场运用三球连切登顶，迎战冲锋型机械方块王！',
  worldWidth: 6200,
  worldHeight: 2200,
  spawn: { x: 140, y: 1740 },
  initialBall: 'flesh',
  initialUnlockedBalls: ['flesh', 'balloon', 'iron'],
  environment: {
    gravityScale: 1.0,
    underwater: false,
  },

  platforms: [
    // === 第一幕：草原起跑与冰面易碎桥（底层 y=1800 -> 1700） ===
    { id: 'l9_start', x: 520, y: 1980, w: 1080, h: 360, kind: 'grass' },
    { id: 'l9_ice_run', x: 1580, y: 1920, w: 720, h: 480, kind: 'ice', surface: 'ice' },

    // === 第二幕：浮空水泡 + 轻重力圣域（中下层 y=1560）+ 三球连切秘宝井 ===
    { id: 'l9_swim_end', x: 3060, y: 1880, w: 560, h: 640, kind: 'grass' },
    { id: 'l9_combo_wall_l', x: 2594, y: 1215, w: 28, h: 140, kind: 'stone', floating: true },
    { id: 'l9_combo_wall_r', x: 2726, y: 1215, w: 28, h: 140, kind: 'stone', floating: true },

    // === 第三幕：铁球逆风刺廊 & 推箱门厅（右下 y=1620） ===
    { id: 'l9_iron_corridor', x: 4060, y: 1910, w: 1120, h: 580, kind: 'stone' },
    { id: 'l9_puzzle_hall', x: 5040, y: 1910, w: 1120, h: 580, kind: 'grass' },
    { id: 'l9_puz_gate_roof', x: 5160, y: 1320, w: 96, h: 420, kind: 'stone', floating: true },

    // === 第四幕：传送至左上高空云塔（y=1020 -> 580，单向平台攀登取紫印！） ===
    { id: 'l9_tower_base', x: 640, y: 1060, w: 1040, h: 80, kind: 'grass', floating: true },
    { id: 'l9_tower_mid', x: 1180, y: 800, w: 540, h: 52, kind: 'stone', floating: true },

    // === 第五幕：星野高空三印天桥 + 大斜坡星环冲刺高潮（y=560 -> 440） ===
    { id: 'l9_sky_start', x: 2040, y: 600, w: 920, h: 80, kind: 'grass', floating: true },
    { id: 'l9_final_gate_roof', x: 2420, y: 240, w: 96, h: 440, kind: 'stone', floating: true },
    { id: 'l9_sky_slide', x: 3200, y: 640, w: 1040, h: 80, kind: 'grass', floating: true },
    { id: 'l9_goal_plat', x: 5500, y: 660, w: 1320, h: 420, kind: 'grass', floating: true },

    { id: 'l9_wall_l', x: -24, y: 1100, w: 48, h: 2300, kind: 'stone' },
    { id: 'l9_wall_r', x: 6224, y: 1100, w: 48, h: 2300, kind: 'stone' },
  ],

  slopes: [
    // 起跑热身坡
    {
      id: 'l9_intro_slope',
      verts: [
        { x: 620, y: 1800 },
        { x: 820, y: 1800 },
        { x: 820, y: 1740 },
      ],
      kind: 'grass',
    },
    // 终章高潮高速下冲滑坡（贴合 l9_sky_slide 顶面 y=600）
    {
      id: 'l9_climax_slope',
      verts: [
        { x: 2800, y: 520 },
        { x: 3180, y: 600 },
        { x: 2800, y: 600 },
      ],
      kind: 'grass',
    },
  ],

  oneWayPlatforms: [
    { id: 'l9_ow_1', x: 1000, y: 1620, w: 180, h: 22 },
    { id: 'l9_ow_t1', x: 860, y: 900, w: 200, h: 22 },
    { id: 'l9_ow_t2', x: 1480, y: 680, w: 220, h: 22 },
  ],

  crumblePlatforms: [
    { id: 'l9_cr_ice', x: 2040, y: 1640, w: 120, h: 26, kind: 'ice-fragile', delayTicks: 42, respawnTicks: 155 },
    { id: 'l9_cr_sky', x: 4060, y: 580, w: 120, h: 26, kind: 'sky-fragile', delayTicks: 42, respawnTicks: 155 },
  ],

  bumpers: [
    { id: 'l9_bmp_1', x: 2220, y: 1520, r: 28, bounceSpeed: 11.4 },
    { id: 'l9_bmp_climax_1', x: 4320, y: 520, r: 30, bounceSpeed: 12.2 },
    { id: 'l9_bmp_climax_2', x: 4580, y: 460, r: 30, bounceSpeed: 12.0 },
    { id: 'l9_bmp_climax_3', x: 4780, y: 520, r: 28, bounceSpeed: 11.8 },
  ],

  windZones: [
    // 第二幕三球连切上升气流：气球乘风升空 → 空中切铁球砸穿双层裂纹井拿星 → 落水切气球上浮！
    { id: 'l9_combo_wind', x: 2340, y: 1320, w: 130, h: 360, fx: 0, fy: -0.95, maxVy: -8.8, kind: 'wind' },
    // 铁球逆风刺廊（向右返回无阻，向左吹退肉球与气球！）
    { id: 'l9_iron_head', x: 4060, y: 1520, w: 560, h: 200, fx: -1.65, fy: 0, maxVx: -4.2, kind: 'wind' },
    // 云塔上升风柱
    { id: 'l9_tower_up', x: 1480, y: 840, w: 150, h: 480, fx: 0, fy: -0.92, maxVy: -8.8, kind: 'wind' },
    // 终章高速冲刺顺风推进流！
    { id: 'l9_climax_boost', x: 4200, y: 440, w: 860, h: 240, fx: 0.30, fy: -0.14, maxVx: 8.2, kind: 'boost' },
  ],

  // 第二幕轻重力星域 + 浮空水泡游泳池
  gravityZones: [
    { id: 'l9_lowg', x: 2420, y: 1420, w: 560, h: 440, gravityScale: 0.42 },
  ],
  swimZones: [
    { id: 'l9_swim', x: 2660, y: 1480, w: 460, h: 320 },
  ],

  ballPickups: [],
  springs: [
    { id: 'l9_spr_1', x: 960, y: 1788, w: 56, h: 24, launchVy: -15.8 },
    { id: 'l9_spr_climax', x: 3680, y: 588, w: 56, h: 24, launchVy: -16.8 },
  ],

  crates: [
    { id: 'l9_crate', x: 4720, y: 1586, size: 48 },
  ],

  switches: [
    { id: 'l9_sw_puz', x: 4960, y: 1612, w: 64, h: 16, targetGateId: 'l9_puz_gate', latch: true },
  ],

  gates: [
    { id: 'l9_puz_gate', x: 5160, y: 1560, w: 36, h: 120, openOffsetY: -126 },
    { id: 'l9_final_gate', x: 2420, y: 500, w: 40, h: 120, openOffsetY: -126 },
  ],

  keys: [
    { id: 'l9_key_iron', x: 4180, y: 1540, targetGateId: 'l9_final_gate', colorIdx: 0 },
    { id: 'l9_key_puz', x: 5340, y: 1540, targetGateId: 'l9_final_gate', colorIdx: 1 },
    { id: 'l9_key_tower', x: 1180, y: 710, targetGateId: 'l9_final_gate', colorIdx: 2 },
  ],

  // 传送门连接右下推箱大厅末端 → 左上高空云塔起点！
  portals: [
    { id: 'pt_l9_to_tower', x: 5440, y: 1575, targetId: 'pt_l9_tower_in', colorIdx: 2 },
    { id: 'pt_l9_tower_in', x: 320, y: 975, targetId: 'pt_l9_to_tower', colorIdx: 2 },
  ],

  movingPlatforms: [],
  waterZones: [],

  spikes: [
    { id: 'l9_spk_ice', x: 1580, y: 1668, w: 96, h: 24 },
    { id: 'l9_spk_iron', x: 4060, y: 1608, w: 384, h: 24 },
    { id: 'l9_spk_tower', x: 640, y: 1008, w: 128, h: 24 },
  ],

  enemies: [
    { id: 'l9_en_1', kind: 'charger', x: 1380, y: 1660, size: 36, minX: 1280, maxX: 1480 },
    { id: 'l9_en_2', kind: 'armored', x: 4820, y: 1600, size: 38, minX: 4740, maxX: 4910 },
    { id: 'l9_en_3', kind: 'drone', x: 1060, y: 710, size: 36, minX: 980, maxX: 1160 },
  ],

  crackedBlocks: [
    // 三球连切秘宝井上下裂纹封口（从上方铁球重砸一键贯通拿星入水！）
    { id: 'l9_crk_top_1', x: 2634, y: 1155, w: 52, h: 36 },
    { id: 'l9_crk_top_2', x: 2686, y: 1155, w: 52, h: 36 },
    { id: 'l9_crk_bot_1', x: 2634, y: 1275, w: 52, h: 36 },
    { id: 'l9_crk_bot_2', x: 2686, y: 1275, w: 52, h: 36 },
    { id: 'l9_crk_1', x: 3440, y: 572, w: 56, h: 56 },
    { id: 'l9_crk_2', x: 3496, y: 572, w: 56, h: 56 },
  ],

  boss: {
    id: 'mega-cube-boss',
    name: '巨型机械方块王',
    archetype: 'charger',
    x: 5540,
    y: 402,
    floorY: 402,
    minX: 5080,
    maxX: 5840,
    triggerX: 4970,
    maxHp: 3,
    size: 96,
  },

  signs: [
    { x: 1160, y: 1700, angleDeg: 0, label: '冰面+水泡' },
    { x: 2340, y: 1470, angleDeg: -90, label: '气球升→铁球砸' },
    { x: 3560, y: 1520, angleDeg: 0, label: '铁球逆风' },
    { x: 5440, y: 1490, angleDeg: -90, label: '传送至云塔' },
    { x: 1480, y: 940, angleDeg: -90, label: '登顶冲刺' },
    { x: 2760, y: 500, angleDeg: 0, label: '高空冲刺!' },
  ],

  stars: [
    { id: 'l9_st_1', x: 460, y: 1720 },
    { id: 'l9_st_2', x: 1580, y: 1500 },
    { id: 'l9_st_3', x: 2660, y: 1215 }, // 三球连切秘宝井专属星！
    { id: 'l9_st_4', x: 4060, y: 1540 },
    { id: 'l9_st_5', x: 4960, y: 1520 },
    { id: 'l9_st_6', x: 640, y: 860 },
    { id: 'l9_st_7', x: 3260, y: 470 },
    { id: 'l9_st_8', x: 4580, y: 340 },
  ],

  checkpoints: [
    { id: 'l9_cp_1', x: 2980, y: 1528 },
    { id: 'l9_cp_2', x: 4600, y: 1588 },
    { id: 'l9_cp_3', x: 460, y: 988 },
    { id: 'l9_cp_4', x: 2120, y: 528 },
    { id: 'l9_cp_boss', x: 4920, y: 418 },
  ],

  goal: { x: 6040, y: 400 },
};
