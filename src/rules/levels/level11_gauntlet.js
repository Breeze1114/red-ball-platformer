/**
 * 第 11 关：《暗影滚石地窟》（双段巨型滚石大逃亡 + 摆锤熔炉 + 铁球重砸密道）
 * 尺寸：6000 × 1760 · 主题：赤焰火山（volcano） · 初始已解锁：肉球 + 气球 + 铁球
 */
export const LEVEL_11 = {
  id: 'level-11',
  index: 10,
  title: '第十一关 · 暗影滚石地窟',
  shortTitle: '暗影滚石地窟',
  theme: 'volcano',
  mechanicTag: '双段滚石逃亡 · 尖刺摆锤 · 炸药秘库',
  introToast: '第十一关：滚石轰鸣！全速冲刺逃离双段巨石，巧用三球化解绝境！',
  worldWidth: 6000,
  worldHeight: 1760,
  spawn: { x: 230, y: 740 },
  initialBall: 'flesh',
  initialUnlockedBalls: ['flesh', 'balloon', 'iron'],
  environment: {
    gravityScale: 1.0,
    underwater: false,
  },

  platforms: [
    // 第一段：巨型滚石下坡追逐长廊（顶面 y=800 -> 1040，零重叠严丝合缝）
    { id: 'l11_run_1', x: 380, y: 1280, w: 760, h: 960, kind: 'obsidian' },
    { id: 'l11_slope_1_base', x: 940, y: 1400, w: 360, h: 720, kind: 'obsidian' },
    { id: 'l11_run_2', x: 1650, y: 1400, w: 1060, h: 720, kind: 'obsidian' },

    // 第二段：跷跷板跨谷 + 摆锤熔炉 + 炸药箱秘库（顶面 y=1040）
    { id: 'l11_forge', x: 3040, y: 1400, w: 960, h: 720, kind: 'obsidian' },
    { id: 'l11_vault_ceil', x: 3260, y: 840, w: 260, h: 48, kind: 'obsidian', floating: true },

    // 第三段：第二段巨型滚石冲刺桥 → 熔岩热气流登顶终点（顶面 y=1040 -> 1240 -> 860）
    { id: 'l11_run_3', x: 4250, y: 1500, w: 1460, h: 520, kind: 'obsidian' },
    { id: 'l11_goal_plat', x: 5580, y: 1310, w: 840, h: 900, kind: 'obsidian' },

    { id: 'l11_wall_l', x: -24, y: 880, w: 48, h: 2000, kind: 'obsidian' },
    { id: 'l11_wall_r', x: 6024, y: 880, w: 48, h: 2000, kind: 'obsidian' },
  ],

  slopes: [
    {
      id: 'l11_slope_1',
      verts: [
        { x: 760, y: 800 },
        { x: 1120, y: 1040 },
        { x: 760, y: 1040 },
      ],
      kind: 'obsidian',
    },
    {
      id: 'l11_slope_2',
      verts: [
        { x: 3520, y: 1040 },
        { x: 3860, y: 1240 },
        { x: 3520, y: 1240 },
      ],
      kind: 'obsidian',
    },
  ],

  oneWayPlatforms: [
    { id: 'l11_ow_1', x: 5060, y: 1040, w: 200, h: 22 },
  ],

  crumblePlatforms: [
    { id: 'l11_cr_1', x: 2220, y: 1040, w: 120, h: 26, kind: 'lava-fragile', delayTicks: 38, respawnTicks: 150 },
  ],

  bumpers: [
    { id: 'l11_bmp_1', x: 5060, y: 920, r: 28, bounceSpeed: 11.6 },
  ],

  windZones: [
    { id: 'l11_th_exit', x: 5040, y: 1040, w: 180, h: 520, fx: 0, fy: -1.08, maxVy: -9.4, kind: 'thermal' },
  ],

  gravityZones: [],
  swimZones: [],
  ballPickups: [],
  keys: [],
  portals: [],

  boulders: [
    { id: 'l11_boulder_1', x: 86, y: 744, r: 48, dir: 1, speed: 4.8, triggerX: 460, stopX: 2140 },
    { id: 'l11_boulder_2', x: 3440, y: 984, r: 50, dir: 1, speed: 5.0, triggerX: 3760, stopX: 4920 },
  ],

  seesaws: [
    { id: 'l11_ss_1', x: 2430, y: 1045, w: 210, h: 22 },
  ],

  spinners: [
    { id: 'l11_pend_1', kind: 'pendulum', x: 2740, y: 820, length: 185, bobR: 24, speed: 1.9 },
    { id: 'l11_pend_2', kind: 'pendulum', x: 2980, y: 820, length: 185, bobR: 24, speed: -2.0 },
    { id: 'l11_pend_3', kind: 'pendulum', x: 4380, y: 1010, length: 185, bobR: 22, speed: 1.9 },
  ],

  bombCrates: [
    { id: 'l11_bomb_1', x: 3060, y: 1008, size: 46, alwaysRespawn: true },
  ],

  crackedBlocks: [
    { id: 'l11_crk_1', x: 1580, y: 1012, w: 56, h: 56 },
    { id: 'l11_crk_vault_1', x: 3200, y: 1012, w: 56, h: 56 },
    { id: 'l11_crk_vault_2', x: 3200, y: 956, w: 56, h: 56 },
    { id: 'l11_crk_2', x: 4580, y: 1212, w: 56, h: 56 },
  ],

  springs: [
    { id: 'l11_spr_1', x: 4920, y: 1228, w: 56, h: 24, launchVy: -16.2 },
  ],

  crates: [],
  switches: [],
  gates: [],
  movingPlatforms: [],
  waterZones: [],

  spikes: [
    { id: 'l11_spk_1', x: 1340, y: 1028, w: 128, h: 24 },
    { id: 'l11_spk_2', x: 1860, y: 1028, w: 128, h: 24 },
    { id: 'l11_spk_3', x: 2860, y: 1028, w: 192, h: 24 },
    { id: 'l11_spk_4', x: 4160, y: 1228, w: 160, h: 24 },
  ],

  enemies: [
    { id: 'l11_en_1', kind: 'charger', x: 1720, y: 1020, size: 36, minX: 1620, maxX: 1820 },
    { id: 'l11_en_2', kind: 'armored', x: 2940, y: 1020, size: 38, minX: 2820, maxX: 3040 },
    { id: 'l11_en_3', kind: 'drone', x: 3420, y: 900, size: 36, minX: 3320, maxX: 3520 },
    { id: 'l11_en_4', kind: 'armored', x: 5420, y: 840, size: 38, minX: 5280, maxX: 5560 },
  ],

  signs: [
    { x: 560, y: 740, angleDeg: 0, label: '巨石追击!' },
    { x: 3120, y: 955, angleDeg: 0, label: '炸开秘库' },
    { x: 3920, y: 1180, angleDeg: 0, label: '二次滚石冲刺！' },
  ],

  stars: [
    { id: 'l11_st_1', x: 960, y: 820 },
    { id: 'l11_st_2', x: 1580, y: 920 },
    { id: 'l11_st_3', x: 2440, y: 910 },
    { id: 'l11_st_4', x: 2860, y: 940 },
    { id: 'l11_st_5', x: 3300, y: 980 }, // 秘库金星
    { id: 'l11_st_6', x: 4160, y: 1140 },
    { id: 'l11_st_7', x: 4580, y: 1120 },
    { id: 'l11_st_8', x: 5060, y: 800 },
    { id: 'l11_st_9', x: 5420, y: 740 },
  ],

  checkpoints: [
    { id: 'l11_cp_1', x: 2120, y: 1008 },
    { id: 'l11_cp_2', x: 3440, y: 1008 },
    { id: 'l11_cp_3', x: 5220, y: 828 },
  ],

  goal: { x: 5820, y: 810 },
};
