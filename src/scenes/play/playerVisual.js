/**
 * 玩家球体视觉、形态切换、表情/眨眼、贴坡软阴影与插值同步模块
 */
import Phaser from 'phaser';
import { TUNING } from '../../config/tuning.js';
import { getBallForm, impulseBallSquash } from '../../rules/ballFeel.js';
import { unlockBall, switchBall } from '../../rules/gameState.js';
import { BALL_PALETTES, getThemePalette, hexToInt } from '../../gfx/palette.js';
import { getSkinById } from '../../rules/skins.js';
import { synthAudio } from '../../audio/synthAudio.js';

export function buildPlayerEntity(scene) {
  const { x, y } = scene.level.spawn;
  const themePal = getThemePalette(scene.level.theme);

  scene.playerBody = scene.matter.add.circle(x, y, TUNING.BALL_RADIUS, {
    mass: TUNING.BALL_MASS,
    friction: TUNING.BALL_FRICTION,
    frictionStatic: 0,
    frictionAir: TUNING.BALL_AIR_FRICTION,
    restitution: TUNING.BALL_BOUNCE,
    label: 'player',
  });

  scene.ballShadow = scene.add.image(x, y + TUNING.BALL_RADIUS, 'ball-shadow')
    .setDisplaySize(44, 14)
    .setDepth(11);

  const boxSize = TUNING.BALL_RADIUS * 2 + 8; // 48px
  scene.ballSquashPivot = scene.add.container(x, y).setDepth(12);

  scene.ballBodySprite = scene.add.image(0, 0, 'hero-ball-body')
    .setDisplaySize(boxSize, boxSize);
  scene.ballShadeSprite = scene.add.image(0, 0, 'hero-ball-shade')
    .setDisplaySize(boxSize, boxSize);
  scene.ballRimSprite = scene.add.image(0, 0, 'hero-ball-rim')
    .setDisplaySize(boxSize, boxSize)
    .setVisible(false);
  if (themePal.rimLight) {
    scene.ballRimSprite.setTint(hexToInt(themePal.rimLight));
  }
  scene.ballFaceSprite = scene.add.image(0, 0, 'hero-ball-face-normal')
    .setDisplaySize(boxSize, boxSize);

  const settings = scene.registry.get('settings') || {};
  const skin = getSkinById(settings.selectedSkin);
  const pivotParts = [
    scene.ballBodySprite,
    scene.ballShadeSprite,
    scene.ballRimSprite,
    scene.ballFaceSprite,
  ];
  if (skin.textureKey && scene.textures.exists(skin.textureKey)) {
    scene.ballSkinSprite = scene.add.image(0, skin.offsetY, skin.textureKey).setScale(0.25);
    pivotParts.push(scene.ballSkinSprite);
  } else {
    scene.ballSkinSprite = null;
  }

  scene.ballSquashPivot.add(pivotParts);

  scene.bodyRoles.set(scene.playerBody.id, { type: 'player' });
  scene.playerPrev = { x, y, angle: 0 };
  applyBallPhysics(scene, scene.gameState.currentBall);
  applyBallVisuals(scene, scene.gameState.currentBall);
}

export function getBallTextures(scene, ballType) {
  if (ballType === 'balloon') {
    const hasArt = scene.textures.exists('art-hero-balloon');
    return {
      body: hasArt ? 'art-hero-balloon' : 'balloon-ball-body',
      shade: 'balloon-ball-shade',
      hasArt,
      trail: 'balloon-ball-trail',
      facePrefix: 'hero-ball-face-',
    };
  }
  if (ballType === 'iron') {
    const hasArt = scene.textures.exists('art-hero-iron');
    return {
      body: hasArt ? 'art-hero-iron' : 'iron-ball-body',
      shade: 'iron-ball-shade',
      hasArt,
      trail: 'iron-ball-trail',
      facePrefix: 'iron-ball-face-',
    };
  }
  const hasArt = scene.textures.exists('art-hero-flesh');
  return {
    body: hasArt ? 'art-hero-flesh' : 'hero-ball-body',
    shade: 'hero-ball-shade',
    hasArt,
    trail: 'ball-trail',
    facePrefix: 'hero-ball-face-',
  };
}

export function applyBallPhysics(scene, ballType) {
  if (!scene.playerBody) return;
  const form = getBallForm(ballType, TUNING);
  const vx = scene.playerBody.velocity.x;
  const vy = scene.playerBody.velocity.y;
  const angVel = scene.playerBody.angularVelocity;
  scene.matter.body.setMass(scene.playerBody, form.mass);
  scene.playerBody.restitution = form.bounce;
  scene.matter.body.setVelocity(scene.playerBody, { x: vx, y: vy });
  scene.matter.body.setAngularVelocity(scene.playerBody, angVel);
}

export function applyBallVisuals(scene, ballType) {
  if (!scene.ballBodySprite) return;
  const tex = getBallTextures(scene, ballType);
  const boxSize = TUNING.BALL_RADIUS * 2 + 8;
  scene.ballBodySprite.setTexture(tex.body).setDisplaySize(boxSize, boxSize);
  scene.ballShadeSprite.setTexture(tex.shade).setDisplaySize(boxSize, boxSize).setVisible(!tex.hasArt);
  const themePal = getThemePalette(scene.level.theme);
  scene.ballRimSprite?.setVisible(!tex.hasArt && Boolean(themePal.isDark && themePal.rimLight));
  scene.currentTrailKey = tex.trail;
  const faceCandidate = `${tex.facePrefix}normal`;
  const faceKey = scene.textures.exists(faceCandidate) ? faceCandidate : 'hero-ball-face-normal';
  scene.currentFaceKey = faceKey;
  scene.ballFaceSprite.setTexture(faceKey);
}

export function switchToBall(scene, ballType, { fromPickup = false } = {}) {
  const form = getBallForm(ballType, TUNING);
  if (!fromPickup) {
    if (scene.feelState.tick - scene.feelState.lastSwitchTick < TUNING.BALL_SWITCH_COOLDOWN_TICKS) {
      return false;
    }
    if (!scene.gameState.unlockedBalls.has(form.id)) {
      scene.scene.get('hud')?.events.emit('toast', `尚未解锁${form.name}，请在关卡中拾取`);
      return false;
    }
    if (!switchBall(scene.gameState, form.id)) return false;
  } else {
    scene.gameState.currentBall = form.id;
  }

  scene.feelState.lastSwitchTick = scene.feelState.tick;
  scene.feelState.ballType = form.id;
  applyBallPhysics(scene, form.id);
  applyBallVisuals(scene, form.id);

  const pal = BALL_PALETTES[form.id] || BALL_PALETTES.flesh;
  const px = scene.playerBody.position.x;
  const py = scene.playerBody.position.y;
  impulseBallSquash(scene.feelState, form.id === 'iron' ? 0.08 : -0.24, form.id === 'iron' ? 1.2 : -2.6);
  scene._spawnRingWave(px, py, form.id === 'iron' ? 0.72 : 0.9);
  if (form.id === 'iron') {
    scene.sparkEmitter.emitParticleAt(px, py, 10);
  } else {
    scene.burstEmitter.setParticleTint(pal.burstTint);
    scene.burstEmitter.emitParticleAt(px, py, 12);
  }
  if (!fromPickup) {
    synthAudio.playBallSwitch(form.id);
  }
  scene._emitHudSync();
  return true;
}

export function handleBallPickup(scene, pickup) {
  if (scene.feelState.tick < pickup.cooldownUntilTick) return;
  const bt = pickup.cfg.ballType;
  const form = getBallForm(bt, TUNING);
  const isNew = unlockBall(scene.gameState, bt);

  if (!isNew && scene.gameState.currentBall === bt) {
    return;
  }

  pickup.cooldownUntilTick = scene.feelState.tick + 90;
  switchToBall(scene, bt, { fromPickup: true });
  pickup.halo.setAlpha(0.45);
  pickup.visual.setAlpha(0.55);
  pickup.tag.setAlpha(0.6);

  if (isNew) {
    synthAudio.playBallPickup(bt);
    const isTouch = Boolean(scene.registry.get('touchControlsVisible'));
    const tip = isTouch
      ? `获得${form.name}！${form.shortTag}（点右下切换）`
      : `获得${form.name}！${form.shortTag}（按 ${form.keyHint} 切换）`;
    scene.scene.get('hud')?.events.emit('toast', tip);
  } else {
    synthAudio.playBallSwitch(bt);
  }
}

/**
 * 沿斜坡或多边形表面直线方程精确求解球正下方的地面 y 值与坡面倾角
 */
export function findGroundSurfaceBelow(scene, px, py, maxDist = 230) {
  const hits = scene.matter.intersectRay(px, py + 2, px, py + maxDist, 4);
  let bestY = null;
  let bestAngle = 0;

  for (const body of hits) {
    if (!body || body === scene.playerBody || body.isSensor) continue;
    const parts = body.parts && body.parts.length > 1 ? body.parts.slice(1) : [body];
    for (const part of parts) {
      const verts = part.vertices;
      if (!verts || verts.length < 3) continue;
      for (let i = 0; i < verts.length; i++) {
        const v1 = verts[i];
        const v2 = verts[(i + 1) % verts.length];
        const dx = v2.x - v1.x;
        if (Math.abs(dx) < 0.5) continue;
        const minX = Math.min(v1.x, v2.x) - 0.5;
        const maxX = Math.max(v1.x, v2.x) + 0.5;
        if (px < minX || px > maxX) continue;

        const t = Phaser.Math.Clamp((px - v1.x) / dx, 0, 1);
        const surfaceY = v1.y + (v2.y - v1.y) * t;
        if (surfaceY < py - 2) continue;
        if (bestY === null || surfaceY < bestY) {
          bestY = surfaceY;
          let ang = Math.atan2(v2.y - v1.y, dx);
          if (ang > Math.PI * 0.5) ang -= Math.PI;
          if (ang < -Math.PI * 0.5) ang += Math.PI;
          bestAngle = ang;
        }
      }
    }
  }

  if (bestY === null) return null;
  return { y: bestY, angle: bestAngle, dist: bestY - (py + TUNING.BALL_RADIUS) };
}

export function updateBallFace(scene, deltaMs, vy) {
  if (scene.hurtFaceRemainingMs > 0) {
    scene.hurtFaceRemainingMs = Math.max(0, scene.hurtFaceRemainingMs - deltaMs);
  }

  scene.ballFaceSprite.setPosition(0, 0);

  if (scene.blinkHoldMs > 0) {
    scene.blinkHoldMs = Math.max(0, scene.blinkHoldMs - deltaMs);
  } else {
    scene.blinkCooldownMs -= deltaMs;
    if (scene.blinkCooldownMs <= 0) {
      scene.blinkHoldMs = 130;
      scene.blinkCooldownMs = 3000 + Math.random() * 2000;
    }
  }

  const texSet = getBallTextures(scene, scene.gameState.currentBall);
  let mood = 'normal';
  if (scene.gameState.won) {
    mood = 'happy';
  } else if (scene.hurtFaceRemainingMs > 0) {
    mood = 'hurt';
  } else if (!scene.feelState.onGround && vy < -2.2) {
    mood = 'jump';
  } else if (scene.blinkHoldMs > 0) {
    mood = 'blink';
  }
  const candidateKey = `${texSet.facePrefix}${mood}`;
  const nextKey = scene.textures.exists(candidateKey) ? candidateKey : `hero-ball-face-${mood}`;

  if (nextKey !== scene.currentFaceKey) {
    scene.currentFaceKey = nextKey;
    scene.ballFaceSprite.setTexture(nextKey);
  }
}

export function syncPlayerVisuals(scene, rawDtMs, px, py, pAngle, vx, vy) {
  const sx = scene.feelState.squashX;
  const sy = scene.feelState.squashY;
  const groundAlignY = scene.feelState.onGround ? TUNING.BALL_RADIUS * (1 - sy) : 0;

  const blinkHidden =
    scene.feelState.invulnTicks > 0 && Math.floor(scene.feelState.invulnTicks / 4) % 2 === 1;

  scene.ballSquashPivot
    .setPosition(px, py + groundAlignY)
    .setScale(sx, sy)
    .setAlpha(blinkHidden ? 0.45 : 1);

  const keepUprightLight =
    (scene.gameState.currentBall === 'flesh' && scene.textures.exists('art-hero-flesh')) ||
    (scene.gameState.currentBall === 'balloon' && scene.textures.exists('art-hero-balloon'));
  if (keepUprightLight) {
    scene.ballBodySprite.setRotation(0);
    scene.ballFaceSprite.setRotation(pAngle);
  } else {
    scene.ballBodySprite.setRotation(pAngle);
    scene.ballFaceSprite.setRotation(pAngle);
  }
  if (scene.ballSkinSprite) {
    scene.ballSkinSprite.setRotation(Phaser.Math.Clamp(vx * 0.035, -0.18, 0.18));
  }
  updateBallFace(scene, rawDtMs, vy);

  // 地面高速滚动扬尘 + 反向急刹扬尘
  if (scene.feelState.onGround && !scene.feelState.inWater) {
    const moveDir = scene._readMoveDir();
    const braking =
      moveDir !== 0 && Math.sign(vx) !== 0 && Math.sign(vx) !== moveDir && Math.abs(vx) > 2.6;
    if (braking && scene.feelState.tick % 4 === 0) {
      scene.dustEmitter.emitParticleAt(px + Math.sign(vx) * 12, py + TUNING.BALL_RADIUS - 2, 4);
    } else if (Math.abs(vx) > 3.4 && scene.feelState.tick % 9 === 0) {
      scene.dustEmitter.emitParticleAt(px - Math.sign(vx) * 10, py + TUNING.BALL_RADIUS - 2, 2);
    }
  }

  // 实时贴坡面地面软阴影
  const groundHit = findGroundSurfaceBelow(scene, px, py, 230);
  if (groundHit && groundHit.dist < 210) {
    const clampedDist = Math.max(0, groundHit.dist);
    const ratio = 1 - clampedDist / 210;
    scene.ballShadow
      .setVisible(true)
      .setPosition(px, groundHit.y + 1)
      .setRotation(groundHit.angle)
      .setDisplaySize(44 * sx * (0.45 + 0.55 * ratio), 13 * (0.5 + 0.5 * ratio))
      .setAlpha(0.75 * ratio * ratio);
  } else {
    scene.ballShadow.setVisible(false);
  }

  return groundAlignY;
}
