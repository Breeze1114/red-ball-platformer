/**
 * 多形态 Boss 状态机（纯 JS，脱离 Phaser 以便独立单测）
 *
 * 三种差异化 Boss 原型：
 * 1. `tower-leap`（第 6 关 · 炽炎熔岩魔方王，2 血）：纵向高跃追击 + 俯冲熔岩震荡波，2 阶段二连跃压
 * 2. `charger`（第 9 关 · 巨型机械方块王，3 血）：经典地面冲锋撞壁 + 浮空激光扫射 + 狂暴冲锋
 * 3. `star-portal`（第 12 关 · 终极星耀机械方块皇，4 血）：星界折跃传送 + 低重力空降重砸 + 激光多阶段组合
 */

export function createBossState(cfg = {}) {
  const maxHp = cfg.maxHp || 3;
  const archetype = cfg.archetype || 'charger';
  return {
    id: cfg.id || 'mega-cube-boss',
    name: cfg.name || '巨型机械方块王',
    archetype,
    active: false,
    defeated: false,
    hp: maxHp,
    maxHp,
    phase: 1,
    mode: 'idle', // idle | telegraph | charge | hover | laser | slam | leap | warp_out | warp_in | stunned | hurt | defeated
    modeTicks: 0,
    facing: -1,
    x: cfg.x || 0,
    y: cfg.y || 0,
    homeX: cfg.x || 0,
    homeY: cfg.y || 0,
    minX: cfg.minX ?? (cfg.x || 0) - 260,
    maxX: cfg.maxX ?? (cfg.x || 0) + 260,
    floorY: cfg.floorY ?? (cfg.y || 0),
    vx: 0,
    vy: 0,
    shielded: false,
    laserActive: false,
    warping: false,
    invulnTicks: 0,
    shockwaveThisTick: false,
    bonkedWallThisTick: false,
    teleportedThisTick: false,
    warpFromX: cfg.x || 0,
    warpFromY: cfg.y || 0,
    // 内部招式辅助状态
    leapStartX: cfg.x || 0,
    leapTargetX: cfg.x || 0,
    leapDuration: 42,
    leapHeight: 195,
    comboRemaining: 0,
    nextModeAfterWarp: 'charge',
    warpTargetX: cfg.x || 0,
    warpTargetY: cfg.y || 0,
  };
}

export function activateBoss(boss) {
  if (boss.defeated || boss.active) return false;
  boss.active = true;
  boss.mode = 'telegraph';
  boss.modeTicks = boss.archetype === 'tower-leap' ? 44 : boss.archetype === 'star-portal' ? 40 : 55;
  boss.shielded = true;
  boss.warping = false;
  return true;
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function beginLeap(boss, playerPos) {
  boss.mode = 'leap';
  boss.leapStartX = boss.x;
  boss.leapTargetX = clamp(playerPos.x, boss.minX + 20, boss.maxX - 20);
  boss.leapDuration = boss.phase >= 2 ? 36 : 42;
  boss.leapHeight = boss.phase >= 2 ? 215 : 185;
  boss.modeTicks = boss.leapDuration;
  boss.facing = boss.leapTargetX < boss.x ? -1 : 1;
  boss.shielded = true;
  boss.vx = 0;
  boss.vy = 0;
}

function beginWarp(boss, targetX, targetY, nextMode) {
  boss.mode = 'warp_out';
  boss.modeTicks = 18;
  boss.warping = true;
  boss.shielded = true;
  boss.laserActive = false;
  boss.vx = 0;
  boss.vy = 0;
  boss.warpTargetX = clamp(targetX, boss.minX + 20, boss.maxX - 20);
  boss.warpTargetY = targetY;
  boss.nextModeAfterWarp = nextMode;
}

/**
 * 推进 1 tick Boss AI（60Hz）
 */
export function stepBossState(boss, playerPos) {
  boss.shockwaveThisTick = false;
  boss.bonkedWallThisTick = false;
  boss.teleportedThisTick = false;
  if (boss.invulnTicks > 0) boss.invulnTicks -= 1;

  if (!boss.active || boss.defeated) {
    return boss;
  }

  boss.modeTicks -= 1;

  // ===========================================================================
  // 1. 纵向追逐跃压 Boss（第 6 关：tower-leap）
  // ===========================================================================
  if (boss.archetype === 'tower-leap') {
    if (boss.mode === 'telegraph') {
      boss.vx *= 0.8;
      boss.vy = 0;
      boss.y = boss.floorY;
      boss.shielded = true;
      boss.facing = playerPos.x < boss.x ? -1 : 1;
      if (boss.modeTicks <= 0) {
        boss.comboRemaining = boss.phase >= 2 ? 2 : 1;
        beginLeap(boss, playerPos);
      }
    } else if (boss.mode === 'leap') {
      const progress = clamp(1 - boss.modeTicks / Math.max(1, boss.leapDuration), 0, 1);
      boss.x = boss.leapStartX + (boss.leapTargetX - boss.leapStartX) * progress;
      boss.y = boss.floorY - Math.sin(progress * Math.PI * 0.72) * boss.leapHeight;
      boss.shielded = true;
      if (boss.modeTicks <= 0) {
        boss.mode = 'slam';
        boss.modeTicks = 50;
        boss.vy = 2.0;
      }
    } else if (boss.mode === 'slam') {
      boss.vy += 1.15;
      boss.y += boss.vy;
      boss.shielded = true;
      if (boss.y >= boss.floorY) {
        boss.y = boss.floorY;
        boss.vy = 0;
        boss.shockwaveThisTick = true;
        boss.comboRemaining = Math.max(0, boss.comboRemaining - 1);
        if (boss.comboRemaining > 0) {
          beginLeap(boss, playerPos);
        } else {
          boss.mode = 'stunned';
          boss.modeTicks = boss.phase >= 2 ? 140 : 165;
          boss.shielded = false;
        }
      }
    } else if (boss.mode === 'stunned') {
      boss.vx = 0;
      boss.vy = 0;
      boss.y = boss.floorY;
      boss.shielded = false;
      if (boss.modeTicks <= 0) {
        boss.mode = 'telegraph';
        boss.modeTicks = 42;
        boss.shielded = true;
      }
    } else if (boss.mode === 'hurt') {
      boss.vx *= 0.85;
      boss.y = boss.floorY;
      boss.shielded = true;
      if (boss.modeTicks <= 0) {
        boss.mode = 'telegraph';
        boss.modeTicks = 40;
      }
    }
    return boss;
  }

  // ===========================================================================
  // 2. 低重力传送门多阶段 Boss（第 12 关：star-portal）
  // ===========================================================================
  if (boss.archetype === 'star-portal') {
    if (boss.mode === 'telegraph') {
      boss.vx *= 0.8;
      boss.vy = 0;
      boss.laserActive = false;
      boss.warping = false;
      boss.shielded = true;
      boss.facing = playerPos.x < boss.x ? -1 : 1;
      if (boss.modeTicks <= 0) {
        const farSideX = playerPos.x < boss.homeX ? boss.maxX - 40 : boss.minX + 40;
        if (boss.phase === 1) {
          boss.comboRemaining = 0;
          beginWarp(boss, farSideX, boss.floorY, 'charge');
        } else if (boss.phase === 2) {
          boss.comboRemaining = 0;
          beginWarp(boss, boss.homeX, boss.floorY - 150, 'laser');
        } else if (boss.phase === 3) {
          // 阶段 3：先折跃至玩家头顶重砸，再折跃至侧翼冲锋！
          boss.comboRemaining = 1;
          beginWarp(boss, playerPos.x, boss.floorY - 185, 'slam');
        } else {
          // 阶段 4：先高空折跃激光，再折跃头顶重砸！
          boss.comboRemaining = 1;
          beginWarp(boss, boss.homeX, boss.floorY - 155, 'laser');
        }
      }
    } else if (boss.mode === 'warp_out') {
      boss.warping = true;
      boss.shielded = true;
      if (boss.modeTicks <= 0) {
        boss.warpFromX = boss.x;
        boss.warpFromY = boss.y;
        boss.x = boss.warpTargetX;
        boss.y = boss.warpTargetY;
        boss.teleportedThisTick = true;
        boss.mode = 'warp_in';
        boss.modeTicks = 18;
      }
    } else if (boss.mode === 'warp_in') {
      boss.warping = true;
      boss.shielded = true;
      boss.facing = playerPos.x < boss.x ? -1 : 1;
      if (boss.modeTicks <= 0) {
        boss.warping = false;
        const next = boss.nextModeAfterWarp;
        if (next === 'charge') {
          boss.mode = 'charge';
          boss.modeTicks = 85;
          boss.vx = boss.facing * (boss.phase >= 3 ? 8.2 : 6.6);
        } else if (next === 'laser') {
          boss.mode = 'laser';
          boss.modeTicks = boss.phase >= 4 ? 78 : 92;
          boss.laserActive = true;
        } else {
          boss.mode = 'slam';
          boss.modeTicks = 60;
          boss.vy = 1.2;
        }
      }
    } else if (boss.mode === 'charge') {
      boss.x += boss.vx;
      boss.y = boss.floorY;
      boss.shielded = true;
      if (boss.x <= boss.minX || boss.x >= boss.maxX) {
        boss.x = clamp(boss.x, boss.minX, boss.maxX);
        boss.vx = 0;
        boss.bonkedWallThisTick = true;
        boss.mode = 'stunned';
        boss.modeTicks = 140;
        boss.shielded = false;
      } else if (boss.modeTicks <= 0) {
        boss.vx = 0;
        boss.mode = 'stunned';
        boss.modeTicks = 135;
        boss.shielded = false;
      }
    } else if (boss.mode === 'laser') {
      boss.laserActive = true;
      boss.shielded = true;
      boss.x = boss.homeX + Math.sin(boss.modeTicks * 0.09) * 105;
      if (boss.modeTicks <= 0) {
        boss.laserActive = false;
        if (boss.phase >= 4 && boss.comboRemaining > 0) {
          boss.comboRemaining = 0;
          beginWarp(boss, playerPos.x, boss.floorY - 190, 'slam');
        } else {
          boss.mode = 'slam';
          boss.modeTicks = 60;
          boss.vy = 0.5;
        }
      }
    } else if (boss.mode === 'slam') {
      boss.vy += 0.95;
      boss.y += boss.vy;
      boss.shielded = true;
      if (boss.y >= boss.floorY) {
        boss.y = boss.floorY;
        boss.vy = 0;
        boss.shockwaveThisTick = true;
        if (boss.comboRemaining > 0) {
          boss.comboRemaining = 0;
          const farSideX = playerPos.x < boss.homeX ? boss.maxX - 40 : boss.minX + 40;
          beginWarp(boss, farSideX, boss.floorY, 'charge');
        } else {
          boss.mode = 'stunned';
          boss.modeTicks = 150;
          boss.shielded = false;
        }
      }
    } else if (boss.mode === 'stunned') {
      boss.vx = 0;
      boss.vy = 0;
      boss.y = boss.floorY;
      boss.shielded = false;
      boss.laserActive = false;
      boss.warping = false;
      if (boss.modeTicks <= 0) {
        boss.mode = 'telegraph';
        boss.modeTicks = 38;
        boss.shielded = true;
      }
    } else if (boss.mode === 'hurt') {
      boss.vx *= 0.85;
      boss.y = boss.floorY;
      boss.shielded = true;
      boss.laserActive = false;
      boss.warping = false;
      if (boss.modeTicks <= 0) {
        boss.mode = 'telegraph';
        boss.modeTicks = 38;
      }
    }
    return boss;
  }

  // ===========================================================================
  // 3. 经典冲锋型 Boss（第 9 关及默认：charger）
  // ===========================================================================
  if (boss.mode === 'telegraph') {
    boss.vx *= 0.8;
    boss.vy = 0;
    boss.laserActive = false;
    boss.shielded = true;
    boss.facing = playerPos.x < boss.x ? -1 : 1;
    if (boss.modeTicks <= 0) {
      if (boss.phase % 2 === 0) {
        boss.mode = 'hover';
        boss.modeTicks = boss.phase >= 4 ? 42 : 55;
      } else {
        boss.mode = 'charge';
        boss.modeTicks = boss.phase >= 3 ? 85 : 95;
        boss.vx = boss.facing * (boss.phase >= 3 ? 7.6 : 5.8);
      }
    }
  } else if (boss.mode === 'charge') {
    boss.x += boss.vx;
    boss.y = boss.floorY;
    boss.shielded = true;
    if (boss.x <= boss.minX) {
      boss.x = boss.minX;
      boss.vx = 0;
      boss.bonkedWallThisTick = true;
      boss.mode = 'stunned';
      boss.modeTicks = boss.phase === 3 ? 130 : 155;
      boss.shielded = false;
    } else if (boss.x >= boss.maxX) {
      boss.x = boss.maxX;
      boss.vx = 0;
      boss.bonkedWallThisTick = true;
      boss.mode = 'stunned';
      boss.modeTicks = boss.phase === 3 ? 130 : 155;
      boss.shielded = false;
    } else if (boss.modeTicks <= 0) {
      boss.vx = 0;
      boss.mode = 'stunned';
      boss.modeTicks = 135;
      boss.shielded = false;
    }
  } else if (boss.mode === 'hover') {
    const targetY = boss.floorY - 120;
    boss.y += (targetY - boss.y) * 0.14;
    const targetX = boss.homeX;
    boss.x += (targetX - boss.x) * 0.08;
    boss.vx = 0;
    boss.shielded = true;
    boss.laserActive = false;
    if (boss.modeTicks <= 0) {
      boss.mode = 'laser';
      boss.modeTicks = 95;
      boss.laserActive = true;
    }
  } else if (boss.mode === 'laser') {
    boss.laserActive = true;
    boss.shielded = true;
    boss.x = boss.homeX + Math.sin(boss.modeTicks * 0.08) * 70;
    if (boss.modeTicks <= 0) {
      boss.laserActive = false;
      boss.mode = 'slam';
      boss.modeTicks = 60;
      boss.vy = 0;
    }
  } else if (boss.mode === 'slam') {
    boss.vy += 0.9;
    boss.y += boss.vy;
    boss.shielded = true;
    if (boss.y >= boss.floorY) {
      boss.y = boss.floorY;
      boss.vy = 0;
      boss.shockwaveThisTick = true;
      boss.mode = 'stunned';
      boss.modeTicks = 160;
      boss.shielded = false;
    }
  } else if (boss.mode === 'stunned') {
    boss.vx = 0;
    boss.vy = 0;
    boss.y = boss.floorY;
    boss.shielded = false;
    boss.laserActive = false;
    if (boss.modeTicks <= 0) {
      boss.mode = 'telegraph';
      boss.modeTicks = boss.phase === 3 ? 42 : 52;
      boss.shielded = true;
    }
  } else if (boss.mode === 'hurt') {
    boss.vx *= 0.85;
    boss.y = boss.floorY;
    boss.shielded = true;
    boss.laserActive = false;
    if (boss.modeTicks <= 0) {
      boss.mode = 'telegraph';
      boss.modeTicks = 48;
    }
  }

  return boss;
}

/**
 * 玩家对 Boss 造成伤害（仅眩晕态或铁球重砸可破甲；传送折跃消失时无法命中）
 * @returns {{ hit: boolean, defeated: boolean, hp: number, phase: number }}
 */
export function damageBoss(boss, { isGroundPound = false } = {}) {
  if (!boss.active || boss.defeated || boss.invulnTicks > 0 || boss.warping) {
    return { hit: false, defeated: boss.defeated, hp: boss.hp, phase: boss.phase };
  }
  if (boss.shielded && !isGroundPound) {
    return { hit: false, defeated: false, hp: boss.hp, phase: boss.phase };
  }

  boss.hp = Math.max(0, boss.hp - 1);
  boss.invulnTicks = 55;
  boss.laserActive = false;
  boss.warping = false;
  boss.shielded = true;

  if (boss.hp <= 0) {
    boss.defeated = true;
    boss.mode = 'defeated';
    boss.modeTicks = 0;
    return { hit: true, defeated: true, hp: 0, phase: boss.phase };
  }

  boss.phase = boss.maxHp - boss.hp + 1;
  boss.mode = 'hurt';
  boss.modeTicks = 42;
  return { hit: true, defeated: false, hp: boss.hp, phase: boss.phase };
}
