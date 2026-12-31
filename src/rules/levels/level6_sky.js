/**
 * 第 8 关：《苍穹三翼殿》（中心大厅 + 3 辐射支线门印回溯！）
 * 尺寸：4400 × 2100 · 主题：云巅神殿（sky） · 初始已解锁：肉球 + 气球 + 铁球
 * 结构：中央大厅（3 印终极门）→ 左翼【气球云崖】、下翼【铁球逆风刺廊】、右翼【肉球水泡推箱】→ 集齐三枚门印开启天顶终点门！
 */
export const LEVEL_6 = {
  id: 'level-8',
  index: 7,
  title: '第八关 · 苍穹三翼殿',
  shortTitle: '苍穹三翼殿',
  theme: 'sky',
  mechanicTag: '中心大厅 · 三翼回溯 · 三印锁门',
  introToast: '第八关：向左右下三翼探索集齐三枚门印，开启神殿天顶终点！',
  worldWidth: 4400,
  worldHeight: 2100,
  spawn: { x: 2200, y: 1080 },
  initialBall: 'flesh',
  initialUnlockedBalls: ['flesh', 'balloon', 'iron'],
  environment: {
    gravityScale: 1.0,
    underwater: false,
  },

  platforms: [
    // 中心大厅地板（顶面 y=1140，两侧连通左右翼，中间单向平台通往地宫下翼）
    { id: 'l8_hub_l', x: 1840, y: 1180, w: 500, h: 80, kind: 'marble', floating: true },
    { id: 'l8_hub_r', x: 2560, y: 1180, w: 500, h: 80, kind: 'marble', floating: true },
    // 天顶终点圣坛（位于中心大厅正上方 y=620！）
    { id: 'l8_sanctum', x: 2200, y: 660, w: 680, h: 80, kind: 'marble', floating: true },
    { id: 'l8_sanctum_gate_roof', x: 1860, y: 310, w: 96, h: 360, kind: 'marble', floating: true },
    { id: 'l8_sanctum_wall_r', x: 2540, y: 400, w: 96, h: 520, kind: 'marble', floating: true },

    // === 左翼：气球天空阶梯（x: 180..1520，y: 1140 -> 500） ===
    { id: 'l8_w_floor', x: 1120, y: 1180, w: 740, h: 80, kind: 'marble', floating: true },
    { id: 'l8_w_step1', x: 560, y: 980, w: 320, h: 48, kind: 'marble', floating: true },
    { id: 'l8_w_step2', x: 300, y: 740, w: 280, h: 48, kind: 'marble', floating: true },
    { id: 'l8_w_top', x: 760, y: 540, w: 520, h: 52, kind: 'marble', floating: true },

    // === 下翼：铁球逆风荆棘地廊（x: 1000..3400，顶面 y=1760） ===
    { id: 'l8_s_floor', x: 2200, y: 1920, w: 2600, h: 320, kind: 'marble' },

    // === 右翼：肉球浮空水泡 + 推箱神殿（x: 2790..4200，顶面 y=1140） ===
    { id: 'l8_e_entry', x: 2940, y: 1180, w: 300, h: 80, kind: 'marble', floating: true },
    { id: 'l8_e_hall', x: 3820, y: 1180, w: 760, h: 80, kind: 'marble', floating: true },
    { id: 'l8_e_gate_roof', x: 4000, y: 800, w: 96, h: 440, kind: 'marble', floating: true },

    { id: 'l8_wall_l', x: -24, y: 1050, w: 48, h: 2200, kind: 'marble' },
    { id: 'l8_wall_r', x: 4424, y: 1050, w: 48, h: 2200, kind: 'marble' },
  ],

  slopes: [],

  oneWayPlatforms: [
    // 通往中心天顶圣坛前的上升单向台（中央留出畅通落口直通地廊下翼）
    { id: 'l8_ow_hub_1', x: 1700, y: 940, w: 180, h: 22 },
    { id: 'l8_ow_hub_2', x: 1620, y: 740, w: 180, h: 22 },
  ],

  crumblePlatforms: [
    { id: 'l8_cr_w', x: 1200, y: 660, w: 116, h: 26, kind: 'sky-fragile', delayTicks: 42, respawnTicks: 150 },
  ],

  bumpers: [
    { id: 'l8_bmp_w', x: 420, y: 840, r: 26, bounceSpeed: 10.6 },
    { id: 'l8_bmp_hub', x: 1750, y: 580, r: 26, bounceSpeed: 10.8 },
  ],

  windZones: [
    // 左翼上升风柱助气球冲顶
    { id: 'l8_w_up', x: 290, y: 860, w: 150, h: 460, fx: 0, fy: -0.82, maxVy: -8.6, kind: 'wind' },
    // 下翼强向右吹风（铁球向左顶风过刺拿蓝印！）
    { id: 'l8_s_wind', x: 1920, y: 1660, w: 560, h: 200, fx: 1.65, fy: 0, maxVx: 4.2, kind: 'wind' },
    // 下翼右端上升风柱从开放竖井直回大厅！
    { id: 'l8_s_return_up', x: 3260, y: 1460, w: 180, h: 640, fx: 0, fy: -1.16, maxVy: -9.8, kind: 'wind' },
    // 中央大厅左侧上升风柱去天顶三印门
    { id: 'l8_hub_up', x: 1620, y: 860, w: 160, h: 540, fx: 0, fy: -0.95, maxVy: -9.0, kind: 'wind' },
  ],

  gravityZones: [],

  // 右翼浮空水泡游泳池
  swimZones: [
    { id: 'l8_e_swim', x: 3340, y: 980, w: 420, h: 360 },
  ],

  ballPickups: [],
  springs: [
    { id: 'l8_spr_w', x: 840, y: 1128, w: 56, h: 24, launchVy: -15.6 },
    { id: 'l8_spr_s', x: 3180, y: 1748, w: 56, h: 24, launchVy: -15.4 },
  ],

  crates: [
    { id: 'l8_e_crate', x: 3600, y: 1106, size: 48 },
  ],

  switches: [
    { id: 'l8_e_sw', x: 3820, y: 1132, w: 64, h: 16, targetGateId: 'l8_e_gate', latch: true },
  ],

  gates: [
    // 右翼内门（推箱/踩下即锁定开启）
    { id: 'l8_e_gate', x: 4000, y: 1080, w: 36, h: 120, openOffsetY: -126 },
    // 天顶终极三印大门
    { id: 'l8_final_gate', x: 1860, y: 560, w: 40, h: 120, openOffsetY: -126 },
  ],

  keys: [
    { id: 'l8_key_w', x: 880, y: 460, targetGateId: 'l8_final_gate', colorIdx: 0 },
    { id: 'l8_key_s', x: 1260, y: 1680, targetGateId: 'l8_final_gate', colorIdx: 1 },
    { id: 'l8_key_e', x: 4120, y: 1070, targetGateId: 'l8_final_gate', colorIdx: 2 },
  ],

  // 三翼末端快捷传送门回中央大厅！
  portals: [
    { id: 'pt_l8_w_ret', x: 640, y: 470, targetId: 'pt_l8_hub_w', colorIdx: 0 },
    { id: 'pt_l8_hub_w', x: 1960, y: 1095, targetId: 'pt_l8_w_ret', colorIdx: 0 },
    { id: 'pt_l8_e_ret', x: 4150, y: 1095, targetId: 'pt_l8_hub_e', colorIdx: 2 },
    { id: 'pt_l8_hub_e', x: 2440, y: 1095, targetId: 'pt_l8_e_ret', colorIdx: 2 },
  ],

  movingPlatforms: [],
  waterZones: [],

  spikes: [
    { id: 'l8_spk_s1', x: 1920, y: 1748, w: 384, h: 24 },
    { id: 'l8_spk_s2', x: 2560, y: 1748, w: 224, h: 24 },
  ],

  enemies: [
    { id: 'l8_en_w', kind: 'drone', x: 1160, y: 1040, size: 36, minX: 1020, maxX: 1320 },
    { id: 'l8_en_s', kind: 'armored', x: 2820, y: 1740, size: 38, minX: 2720, maxX: 2940 },
    { id: 'l8_en_e', kind: 'charger', x: 3720, y: 1120, size: 36, minX: 3650, maxX: 3790 },
  ],

  signs: [
    { x: 1810, y: 1080, angleDeg: 180, label: '左翼·气球' },
    { x: 2200, y: 1220, angleDeg: 90, label: '下翼·铁球' },
    { x: 2590, y: 1080, angleDeg: 0, label: '右翼·水泡' },
    { x: 1620, y: 1020, angleDeg: -90, label: '三印天顶' },
  ],

  stars: [
    { id: 'l8_st_1', x: 560, y: 890 },
    { id: 'l8_st_2', x: 290, y: 600 },
    { id: 'l8_st_3', x: 1200, y: 560 },
    { id: 'l8_st_4', x: 1920, y: 1670 },
    { id: 'l8_st_5', x: 3180, y: 1350 },
    { id: 'l8_st_6', x: 3340, y: 860 },
    { id: 'l8_st_7', x: 3820, y: 1030 },
    { id: 'l8_st_8', x: 2200, y: 520 },
  ],

  checkpoints: [
    { id: 'l8_cp_hub', x: 2200, y: 1108 },
    { id: 'l8_cp_w', x: 760, y: 482 },
    { id: 'l8_cp_s', x: 2340, y: 1728 },
    { id: 'l8_cp_e', x: 3500, y: 1108 },
  ],

  goal: { x: 2240, y: 570 },
};
