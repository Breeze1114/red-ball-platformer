/**
 * 第 6 关：《赤焰盘旋塔》（真·之字形纵向爬塔 + 单向穿透平台 + 2 锁存开关）
 * 尺寸：2800 × 2100 · 主题：赤焰火山（volcano） · 初始已解锁：肉球 + 气球 + 铁球
 * 结构：塔底向右 → 右热气流上 2 层 → 2 层向左顶风锁存开关 #1 → 左热气流上 3 层 → 3 层向右单向台锁存开关 #2 → 顶层向左冲刺终点！
 */
export const LEVEL_4 = {
  id: 'level-6',
  index: 5,
  title: '第六关 · 赤焰盘旋塔',
  shortTitle: '赤焰盘旋塔',
  theme: 'volcano',
  mechanicTag: '纵向爬塔 · 摆锤锁存 · 塔顶跃压 Boss 战',
  introToast: '第六关：攀登赤焰盘旋塔，点亮两处锁存开关，在塔顶迎战纵向跃压的炽炎魔方王！',
  worldWidth: 2800,
  worldHeight: 2100,
  spawn: { x: 200, y: 1850 },
  initialBall: 'flesh',
  initialUnlockedBalls: ['flesh', 'balloon', 'iron'],
  environment: {
    gravityScale: 1.0,
    underwater: false,
  },

  platforms: [
    // 1 层底板（向右出发，顶面 y=1920）
    { id: 'l6_f1', x: 1400, y: 2020, w: 2800, h: 200, kind: 'obsidian' },

    // 2 层楼板（从右端向左推进，顶面 y=1480，右侧留 340px 热气流井 x: 2460..2800）
    { id: 'l6_f2', x: 1420, y: 1520, w: 2080, h: 80, kind: 'obsidian', floating: true },

    // 3 层楼板（从左端向右推进，顶面 y=1040，左侧留 380px 热气流井 x: 0..380）
    { id: 'l6_f3', x: 1400, y: 1080, w: 2040, h: 80, kind: 'obsidian', floating: true },

    // 4 层塔顶楼板（从右端向左冲刺终点，顶面 y=580，右侧留 380px 上升井 x: 2420..2800）
    { id: 'l6_f4_right', x: 1740, y: 620, w: 1360, h: 80, kind: 'obsidian', floating: true },
    { id: 'l6_f4_goal', x: 460, y: 620, w: 800, h: 80, kind: 'obsidian', floating: true },
    // 塔顶大门隔断（位于 x=880，挡住通往终点的道路）
    { id: 'l6_gate_roof', x: 880, y: 220, w: 96, h: 480, kind: 'obsidian', floating: true },

    // 边界高墙
    { id: 'l6_wall_l', x: -24, y: 1050, w: 48, h: 2200, kind: 'obsidian' },
    { id: 'l6_wall_r', x: 2824, y: 1050, w: 48, h: 2200, kind: 'obsidian' },
  ],

  slopes: [
    {
      id: 'l6_f1_slope',
      verts: [
        { x: 480, y: 1920 },
        { x: 640, y: 1920 },
        { x: 640, y: 1875 },
      ],
      kind: 'obsidian',
    },
  ],

  // 单向穿透平台：方便竖井攀爬且不卡头
  oneWayPlatforms: [
    { id: 'l6_ow_r1', x: 2620, y: 1710, w: 220, h: 22 },
    { id: 'l6_ow_r2', x: 2620, y: 1520, w: 220, h: 22 },
    { id: 'l6_ow_l1', x: 190, y: 1280, w: 220, h: 22 },
    { id: 'l6_ow_l2', x: 190, y: 1080, w: 220, h: 22 },
    { id: 'l6_ow_t1', x: 2610, y: 830, w: 220, h: 22 },
    { id: 'l6_ow_t2', x: 2610, y: 620, w: 220, h: 22 },
    // 塔顶 Boss 战高空躲避/重砸反击台
    { id: 'l6_ow_boss', x: 480, y: 405, w: 180, h: 22 },
  ],

  crumblePlatforms: [
    { id: 'l6_cr_f4_1', x: 1000, y: 580, w: 112, h: 26, kind: 'lava-fragile', delayTicks: 40, respawnTicks: 155 },
  ],

  bumpers: [
    { id: 'l6_bmp_f3', x: 1380, y: 920, r: 28, bounceSpeed: 11.4 },
    { id: 'l6_bmp_f3_2', x: 1620, y: 860, r: 28, bounceSpeed: 11.2 },
  ],

  windZones: [
    // 右下竖井升 2 层
    { id: 'l6_th_r1', x: 2620, y: 1680, w: 200, h: 520, fx: 0, fy: -1.08, maxVy: -9.4, kind: 'thermal' },
    // 2 层强向右吹风（铁球向左顶风冲过！）
    { id: 'l6_wind_f2', x: 1360, y: 1380, w: 620, h: 200, fx: 1.65, fy: 0, maxVx: 4.2, kind: 'thermal' },
    // 左侧竖井升 3 层
    { id: 'l6_th_l1', x: 190, y: 1240, w: 200, h: 520, fx: 0, fy: -1.08, maxVy: -9.4, kind: 'thermal' },
    // 右上竖井升 4 层塔顶
    { id: 'l6_th_r2', x: 2610, y: 800, w: 200, h: 520, fx: 0, fy: -1.12, maxVy: -9.6, kind: 'thermal' },
  ],

  gravityZones: [],
  swimZones: [],
  ballPickups: [],
  keys: [],
  portals: [],

  springs: [
    { id: 'l6_spr_1', x: 2480, y: 1908, w: 56, h: 24, launchVy: -15.6 },
    { id: 'l6_spr_2', x: 320, y: 1468, w: 56, h: 24, launchVy: -15.6 },
    { id: 'l6_spr_3', x: 2480, y: 1028, w: 56, h: 24, launchVy: -15.6 },
  ],

  crates: [],

  // 两枚永久锁存开关共同开启塔顶终点门！
  switches: [
    { id: 'l6_sw_1', x: 520, y: 1472, w: 64, h: 16, targetGateId: 'l6_gate_top', latch: true },
    { id: 'l6_sw_2', x: 2280, y: 1032, w: 64, h: 16, targetGateId: 'l6_gate_top', latch: true },
  ],
  gates: [
    { id: 'l6_gate_top', x: 880, y: 520, w: 36, h: 120, openOffsetY: -126 },
  ],

  movingPlatforms: [],
  waterZones: [],

  spikes: [
    { id: 'l6_spk_1', x: 1180, y: 1908, w: 352, h: 24 },
    { id: 'l6_spk_2', x: 1860, y: 1908, w: 224, h: 24 },
    { id: 'l6_spk_3', x: 1360, y: 1468, w: 320, h: 24 },
    { id: 'l6_spk_4', x: 1520, y: 568, w: 256, h: 24 },
  ],

  enemies: [
    { id: 'l6_en_1', kind: 'armored', x: 1520, y: 1900, size: 38, minX: 1420, maxX: 1640 },
    { id: 'l6_en_2', kind: 'charger', x: 880, y: 1460, size: 36, minX: 740, maxX: 1020 },
    { id: 'l6_en_3', kind: 'drone', x: 960, y: 940, size: 36, minX: 800, maxX: 1120 },
  ],

  spinners: [
    { id: 'l6_pend_1', kind: 'pendulum', x: 1860, y: 1660, length: 180, bobR: 22, speed: 1.85 },
    { id: 'l6_pend_2', kind: 'pendulum', x: 1920, y: 780, length: 185, bobR: 22, speed: 1.95 },
  ],

  // 塔顶中段小 Boss（纵向追逐跃压型：1 阶段单跃震荡波，2 阶段二连追踪跃压！）
  boss: {
    id: 'volcano-mid-boss',
    name: '炽炎熔岩魔方王',
    archetype: 'tower-leap',
    x: 420,
    y: 530,
    floorY: 530,
    minX: 220,
    maxX: 740,
    triggerX: 820,
    triggerDir: 'left',
    maxHp: 2,
    size: 86,
  },

  signs: [
    { x: 2620, y: 1840, angleDeg: -90, label: '上 2 层' },
    { x: 2240, y: 1400, angleDeg: 180, label: '向左顶风' },
    { x: 190, y: 1400, angleDeg: -90, label: '上 3 层' },
    { x: 520, y: 960, angleDeg: 0, label: '向右攀升' },
    { x: 2610, y: 960, angleDeg: -90, label: '直冲塔顶' },
  ],

  stars: [
    { id: 'l6_st_1', x: 1180, y: 1840 },
    { id: 'l6_st_2', x: 2620, y: 1600 },
    { id: 'l6_st_3', x: 1360, y: 1390 },
    { id: 'l6_st_4', x: 520, y: 1390 },
    { id: 'l6_st_5', x: 1380, y: 800 },
    { id: 'l6_st_6', x: 1620, y: 740 },
    { id: 'l6_st_7', x: 2280, y: 940 },
    { id: 'l6_st_8', x: 1520, y: 495 },
  ],

  checkpoints: [
    { id: 'l6_cp_1', x: 2340, y: 1448 },
    { id: 'l6_cp_2', x: 460, y: 1008 },
    { id: 'l6_cp_3', x: 2300, y: 548 },
  ],

  goal: { x: 140, y: 530 },
};
