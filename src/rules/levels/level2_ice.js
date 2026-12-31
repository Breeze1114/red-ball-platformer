/**
 * 第 3 关：《凛冬双径谷》（上下双路线分岔 · 复用气球）
 * 尺寸：4480 × 1380 · 主题：凛冬冰原（ice） · 初始已解锁：肉球 + 气球
 */
export const LEVEL_2 = {
  id: 'level-3',
  index: 2,
  title: '第三关 · 凛冬双径谷',
  shortTitle: '凛冬双径谷',
  theme: 'ice',
  mechanicTag: '双路分岔 · 冰面摆锤 · 炸药密室',
  introToast: '第三关：上路气球捷径、下路摆锤滑冰，还能用炸药箱炸开冰晶密室！',
  worldWidth: 5080,
  worldHeight: 1380,
  spawn: { x: 110, y: 850 },
  initialBall: 'flesh',
  initialUnlockedBalls: ['flesh', 'balloon'],
  environment: {
    gravityScale: 1.0,
    underwater: false,
  },

  platforms: [
    // 起点与冰坡分岔口（顶面 y=900 -> 1020，x=460 处严丝合缝衔接下坡）
    { id: 'l3_start', x: 220, y: 1140, w: 480, h: 480, kind: 'ice', surface: 'ice' },
    { id: 'l3_slope_base', x: 610, y: 1200, w: 280, h: 360, kind: 'ice-rock' },
    { id: 'l3_split', x: 960, y: 1200, w: 460, h: 360, kind: 'ice', surface: 'ice' },

    // 上路（气球星环高空快线：y=640 -> 560 -> 620）
    { id: 'l3_high_1', x: 1340, y: 660, w: 280, h: 42, kind: 'ice', surface: 'ice', floating: true },
    { id: 'l3_high_2', x: 1890, y: 580, w: 260, h: 42, kind: 'ice', surface: 'ice', floating: true },
    { id: 'l3_high_3', x: 2340, y: 660, w: 240, h: 42, kind: 'ice', surface: 'ice', floating: true },

    // 下路（冰面滑行与易碎冰桥稳健线：y=1020 / 980）
    { id: 'l3_low_1', x: 1620, y: 1200, w: 380, h: 360, kind: 'ice', surface: 'ice' },
    { id: 'l3_low_2', x: 2290, y: 1180, w: 360, h: 400, kind: 'ice', surface: 'ice' },

    // 汇合区 + 物理跷跷板冰隙 + 推箱门大厅（顶面 y=960）
    { id: 'l3_merge', x: 2610, y: 1170, w: 300, h: 420, kind: 'ice', surface: 'ice' },
    { id: 'l3_puzzle', x: 3315, y: 1170, w: 650, h: 420, kind: 'ice-rock' },
    { id: 'l3_gate_roof', x: 3500, y: 520, w: 96, h: 640, kind: 'ice-rock', floating: true },
    { id: 'l3_bonus', x: 3140, y: 745, w: 180, h: 36, kind: 'ice', surface: 'ice', floating: true },

    // 终章星环跨越冰谷 + 滚雪巨石冰道终点（顶面 y=920 -> 740）
    { id: 'l3_launch', x: 3760, y: 1150, w: 240, h: 460, kind: 'ice', surface: 'ice' },
    { id: 'l3_goal_plat', x: 4600, y: 1060, w: 960, h: 640, kind: 'ice', surface: 'ice' },

    { id: 'l3_wall_l', x: -24, y: 690, w: 48, h: 1500, kind: 'ice-rock' },
    { id: 'l3_wall_r', x: 5104, y: 690, w: 48, h: 1500, kind: 'ice-rock' },
  ],

  slopes: [
    {
      id: 'l3_ice_down',
      verts: [
        { x: 460, y: 900 },
        { x: 740, y: 1020 },
        { x: 460, y: 1020 },
      ],
      kind: 'ice',
      surface: 'ice',
    },
    {
      id: 'l3_ice_ramp',
      verts: [
        { x: 1020, y: 1020 },
        { x: 1180, y: 1020 },
        { x: 1180, y: 960 },
      ],
      kind: 'ice',
      surface: 'ice',
    },
  ],

  oneWayPlatforms: [
    { id: 'l3_ow_1', x: 1140, y: 810, w: 140, h: 22, surface: 'ice' },
  ],

  crumblePlatforms: [
    { id: 'l3_cr_1', x: 1920, y: 1000, w: 108, h: 26, kind: 'ice-fragile', delayTicks: 40, respawnTicks: 165 },
    { id: 'l3_cr_2', x: 2065, y: 990, w: 108, h: 26, kind: 'ice-fragile', delayTicks: 40, respawnTicks: 165 },
    { id: 'l3_cr_high', x: 1620, y: 610, w: 116, h: 26, kind: 'ice-fragile', delayTicks: 42, respawnTicks: 160 },
  ],

  bumpers: [
    { id: 'l3_bmp_1', x: 2110, y: 540, r: 26, bounceSpeed: 11.4 },
    { id: 'l3_bmp_2', x: 3960, y: 820, r: 28, bounceSpeed: 11.8 },
    { id: 'l3_bmp_3', x: 4080, y: 710, r: 28, bounceSpeed: 11.6 },
  ],

  windZones: [],
  gravityZones: [],
  swimZones: [],
  ballPickups: [],
  keys: [],
  portals: [],

  springs: [
    { id: 'l3_spr_split', x: 1040, y: 1008, w: 56, h: 24, launchVy: -15.8 },
    { id: 'l3_spr_low', x: 2430, y: 968, w: 56, h: 24, launchVy: -15.4 },
    { id: 'l3_spr_end', x: 3825, y: 908, w: 56, h: 24, launchVy: -15.8 },
  ],

  crates: [
    { id: 'l3_crate_1', x: 3060, y: 926, size: 48 },
  ],

  switches: [
    { id: 'l3_sw_1', x: 3330, y: 952, w: 64, h: 16, targetGateId: 'l3_gate_1' },
  ],
  gates: [
    { id: 'l3_gate_1', x: 3500, y: 900, w: 36, h: 120, openOffsetY: -126 },
  ],

  movingPlatforms: [],

  waterZones: [
    { id: 'l3_icy_water', x: 1960, y: 1260, w: 300, h: 220, kind: 'water' },
  ],

  spikes: [
    { id: 'l3_spk_1', x: 1580, y: 1008, w: 64, h: 24 },
  ],

  enemies: [
    { id: 'l3_en_1', kind: 'charger', x: 840, y: 1000, size: 36, minX: 770, maxX: 960 },
    { id: 'l3_en_2', kind: 'drone', x: 1700, y: 920, size: 36, minX: 1560, maxX: 1840 },
    { id: 'l3_en_3', x: 3680, y: 900, size: 36, minX: 3640, maxX: 3730 },
  ],

  seesaws: [
    { id: 'l3_seesaw_1', x: 2875, y: 965, w: 200, h: 22 },
  ],

  spinners: [
    { id: 'l3_pend_1', kind: 'pendulum', x: 1620, y: 780, length: 175, bobR: 22, speed: 1.75 },
  ],

  bombCrates: [
    { id: 'l3_bomb_1', x: 4360, y: 708, size: 46 },
  ],

  crackedBlocks: [
    { id: 'l3_crk_1', x: 4580, y: 712, w: 56, h: 56 },
    { id: 'l3_crk_2', x: 4580, y: 656, w: 56, h: 56 },
  ],

  signs: [
    { x: 1040, y: 940, angleDeg: -65, label: '气球捷径' },
    { x: 1220, y: 980, angleDeg: 0, label: '冰坡下路' },
  ],

  stars: [
    { id: 'l3_st_1', x: 340, y: 850 },
    { id: 'l3_st_2', x: 1340, y: 580 },
    { id: 'l3_st_3', x: 1620, y: 530 },
    { id: 'l3_st_4', x: 1890, y: 500 },
    { id: 'l3_st_5', x: 2340, y: 580 },
    { id: 'l3_st_6', x: 1990, y: 900 },
    { id: 'l3_st_7', x: 3140, y: 675 },
    { id: 'l3_st_8', x: 4080, y: 600 },
    { id: 'l3_st_9', x: 4680, y: 695 },
  ],

  checkpoints: [
    { id: 'l3_cp_1', x: 1300, y: 607 },
    { id: 'l3_cp_2', x: 2630, y: 928 },
    { id: 'l3_cp_3', x: 3610, y: 888 },
    { id: 'l3_cp_4', x: 4220, y: 708 },
  ],

  goal: { x: 4920, y: 690 },
};
