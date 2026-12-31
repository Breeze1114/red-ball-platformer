/**
 * 集中可调参数（位于文件顶部，便于多关卡物理与手感调优）
 *
 * 零延迟操控设计：
 * - 关闭 MatterRunner 历史帧平滑缓冲，改由 Scene 手动固定 60Hz 步长同步驱动
 * - 地面加速 4~5 ticks 达满速，反向转向双倍加速度 + 后按优先（SOCD）
 * - 支持多关卡环境物理参数：标准重力、轻重力（月面/星域）、水底浮力游泳、冰面低摩擦滑行
 */

export const TUNING = {
  // 高清画布与视野
  VIEW_WIDTH: 1920,
  VIEW_HEIGHT: 1080,
  CAM_ZOOM: 1.8, // 1920/1.8 ≈ 1067, 1080/1.8 = 600 逻辑视野
  TILE_SIZE: 32,
  TICK_RATE: 60,
  FIXED_DT_MS: 1000 / 60,

  // 小球体积与 Q 弹物理材质
  BALL_RADIUS: 20,
  BALL_MASS: 2.2,
  BALL_BOUNCE: 0.5, // Q 弹落地回弹，高处坠落产生明显弹性反弹
  BALL_FRICTION: 0.04,
  BALL_AIR_FRICTION: 0.0015,

  // Q 弹果冻弹簧形变振子（二阶欠阻尼弹簧，体积守恒 scaleX = exp(s), scaleY = exp(-s)）
  SQUASH_STIFFNESS: 310,
  SQUASH_DAMPING: 10.6,
  SQUASH_MAX: 0.22,

  // 跳跃与重力（更扎实有分量的物理抛物线：保住跳高但减少发飘滞空）
  WORLD_GRAVITY_Y: 2.15,
  WORLD_GRAVITY_SCALE: 0.001,
  FALL_GRAVITY_MULT: 1.78,
  APEX_HANG_GRAVITY_MULT: 0.68,
  APEX_VEL_THRESHOLD: 2.0,
  JUMP_VELOCITY: -12.25,
  JUMP_CUT: 0.5,
  MAX_FALL_SPEED: 14.2,

  // 助跑跳加成（高速助跑起跳比原地跳更高更远）
  RUN_JUMP_MIN_RATIO: 0.35,
  RUN_JUMP_VY_BOOST: 0.16, // 满速助跑最高 +10.4% 垂直起跳速度
  RUN_JUMP_VX_BOOST: 1.35, // 满速助跑额外向前冲量

  // 手感容错窗口（整数 tick）
  COYOTE_TIME_S: 0.12, // 7 ticks @ 60Hz
  JUMP_BUFFER_S: 0.14, // 8 ticks @ 60Hz
  JUMP_BUFFER_MIN_ASCENT_TICKS: 4, // 缓冲跳松手后的最短满速上升保护（tick）
  MIN_GROUND_NORMAL_Y: -0.35,

  // 真实滚球加速度与惯性滑行（起步顺滑提速、松手自然滚停、急刹有力）
  MAX_RUN_SPEED: 6.8, // px/tick (~408 px/s，助跑冲刺更有速度感)
  SLOPE_BOOST_CAP: 10.2,
  GROUND_ACCEL: 0.52, // 约 13 ticks (~0.22s) 平滑加速至满速，明显感受到提速过程
  GROUND_TURN_ACCEL: 1.25, // 反向急刹有力但保留真实惯性过渡
  GROUND_DECEL: 0.28, // 松手后自然带惯性滚行 ~0.38s 停下
  AIR_ACCEL: 0.46, // 空中微调保留起跳动量，不生硬刹停
  AIR_TURN_ACCEL: 0.82,
  AIR_COAST_DRAG: 0.005, // 空中水平惯性更持久，助跑跳显著更远
  SPIN_TORQUE_FACTOR: 0.024,

  // 冰面滑行物理倍率
  ICE_ACCEL_MULT: 0.52,
  ICE_TURN_ACCEL_MULT: 0.44,
  ICE_DECEL_MULT: 0.14,
  ICE_MAX_SPEED: 7.4,

  // 水底浮力游泳物理参数
  WATER_GRAVITY_MULT: 0.24,
  WATER_MAX_RUN_SPEED: 4.9,
  WATER_ACCEL: 0.72,
  WATER_TURN_ACCEL: 1.15,
  WATER_DRAG_X: 0.065,
  WATER_DRAG_Y: 0.045,
  WATER_MAX_FALL_SPEED: 3.3,
  WATER_SWIM_VY: -6.25,
  WATER_SWIM_HOLD_LIFT: -0.14, // 按住跳跃键水中轻盈上浮微助推
  WATER_SWIM_COOLDOWN_TICKS: 9,

  // 轻重力补偿系数（让低重力起跳飘逸但高度可控不顶天花板）
  LOW_GRAVITY_JUMP_BOOST: 1.16,
  LOW_GRAVITY_FALL_MULT: 1.24,

  // 机关与战斗交互数值
  SPRING_LAUNCH_VY: -17.4,
  BUMPER_BOUNCE_SPEED: 11.6,
  STOMP_BOUNCE_VY: -11.0,
  STOMP_HOLD_BOOST_VY: -13.4,
  HURT_KNOCKBACK_X: 6.2,
  HURT_KNOCKBACK_Y: -7.8,
  INVULNERABLE_TICKS: 72,
  ENEMY_PATROL_SPEED: 1.85,
  CRATE_DENSITY: 0.0024,
  CRATE_FRICTION: 0.6,
  CRATE_AIR_FRICTION: 0.035,
  CRUMBLE_DELAY_TICKS: 38,
  CRUMBLE_RESPAWN_TICKS: 180,
  PORTAL_COOLDOWN_TICKS: 42,
  ONEWAY_SNAP_TOLERANCE: 12,

  // 生命与容错
  MAX_HEARTS: 3,

  // 跟手相机跟随（极小死区 + 高响应指数平滑）
  CAM_DEADZONE_X: 12,
  CAM_DEADZONE_Y: 20,
  CAM_LOOK_AHEAD_X: 48,
  CAM_LOOK_AHEAD_SMOOTH: 11.0,
  CAM_FOLLOW_RATE_X: 15.0,
  CAM_FOLLOW_RATE_Y: 9.0,
  CAM_FALL_LOOKAHEAD_VY: 6.0,
  CAM_FALL_LOOKAHEAD_Y: 60,
  CAM_FALL_LOOKAHEAD_SMOOTH: 6.5,

  // 打击感与屏幕震动（trauma 模型）
  SHAKE_MAX_OFFSET_X: 10,
  SHAKE_MAX_OFFSET_Y: 7,
  SHAKE_DECAY_PER_SEC: 1.5,
  HIT_STOP_STOMP_MS: 42,
  HIT_STOP_HURT_MS: 75,
  HIT_STOP_GROUND_POUND_MS: 58,

  // 铁球空中重砸（Ground Pound）
  GROUND_POUND_WINDUP_TICKS: 8,
  GROUND_POUND_VY: 16.4,
  GROUND_POUND_RADIUS: 138,
  GROUND_POUND_COOLDOWN_TICKS: 24,

  // 球体形态切换配置（共享 20px 半径，切换时绝不卡墙）
  BALL_ORDER: ['flesh', 'balloon', 'iron'],
  BALL_SWITCH_COOLDOWN_TICKS: 7,
  BALL_FORMS: {
    flesh: {
      id: 'flesh',
      name: '肉球',
      shortTag: '默认均衡',
      keyHint: '1',
      mass: 2.4,
      bounce: 0.46,
      gravityMult: 1.0,
      jumpVelMult: 1.0,
      fallGravityMult: 1.78,
      apexHangMult: 0.68,
      maxFallMult: 1.0,
      runSpeedMult: 1.0,
      accelMult: 1.0,
      turnAccelMult: 1.0,
      airAccelMult: 1.0,
      waterGravityMult: 0.24,
      waterSwimVy: -6.25,
      waterMaxFall: 3.3,
      windMult: 1.0,
      springMult: 1.0,
      squashScale: 1.0,
      crumbleRateMult: 1.0,
      spikeImmune: false,
    },
    balloon: {
      id: 'balloon',
      name: '气球',
      shortTag: '轻盈高跳',
      keyHint: '2',
      mass: 0.85,
      bounce: 0.68,
      gravityMult: 0.58,
      jumpVelMult: 1.0,
      fallGravityMult: 1.02,
      apexHangMult: 0.46,
      maxFallMult: 0.62,
      runSpeedMult: 0.96,
      accelMult: 0.88,
      turnAccelMult: 0.92,
      airAccelMult: 1.18,
      waterGravityMult: 0.10,
      waterSwimVy: -7.25,
      waterMaxFall: 1.65,
      windMult: 1.85,
      springMult: 1.18,
      squashScale: 1.32,
      crumbleRateMult: 0.65,
      spikeImmune: false,
    },
    iron: {
      id: 'iron',
      name: '铁球',
      shortTag: '沉重防刺',
      keyHint: '3',
      mass: 7.5,
      bounce: 0.08,
      gravityMult: 1.38,
      jumpVelMult: 0.94,
      fallGravityMult: 2.05,
      apexHangMult: 0.82,
      maxFallMult: 1.35,
      runSpeedMult: 0.84,
      accelMult: 0.78,
      turnAccelMult: 0.90,
      airAccelMult: 0.65,
      waterGravityMult: 0.58,
      waterSwimVy: -3.9,
      waterMaxFall: 5.8,
      windMult: 0.18,
      springMult: 0.68,
      squashScale: 0.22,
      crumbleRateMult: 1.45,
      spikeImmune: true,
    },
  },
};
