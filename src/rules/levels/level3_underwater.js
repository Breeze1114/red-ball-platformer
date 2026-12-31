/**
 * 第 5 关：《幽蓝深海遗迹》（立体双层洞窟 · 复用气球与铁球）
 * 尺寸：4800 × 1560 · 主题：幽蓝深海（underwater） · 初始已解锁：肉球 + 气球 + 铁球
 * 玩法：全水底浮力游泳。上层借气球强浮力与气泡流拿高处门印，深渊借铁球沉底穿过暗刺床拿第二枚门印，集齐开启出口大门！
 */
export const LEVEL_3 = {
  id: 'level-5',
  index: 4,
  title: '第五关 · 幽蓝深海遗迹',
  shortTitle: '幽蓝深海遗迹',
  theme: 'underwater',
  mechanicTag: '水底游泳 · 双层门印 · 三球协作',
  introToast: '第五关：全水底遗迹！气球冲上层气泡道，铁球沉底踏暗刺取门印！',
  worldWidth: 4800,
  worldHeight: 1560,
  spawn: { x: 140, y: 920 },
  initialBall: 'flesh',
  initialUnlockedBalls: ['flesh', 'balloon', 'iron'],
  environment: {
    gravityScale: 0.24,
    underwater: true,
  },

  platforms: [
    // 顶部海岩天花板
    { id: 'l5_ceil_1', x: 1200, y: 45, w: 2500, h: 90, kind: 'coral-rock' },
    { id: 'l5_ceil_2', x: 3600, y: 45, w: 2500, h: 90, kind: 'coral-rock' },

    // 海底主床（顶面 y=1360）
    { id: 'l5_bed_1', x: 1200, y: 1460, w: 2500, h: 200, kind: 'coral' },
    { id: 'l5_bed_2', x: 3600, y: 1460, w: 2500, h: 200, kind: 'coral' },

    // 入口中继石柱与中央分岔台（顶面 y=960）
    { id: 'l5_entry_plat', x: 520, y: 1000, w: 1040, h: 80, kind: 'coral', floating: true },
    { id: 'l5_mid_hub', x: 1700, y: 960, w: 740, h: 64, kind: 'coral', floating: true },

    // 上层遗迹走廊（气球强浮力路线：顶面 y=540）
    { id: 'l5_up_1', x: 1620, y: 560, w: 460, h: 48, kind: 'coral', floating: true },
    { id: 'l5_up_2', x: 2660, y: 510, w: 820, h: 56, kind: 'coral', floating: true },
    { id: 'l5_up_pillar', x: 2220, y: 310, w: 96, h: 360, kind: 'coral-rock' },

    // 下层深海沟壑（铁球抗暗刺路线：顶面 y=1360）
    { id: 'l5_low_ledge', x: 2940, y: 1020, w: 420, h: 52, kind: 'coral', floating: true },

    // 双门印水下圣殿闸门上方与下方隔断墙（x=3780）
    { id: 'l5_gate_roof', x: 3780, y: 440, w: 104, h: 720, kind: 'coral-rock' },
    { id: 'l5_gate_floor_wall', x: 3780, y: 1140, w: 104, h: 440, kind: 'coral-rock' },

    // 门后终点海域（顶面 y=1100）
    { id: 'l5_goal_ledge', x: 4440, y: 1140, w: 680, h: 80, kind: 'coral', floating: true },

    { id: 'l5_wall_l', x: -24, y: 780, w: 48, h: 1700, kind: 'coral-rock' },
    { id: 'l5_wall_r', x: 4824, y: 780, w: 48, h: 1700, kind: 'coral-rock' },
  ],

  slopes: [],
  oneWayPlatforms: [],
  crumblePlatforms: [],
  bumpers: [
    { id: 'l5_bmp_1', x: 4050, y: 880, r: 28, bounceSpeed: 10.0 },
  ],

  windZones: [
    // 上升气泡喷泉引导去上层遗迹
    { id: 'l5_bub_1', x: 1180, y: 760, w: 140, h: 660, fx: 0, fy: -0.44, maxVy: -6.4, kind: 'bubble' },
    { id: 'l5_bub_2', x: 2220, y: 760, w: 120, h: 560, fx: 0, fy: -0.46, maxVy: -6.6, kind: 'bubble' },
    // 冲向闸门的高速洋流
    { id: 'l5_cur_1', x: 3320, y: 850, w: 500, h: 160, fx: 0.28, fy: 0, maxVx: 6.4, kind: 'bubble' },
    // 终点前上升气泡助冲
    { id: 'l5_bub_end', x: 4160, y: 1080, w: 130, h: 480, fx: 0, fy: -0.45, maxVy: -6.2, kind: 'bubble' },
  ],

  gravityZones: [],
  swimZones: [],
  ballPickups: [],
  springs: [],
  crates: [],
  switches: [],

  // 双门印终点闸门（上层气球门印 + 深海铁球门印）
  gates: [
    { id: 'l5_gate_main', x: 3780, y: 860, w: 40, h: 140, openOffsetY: -150 },
  ],
  keys: [
    { id: 'l5_key_up', x: 2920, y: 420, targetGateId: 'l5_gate_main', colorIdx: 0 },
    { id: 'l5_key_deep', x: 2560, y: 1295, targetGateId: 'l5_gate_main', colorIdx: 1 },
  ],
  portals: [],

  movingPlatforms: [
    { id: 'l5_mp_1', x: 4250, y: 920, w: 104, h: 24, dx: 0, dy: -160, speedRadPerSec: 1.3 },
  ],

  waterZones: [],

  spikes: [
    { id: 'l5_spk_1', x: 1860, y: 1348, w: 320, h: 24 },
    { id: 'l5_spk_2', x: 2560, y: 1348, w: 420, h: 24 },
    { id: 'l5_spk_3', x: 2660, y: 470, w: 96, h: 24 },
    { id: 'l5_spk_4', x: 3260, y: 1348, w: 224, h: 24 },
  ],

  enemies: [
    { id: 'l5_en_1', kind: 'drone', x: 1620, y: 470, size: 36, minX: 1460, maxX: 1820 },
    { id: 'l5_en_2', kind: 'armored', x: 1700, y: 910, size: 38, minX: 1520, maxX: 1880 },
    { id: 'l5_en_3', kind: 'drone', x: 2940, y: 910, size: 36, minX: 2760, maxX: 3120 },
  ],

  spinners: [
    { id: 'l5_wheel_1', kind: 'windmill', x: 2380, y: 850, armLen: 105, platW: 84, blades: 4, speed: 0.72 },
    { id: 'l5_pend_1', kind: 'pendulum', x: 3360, y: 640, length: 160, bobR: 22, speed: 1.45 },
  ],

  crackedBlocks: [
    { id: 'l5_crk_vault', x: 960, y: 1332, w: 56, h: 56 },
  ],

  signs: [
    { x: 1180, y: 920, angleDeg: -90, label: '气球上层' },
    { x: 1700, y: 1040, angleDeg: 90, label: '铁球深渊' },
    { x: 3560, y: 860, angleDeg: 0, label: '双印开闸' },
  ],

  stars: [
    { id: 'l5_st_1', x: 460, y: 840 },
    { id: 'l5_st_2', x: 1180, y: 520 },
    { id: 'l5_st_3', x: 2040, y: 350 },
    { id: 'l5_st_4', x: 2480, y: 420 },
    { id: 'l5_st_5', x: 1860, y: 1270 },
    { id: 'l5_st_6', x: 2940, y: 890 },
    { id: 'l5_st_7', x: 3340, y: 740 },
    { id: 'l5_st_8', x: 4250, y: 720 },
    { id: 'l5_st_9', x: 960, y: 1265 },
  ],

  checkpoints: [
    { id: 'l5_cp_1', x: 1440, y: 896 },
    { id: 'l5_cp_2', x: 2450, y: 450 },
    { id: 'l5_cp_3', x: 3520, y: 888 },
  ],

  goal: { x: 4540, y: 1050 },
};
