/**
 * 第 10 关：《极风风车峡谷》（高空联动风车 + 物理跷跷板 + 炸药箱破壁密室）
 * 尺寸：5600 × 1800 · 主题：云巅神殿（sky） · 初始已解锁：肉球 + 气球 + 铁球
 */
export const LEVEL_10 = {
  id: 'level-10',
  index: 9,
  title: '第十关 · 极风风车峡谷',
  shortTitle: '极风风车峡谷',
  theme: 'sky',
  mechanicTag: '联动风车 · 物理跷跷板 · 炸药破壁',
  introToast: '第十关：乘着旋转风车穿越云巅峡谷，善用跷跷板与炸药箱开路！',
  worldWidth: 5600,
  worldHeight: 1800,
  spawn: { x: 140, y: 1240 },
  initialBall: 'flesh',
  initialUnlockedBalls: ['flesh', 'balloon', 'iron'],
  environment: {
    gravityScale: 1.0,
    underwater: false,
  },

  platforms: [
    // 第一幕：云巅出发台（顶面 y=1300）
    { id: 'l10_start', x: 420, y: 1550, w: 840, h: 500, kind: 'marble' },
    // 双风车中继石台（顶面 y=1040）
    { id: 'l10_mid_1', x: 1620, y: 1420, w: 520, h: 760, kind: 'marble' },

    // 第二幕：高空双跷跷板峡谷（顶面 y=1040 -> 960）
    { id: 'l10_seesaw_mid', x: 2340, y: 1380, w: 300, h: 840, kind: 'marble' },
    { id: 'l10_bomb_hall', x: 3180, y: 1380, w: 920, h: 840, kind: 'marble' },
    { id: 'l10_vault_roof', x: 3420, y: 740, w: 260, h: 52, kind: 'marble', floating: true },
    { id: 'l10_gate_roof', x: 3560, y: 420, w: 96, h: 480, kind: 'marble', floating: true },

    // 第三幕：摆锤逆风天桥 + 终极风车登顶（顶面 y=960 -> 660）
    { id: 'l10_bridge', x: 4240, y: 1380, w: 860, h: 840, kind: 'marble' },
    { id: 'l10_goal_plat', x: 5260, y: 1230, w: 680, h: 1140, kind: 'marble' },

    { id: 'l10_wall_l', x: -24, y: 900, w: 48, h: 2000, kind: 'marble' },
    { id: 'l10_wall_r', x: 5624, y: 900, w: 48, h: 2000, kind: 'marble' },
  ],

  slopes: [
    {
      id: 'l10_ramp_1',
      verts: [
        { x: 520, y: 1300 },
        { x: 700, y: 1300 },
        { x: 700, y: 1245 },
      ],
      kind: 'marble',
    },
  ],

  oneWayPlatforms: [
    { id: 'l10_ow_1', x: 3200, y: 810, w: 180, h: 22 },
  ],

  crumblePlatforms: [
    { id: 'l10_cr_1', x: 4760, y: 840, w: 116, h: 26, kind: 'sky-fragile', delayTicks: 40, respawnTicks: 150 },
  ],

  bumpers: [
    { id: 'l10_bmp_1', x: 4920, y: 720, r: 28, bounceSpeed: 11.4 },
  ],

  windZones: [
    { id: 'l10_up_1', x: 1120, y: 1100, w: 140, h: 520, fx: 0, fy: -0.82, maxVy: -8.4, kind: 'wind' },
    { id: 'l10_headwind', x: 4240, y: 860, w: 480, h: 200, fx: -1.55, fy: 0, maxVx: -4.0, kind: 'wind' },
  ],

  gravityZones: [],
  swimZones: [],
  ballPickups: [],
  keys: [],
  portals: [],

  seesaws: [
    { id: 'l10_ss_1', x: 2040, y: 1020, w: 230, h: 22 },
    { id: 'l10_ss_2', x: 2598, y: 985, w: 210, h: 22 },
  ],

  spinners: [
    { id: 'l10_wm_1', kind: 'windmill', x: 960, y: 1160, armLen: 112, platW: 88, blades: 4, speed: 0.9 },
    { id: 'l10_wm_2', kind: 'windmill', x: 1280, y: 1030, armLen: 112, platW: 88, blades: 4, speed: -0.9 },
    { id: 'l10_pend_1', kind: 'pendulum', x: 4080, y: 740, length: 185, bobR: 22, speed: 1.85 },
    { id: 'l10_pend_2', kind: 'pendulum', x: 4400, y: 740, length: 185, bobR: 22, speed: -1.95 },
    { id: 'l10_wm_3', kind: 'windmill', x: 4810, y: 780, armLen: 118, platW: 88, blades: 4, speed: 0.95 },
  ],

  bombCrates: [
    { id: 'l10_bomb_1', x: 2940, y: 928, size: 46, alwaysRespawn: true },
  ],

  crackedBlocks: [
    { id: 'l10_crk_1', x: 3310, y: 932, w: 56, h: 56 },
    { id: 'l10_crk_2', x: 3310, y: 876, w: 56, h: 56 },
  ],

  springs: [
    { id: 'l10_spr_1', x: 1800, y: 1028, w: 56, h: 24, launchVy: -15.6 },
    { id: 'l10_spr_2', x: 4600, y: 948, w: 56, h: 24, launchVy: -16.4 },
  ],

  crates: [],
  switches: [
    { id: 'l10_sw_1', x: 3420, y: 952, w: 64, h: 16, targetGateId: 'l10_gate_1', latch: true },
  ],
  gates: [
    { id: 'l10_gate_1', x: 3560, y: 900, w: 36, h: 120, openOffsetY: -126 },
  ],

  movingPlatforms: [],
  waterZones: [],

  spikes: [
    { id: 'l10_spk_1', x: 4240, y: 948, w: 256, h: 24 },
  ],

  enemies: [
    { id: 'l10_en_1', kind: 'drone', x: 1120, y: 900, size: 36, minX: 980, maxX: 1260 },
    { id: 'l10_en_2', kind: 'charger', x: 3100, y: 940, size: 36, minX: 2960, maxX: 3240 },
    { id: 'l10_en_3', kind: 'armored', x: 4460, y: 940, size: 38, minX: 4380, maxX: 4560 },
    { id: 'l10_en_4', kind: 'drone', x: 4820, y: 620, size: 36, minX: 4680, maxX: 4980 },
  ],

  signs: [
    { x: 760, y: 1220, angleDeg: -35, label: '乘风车攀升' },
    { x: 2880, y: 890, angleDeg: 0, label: '炸开密室开关' },
    { x: 3920, y: 890, angleDeg: 0, label: '铁球过摆锤' },
  ],

  stars: [
    { id: 'l10_st_1', x: 960, y: 1020 },
    { id: 'l10_st_2', x: 1280, y: 890 },
    { id: 'l10_st_3', x: 2040, y: 910 },
    { id: 'l10_st_4', x: 2610, y: 875 },
    { id: 'l10_st_5', x: 3420, y: 840 },
    { id: 'l10_st_6', x: 3420, y: 660 },
    { id: 'l10_st_7', x: 4240, y: 845 },
    { id: 'l10_st_8', x: 4810, y: 620 },
    { id: 'l10_st_9', x: 5040, y: 600 },
  ],

  checkpoints: [
    { id: 'l10_cp_1', x: 1600, y: 1008 },
    { id: 'l10_cp_2', x: 2820, y: 928 },
    { id: 'l10_cp_3', x: 3860, y: 928 },
  ],

  goal: { x: 5360, y: 610 },
};
