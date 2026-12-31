/**
 * 第 2 关：《轻云气球谷》（解锁气球 · 开始爬升拉高）
 * 尺寸：3880 × 1260 · 主题：云巅神殿（sky） · 初始球体：肉球 -> 途中解锁气球
 */
export const LEVEL_7 = {
  id: 'level-2',
  index: 1,
  title: '第二关 · 轻云气球谷',
  shortTitle: '轻云气球谷',
  theme: 'sky',
  mechanicTag: '解锁气球 · 高崖攀升 · 气流滑翔',
  introToast: '第二关：获取气球轻松跃上高崖，推箱时记得切回肉球！',
  worldWidth: 3880,
  worldHeight: 1260,
  spawn: { x: 110, y: 940 },
  initialBall: 'flesh',
  initialUnlockedBalls: ['flesh'],
  environment: {
    gravityScale: 1.0,
    underwater: false,
  },

  platforms: [
    // 区域 1：低谷出发坪（顶面 y=980）
    { id: 'l2_start', x: 230, y: 1120, w: 500, h: 280, kind: 'marble' },
    // 高崖 1（顶面 y=800，落差 180px，需气球高跳！）
    { id: 'l2_cliff_1', x: 700, y: 1030, w: 280, h: 460, kind: 'marble' },

    // 区域 2：上升气流云岛（顶面 y=620 / 500）
    { id: 'l2_safe_low', x: 1140, y: 1140, w: 500, h: 240, kind: 'marble' },
    { id: 'l2_island_1', x: 1200, y: 650, w: 260, h: 44, kind: 'marble', floating: true },
    { id: 'l2_terrace_2', x: 1700, y: 990, w: 460, h: 540, kind: 'marble' },

    // 区域 3：顺风滑翔安全云板（顶面 y=820）
    { id: 'l2_safe_cloud', x: 2140, y: 840, w: 220, h: 40, kind: 'marble', floating: true },

    // 区域 4：中层推箱门大厅（顶面 y=680，肉球推箱 + 气球拿顶层奖励星）
    { id: 'l2_puzzle', x: 2790, y: 970, w: 920, h: 580, kind: 'marble' },
    { id: 'l2_gate_roof', x: 3000, y: 310, w: 96, h: 480, kind: 'marble', floating: true },
    { id: 'l2_bonus', x: 2560, y: 470, w: 180, h: 36, kind: 'marble', floating: true },

    // 区域 5：云巅终章高台（顶面 y=590 -> 430）
    { id: 'l2_step_hi', x: 3390, y: 925, w: 220, h: 670, kind: 'marble' },
    { id: 'l2_goal_plat', x: 3730, y: 845, w: 340, h: 830, kind: 'marble' },

    { id: 'l2_wall_l', x: -24, y: 620, w: 48, h: 1400, kind: 'marble' },
    { id: 'l2_wall_r', x: 3904, y: 620, w: 48, h: 1400, kind: 'marble' },
  ],

  slopes: [
    {
      id: 'l2_slope_1',
      verts: [
        { x: 1470, y: 720 },
        { x: 1590, y: 720 },
        { x: 1590, y: 685 },
      ],
      kind: 'marble',
    },
  ],

  oneWayPlatforms: [
    { id: 'l2_ow_1', x: 980, y: 720, w: 150, h: 22 },
  ],

  crumblePlatforms: [],
  bumpers: [
    { id: 'l2_bmp_1', x: 3530, y: 500, r: 28, bounceSpeed: 10.6 },
  ],

  windZones: [
    { id: 'l2_wind_1', x: 960, y: 780, w: 140, h: 520, fx: 0, fy: -0.78, maxVy: -8.6, kind: 'wind' },
    { id: 'l2_wind_2', x: 2110, y: 580, w: 340, h: 240, fx: 0.24, fy: -0.18, maxVx: 7.4, maxVy: -4.2, kind: 'wind' },
  ],

  gravityZones: [],
  swimZones: [],
  keys: [],
  portals: [],

  ballPickups: [
    { id: 'bp_l2_balloon', x: 320, y: 934, ballType: 'balloon' },
  ],

  springs: [
    { id: 'l2_spr_1', x: 2140, y: 808, w: 56, h: 24, launchVy: -15.6 },
  ],

  crates: [
    { id: 'l2_crate_1', x: 2590, y: 646, size: 48 },
  ],

  switches: [
    { id: 'l2_sw_1', x: 2820, y: 672, w: 64, h: 16, targetGateId: 'l2_gate_1' },
  ],
  gates: [
    { id: 'l2_gate_1', x: 3000, y: 620, w: 36, h: 120, openOffsetY: -126 },
  ],

  movingPlatforms: [],
  waterZones: [],

  spikes: [
    { id: 'l2_spk_1', x: 1700, y: 708, w: 96, h: 24 },
  ],

  enemies: [
    { id: 'l2_en_1', x: 2700, y: 660, size: 36, minX: 2630, maxX: 2770 },
    { id: 'l2_en_2', x: 3160, y: 660, size: 36, minX: 3100, maxX: 3220 },
    { id: 'l2_en_drone', kind: 'drone', x: 1450, y: 560, size: 36, minX: 1340, maxX: 1580 },
  ],

  signs: [
    { x: 520, y: 880, angleDeg: -50, label: '气球高跳' },
    { x: 960, y: 960, angleDeg: -90 },
  ],

  stars: [
    { id: 'l2_st_1', x: 500, y: 750 },
    { id: 'l2_st_2', x: 960, y: 520 },
    { id: 'l2_st_3', x: 1200, y: 550 },
    { id: 'l2_st_4', x: 1700, y: 520 },
    { id: 'l2_st_5', x: 2110, y: 480 },
    { id: 'l2_st_6', x: 2560, y: 400 },
    { id: 'l2_st_7', x: 2820, y: 590 },
    { id: 'l2_st_8', x: 3530, y: 360 },
  ],

  checkpoints: [
    { id: 'l2_cp_1', x: 1130, y: 596 },
    { id: 'l2_cp_2', x: 2380, y: 648 },
    { id: 'l2_cp_3', x: 3080, y: 648 },
  ],

  goal: { x: 3750, y: 380 },
};
