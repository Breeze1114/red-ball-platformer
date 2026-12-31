import { TUNING } from '../config/tuning.js';

const NEVER_TICK = -1_000_000_000;

/**
 * 读取指定球体形态的物理配置（缺省安全回退到肉球）
 */
export function getBallForm(ballType = 'flesh', tuning = TUNING) {
  const forms = tuning.BALL_FORMS;
  if (forms && forms[ballType]) return forms[ballType];
  if (forms && forms.flesh) return forms.flesh;
  return {
    id: 'flesh',
    name: '肉球',
    shortTag: '默认均衡',
    keyHint: '1',
    mass: tuning.BALL_MASS,
    bounce: tuning.BALL_BOUNCE,
    gravityMult: 1.0,
    jumpVelMult: 1.0,
    fallGravityMult: tuning.FALL_GRAVITY_MULT,
    apexHangMult: tuning.APEX_HANG_GRAVITY_MULT,
    maxFallMult: 1.0,
    runSpeedMult: 1.0,
    accelMult: 1.0,
    turnAccelMult: 1.0,
    airAccelMult: 1.0,
    waterGravityMult: tuning.WATER_GRAVITY_MULT,
    waterSwimVy: tuning.WATER_SWIM_VY,
    waterMaxFall: tuning.WATER_MAX_FALL_SPEED,
    windMult: 1.0,
    springMult: 1.0,
    squashScale: 1.0,
    crumbleRateMult: 1.0,
    spikeImmune: false,
  };
}

/**
 * 判断某形态球体是否免疫尖刺伤害
 */
export function isBallSpikeImmune(ballType = 'flesh', tuning = TUNING) {
  return Boolean(getBallForm(ballType, tuning).spikeImmune);
}

/**
 * 创建球体物理手感与二阶弹簧果冻形变状态机（纯状态，不依赖 Phaser）
 */
export function createBallFeelState(tuning = TUNING) {
  return {
    tick: 0,
    lastGroundTick: NEVER_TICK,
    lastPressTick: NEVER_TICK,
    lastJumpTick: NEVER_TICK,
    lastSwimTick: NEVER_TICK,
    lastSwitchTick: NEVER_TICK,
    lastSpikeSparkTick: NEVER_TICK,
    lastGroundPoundTick: NEVER_TICK,
    pendingBufferedJumpCutTicks: 0,
    groundPoundState: 'none', // 'none' | 'windup' | 'slam'
    groundPoundTicks: 0,
    ballType: 'flesh',
    groundNormalX: 0,
    groundNormalY: -1,
    groundSurface: 'normal',
    onGround: false,
    inWater: false,
    gravityScale: 1.0,
    coyoteHits: 0,
    bufferHits: 0,
    totalJumps: 0,
    squash: 0,
    squashVel: 0,
    squashX: 1,
    squashY: 1,
    prevVx: 0,
    prevVy: 0,
    invulnTicks: 0,
    coyoteTicksMax: Math.round(tuning.COYOTE_TIME_S * tuning.TICK_RATE),
    bufferTicksMax: Math.round(tuning.JUMP_BUFFER_S * tuning.TICK_RATE),
  };
}

/**
 * 重置起跳宽容与状态（用于复活/重开）
 */
export function resetBallFeelState(state) {
  state.lastGroundTick = NEVER_TICK;
  state.lastPressTick = NEVER_TICK;
  state.lastJumpTick = NEVER_TICK;
  state.lastSwimTick = NEVER_TICK;
  state.lastSpikeSparkTick = NEVER_TICK;
  state.pendingBufferedJumpCutTicks = 0;
  state.groundPoundState = 'none';
  state.groundPoundTicks = 0;
  state.groundNormalX = 0;
  state.groundNormalY = -1;
  state.groundSurface = 'normal';
  state.onGround = false;
  state.inWater = false;
  state.squash = 0;
  state.squashVel = 0;
  state.squashX = 1;
  state.squashY = 1;
  state.prevVx = 0;
  state.prevVy = 0;
  state.invulnTicks = 0;
}

/**
 * 外部动作瞬间给弹簧形变注入脉冲（例如踩弹簧/踩怪/受击/弹射/切换形态）
 */
export function impulseBallSquash(state, squashDelta, velDelta = 0) {
  state.squash += squashDelta;
  state.squashVel += velDelta;
}

/**
 * 每物理 tick 推进一次球体控制与 Q 弹弹簧演算
 * @param {object} env - 当前所处物理环境：{ gravityScale?: number, inWater?: boolean, ballType?: 'flesh'|'balloon'|'iron' }
 */
export function stepBallFeel(state, contact, input, bodyState, tuning = TUNING, env = {}) {
  state.tick += 1;
  if (state.invulnTicks > 0) {
    state.invulnTicks -= 1;
  }

  const ballType = env.ballType || state.ballType || 'flesh';
  state.ballType = ballType;
  const form = getBallForm(ballType, tuning);
  const sqScale = form.squashScale ?? 1.0;

  const inWater = Boolean(env.inWater);
  const rawGravScale = typeof env.gravityScale === 'number' && env.gravityScale > 0 ? env.gravityScale : 1.0;
  const gravityScale = inWater ? Math.min(rawGravScale, form.waterGravityMult) : rawGravScale;
  state.inWater = inWater;
  state.gravityScale = gravityScale;

  const wasOnGround = state.onGround;
  state.onGround = Boolean(contact.onGround);
  if (state.onGround) {
    state.groundNormalX = contact.normalX ?? 0;
    state.groundNormalY = contact.normalY ?? -1;
    state.groundSurface = contact.surface ?? 'normal';
  } else {
    state.groundSurface = 'air';
  }

  const isIce = state.onGround && state.groundSurface === 'ice';

  const downwardDropSpeed = Math.max(bodyState.vy, state.prevVy);
  const landThreshold = inWater ? 2.6 : 2.2;
  const landedThisTick = !wasOnGround && state.onGround && downwardDropSpeed > landThreshold;
  let bounceImpact = 0;
  if (landedThisTick) {
    const denom = (inWater ? form.waterMaxFall : tuning.MAX_FALL_SPEED * form.maxFallMult);
    bounceImpact = Math.min(1, downwardDropSpeed / Math.max(1, denom));
    const scaleFactor = (inWater ? 0.6 : 1.0) * sqScale;
    state.squash += 0.44 * bounceImpact * scaleFactor;
    state.squashVel += 4.4 * bounceImpact * scaleFactor;
  }

  const wallImpact = Number(contact.wallImpact || 0);
  if (wallImpact > 0.25) {
    const w = Math.min(1, wallImpact);
    state.squash -= 0.3 * w * sqScale;
    state.squashVel -= 3.2 * w * sqScale;
  }

  // 用“沿接触面法线方向的离地速度”判定是否真正起跳，避免高速上斜坡或乘上升平台时负 vy 误锁土狼时间
  const normalSpeed = bodyState.vx * state.groundNormalX + bodyState.vy * state.groundNormalY;
  const maxGroundedNormalSpeed = contact.moving ? 4.0 : 1.8;
  const outsideLaunchLock = state.tick - state.lastJumpTick > 2;
  if ((state.onGround || contact.coyoteHold) && outsideLaunchLock && (contact.coyoteHold || normalSpeed <= maxGroundedNormalSpeed)) {
    state.lastGroundTick = state.tick;
  }

  if (input.jumpPressed) {
    state.lastPressTick = state.tick;
  }

  let nextVx = bodyState.vx;
  let nextVy = bodyState.vy;
  let nextAngularVel = bodyState.angularVelocity;
  let jumped = false;
  let swam = false;
  let usedCoyote = false;
  let usedBuffer = false;
  let groundPoundStarted = false;
  let groundPoundLanded = false;

  // 铁球空中重砸（Ground Pound）状态机：仅铁球在陆地空中触发
  if (ballType !== 'iron' || inWater) {
    state.groundPoundState = 'none';
    state.groundPoundTicks = 0;
  } else if (
    state.groundPoundState === 'none' &&
    !state.onGround &&
    input.downPressed &&
    state.tick - state.lastGroundPoundTick >= (tuning.GROUND_POUND_COOLDOWN_TICKS ?? 24)
  ) {
    state.groundPoundState = 'windup';
    state.groundPoundTicks = tuning.GROUND_POUND_WINDUP_TICKS ?? 8;
    state.lastGroundPoundTick = state.tick;
    groundPoundStarted = true;
    nextVx *= 0.2;
    nextVy = -2.2;
    state.squash = -0.22;
    state.squashVel = -2.6;
  } else if (state.groundPoundState === 'windup') {
    state.groundPoundTicks -= 1;
    nextVx *= 0.72;
    nextVy = -0.35;
    if (state.groundPoundTicks <= 0) {
      state.groundPoundState = 'slam';
      nextVx = 0;
      nextVy = tuning.GROUND_POUND_VY ?? 16.4;
      state.squash = -0.26;
    }
  } else if (state.groundPoundState === 'slam') {
    if (state.onGround) {
      state.groundPoundState = 'none';
      state.groundPoundTicks = 0;
      groundPoundLanded = true;
      state.squash = 0.34;
      state.squashVel = 4.6;
    } else {
      nextVx *= 0.82;
      nextVy = Math.max(nextVy, tuning.GROUND_POUND_VY ?? 16.4);
    }
  }

  if (state.groundPoundState !== 'none') {
    state.pendingBufferedJumpCutTicks = 0;
    // 铁球重砸蓄力/俯冲期间跳过普通跳跃与水平加速，保留干脆垂直砸落手感
  } else if (inWater) {
    state.pendingBufferedJumpCutTicks = 0;
    // 水底浮力游泳模式：随时按跳跃键即可向上蹬水划行
    const swimVy = form.waterSwimVy;
    const canSwimStroke = state.tick - state.lastSwimTick >= tuning.WATER_SWIM_COOLDOWN_TICKS;
    if (input.jumpPressed && canSwimStroke) {
      swam = true;
      jumped = true;
      state.lastSwimTick = state.tick;
      state.lastPressTick = NEVER_TICK;
      state.totalJumps += 1;
      nextVy = Math.min(nextVy * 0.35 + swimVy, swimVy);
      state.squash = -0.24 * sqScale;
      state.squashVel = -2.4 * sqScale;
    } else if (input.jumpHeld && nextVy > swimVy * 0.55) {
      // 长按跳跃键时产生轻盈上浮微推力（铁球推力弱，气球浮力强）
      const liftScale = form.id === 'iron' ? 0.45 : form.id === 'balloon' ? 1.45 : 1.0;
      nextVy += tuning.WATER_SWIM_HOLD_LIFT * liftScale;
    }

    // 水平水阻与灵敏转向
    const dir = input.moveDir || 0;
    if (dir !== 0) {
      const isTurning = Math.sign(nextVx) !== 0 && Math.sign(nextVx) !== dir;
      const accel = (isTurning ? tuning.WATER_TURN_ACCEL : tuning.WATER_ACCEL) * form.accelMult;
      const targetVx = dir * tuning.WATER_MAX_RUN_SPEED * form.runSpeedMult;
      const diff = targetVx - nextVx;
      nextVx += Math.sign(diff) * Math.min(Math.abs(diff), accel);
    } else {
      nextVx *= 1 - tuning.WATER_DRAG_X;
      if (Math.abs(nextVx) < 0.04) nextVx = 0;
    }

    // 水中竖直流体阻尼
    nextVy *= 1 - tuning.WATER_DRAG_Y;
    if (nextVy > form.waterMaxFall) {
      nextVy = form.waterMaxFall;
    }

    if (state.onGround) {
      const desiredAngularVel = nextVx / tuning.BALL_RADIUS;
      nextAngularVel = nextAngularVel * 0.3 + desiredAngularVel * 0.7;
    } else if (dir !== 0) {
      nextAngularVel += dir * tuning.SPIN_TORQUE_FACTOR * 0.8;
      nextAngularVel = Math.max(-0.36, Math.min(0.36, nextAngularVel));
    }
  } else {
    // 陆地 / 轻重力 / 冰面常规跳跃控制
    const withinBuffer = state.tick - state.lastPressTick <= state.bufferTicksMax;
    const withinCoyote = state.tick - state.lastGroundTick <= state.coyoteTicksMax;

    if (withinBuffer && withinCoyote) {
      jumped = true;
      usedCoyote = !state.onGround;
      usedBuffer = !input.jumpPressed;
      if (usedCoyote) state.coyoteHits += 1;
      if (usedBuffer) state.bufferHits += 1;
      state.totalJumps += 1;

      const reboundBoost =
        bodyState.vy < -1.0
          ? Math.min(1.4, Math.abs(bodyState.vy) * 0.22) * (form.id === 'iron' ? 0.35 : 1.0)
          : 0;
      const gravJumpFactor =
        gravityScale < 0.99
          ? Math.min(1.0, Math.sqrt(gravityScale) * tuning.LOW_GRAVITY_JUMP_BOOST)
          : 1.0;

      // 助跑跳动量加成：水平跑速超过阈值时起跳更高、前冲更远
      const runRefSpeed = Math.max(1, tuning.MAX_RUN_SPEED * form.runSpeedMult);
      const speedRatio = Math.min(1, Math.abs(bodyState.vx) / runRefSpeed);
      const minRatio = tuning.RUN_JUMP_MIN_RATIO ?? 0.35;
      const runExcess = Math.max(0, speedRatio - minRatio);
      const runVyMult = 1 + runExcess * (tuning.RUN_JUMP_VY_BOOST ?? 0.16);
      const runVxBoost =
        runExcess > 0 && (input.moveDir === 0 || Math.sign(bodyState.vx) === input.moveDir)
          ? Math.sign(bodyState.vx) * runExcess * (tuning.RUN_JUMP_VX_BOOST ?? 1.35)
          : 0;

      nextVy = tuning.JUMP_VELOCITY * gravJumpFactor * form.jumpVelMult * runVyMult - reboundBoost;
      nextVx += runVxBoost;

      // 仅在顺坡或无横向输入时叠加法线微推，避免向上斜坡前冲起跳被向后拽速
      if (
        Math.abs(state.groundNormalX) > 0.25 &&
        (input.moveDir === 0 || Math.sign(state.groundNormalX) === input.moveDir)
      ) {
        nextVx += state.groundNormalX * 1.15;
      }

      state.lastPressTick = NEVER_TICK;
      state.lastGroundTick = NEVER_TICK;
      state.lastJumpTick = state.tick;
      state.onGround = false;

      if (!input.jumpHeld) {
        if (usedBuffer) {
          // 缓冲跳在落地触发时按键已松开：保证至少 4 tick 满速上升后再应用 JUMP_CUT
          state.pendingBufferedJumpCutTicks = tuning.JUMP_BUFFER_MIN_ASCENT_TICKS ?? 4;
        } else {
          nextVy *= tuning.JUMP_CUT;
        }
      } else {
        state.pendingBufferedJumpCutTicks = 0;
      }

      state.squash = -0.29 * sqScale;
      state.squashVel = -3.1 * sqScale;
    }

    if (!jumped && state.pendingBufferedJumpCutTicks > 0) {
      if (state.onGround || nextVy >= 0 || input.jumpHeld) {
        state.pendingBufferedJumpCutTicks = 0;
      } else {
        state.pendingBufferedJumpCutTicks -= 1;
        if (state.pendingBufferedJumpCutTicks === 0) {
          nextVy *= tuning.JUMP_CUT;
        }
      }
    }

    if (!jumped && input.jumpReleased && nextVy < 0 && state.pendingBufferedJumpCutTicks === 0) {
      nextVy *= tuning.JUMP_CUT;
    }

    // 水平跟手滚动控制：支持冰面低摩擦滑行 + 不同球体质量与速度特性
    const dir = input.moveDir || 0;
    const maxRunSpeed = (isIce ? tuning.ICE_MAX_SPEED : tuning.MAX_RUN_SPEED) * form.runSpeedMult;

    if (dir !== 0) {
      const isTurning = Math.sign(nextVx) !== 0 && Math.sign(nextVx) !== dir;
      let accel;
      if (state.onGround) {
        if (isIce) {
          accel = isTurning
            ? tuning.GROUND_TURN_ACCEL * tuning.ICE_TURN_ACCEL_MULT * form.turnAccelMult
            : tuning.GROUND_ACCEL * tuning.ICE_ACCEL_MULT * form.accelMult;
        } else {
          accel = isTurning
            ? (tuning.GROUND_TURN_ACCEL ?? tuning.GROUND_ACCEL * 2) * form.turnAccelMult
            : tuning.GROUND_ACCEL * form.accelMult;
        }
      } else {
        accel = isTurning
          ? (tuning.AIR_TURN_ACCEL ?? tuning.AIR_ACCEL * 1.6) * form.airAccelMult
          : tuning.AIR_ACCEL * form.airAccelMult;
      }

      const pushingSameDir = Math.sign(nextVx) === dir;
      const isOverMaxFromSlope = pushingSameDir && Math.abs(nextVx) > maxRunSpeed;

      if (!isOverMaxFromSlope) {
        const targetVx = dir * maxRunSpeed;
        const diff = targetVx - nextVx;
        const step = Math.sign(diff) * Math.min(Math.abs(diff), accel);
        nextVx += step;
      } else if (!state.onGround) {
        // 助跑起跳超速后在空中平顺保留前冲动量，不瞬间砍回地面限速
        nextVx *= 1 - tuning.AIR_COAST_DRAG;
      } else if (Math.abs(nextVx) > tuning.SLOPE_BOOST_CAP) {
        nextVx = dir * tuning.SLOPE_BOOST_CAP;
      }
    } else if (state.onGround) {
      const slopeSteepness = Math.abs(state.groundNormalX);
      const baseDecel = (isIce ? tuning.GROUND_DECEL * tuning.ICE_DECEL_MULT : tuning.GROUND_DECEL) * form.accelMult;
      const decel = baseDecel * (slopeSteepness > 0.3 ? 0.35 : 1);
      if (Math.abs(nextVx) <= decel) {
        nextVx = 0;
      } else {
        nextVx -= Math.sign(nextVx) * decel;
      }
    } else {
      nextVx *= 1 - tuning.AIR_COAST_DRAG;
    }

    if (state.onGround) {
      const desiredAngularVel = nextVx / tuning.BALL_RADIUS;
      nextAngularVel = nextAngularVel * 0.25 + desiredAngularVel * 0.75;
    } else if (dir !== 0) {
      nextAngularVel += dir * tuning.SPIN_TORQUE_FACTOR;
      nextAngularVel = Math.max(-0.48, Math.min(0.48, nextAngularVel));
    }
  }

  // 重力倍率（相对世界基准 1.0G 的实际倍率，用于直接驱动物理世界）
  let gravityMult = inWater ? gravityScale : gravityScale * form.gravityMult;
  if (state.groundPoundState === 'windup') {
    gravityMult = 0.05;
  } else if (state.groundPoundState === 'slam') {
    gravityMult = gravityScale * 2.8;
  } else if (!inWater) {
    if (nextVy > 0) {
      const fallMult =
        gravityScale < 0.99
          ? (tuning.LOW_GRAVITY_FALL_MULT / tuning.FALL_GRAVITY_MULT) * form.fallGravityMult
          : form.fallGravityMult;
      gravityMult = gravityScale * fallMult;
    } else if (input.jumpHeld && !state.onGround && Math.abs(nextVy) < tuning.APEX_VEL_THRESHOLD) {
      gravityMult = gravityScale * form.gravityMult * form.apexHangMult;
    }

    const baseMaxFall = gravityScale < 0.99 ? tuning.MAX_FALL_SPEED * Math.sqrt(gravityScale) : tuning.MAX_FALL_SPEED;
    const maxFall = baseMaxFall * form.maxFallMult;
    if (nextVy > maxFall) {
      nextVy = maxFall;
    }
  }

  // 二阶欠阻尼体积守恒果冻形变振子
  const dt = 1 / tuning.TICK_RATE;
  const airStretchTarget = !state.onGround ? -Math.min(0.14, Math.abs(nextVy) * 0.011) * sqScale : 0;
  const springAccel =
    -tuning.SQUASH_STIFFNESS * (state.squash - airStretchTarget) -
    tuning.SQUASH_DAMPING * state.squashVel;
  state.squashVel += springAccel * dt;
  state.squash += state.squashVel * dt;

  const maxS = (tuning.SQUASH_MAX ?? 0.34) * Math.max(0.25, sqScale);
  state.squash = Math.max(-maxS, Math.min(maxS, state.squash));

  state.squashX = Math.exp(state.squash);
  state.squashY = Math.exp(-state.squash);

  state.prevVx = nextVx;
  state.prevVy = nextVy;

  return {
    nextVx,
    nextVy,
    nextAngularVel,
    gravityMult,
    jumped,
    swam,
    usedCoyote,
    usedBuffer,
    landedThisTick,
    bounceImpact,
    ballType,
    groundPoundStarted,
    groundPoundLanded,
    groundPoundActive: state.groundPoundState === 'slam',
  };
}
