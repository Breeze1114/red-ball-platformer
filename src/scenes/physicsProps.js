/**
 * 4 种高物理乐趣新机关系统（跷跷板 / 巨型滚石追逐 / 旋转风车与摆锤 / 可推炸药箱）
 * 完全解耦于 PlayScene，提供 build / step / reset / collision 处理钩子
 */

import Phaser from 'phaser';
import { TUNING } from '../config/tuning.js';
import { PROP_PALETTE, hexToInt } from '../gfx/palette.js';
import { synthAudio } from '../audio/synthAudio.js';
import { defeatEnemy, applyBossDamage } from './playHelpers.js';

// =============================================================================
// 1. 物理跷跷板（Seesaw）：真实力矩杠杆，铁球重压大倾角，木箱/红球可互动借力
// =============================================================================
export function buildSeesaws(scene) {
  scene.seesaws = [];
  const Matter = Phaser.Physics.Matter.Matter;

  for (const cfg of scene.level.seesaws || []) {
    const w = cfg.w || 220;
    const h = cfg.h || 22;
    const plank = scene.matter.add.rectangle(cfg.x, cfg.y, w, h, {
      density: cfg.density || 0.0026,
      friction: 0.55,
      frictionAir: 0.045,
      restitution: 0.05,
      chamfer: { radius: 4 },
      label: `seesaw:${cfg.id}`,
    });

    // 锚定中心枢轴约束
    const pivotConstraint = Matter.Constraint.create({
      pointA: { x: cfg.x, y: cfg.y },
      bodyB: plank,
      pointB: { x: 0, y: 0 },
      length: 0,
      stiffness: 1,
    });
    scene.matter.world.add(pivotConstraint);

    const plankTex = scene.textures.exists('art-prop-seesaw-plank')
      ? 'art-prop-seesaw-plank'
      : 'seesaw-plank';
    const plankVisual = scene.add.image(cfg.x, cfg.y, plankTex)
      .setDisplaySize(w + 4, h + 4)
      .setDepth(6.4);
    const pivotVisual = scene.add.image(cfg.x, cfg.y + 8, 'seesaw-pivot')
      .setDisplaySize(30, 34)
      .setDepth(6.6);

    const obj = {
      cfg,
      body: plank,
      constraint: pivotConstraint,
      plankVisual,
      pivotVisual,
      maxAngle: cfg.maxAngle ?? 0.42,
    };
    scene.bodyRoles.set(plank.id, { type: 'ground', surface: 'normal', seesaw: obj });
    scene.seesaws.push(obj);
  }
}

export function stepSeesaws(scene) {
  for (const s of scene.seesaws || []) {
    // 轻微回正弹簧扭矩 + 角度限位防止翻面软锁
    const ang = s.body.angle;
    if (ang > s.maxAngle) {
      scene.matter.body.setAngle(s.body, s.maxAngle);
      if (s.body.angularVelocity > 0) scene.matter.body.setAngularVelocity(s.body, 0);
    } else if (ang < -s.maxAngle) {
      scene.matter.body.setAngle(s.body, -s.maxAngle);
      if (s.body.angularVelocity < 0) scene.matter.body.setAngularVelocity(s.body, 0);
    } else {
      // 轻柔回正力矩
      scene.matter.body.setAngularVelocity(s.body, s.body.angularVelocity * 0.96 - ang * 0.004);
    }
    s.plankVisual.setPosition(s.body.position.x, s.body.position.y);
    s.plankVisual.setRotation(s.body.angle);
  }
}

// =============================================================================
// 2. 巨型滚石追逐（Rolling Boulders）：触发后轰隆翻滚追击，撞墙碎裂或落坑停驻
// =============================================================================
export function buildBoulders(scene) {
  scene.boulders = [];
  for (const cfg of scene.level.boulders || []) {
    const r = cfg.r || 46;
    // 初始创建为动态刚体（保证 Matter 正确计算有限质量与惯量），待机时关闭重力并定驻原点
    const body = scene.matter.add.circle(cfg.x, cfg.y, r, {
      isStatic: false,
      ignoreGravity: true,
      density: 0.012,
      friction: 0.04,
      frictionAir: 0.0015,
      restitution: 0.16,
      label: `boulder:${cfg.id}`,
    });
    const boulderTex = scene.textures.exists('art-prop-boulder')
      ? 'art-prop-boulder'
      : 'giant-boulder';
    const visual = scene.add.image(cfg.x, cfg.y, boulderTex)
      .setDisplaySize(r * 2 + 8, r * 2 + 8)
      .setDepth(10.4);

    const obj = {
      cfg,
      r,
      body,
      visual,
      state: 'waiting', // waiting | rolling | shattered
      dir: cfg.dir ?? 1,
      speed: cfg.speed ?? 4.8,
      rumbleTick: 0,
      prevX: cfg.x,
      prevY: cfg.y,
      prevAngle: 0,
    };
    scene.bodyRoles.set(body.id, { type: 'boulder', boulder: obj });
    scene.boulders.push(obj);
  }
}

export function stepBoulders(scene) {
  const px = scene.playerBody.position.x;
  const py = scene.playerBody.position.y;

  for (const b of scene.boulders || []) {
    if (b.state === 'shattered') {
      scene.matter.body.setPosition(b.body, { x: b.cfg.x, y: -9999 }, false);
      scene.matter.body.setVelocity(b.body, { x: 0, y: 0 });
      continue;
    }

    if (b.state === 'waiting') {
      scene.matter.body.setPosition(b.body, { x: b.cfg.x, y: b.cfg.y }, false);
      scene.matter.body.setVelocity(b.body, { x: 0, y: 0 });
      scene.matter.body.setAngularVelocity(b.body, 0);
      b.visual.setPosition(b.cfg.x, b.cfg.y);

      const trigX = b.cfg.triggerX ?? (b.dir > 0 ? b.cfg.x + 120 : b.cfg.x - 120);
      const passed = b.dir > 0 ? px >= trigX : px <= trigX;
      const closeY = Math.abs(py - b.cfg.y) < (b.cfg.triggerRangeY ?? 280);
      if (passed && closeY) {
        b.state = 'rolling';
        b.body.ignoreGravity = false;
        b.prevX = b.body.position.x;
        b.prevY = b.body.position.y;
        b.prevAngle = b.body.angle;
        scene.matter.body.setVelocity(b.body, { x: b.dir * b.speed, y: -0.6 });
        scene._addTrauma(0.42);
        synthAudio.playBossRoar();
        scene.scene.get('hud')?.events.emit('toast', '巨石滚落！全速冲刺逃脱！');
      }
      continue;
    }

    // 滚动追击中：维持稳定最小翻滚速度 + 扬尘 + 轻微震屏
    const curVx = b.body.velocity.x;
    if (b.dir > 0 && curVx < b.speed) {
      scene.matter.body.setVelocity(b.body, { x: curVx + 0.18, y: b.body.velocity.y });
    } else if (b.dir < 0 && curVx > -b.speed) {
      scene.matter.body.setVelocity(b.body, { x: curVx - 0.18, y: b.body.velocity.y });
    }
    scene.matter.body.setAngularVelocity(b.body, b.body.velocity.x / b.r);

    b.rumbleTick += 1;
    if (b.rumbleTick % 12 === 0) {
      scene.dustEmitter.emitParticleAt(b.body.position.x, b.body.position.y + b.r - 4, 4);
      const distToPlayer = Math.hypot(px - b.body.position.x, py - b.body.position.y);
      if (distToPlayer < 460) {
        scene._addTrauma(0.09);
      }
    }

    // 滚石撞碎沿途裂纹砖！
    for (const cb of scene.crackedBlocks || []) {
      if (cb.broken) continue;
      if (Math.hypot(cb.cfg.x - b.body.position.x, cb.cfg.y - b.body.position.y) < b.r + 32) {
        cb.broken = true;
        scene.contactMap.delete(cb.body.id);
        scene.bodyRoles.delete(cb.body.id);
        scene.matter.world.remove(cb.body);
        cb.visual.destroy();
        scene.burstEmitter.setParticleTint(0xc8a97e);
        scene.burstEmitter.emitParticleAt(cb.cfg.x, cb.cfg.y, 18);
        synthAudio.playShatter();
      }
    }

    // 到达终点 stopX 或掉入深渊后轰然碎裂，解除威胁
    const reachedStop =
      typeof b.cfg.stopX === 'number' &&
      (b.dir > 0 ? b.body.position.x >= b.cfg.stopX : b.body.position.x <= b.cfg.stopX);
    if (reachedStop || b.body.position.y > scene.level.worldHeight + 40) {
      b.state = 'shattered';
      b.body.isSensor = true;
      b.body.ignoreGravity = true;
      scene.matter.body.setVelocity(b.body, { x: 0, y: 0 });
      b.visual.setVisible(false);
      scene.burstEmitter.setParticleTint(0x8e8477);
      scene.burstEmitter.emitParticleAt(b.body.position.x, b.body.position.y, 26);
      scene._addTrauma(0.38);
      synthAudio.playShatter();
    }
  }
}

export function resetBouldersOnRespawn(scene) {
  for (const b of scene.boulders || []) {
    if (b.state === 'shattered') continue; // 已经成功甩掉并碎裂的滚石不再重生折磨玩家
    b.state = 'waiting';
    b.body.isSensor = false;
    b.body.ignoreGravity = true;
    scene.matter.body.setPosition(b.body, { x: b.cfg.x, y: b.cfg.y }, false);
    scene.matter.body.setVelocity(b.body, { x: 0, y: 0 });
    scene.matter.body.setAngularVelocity(b.body, 0);
    scene.matter.body.setAngle(b.body, 0, false);
    b.visual.setPosition(b.cfg.x, b.cfg.y).setRotation(0).setVisible(true);
    b.prevX = b.cfg.x;
    b.prevY = b.cfg.y;
    b.prevAngle = 0;
  }
}

// =============================================================================
// 3. 旋转风车平台 & 摆锤（Spinners: windmill | pendulum）
// =============================================================================
export function buildSpinners(scene) {
  scene.spinners = [];
  for (const cfg of scene.level.spinners || []) {
    if (cfg.kind === 'pendulum') {
      const length = cfg.length || 160;
      const bobR = cfg.bobR || 24;
      const maxSwing = cfg.maxSwing ?? 0.95;
      const speed = cfg.speed ?? 1.8;
      const initX = cfg.x;
      const initY = cfg.y + length;

      const body = scene.matter.add.circle(initX, initY, bobR, {
        isStatic: true,
        isSensor: true,
        label: `pendulum:${cfg.id}`,
      });
      const chainGfx = scene.add.graphics().setDepth(6.3);
      const hub = scene.add.image(cfg.x, cfg.y, 'seesaw-pivot')
        .setDisplaySize(22, 22)
        .setDepth(6.5);
      const bob = scene.add.image(initX, initY, 'pendulum-bob')
        .setDisplaySize(bobR * 2 + 12, bobR * 2 + 12)
        .setDepth(8.8);

      const obj = {
        kind: 'pendulum',
        cfg,
        length,
        bobR,
        maxSwing,
        speed,
        phase: cfg.phase || 0,
        body,
        chainGfx,
        hub,
        bob,
      };
      // 铁球免疫尖刺摆锤（碰撞火花弹开），肉球/气球碰触会受伤
      scene.bodyRoles.set(body.id, { type: 'hazard', kind: 'spike', pendulum: obj });
      scene.spinners.push(obj);
      continue;
    }

    // 默认：4 叶旋转风车平台（水平踏板随圆周匀速公转，像摩天轮般稳稳载球攀升！）
    const armLen = cfg.armLen || 110;
    const platW = cfg.platW || 86;
    const platH = cfg.platH || 20;
    const blades = cfg.blades || 4;
    const speed = cfg.speed ?? 0.95;

    const spokeGfx = scene.add.graphics().setDepth(5.8);
    const hub = scene.add.image(cfg.x, cfg.y, 'windmill-hub')
      .setDisplaySize(38, 38)
      .setDepth(6.5);

    const bladeObjs = [];
    for (let i = 0; i < blades; i++) {
      const a = (i / blades) * Math.PI * 2;
      const bx = cfg.x + Math.cos(a) * armLen;
      const by = cfg.y + Math.sin(a) * armLen;
      const body = scene.matter.add.rectangle(bx, by, platW, platH, {
        isStatic: true,
        friction: 0.65,
        label: `windmill:${cfg.id}:${i}`,
      });
      const bladeTex = scene.textures.exists('art-prop-seesaw-plank')
        ? 'art-prop-seesaw-plank'
        : 'windmill-blade';
      const visual = scene.add.image(bx, by, bladeTex)
        .setDisplaySize(platW + 4, platH + 2)
        .setDepth(6.4);
      const bObj = { body, visual, offsetAngle: a, lastDeltaX: 0, lastDeltaY: 0 };
      scene.bodyRoles.set(body.id, {
        type: 'ground',
        moving: true,
        windmillBlade: bObj,
        surface: 'normal',
      });
      bladeObjs.push(bObj);
    }

    scene.spinners.push({
      kind: 'windmill',
      cfg,
      armLen,
      speed,
      phase: cfg.phase || 0,
      spokeGfx,
      hub,
      bladeObjs,
    });
  }
}

export function stepSpinners(scene) {
  const dtSec = 1 / TUNING.TICK_RATE;
  for (const sp of scene.spinners || []) {
    sp.phase += sp.speed * dtSec;

    if (sp.kind === 'pendulum') {
      const swing = Math.sin(sp.phase) * sp.maxSwing;
      const bx = sp.cfg.x + Math.sin(swing) * sp.length;
      const by = sp.cfg.y + Math.cos(swing) * sp.length;
      scene.matter.body.setPosition(sp.body, { x: bx, y: by }, true);
      sp.bob.setPosition(bx, by);
      sp.bob.setRotation(-swing * 1.2);
      sp.chainGfx.clear();
      sp.chainGfx.lineStyle(4, 0x3b343d, 0.92);
      sp.chainGfx.lineBetween(sp.cfg.x, sp.cfg.y, bx, by);
      sp.chainGfx.lineStyle(1.6, 0x9aa6b5, 0.65);
      sp.chainGfx.lineBetween(sp.cfg.x - 1, sp.cfg.y, bx - 1, by);
      continue;
    }

    // 风车踏板公转（保持踏板水平，玩家站在上面稳如泰山）
    sp.spokeGfx.clear();
    sp.spokeGfx.lineStyle(5, 0x6b4528, 0.92);
    sp.hub.setRotation(sp.phase);
    for (const b of sp.bladeObjs) {
      const a = sp.phase + b.offsetAngle;
      const nx = sp.cfg.x + Math.cos(a) * sp.armLen;
      const ny = sp.cfg.y + Math.sin(a) * sp.armLen;
      b.lastDeltaX = nx - b.body.position.x;
      b.lastDeltaY = ny - b.body.position.y;
      scene.matter.body.setPosition(b.body, { x: nx, y: ny }, true);
      b.visual.setPosition(nx, ny);
      sp.spokeGfx.lineBetween(sp.cfg.x, sp.cfg.y, nx, ny);
    }
  }
}

// =============================================================================
// 4. 可推炸药箱（Bomb Crates）：推近裂纹墙/敌人自动引燃倒计时，炸开密道与障碍！
// =============================================================================
export function buildBombCrates(scene) {
  scene.bombCrates = [];
  for (const cfg of scene.level.bombCrates || []) {
    const size = cfg.size || 46;
    const body = scene.matter.add.rectangle(cfg.x, cfg.y, size, size, {
      density: TUNING.CRATE_DENSITY * 0.92,
      friction: 0.45,
      frictionAir: scene.levelUnderwater ? 0.08 : 0.028,
      restitution: 0.1,
      chamfer: { radius: 5 },
      label: `bombCrate:${cfg.id}`,
    });
    const bombTex = scene.textures.exists('art-prop-bomb-crate')
      ? 'art-prop-bomb-crate'
      : 'bomb-crate';
    const visual = scene.add.image(cfg.x, cfg.y, bombTex)
      .setDisplaySize(size + 2, size + 2)
      .setDepth(8.2);
    const fuseRing = scene.add.circle(cfg.x, cfg.y, 12, 0xff5a3c, 0)
      .setStrokeStyle(2.5, 0xffd266, 0.85)
      .setDepth(8.5)
      .setVisible(false);

    const obj = {
      cfg,
      size,
      body,
      visual,
      fuseRing,
      state: 'idle', // idle | armed | exploded
      fuseTicks: 0,
      respawnTicks: 0,
    };
    scene.bodyRoles.set(body.id, { type: 'ground', isCrate: true, bombCrate: obj, surface: 'normal' });
    scene.bombCrates.push(obj);
  }
}

export function armBombCrate(scene, bc) {
  if (!bc || bc.state !== 'idle') return;
  bc.state = 'armed';
  bc.fuseTicks = bc.cfg.fuseTicks || 68;
  bc.fuseRing.setVisible(true);
  synthAudio.playSwitch(true);
  scene.scene.get('hud')?.events.emit('toast', '炸药箱已引燃！快滚开！');
}

export function stepBombCrates(scene) {
  const blastR = 148;

  for (const bc of scene.bombCrates || []) {
    if (bc.state === 'exploded') {
      // 若附近仍有未炸碎的裂纹砖，自动重生炸药箱防止软锁
      bc.respawnTicks -= 1;
      if (bc.respawnTicks <= 0) {
        const hasRemainingCracked = (scene.crackedBlocks || []).some((cb) => !cb.broken);
        if (hasRemainingCracked || bc.cfg.alwaysRespawn) {
          bc.state = 'idle';
          bc.body.isSensor = false;
          scene.matter.body.setStatic(bc.body, false);
          scene.matter.body.setPosition(bc.body, { x: bc.cfg.x, y: bc.cfg.y - 12 }, false);
          scene.matter.body.setVelocity(bc.body, { x: 0, y: 0 });
          scene.matter.body.setAngle(bc.body, 0, false);
          bc.visual.setPosition(bc.cfg.x, bc.cfg.y - 12).setVisible(true).clearTint().setScale(bc.size / bc.visual.width);
          bc.fuseRing.setVisible(false);
        }
      }
      continue;
    }

    const bx = bc.body.position.x;
    const by = bc.body.position.y;
    bc.visual.setPosition(bx, by).setRotation(bc.body.angle);

    // 掉出地图自动回原点
    if (by > scene.level.worldHeight + 40) {
      scene.matter.body.setPosition(bc.body, { x: bc.cfg.x, y: bc.cfg.y - 20 }, false);
      scene.matter.body.setVelocity(bc.body, { x: 0, y: 0 });
      scene.matter.body.setAngle(bc.body, 0, false);
      bc.state = 'idle';
      bc.fuseRing.setVisible(false);
      bc.visual.clearTint();
      continue;
    }

    // 仅在玩家位于附近（380px 内）时，推近裂纹砖或敌人才点燃导火索，避免屏幕外巡逻怪误触发
    if (bc.state === 'idle') {
      const playerNear =
        Math.hypot(scene.playerBody.position.x - bx, scene.playerBody.position.y - by) < 380;
      if (!playerNear) continue;
      const nearCracked = (scene.crackedBlocks || []).some(
        (cb) => !cb.broken && Math.hypot(cb.cfg.x - bx, cb.cfg.y - by) < 88
      );
      const nearEnemy = (scene.enemies || []).some(
        (e) => e.alive && Math.hypot(e.body.position.x - bx, e.body.position.y - by) < 72
      );
      if (nearCracked || nearEnemy) {
        armBombCrate(scene, bc);
      }
      continue;
    }

    // 引燃闪烁倒计时
    bc.fuseTicks -= 1;
    const flash = Math.floor(bc.fuseTicks / 5) % 2 === 0;
    bc.visual.setTint(flash ? 0xff7755 : 0xffffff);
    const pulseR = 26 + (1 - bc.fuseTicks / 70) * (blastR * 0.45);
    bc.fuseRing.setPosition(bx, by).setRadius(pulseR);

    if (bc.fuseTicks % 14 === 0) {
      scene.sparkEmitter.emitParticleAt(bx, by - bc.size * 0.5, 4);
      synthAudio.playIronClink();
    }

    if (bc.fuseTicks <= 0) {
      // BOOM! 爆炸摧毁范围内裂纹砖、敌人并震伤 Boss
      bc.state = 'exploded';
      bc.respawnTicks = 180;
      bc.body.isSensor = true;
      scene.matter.body.setStatic(bc.body, true);
      bc.visual.setVisible(false);
      bc.fuseRing.setVisible(false);

      scene._addTrauma(0.75);
      scene._triggerHitStop(55);
      synthAudio.playGroundPoundLand();
      synthAudio.playShatter();

      const flashRing = scene.add.circle(bx, by, 26, 0xff9b42, 0.72)
        .setStrokeStyle(5, 0xfff3b8, 0.95)
        .setDepth(22);
      scene.tweens.add({
        targets: flashRing,
        radius: blastR,
        alpha: 0,
        duration: 320,
        ease: 'Cubic.easeOut',
        onComplete: () => flashRing.destroy(),
      });
      scene.burstEmitter.setParticleTint(0xff8c3a);
      scene.burstEmitter.emitParticleAt(bx, by, 28);
      scene.sparkEmitter.emitParticleAt(bx, by, 18);

      for (const cb of scene.crackedBlocks || []) {
        if (cb.broken) continue;
        if (Math.hypot(cb.cfg.x - bx, cb.cfg.y - by) <= blastR) {
          cb.broken = true;
          scene.contactMap.delete(cb.body.id);
          scene.bodyRoles.delete(cb.body.id);
          scene.matter.world.remove(cb.body);
          cb.visual.destroy();
          scene.burstEmitter.setParticleTint(0xc8a97e);
          scene.burstEmitter.emitParticleAt(cb.cfg.x, cb.cfg.y, 20);
        }
      }

      for (const e of scene.enemies || []) {
        if (!e.alive) continue;
        if (Math.hypot(e.body.position.x - bx, e.body.position.y - by) <= blastR) {
          defeatEnemy(scene, e);
        }
      }

      if (scene.bossObj && scene.bossObj.state.active && !scene.bossObj.state.defeated) {
        if (Math.hypot(scene.bossObj.state.x - bx, scene.bossObj.state.y - by) <= blastR + 40) {
          applyBossDamage(scene, true);
        }
      }

      // 玩家离太近会被温和冲击波弹开（趣味物理反馈但不直接秒杀，避免挫败）
      const pDist = Math.hypot(scene.playerBody.position.x - bx, scene.playerBody.position.y - by);
      if (pDist < blastR * 0.9) {
        const dx = (scene.playerBody.position.x - bx) / Math.max(1, pDist);
        scene.matter.body.setVelocity(scene.playerBody, {
          x: dx * 7.5,
          y: -9.2,
        });
      }
    }
  }
}
