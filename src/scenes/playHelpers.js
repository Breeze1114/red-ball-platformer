/**
 * PlayScene 扩展机制与战斗模块（解耦复杂子系统，保持 PlayScene 清晰易维护）：
 * 1. 机关能量导线（Switch/Key -> Gate 发光视觉连线，所见即所得）
 * 2. 铁球重砸专属可粉碎裂纹石砖（Cracked Blocks）
 * 3. 多样化敌人 AI（minion / armored / drone / charger）
 * 4. 终局巨型机械方块王 Boss 战（3 阶段三球联动破防）
 */

import Phaser from 'phaser';
import { TUNING } from '../config/tuning.js';
import { PROP_PALETTE, hexToInt } from '../gfx/palette.js';
import { createBossState, activateBoss, stepBossState, damageBoss } from '../rules/bossState.js';
import { applyDamage } from '../rules/gameState.js';
import { impulseBallSquash } from '../rules/ballFeel.js';
import { synthAudio } from '../audio/synthAudio.js';

// =============================================================================
// 1. 机关能量导线（视觉连接开关/门印与目标大门）
// =============================================================================
export function buildEnergyConduits(scene) {
  scene.energyConduits = [];
  const gfx = scene.add.graphics().setDepth(3.15);
  scene.energyConduitGraphics = gfx;

  for (const sw of scene.switches || []) {
    const gate = scene.gates?.get(sw.cfg.targetGateId);
    if (!gate) continue;
    const pair = PROP_PALETTE.switchGatePairs[sw.pairIdx % PROP_PALETTE.switchGatePairs.length];
    scene.energyConduits.push({
      kind: 'switch',
      source: sw,
      gate,
      x0: sw.cfg.x,
      y0: sw.cfg.y + 4,
      x1: gate.cfg.x,
      y1: gate.cfg.y,
      colorOff: hexToInt(pair.fill),
      colorOn: hexToInt(pair.active),
    });
  }

  for (const keyObj of scene.keySeals?.values() || []) {
    const gate = scene.gates?.get(keyObj.cfg.targetGateId);
    if (!gate) continue;
    const pair = PROP_PALETTE.switchGatePairs[keyObj.pairIdx % PROP_PALETTE.switchGatePairs.length];
    scene.energyConduits.push({
      kind: 'key',
      source: keyObj,
      gate,
      x0: keyObj.cfg.x,
      y0: keyObj.cfg.y,
      x1: gate.cfg.x,
      y1: gate.cfg.y,
      colorOff: hexToInt(pair.fill),
      colorOn: hexToInt(pair.active),
    });
  }
}

export function updateEnergyConduits(scene, timeMs) {
  const gfx = scene.energyConduitGraphics;
  if (!gfx || !scene.energyConduits?.length) return;
  gfx.clear();

  const phase = (timeMs * 0.0012) % 1;
  for (const c of scene.energyConduits) {
    const active =
      c.kind === 'switch'
        ? Boolean(c.source.pressed || c.source.latched)
        : Boolean(c.source.collected);
    const col = active ? c.colorOn : c.colorOff;
    const alpha = active ? 0.85 : 0.34;
    const midX = (c.x0 + c.x1) * 0.5;
    const midY = Math.max(c.y0, c.y1) + 46;

    // 柔和发光底线
    gfx.lineStyle(active ? 5 : 2.5, col, alpha * 0.45);
    const curve = new Phaser.Curves.QuadraticBezier(
      new Phaser.Math.Vector2(c.x0, c.y0),
      new Phaser.Math.Vector2(midX, midY),
      new Phaser.Math.Vector2(c.x1, c.y1)
    );
    curve.draw(gfx, 24);

    // 沿导线奔跑的能量光点（直观指示“这个机关连向那扇门”）
    const dotCount = active ? 4 : 2;
    for (let i = 0; i < dotCount; i++) {
      const t = (phase + i / dotCount) % 1;
      const pt = curve.getPoint(t);
      gfx.fillStyle(active ? 0xfff8dc : col, active ? 0.95 : 0.6);
      gfx.fillCircle(pt.x, pt.y, active ? 4.2 : 2.6);
    }
  }
}

// =============================================================================
// 2. 铁球重砸可粉碎裂纹石砖（Cracked Blocks）
// =============================================================================
export function buildCrackedBlocks(scene) {
  scene.crackedBlocks = [];
  const crackedTex = scene.textures.exists('art-prop-cracked-block')
    ? 'art-prop-cracked-block'
    : 'cracked-block';
  for (const cb of scene.level.crackedBlocks || []) {
    const w = cb.w || 56;
    const h = cb.h || 56;
    const body = scene.matter.add.rectangle(cb.x, cb.y, w, h, {
      isStatic: true,
      label: `cracked:${cb.id}`,
    });
    const visual = scene.add.image(cb.x, cb.y, crackedTex)
      .setDisplaySize(w + 2, h + 2)
      .setDepth(6.2);
    const obj = { cfg: cb, body, visual, w, h, broken: false };
    scene.bodyRoles.set(body.id, { type: 'ground', surface: 'normal', cracked: obj });
    scene.crackedBlocks.push(obj);
  }
}

export function triggerGroundPoundShockwave(scene, px, py) {
  const radius = TUNING.GROUND_POUND_RADIUS ?? 138;
  scene._addTrauma(0.62);
  scene._triggerHitStop(TUNING.HIT_STOP_GROUND_POUND_MS ?? 58);
  synthAudio.playGroundPoundLand();

  // 双层金色+冷钢重砸冲击波特效
  for (let i = 0; i < 2; i++) {
    const ring = scene.add.image(px, py + TUNING.BALL_RADIUS - 2, 'ring-wave')
      .setDisplaySize(44, 16)
      .setTint(i === 0 ? 0xf7d266 : 0xb8c8d8)
      .setAlpha(0.95)
      .setDepth(21);
    scene.tweens.add({
      targets: ring,
      scaleX: (radius * 2) / 44,
      scaleY: 1.9 + i * 0.5,
      alpha: 0,
      duration: 320 + i * 90,
      ease: 'Cubic.easeOut',
      onComplete: () => ring.destroy(),
    });
  }
  scene.sparkEmitter.emitParticleAt(px, py + TUNING.BALL_RADIUS - 4, 18);
  scene.dustEmitter.emitParticleAt(px, py + TUNING.BALL_RADIUS - 2, 16);

  // 1) 粉碎范围内的裂纹石砖
  let shatteredAny = false;
  for (const cb of scene.crackedBlocks || []) {
    if (cb.broken) continue;
    const dist = Math.hypot(cb.cfg.x - px, cb.cfg.y - (py + TUNING.BALL_RADIUS));
    if (dist <= radius * 0.92) {
      cb.broken = true;
      scene.contactMap.delete(cb.body.id);
      scene.bodyRoles.delete(cb.body.id);
      scene.matter.world.remove(cb.body);
      cb.visual.destroy();
      scene.burstEmitter.setParticleTint(0xc8a97e);
      scene.burstEmitter.emitParticleAt(cb.cfg.x, cb.cfg.y, 20);
      shatteredAny = true;
    }
  }
  if (shatteredAny) synthAudio.playShatter();

  // 2) 震碎/消灭范围内全部敌人（包括带刺的铁甲怪！）
  for (const e of scene.enemies || []) {
    if (!e.alive) continue;
    const dist = Math.hypot(e.body.position.x - px, e.body.position.y - py);
    if (dist <= radius) {
      defeatEnemy(scene, e);
    }
  }

  // 3) 冲击波也能震伤近距离的 Boss！
  if (scene.bossObj && scene.bossObj.state.active && !scene.bossObj.state.defeated) {
    const b = scene.bossObj.state;
    const dist = Math.hypot(b.x - px, b.y - py);
    if (dist <= radius + 48) {
      applyBossDamage(scene, true);
    }
  }
}

export function defeatEnemy(scene, enemy) {
  if (!enemy.alive) return;
  enemy.alive = false;
  scene.gameState.stompCount += 1;
  const ex = enemy.body.position.x;
  const ey = enemy.body.position.y;
  scene.bodyRoles.delete(enemy.body.id);
  scene.matter.world.remove(enemy.body);
  enemy.visual.destroy();
  enemy.accessory?.destroy();
  scene.burstEmitter.setParticleTint(PROP_PALETTE.particles.enemyBurst);
  scene.burstEmitter.emitParticleAt(ex, ey, 18);
  synthAudio.playStomp();
}

// =============================================================================
// 3. 多样化敌人构建与 AI 步进（minion / armored / drone / charger）
// =============================================================================
export function buildEnhancedEnemies(scene) {
  const theme = scene.level.theme || 'meadow';
  const accKey = `enemy-acc-${theme}`;
  const hasAcc = scene.textures.exists(accKey);
  const isFaceOverlay = theme === 'volcano';

  for (const e of scene.level.enemies || []) {
    const kind = e.kind || 'minion';
    const size = e.size || 36;
    const isDrone = kind === 'drone';

    const body = scene.matter.add.rectangle(e.x, e.y, size, size, {
      density: 0.002,
      friction: 0.05,
      frictionAir: isDrone ? 0.08 : 0.01,
      restitution: 0.12,
      isStatic: isDrone,
      label: `enemy:${e.id}`,
    });
    if (!isDrone) {
      scene.matter.body.setInertia(body, Infinity);
    }

    const pickTex = (artKey, fallbackKey) =>
      scene.textures.exists(artKey) ? artKey : fallbackKey;
    const texKey =
      kind === 'armored'
        ? pickTex('art-enemy-armored', 'enemy-armored')
        : kind === 'drone'
          ? pickTex('art-enemy-drone', 'enemy-drone')
          : kind === 'charger'
            ? pickTex('art-enemy-charger', 'enemy-charger')
            : pickTex('art-enemy-minion', 'enemy-minion');

    const visual = scene.add.image(e.x, e.y, texKey)
      .setDisplaySize(kind === 'drone' ? size + 24 : size + 10, size + 10)
      .setDepth(9);

    let accessory = null;
    let accOffsetY = -(size * 0.5) - 2;
    const useLegacyAcc = kind === 'minion' && hasAcc && !scene.textures.exists('art-enemy-minion');
    if (useLegacyAcc) {
      if (isFaceOverlay) {
        accOffsetY = 0;
        accessory = scene.add.image(e.x, e.y, accKey)
          .setDisplaySize(size + 4, size + 4)
          .setDepth(9.2);
      } else {
        const accH = theme === 'sky' ? 18 : 16;
        accessory = scene.add.image(e.x, e.y + accOffsetY, accKey)
          .setDisplaySize(size + 6, accH)
          .setDepth(9.2);
      }
    }

    const enemyObj = {
      cfg: e,
      kind,
      body,
      visual,
      accessory,
      accOffsetY,
      dir: 1,
      alive: true,
      baseY: e.y,
      phase: Math.random() * Math.PI * 2,
      aiMode: 'patrol', // charger: patrol | telegraph | charge | stunned
      aiTicks: 0,
      prevX: e.x,
      prevY: e.y,
      prevAngle: 0,
    };
    scene.bodyRoles.set(body.id, { type: 'enemy', enemy: enemyObj });
    scene.enemies.push(enemyObj);
  }
}

export function stepEnhancedEnemies(scene) {
  const px = scene.playerBody.position.x;
  const py = scene.playerBody.position.y;
  const tick = scene.feelState.tick;

  for (const e of scene.enemies) {
    if (!e.alive) continue;

    if (e.kind === 'drone') {
      const speed = e.cfg.speed || 1.65;
      let nextX = e.body.position.x + e.dir * speed;
      if (nextX <= e.cfg.minX) {
        nextX = e.cfg.minX;
        e.dir = 1;
      } else if (nextX >= e.cfg.maxX) {
        nextX = e.cfg.maxX;
        e.dir = -1;
      }
      const nextY = e.baseY + Math.sin(tick * 0.06 + e.phase) * 24;
      scene.matter.body.setPosition(e.body, { x: nextX, y: nextY }, true);
      e.visual.setFlipX(e.dir < 0);
      continue;
    }

    if (e.kind === 'charger') {
      if (e.aiMode === 'patrol') {
        if (e.body.position.x <= e.cfg.minX) e.dir = 1;
        if (e.body.position.x >= e.cfg.maxX) e.dir = -1;
        scene.matter.body.setVelocity(e.body, { x: e.dir * 1.4, y: e.body.velocity.y });
        e.visual.clearTint();

        const dx = px - e.body.position.x;
        const dy = Math.abs(py - e.body.position.y);
        if (Math.abs(dx) < 250 && dy < 72 && px >= e.cfg.minX - 40 && px <= e.cfg.maxX + 40) {
          e.dir = dx >= 0 ? 1 : -1;
          e.aiMode = 'telegraph';
          e.aiTicks = 26;
          scene.matter.body.setVelocity(e.body, { x: 0, y: e.body.velocity.y });
        }
      } else if (e.aiMode === 'telegraph') {
        e.aiTicks -= 1;
        e.visual.setTint(Math.floor(e.aiTicks / 4) % 2 === 0 ? 0xff9a82 : 0xffffff);
        scene.matter.body.setVelocity(e.body, { x: 0, y: e.body.velocity.y });
        if (e.aiTicks <= 0) {
          e.aiMode = 'charge';
          e.aiTicks = 55;
        }
      } else if (e.aiMode === 'charge') {
        e.aiTicks -= 1;
        e.visual.setTint(0xff7755);
        scene.matter.body.setVelocity(e.body, { x: e.dir * 5.2, y: e.body.velocity.y });
        if (e.body.position.x <= e.cfg.minX || e.body.position.x >= e.cfg.maxX || e.aiTicks <= 0) {
          e.aiMode = 'stunned';
          e.aiTicks = 70;
          scene.matter.body.setVelocity(e.body, { x: -e.dir * 1.2, y: -2.2 });
          scene.dustEmitter.emitParticleAt(e.body.position.x, e.body.position.y + 16, 8);
        }
      } else if (e.aiMode === 'stunned') {
        e.aiTicks -= 1;
        e.visual.setTint(0xc8c8d8);
        scene.matter.body.setVelocity(e.body, { x: e.body.velocity.x * 0.85, y: e.body.velocity.y });
        if (e.aiTicks <= 0) {
          e.aiMode = 'patrol';
          e.visual.clearTint();
        }
      }
      e.visual.setFlipX(e.dir < 0);
      continue;
    }

    // minion & armored 常规地面巡逻
    if (e.body.position.x <= e.cfg.minX) e.dir = 1;
    if (e.body.position.x >= e.cfg.maxX) e.dir = -1;
    const spd = e.kind === 'armored' ? TUNING.ENEMY_PATROL_SPEED * 0.82 : TUNING.ENEMY_PATROL_SPEED;
    scene.matter.body.setVelocity(e.body, {
      x: e.dir * spd,
      y: e.body.velocity.y,
    });
    e.visual.setFlipX(e.dir < 0);
  }
}

// =============================================================================
// 4. 终局巨型机械方块王 Boss 战（第 9 关关底三球联动高潮！）
// =============================================================================
export function buildBossArena(scene) {
  scene.bossObj = null;
  const cfg = scene.level.boss;
  if (!cfg) return;

  const state = createBossState(cfg);
  const size = cfg.size || 96;
  const body = scene.matter.add.rectangle(state.x, state.y, size, size, {
    isStatic: true,
    label: `boss:${state.id}`,
  });

  const container = scene.add.container(state.x, state.y).setDepth(10.5);
  const shieldAura = scene.add.circle(0, 4, size * 0.68, 0xf2a33a, 0.16)
    .setStrokeStyle(3.5, 0xf2a33a, 0.72);
  const hasArtBoss = scene.textures.exists('art-boss-body');
  const bodyImg = scene.add.image(0, 0, hasArtBoss ? 'art-boss-body' : 'boss-body')
    .setDisplaySize(size + 22, size + 22);
  const faceImg = hasArtBoss
    ? null
    : scene.add.image(0, 0, 'boss-face-normal').setDisplaySize(size + 14, size + 14);
  const visorGfx = hasArtBoss ? scene.add.graphics() : null;
  container.add(hasArtBoss ? [shieldAura, bodyImg, visorGfx] : [shieldAura, bodyImg, faceImg]);

  // 阶段 2 浮空扫射光束
  const laserRect = scene.add.rectangle(state.x, state.floorY + 12, 460, 26, 0xff5a3c, 0.82)
    .setStrokeStyle(3, 0xfff0b8, 0.95)
    .setDepth(10.2)
    .setVisible(false);

  // 终点封印光罩（击败 Boss 后碎裂开放终点！）
  const goalSeal = scene.add.circle(scene.level.goal.x, scene.level.goal.y - 10, 68, 0xf25a3c, 0.22)
    .setStrokeStyle(4, 0xf25a3c, 0.85)
    .setDepth(9.5);

  const bossObj = {
    cfg,
    state,
    body,
    container,
    shieldAura,
    bodyImg,
    faceImg,
    visorGfx,
    laserRect,
    goalSeal,
    size,
  };
  scene.bodyRoles.set(body.id, { type: 'boss', boss: bossObj });
  scene.bossObj = bossObj;
}

export function stepBossArena(scene, timeMs) {
  const bossObj = scene.bossObj;
  if (!bossObj) return;
  const b = bossObj.state;
  if (b.defeated) return;

  const px = scene.playerBody.position.x;
  const py = scene.playerBody.position.y;

  // 进入 Boss 领地触发开战演出（支持从左侧向右进入或从右侧向左进入）
  const triggerX = bossObj.cfg.triggerX ?? b.minX - 60;
  const enteredX = bossObj.cfg.triggerDir === 'left' ? px <= triggerX : px >= triggerX;
  if (!b.active && enteredX && Math.abs(py - b.floorY) <= 180) {
    activateBoss(b);
    synthAudio.setMusicTheme('boss');
    synthAudio.playBossRoar();
    scene._addTrauma(0.5);
    scene.scene.get('hud')?.events.emit('toast', `警告！${b.name}苏醒！`);
    scene.scene.get('hud')?.events.emit('boss-sync', b);
  }

  if (!b.active) return;

  stepBossState(b, { x: px, y: py });
  scene.matter.body.setPosition(bossObj.body, { x: b.x, y: b.y }, true);

  // 同步视觉表情、折跃缩放与护盾状态
  const wobble = b.mode === 'telegraph' ? Math.sin(timeMs * 0.05) * 4 : 0;
  bossObj.container.setPosition(b.x + wobble, b.y);
  if (b.mode === 'warp_out') {
    const shrink = Math.max(0.18, b.modeTicks / 18);
    bossObj.container.setScale(shrink, 1.4 - shrink * 0.4).setAlpha(0.35 + shrink * 0.65);
  } else if (b.mode === 'warp_in') {
    const grow = Math.max(0.2, 1 - b.modeTicks / 18);
    bossObj.container.setScale(grow, 1.35 - grow * 0.35).setAlpha(0.35 + grow * 0.65);
  } else {
    bossObj.container.setScale(1, 1);
    bossObj.container.setAlpha(
      b.invulnTicks > 0 && Math.floor(b.invulnTicks / 4) % 2 === 1 ? 0.5 : 1
    );
  }
  bossObj.shieldAura.setVisible(b.shielded && !b.warping);
  if (bossObj.visorGfx) {
    // 在厚涂 Boss 护目面罩槽内动态绘制发光怒目/眩晕眼，与手绘装甲严丝合缝！
    const g = bossObj.visorGfx;
    g.clear();
    const ey = 2;
    if (b.mode === 'stunned') {
      g.lineStyle(3.2, 0xfce6a4, 0.95);
      for (const ex of [-13, 13]) {
        g.lineBetween(ex - 5, ey - 4, ex + 5, ey + 4);
        g.lineBetween(ex + 5, ey - 4, ex - 5, ey + 4);
      }
    } else {
      const angry =
        b.mode === 'charge' || b.mode === 'laser' || b.mode === 'telegraph' || b.mode === 'leap';
      const col = b.archetype === 'star-portal' ? (angry ? 0xb47cff : 0x76d6ff) : (angry ? 0xff4c2e : 0xf7b23b);
      g.fillStyle(col, 0.96);
      g.fillRoundedRect(-19, ey - 4, 13, 8, 2);
      g.fillRoundedRect(6, ey - 4, 13, 8, 2);
      g.fillStyle(0xfff5cc, 0.9);
      g.fillRect(-15, ey - 2, 5, 3);
      g.fillRect(10, ey - 2, 5, 3);
    }
  } else if (bossObj.faceImg) {
    if (b.mode === 'stunned') {
      bossObj.faceImg.setTexture('boss-face-stun');
    } else if (b.mode === 'charge' || b.mode === 'laser' || b.mode === 'telegraph' || b.mode === 'leap') {
      bossObj.faceImg.setTexture('boss-face-angry');
    } else {
      bossObj.faceImg.setTexture('boss-face-normal');
    }
  }

  if (b.teleportedThisTick) {
    scene.burstEmitter.setParticleTint(0xa97dff);
    scene.burstEmitter.emitParticleAt(b.warpFromX, b.warpFromY, 16);
    scene.burstEmitter.emitParticleAt(b.x, b.y, 18);
    scene._spawnRingWave(b.x, b.y, 1.1);
    synthAudio.playPortal();
  }

  if (b.bonkedWallThisTick) {
    scene._addTrauma(0.45);
    synthAudio.playGroundPoundLand();
    scene.dustEmitter.emitParticleAt(b.x, b.y + 34, 14);
    scene.scene.get('hud')?.events.emit('toast', '方块王撞晕了！快踩头或铁球重砸！');
  }

  if (b.shockwaveThisTick) {
    scene._addTrauma(0.55);
    synthAudio.playGroundPoundLand();
    scene._spawnRingWave(b.x, b.floorY + 42, 1.4);
    // 贴地冲击波判定（离地起跳即可躲开）
    if (Math.abs(px - b.x) < 230 && Math.abs(py - (b.floorY + 20)) < 48 && scene.feelState.invulnTicks <= 0) {
      damagePlayerFromBoss(scene, b.x);
    }
  }

  // 阶段 2 贴地能量光束（鼓励切气球高飘躲避）
  bossObj.laserRect.setVisible(b.laserActive);
  if (b.laserActive) {
    bossObj.laserRect.setPosition(b.x, b.floorY + 14);
    bossObj.laserRect.setAlpha(0.68 + Math.sin(timeMs * 0.03) * 0.25);
    const inBeamX = Math.abs(px - b.x) < 228;
    const inBeamY = Math.abs(py - (b.floorY + 14)) < 26;
    if (inBeamX && inBeamY && scene.feelState.invulnTicks <= 0) {
      damagePlayerFromBoss(scene, b.x);
    }
  }

  // 每 6 帧同步 Boss 血条与提示
  if (scene.feelState.tick % 6 === 0) {
    scene.scene.get('hud')?.events.emit('boss-sync', b);
  }
}

export function handleBossContact(scene, nx, ny) {
  const bossObj = scene.bossObj;
  if (!bossObj || !bossObj.state.active || bossObj.state.defeated || bossObj.state.warping) return;
  const b = bossObj.state;
  const pBody = scene.playerBody;
  const isStomp = ny < -0.42 || (pBody.velocity.y > 0.3 && pBody.position.y < b.y - 26);
  const isIronPound = scene.feelState.groundPoundState === 'slam';

  if (isStomp || isIronPound) {
    const res = applyBossDamage(scene, isIronPound);
    if (res.hit) {
      scene.matter.body.setVelocity(pBody, {
        x: (pBody.position.x < b.x ? -1 : 1) * 4.5,
        y: -12.6,
      });
      impulseBallSquash(scene.feelState, -0.32, -2.8);
    } else {
      // 护盾期间踩头被弹开（提示等眩晕或用铁球重砸）
      scene.matter.body.setVelocity(pBody, {
        x: (pBody.position.x < b.x ? -1 : 1) * 5.2,
        y: -10.5,
      });
      synthAudio.playIronClink();
      scene.sparkEmitter.emitParticleAt(b.x, b.y - 44, 8);
      scene.scene.get('hud')?.events.emit('toast', '护盾开启中！引它撞晕或用铁球↓重砸破甲！');
    }
    return;
  }

  if (scene.feelState.invulnTicks <= 0) {
    damagePlayerFromBoss(scene, b.x);
  }
}

export function applyBossDamage(scene, isGroundPound = false) {
  const bossObj = scene.bossObj;
  if (!bossObj) return { hit: false };
  const b = bossObj.state;
  const res = damageBoss(b, { isGroundPound });
  if (!res.hit) return res;

  scene._addTrauma(0.68);
  scene._triggerHitStop(75);
  scene.burstEmitter.setParticleTint(0xf7c45a);
  scene.burstEmitter.emitParticleAt(b.x, b.y, 26);
  scene.scene.get('hud')?.events.emit('boss-sync', b);

  if (res.defeated) {
    scene.gameState.bossDefeated = true;
    synthAudio.playBossDefeat();
    synthAudio.setMusicTheme(scene.level.theme || 'meadow');
    scene.bodyRoles.delete(bossObj.body.id);
    scene.matter.world.remove(bossObj.body);
    bossObj.laserRect.setVisible(false);
    bossObj.goalSeal?.destroy();

    // 多段华丽爆裂退场演出
    scene.tweens.add({
      targets: bossObj.container,
      scaleX: 1.4,
      scaleY: 0.1,
      alpha: 0,
      duration: 520,
      ease: 'Back.easeIn',
      onComplete: () => bossObj.container.destroy(),
    });
    for (let i = 0; i < 3; i++) {
      scene.time.delayedCall(i * 140, () => {
        scene.burstEmitter.setParticleTint(i % 2 === 0 ? 0xf6d468 : 0xe86a52);
        scene.burstEmitter.emitParticleAt(b.x + (i - 1) * 32, b.y - 12, 24);
      });
    }
    scene.scene.get('hud')?.events.emit('toast', `${b.name}已击败！终点封印解除！`);
  } else {
    synthAudio.playBossHit();
    scene.scene.get('hud')?.events.emit('toast', `命中核心！方块王进入第 ${res.phase} 阶段！`);
  }
  return res;
}

function damagePlayerFromBoss(scene, bossX) {
  scene.feelState.invulnTicks = TUNING.INVULNERABLE_TICKS;
  scene.hurtFaceRemainingMs = 620;
  const knockDir = scene.playerBody.position.x < bossX ? -1 : 1;
  scene.matter.body.setVelocity(scene.playerBody, {
    x: knockDir * TUNING.HURT_KNOCKBACK_X * 1.15,
    y: TUNING.HURT_KNOCKBACK_Y,
  });
  impulseBallSquash(scene.feelState, 0.3, 2.8);
  const dmg = applyDamage(scene.gameState, 1);
  scene._addTrauma(0.55);
  scene._triggerHitStop(TUNING.HIT_STOP_HURT_MS);
  synthAudio.playHurt();
  scene._emitHudSync();
  if (dmg.died) {
    scene._respawnPlayer('生命耗尽，返回检查点');
  }
}
