/**
 * 第 12 关：《星耀王座终章》（终极超大关 · 全物理机关集大成 + 4 阶段星耀方块皇终局 Boss 战！）
 * 尺寸：6800 × 2200 · 主题：深空月球（moon） · 初始已解锁：肉球 + 气球 + 铁球
 */
export const LEVEL_12 = {
  id: 'level-12',
  index: 11,
  title: '第十二关 · 星耀王座终章',
  shortTitle: '星耀王座终章',
  theme: 'moon',
  mechanicTag: '全机关终极试炼 · 低重传送方块皇 Boss 战',
  introToast: '最终章：跨越星耀王座全机关试炼，在低重力传送王座击败星耀机械方块皇！',
  worldWidth: 6800,
  worldHeight: 2200,
  spawn: { x: 160, y: 1640 },
  initialBall: 'flesh',
  initialUnlockedBalls: ['flesh', 'balloon', 'iron'],
  environment: {
    gravityScale: 0.65,
    underwater: false,
  },

  platforms: [
    // 第一幕：星辉起跑坪 + 跷跷板弹射 + 双风车攀升（顶面 y=1700 -> 1420）
    { id: 'l12_start', x: 500, y: 1950, w: 1000, h: 500, kind: 'moon' },
    { id: 'l12_mid_1', x: 1920, y: 1810, w: 720, h: 780, kind: 'moon-metal' },

    // 第二幕：浮空水泡星域 + 炸药箱秘库门厅（顶面 y=1420）
    { id: 'l12_fortress', x: 3320, y: 1810, w: 1080, h: 780, kind: 'moon-metal' },
    { id: 'l12_gate_roof', x: 3740, y: 980, w: 96, h: 520, kind: 'moon-metal', floating: true },

    // 第三幕：传送上高空星耀回廊 → 滚石飞桥冲刺（顶面 y=860）
    { id: 'l12_sky_entry', x: 2560, y: 900, w: 920, h: 80, kind: 'moon-metal', floating: true },
    { id: 'l12_sky_bridge', x: 4040, y: 900, w: 1760, h: 80, kind: 'moon-metal', floating: true },

    // 第四幕：星耀终极王座大竞技场（顶面 y=860, x: 5160..6760）
    { id: 'l12_throne', x: 5960, y: 1220, w: 1600, h: 720, kind: 'moon' },

    { id: 'l12_wall_l', x: -24, y: 1100, w: 48, h: 2400, kind: 'moon-metal' },
    { id: 'l12_wall_r', x: 6824, y: 1100, w: 48, h: 2400, kind: 'moon-metal' },
  ],

  slopes: [
    {
      id: 'l12_ramp_start',
      verts: [
        { x: 620, y: 1700 },
        { x: 840, y: 1700 },
        { x: 840, y: 1630 },
      ],
      kind: 'moon',
    },
  ],

  oneWayPlatforms: [
    { id: 'l12_ow_1', x: 2240, y: 1220, w: 180, h: 22 },
    // 星耀王座低重力空战单向台
    { id: 'l12_ow_boss_l', x: 5620, y: 670, w: 170, h: 22 },
    { id: 'l12_ow_boss_r', x: 6220, y: 670, w: 170, h: 22 },
  ],

  crumblePlatforms: [
    { id: 'l12_cr_1', x: 4980, y: 860, w: 136, h: 26, kind: 'moon-fragile', delayTicks: 46, respawnTicks: 155 },
  ],

  bumpers: [
    { id: 'l12_bmp_1', x: 2620, y: 1280, r: 28, bounceSpeed: 11.2 },
    { id: 'l12_bmp_2', x: 5040, y: 760, r: 28, bounceSpeed: 11.4 },
  ],

  windZones: [
    { id: 'l12_boost_sky', x: 4320, y: 720, w: 680, h: 200, fx: 0.3, fy: -0.1, maxVx: 8.2, kind: 'boost' },
  ],

  gravityZones: [
    { id: 'l12_lowg', x: 2480, y: 1260, w: 540, h: 420, gravityScale: 0.38 },
    // 王座决战低重力星域（0.42G 滞空反击与传送机动）
    { id: 'l12_throne_lowg', x: 5900, y: 660, w: 1120, h: 420, gravityScale: 0.42 },
  ],

  swimZones: [
    { id: 'l12_swim', x: 2560, y: 1320, w: 420, h: 320 },
  ],

  ballPickups: [],

  seesaws: [
    { id: 'l12_ss_1', x: 1120, y: 1640, w: 230, h: 22 },
  ],

  spinners: [
    { id: 'l12_wm_1', kind: 'windmill', x: 1460, y: 1520, armLen: 115, platW: 88, blades: 4, speed: 0.92 },
    { id: 'l12_pend_1', kind: 'pendulum', x: 3160, y: 1190, length: 185, bobR: 22, speed: 1.85 },
    { id: 'l12_pend_2', kind: 'pendulum', x: 3740, y: 640, length: 185, bobR: 22, speed: -1.95 },
  ],

  bombCrates: [
    { id: 'l12_bomb_1', x: 3260, y: 1388, size: 46, alwaysRespawn: true },
  ],

  crackedBlocks: [
    { id: 'l12_crk_1', x: 3500, y: 1392, w: 56, h: 56 },
    { id: 'l12_crk_2', x: 3500, y: 1336, w: 56, h: 56 },
    { id: 'l12_crk_sky', x: 4220, y: 832, w: 56, h: 56 },
  ],

  boulders: [
    { id: 'l12_boulder_sky', x: 2980, y: 808, r: 48, dir: 1, speed: 5.2, triggerX: 3320, stopX: 4860 },
  ],

  springs: [
    { id: 'l12_spr_1', x: 2180, y: 1408, w: 56, h: 24, launchVy: -13.6 },
  ],

  crates: [],
  switches: [
    { id: 'l12_sw_1', x: 3610, y: 1412, w: 64, h: 16, targetGateId: 'l12_gate_1', latch: true },
  ],
  gates: [
    { id: 'l12_gate_1', x: 3740, y: 1360, w: 36, h: 120, openOffsetY: -126 },
  ],
  keys: [],

  // 传送门：要塞大门后 → 高空星耀回廊起点 + 王座竞技场左右双向星界传送门！
  portals: [
    { id: 'pt_l12_up', x: 3820, y: 1375, targetId: 'pt_l12_sky', colorIdx: 2 },
    { id: 'pt_l12_sky', x: 2240, y: 815, targetId: 'pt_l12_up', colorIdx: 2 },
    { id: 'pt_l12_arena_l', x: 5400, y: 815, targetId: 'pt_l12_arena_r', colorIdx: 0 },
    { id: 'pt_l12_arena_r', x: 6380, y: 815, targetId: 'pt_l12_arena_l', colorIdx: 0 },
  ],

  movingPlatforms: [],
  waterZones: [],

  spikes: [
    { id: 'l12_spk_1', x: 1920, y: 1408, w: 192, h: 24 },
    { id: 'l12_spk_2', x: 3560, y: 848, w: 192, h: 24 },
  ],

  enemies: [
    { id: 'l12_en_1', kind: 'drone', x: 1460, y: 1320, size: 36, minX: 1320, maxX: 1600 },
    { id: 'l12_en_2', kind: 'armored', x: 3020, y: 1400, size: 38, minX: 2900, maxX: 3140 },
    { id: 'l12_en_3', kind: 'charger', x: 2660, y: 840, size: 36, minX: 2480, maxX: 2860 },
    { id: 'l12_en_4', kind: 'drone', x: 4540, y: 740, size: 36, minX: 4380, maxX: 4700 },
  ],

  // 终极 4 血星耀机械方块皇 Boss（低重力折跃传送多阶段型！）
  boss: {
    id: 'omega-star-cube-king',
    name: '终极星耀机械方块皇',
    archetype: 'star-portal',
    x: 5980,
    y: 810,
    floorY: 810,
    minX: 5440,
    maxX: 6340,
    triggerX: 5340,
    maxHp: 4,
    size: 104,
  },

  signs: [
    { x: 940, y: 1620, angleDeg: -20, label: '跷跷板+风车' },
    { x: 3820, y: 1290, angleDeg: -90, label: '传送至星耀桥' },
    { x: 3200, y: 790, angleDeg: 0, label: '滚石天桥冲刺!' },
    { x: 5260, y: 790, angleDeg: 0, label: '星耀王座决战!' },
  ],

  stars: [
    { id: 'l12_st_1', x: 500, y: 1580 },
    { id: 'l12_st_2', x: 1120, y: 1500 },
    { id: 'l12_st_3', x: 1460, y: 1360 },
    { id: 'l12_st_4', x: 2560, y: 1180 },
    { id: 'l12_st_5', x: 3500, y: 1240 },
    { id: 'l12_st_6', x: 2660, y: 740 },
    { id: 'l12_st_7', x: 3740, y: 720 },
    { id: 'l12_st_8', x: 4220, y: 730 },
    { id: 'l12_st_9', x: 4720, y: 720 },
    { id: 'l12_st_10', x: 5980, y: 660 },
  ],

  checkpoints: [
    { id: 'l12_cp_1', x: 1760, y: 1388 },
    { id: 'l12_cp_2', x: 2940, y: 1388 },
    { id: 'l12_cp_3', x: 2380, y: 828 },
    { id: 'l12_cp_4', x: 5260, y: 828 },
  ],

  goal: { x: 6620, y: 810 },
};
