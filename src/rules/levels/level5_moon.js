/**
 * 第 7 关：《月面星环站》（轻重力 0.44G + 双向配对传送门）
 * 尺寸：5200 × 1680 · 主题：深空月球（moon） · 初始已解锁：肉球 + 气球 + 铁球
 * 结构：出发台经星环跃至中央星站，通过【橙/蓝双向传送门】分别探索高空轨道舱与下层货舱取回 2 枚门印，解锁终点加速航道！
 */
export const LEVEL_5 = {
  id: 'level-7',
  index: 6,
  title: '第七关 · 月面星环站',
  shortTitle: '月面星环站',
  theme: 'moon',
  mechanicTag: '配对传送门 · 轻重力 0.44G · 星环连弹',
  introToast: '第七关：踏入双向传送门收集两枚门印，体验低重星环飞跃！',
  worldWidth: 5200,
  worldHeight: 1680,
  spawn: { x: 150, y: 1170 },
  initialBall: 'flesh',
  initialUnlockedBalls: ['flesh', 'balloon', 'iron'],
  environment: {
    gravityScale: 0.44,
    underwater: false,
  },

  platforms: [
    // 出发着陆坪（顶面 y=1220）
    { id: 'l7_start', x: 420, y: 1380, w: 840, h: 320, kind: 'moon' },
    // 中继陨石台（顶面 y=1100）
    { id: 'l7_mid_jump', x: 1460, y: 1260, w: 460, h: 320, kind: 'moon' },

    // 中央星站大厅（顶面 y=1060，两侧连接橙/蓝传送门，右侧是双印星门）
    { id: 'l7_hub', x: 2560, y: 1240, w: 1080, h: 360, kind: 'moon-metal' },
    { id: 'l7_gate_roof', x: 3000, y: 560, w: 96, h: 760, kind: 'moon-metal', floating: true },

    // 橙门目的地：高空轨道实验甲板（y=480，气球低重超远跳拿门印 #0！）
    { id: 'l7_orbit_1', x: 1740, y: 520, w: 420, h: 60, kind: 'moon-metal', floating: true },
    { id: 'l7_orbit_2', x: 2560, y: 460, w: 500, h: 52, kind: 'moon-metal', floating: true },
    { id: 'l7_orbit_3', x: 3320, y: 490, w: 360, h: 52, kind: 'moon-metal', floating: true },

    // 蓝门目的地：下层逆风尖刺货舱（x: 3540..4660, y=1420，铁球稳步穿刺顶风拿门印 #1！）
    { id: 'l7_cargo', x: 4100, y: 1520, w: 1120, h: 200, kind: 'moon-metal' },

    // 门后星际加速冲刺区与终点星门（x: 3090..3490, 顶面 y=1060 -> 760）
    { id: 'l7_post_gate', x: 3290, y: 1240, w: 400, h: 360, kind: 'moon-metal' },
    { id: 'l7_goal_plat', x: 4920, y: 1060, w: 520, h: 600, kind: 'moon' },

    { id: 'l7_wall_l', x: -24, y: 840, w: 48, h: 1800, kind: 'moon-metal' },
    { id: 'l7_wall_r', x: 5224, y: 840, w: 48, h: 1800, kind: 'moon-metal' },
  ],

  slopes: [
    {
      id: 'l7_start_ramp',
      verts: [
        { x: 640, y: 1220 },
        { x: 840, y: 1220 },
        { x: 840, y: 1160 },
      ],
      kind: 'moon',
    },
  ],

  oneWayPlatforms: [
    { id: 'l7_ow_hub', x: 2560, y: 890, w: 220, h: 22 },
  ],

  crumblePlatforms: [
    { id: 'l7_cr_1', x: 2140, y: 470, w: 124, h: 26, kind: 'moon-fragile', delayTicks: 46, respawnTicks: 155 },
  ],

  bumpers: [
    { id: 'l7_bmp_1', x: 1060, y: 1090, r: 28, bounceSpeed: 10.6 },
    { id: 'l7_bmp_2', x: 4060, y: 960, r: 30, bounceSpeed: 10.8 },
    { id: 'l7_bmp_3', x: 4320, y: 820, r: 30, bounceSpeed: 10.8 },
    { id: 'l7_bmp_4', x: 4560, y: 740, r: 30, bounceSpeed: 10.6 },
  ],

  windZones: [
    // 起点与终点太空离子加速流
    { id: 'l7_boost_1', x: 1050, y: 980, w: 320, h: 160, fx: 0.25, fy: -0.1, maxVx: 7.4, kind: 'boost' },
    { id: 'l7_boost_end', x: 4250, y: 760, w: 580, h: 180, fx: 0.28, fy: -0.12, maxVx: 7.8, kind: 'boost' },
    // 下层货舱逆风走廊（铁球稳过）
    { id: 'l7_cargo_head', x: 4060, y: 1340, w: 460, h: 180, fx: -1.65, fy: 0, maxVx: -4.2, kind: 'boost' },
  ],

  gravityZones: [],
  swimZones: [],
  ballPickups: [],
  springs: [
    { id: 'l7_spr_1', x: 1620, y: 1088, w: 56, h: 24, launchVy: -11.6 },
    { id: 'l7_spr_end', x: 3420, y: 1048, w: 56, h: 24, launchVy: -11.8 },
  ],
  crates: [],
  switches: [],

  gates: [
    { id: 'l7_gate_main', x: 3000, y: 1000, w: 40, h: 120, openOffsetY: -126 },
  ],
  keys: [
    { id: 'l7_key_orbit', x: 3340, y: 410, targetGateId: 'l7_gate_main', colorIdx: 0 },
    { id: 'l7_key_cargo', x: 4460, y: 1350, targetGateId: 'l7_gate_main', colorIdx: 1 },
  ],

  // 两组双向配对传送门
  portals: [
    { id: 'pt_l7_hub_o', x: 2220, y: 1015, targetId: 'pt_l7_orb_in', colorIdx: 0 },
    { id: 'pt_l7_orb_in', x: 1620, y: 445, targetId: 'pt_l7_hub_o', colorIdx: 0 },
    { id: 'pt_l7_hub_b', x: 2660, y: 1015, targetId: 'pt_l7_car_in', colorIdx: 1 },
    { id: 'pt_l7_car_in', x: 3660, y: 1375, targetId: 'pt_l7_hub_b', colorIdx: 1 },
  ],

  movingPlatforms: [],
  waterZones: [],

  spikes: [
    { id: 'l7_spk_1', x: 1460, y: 1088, w: 96, h: 24 },
    { id: 'l7_spk_cargo', x: 4060, y: 1408, w: 352, h: 24 },
  ],

  enemies: [
    { id: 'l7_en_1', kind: 'charger', x: 2420, y: 1040, size: 36, minX: 2320, maxX: 2560 },
    { id: 'l7_en_2', kind: 'drone', x: 2560, y: 380, size: 36, minX: 2380, maxX: 2740 },
    { id: 'l7_en_3', kind: 'armored', x: 4320, y: 1400, size: 38, minX: 4220, maxX: 4440 },
  ],

  spinners: [
    { id: 'l7_wheel_1', kind: 'windmill', x: 2940, y: 370, armLen: 95, platW: 82, blades: 4, speed: 0.85 },
    { id: 'l7_pend_1', kind: 'pendulum', x: 3860, y: 1180, length: 180, bobR: 22, speed: 1.6 },
  ],

  bombCrates: [
    { id: 'l7_bomb_1', x: 2340, y: 1028, size: 46 },
  ],

  crackedBlocks: [
    { id: 'l7_crk_1', x: 2040, y: 1032, w: 56, h: 56 },
  ],

  signs: [
    { x: 2220, y: 940, angleDeg: -90, label: '橙门·轨道' },
    { x: 2660, y: 940, angleDeg: 90, label: '蓝门·货舱' },
    { x: 2900, y: 960, angleDeg: 0, label: '双印开闸' },
  ],

  stars: [
    { id: 'l7_st_1', x: 420, y: 950 }, // 起点高空星（气球低重力起跳探索获取）
    { id: 'l7_st_2', x: 1060, y: 920 },
    { id: 'l7_st_3', x: 2140, y: 340 },
    { id: 'l7_st_4', x: 2820, y: 360 },
    { id: 'l7_st_5', x: 4060, y: 1330 },
    { id: 'l7_st_6', x: 4060, y: 780 },
    { id: 'l7_st_7', x: 4320, y: 660 },
    { id: 'l7_st_8', x: 4560, y: 600 },
    { id: 'l7_st_9', x: 1960, y: 1005 }, // 裂纹砖密室星（铁球重砸或炸药箱破开）
  ],

  checkpoints: [
    { id: 'l7_cp_0', x: 1360, y: 1068 },
    { id: 'l7_cp_1', x: 2100, y: 1028 },
    { id: 'l7_cp_cargo', x: 3760, y: 1388 },
    { id: 'l7_cp_2', x: 3120, y: 1028 },
  ],

  goal: { x: 4920, y: 710 },
};
