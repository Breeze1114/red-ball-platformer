/**
 * 反馈与表现系统：粒子发射器、对象池拖尾、冲击波环、trauma 震屏、hit-stop 与环境动态
 */
import { PROP_PALETTE } from '../../gfx/palette.js';

export function createFeedbackSystems(scene) {
  scene.dustEmitter = scene.add.particles(0, 0, 'particle', {
    speed: { min: 28, max: 95 },
    scale: { start: 0.22, end: 0 },
    alpha: { start: 0.72, end: 0 },
    lifespan: 300,
    tint: scene.levelUnderwater
      ? PROP_PALETTE.particles.dustWater
      : PROP_PALETTE.particles.dustMeadow,
    emitting: false,
  }).setDepth(18);

  scene.bubbleEmitter = scene.add.particles(0, 0, 'bubble-particle', {
    speedX: { min: -35, max: 35 },
    speedY: { min: -90, max: -25 },
    scale: { start: 0.42, end: 0.08 },
    alpha: { start: 0.88, end: 0 },
    lifespan: 680,
    emitting: false,
  }).setDepth(19);

  scene.burstEmitter = scene.add.particles(0, 0, 'particle', {
    speed: { min: 70, max: 210 },
    scale: { start: 0.36, end: 0 },
    alpha: { start: 0.95, end: 0 },
    lifespan: 420,
    emitting: false,
  }).setDepth(22);

  scene.sparkEmitter = scene.add.particles(0, 0, 'spark-particle', {
    speed: { min: 80, max: 220 },
    angle: { min: 200, max: 340 },
    scale: { start: 0.52, end: 0.08 },
    alpha: { start: 1, end: 0 },
    lifespan: 260,
    gravityY: 420,
    emitting: false,
  }).setDepth(23);

  // 高速拖尾预建对象池（消除每 42ms new Image + tween 造成的每帧 GC）
  scene.trailPool = [];
  scene.trailPoolCursor = 0;
  for (let i = 0; i < 12; i++) {
    const sprite = scene.add.image(-9999, -9999, 'ball-trail')
      .setDepth(11.2)
      .setVisible(false);
    scene.trailPool.push({
      sprite,
      active: false,
      elapsedMs: 0,
      durationMs: 170,
      startScaleX: 0.46,
      startScaleY: 0.46,
      endScale: 0.18,
    });
  }
}

export function addTrauma(scene, amount) {
  scene.trauma = Math.min(1, scene.trauma + amount);
}

export function triggerHitStop(scene, ms) {
  scene.hitStopRemainingMs = Math.max(scene.hitStopRemainingMs, ms);
}

export function spawnRingWave(scene, x, y, intensity = 0.6) {
  const wave = scene.add.image(x, y, 'ring-wave')
    .setDisplaySize(26, 10)
    .setAlpha(0.75 * intensity)
    .setDepth(11.5);
  scene.tweens.add({
    targets: wave,
    scaleX: 0.65 + intensity * 0.6,
    scaleY: 0.45 + intensity * 0.4,
    alpha: 0,
    duration: 280,
    ease: 'Cubic.easeOut',
    onComplete: () => wave.destroy(),
  });
}

export function updateTrailPool(scene, rawDtMs, px, py, vx, vy, sx, sy, groundAlignY) {
  for (let i = 0; i < scene.trailPool.length; i++) {
    const slot = scene.trailPool[i];
    if (!slot.active) continue;
    slot.elapsedMs += rawDtMs;
    const t = slot.elapsedMs / slot.durationMs;
    if (t >= 1) {
      slot.active = false;
      slot.sprite.setVisible(false);
    } else {
      slot.sprite.setAlpha(0.42 * (1 - t));
      slot.sprite.setScale(
        slot.startScaleX + (slot.endScale - slot.startScaleX) * t,
        slot.startScaleY + (slot.endScale - slot.startScaleY) * t
      );
    }
  }

  scene.trailCooldownMs -= rawDtMs;
  if (scene.feelState.inWater && scene.trailCooldownMs <= 0) {
    scene.trailCooldownMs = 340;
    scene.bubbleEmitter.emitParticleAt(px, py - 10, 1);
  } else if (!scene.feelState.inWater && Math.hypot(vx, vy) > 6.5 && scene.trailCooldownMs <= 0) {
    scene.trailCooldownMs = 42;
    const trailBaseScale = 0.5;
    const slot = scene.trailPool[scene.trailPoolCursor];
    scene.trailPoolCursor = (scene.trailPoolCursor + 1) % scene.trailPool.length;
    const key = scene.currentTrailKey || 'ball-trail';
    if (slot.sprite.texture.key !== key) {
      slot.sprite.setTexture(key);
    }
    slot.active = true;
    slot.elapsedMs = 0;
    slot.durationMs = 170;
    slot.startScaleX = trailBaseScale * sx * 0.92;
    slot.startScaleY = trailBaseScale * sy * 0.92;
    slot.endScale = trailBaseScale * 0.36;
    slot.sprite
      .setPosition(px, py + groundAlignY)
      .setScale(slot.startScaleX, slot.startScaleY)
      .setAlpha(0.42)
      .setVisible(true);
  }
}

export function updateAmbientLife(scene, timeMs, deltaMs) {
  const dtSec = deltaMs / 1000;

  // 水面光斑缓慢脉动
  for (const sh of scene.waterShimmers) {
    const wave = Math.sin(timeMs * 0.0024 + sh.phase);
    sh.sprite.setX(sh.baseX + wave * 6);
    sh.sprite.setAlpha(0.32 + (wave + 1) * 0.22);
  }

  // 远空慢漂云絮（草原 / 冰原 / 云巅）
  if (scene.meadowBackdrop?.driftClouds?.length) {
    for (const c of scene.meadowBackdrop.driftClouds) {
      c.sprite.x += c.speed * dtSec;
      if (c.sprite.x > scene.level.worldWidth + 240) {
        c.sprite.x = -220;
      }
    }
  }

  // 浅海焦散光束缓慢晃动
  if (scene.meadowBackdrop?.causticStrips?.length) {
    for (const r of scene.meadowBackdrop.causticStrips) {
      const w = Math.sin(timeMs * 0.0009 + r.phase);
      r.sprite.setX(r.baseX + w * 18);
      r.sprite.setAlpha(0.42 + (w + 1) * 0.14);
    }
  }

  if (scene.level.theme !== 'meadow') return;

  // 草原微风草浪与偶尔掠过的阵风
  if (scene.meadowTerrain?.tufts?.length) {
    scene.meadowGustTimerMs -= deltaMs;
    if (scene.meadowGustTimerMs <= 0) {
      scene.meadowGustTimerMs = 6200 + Math.random() * 3400;
      scene.meadowGustX = scene.cameras.main.scrollX - 180;
      const camX = scene.cameras.main.scrollX + 360;
      const emitter = scene.meadowBackdrop?.leafEmitters?.[0];
      if (emitter) {
        emitter.emitParticleAt(camX + Math.random() * 240, 360 + Math.random() * 140, 2);
      }
    }
    if (scene.meadowGustX > -5000) {
      scene.meadowGustX += 380 * dtSec;
      if (scene.meadowGustX > scene.level.worldWidth + 300) {
        scene.meadowGustX = -9999;
      }
    }

    const t = timeMs * 0.002;
    for (const tuft of scene.meadowTerrain.tufts) {
      const gentle = Math.sin(t + tuft.phase) * tuft.amp;
      let gust = 0;
      if (scene.meadowGustX > -5000) {
        const dist = Math.abs(tuft.worldX - scene.meadowGustX);
        if (dist < 160) {
          gust = Math.cos((dist / 160) * Math.PI * 0.5) * 0.16;
        }
      }
      tuft.sprite.setRotation(tuft.baseRot + gentle + gust);
    }
  }
}
