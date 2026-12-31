/**
 * 机关、陷阱、收集品构建与物理碰撞交互模块（hazards & interactions）
 */
import { TUNING } from '../../config/tuning.js';
import {
  getBallForm,
  impulseBallSquash,
  isBallSpikeImmune,
} from '../../rules/ballFeel.js';
import {
  collectStar,
  collectKey,
  latchSwitch,
  activateCheckpoint,
  applyDamage,
  triggerInstantRespawn,
} from '../../rules/gameState.js';
import {
  ensureGateTexture,
  ensureMovingPlatformTexture,
  ensureCrumblePlatformTexture,
  ensureOneWayTexture,
} from '../../gfx/textures.js';
import {
  PROP_PALETTE,
  UI_PALETTE,
  hexToInt,
  hexToRgba,
} from '../../gfx/palette.js';
import { synthAudio } from '../../audio/synthAudio.js';
import { handleBossContact, defeatEnemy } from '../playHelpers.js';
import { snapCameraTo } from './cameraController.js';
import { handleBallPickup } from './playerVisual.js';

export function buildGravityAndSwimZones(scene) {
  const gPal = PROP_PALETTE.zones.gravity;
  for (const gz of scene.level.gravityZones || []) {
    const key = `grav-mist-${scene.level.id}-${gz.id}`;
    if (!scene.textures.exists(key)) {
      const tex = scene.textures.createCanvas(key, gz.w, gz.h);
      const ctx = tex.getContext();
      const cx = gz.w * 0.5;
      const cy = gz.h * 0.5;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(1, gz.h / gz.w);
      const rg = ctx.createRadialGradient(0, 0, gz.w * 0.06, 0, 0, gz.w * 0.52);
      rg.addColorStop(0, hexToRgba(gPal.mist, 0.24));
      rg.addColorStop(0.58, hexToRgba(gPal.mist, 0.12));
      rg.addColorStop(1, hexToRgba(gPal.mist, 0));
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(0, 0, gz.w * 0.52, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      tex.refresh();
    }
    const visual = scene.add.image(gz.x, gz.y, key).setDepth(1.2);
    scene.tweens.add({
      targets: visual,
      alpha: 0.72,
      duration: 1800,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    scene.add.particles(0, 0, 'gravity-mote', {
      x: { min: gz.x - gz.w * 0.42, max: gz.x + gz.w * 0.42 },
      y: { min: gz.y + gz.h * 0.05, max: gz.y + gz.h * 0.44 },
      lifespan: 3400,
      speedX: { min: -8, max: 8 },
      speedY: { min: -38, max: -16 },
      scale: { start: 0.42, end: 0.1 },
      alpha: { start: 0.78, end: 0 },
      frequency: 260,
    }).setDepth(1.5);

    scene.gravityZones.push(gz);
  }

  const sPal = PROP_PALETTE.zones.swim;
  for (const sz of scene.level.swimZones || []) {
    const mistKey = `swim-mist-${scene.level.id}-${sz.id}`;
    if (!scene.textures.exists(mistKey)) {
      const tex = scene.textures.createCanvas(mistKey, sz.w, sz.h);
      const ctx = tex.getContext();
      ctx.save();
      ctx.translate(sz.w * 0.5, sz.h * 0.5);
      ctx.scale(1, sz.h / sz.w);
      const rg = ctx.createRadialGradient(0, 0, sz.w * 0.08, 0, 0, sz.w * 0.5);
      rg.addColorStop(0, hexToRgba(sPal.fill, 0.28));
      rg.addColorStop(0.68, hexToRgba(sPal.fill, 0.14));
      rg.addColorStop(1, hexToRgba(sPal.fill, 0));
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(0, 0, sz.w * 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      tex.refresh();
    }
    scene.add.image(sz.x, sz.y, mistKey).setDepth(12.6);

    const mainD = Math.min(sz.w, sz.h) * 0.88;
    const offsets = [
      [-sz.w * 0.24, 6, mainD * 0.82, 0],
      [0, -4, mainD * 1.02, 260],
      [sz.w * 0.24, 8, mainD * 0.78, 520],
      [-sz.w * 0.1, sz.h * 0.22, mainD * 0.46, 380],
      [sz.w * 0.14, -sz.h * 0.2, mainD * 0.40, 140],
    ];
    for (const [ox, oy, diam, delay] of offsets) {
      const b = scene.add.image(sz.x + ox, sz.y + oy, 'swim-sphere-bubble')
        .setDisplaySize(diam, diam)
        .setDepth(13);
      scene.tweens.add({
        targets: b,
        y: sz.y + oy - 7,
        scaleX: b.scaleX * 1.03,
        scaleY: b.scaleY * 0.97,
        duration: 2100 + delay,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }

    scene.add.particles(0, 0, 'bubble-particle', {
      x: { min: sz.x - sz.w * 0.36, max: sz.x + sz.w * 0.36 },
      y: { min: sz.y + sz.h * 0.16, max: sz.y + sz.h * 0.4 },
      lifespan: 2200,
      speedY: { min: -64, max: -28 },
      scale: { start: 0.38, end: 0.1 },
      alpha: { start: 0.74, end: 0 },
      frequency: 190,
    }).setDepth(13.5);

    scene.swimZones.push(sz);
  }
}

export function buildWindZones(scene) {
  for (const wz of scene.level.windZones || []) {
    const st = PROP_PALETTE.zones.wind[wz.kind] || PROP_PALETTE.zones.wind.wind;
    const pKey = wz.kind === 'bubble' ? 'bubble-particle' : 'particle';
    const isHoriz = Math.abs(wz.fx || 0) > Math.abs(wz.fy || 0);

    const key = `wind-mist-${scene.level.id}-${wz.id}`;
    if (!scene.textures.exists(key)) {
      const tex = scene.textures.createCanvas(key, wz.w, wz.h);
      const ctx = tex.getContext();
      ctx.save();
      ctx.translate(wz.w * 0.5, wz.h * 0.5);
      ctx.scale(1, wz.h / wz.w);
      const rg = ctx.createRadialGradient(0, 0, wz.w * 0.04, 0, 0, wz.w * 0.52);
      rg.addColorStop(0, hexToRgba(st.mist, 0.24));
      rg.addColorStop(0.62, hexToRgba(st.mist, 0.10));
      rg.addColorStop(1, hexToRgba(st.mist, 0));
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(0, 0, wz.w * 0.52, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      tex.refresh();
    }
    scene.add.image(wz.x, wz.y, key).setDepth(1.4);

    const lineColor = hexToInt(st.line);
    if (isHoriz) {
      scene.add.particles(0, 0, 'wind-streamline', {
        x: { min: wz.x - wz.w * 0.45, max: wz.x - wz.w * 0.08 },
        y: { min: wz.y - wz.h * 0.36, max: wz.y + wz.h * 0.36 },
        speedX: { min: 190, max: 290 },
        speedY: { min: -16, max: 8 },
        lifespan: 950,
        scaleX: { start: 0.72, end: 0.32 },
        scaleY: { start: 0.55, end: 0.35 },
        alpha: { start: 0.65, end: 0 },
        tint: lineColor,
        frequency: 140,
      }).setDepth(1.7);
      scene.add.particles(0, 0, pKey, {
        x: { min: wz.x - wz.w * 0.42, max: wz.x - wz.w * 0.05 },
        y: { min: wz.y - wz.h * 0.34, max: wz.y + wz.h * 0.34 },
        speedX: { min: 150, max: 230 },
        speedY: { min: -18, max: 8 },
        lifespan: 1200,
        scale: { start: pKey === 'bubble-particle' ? 0.32 : 0.22, end: 0.04 },
        alpha: { start: 0.68, end: 0 },
        tint: st.tint,
        frequency: 120,
      }).setDepth(1.8);
    } else {
      scene.add.particles(0, 0, 'wind-streamline', {
        x: { min: wz.x - wz.w * 0.36, max: wz.x + wz.w * 0.36 },
        y: { min: wz.y + wz.h * 0.16, max: wz.y + wz.h * 0.44 },
        speedX: { min: -12, max: 12 },
        speedY: { min: -250, max: -160 },
        rotate: -90,
        lifespan: 1350,
        scaleX: { start: 0.78, end: 0.36 },
        scaleY: { start: 0.55, end: 0.35 },
        alpha: { start: 0.64, end: 0 },
        tint: lineColor,
        frequency: 130,
      }).setDepth(1.7);
      scene.add.particles(0, 0, pKey, {
        x: { min: wz.x - wz.w * 0.36, max: wz.x + wz.w * 0.36 },
        y: { min: wz.y + wz.h * 0.20, max: wz.y + wz.h * 0.45 },
        speedX: { min: -14, max: 14 },
        speedY: { min: -210, max: -130 },
        lifespan: 1350,
        scale: { start: pKey === 'bubble-particle' ? 0.36 : 0.22, end: 0.04 },
        alpha: { start: 0.72, end: 0 },
        tint: st.tint,
        frequency: 115,
      }).setDepth(1.8);
    }

    scene.windZones.push(wz);
  }
}

export function buildWaterAndHazards(scene) {
  const wPal = PROP_PALETTE.zones.water;
  const lPal = PROP_PALETTE.zones.lava;

  for (const w of scene.level.waterZones || []) {
    const isLava = w.kind === 'lava';
    const waterBody = scene.matter.add.rectangle(w.x, w.y, w.w, w.h, {
      isStatic: true,
      isSensor: true,
      label: `${isLava ? 'lava' : 'water'}:${w.id}`,
    });
    scene.bodyRoles.set(waterBody.id, { type: 'hazard', kind: isLava ? 'lava' : 'water' });

    const waterKey = `hazard-liq-${scene.level.id}-${w.id}`;
    if (!scene.textures.exists(waterKey)) {
      const tex = scene.textures.createCanvas(waterKey, w.w, w.h);
      const ctx = tex.getContext();
      const grad = ctx.createLinearGradient(0, 0, 0, w.h);
      if (isLava) {
        grad.addColorStop(0, lPal.top);
        grad.addColorStop(0.24, lPal.mid);
        grad.addColorStop(0.65, lPal.deep);
        grad.addColorStop(1, lPal.bottom);
      } else {
        grad.addColorStop(0, wPal.top);
        grad.addColorStop(0.38, wPal.mid);
        grad.addColorStop(1, wPal.deep);
      }

      ctx.beginPath();
      ctx.moveTo(0, w.h);
      ctx.lineTo(0, 12);
      for (let wx = 0; wx <= w.w; wx += 16) {
        ctx.lineTo(wx, 10 + Math.sin(wx * 0.07) * 3.5);
      }
      ctx.lineTo(w.w, w.h);
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();

      ctx.strokeStyle = isLava ? lPal.foam : wPal.foam;
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let wx = 0; wx <= w.w; wx += 16) {
        const wy = 10 + Math.sin(wx * 0.07) * 3.5;
        if (wx === 0) ctx.moveTo(wx, wy);
        else ctx.lineTo(wx, wy);
      }
      ctx.stroke();
      tex.refresh();
    }
    const waterImg = scene.add.image(w.x, w.y, waterKey).setDepth(14);
    scene.tweens.add({
      targets: waterImg,
      y: w.y + 3,
      duration: isLava ? 820 : 1200,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    if (!isLava) {
      const count = Math.max(3, Math.floor(w.w / 60));
      for (let i = 0; i < count; i++) {
        const sx = w.x - w.w * 0.42 + (w.w * 0.84 * i) / Math.max(1, count - 1);
        const sy = w.y - w.h * 0.5 + 18 + (i % 2) * 8;
        const glint = scene.add.ellipse(sx, sy, 22 + (i % 3) * 8, 4.5, hexToInt(wPal.shimmer), 0.55)
          .setDepth(14.3);
        scene.waterShimmers.push({ sprite: glint, baseX: sx, phase: i * 1.3 });
      }
    }
  }

  for (const spk of scene.level.spikes || []) {
    const body = scene.matter.add.rectangle(spk.x, spk.y + 2, spk.w - 6, spk.h - 4, {
      isStatic: true,
      isSensor: true,
      label: `spike:${spk.id}`,
    });
    scene.bodyRoles.set(body.id, { type: 'hazard', kind: 'spike' });

    const spikeVisualH = 34;
    const bottomY = spk.y + spk.h * 0.5;
    if (scene.textures.exists('art-prop-spikes')) {
      const sScale = spikeVisualH / 96;
      scene.add.tileSprite(spk.x, bottomY - spikeVisualH * 0.5 + 2, spk.w, spikeVisualH, 'art-prop-spikes')
        .setTileScale(sScale, sScale)
        .setDepth(5);
    } else {
      scene.add.tileSprite(spk.x, bottomY - spikeVisualH * 0.5 + 2, spk.w, spikeVisualH, 'spike-tooth')
        .setTileScale(0.25, 0.25)
        .setDepth(5);
    }
  }
}

export function buildCrumblePlatforms(scene) {
  for (const cp of scene.level.crumblePlatforms || []) {
    const pal = PROP_PALETTE.crumble[cp.kind] || PROP_PALETTE.crumble['ice-fragile'];
    const body = scene.matter.add.rectangle(cp.x, cp.y, cp.w, cp.h, {
      isStatic: true,
      friction: pal.surface === 'ice' ? 0.04 : 0.45,
      restitution: 0.0,
      label: `crumble:${cp.id}`,
    });

    const key = ensureCrumblePlatformTexture(
      scene,
      `crumble-flat-${scene.level.id}-${cp.id}`,
      cp.w,
      cp.h,
      cp.kind
    );

    const visual = scene.add.image(cp.x, cp.y, key)
      .setDisplaySize(cp.w, cp.h)
      .setDepth(4.2);

    const obj = {
      cfg: cp,
      body,
      visual,
      state: 'solid',
      timerTicks: 0,
    };
    scene.bodyRoles.set(body.id, { type: 'ground', surface: pal.surface, crumble: obj });
    scene.crumblePlatforms.push(obj);
  }
}

export function buildMovingPlatforms(scene) {
  for (const mp of scene.level.movingPlatforms || []) {
    const body = scene.matter.add.rectangle(mp.x, mp.y, mp.w, mp.h, {
      isStatic: true,
      friction: 0.6,
      restitution: 0.0,
      label: `moving:${mp.id}`,
    });

    const key = ensureMovingPlatformTexture(
      scene,
      `mp-flat-${scene.level.id}-${mp.id}`,
      mp.w,
      mp.h
    );

    const visual = scene.add.image(mp.x, mp.y, key)
      .setDisplaySize(mp.w, mp.h)
      .setDepth(4);
    scene.bodyRoles.set(body.id, { type: 'ground', moving: true, surface: 'normal' });
    scene.movingPlatforms.push({
      cfg: mp,
      body,
      visual,
      phase: 0,
      lastDeltaX: 0,
      lastDeltaY: 0,
      prevX: mp.x,
      prevY: mp.y,
      prevAngle: 0,
    });
  }
}

export function buildSwitchesAndGates(scene) {
  const gatePairIndexMap = new Map();
  const pairCount = PROP_PALETTE.switchGatePairs.length;

  (scene.level.gates || []).forEach((g, idx) => {
    const pairIdx = idx % pairCount;
    gatePairIndexMap.set(g.id, pairIdx);

    const body = scene.matter.add.rectangle(g.x, g.y, g.w, g.h, {
      isStatic: true,
      friction: 0.2,
      label: `gate:${g.id}`,
    });

    const closedKey = ensureGateTexture(
      scene,
      `gate-flat-${scene.level.id}-${g.id}-closed`,
      g.w,
      g.h,
      pairIdx,
      false
    );
    const openKey = ensureGateTexture(
      scene,
      `gate-flat-${scene.level.id}-${g.id}-open`,
      g.w,
      g.h,
      pairIdx,
      true
    );

    const visual = scene.add.image(g.x, g.y, closedKey)
      .setDisplaySize(g.w, g.h)
      .setDepth(6);
    const reqKeys = (scene.level.keys || []).filter((k) => k.targetGateId === g.id).length;
    const latchSwitches = (scene.level.switches || []).filter((s) => s.targetGateId === g.id && s.latch);
    const normalSwitches = (scene.level.switches || []).filter((s) => s.targetGateId === g.id && !s.latch);
    const totalPips = reqKeys + latchSwitches.length;
    const pipIcons = [];
    if (totalPips > 0) {
      const gap = 18;
      const startPx = g.x - ((totalPips - 1) * gap) * 0.5;
      const pipY = g.y - g.h * 0.5 - 16;
      const pair = PROP_PALETTE.switchGatePairs[pairIdx % PROP_PALETTE.switchGatePairs.length];
      for (let i = 0; i < totalPips; i++) {
        const dot = scene.add.circle(startPx + i * gap, pipY, 6.2, hexToInt(UI_PALETTE.paperWarm), 0.9)
          .setStrokeStyle(2, hexToInt(pair.outline), 1)
          .setDepth(6.5);
        pipIcons.push({ dot, activeColor: hexToInt(pair.active) });
      }
    }
    scene.bodyRoles.set(body.id, { type: 'ground', surface: 'normal' });
    scene.gates.set(g.id, {
      cfg: g,
      body,
      visual,
      closedKey,
      openKey,
      pairIdx,
      currentY: g.y,
      isOpen: false,
      reqKeys,
      latchSwitchIds: latchSwitches.map((s) => s.id),
      hasNormalSwitch: normalSwitches.length > 0,
      pipIcons,
    });
  });

  for (const sw of scene.level.switches || []) {
    const pairIdx = gatePairIndexMap.get(sw.targetGateId) ?? 0;
    const body = scene.matter.add.rectangle(sw.x, sw.y, sw.w, sw.h, {
      isStatic: true,
      isSensor: true,
      label: `switch:${sw.id}`,
    });
    const base = scene.add.image(sw.x, sw.y + 4, 'switch-base')
      .setDisplaySize(sw.w + 12, 12)
      .setDepth(4.5);
    const cap = scene.add.image(sw.x, sw.y - 3, `switch-cap-${pairIdx}-off`)
      .setDisplaySize(sw.w, 15)
      .setDepth(5);
    scene.bodyRoles.set(body.id, { type: 'switch', id: sw.id });
    scene.switches.push({
      cfg: sw,
      body,
      base,
      cap,
      pairIdx,
      baseY: sw.y - 3,
      pressed: false,
      latched: false,
    });
  }
}

export function buildOneWayPlatforms(scene) {
  const theme = scene.level.theme || 'meadow';
  for (const ow of scene.level.oneWayPlatforms || []) {
    const isIce = ow.surface === 'ice';
    const body = scene.matter.add.rectangle(ow.x, ow.y, ow.w, ow.h, {
      isStatic: true,
      friction: isIce ? 0.02 : 0.48,
      restitution: 0.02,
      label: `oneway:${ow.id}`,
    });
    const key = ensureOneWayTexture(
      scene,
      `oneway-${theme}-${scene.level.id}-${ow.id}`,
      ow.w,
      ow.h,
      theme
    );
    const visual = scene.add.image(ow.x, ow.y, key)
      .setDisplaySize(ow.w, ow.h)
      .setDepth(4.1);
    scene.bodyRoles.set(body.id, {
      type: 'ground',
      oneWay: true,
      surface: isIce ? 'ice' : 'normal',
    });
    scene.oneWayPlatforms.push({ cfg: ow, body, visual });
  }
}

export function buildKeySeals(scene) {
  const pairCount = PROP_PALETTE.switchGatePairs.length;
  for (const ky of scene.level.keys || []) {
    const gate = scene.gates.get(ky.targetGateId);
    const pairIdx = typeof ky.colorIdx === 'number'
      ? ky.colorIdx % pairCount
      : (gate?.pairIdx ?? 0);
    const sensor = scene.matter.add.circle(ky.x, ky.y, 21, {
      isStatic: true,
      isSensor: true,
      label: `key:${ky.id}`,
    });
    const visual = scene.add.image(ky.x, ky.y, `key-seal-${pairIdx}`)
      .setDisplaySize(42, 42)
      .setDepth(7.3);
    scene.tweens.add({
      targets: visual,
      y: ky.y - 7,
      duration: 940,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    const keyObj = { cfg: ky, body: sensor, visual, pairIdx, collected: false };
    scene.bodyRoles.set(sensor.id, { type: 'keySeal', keySeal: keyObj });
    scene.keySeals.set(ky.id, keyObj);
  }
}

export function buildPortals(scene) {
  const pairCount = PROP_PALETTE.switchGatePairs.length;
  for (const pt of scene.level.portals || []) {
    const pairIdx = (pt.colorIdx ?? 0) % pairCount;
    const sensor = scene.matter.add.circle(pt.x, pt.y, 28, {
      isStatic: true,
      isSensor: true,
      label: `portal:${pt.id}`,
    });
    const visual = scene.add.image(pt.x, pt.y, `portal-ring-${pairIdx}`)
      .setDisplaySize(60, 76)
      .setDepth(3.8);
    scene.tweens.add({
      targets: visual,
      scaleX: visual.scaleX * 1.07,
      scaleY: visual.scaleY * 0.94,
      duration: 780,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    const portalObj = { cfg: pt, body: sensor, visual, pairIdx };
    scene.bodyRoles.set(sensor.id, { type: 'portal', portal: portalObj });
    scene.portals.set(pt.id, portalObj);
  }
}

export function buildDirectionSigns(scene) {
  for (const sg of scene.level.signs || []) {
    const img = scene.add.image(sg.x, sg.y, 'dir-arrow-sign')
      .setDisplaySize(38, 28)
      .setAngle(sg.angleDeg || 0)
      .setDepth(2.9)
      .setAlpha(0.92);
    if (sg.label) {
      scene.add.text(sg.x, sg.y - 26, sg.label, {
        fontFamily: UI_PALETTE.fontFamily,
        fontSize: '15px',
        color: UI_PALETTE.hudText,
        fontStyle: 'bold',
        stroke: UI_PALETTE.hudStroke,
        strokeThickness: 4,
      }).setOrigin(0.5).setDepth(3.0);
    }
    scene.tweens.add({
      targets: img,
      alpha: 0.68,
      duration: 950,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }
}

export function buildSprings(scene) {
  const hasArtSpring = scene.textures.exists('art-prop-spring');
  for (const sp of scene.level.springs || []) {
    const body = scene.matter.add.rectangle(sp.x, sp.y, sp.w, sp.h, {
      isStatic: true,
      isSensor: true,
      label: `spring:${sp.id}`,
    });
    const baseY = sp.y + 12;
    if (hasArtSpring) {
      const visual = scene.add.image(sp.x, baseY, 'art-prop-spring')
        .setOrigin(0.5, 1)
        .setDisplaySize(sp.w + 8, 40)
        .setDepth(5);
      const springObj = {
        cfg: sp,
        body,
        visual,
        restScaleX: visual.scaleX,
        restScaleY: visual.scaleY,
        cooldownUntilTick: 0,
      };
      scene.bodyRoles.set(body.id, { type: 'spring', spring: springObj });
      scene.springs.push(springObj);
    } else {
      const base = scene.add.image(sp.x, sp.y + 7, 'spring-base')
        .setDisplaySize(sp.w, 12)
        .setDepth(4);
      const coil = scene.add.image(sp.x, sp.y + 4, 'spring-coil')
        .setOrigin(0.5, 1)
        .setDisplaySize(sp.w - 14, 18)
        .setDepth(4.4);
      const capRestY = sp.y - 12;
      const cap = scene.add.image(sp.x, capRestY, 'spring-cap')
        .setDisplaySize(sp.w + 6, 14)
        .setDepth(5);
      const springObj = {
        cfg: sp,
        body,
        base,
        coil,
        cap,
        restCapY: capRestY,
        restCoilScaleY: coil.scaleY,
        cooldownUntilTick: 0,
      };
      scene.bodyRoles.set(body.id, { type: 'spring', spring: springObj });
      scene.springs.push(springObj);
    }
  }
}

export function buildBumpers(scene) {
  for (const bp of scene.level.bumpers || []) {
    const body = scene.matter.add.circle(bp.x, bp.y, bp.r, {
      isStatic: true,
      restitution: 1.0,
      label: `bumper:${bp.id}`,
    });
    const visual = scene.add.image(bp.x, bp.y, 'bumper-ring')
      .setDisplaySize(bp.r * 2 + 4, bp.r * 2 + 4)
      .setDepth(6.5);
    scene.tweens.add({
      targets: visual,
      angle: 360,
      duration: 5200,
      repeat: -1,
      ease: 'Linear',
    });
    const bumperObj = {
      cfg: bp,
      body,
      visual,
      baseScale: (bp.r * 2 + 4) / visual.width,
      cooldownUntilTick: 0,
    };
    scene.bodyRoles.set(body.id, { type: 'bumper', bumper: bumperObj });
    scene.bumpers.push(bumperObj);
  }
}

export function buildCrates(scene) {
  const crateTex = scene.textures.exists('art-prop-crate') ? 'art-prop-crate' : 'crate';
  for (const c of scene.level.crates || []) {
    const body = scene.matter.add.rectangle(c.x, c.y, c.size, c.size, {
      density: TUNING.CRATE_DENSITY,
      friction: TUNING.CRATE_FRICTION,
      frictionAir: scene.levelUnderwater ? 0.08 : TUNING.CRATE_AIR_FRICTION,
      restitution: 0.08,
      chamfer: { radius: 4 },
      label: `crate:${c.id}`,
    });
    const visual = scene.add.image(c.x, c.y, crateTex)
      .setDisplaySize(c.size + 2, c.size + 2)
      .setDepth(8);
    scene.bodyRoles.set(body.id, { type: 'ground', isCrate: true, id: c.id, surface: 'normal' });
    scene.crates.push({ cfg: c, body, visual, prevX: c.x, prevY: c.y, prevAngle: 0 });
  }
}

export function buildStars(scene) {
  const starTex = scene.textures.exists('art-prop-star') ? 'art-prop-star' : 'star';
  for (const st of scene.level.stars || []) {
    const sensor = scene.matter.add.circle(st.x, st.y, 17, {
      isStatic: true,
      isSensor: true,
      label: `star:${st.id}`,
    });
    const glow = scene.add.image(st.x, st.y, 'star-glow')
      .setDisplaySize(50, 50)
      .setDepth(6.5);
    const visual = scene.add.image(st.x, st.y, starTex)
      .setDisplaySize(38, 38)
      .setDepth(7);
    const sparkle = scene.add.image(st.x + 11, st.y - 12, 'star-sparkle')
      .setDisplaySize(14, 14)
      .setAlpha(0)
      .setDepth(7.2);

    scene.tweens.add({
      targets: [visual, glow],
      y: st.y - 7,
      duration: 920,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    scene.tweens.add({
      targets: glow,
      alpha: 0.48,
      duration: 840,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    scene.tweens.add({
      targets: sparkle,
      alpha: { from: 0, to: 0.95 },
      scale: { from: 0.14, to: 0.24 },
      angle: 45,
      duration: 540,
      yoyo: true,
      repeat: -1,
      repeatDelay: 950 + (Math.abs(st.x) % 500),
      ease: 'Sine.easeInOut',
    });

    const starObj = { cfg: st, body: sensor, visual, glow, sparkle, collected: false };
    scene.bodyRoles.set(sensor.id, { type: 'star', star: starObj });
    scene.stars.set(st.id, starObj);
  }
}

export function buildBallPickups(scene) {
  for (const bp of scene.level.ballPickups || []) {
    const form = getBallForm(bp.ballType, TUNING);
    const sensor = scene.matter.add.circle(bp.x, bp.y, 24, {
      isStatic: true,
      isSensor: true,
      label: `ballPickup:${bp.id}`,
    });
    const preUnlocked = scene.gameState.unlockedBalls.has(bp.ballType);
    const halo = scene.add.image(bp.x, bp.y, `ball-pickup-halo-${bp.ballType}`)
      .setDisplaySize(60, 60)
      .setAlpha(preUnlocked ? 0.52 : 1)
      .setDepth(6.6);
    const visual = scene.add.image(bp.x, bp.y, `ui-ball-icon-${bp.ballType}`)
      .setDisplaySize(38, 42)
      .setAlpha(preUnlocked ? 0.68 : 1)
      .setDepth(7.1);
    const tag = scene.add.text(bp.x, bp.y + 34, form.name, {
      fontFamily: UI_PALETTE.fontFamily,
      fontSize: '15px',
      color: UI_PALETTE.hudText,
      fontStyle: 'bold',
      stroke: UI_PALETTE.hudStroke,
      strokeThickness: 4,
    }).setOrigin(0.5).setDepth(7.2);

    scene.tweens.add({
      targets: [visual, halo],
      y: bp.y - 6,
      duration: 960,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    scene.tweens.add({
      targets: halo,
      angle: 360,
      duration: 6400,
      repeat: -1,
      ease: 'Linear',
    });

    const pickupObj = {
      cfg: bp,
      body: sensor,
      halo,
      visual,
      tag,
      cooldownUntilTick: 0,
    };
    scene.bodyRoles.set(sensor.id, { type: 'ballPickup', pickup: pickupObj });
    scene.ballPickups.set(bp.id, pickupObj);
  }
}

export function buildCheckpointsAndGoal(scene) {
  for (const cp of scene.level.checkpoints || []) {
    const sensor = scene.matter.add.rectangle(cp.x, cp.y, 34, 72, {
      isStatic: true,
      isSensor: true,
      label: `checkpoint:${cp.id}`,
    });
    const groundY = cp.y + 32;
    const pole = scene.add.image(cp.x - 10, groundY, 'cp-pole')
      .setOrigin(0.5, 1)
      .setDisplaySize(28, 86)
      .setDepth(3.2);
    const loweredY = groundY - 30;
    const raisedY = groundY - 64;
    const banner = scene.add.image(cp.x - 7, loweredY, 'cp-flag-off')
      .setOrigin(0, 0.5)
      .setDisplaySize(46, 26)
      .setDepth(3.1);

    const cpObj = {
      cfg: cp,
      body: sensor,
      pole,
      banner,
      raisedY,
      active: false,
    };
    scene.bodyRoles.set(sensor.id, { type: 'checkpoint', cp: cpObj });
    scene.checkpoints.set(cp.id, cpObj);
  }

  const g = scene.level.goal;
  const goalSensor = scene.matter.add.rectangle(g.x, g.y, 52, 128, {
    isStatic: true,
    isSensor: true,
    label: 'goal',
  });
  const goalGroundY = g.y + 50;
  scene.add.image(g.x - 16, goalGroundY, 'goal-pole')
    .setOrigin(0.5, 1)
    .setDisplaySize(36, 138)
    .setDepth(3.4);

  const goalFlag = scene.add.image(g.x - 12, goalGroundY - 104, 'goal-flag')
    .setOrigin(0, 0.5)
    .setDisplaySize(76, 44)
    .setDepth(3.3);

  scene.tweens.add({
    targets: goalFlag,
    scaleX: goalFlag.scaleX * 0.91,
    angle: 2.8,
    duration: 620,
    yoyo: true,
    repeat: -1,
    ease: 'Sine.easeInOut',
  });

  scene.add.particles(0, 0, 'star-sparkle', {
    x: { min: g.x - 24, max: g.x + 56 },
    y: { min: goalGroundY - 120, max: goalGroundY - 18 },
    lifespan: 2100,
    speedY: { min: -24, max: -10 },
    speedX: { min: -6, max: 12 },
    scale: { start: 0.22, end: 0.04 },
    alpha: { start: 0.85, end: 0 },
    tint: hexToInt(PROP_PALETTE.goal.sparkle),
    frequency: 420,
  }).setDepth(3.6);

  scene.bodyRoles.set(goalSensor.id, { type: 'goal' });
}

export function evaluateGateState(scene, gate) {
  const reqKeys = gate.reqKeys || 0;
  let gotKeys = 0;
  if (reqKeys > 0) {
    for (const k of scene.level.keys || []) {
      if (k.targetGateId === gate.cfg.id && scene.gameState.keysCollected.has(k.id)) {
        gotKeys += 1;
      }
    }
  }
  const latchIds = gate.latchSwitchIds || [];
  let gotLatches = 0;
  for (const sid of latchIds) {
    if (scene.gameState.latchedSwitches.has(sid)) gotLatches += 1;
  }

  const totalDone = gotKeys + gotLatches;
  gate.pipIcons.forEach((p, idx) => {
    if (idx < totalDone) {
      p.dot.setFillStyle(p.activeColor, 1);
    }
  });

  const keysOk = gotKeys >= reqKeys;
  const latchesOk = gotLatches >= latchIds.length;
  let normalOk = true;
  if (gate.hasNormalSwitch) {
    normalOk = scene.switches.some(
      (s) => !s.cfg.latch && s.cfg.targetGateId === gate.cfg.id && s.pressed
    );
  }
  const shouldOpen = keysOk && latchesOk && normalOk;
  return { shouldOpen, gotKeys, reqKeys, gotLatches, totalLatches: latchIds.length };
}

export function collectKeySeal(scene, keyObj) {
  if (!collectKey(scene.gameState, keyObj.cfg.id)) return;
  keyObj.collected = true;
  keyObj.visual.setVisible(false);
  scene.matter.world.remove(keyObj.body);
  scene.bodyRoles.delete(keyObj.body.id);

  const pair = PROP_PALETTE.switchGatePairs[keyObj.pairIdx % PROP_PALETTE.switchGatePairs.length];
  scene.burstEmitter.setParticleTint(hexToInt(pair.fill));
  scene.burstEmitter.emitParticleAt(keyObj.cfg.x, keyObj.cfg.y, 18);
  synthAudio.playKey();

  const gate = scene.gates.get(keyObj.cfg.targetGateId);
  if (gate) {
    const st = evaluateGateState(scene, gate);
    if (st.shouldOpen && !gate.isOpen) {
      gate.isOpen = true;
      gate.visual.setTexture(gate.openKey);
      synthAudio.playGateUnlock();
      scene._addTrauma(0.28);
      scene.scene.get('hud')?.events.emit('toast', '门印集齐，大门已开启！');
    } else {
      scene.scene.get('hud')?.events.emit(
        'toast',
        `获得门印（${st.gotKeys} / ${st.reqKeys}）`
      );
    }
  }
  scene._emitHudSync();
}

export function triggerPortal(scene, portalObj) {
  if (scene.feelState.tick < scene.portalCooldownUntilTick) return;
  const target = scene.portals.get(portalObj.cfg.targetId);
  if (!target) return;
  scene.portalCooldownUntilTick = scene.feelState.tick + TUNING.PORTAL_COOLDOWN_TICKS;

  const pair = PROP_PALETTE.switchGatePairs[portalObj.pairIdx % PROP_PALETTE.switchGatePairs.length];
  scene.burstEmitter.setParticleTint(hexToInt(pair.highlight));
  scene.burstEmitter.emitParticleAt(scene.playerBody.position.x, scene.playerBody.position.y, 16);

  const tx = target.cfg.x;
  const ty = target.cfg.y;
  scene.contactMap.clear();
  scene.matter.body.setPosition(scene.playerBody, { x: tx, y: ty }, false);
  scene.playerPrev.x = tx;
  scene.playerPrev.y = ty;
  scene.playerPrev.angle = scene.playerBody.angle;
  snapCameraTo(scene, tx, ty);
  scene.burstEmitter.emitParticleAt(tx, ty, 16);
  impulseBallSquash(scene.feelState, -0.25, -2.5);
  synthAudio.playPortal();
}

export function triggerSpring(scene, spring) {
  if (scene.feelState.tick < spring.cooldownUntilTick) return;
  spring.cooldownUntilTick = scene.feelState.tick + 12;

  const springForm = getBallForm(scene.gameState.currentBall, TUNING);
  scene.matter.body.setVelocity(scene.playerBody, {
    x: scene.playerBody.velocity.x,
    y: spring.cfg.launchVy * (springForm.springMult ?? 1.0),
  });
  impulseBallSquash(scene.feelState, -0.32 * springForm.squashScale, -3.4 * springForm.squashScale);
  scene.feelState.onGround = false;

  if (spring.visual) {
    spring.visual.setScale(spring.restScaleX * 1.2, spring.restScaleY * 0.52);
    scene.tweens.add({
      targets: spring.visual,
      scaleX: spring.restScaleX * 0.9,
      scaleY: spring.restScaleY * 1.28,
      duration: 120,
      yoyo: true,
      ease: 'Elastic.easeOut',
      onComplete: () => spring.visual.setScale(spring.restScaleX, spring.restScaleY),
    });
  } else if (spring.cap && spring.coil) {
    spring.cap.y = spring.restCapY + 9;
    spring.coil.setScale(spring.coil.scaleX, spring.restCoilScaleY * 0.45);
    scene.tweens.add({
      targets: spring.cap,
      y: spring.restCapY - 7,
      duration: 130,
      yoyo: true,
      ease: 'Elastic.easeOut',
    });
    scene.tweens.add({
      targets: spring.coil,
      scaleY: spring.restCoilScaleY * 1.35,
      duration: 130,
      yoyo: true,
      ease: 'Elastic.easeOut',
      onComplete: () => spring.coil.setScale(spring.coil.scaleX, spring.restCoilScaleY),
    });
  }

  scene._addTrauma(0.28);
  synthAudio.playSpring();
  scene._spawnRingWave(spring.cfg.x, spring.cfg.y - 8, 1.0);
  scene.dustEmitter.emitParticleAt(spring.cfg.x, spring.cfg.y - 10, 12);
}

export function triggerBumper(scene, bumper) {
  if (scene.feelState.tick < bumper.cooldownUntilTick) return;
  bumper.cooldownUntilTick = scene.feelState.tick + 10;

  const pBody = scene.playerBody;
  let dx = pBody.position.x - bumper.cfg.x;
  let dy = pBody.position.y - bumper.cfg.y;
  const len = Math.hypot(dx, dy) || 1;
  dx /= len;
  dy /= len;
  dy = Math.min(dy, -0.32);
  const nLen = Math.hypot(dx, dy) || 1;
  const speed = bumper.cfg.bounceSpeed || TUNING.BUMPER_BOUNCE_SPEED;

  scene.matter.body.setVelocity(pBody, {
    x: (dx / nLen) * speed,
    y: (dy / nLen) * speed,
  });
  impulseBallSquash(scene.feelState, -0.3, -3.2);
  scene.feelState.onGround = false;

  bumper.visual.setScale(bumper.baseScale * 1.32);
  scene.tweens.add({
    targets: bumper.visual,
    scaleX: bumper.baseScale,
    scaleY: bumper.baseScale,
    duration: 210,
    ease: 'Elastic.easeOut',
  });
  scene._addTrauma(0.32);
  scene.burstEmitter.setParticleTint(PROP_PALETTE.particles.bumperBurst);
  scene.burstEmitter.emitParticleAt(bumper.cfg.x, bumper.cfg.y, 16);
  synthAudio.playBumper();
}

export function collectStarItem(scene, star) {
  if (!collectStar(scene.gameState, star.cfg.id)) return;
  star.collected = true;
  star.visual.setVisible(false);
  star.glow.setVisible(false);
  star.sparkle.setVisible(false);
  scene.matter.world.remove(star.body);
  scene.bodyRoles.delete(star.body.id);

  scene.burstEmitter.setParticleTint(PROP_PALETTE.particles.starBurst);
  scene.burstEmitter.emitParticleAt(star.cfg.x, star.cfg.y, 16);
  synthAudio.playStar();
  scene._emitHudSync();
}

export function activateCheckpointItem(scene, cp) {
  const isNew = activateCheckpoint(scene.gameState, cp.cfg.id, {
    x: cp.cfg.x,
    y: cp.cfg.y - 10,
  });
  if (!isNew) return;
  cp.active = true;
  cp.banner.setTexture('cp-flag-on');
  scene.tweens.add({
    targets: cp.banner,
    y: cp.raisedY,
    duration: 340,
    ease: 'Back.easeOut',
    onComplete: () => {
      scene.tweens.add({
        targets: cp.banner,
        scaleX: cp.banner.scaleX * 0.92,
        angle: 2.5,
        duration: 560,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    },
  });
  scene.burstEmitter.setParticleTint(PROP_PALETTE.particles.checkpointBurst);
  scene.burstEmitter.emitParticleAt(cp.cfg.x, cp.cfg.y - 16, 14);
  synthAudio.playCheckpoint();
  scene.scene.get('hud')?.events.emit('toast', '检查点已激活！');
}

export function handleEnemyHit(scene, enemy, nx, ny) {
  const pY = scene.playerBody.position.y;
  const eY = enemy.body.position.y;
  const isStomp = ny < -0.45 || (scene.playerBody.velocity.y > 0.4 && pY < eY - 8);
  const isIron = scene.gameState.currentBall === 'iron';
  const isGroundPounding = scene.feelState.groundPoundState === 'slam';

  if (enemy.kind === 'armored' && !isIron && !isGroundPounding) {
    if (scene.feelState.invulnTicks > 0) return;
    scene.scene.get('hud')?.events.emit('toast', '铁甲刺盔！切换铁球(3)踩碎或空中↓重砸！');
  } else if (isStomp || isGroundPounding) {
    defeatEnemy(scene, enemy);
    if (enemy.kind === 'armored') {
      synthAudio.playIronClink();
      scene.sparkEmitter.emitParticleAt(enemy.body.position.x, enemy.body.position.y, 12);
    }

    const launchVy = scene._isJumpHeld() ? TUNING.STOMP_HOLD_BOOST_VY : TUNING.STOMP_BOUNCE_VY;
    const scaledVy = scene.feelState.inWater
      ? -6.5
      : launchVy * Math.sqrt(Math.min(1, scene.feelState.gravityScale));
    scene.matter.body.setVelocity(scene.playerBody, {
      x: scene.playerBody.velocity.x,
      y: scaledVy,
    });
    impulseBallSquash(scene.feelState, -0.3, -2.6);

    scene._addTrauma(0.38);
    scene._triggerHitStop(TUNING.HIT_STOP_STOMP_MS);
    return;
  }

  if (scene.feelState.invulnTicks > 0) return;

  scene.feelState.invulnTicks = TUNING.INVULNERABLE_TICKS;
  scene.hurtFaceRemainingMs = 620;
  const knockDir = scene.playerBody.position.x < enemy.body.position.x ? -1 : 1;
  scene.matter.body.setVelocity(scene.playerBody, {
    x: knockDir * TUNING.HURT_KNOCKBACK_X,
    y: scene.feelState.inWater ? -4.2 : TUNING.HURT_KNOCKBACK_Y,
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

export function handleInstantDeath(scene, kind) {
  if (scene.gameState.won) return;
  scene.hurtFaceRemainingMs = 520;
  triggerInstantRespawn(scene.gameState);
  scene._addTrauma(0.65);
  synthAudio.playHurt();
  const labelMap = {
    water: '掉入深潭，返回检查点',
    lava: '坠入熔岩，返回检查点',
    spike: '碰触尖刺，返回检查点',
    abyss: '坠落深渊，返回检查点',
    boulder: '被巨石碾压，返回检查点',
  };
  scene._respawnPlayer(labelMap[kind] || '返回检查点');
  scene._emitHudSync();
}

export function handleCollisions(scene, pairs, isStart) {
  if (scene.isShuttingDown || !scene.playerBody) return;
  const pBody = scene.playerBody;

  for (const pair of pairs) {
    const { bodyA, bodyB } = pair;
    if (!bodyA || !bodyB) continue;

    const roleA = scene.bodyRoles.get(bodyA.id);
    const roleB = scene.bodyRoles.get(bodyB.id);

    if (roleA?.type === 'switch' && (bodyB === pBody || roleB?.isCrate)) {
      const sw = scene.switches.find((s) => s.cfg.id === roleA.id);
      if (sw) sw.touchedThisTick = true;
    } else if (roleB?.type === 'switch' && (bodyA === pBody || roleA?.isCrate)) {
      const sw = scene.switches.find((s) => s.cfg.id === roleB.id);
      if (sw) sw.touchedThisTick = true;
    }

    if (bodyA !== pBody && bodyB !== pBody) continue;
    const other = bodyA === pBody ? bodyB : bodyA;
    const otherRole = bodyA === pBody ? roleB : roleA;
    if (!otherRole) continue;

    const rawNormal = pair.collision.normal;
    let nx = bodyA === pBody ? -rawNormal.x : rawNormal.x;
    let ny = bodyA === pBody ? -rawNormal.y : rawNormal.y;
    const contactPt = pair.contacts?.[0]?.vertex;
    if (contactPt) {
      const dot = (pBody.position.x - contactPt.x) * nx + (pBody.position.y - contactPt.y) * ny;
      if (dot < 0) {
        nx = -nx;
        ny = -ny;
      }
    }

    if (otherRole.type === 'ground') {
      if (otherRole.crumble && otherRole.crumble.state === 'broken') continue;
      if (otherRole.cracked && otherRole.cracked.broken) continue;
      if (otherRole.oneWay && other.isSensor) continue;
      if (otherRole.isCrate && Math.abs(nx) > 0.5) {
        scene.pushingCrateThisTick = true;
      }
      scene.contactMap.set(other.id, {
        nx,
        ny,
        moving: Boolean(otherRole.moving),
        surface: otherRole.surface || 'normal',
        bodyId: other.id,
      });
      if (
        otherRole.crumble &&
        otherRole.crumble.state === 'solid' &&
        ny <= TUNING.MIN_GROUND_NORMAL_Y
      ) {
        otherRole.crumble.state = 'shaking';
        otherRole.crumble.timerTicks = otherRole.crumble.cfg.delayTicks || TUNING.CRUMBLE_DELAY_TICKS;
      }
      if (isStart && Math.abs(nx) > 0.7 && Math.abs(pBody.velocity.x) > 2.4) {
        const impact = Math.min(1, Math.abs(pBody.velocity.x) / TUNING.MAX_RUN_SPEED);
        scene.wallImpactAccum = Math.max(scene.wallImpactAccum, impact);
        synthAudio.playBounce(impact * 0.65, scene.gameState.currentBall);
      }
      continue;
    }

    if (otherRole.type === 'bumper') {
      triggerBumper(scene, otherRole.bumper);
      continue;
    }

    if (otherRole.type === 'star' && !otherRole.star.collected) {
      collectStarItem(scene, otherRole.star);
      continue;
    }

    if (otherRole.type === 'ballPickup') {
      handleBallPickup(scene, otherRole.pickup);
      continue;
    }

    if (otherRole.type === 'keySeal' && !otherRole.keySeal.collected) {
      collectKeySeal(scene, otherRole.keySeal);
      continue;
    }

    if (otherRole.type === 'portal') {
      triggerPortal(scene, otherRole.portal);
      continue;
    }

    if (otherRole.type === 'checkpoint') {
      activateCheckpointItem(scene, otherRole.cp);
      continue;
    }

    if (otherRole.type === 'goal') {
      if (scene.bossObj && !scene.bossObj.state.defeated) {
        scene.matter.body.setVelocity(pBody, { x: -5.5, y: -5.0 });
        scene.scene.get('hud')?.events.emit('toast', `先击败${scene.bossObj.state.name}解除终点封印！`);
        continue;
      }
      scene._winLevel();
      continue;
    }

    if (otherRole.type === 'boss') {
      handleBossContact(scene, nx, ny);
      continue;
    }

    if (otherRole.type === 'boulder' && otherRole.boulder.state === 'rolling') {
      handleInstantDeath(scene, 'boulder');
      continue;
    }

    if (otherRole.type === 'spring') {
      triggerSpring(scene, otherRole.spring);
      continue;
    }

    if (otherRole.type === 'hazard') {
      if (otherRole.kind === 'spike' && isBallSpikeImmune(scene.gameState.currentBall, TUNING)) {
        const speed = Math.hypot(pBody.velocity.x, pBody.velocity.y);
        const canSpark =
          (isStart || speed > 1.2) &&
          scene.feelState.tick - scene.feelState.lastSpikeSparkTick >= 14;
        if (canSpark) {
          scene.feelState.lastSpikeSparkTick = scene.feelState.tick;
          scene.sparkEmitter.emitParticleAt(pBody.position.x, pBody.position.y + TUNING.BALL_RADIUS - 4, 5);
          synthAudio.playIronClink();
          if (isStart && pBody.velocity.y > 4.0) {
            scene._addTrauma(0.18);
          }
        }
        continue;
      }
      handleInstantDeath(scene, otherRole.kind);
      continue;
    }

    if (otherRole.type === 'enemy' && otherRole.enemy.alive) {
      handleEnemyHit(scene, otherRole.enemy, nx, ny);
    }
  }
}

export function handleCollisionEnd(scene, pairs) {
  if (!scene.playerBody) return;
  const pBody = scene.playerBody;
  for (const pair of pairs) {
    if (pair.bodyA === pBody) {
      scene.contactMap.delete(pair.bodyB.id);
    } else if (pair.bodyB === pBody) {
      scene.contactMap.delete(pair.bodyA.id);
    }
  }
}

export function stepWorldContraptions(scene, dtSec) {
  const pBody = scene.playerBody;

  // 1. 移动平台步进
  for (const mp of scene.movingPlatforms) {
    mp.phase += mp.cfg.speedRadPerSec * dtSec;
    const t = (1 - Math.cos(mp.phase)) * 0.5;
    const nextX = mp.cfg.x + mp.cfg.dx * t;
    const nextY = mp.cfg.y + mp.cfg.dy * t;
    mp.lastDeltaX = nextX - mp.body.position.x;
    mp.lastDeltaY = nextY - mp.body.position.y;
    scene.matter.body.setPosition(mp.body, { x: nextX, y: nextY }, true);
  }

  // 2. 易碎平台状态机
  const activeForm = getBallForm(scene.gameState.currentBall, TUNING);
  for (const cp of scene.crumblePlatforms) {
    if (cp.state === 'shaking') {
      cp.timerTicks -= activeForm.crumbleRateMult ?? 1.0;
      const shakeX = Math.sin(cp.timerTicks * 2.1) * 3.5;
      cp.visual.setPosition(cp.cfg.x + shakeX, cp.cfg.y);
      cp.visual.setAlpha(Math.floor(cp.timerTicks) % 6 < 3 ? 0.68 : 1);
      if (cp.timerTicks <= 0) {
        cp.state = 'broken';
        cp.timerTicks = cp.cfg.respawnTicks || TUNING.CRUMBLE_RESPAWN_TICKS;
        cp.body.isSensor = true;
        scene.contactMap.delete(cp.body.id);
        cp.visual.setVisible(false);
        scene.burstEmitter.setParticleTint(PROP_PALETTE.particles.crumbleBurst);
        scene.burstEmitter.emitParticleAt(cp.cfg.x, cp.cfg.y, 12);
        synthAudio.playCrumble();
      }
    } else if (cp.state === 'broken') {
      cp.timerTicks -= 1;
      if (cp.timerTicks <= 0) {
        cp.state = 'solid';
        cp.body.isSensor = false;
        cp.visual.setPosition(cp.cfg.x, cp.cfg.y).setVisible(true).setAlpha(0.35);
        scene.tweens.add({
          targets: cp.visual,
          alpha: 1,
          duration: 240,
          ease: 'Cubic.easeOut',
        });
      }
    }
  }

  // 2.5 单向穿透平台碰撞开关
  const pBottom = pBody.position.y + TUNING.BALL_RADIUS;
  const snapTol = TUNING.ONEWAY_SNAP_TOLERANCE ?? 12;
  for (const ow of scene.oneWayPlatforms) {
    const platTop = ow.cfg.y - ow.cfg.h * 0.5;
    const standingOn = scene.contactMap.has(ow.body.id);
    const canStand = standingOn
      ? pBottom <= platTop + snapTol + 8 && pBody.velocity.y >= -0.8
      : pBottom <= platTop + snapTol && pBody.velocity.y >= -0.25;
    ow.body.isSensor = !canStand;
    if (!canStand && standingOn) {
      scene.contactMap.delete(ow.body.id);
    }
  }

  // 3. 压感/锁存开关与多锁配对大门
  const gatesToRecheck = new Set();
  for (const sw of scene.switches) {
    const touched = Boolean(sw.touchedThisTick);
    sw.touchedThisTick = false;
    if (sw.cfg.latch) {
      if (touched && !sw.latched) {
        sw.latched = true;
        sw.pressed = true;
        latchSwitch(scene.gameState, sw.cfg.id);
        sw.cap.setTexture(`switch-cap-${sw.pairIdx}-on`);
        sw.cap.y = sw.baseY + 5;
        gatesToRecheck.add(sw.cfg.targetGateId);
        synthAudio.playSwitch(true);
        scene.scene.get('hud')?.events.emit('toast', '机关已锁定点亮！');
      }
    } else if (touched !== sw.pressed) {
      sw.pressed = touched;
      sw.cap.setTexture(`switch-cap-${sw.pairIdx}-${touched ? 'on' : 'off'}`);
      sw.cap.y = touched ? sw.baseY + 5 : sw.baseY;
      gatesToRecheck.add(sw.cfg.targetGateId);
    }
  }

  for (const gId of gatesToRecheck) {
    const gate = scene.gates.get(gId);
    if (!gate) continue;
    const st = evaluateGateState(scene, gate);
    if (st.shouldOpen !== gate.isOpen) {
      gate.isOpen = st.shouldOpen;
      gate.visual.setTexture(st.shouldOpen ? gate.openKey : gate.closedKey);
      if (st.shouldOpen) {
        synthAudio.playGateUnlock();
        scene.scene.get('hud')?.events.emit('toast', '机关触发，大门已升起！');
      } else {
        synthAudio.playSwitch(false);
      }
    }
  }

  for (const gate of scene.gates.values()) {
    const targetY = gate.isOpen ? gate.cfg.y + gate.cfg.openOffsetY : gate.cfg.y;
    const diff = targetY - gate.currentY;
    if (Math.abs(diff) > 0.5) {
      const step = Math.sign(diff) * Math.min(Math.abs(diff), 4.2);
      gate.currentY += step;
      scene.matter.body.setPosition(gate.body, { x: gate.cfg.x, y: gate.currentY }, true);
      gate.visual.setPosition(gate.cfg.x, gate.currentY);
    }
  }

  // 木箱防掉出重生
  for (const c of scene.crates) {
    if (c.body.position.y > scene.level.worldHeight + 40) {
      scene.matter.body.setPosition(c.body, { x: c.cfg.x, y: c.cfg.y - 30 }, false);
      scene.matter.body.setVelocity(c.body, { x: 0, y: 0 });
      scene.matter.body.setAngularVelocity(c.body, 0);
      scene.matter.body.setAngle(c.body, 0, false);
      c.prevX = c.cfg.x;
      c.prevY = c.cfg.y - 30;
      c.prevAngle = 0;
    }
  }
}
