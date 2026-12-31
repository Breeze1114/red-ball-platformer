/**
 * 第 1 关：《绿野弹跳坡》（轻负担核心入门关：滚动、跳跃、斜坡动量、弹簧、踩怪与移动平台）
 * 尺寸：4280 × 960 · 主题：晴空草原（meadow） · 初始球体：肉球
 */
export const LEVEL_1 = {
  id: 'level-1',
  index: 0,
  title: '第一关 · 绿野弹跳坡',
  shortTitle: '绿野弹跳坡',
  theme: 'meadow',
  mechanicTag: '滚跳热身 · 斜坡冲刺 · 弹簧与踩怪',
  introToast: '第一关：顺着草原斜坡畅快滚动、起跳，善用弹簧与踩怪直冲终点！',
  worldWidth: 4280,
  worldHeight: 960,
  spawn: { x: 110, y: 580 },
  initialBall: 'flesh',
  initialUnlockedBalls: ['flesh'],
  environment: {
    gravityScale: 1.0,
    underwater: false,
  },

  platforms: [
    // 第一幕：滚跳、起跳斜坡、安全谷底与弹簧教学
    { id: 'p_start', x: 245, y: 690, w: 530, h: 120, kind: 'grass' },
    { id: 'p_pit1_floor', x: 600, y: 770, w: 180, h: 120, kind: 'grass' },
    { id: 'p_slope_top', x: 800, y: 690, w: 220, h: 120, kind: 'grass' },
    { id: 'p_slope_down_base', x: 1000, y: 770, w: 180, h: 120, kind: 'dirt' },
    { id: 'p_valley', x: 1245, y: 770, w: 310, h: 120, kind: 'grass' },
    { id: 'p_high1', x: 1580, y: 550, w: 360, h: 80, kind: 'grass' },
    { id: 'p_high1_base', x: 1580, y: 710, w: 360, h: 240, kind: 'stone' },
    { id: 'p_water_bed', x: 1890, y: 850, w: 260, h: 80, kind: 'stone' },

    // 第二幕：浮台渡河、节奏踩怪与高台弹簧探索
    { id: 'p_mid_meadow', x: 2390, y: 690, w: 740, h: 280, kind: 'grass' },
    { id: 'p_step_meadow', x: 2980, y: 650, w: 320, h: 360, kind: 'grass' },

    // 第三幕：高速下冲草原坡 → 终段连跳与荣耀终点坪
    { id: 'p_sprint_base', x: 3250, y: 750, w: 220, h: 320, kind: 'dirt' },
    { id: 'p_finale_run', x: 3820, y: 730, w: 920, h: 280, kind: 'grass' },

    { id: 'wall_left', x: -24, y: 460, w: 48, h: 1100, kind: 'stone' },
    { id: 'wall_right', x: 4304, y: 460, w: 48, h: 1100, kind: 'stone' },
  ],

  slopes: [
    {
      id: 'slope_intro_up',
      verts: [
        { x: 360, y: 630 },
        { x: 510, y: 630 },
        { x: 510, y: 590 },
      ],
      kind: 'grass',
    },
    {
      id: 'slope_valley_down',
      verts: [
        { x: 910, y: 630 },
        { x: 1090, y: 710 },
        { x: 910, y: 710 },
      ],
      kind: 'grass',
    },
    {
      id: 'slope_meadow_sprint',
      verts: [
        { x: 3140, y: 470 },
        { x: 3360, y: 590 },
        { x: 3140, y: 590 },
      ],
      kind: 'grass',
    },
  ],

  // 两条高空单向赏金台（靠弹簧/踩怪/助跑高跳探索获取额外金星）
  oneWayPlatforms: [
    { id: 'ow_mid_bonus', x: 2420, y: 390, w: 190, h: 22 },
    { id: 'ow_sprint_bonus', x: 3560, y: 430, w: 170, h: 22 },
  ],

  crumblePlatforms: [],
  bumpers: [],
  windZones: [],
  gravityZones: [],
  swimZones: [],
  ballPickups: [],
  keys: [],
  portals: [],
  seesaws: [],
  bombCrates: [],
  crackedBlocks: [],
  boulders: [],
  crates: [],
  switches: [],
  gates: [],

  springs: [
    { id: 'spr_1', x: 1350, y: 698, w: 56, h: 24, launchVy: -16.8 },
    { id: 'spr_2', x: 2630, y: 538, w: 56, h: 24, launchVy: -16.4 },
    { id: 'spr_3', x: 3970, y: 578, w: 56, h: 24, launchVy: -15.6 },
  ],

  movingPlatforms: [
    { id: 'mp_water', x: 1820, y: 522, w: 112, h: 24, dx: 140, dy: 0, speedRadPerSec: 1.4 },
  ],

  waterZones: [
    { id: 'water_canyon', x: 1890, y: 710, w: 260, h: 200, kind: 'water' },
  ],

  spikes: [
    { id: 'spk_1', x: 1620, y: 498, w: 64, h: 24 },
    { id: 'spk_2', x: 3560, y: 578, w: 64, h: 24 },
  ],

  enemies: [
    { id: 'enemy_1', x: 1210, y: 690, size: 36, minX: 1120, maxX: 1300 },
    { id: 'enemy_2', x: 2320, y: 530, size: 36, minX: 2190, maxX: 2460 },
    { id: 'enemy_3', x: 3800, y: 570, size: 36, minX: 3690, maxX: 3910 },
  ],

  signs: [],

  stars: [
    { id: 'star_1', x: 455, y: 545 }, // 顺着第一道起跳斜坡自然起跳收入囊中
    { id: 'star_2', x: 600, y: 545 },
    { id: 'star_3', x: 1005, y: 615 },
    { id: 'star_4', x: 1350, y: 495 },
    { id: 'star_5', x: 1890, y: 445 },
    { id: 'star_6', x: 2420, y: 345 }, // 高空单向台探索星（借踩怪弹跳或弹簧回跳获取）
    { id: 'star_7', x: 3560, y: 385 }, // 下坡助跑大跳登顶高台奖励星
    { id: 'star_8', x: 4010, y: 410 }, // 终点前弹簧飞跃星
  ],

  checkpoints: [
    { id: 'cp_1', x: 1475, y: 478 },
    { id: 'cp_2', x: 2080, y: 518 },
    { id: 'cp_3', x: 2900, y: 438 },
  ],

  goal: { x: 4140, y: 540 },
};
