/**
 * 第 4 关：《铁甲荆棘窟》（解锁铁球 · U型下潜返程结构）
 * 尺寸：4600 × 1460 · 主题：赤焰火山（volcano） · 初始已解锁：肉球 + 气球 -> 途中解锁铁球
 * 路线：上层向右（铁球过刺+气球乘热气流） → 右端下潜竖井 → 下层向左（铁球顶强风过刺） → 左侧热气流升上顶层终点！
 */
export const LEVEL_8 = {
  id: 'level-4',
  index: 3,
  title: '第四关 · 铁甲荆棘窟',
  shortTitle: '铁甲荆棘窟',
  theme: 'volcano',
  mechanicTag: '解锁铁球 · U型返程 · 防刺抗风',
  introToast: '第四关：解锁铁球！上层向右潜入熔窟，再顶风向左返程登顶！',
  worldWidth: 4600,
  worldHeight: 1460,
  spawn: { x: 360, y: 500 },
  initialBall: 'flesh',
  initialUnlockedBalls: ['flesh', 'balloon'],
  environment: {
    gravityScale: 1.0,
    underwater: false,
  },

  platforms: [
    // 上层左侧出生台与超长刺桥（x: 240..1280, 顶面 y=550，左侧留 240px 升顶出口竖井！）
    { id: 'l4_up_start', x: 760, y: 610, w: 1040, h: 120, kind: 'obsidian', floating: true },
    // 上层热气流下方托底石板（避免失误掉落直接跳过 U 型前半段）
    { id: 'l4_up_safety', x: 1570, y: 740, w: 620, h: 48, kind: 'obsidian', floating: true },
    // 上层中部热气流落脚台（顶面 y=540）
    { id: 'l4_up_mid', x: 2220, y: 600, w: 720, h: 120, kind: 'obsidian', floating: true },
    // 上层右端高台（顶面 y=560，右侧留 480px 宽下潜竖井 x: 3980..4460）
    { id: 'l4_up_right', x: 3440, y: 620, w: 1080, h: 120, kind: 'obsidian', floating: true },

    // 下层贯穿熔岩窟底板（顶面 y=1160，上方留足 480px 超宽洞窟高度！）
    { id: 'l4_low_right', x: 3820, y: 1310, w: 1560, h: 300, kind: 'obsidian' },
    { id: 'l4_low_mid', x: 2150, y: 1310, w: 1780, h: 300, kind: 'obsidian' },
    { id: 'l4_low_left', x: 630, y: 1310, w: 1260, h: 300, kind: 'obsidian' },

    // 下层返回闸门上方隔断墙
    { id: 'l4_low_gate_roof', x: 1180, y: 860, w: 96, h: 360, kind: 'obsidian', floating: true },

    // 顶层荣耀终点浮台（位于起点正上方 y=308，开局一眼就能看见目标！）
    { id: 'l4_goal_plat', x: 780, y: 340, w: 540, h: 64, kind: 'obsidian', floating: true },

    // 右侧与左侧边界墙
    { id: 'l4_wall_l', x: -24, y: 730, w: 48, h: 1600, kind: 'obsidian' },
    { id: 'l4_wall_r', x: 4624, y: 730, w: 48, h: 1600, kind: 'obsidian' },
  ],

  slopes: [],

  oneWayPlatforms: [
    { id: 'l4_ow_shaft_1', x: 4240, y: 760, w: 220, h: 22 },
    { id: 'l4_ow_shaft_2', x: 4240, y: 970, w: 220, h: 22 },
    { id: 'l4_ow_top', x: 340, y: 380, w: 160, h: 22 },
  ],

  crumblePlatforms: [
    { id: 'l4_cr_1', x: 2740, y: 550, w: 116, h: 26, kind: 'lava-fragile', delayTicks: 42, respawnTicks: 160 },
  ],

  bumpers: [],

  windZones: [
    // 上层热气流（复用气球跨过悬空断口！）
    { id: 'l4_therm_up', x: 1570, y: 540, w: 170, h: 460, fx: 0, fy: -0.92, maxVy: -8.6, kind: 'thermal' },
    // 下层向右强风（向左返程时肉球/气球被吹回，只有铁球 0.18x 抗风逆行！）
    { id: 'l4_wind_back', x: 2450, y: 1060, w: 680, h: 200, fx: 1.65, fy: 0, maxVx: 4.2, kind: 'thermal' },
    // 左侧开放竖井升顶大热气流柱（把玩家从下层 y=1160 直送上顶层 y=308 终点！）
    { id: 'l4_therm_exit', x: 120, y: 720, w: 190, h: 860, fx: 0, fy: -1.16, maxVy: -9.8, kind: 'thermal' },
  ],

  gravityZones: [],
  swimZones: [],
  keys: [],
  portals: [],

  ballPickups: [
    { id: 'bp_l4_iron', x: 520, y: 504, ballType: 'iron' },
  ],

  springs: [
    { id: 'l4_spr_shaft', x: 4380, y: 1148, w: 56, h: 24, launchVy: -15.0 },
  ],

  crates: [
    { id: 'l4_crate_low', x: 1540, y: 1126, size: 48 },
  ],

  switches: [
    { id: 'l4_sw_low', x: 1360, y: 1152, w: 64, h: 16, targetGateId: 'l4_gate_low', latch: true },
  ],
  gates: [
    { id: 'l4_gate_low', x: 1180, y: 1100, w: 36, h: 120, openOffsetY: -126 },
  ],

  movingPlatforms: [],
  waterZones: [],

  spikes: [
    { id: 'l4_spk_up', x: 920, y: 538, w: 360, h: 24 },
    { id: 'l4_spk_low_1', x: 2450, y: 1148, w: 320, h: 24 },
    { id: 'l4_spk_low_2', x: 3220, y: 1148, w: 224, h: 24 },
  ],

  enemies: [
    { id: 'l4_en_1', kind: 'charger', x: 2220, y: 520, size: 36, minX: 2060, maxX: 2380 },
    { id: 'l4_en_2', kind: 'armored', x: 3560, y: 1140, size: 38, minX: 3440, maxX: 3680 },
  ],

  crackedBlocks: [
    { id: 'l4_crk_1', x: 1940, y: 1132, w: 56, h: 56 },
    { id: 'l4_crk_2', x: 1940, y: 1076, w: 56, h: 56 },
  ],

  signs: [
    { x: 4160, y: 500, angleDeg: 90, label: '下潜返程' },
    { x: 3820, y: 1090, angleDeg: 180, label: '铁球顶风向左' },
    { x: 120, y: 1040, angleDeg: -90, label: '乘热气流登顶' },
  ],

  stars: [
    { id: 'l4_st_1', x: 840, y: 495 },
    { id: 'l4_st_2', x: 1020, y: 495 },
    { id: 'l4_st_3', x: 1570, y: 440 },
    { id: 'l4_st_4', x: 2740, y: 460 },
    { id: 'l4_st_5', x: 4240, y: 860 },
    { id: 'l4_st_6', x: 2450, y: 1085 },
    { id: 'l4_st_7', x: 120, y: 650 },
    { id: 'l4_st_8', x: 340, y: 300 },
  ],

  checkpoints: [
    { id: 'l4_cp_1', x: 2150, y: 508 },
    { id: 'l4_cp_2', x: 4080, y: 1128 },
    { id: 'l4_cp_3', x: 960, y: 1128 },
  ],

  goal: { x: 860, y: 258 },
};
