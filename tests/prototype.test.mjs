import test from 'node:test';
import assert from 'node:assert/strict';
import { TUNING } from '../src/config/tuning.js';
import {
  createBallFeelState,
  stepBallFeel,
  resetBallFeelState,
  impulseBallSquash,
  isBallSpikeImmune,
  getBallForm,
} from '../src/rules/ballFeel.js';
import {
  createGameState,
  collectStar,
  collectKey,
  latchSwitch,
  activateCheckpoint,
  applyDamage,
  triggerInstantRespawn,
  reachGoal,
  formatTimeMs,
  createProgressStore,
  recordLevelCompletion,
  unlockBall,
  switchBall,
  cycleUnlockedBall,
} from '../src/rules/gameState.js';
import { LEVELS, LEVEL_1, validateAllLevels } from '../src/rules/levelData.js';
import { createSettings } from '../src/rules/settings.js';
import { getUnlockedSkins, isSkinUnlocked, BALL_SKINS } from '../src/rules/skins.js';
import {
  evaluateRunMedals,
  formatParDeltaMs,
  isLevelUnlocked,
  summarizeCampaignProgress,
} from '../src/rules/medals.js';
import { createBossState, activateBoss, stepBossState, damageBoss } from '../src/rules/bossState.js';

test('all 12 levels pass structural, escalating-size, skill-carryover, contraptions, and anti-softlock validation', () => {
  assert.equal(LEVELS.length, 12, 'expected 12 levels');
  const result = validateAllLevels(LEVELS);
  assert.equal(result.ok, true, `Validation errors: ${result.errors.join('; ')}`);
  assert.equal(result.uniqueThemes, 6, 'expected 6 distinct themes');

  // 验证关卡索引连续且面积呈总体放大趋势（第 12 关终章最大）
  LEVELS.forEach((lv, i) => assert.equal(lv.index, i, `level ${lv.id} index mismatch`));
  const area = (lv) => lv.worldWidth * lv.worldHeight;
  assert.ok(LEVELS[0].worldWidth >= 4200, 'level 1 should now be a full-featured opening stage');
  assert.deepEqual(LEVELS[0].initialUnlockedBalls, ['flesh'], 'level 1 starts pure with flesh');
  const maxArea = Math.max(...LEVELS.map(area));
  assert.equal(area(LEVELS[11]), maxArea, 'finale level 12 should be the largest level');

  // 验证技能跨关延续：L2 解锁气球 -> L3..L12 默认可用；L4 解锁铁球 -> L5..L12 默认可用
  assert.ok((LEVELS[1].ballPickups || []).some((bp) => bp.ballType === 'balloon'), 'L2 unlocks balloon');
  for (let i = 2; i < LEVELS.length; i++) {
    assert.ok(
      (LEVELS[i].initialUnlockedBalls || []).includes('balloon'),
      `L${i + 1} should carry over balloon`
    );
  }
  assert.ok((LEVELS[3].ballPickups || []).some((bp) => bp.ballType === 'iron'), 'L4 unlocks iron');
  for (let i = 4; i < LEVELS.length; i++) {
    assert.ok(
      (LEVELS[i].initialUnlockedBalls || []).includes('iron'),
      `L${i + 1} should carry over iron`
    );
  }

  // 验证 4 种物理新机关与 3 场 Boss 战全部覆盖
  assert.ok(LEVELS.some((l) => (l.seesaws?.length || 0) > 0), 'expected seesaw levels');
  assert.ok(LEVELS.some((l) => (l.boulders?.length || 0) > 0), 'expected rolling boulder levels');
  assert.ok(LEVELS.some((l) => (l.spinners || []).some((s) => s.kind === 'windmill')), 'expected windmill levels');
  assert.ok(LEVELS.some((l) => (l.spinners || []).some((s) => s.kind === 'pendulum')), 'expected pendulum levels');
  assert.ok(LEVELS.some((l) => (l.bombCrates?.length || 0) > 0), 'expected bomb crate levels');
  const bossLevels = LEVELS.filter((l) => Boolean(l.boss));
  assert.equal(bossLevels.length, 3, 'expected 3 boss encounters (L6 mid-boss, L9 boss, L12 omega boss)');

  // 验证多样化空间结构与新机关全覆盖
  assert.ok(LEVELS.some((l) => l.environment?.underwater === true), 'expected an underwater level');
  assert.ok(
    LEVELS.some((l) => (l.environment?.gravityScale ?? 1) < 0.6 && !l.environment?.underwater),
    'expected a low-gravity level'
  );
  assert.ok(
    LEVELS.some((l) => (l.gravityZones?.length || 0) > 0 && (l.swimZones?.length || 0) > 0),
    'expected a hybrid zone level'
  );
  assert.ok(LEVELS.some((l) => l.worldHeight >= 2000 && l.worldWidth <= 3000), 'expected a vertical tower level');
  assert.ok(LEVELS.some((l) => (l.keys?.length || 0) >= 3), 'expected a 3-key hub level');
  assert.ok(LEVELS.some((l) => (l.portals?.length || 0) >= 2), 'expected a portal level');
  assert.ok(LEVELS.some((l) => (l.oneWayPlatforms?.length || 0) >= 3), 'expected a one-way platform level');
  assert.ok(LEVELS.some((l) => (l.switches || []).some((s) => s.latch === true)), 'expected latching switches');
});

test('ball jump respects coyote time and consumes both timers to prevent double jump', () => {
  const state = createBallFeelState(TUNING);
  const body = { vx: 0, vy: 0, angularVelocity: 0 };

  stepBallFeel(
    state,
    { onGround: true, normalX: 0, normalY: -1 },
    { moveDir: 1, jumpPressed: false, jumpReleased: false, jumpHeld: false },
    body
  );

  for (let i = 0; i < state.coyoteTicksMax - 1; i++) {
    stepBallFeel(
      state,
      { onGround: false },
      { moveDir: 1, jumpPressed: false, jumpReleased: false, jumpHeld: false },
      body
    );
  }

  const jumpRes = stepBallFeel(
    state,
    { onGround: false },
    { moveDir: 1, jumpPressed: true, jumpReleased: false, jumpHeld: true },
    body
  );
  assert.equal(jumpRes.jumped, true);
  assert.equal(jumpRes.usedCoyote, true);
  assert.equal(jumpRes.nextVy, TUNING.JUMP_VELOCITY);

  const secondTry = stepBallFeel(
    state,
    { onGround: false },
    { moveDir: 1, jumpPressed: true, jumpReleased: false, jumpHeld: true },
    { vx: jumpRes.nextVx, vy: jumpRes.nextVy, angularVelocity: jumpRes.nextAngularVel }
  );
  assert.equal(secondTry.jumped, false);
});

test('ball builds acceleration progressively, coasts with inertia, and leaps farther on running jump', () => {
  const state = createBallFeelState(TUNING);
  let vx = 0;
  for (let i = 0; i < 4; i++) {
    const r = stepBallFeel(
      state,
      { onGround: true, normalX: 0, normalY: -1 },
      { moveDir: 1, jumpPressed: false, jumpReleased: false, jumpHeld: false },
      { vx, vy: 0, angularVelocity: 0 }
    );
    vx = r.nextVx;
  }
  assert.ok(vx > 1.5 && vx < TUNING.MAX_RUN_SPEED, `expected gradual acceleration ramp, got ${vx}`);

  for (let i = 0; i < 12; i++) {
    const r = stepBallFeel(
      state,
      { onGround: true, normalX: 0, normalY: -1 },
      { moveDir: 1, jumpPressed: false, jumpReleased: false, jumpHeld: false },
      { vx, vy: 0, angularVelocity: 0 }
    );
    vx = r.nextVx;
  }
  assert.equal(vx, TUNING.MAX_RUN_SPEED, 'expected full sprint speed within ~16 ticks');

  // 松手后应带真实惯性滑行一段距离而不是瞬间刹死
  const coast1 = stepBallFeel(
    state,
    { onGround: true, normalX: 0, normalY: -1 },
    { moveDir: 0, jumpPressed: false, jumpReleased: false, jumpHeld: false },
    { vx, vy: 0, angularVelocity: 0 }
  );
  assert.ok(coast1.nextVx > TUNING.MAX_RUN_SPEED * 0.85, 'expected noticeable rolling coast inertia');

  // 满速助跑起跳比原地跳更高且水平初速更快
  const standState = createBallFeelState(TUNING);
  const standJump = stepBallFeel(
    standState,
    { onGround: true, normalX: 0, normalY: -1 },
    { moveDir: 0, jumpPressed: true, jumpReleased: false, jumpHeld: true },
    { vx: 0, vy: 0, angularVelocity: 0 }
  );
  const runState = createBallFeelState(TUNING);
  const runJump = stepBallFeel(
    runState,
    { onGround: true, normalX: 0, normalY: -1 },
    { moveDir: 1, jumpPressed: true, jumpReleased: false, jumpHeld: true },
    { vx: TUNING.MAX_RUN_SPEED, vy: 0, angularVelocity: 0.3 }
  );
  assert.ok(runJump.nextVy < standJump.nextVy - 0.8, 'running jump should launch noticeably higher');
  assert.ok(runJump.nextVx > TUNING.MAX_RUN_SPEED + 0.5, 'running jump should carry extra forward boost');
});

test('underwater physics allows mid-water swimming strokes and lowers gravity & terminal fall speed', () => {
  const state = createBallFeelState(TUNING);
  const stroke = stepBallFeel(
    state,
    { onGround: false },
    { moveDir: 1, jumpPressed: true, jumpReleased: false, jumpHeld: true },
    { vx: 0, vy: 2.0, angularVelocity: 0 },
    TUNING,
    { inWater: true, gravityScale: 0.24 }
  );
  assert.equal(stroke.swam, true);
  assert.ok(stroke.nextVy < -5.0, `expected upward swim velocity, got ${stroke.nextVy}`);
  assert.ok(stroke.gravityMult <= TUNING.WATER_GRAVITY_MULT);

  // 沉降时应限制在水下最大终端下落速度内
  const sink = stepBallFeel(
    state,
    { onGround: false },
    { moveDir: 0, jumpPressed: false, jumpReleased: false, jumpHeld: false },
    { vx: 0, vy: 9.0, angularVelocity: 0 },
    TUNING,
    { inWater: true, gravityScale: 0.24 }
  );
  assert.ok(sink.nextVy <= TUNING.WATER_MAX_FALL_SPEED);
});

test('low-gravity physics scales gravity cleanly and produces floatier controlled jumps', () => {
  const state = createBallFeelState(TUNING);
  stepBallFeel(
    state,
    { onGround: true, normalX: 0, normalY: -1 },
    { moveDir: 0, jumpPressed: false, jumpReleased: false, jumpHeld: false },
    { vx: 0, vy: 0, angularVelocity: 0 },
    TUNING,
    { gravityScale: 0.44, inWater: false }
  );
  const lowGJump = stepBallFeel(
    state,
    { onGround: true, normalX: 0, normalY: -1 },
    { moveDir: 1, jumpPressed: true, jumpReleased: false, jumpHeld: true },
    { vx: 0, vy: 0, angularVelocity: 0 },
    TUNING,
    { gravityScale: 0.44, inWater: false }
  );
  assert.equal(lowGJump.jumped, true);
  assert.ok(lowGJump.gravityMult < 0.5, `expected low gravity mult, got ${lowGJump.gravityMult}`);
  // 低重力初速度应受控缩放，避免直接撞上天花板
  assert.ok(
    lowGJump.nextVy > TUNING.JUMP_VELOCITY && lowGJump.nextVy < TUNING.JUMP_VELOCITY * 0.6,
    `expected scaled low-G jump velocity, got ${lowGJump.nextVy}`
  );
});

test('ice surface preserves momentum much longer on coasting than normal ground', () => {
  const normalState = createBallFeelState(TUNING);
  const iceState = createBallFeelState(TUNING);
  let normalVx = 5.0;
  let iceVx = 5.0;
  for (let i = 0; i < 6; i++) {
    normalVx = stepBallFeel(
      normalState,
      { onGround: true, normalX: 0, normalY: -1, surface: 'normal' },
      { moveDir: 0, jumpPressed: false, jumpReleased: false, jumpHeld: false },
      { vx: normalVx, vy: 0, angularVelocity: 0 }
    ).nextVx;
    iceVx = stepBallFeel(
      iceState,
      { onGround: true, normalX: 0, normalY: -1, surface: 'ice' },
      { moveDir: 0, jumpPressed: false, jumpReleased: false, jumpHeld: false },
      { vx: iceVx, vy: 0, angularVelocity: 0 }
    ).nextVx;
  }
  assert.ok(iceVx > normalVx + 1.0, `ice (${iceVx.toFixed(2)}) should glide significantly further than normal (${normalVx.toFixed(2)})`);
});

test('jump buffer triggers on landing with 4-tick minimum full ascent before applying JUMP_CUT', () => {
  const state = createBallFeelState(TUNING);
  const body = { vx: 0, vy: 3.0, angularVelocity: 0 };

  const airPress = stepBallFeel(
    state,
    { onGround: false },
    { moveDir: 0, jumpPressed: true, jumpReleased: false, jumpHeld: true },
    body
  );
  assert.equal(airPress.jumped, false);

  stepBallFeel(
    state,
    { onGround: false },
    { moveDir: 0, jumpPressed: false, jumpReleased: true, jumpHeld: false },
    body
  );
  const landed = stepBallFeel(
    state,
    { onGround: true, normalX: 0, normalY: -1 },
    { moveDir: 0, jumpPressed: false, jumpReleased: false, jumpHeld: false },
    body
  );
  assert.equal(landed.jumped, true);
  assert.equal(landed.usedBuffer, true);
  // 落地触发缓冲跳的当帧保持满速起跳，不被立即砍半
  assert.equal(landed.nextVy, TUNING.JUMP_VELOCITY);

  // 随后 3 个 tick（合计满 4 tick 满速上升窗口）内不得提前应用 JUMP_CUT
  let curVy = landed.nextVy;
  for (let i = 0; i < 3; i++) {
    const r = stepBallFeel(
      state,
      { onGround: false },
      { moveDir: 0, jumpPressed: false, jumpReleased: false, jumpHeld: false },
      { vx: 0, vy: curVy, angularVelocity: 0 }
    );
    assert.equal(r.nextVy, curVy, `ascent tick ${i + 2} should remain full-speed`);
  }

  // 第 4 个后续 tick（4 tick 满速保护结束）应用 JUMP_CUT
  const cutTick = stepBallFeel(
    state,
    { onGround: false },
    { moveDir: 0, jumpPressed: false, jumpReleased: false, jumpHeld: false },
    { vx: 0, vy: curVy, angularVelocity: 0 }
  );
  assert.equal(cutTick.nextVy, curVy * TUNING.JUMP_CUT);
});

test('releasing jump early while rising cuts upward velocity', () => {
  const state = createBallFeelState(TUNING);
  const res = stepBallFeel(
    state,
    { onGround: false },
    { moveDir: 0, jumpPressed: false, jumpReleased: true, jumpHeld: false },
    { vx: 0, vy: -8.0, angularVelocity: 0 }
  );
  assert.equal(res.nextVy, -8.0 * TUNING.JUMP_CUT);
});

test('damped spring squash preserves volume and overshoots playfully on landing bounce', () => {
  const state = createBallFeelState(TUNING);
  stepBallFeel(
    state,
    { onGround: true, normalX: 0, normalY: -1 },
    { moveDir: 0, jumpPressed: false, jumpReleased: false, jumpHeld: false },
    { vx: 0, vy: 9.0, angularVelocity: 0 }
  );
  assert.ok(state.squashX > 1.15, `expected wide squashX, got ${state.squashX}`);
  assert.ok(Math.abs(state.squashX * state.squashY - 1) < 1e-6, 'squash must preserve volume');

  let sawStretchOvershoot = false;
  for (let i = 0; i < 30; i++) {
    stepBallFeel(
      state,
      { onGround: true, normalX: 0, normalY: -1 },
      { moveDir: 0, jumpPressed: false, jumpReleased: false, jumpHeld: false },
      { vx: 0, vy: 0, angularVelocity: 0 }
    );
    if (state.squashY > 1.02) sawStretchOvershoot = true;
  }
  assert.equal(sawStretchOvershoot, true, 'expected spring overshoot into stretch');

  impulseBallSquash(state, -0.2, -1.5);
  assert.ok(state.squash < 0);
});

test('resetBallFeelState clears timers and squash safely', () => {
  const state = createBallFeelState(TUNING);
  stepBallFeel(
    state,
    { onGround: true, normalX: 0, normalY: -1 },
    { moveDir: 0, jumpPressed: true, jumpReleased: false, jumpHeld: true },
    { vx: 0, vy: 0, angularVelocity: 0 }
  );
  resetBallFeelState(state);
  assert.equal(state.onGround, false);
  assert.equal(state.squash, 0);
  assert.equal(state.squashX, 1);
  const next = stepBallFeel(
    state,
    { onGround: false },
    { moveDir: 0, jumpPressed: false, jumpReleased: false, jumpHeld: false },
    { vx: 0, vy: 0, angularVelocity: 0 }
  );
  assert.equal(next.jumped, false);
});

test('game state and multi-level progress store track stars, best times, and goal cleanly', () => {
  const gs = createGameState(LEVEL_1);
  assert.equal(collectStar(gs, 'star_1'), true);
  assert.equal(collectStar(gs, 'star_1'), false);
  assert.equal(gs.starsCollected.size, 1);

  assert.equal(activateCheckpoint(gs, 'cp_1', { x: 1475, y: 478 }), true);
  assert.equal(activateCheckpoint(gs, 'cp_1', { x: 1475, y: 478 }), false);
  assert.deepEqual(gs.checkpointPos, { x: 1475, y: 478 });

  assert.deepEqual(applyDamage(gs, 1), { died: false, hearts: 2 });
  assert.deepEqual(applyDamage(gs, 2), { died: true, hearts: 3 });
  assert.equal(gs.deaths, 1);

  assert.equal(triggerInstantRespawn(gs), true);
  assert.equal(gs.deaths, 2);
  assert.equal(gs.hearts, 3);

  assert.equal(reachGoal(gs), true);
  assert.equal(reachGoal(gs), false);
  assert.equal(formatTimeMs(65400), '01:05.4');

  const store = createProgressStore();
  const r1 = recordLevelCompletion(store, 'level-1', { stars: 5, totalStars: 8, elapsedMs: 42000 });
  assert.equal(r1.completed, true);
  assert.equal(r1.bestStars, 5);
  assert.equal(r1.bestTimeMs, 42000);

  const r2 = recordLevelCompletion(store, 'level-1', { stars: 7, totalStars: 8, elapsedMs: 50000 });
  assert.equal(r2.bestStars, 7);
  assert.equal(r2.bestTimeMs, 42000);
});

test('ball forms have distinct weight, jump arc, wind sensitivity, and iron spike immunity', () => {
  const flesh = getBallForm('flesh', TUNING);
  const balloon = getBallForm('balloon', TUNING);
  const iron = getBallForm('iron', TUNING);

  assert.ok(balloon.mass < flesh.mass && flesh.mass < iron.mass, 'mass order balloon < flesh < iron');
  assert.ok(balloon.windMult > flesh.windMult && flesh.windMult > iron.windMult, 'wind sensitivity order');
  assert.equal(isBallSpikeImmune('flesh', TUNING), false);
  assert.equal(isBallSpikeImmune('balloon', TUNING), false);
  assert.equal(isBallSpikeImmune('iron', TUNING), true);

  const G = TUNING.WORLD_GRAVITY_Y * TUNING.WORLD_GRAVITY_SCALE * TUNING.FIXED_DT_MS * TUNING.FIXED_DT_MS;
  const measureApex = (ballType) => {
    const st = createBallFeelState(TUNING);
    const launch = stepBallFeel(
      st,
      { onGround: true, normalX: 0, normalY: -1 },
      { moveDir: 0, jumpPressed: true, jumpReleased: false, jumpHeld: true },
      { vx: 0, vy: 0, angularVelocity: 0 },
      TUNING,
      { gravityScale: 1.0, inWater: false, ballType }
    );
    let y = 0;
    let minY = 0;
    let vy = launch.nextVy;
    let gMult = launch.gravityMult;
    for (let i = 0; i < 200; i++) {
      vy += G * gMult;
      y += vy;
      if (y < minY) minY = y;
      const r = stepBallFeel(
        st,
        { onGround: false },
        { moveDir: 0, jumpPressed: false, jumpReleased: false, jumpHeld: true },
        { vx: 0, vy, angularVelocity: 0 },
        TUNING,
        { gravityScale: 1.0, inWater: false, ballType }
      );
      vy = r.nextVy;
      gMult = r.gravityMult;
      if (y >= 0 && i > 2) break;
    }
    return -minY;
  };

  const fleshApex = measureApex('flesh');
  const balloonApex = measureApex('balloon');
  const ironApex = measureApex('iron');
  assert.ok(balloonApex > fleshApex * 1.55, `balloon apex (${balloonApex.toFixed(1)}) should soar past flesh (${fleshApex.toFixed(1)})`);
  assert.ok(ironApex < fleshApex * 0.78, `iron apex (${ironApex.toFixed(1)}) should stay heavier than flesh (${fleshApex.toFixed(1)})`);
});

test('ball unlock, switch, and cycle enforce lock state cleanly', () => {
  const gs = createGameState(LEVEL_1);
  assert.equal(gs.currentBall, 'flesh');
  assert.equal(gs.unlockedBalls.has('flesh'), true);
  assert.equal(gs.unlockedBalls.has('balloon'), false);
  assert.equal(switchBall(gs, 'balloon'), false, 'cannot switch to locked balloon');
  assert.equal(cycleUnlockedBall(gs, 1), null, 'cannot cycle with only 1 ball unlocked');

  assert.equal(unlockBall(gs, 'balloon'), true);
  assert.equal(unlockBall(gs, 'balloon'), false);
  assert.equal(switchBall(gs, 'balloon'), true);
  assert.equal(gs.currentBall, 'balloon');
  assert.equal(switchBall(gs, 'balloon'), false);

  assert.equal(unlockBall(gs, 'iron'), true);
  assert.equal(cycleUnlockedBall(gs, 1), 'iron');
  assert.equal(cycleUnlockedBall(gs, 1), 'flesh');
  assert.equal(cycleUnlockedBall(gs, -1), 'iron');

  assert.equal(collectKey(gs, 'k1'), true);
  assert.equal(collectKey(gs, 'k1'), false);
  assert.equal(latchSwitch(gs, 'sw1'), true);
  assert.equal(latchSwitch(gs, 'sw1'), false);
});

test('jumping works reliably while rolling fast up slopes and riding rising platforms', () => {
  // 模拟高速向右冲上 150x40 斜坡（vx=6.1, vy=-1.63）持续 20 帧后起跳
  const slopeState = createBallFeelState(TUNING);
  const len = Math.hypot(40, 150);
  const nx = -40 / len;
  const ny = -150 / len;
  for (let i = 0; i < 20; i++) {
    stepBallFeel(
      slopeState,
      { onGround: true, normalX: nx, normalY: ny, surface: 'normal' },
      { moveDir: 1, jumpPressed: false, jumpReleased: false, jumpHeld: false },
      { vx: 6.1, vy: -1.63, angularVelocity: 0.3 }
    );
  }
  const slopeJump = stepBallFeel(
    slopeState,
    { onGround: true, normalX: nx, normalY: ny, surface: 'normal' },
    { moveDir: 1, jumpPressed: true, jumpReleased: false, jumpHeld: true },
    { vx: 6.1, vy: -1.63, angularVelocity: 0.3 }
  );
  assert.equal(slopeJump.jumped, true, 'must jump cleanly on fast uphill slope');
  assert.ok(slopeJump.nextVx >= 6.1, 'uphill jump should not pull horizontal momentum backward');

  // 起跳后紧接着若仍有 1 帧贴面回调，不得误刷新土狼时间产生二段跳
  const doubleTry = stepBallFeel(
    slopeState,
    { onGround: true, normalX: nx, normalY: ny, surface: 'normal' },
    { moveDir: 1, jumpPressed: true, jumpReleased: false, jumpHeld: true },
    { vx: slopeJump.nextVx, vy: slopeJump.nextVy, angularVelocity: 0.3 }
  );
  assert.equal(doubleTry.jumped, false, 'must prevent double jump inside launch lock');

  // 模拟高速冲上冰坡（vx=7.4, vy=-2.78）同样能正常起跳
  const iceSlopeState = createBallFeelState(TUNING);
  const iLen = Math.hypot(60, 160);
  const inx = -60 / iLen;
  const iny = -160 / iLen;
  for (let i = 0; i < 15; i++) {
    stepBallFeel(
      iceSlopeState,
      { onGround: true, normalX: inx, normalY: iny, surface: 'ice' },
      { moveDir: 1, jumpPressed: false, jumpReleased: false, jumpHeld: false },
      { vx: 7.4, vy: -2.78, angularVelocity: 0.35 }
    );
  }
  const iceJump = stepBallFeel(
    iceSlopeState,
    { onGround: true, normalX: inx, normalY: iny, surface: 'ice' },
    { moveDir: 1, jumpPressed: true, jumpReleased: false, jumpHeld: true },
    { vx: 7.4, vy: -2.78, angularVelocity: 0.35 }
  );
  assert.equal(iceJump.jumped, true, 'must jump cleanly on fast ice ramp');

  // 模拟站在上升电梯平台（vy=-2.8）上也能稳定起跳
  const liftState = createBallFeelState(TUNING);
  for (let i = 0; i < 15; i++) {
    stepBallFeel(
      liftState,
      { onGround: true, normalX: 0, normalY: -1, surface: 'normal', moving: true },
      { moveDir: 0, jumpPressed: false, jumpReleased: false, jumpHeld: false },
      { vx: 0, vy: -2.8, angularVelocity: 0 }
    );
  }
  const liftJump = stepBallFeel(
    liftState,
    { onGround: true, normalX: 0, normalY: -1, surface: 'normal', moving: true },
    { moveDir: 0, jumpPressed: true, jumpReleased: false, jumpHeld: true },
    { vx: 0, vy: -2.8, angularVelocity: 0 }
  );
  assert.equal(liftJump.jumped, true, 'must jump cleanly on rising moving platform');
});

test('iron ball airborne ground pound enters windup, slams down, and lands with shockwave', () => {
  const st = createBallFeelState(TUNING);
  // 肉球空中按 ↓ 不触发重砸
  const fleshTry = stepBallFeel(
    st,
    { onGround: false },
    { moveDir: 0, jumpPressed: false, jumpReleased: false, jumpHeld: false, downPressed: true },
    { vx: 2, vy: 0, angularVelocity: 0 },
    TUNING,
    { ballType: 'flesh', inWater: false }
  );
  assert.equal(fleshTry.groundPoundStarted, false);

  // 铁球空中按 ↓ 触发蓄力 -> 俯冲 -> 落地重砸
  const start = stepBallFeel(
    st,
    { onGround: false },
    { moveDir: 0, jumpPressed: false, jumpReleased: false, jumpHeld: false, downPressed: true },
    { vx: 2, vy: 0, angularVelocity: 0 },
    TUNING,
    { ballType: 'iron', inWater: false }
  );
  assert.equal(start.groundPoundStarted, true);
  assert.equal(st.groundPoundState, 'windup');

  let slammed = false;
  for (let i = 0; i < (TUNING.GROUND_POUND_WINDUP_TICKS || 8) + 2; i++) {
    const r = stepBallFeel(
      st,
      { onGround: false },
      { moveDir: 0, jumpPressed: false, jumpReleased: false, jumpHeld: false, downPressed: false },
      { vx: 0, vy: 0, angularVelocity: 0 },
      TUNING,
      { ballType: 'iron', inWater: false }
    );
    if (r.groundPoundActive) slammed = true;
  }
  assert.equal(slammed, true, 'iron ball should enter slam phase after windup');

  const landed = stepBallFeel(
    st,
    { onGround: true, normalX: 0, normalY: -1 },
    { moveDir: 0, jumpPressed: false, jumpReleased: false, jumpHeld: false, downPressed: false },
    { vx: 0, vy: TUNING.GROUND_POUND_VY, angularVelocity: 0 },
    TUNING,
    { ballType: 'iron', inWater: false }
  );
  assert.equal(landed.groundPoundLanded, true, 'landing from slam must trigger shockwave');
  assert.equal(st.groundPoundState, 'none');
});

test('boss state machine cycles through 3 phases, respects shield, and defeats cleanly', () => {
  const boss = createBossState({
    id: 'test-boss',
    x: 500,
    y: 400,
    floorY: 400,
    minX: 200,
    maxX: 800,
    maxHp: 3,
  });
  assert.equal(activateBoss(boss), true);
  assert.equal(boss.shielded, true);

  // 护盾开启时普通踩头无效，铁球重砸可直接破甲
  assert.equal(damageBoss(boss, { isGroundPound: false }).hit, false);
  const p1Hit = damageBoss(boss, { isGroundPound: true });
  assert.equal(p1Hit.hit, true);
  assert.equal(p1Hit.hp, 2);
  assert.equal(p1Hit.phase, 2);

  // 推进阶段 2 直至眩晕露破绽，再普通踩头命中
  boss.invulnTicks = 0;
  let reachedStun = false;
  for (let i = 0; i < 420; i++) {
    stepBossState(boss, { x: 300, y: 400 });
    if (boss.mode === 'stunned') {
      reachedStun = true;
      break;
    }
  }
  assert.equal(reachedStun, true, 'phase 2 boss should eventually land and enter stunned state');
  const p2Hit = damageBoss(boss, { isGroundPound: false });
  assert.equal(p2Hit.hit, true);
  assert.equal(p2Hit.hp, 1);

  boss.invulnTicks = 0;
  const finalHit = damageBoss(boss, { isGroundPound: true });
  assert.equal(finalHit.defeated, true);
  assert.equal(boss.mode, 'defeated');
});

test('boss archetypes differentiate level 6 tower-leap and level 12 star-portal behaviors', () => {
  // 第 6 关 tower-leap：纵向跃起追击并俯冲震荡波
  const leapBoss = createBossState({
    id: 'volcano-mid-boss',
    archetype: 'tower-leap',
    x: 420,
    y: 530,
    floorY: 530,
    minX: 220,
    maxX: 740,
    maxHp: 2,
  });
  activateBoss(leapBoss);
  let sawLeap = false;
  let sawShockwave = false;
  let sawStun = false;
  for (let i = 0; i < 240; i++) {
    stepBossState(leapBoss, { x: 600, y: 530 });
    if (leapBoss.mode === 'leap' && leapBoss.y < leapBoss.floorY - 60) sawLeap = true;
    if (leapBoss.shockwaveThisTick) sawShockwave = true;
    if (leapBoss.mode === 'stunned') {
      sawStun = true;
      break;
    }
  }
  assert.equal(sawLeap, true, 'tower-leap boss should leap high vertically');
  assert.equal(sawShockwave, true, 'tower-leap boss should trigger shockwave on slam');
  assert.equal(sawStun, true, 'tower-leap boss should become stunned after leap combo');

  // 第 12 关 star-portal：折跃传送并在不同阶段组合招式
  const portalBoss = createBossState({
    id: 'omega-star-cube-king',
    archetype: 'star-portal',
    x: 5980,
    y: 810,
    floorY: 810,
    minX: 5440,
    maxX: 6340,
    maxHp: 4,
  });
  activateBoss(portalBoss);
  let sawTeleport = false;
  let sawWarpProtection = false;
  for (let i = 0; i < 260; i++) {
    stepBossState(portalBoss, { x: 5500, y: 810 });
    if (portalBoss.warping) {
      const blocked = damageBoss(portalBoss, { isGroundPound: true });
      if (!blocked.hit) sawWarpProtection = true;
    }
    if (portalBoss.teleportedThisTick) {
      sawTeleport = true;
      break;
    }
  }
  assert.equal(sawTeleport, true, 'star-portal boss should teleport across arena');
  assert.equal(sawWarpProtection, true, 'star-portal boss should be untargetable mid-warp');
});

test('medals, world map unlocks, settings clamping, and star skins work together', () => {
  const settings = createSettings({ bgmVolume: 1.5, sfxVolume: -0.2, screenShake: false });
  assert.equal(settings.bgmVolume, 1);
  assert.equal(settings.sfxVolume, 0);
  assert.equal(settings.screenShake, false);

  const m1 = evaluateRunMedals('level-1', {
    stars: 6,
    totalStars: 6,
    elapsedMs: 30_000,
    deaths: 0,
    tookDamage: false,
  });
  assert.equal(m1.allStars, true);
  assert.equal(m1.speedGold, true);
  assert.equal(m1.noDamage, true);
  assert.equal(m1.medalCount, 3);

  const store = createProgressStore();
  assert.equal(isLevelUnlocked(0, LEVELS, store, false), true);
  assert.equal(isLevelUnlocked(1, LEVELS, store, false), false);
  assert.equal(isLevelUnlocked(1, LEVELS, store, true), true);

  recordLevelCompletion(store, LEVELS[0].id, {
    stars: 8,
    totalStars: 8,
    elapsedMs: 30_000,
    noDamage: true,
    speedGold: true,
  });
  assert.equal(isLevelUnlocked(1, LEVELS, store, false), true);

  const summary = summarizeCampaignProgress(LEVELS, store);
  assert.equal(summary.clearedCount, 1);
  assert.equal(summary.totalStars, 8);
  assert.equal(summary.totalMedals, 3);

  assert.equal(isSkinUnlocked('classic', 0), true);
  assert.equal(isSkinUnlocked('leafsprout', 3), false);
  assert.equal(isSkinUnlocked('leafsprout', 6), true);
  assert.ok(getUnlockedSkins(60).length === BALL_SKINS.length);
  assert.ok(
    LEVELS[8].boss && LEVELS[8].boss.maxHp === 3 && LEVELS[8].boss.archetype === 'charger',
    'Level 9 should feature charger chapter boss'
  );
  assert.ok(
    LEVELS[5].boss && LEVELS[5].boss.maxHp === 2 && LEVELS[5].boss.archetype === 'tower-leap',
    'Level 6 should feature tower-leap mid-boss'
  );
  assert.ok(
    LEVELS[11].boss && LEVELS[11].boss.maxHp === 4 && LEVELS[11].boss.archetype === 'star-portal',
    'Level 12 should feature star-portal omega boss'
  );
  assert.ok((LEVELS[6].checkpoints?.length || 0) >= 4, 'Level 7 should have at least 4 checkpoints');
  assert.equal(formatParDeltaMs(54_800, 58_000), '−3.2s');
  assert.equal(formatParDeltaMs(59_500, 58_000), '+1.5s');
});
