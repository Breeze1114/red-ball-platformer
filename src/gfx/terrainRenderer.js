/**
 * 六大主题统一厚涂渲染器（第 2 阶段：已删除程序化背景与渐变材质）：
 * - 全部 6 个主题均采用两层厚涂视差（<theme>/bg-far.webp scroll 0.10 + <theme>/bg-mid.webp scroll 0.30）
 * - 全部 6 个主题均采用合并轮廓地形（2 倍外描边 + 单路径世界对齐 terrain-body.webp + 裸露上沿 terrain-cap.webp）
 * - 贴地地形向下延伸出屏底，天花板（如浅海洞窟顶）向上延伸出屏顶，真正浮空台画浮岛底与根须/冰棱/藤蔓
 * - 少量与主题相关的慢速飘落物/环境动态（草原树叶+微风草簇、冰原雪花、浅海焦散与气泡、火山灰烬、月面尘埃、云巅花瓣）
 */

import { THEME_PALETTES, getThemePalette, hexToInt, hexToRgba } from './palette.js';

export const THEME_META = Object.fromEntries(
  Object.entries(THEME_PALETTES).map(([k, v]) => [k, { name: v.name, accent: v.accent, bgHex: v.bgHex }])
);

function drawRoundedPath(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function tileHorizontalStrip(ctx, img, startX, topY, totalW, scale, texOffset = 0) {
  const segW = img.width * scale;
  const segH = img.height * scale;
  let phase = ((texOffset % segW) + segW) % segW;
  let cursor = 0;
  while (cursor < totalW) {
    const availW = segW - phase;
    const drawW = Math.min(availW, totalW - cursor);
    const srcX = phase / scale;
    const srcW = drawW / scale;
    ctx.drawImage(img, srcX, 0, srcW, img.height, startX + cursor, topY, drawW, segH);
    cursor += drawW;
    phase = 0;
  }
}

function seededRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function subtractIntervals(a, b, blockers) {
  let segs = [[a, b]];
  for (const [ba, bb] of blockers) {
    const next = [];
    for (const [s0, s1] of segs) {
      if (bb <= s0 || ba >= s1) {
        next.push([s0, s1]);
      } else {
        if (ba > s0) next.push([s0, ba]);
        if (bb < s1) next.push([bb, s1]);
      }
    }
    segs = next;
  }
  return segs.filter(([s0, s1]) => s1 - s0 > 2);
}

function ensureClockwise(pts) {
  let area2 = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    area2 += (b.x - a.x) * (b.y + a.y);
  }
  return area2 < 0 ? pts.slice().reverse() : pts;
}

function addPolyToPath(ctx, pts, ox, oy) {
  if (!pts.length) return;
  ctx.moveTo(pts[0].x - ox, pts[0].y - oy);
  for (let i = 1; i < pts.length; i++) {
    ctx.lineTo(pts[i].x - ox, pts[i].y - oy);
  }
  ctx.closePath();
}

/**
 * 铺设全部 6 个主题的两层厚涂视差背景与克制的主题环境动态
 */
export function buildParallaxBackdrop(scene, worldW, worldH, theme = 'meadow') {
  const pal = getThemePalette(theme);
  scene.cameras.main.setBackgroundColor(pal.bgHex);

  const farKey = `${theme}-bg-far`;
  const midKey = `${theme}-bg-mid`;
  const hasFar = scene.textures.exists(farKey);
  const hasMid = scene.textures.exists(midKey);

  let farLayer = null;
  let midLayer = null;
  const driftClouds = [];
  const leafEmitters = [];
  const causticStrips = [];

  // 远景层（2048x1024 厚涂，低对比、偏蓝/偏淡、空气透视；不随超高地图下移，避免顶边留出纯色带）
  const extraH = Math.max(0, worldH - 920);
  const farScrollY = Math.min(0.06, 56 / Math.max(920, worldH));
  const midScrollY = Math.min(0.14, 130 / Math.max(920, worldH));
  const farAnchorY = pal.farY ?? 140;
  const midAnchorY = (pal.midY ?? 340) + Math.round(extraH * 0.06);

  if (hasFar) {
    const farScale = pal.farScale ?? 0.68;
    const farH = Math.round(1024 * farScale);
    farLayer = scene.add.tileSprite(-320, farAnchorY, worldW + 800, farH, farKey)
      .setOrigin(0, 0)
      .setTileScale(farScale, farScale)
      .setScrollFactor(0.10, farScrollY)
      .setDepth(-30);
  } else {
    console.warn(`[terrainRenderer] Missing backdrop texture: ${farKey}`);
  }

  // 底部与远景同色调的淡雾衔接底板（自适应超高地图向下延展到底部，不露断层）
  const farMistKey = `${theme}-far-lower-mist`;
  if (!scene.textures.exists(farMistKey)) {
    const mtex = scene.textures.createCanvas(farMistKey, 32, 340);
    const mctx = mtex.getContext();
    const mg = mctx.createLinearGradient(0, 0, 0, 340);
    mg.addColorStop(0, hexToRgba(pal.farMistColor || pal.bgHex, 0));
    mg.addColorStop(0.32, hexToRgba(pal.farMistColor || pal.bgHex, 0.94));
    mg.addColorStop(1, hexToRgba(pal.farMistBottom || pal.bgHex, 1));
    mctx.fillStyle = mg;
    mctx.fillRect(0, 0, 32, 340);
    mtex.refresh();
  }
  const farBottomY = farAnchorY + Math.round(1024 * (pal.farScale ?? 0.68));
  scene.add.image(worldW * 0.5, farBottomY + 20, farMistKey)
    .setOrigin(0.5, 1)
    .setDisplaySize(worldW + 900, 340)
    .setScrollFactor(0.10, farScrollY)
    .setDepth(-29);
  if (extraH > 0) {
    scene.add.rectangle(
      worldW * 0.5,
      farBottomY + extraH * 0.65,
      worldW + 900,
      extraH + 600,
      hexToInt(pal.farMistBottom || pal.bgHex),
      1
    )
      .setOrigin(0.5, 0)
      .setScrollFactor(0.10, farScrollY)
      .setDepth(-29.5);
  }

  // 高空轻柔慢漂云絮（仅晴朗室外主题：meadow / ice / sky）
  if (pal.cloudTint) {
    const cloudKey = `${theme}-drift-cloud`;
    if (!scene.textures.exists(cloudKey)) {
      const ctex = scene.textures.createCanvas(cloudKey, 240, 88);
      const cctx = ctex.getContext();
      cctx.fillStyle = hexToRgba(pal.cloudTint, 0.28);
      cctx.beginPath();
      cctx.arc(76, 52, 28, 0, Math.PI * 2);
      cctx.arc(114, 42, 36, 0, Math.PI * 2);
      cctx.arc(158, 50, 26, 0, Math.PI * 2);
      cctx.arc(190, 58, 18, 0, Math.PI * 2);
      cctx.fill();
      ctex.refresh();
    }
    for (let i = 0; i < 5; i++) {
      const c = scene.add.image(240 + i * 620, 185 + (i % 3) * 32, cloudKey)
        .setScale(0.62 + (i % 3) * 0.2)
        .setAlpha(0.40)
        .setScrollFactor(0.08, 0.04)
        .setDepth(-26);
      driftClouds.push({ sprite: c, speed: 4.0 + (i % 3) * 2.0 });
    }
  }

  // 浅海主题：从左上方透下的轻柔水下焦散光束（3.3 节）
  if (theme === 'underwater') {
    const rayKey = 'underwater-caustic-ray';
    if (!scene.textures.exists(rayKey)) {
      const rtex = scene.textures.createCanvas(rayKey, 128, 520);
      const rctx = rtex.getContext();
      const rg = rctx.createLinearGradient(0, 0, 0, 520);
      rg.addColorStop(0, 'rgba(242, 238, 200, 0.24)');
      rg.addColorStop(0.55, 'rgba(182, 230, 232, 0.10)');
      rg.addColorStop(1, 'rgba(182, 230, 232, 0)');
      rctx.fillStyle = rg;
      rctx.beginPath();
      rctx.moveTo(16, 0);
      rctx.lineTo(74, 0);
      rctx.lineTo(126, 520);
      rctx.lineTo(38, 520);
      rctx.closePath();
      rctx.fill();
      rtex.refresh();
    }
    for (let i = 0; i < 6; i++) {
      const rx = 180 + i * 420;
      const strip = scene.add.image(rx, 40, rayKey)
        .setOrigin(0.5, 0)
        .setDisplaySize(130 + (i % 3) * 38, 680)
        .setAlpha(0.55)
        .setScrollFactor(0.22, 0.05)
        .setDepth(-22);
      causticStrips.push({ sprite: strip, baseX: rx, phase: i * 1.4 });
    }
  }

  // 中景层（2048x768 带透明，细节最丰富但对比低于前景地形）
  if (hasMid) {
    const midScale = pal.midScale ?? 0.52;
    const midH = Math.round(768 * midScale);
    midLayer = scene.add.tileSprite(-320, midAnchorY, worldW + 800, midH, midKey)
      .setOrigin(0, 0)
      .setTileScale(midScale, midScale)
      .setScrollFactor(0.30, midScrollY)
      .setDepth(-20);
  } else {
    console.warn(`[terrainRenderer] Missing midground texture: ${midKey}`);
  }

  // 少量主题相关飘落物（随世界高度铺开，确保高塔与深窟也有氛围粒子）
  const pMaxY = Math.max(320, worldH - 420);
  if (theme === 'meadow') {
    for (let idx = 0; idx < 3; idx++) {
      leafEmitters.push(
        scene.add.particles(0, 0, `meadow-leaf-${idx}`, {
          x: { min: 40, max: worldW - 40 },
          y: { min: 140, max: pMaxY },
          lifespan: 7200,
          speedX: { min: 14, max: 34 },
          speedY: { min: 16, max: 34 },
          rotate: { min: -45, max: 180 },
          scale: { start: 0.38, end: 0.28 },
          alpha: { start: 0.72, end: 0 },
          frequency: 2800 + idx * 850,
          quantity: 1,
        }).setDepth(-6)
      );
    }
  } else if (theme === 'ice') {
    scene.add.particles(0, 0, 'snow-flake', {
      x: { min: 0, max: worldW },
      y: { min: 80, max: pMaxY },
      lifespan: 8200,
      speedX: { min: -22, max: -6 },
      speedY: { min: 20, max: 44 },
      scale: { start: 0.30, end: 0.16 },
      alpha: { start: 0.72, end: 0 },
      frequency: 520,
      quantity: 1,
    }).setDepth(-6);
  } else if (theme === 'underwater') {
    scene.add.particles(0, 0, 'bubble-particle', {
      x: { min: 40, max: worldW - 40 },
      y: { min: Math.max(240, worldH - 460), max: worldH - 120 },
      lifespan: 6800,
      speedX: { min: -8, max: 8 },
      speedY: { min: -38, max: -18 },
      scale: { start: 0.32, end: 0.14 },
      alpha: { start: 0.56, end: 0 },
      frequency: 640,
      quantity: 1,
    }).setDepth(-6);
  } else if (theme === 'volcano') {
    scene.add.particles(0, 0, 'volcano-ash', {
      x: { min: 0, max: worldW },
      y: { min: 140, max: pMaxY },
      lifespan: 7600,
      speedX: { min: -12, max: 16 },
      speedY: { min: 12, max: 28 },
      scale: { start: 0.32, end: 0.16 },
      alpha: { start: 0.48, end: 0 },
      frequency: 720,
      quantity: 1,
    }).setDepth(-6);
    scene.add.particles(0, 0, 'volcano-ember', {
      x: { min: 0, max: worldW },
      y: { min: Math.max(240, worldH - 420), max: worldH - 120 },
      lifespan: 5200,
      speedX: { min: -10, max: 12 },
      speedY: { min: -34, max: -16 },
      scale: { start: 0.28, end: 0.08 },
      alpha: { start: 0.62, end: 0 },
      frequency: 1100,
      quantity: 1,
    }).setDepth(-6);
  } else if (theme === 'moon') {
    scene.add.particles(0, 0, 'moon-mote', {
      x: { min: 40, max: worldW - 40 },
      y: { min: 160, max: worldH - 220 },
      lifespan: 7500,
      speedX: { min: -6, max: 6 },
      speedY: { min: -10, max: -2 },
      scale: { start: 0.26, end: 0.10 },
      alpha: { start: 0.42, end: 0 },
      frequency: 1150,
      quantity: 1,
    }).setDepth(-6);
  } else if (theme === 'sky') {
    scene.add.particles(0, 0, 'sky-petal', {
      x: { min: 40, max: worldW - 40 },
      y: { min: 140, max: pMaxY },
      lifespan: 7800,
      speedX: { min: 14, max: 32 },
      speedY: { min: 8, max: 22 },
      rotate: { min: -35, max: 140 },
      scale: { start: 0.36, end: 0.24 },
      alpha: { start: 0.68, end: 0 },
      frequency: 1350,
      quantity: 1,
    }).setDepth(-6);
  }

  // 坑底与世界底部的柔暗深渊过渡（确保坑底不生硬露背景，4.4 节）
  const abyssKey = `${theme}-abyss-fog`;
  if (!scene.textures.exists(abyssKey)) {
    const atex = scene.textures.createCanvas(abyssKey, 32, 280);
    const actx = atex.getContext();
    const ag = actx.createLinearGradient(0, 0, 0, 280);
    ag.addColorStop(0, pal.abyssTop || 'rgba(30,24,38,0)');
    ag.addColorStop(0.55, hexToRgba(pal.terrainShadow, 0.22));
    ag.addColorStop(1, pal.abyssBottom || 'rgba(24,18,30,0.72)');
    actx.fillStyle = ag;
    actx.fillRect(0, 0, 32, 280);
    atex.refresh();
  }
  scene.add.image(worldW * 0.5, worldH + 20, abyssKey)
    .setOrigin(0.5, 1)
    .setDisplaySize(worldW + 400, 280)
    .setDepth(3.6);

  // 前景电影感视差剪影层（scrollFactor 1.16，柔和低透明虚化边缘，极大增强纵深感）
  const fgKey = `${theme}-fg-silhouette`;
  if (!scene.textures.exists(fgKey)) {
    const ftex = scene.textures.createCanvas(fgKey, 512, 132);
    const fctx = ftex.getContext();
    fctx.fillStyle = hexToRgba(pal.terrainOutline || '#261C1E', 0.24);
    if (theme === 'meadow' || theme === 'sky') {
      // 柔和弯折前景草叶/枝条剪影
      for (let i = 0; i < 14; i++) {
        const bx = 18 + i * 36 + (i % 3) * 7;
        const bh = 38 + (i % 4) * 18;
        fctx.beginPath();
        fctx.moveTo(bx - 10, 132);
        fctx.quadraticCurveTo(bx - 14 + (i % 2) * 26, 132 - bh * 0.7, bx + (i % 2 === 0 ? 12 : -10), 132 - bh);
        fctx.quadraticCurveTo(bx + 6, 132 - bh * 0.45, bx + 12, 132);
        fctx.closePath();
        fctx.fill();
      }
    } else if (theme === 'ice') {
      for (let i = 0; i < 9; i++) {
        const bx = 24 + i * 56;
        const bh = 36 + (i % 3) * 22;
        fctx.beginPath();
        fctx.moveTo(bx - 18, 132);
        fctx.lineTo(bx - 2, 132 - bh);
        fctx.lineTo(bx + 18, 132);
        fctx.closePath();
        fctx.fill();
      }
    } else if (theme === 'underwater') {
      for (let i = 0; i < 8; i++) {
        const bx = 30 + i * 64;
        fctx.beginPath();
        fctx.moveTo(bx - 10, 132);
        fctx.bezierCurveTo(bx - 26, 95, bx + 22, 68, bx - 4, 28 + (i % 3) * 16);
        fctx.bezierCurveTo(bx + 14, 70, bx - 6, 98, bx + 12, 132);
        fctx.closePath();
        fctx.fill();
      }
    } else {
      for (let i = 0; i < 10; i++) {
        const bx = 22 + i * 50;
        const bh = 34 + (i % 4) * 16;
        fctx.beginPath();
        fctx.moveTo(bx - 22, 132);
        fctx.lineTo(bx - 8, 132 - bh * 0.85);
        fctx.lineTo(bx + 6, 132 - bh);
        fctx.lineTo(bx + 24, 132);
        fctx.closePath();
        fctx.fill();
      }
    }
    ftex.refresh();
  }
  scene.add.tileSprite(-320, worldH + 26, worldW + 960, 132, fgKey)
    .setOrigin(0, 1)
    .setScrollFactor(1.16, 1.0)
    .setDepth(24);

  // 左上暖阳/主题氛围光晕（给整张画面统一色温，柔化前景与背景融合）
  const sunKey = `${theme}-atmo-wash`;
  if (!scene.textures.exists(sunKey)) {
    const stex = scene.textures.createCanvas(sunKey, 256, 256);
    const sctx = stex.getContext();
    const g = sctx.createRadialGradient(28, 22, 10, 48, 42, 240);
    const glowCol = theme === 'volcano'
      ? 'rgba(255, 165, 92, 0.16)'
      : theme === 'moon'
        ? 'rgba(182, 196, 255, 0.13)'
        : theme === 'underwater'
          ? 'rgba(186, 242, 244, 0.16)'
          : 'rgba(255, 244, 206, 0.18)';
    g.addColorStop(0, glowCol);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    sctx.fillStyle = g;
    sctx.fillRect(0, 0, 256, 256);
    stex.refresh();
  }
  scene.add.image(0, 0, sunKey)
    .setOrigin(0, 0)
    .setDisplaySize(1400, 900)
    .setScrollFactor(0)
    .setDepth(24.5);

  return { farLayer, midLayer, driftClouds, leafEmitters, causticStrips };
}

/**
 * 绘制分块合并轮廓多边形（2 倍有色外描边 + 单路径世界对齐主体贴图 + 冷色侧影）
 */
function renderMergedPolyLayer(scene, level, theme, pal, bodyImg, capImg, opts) {
  const {
    keyPrefix,
    polys,
    boxes,
    exposedSpans,
    topOriginY,
    bottomY,
    capScale,
    capSurfaceOffset,
    bodyScale,
    depth,
    depthGradStartY,
    isCeiling,
  } = opts;

  if (!polys.length) return;
  const worldW = level.worldWidth;
  const chunkW = 1024;
  const chunkH = 1024;
  const scale = level.worldHeight > 1200 || worldW > 4600 ? 1.25 : 1.5;
  const startWorldX = -40;
  const endWorldX = worldW + 40;

  // 预计算多边形包围盒，双向 X×Y 分块跳过空白区域，兼顾超高地图与移动端显存上限
  const polyBounds = polys.map((poly) => {
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const v of poly) {
      if (v.x < minX) minX = v.x;
      if (v.x > maxX) maxX = v.x;
      if (v.y < minY) minY = v.y;
      if (v.y > maxY) maxY = v.y;
    }
    return { minX, maxX, minY, maxY };
  });

  for (let cy0 = topOriginY, rowIdx = 0; cy0 < bottomY; cy0 += chunkH, rowIdx++) {
    const ch = Math.min(chunkH, bottomY - cy0);
    for (let cx0 = startWorldX, colIdx = 0; cx0 < endWorldX; cx0 += chunkW, colIdx++) {
      const cw = Math.min(chunkW, endWorldX - cx0);
      const touchesChunk = polyBounds.some(
        (b) => b.maxX >= cx0 - 24 && b.minX <= cx0 + cw + 24 && b.maxY >= cy0 - 36 && b.minY <= cy0 + ch + 36
      );
      if (!touchesChunk) continue;

      const key = `${keyPrefix}-${theme}-${level.id}-${colIdx}-${rowIdx}`;
      if (!scene.textures.exists(key)) {
        const tex = scene.textures.createCanvas(key, Math.ceil(cw * scale), Math.ceil(ch * scale));
        const ctx = tex.getContext();
        ctx.save();
        ctx.scale(scale, scale);
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';

        // 第一遍：按 2 倍线宽描边全部连通多边形
        ctx.strokeStyle = pal.terrainOutline;
        ctx.lineWidth = 4.4;
        for (const poly of polys) {
          ctx.beginPath();
          addPolyToPath(ctx, poly, cx0, cy0);
          ctx.stroke();
        }

        // 第二遍：单一路径世界对齐厚涂贴图填充
        ctx.save();
        ctx.beginPath();
        for (const poly of polys) {
          addPolyToPath(ctx, poly, cx0, cy0);
        }
        ctx.clip();

        const tileW = bodyImg.width * bodyScale;
        const tileH = bodyImg.height * bodyScale;
        const firstTX = Math.floor(cx0 / tileW) * tileW;
        const firstTY = Math.floor(cy0 / tileH) * tileH;
        for (let ty = firstTY; ty < cy0 + ch + tileH; ty += tileH) {
          for (let tx = firstTX; tx < cx0 + cw + tileW; tx += tileW) {
            ctx.drawImage(bodyImg, tx - cx0, ty - cy0, tileW, tileH);
          }
        }

        if (isCeiling) {
          const gradH = Math.max(20, Math.min(260, bottomY - topOriginY));
          const cg = ctx.createLinearGradient(0, topOriginY - cy0, 0, topOriginY - cy0 + gradH);
          cg.addColorStop(0, hexToRgba(pal.terrainShadow, 0.52));
          cg.addColorStop(0.75, hexToRgba(pal.terrainShadow, 0.14));
          cg.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = cg;
          ctx.fillRect(0, 0, cw, ch);
        } else if (bottomY > depthGradStartY) {
          const depthGrad = ctx.createLinearGradient(0, depthGradStartY - cy0, 0, bottomY - cy0);
          depthGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
          depthGrad.addColorStop(0.45, hexToRgba(pal.terrainShadow, 0.24));
          depthGrad.addColorStop(0.85, hexToRgba(pal.terrainShadow, 0.56));
          depthGrad.addColorStop(1, hexToRgba(pal.terrainBounce, 0.34));
          ctx.fillStyle = depthGrad;
          ctx.fillRect(0, 0, cw, ch);
        }

        // 垂直崖壁左右两侧柔和冷暖侧影与倒角过渡（消除“切豆腐块”90°生硬直边）
        for (const b of boxes) {
          const leftEdge = b.x0 - cx0;
          if (leftEdge >= -22 && leftEdge <= cw + 22) {
            let exposedStartL = isCeiling ? topOriginY : b.y0;
            let exposedEndL = isCeiling ? b.y1 : bottomY;
            for (const ob of boxes) {
              if (ob === b) continue;
              if (Math.abs(ob.x1 - b.x0) <= 2) {
                if (!isCeiling && ob.y0 < exposedEndL) exposedEndL = Math.max(b.y0, ob.y0);
                if (isCeiling && ob.y1 > exposedStartL) exposedStartL = Math.min(b.y1, ob.y1);
              }
            }
            if (exposedEndL > exposedStartL + 4) {
              const leftG = ctx.createLinearGradient(leftEdge, 0, leftEdge + 18, 0);
              leftG.addColorStop(0, hexToRgba(pal.stoneHighlight || '#FFF3D6', 0.24));
              leftG.addColorStop(1, 'rgba(0, 0, 0, 0)');
              ctx.fillStyle = leftG;
              ctx.fillRect(leftEdge, exposedStartL - cy0, 18, exposedEndL - exposedStartL);
            }
          }

          const rightEdge = b.x1 - cx0;
          if (rightEdge >= -22 && rightEdge <= cw + 22) {
            let exposedStart = isCeiling ? topOriginY : b.y0;
            let exposedEnd = isCeiling ? b.y1 : bottomY;
            for (const ob of boxes) {
              if (ob === b) continue;
              if (Math.abs(ob.x0 - b.x1) <= 2) {
                if (!isCeiling && ob.y0 < exposedEnd) exposedEnd = Math.max(b.y0, ob.y0);
                if (isCeiling && ob.y1 > exposedStart) exposedStart = Math.min(b.y1, ob.y1);
              }
            }
            if (exposedEnd > exposedStart + 4) {
              const sideG = ctx.createLinearGradient(rightEdge - 22, 0, rightEdge, 0);
              sideG.addColorStop(0, 'rgba(0, 0, 0, 0)');
              sideG.addColorStop(0.65, hexToRgba(pal.terrainShadow, 0.22));
              sideG.addColorStop(1, hexToRgba(pal.terrainShadow, 0.44));
              ctx.fillStyle = sideG;
              ctx.fillRect(rightEdge - 22, exposedStart - cy0, 22, exposedEnd - exposedStart);
            }
          }
        }

        // 表皮下方轻微接触阴影
        if (!isCeiling) {
          for (const span of exposedSpans) {
            if (span.x1 < cx0 - 20 || span.x0 > cx0 + cw + 20) continue;
            if (Math.max(span.y0, span.y1) < cy0 - 28 || Math.min(span.y0, span.y1) > cy0 + ch + 28) continue;
            ctx.save();
            const dx = span.x1 - span.x0;
            const dy = span.y1 - span.y0;
            const len = Math.hypot(dx, dy);
            const angle = Math.atan2(dy, dx);
            ctx.translate(span.x0 - cx0, span.y0 - cy0);
            ctx.rotate(angle);
            const shadowG = ctx.createLinearGradient(0, 0, 0, 24);
            shadowG.addColorStop(0, hexToRgba(pal.terrainShadow, 0.34));
            shadowG.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = shadowG;
            ctx.fillRect(-4, 0, len + 8, 24);
            ctx.restore();
          }
        }
        ctx.restore();

        // 第三遍：沿裸露上沿连续铺设地形表皮条带
        if (!isCeiling && capImg) {
          for (const span of exposedSpans) {
            if (span.x1 < cx0 - 40 || span.x0 > cx0 + cw + 40) continue;
            if (Math.max(span.y0, span.y1) < cy0 - 60 || Math.min(span.y0, span.y1) > cy0 + ch + 60) continue;
            const dx = span.x1 - span.x0;
            const dy = span.y1 - span.y0;
            const len = Math.hypot(dx, dy);
            const angle = Math.atan2(dy, dx);
            const clipPad = span.isSlope ? 2.5 : 0.5;

            ctx.save();
            ctx.beginPath();
            ctx.rect(span.x0 - cx0 - clipPad, 0, span.x1 - span.x0 + clipPad * 2, ch);
            ctx.clip();
            ctx.translate(span.x0 - cx0, span.y0 - cy0);
            ctx.rotate(angle);
            tileHorizontalStrip(
              ctx,
              capImg,
              -5,
              -capSurfaceOffset,
              len + 10,
              capScale,
              span.x0
            );
            ctx.restore();
          }
        }

        ctx.restore();
        tex.refresh();
      }

      scene.add.image(cx0 + cw * 0.5, cy0 + ch * 0.5, key)
        .setDisplaySize(cw, ch)
        .setDepth(depth);
    }
  }
}

/**
 * 通用合并轮廓地形渲染器（全部 6 个主题共用）
 * @returns {{ tufts: Array }} 草原微风摆动草簇数据（其它主题为空数组）
 */
export function renderThemeMergedTerrain(scene, level) {
  const theme = level.theme || 'meadow';
  const pal = getThemePalette(theme);
  const bodyImg = scene.textures.get(`${theme}-terrain-body`)?.getSourceImage();
  const capImg = scene.textures.get(`${theme}-terrain-cap`)?.getSourceImage();

  if (!bodyImg || !capImg) {
    console.warn(`[terrainRenderer] Missing terrain textures for theme "${theme}"`);
    return { tufts: [] };
  }

  const worldH = level.worldHeight;
  const extendBottomY = worldH + 140;
  const extendTopY = -80;
  const capScale = pal.capScale ?? 0.52;
  const capSurfaceOffset = Math.round((pal.capSurfaceOffsetPx ?? 46) * capScale);
  const bodyScale = pal.bodyScale ?? 0.66;
  const capKinds = new Set(pal.capKinds || ['grass']);

  // 过滤左右世界边界隐形高墙
  const visiblePlats = (level.platforms || []).filter(
    (p) => !/wall_(left|right|l|r)$/.test(p.id)
  );
  const slopes = level.slopes || [];

  const boxes = visiblePlats.map((p) => ({
    p,
    x0: p.x - p.w * 0.5,
    x1: p.x + p.w * 0.5,
    y0: p.y - p.h * 0.5,
    y1: p.y + p.h * 0.5,
    group: null, // 'ground' | 'ceiling' | 'float'
  }));

  const touches = (a, b) =>
    a.x0 <= b.x1 + 2 && a.x1 >= b.x0 - 2 && a.y0 <= b.y1 + 2 && a.y1 >= b.y0 - 2;

  // 1a. 从世界顶边连通识别天花板岩层（显式 floating/grounded 优先）
  const ceilQueue = [];
  for (const b of boxes) {
    if (b.p.floating) continue;
    if (b.y0 <= 12 && !b.p.id.includes('gate_roof')) {
      b.group = 'ceiling';
      ceilQueue.push(b);
    }
  }
  while (ceilQueue.length) {
    const cur = ceilQueue.shift();
    for (const other of boxes) {
      if (!other.group && !other.p.floating && touches(cur, other)) {
        other.group = 'ceiling';
        ceilQueue.push(other);
      }
    }
  }

  // 1b. 从世界底边连通识别贴地主体地形
  const groundQueue = [];
  for (const b of boxes) {
    if (b.p.floating) continue;
    if (!b.group && (b.p.grounded || b.y1 >= worldH - 220)) {
      b.group = 'ground';
      groundQueue.push(b);
    }
  }
  while (groundQueue.length) {
    const cur = groundQueue.shift();
    for (const other of boxes) {
      if (!other.group && !other.p.floating && touches(cur, other)) {
        other.group = 'ground';
        groundQueue.push(other);
      }
    }
  }

  const groundBoxes = boxes.filter((b) => b.group === 'ground');
  const ceilingBoxes = boxes.filter((b) => b.group === 'ceiling');
  const floatingBoxes = boxes.filter((b) => !b.group);

  // 构造地面多边形（贴地主体向下延伸出屏底）
  const groundPolys = [];
  for (const b of groundBoxes) {
    groundPolys.push([
      { x: b.x0, y: b.y0 },
      { x: b.x1, y: b.y0 },
      { x: b.x1, y: extendBottomY },
      { x: b.x0, y: extendBottomY },
    ]);
  }
  for (const s of slopes) {
    groundPolys.push(ensureClockwise(s.verts));
  }

  // 构造天花板多边形（贴顶主体向上延伸出屏顶）
  const ceilPolys = [];
  for (const b of ceilingBoxes) {
    ceilPolys.push([
      { x: b.x0, y: extendTopY },
      { x: b.x1, y: extendTopY },
      { x: b.x1, y: b.y1 },
      { x: b.x0, y: b.y1 },
    ]);
  }

  // 计算裸露地面上沿表皮线段（扣除被其他平台或斜坡压住的区间）
  const exposedSpans = [];
  for (const b of groundBoxes) {
    if (b.p.id.includes('lava_bed')) continue;
    const isCapKind = capKinds.has(b.p.kind) || theme !== 'meadow';
    if (!isCapKind) continue;

    const blockers = [];
    for (const ob of groundBoxes) {
      if (ob === b) continue;
      if (ob.y1 >= b.y0 - 4 && ob.y0 < b.y0 - 2) {
        blockers.push([ob.x0, ob.x1]);
      }
    }
    for (const s of slopes) {
      const sMinX = Math.min(...s.verts.map((v) => v.x));
      const sMaxX = Math.max(...s.verts.map((v) => v.x));
      const sMaxY = Math.max(...s.verts.map((v) => v.y));
      const sMinY = Math.min(...s.verts.map((v) => v.y));
      if (sMaxY >= b.y0 - 4 && sMinY < b.y0 - 2) {
        blockers.push([sMinX, sMaxX]);
      }
    }
    for (const [sx0, sx1] of subtractIntervals(b.x0, b.x1, blockers)) {
      exposedSpans.push({ x0: sx0, y0: b.y0, x1: sx1, y1: b.y0, isSlope: false });
    }
  }
  for (const s of slopes) {
    const edges = [
      [s.verts[0], s.verts[1]],
      [s.verts[1], s.verts[2]],
      [s.verts[2], s.verts[0]],
    ];
    const diag = edges.find(([a, b]) => Math.abs(a.x - b.x) > 1 && Math.abs(a.y - b.y) > 1);
    if (diag) {
      const [lPt, rPt] = diag[0].x <= diag[1].x ? [diag[0], diag[1]] : [diag[1], diag[0]];
      exposedSpans.push({ x0: lPt.x, y0: lPt.y, x1: rPt.x, y1: rPt.y, isSlope: true });
    }
  }

  // 渲染合并地面（自适应最高地形顶边，避免超高爬塔顶层被裁切）
  const minGroundY = groundPolys.length
    ? Math.min(...groundPolys.flatMap((poly) => poly.map((v) => v.y)))
    : 260;
  const dynamicTopOriginY = Math.min(260, Math.floor(minGroundY - 64));
  renderMergedPolyLayer(scene, level, theme, pal, bodyImg, capImg, {
    keyPrefix: 'merged-ground',
    polys: groundPolys,
    boxes: groundBoxes,
    exposedSpans,
    topOriginY: dynamicTopOriginY,
    bottomY: extendBottomY,
    capScale,
    capSurfaceOffset,
    bodyScale,
    depth: 2,
    depthGradStartY: Math.max(540, worldH - 360),
    isCeiling: false,
  });

  // 渲染合并天花板（浅海等洞窟顶）
  if (ceilPolys.length) {
    const maxCeilY = Math.max(...ceilingBoxes.map((b) => b.y1)) + 24;
    renderMergedPolyLayer(scene, level, theme, pal, bodyImg, null, {
      keyPrefix: 'merged-ceil',
      polys: ceilPolys,
      boxes: ceilingBoxes,
      exposedSpans: [],
      topOriginY: extendTopY,
      bottomY: Math.max(200, maxCeilY),
      capScale,
      capSurfaceOffset,
      bodyScale,
      depth: 2.1,
      depthGradStartY: 0,
      isCeiling: true,
    });
  }

  // 渲染浮空平台（岩石收尖底部 + 根须/冰棱/藤蔓 + 表皮）与门框顶石
  for (const b of floatingBoxes) {
    const p = b.p;
    const isFloatingLedge = p.h <= 64;
    const key = `float-${theme}-${level.id}-${p.id}`;
    const padX = 14;
    const padTop = isFloatingLedge ? capSurfaceOffset + 6 : 10;
    const underH = isFloatingLedge ? 44 : 10;
    const logicalW = p.w + padX * 2;
    const logicalH = p.h + padTop + underH;
    const s2 = 2;

    if (!scene.textures.exists(key)) {
      const tex = scene.textures.createCanvas(key, Math.ceil(logicalW * s2), Math.ceil(logicalH * s2));
      const ctx = tex.getContext();
      ctx.save();
      ctx.scale(s2, s2);
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';

      if (isFloatingLedge) {
        const drawIslandPath = () => {
          ctx.beginPath();
          ctx.moveTo(padX, padTop);
          ctx.lineTo(padX + p.w, padTop);
          ctx.lineTo(padX + p.w, padTop + p.h * 0.8);
          ctx.lineTo(padX + p.w * 0.84, padTop + p.h + 20);
          ctx.lineTo(padX + p.w * 0.62, padTop + p.h + 14);
          ctx.lineTo(padX + p.w * 0.46, padTop + p.h + 34);
          ctx.lineTo(padX + p.w * 0.28, padTop + p.h + 16);
          ctx.lineTo(padX + p.w * 0.12, padTop + p.h + 22);
          ctx.lineTo(padX, padTop + p.h * 0.82);
          ctx.closePath();
        };

        // 主题挂坠细节（根须 / 冰棱 / 海藻 / 藤蔓）
        ctx.strokeStyle = pal.floatRoot || pal.terrainOutline;
        ctx.lineWidth = theme === 'ice' ? 3.0 : 2.2;
        for (const rx of [0.24, 0.48, 0.72]) {
          const sx = padX + p.w * rx;
          const sy = padTop + p.h + 14;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          if (theme === 'ice') {
            ctx.lineTo(sx, sy + 22);
          } else {
            ctx.quadraticCurveTo(sx - 5, sy + 12, sx + 3, sy + 24);
          }
          ctx.stroke();
        }

        drawIslandPath();
        ctx.lineWidth = 4.2;
        ctx.strokeStyle = pal.terrainOutline;
        ctx.stroke();

        ctx.save();
        drawIslandPath();
        ctx.clip();
        ctx.drawImage(bodyImg, padX - 10, padTop - 6, p.w + 20, p.h + underH + 10);
        const ug = ctx.createLinearGradient(0, padTop + p.h * 0.5, 0, padTop + p.h + underH);
        ug.addColorStop(0, 'rgba(0,0,0,0)');
        ug.addColorStop(1, hexToRgba(pal.terrainShadow, 0.52));
        ctx.fillStyle = ug;
        ctx.fillRect(0, padTop, logicalW, p.h + underH);
        ctx.restore();

        // 浮岛顶部铺设同主题表皮
        ctx.save();
        ctx.beginPath();
        ctx.rect(padX - 2, 0, p.w + 4, logicalH);
        ctx.clip();
        tileHorizontalStrip(
          ctx,
          capImg,
          padX - 2,
          padTop - capSurfaceOffset,
          p.w + 4,
          capScale,
          p.x
        );
        ctx.restore();
      } else {
        // 门框上方古朴石砌门梁
        drawRoundedPath(ctx, padX, padTop, p.w, p.h, 6);
        ctx.lineWidth = 4.0;
        ctx.strokeStyle = pal.stoneOutline;
        ctx.stroke();

        ctx.save();
        drawRoundedPath(ctx, padX, padTop, p.w, p.h, 6);
        ctx.clip();
        ctx.fillStyle = pal.stoneBase;
        ctx.fillRect(padX, padTop, p.w, p.h);
        ctx.globalAlpha = 0.28;
        ctx.drawImage(bodyImg, padX, padTop, p.w, p.h);
        ctx.globalAlpha = 1;
        ctx.fillStyle = hexToRgba(pal.stoneShadow, 0.65);
        ctx.fillRect(padX + p.w - 14, padTop, 14, p.h);
        ctx.fillRect(padX, padTop + p.h - 14, p.w, 14);
        ctx.fillStyle = hexToRgba(pal.stoneHighlight, 0.58);
        ctx.fillRect(padX, padTop, p.w, 7);
        ctx.fillRect(padX, padTop, 6, p.h - 12);
        ctx.strokeStyle = hexToRgba(pal.stoneOutline, 0.5);
        ctx.lineWidth = 1.8;
        for (let sy = padTop + 44; sy < padTop + p.h - 10; sy += 44) {
          ctx.beginPath();
          ctx.moveTo(padX, sy);
          ctx.lineTo(padX + p.w, sy);
          ctx.stroke();
        }
        ctx.restore();
      }

      ctx.restore();
      tex.refresh();
    }

    const offsetY = (underH - padTop) * 0.5;
    scene.add.image(p.x, p.y + offsetY, key)
      .setDisplaySize(logicalW, logicalH)
      .setDepth(2.2);
  }

  // 草原专属：轻量微风摆动草簇与小野花（60fps 低开销）
  const tufts = theme === 'meadow' ? _spawnMeadowSwayingGrass(scene, exposedSpans, pal) : [];
  return { tufts };
}

function _spawnMeadowSwayingGrass(scene, spans, pal) {
  const tuftKeys = ['meadow-tuft-0', 'meadow-tuft-1', 'meadow-tuft-2'];
  tuftKeys.forEach((key, variant) => {
    if (scene.textures.exists(key)) return;
    const tex = scene.textures.createCanvas(key, 64, 48);
    const ctx = tex.getContext();
    ctx.scale(2, 2);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const blades = [
      [12, 23, 8, 9, pal.grassBlades[2]],
      [15, 23, 14, 5, pal.grassBlades[0]],
      [18, 23, 21, 8, pal.grassBlades[1]],
      [21, 23, 25, 13, pal.grassBlades[0]],
    ];
    for (const [bx, by, tx, ty, col] of blades) {
      ctx.strokeStyle = pal.terrainOutline;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.quadraticCurveTo((bx + tx) * 0.5 - 1, (by + ty) * 0.5, tx, ty);
      ctx.stroke();

      ctx.strokeStyle = col;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.quadraticCurveTo((bx + tx) * 0.5 - 1, (by + ty) * 0.5, tx, ty);
      ctx.stroke();
    }
    if (variant > 0) {
      const fx = variant === 1 ? 14 : 21;
      const fy = variant === 1 ? 6 : 9;
      ctx.fillStyle = pal.wildflowers[variant % pal.wildflowers.length];
      ctx.beginPath();
      ctx.arc(fx, fy, 2.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 0.9;
      ctx.strokeStyle = pal.terrainOutline;
      ctx.stroke();
    }
    tex.refresh();
  });

  const rand = seededRand(104729);
  const tufts = [];
  for (const span of spans) {
    const len = Math.hypot(span.x1 - span.x0, span.y1 - span.y0);
    const count = Math.max(1, Math.floor(len / 92));
    const slopeAngle = Math.atan2(span.y1 - span.y0, span.x1 - span.x0);
    for (let i = 0; i < count; i++) {
      const t = (i + 0.35 + rand() * 0.3) / count;
      const x = span.x0 + (span.x1 - span.x0) * t;
      const y = span.y0 + (span.y1 - span.y0) * t + 2;
      const key = tuftKeys[Math.floor(rand() * tuftKeys.length)];
      const spr = scene.add.image(x, y, key)
        .setOrigin(0.5, 1)
        .setDisplaySize(26 + rand() * 8, 20 + rand() * 6)
        .setRotation(slopeAngle)
        .setDepth(2.5);
      tufts.push({
        sprite: spr,
        baseRot: slopeAngle,
        worldX: x,
        worldY: y,
        phase: rand() * Math.PI * 2,
        amp: 0.045 + rand() * 0.03,
      });
    }
  }
  return tufts;
}

/**
 * 在出生点右侧放置平涂手绘前进路牌
 */
export function decorateTerrainProps(scene, level) {
  const groundY = level.spawn.y + 20;
  scene.add.image(level.spawn.x + 76, groundY, 'deco-sign')
    .setDisplaySize(54, 64)
    .setDepth(2.7);
}
