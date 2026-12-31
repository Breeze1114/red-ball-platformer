import { TUNING } from '../config/tuning.js';
import {
  HERO_PALETTE,
  BALL_PALETTES,
  PROP_PALETTE,
  THEME_PALETTES,
  UI_PALETTE,
  hexToRgba,
} from './palette.js';
import { generateExtraTextures, addPainterlyGrain } from './extraTextures.js';

function makeHiResCanvas(scene, key, logicalW, logicalH, scale, drawFn) {
  if (scene.textures.exists(key)) return;
  const tex = scene.textures.createCanvas(
    key,
    Math.ceil(logicalW * scale),
    Math.ceil(logicalH * scale)
  );
  if (!tex) return;
  const ctx = tex.getContext();
  ctx.save();
  ctx.scale(scale, scale);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  drawFn(ctx, logicalW, logicalH);
  ctx.restore();
  tex.refresh();
}

function drawRoundedRectPath(ctx, x, y, w, h, r) {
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

function drawPairEmblem(ctx, icon, cx, cy, r, fillColor, strokeColor) {
  ctx.fillStyle = fillColor;
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  if (icon === 'diamond') {
    ctx.moveTo(cx, cy - r);
    ctx.lineTo(cx + r, cy);
    ctx.lineTo(cx, cy + r);
    ctx.lineTo(cx - r, cy);
    ctx.closePath();
  } else if (icon === 'circle') {
    ctx.arc(cx, cy, r * 0.85, 0, Math.PI * 2);
  } else {
    ctx.moveTo(cx, cy - r);
    ctx.lineTo(cx + r, cy + r * 0.8);
    ctx.lineTo(cx - r, cy + r * 0.8);
    ctx.closePath();
  }
  ctx.fill();
  ctx.stroke();
}

function drawHeartPath(ctx, cx, cy, s) {
  ctx.beginPath();
  ctx.moveTo(cx, cy + s * 0.78);
  ctx.bezierCurveTo(cx - s * 1.15, cy + s * 0.12, cx - s * 1.08, cy - s * 0.82, cx - s * 0.42, cy - s * 0.82);
  ctx.bezierCurveTo(cx - s * 0.12, cy - s * 0.82, cx, cy - s * 0.56, cx, cy - s * 0.44);
  ctx.bezierCurveTo(cx, cy - s * 0.56, cx + s * 0.12, cy - s * 0.82, cx + s * 0.42, cy - s * 0.82);
  ctx.bezierCurveTo(cx + s * 1.08, cy - s * 0.82, cx + s * 1.15, cy + s * 0.12, cx, cy + s * 0.78);
  ctx.closePath();
}

function drawStarPolygon(ctx, cx, cy, outerR, innerR) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

/**
 * 为大门生成平涂石木门纹理，并带有与开关配对的同色 + 同图标徽章
 */
export function ensureGateTexture(scene, key, w, h, pairIdx = 0, isOpen = false) {
  if (scene.textures.exists(key)) return key;
  const gPal = PROP_PALETTE.gate;
  const pair = PROP_PALETTE.switchGatePairs[pairIdx % PROP_PALETTE.switchGatePairs.length];
  makeHiResCanvas(scene, key, w, h, 2, (ctx) => {
    drawRoundedRectPath(ctx, 1.5, 1.5, w - 3, h - 3, 5);
    ctx.fillStyle = gPal.body;
    ctx.fill();

    // 右侧与底边一档硬边阴影
    ctx.save();
    drawRoundedRectPath(ctx, 1.5, 1.5, w - 3, h - 3, 5);
    ctx.clip();
    ctx.fillStyle = gPal.shadow;
    ctx.fillRect(w * 0.58, 0, w * 0.45, h);
    ctx.fillRect(0, h - 10, w, 12);
    // 左上窄受光边
    ctx.fillStyle = gPal.highlight;
    ctx.fillRect(2, 2, 4, h - 10);
    // 门板横向分缝
    ctx.strokeStyle = gPal.outline;
    ctx.lineWidth = 1.6;
    for (let y = 24; y < h - 16; y += 26) {
      ctx.beginPath();
      ctx.moveTo(3, y);
      ctx.lineTo(w - 3, y);
      ctx.stroke();
    }
    ctx.restore();

    // 与对应压力板配对的同色 + 同图标铭牌
    const badgeW = Math.max(20, w - 8);
    const badgeH = 28;
    const bx = (w - badgeW) * 0.5;
    const by = h * 0.5 - badgeH * 0.5;
    drawRoundedRectPath(ctx, bx, by, badgeW, badgeH, 4);
    ctx.fillStyle = isOpen ? pair.active : pair.fill;
    ctx.fill();
    ctx.save();
    drawRoundedRectPath(ctx, bx, by, badgeW, badgeH, 4);
    ctx.clip();
    ctx.fillStyle = isOpen ? pair.activeShadow : pair.shadow;
    ctx.fillRect(bx, by + badgeH * 0.62, badgeW, badgeH * 0.42);
    ctx.restore();
    drawRoundedRectPath(ctx, bx, by, badgeW, badgeH, 4);
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = pair.outline;
    ctx.stroke();

    drawPairEmblem(ctx, pair.icon, w * 0.5, h * 0.5, Math.min(7, badgeW * 0.3), pair.iconColor, pair.outline);

    drawRoundedRectPath(ctx, 1.5, 1.5, w - 3, h - 3, 5);
    ctx.lineWidth = 2;
    ctx.strokeStyle = gPal.outline;
    ctx.stroke();
  });
  return key;
}

/**
 * 为移动平台生成平涂贴图
 */
export function ensureMovingPlatformTexture(scene, key, w, h) {
  if (scene.textures.exists(key)) return key;
  const pal = PROP_PALETTE.movingPlatform;
  makeHiResCanvas(scene, key, w, h, 2, (ctx) => {
    drawRoundedRectPath(ctx, 1.5, 1.5, w - 3, h - 3, 6);
    ctx.fillStyle = pal.base;
    ctx.fill();

    ctx.save();
    drawRoundedRectPath(ctx, 1.5, 1.5, w - 3, h - 3, 6);
    ctx.clip();
    ctx.fillStyle = pal.shadow;
    ctx.fillRect(0, h * 0.56, w, h * 0.5);
    ctx.fillStyle = pal.highlight;
    ctx.fillRect(6, 2.5, w - 12, 3.5);
    ctx.restore();

    for (const rx of [11, w - 11]) {
      ctx.fillStyle = pal.rivet;
      ctx.beginPath();
      ctx.arc(rx, h * 0.5, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = pal.outline;
      ctx.stroke();
    }

    drawRoundedRectPath(ctx, 1.5, 1.5, w - 3, h - 3, 6);
    ctx.lineWidth = 2;
    ctx.strokeStyle = pal.outline;
    ctx.stroke();
  });
  return key;
}

export function ensureOneWayTexture(scene, key, w, h, theme = 'meadow') {
  if (scene.textures.exists(key)) return key;
  const palMap = {
    meadow: { base: '#C89252', shadow: '#9B6830', hi: '#E8BC84', outline: '#4A2C19' },
    ice: { base: '#B2DCE8', shadow: '#79AEC4', hi: '#E8F6FA', outline: '#31546A' },
    underwater: { base: '#6BA7AD', shadow: '#447982', hi: '#A6D6D9', outline: '#1E434D' },
    volcano: { base: '#7B675E', shadow: '#52433E', hi: '#B0988A', outline: '#2B1F1D' },
    moon: { base: '#9698B8', shadow: '#686A8C', hi: '#CBCDE4', outline: '#32344D' },
    sky: { base: '#E4CDA0', shadow: '#B89B67', hi: '#F7E9CB', outline: '#6A4F2C' },
  };
  const pal = palMap[theme] || palMap.meadow;
  makeHiResCanvas(scene, key, w, h, 2, (ctx) => {
    const r = Math.min(8, h * 0.48);
    drawRoundedRectPath(ctx, 1.5, 1.5, w - 3, h - 3, r);
    ctx.fillStyle = pal.base;
    ctx.fill();

    ctx.save();
    drawRoundedRectPath(ctx, 1.5, 1.5, w - 3, h - 3, r);
    ctx.clip();
    ctx.fillStyle = pal.hi;
    ctx.fillRect(4, 1.5, w - 8, Math.max(3, h * 0.28));
    ctx.fillStyle = pal.shadow;
    ctx.fillRect(0, h * 0.62, w, h * 0.42);
    // 虚线支撑刻槽提示“可从下向上跳穿”
    ctx.strokeStyle = hexToRgba(pal.hi, 0.72);
    ctx.lineWidth = 1.6;
    for (let x = 18; x < w - 18; x += 26) {
      ctx.beginPath();
      ctx.moveTo(x - 4, h * 0.62);
      ctx.lineTo(x, h * 0.34);
      ctx.lineTo(x + 4, h * 0.62);
      ctx.stroke();
    }
    ctx.restore();

    drawRoundedRectPath(ctx, 1.5, 1.5, w - 3, h - 3, r);
    ctx.lineWidth = 2;
    ctx.strokeStyle = pal.outline;
    ctx.stroke();
  });
  return key;
}

/**
 * 为易碎平台生成平涂贴图
 */
export function ensureCrumblePlatformTexture(scene, key, w, h, kind) {
  if (scene.textures.exists(key)) return key;
  const pal = PROP_PALETTE.crumble[kind] || PROP_PALETTE.crumble['ice-fragile'];
  makeHiResCanvas(scene, key, w, h, 2, (ctx) => {
    drawRoundedRectPath(ctx, 1.5, 1.5, w - 3, h - 3, 5);
    ctx.fillStyle = pal.base;
    ctx.fill();

    ctx.save();
    drawRoundedRectPath(ctx, 1.5, 1.5, w - 3, h - 3, 5);
    ctx.clip();
    ctx.fillStyle = pal.shadow;
    ctx.fillRect(0, h * 0.56, w, h * 0.5);
    ctx.fillStyle = pal.highlight;
    ctx.fillRect(4, 2.5, w - 8, 3.5);
    ctx.restore();

    ctx.strokeStyle = pal.crack;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(w * 0.28, 3);
    ctx.lineTo(w * 0.34, h * 0.55);
    ctx.lineTo(w * 0.25, h - 3);
    ctx.moveTo(w * 0.68, 3);
    ctx.lineTo(w * 0.62, h * 0.5);
    ctx.lineTo(w * 0.72, h - 3);
    ctx.stroke();

    drawRoundedRectPath(ctx, 1.5, 1.5, w - 3, h - 3, 5);
    ctx.lineWidth = 2;
    ctx.strokeStyle = pal.outline;
    ctx.stroke();
  });
  return key;
}

/**
 * 生成全游戏赛璐珞平涂角色、道具、粒子与手绘 UI 贴图（严格零渐变、统一左上受光与有色描边）
 */
export function generatePrototypeTextures(scene) {
  const R = TUNING.BALL_RADIUS;
  const ballBox = R * 2 + 8; // 48x48
  const cx = ballBox / 2;
  const cy = ballBox / 2;

  // =========================================================================
  // 1. 主角红球三层贴图（4.1 规范：哑光红平涂 + 滚动弧带 / 固定光照描边 / 独立表情层）
  // =========================================================================
  // ① 球体层（随 body.angle 旋转，含略深弧形色带以呈现滚动感）
  makeHiResCanvas(scene, 'hero-ball-body', ballBox, ballBox, 4, (ctx) => {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, R - 0.3, 0, Math.PI * 2);
    ctx.closePath();
    ctx.fillStyle = HERO_PALETTE.base;
    ctx.fill();
    ctx.clip();

    // 略深的弧形色带与柔和侧斑，滚动时方向清晰可见但绝不花哨
    ctx.strokeStyle = HERO_PALETTE.band;
    ctx.lineWidth = 6.2;
    ctx.beginPath();
    ctx.arc(cx + 12, cy, R * 1.18, Math.PI * 0.62, Math.PI * 1.38);
    ctx.stroke();

    ctx.fillStyle = HERO_PALETTE.band;
    ctx.beginPath();
    ctx.arc(cx + 10.5, cy - 3, 3.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  // ② 固定体积感厚涂光照、环境反射与柔和有色描边层（不旋转，融入厚涂水粉背景）
  makeHiResCanvas(scene, 'hero-ball-shade', ballBox, ballBox, 4, (ctx) => {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, R - 0.4, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();

    // 柔和球体体积明暗过渡（左上暖阳受光 → 右下冷紫暗部）
    const volG = ctx.createRadialGradient(cx - 7.5, cy - 8.5, 2.5, cx + 2, cy + 2, R * 1.18);
    volG.addColorStop(0, hexToRgba(HERO_PALETTE.highlight, 0.36));
    volG.addColorStop(0.45, 'rgba(0,0,0,0)');
    volG.addColorStop(0.82, hexToRgba(HERO_PALETTE.shadow, 0.62));
    volG.addColorStop(1, hexToRgba('#4E1B2B', 0.72));
    ctx.fillStyle = volG;
    ctx.fillRect(0, 0, ballBox, ballBox);

    // 微妙水粉笔触颗粒
    addPainterlyGrain(ctx, ballBox, ballBox, 1024, 34, 0.065);

    // 底部柔和环境反光（让球体与地面/天空产生光照交互，消除贴纸感）
    ctx.strokeStyle = hexToRgba('#FCE3C4', 0.28);
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(cx, cy, R - 2.4, Math.PI * 0.2, Math.PI * 0.72);
    ctx.stroke();

    // 左上方柔和手绘哑光高光
    ctx.save();
    ctx.translate(cx - 7.4, cy - 8.2);
    ctx.rotate(-0.68);
    ctx.fillStyle = hexToRgba(HERO_PALETTE.highlight, 0.64);
    ctx.beginPath();
    ctx.ellipse(0, 0, 5.8, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.restore();

    // 1.7px 柔和深红描边
    ctx.beginPath();
    ctx.arc(cx, cy, R - 0.5, 0, Math.PI * 2);
    ctx.lineWidth = 1.7;
    ctx.strokeStyle = hexToRgba(HERO_PALETTE.outline, 0.9);
    ctx.stroke();
  });

  // ②b 暗色关卡专用 1.5px 左上方向浅色轮廓光（使用时按主题色 setTint）
  makeHiResCanvas(scene, 'hero-ball-rim', ballBox, ballBox, 4, (ctx) => {
    ctx.beginPath();
    ctx.arc(cx, cy, R + 0.5, Math.PI * 0.92, Math.PI * 1.62, false);
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = UI_PALETTE.hudText;
    ctx.stroke();
  });

  // ③ 表情层（5 种状态：normal / blink / jump / hurt / happy，水灵大眼 + 粉嫩腮红）
  const drawBlush = (ctx, alpha = 0.52) => {
    ctx.fillStyle = hexToRgba('#FF9B8A', alpha);
    ctx.beginPath();
    ctx.ellipse(cx - 9.2, cy + 2.8, 3.1, 1.8, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 9.2, cy + 2.8, 3.1, 1.8, 0, 0, Math.PI * 2);
    ctx.fill();
  };

  makeHiResCanvas(scene, 'hero-ball-face-normal', ballBox, ballBox, 4, (ctx) => {
    drawBlush(ctx, 0.5);
    for (const ex of [cx - 5.2, cx + 5.2]) {
      ctx.fillStyle = HERO_PALETTE.eye;
      ctx.beginPath();
      ctx.ellipse(ex, cy - 1.5, 2.5, 3.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = HERO_PALETTE.eyeGlint;
      ctx.beginPath();
      ctx.arc(ex - 0.8, cy - 2.9, 1.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(ex + 0.7, cy + 0.1, 0.55, 0, Math.PI * 2);
      ctx.fill();
    }
    // 灵动小微笑
    ctx.strokeStyle = HERO_PALETTE.mouth;
    ctx.lineWidth = 1.75;
    ctx.beginPath();
    ctx.moveTo(cx - 3.0, cy + 4.0);
    ctx.quadraticCurveTo(cx, cy + 6.4, cx + 3.0, cy + 4.0);
    ctx.stroke();
  });

  makeHiResCanvas(scene, 'hero-ball-face-blink', ballBox, ballBox, 4, (ctx) => {
    drawBlush(ctx, 0.48);
    ctx.strokeStyle = HERO_PALETTE.eye;
    ctx.lineWidth = 2.0;
    for (const ex of [cx - 5.2, cx + 5.2]) {
      ctx.beginPath();
      ctx.moveTo(ex - 2.7, cy - 1.1);
      ctx.quadraticCurveTo(ex, cy + 0.2, ex + 2.7, cy - 1.1);
      ctx.stroke();
    }
    ctx.strokeStyle = HERO_PALETTE.mouth;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(cx - 2.8, cy + 4.1);
    ctx.quadraticCurveTo(cx, cy + 6.2, cx + 2.8, cy + 4.1);
    ctx.stroke();
  });

  makeHiResCanvas(scene, 'hero-ball-face-jump', ballBox, ballBox, 4, (ctx) => {
    drawBlush(ctx, 0.56);
    for (const ex of [cx - 5.3, cx + 5.3]) {
      ctx.fillStyle = HERO_PALETTE.eye;
      ctx.beginPath();
      ctx.ellipse(ex, cy - 2.1, 2.65, 4.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = HERO_PALETTE.eyeGlint;
      ctx.beginPath();
      ctx.arc(ex - 0.85, cy - 3.6, 1.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(ex + 0.75, cy - 0.2, 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = HERO_PALETTE.mouth;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 5.2, 2.4, 2.8, 0, 0, Math.PI * 2);
    ctx.fill();
  });

  makeHiResCanvas(scene, 'hero-ball-face-hurt', ballBox, ballBox, 4, (ctx) => {
    drawBlush(ctx, 0.25);
    ctx.strokeStyle = HERO_PALETTE.eye;
    ctx.lineWidth = 2.0;
    // 左眼 >
    ctx.beginPath();
    ctx.moveTo(cx - 7.4, cy - 3.8);
    ctx.lineTo(cx - 3.0, cy - 1.2);
    ctx.lineTo(cx - 7.4, cy + 1.4);
    // 右眼 <
    ctx.moveTo(cx + 7.4, cy - 3.8);
    ctx.lineTo(cx + 3.0, cy - 1.2);
    ctx.lineTo(cx + 7.4, cy + 1.4);
    ctx.stroke();

    // 皱嘴小波浪
    ctx.strokeStyle = HERO_PALETTE.mouth;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(cx - 4.0, cy + 5.6);
    ctx.quadraticCurveTo(cx - 2.0, cy + 3.8, cx, cy + 5.4);
    ctx.quadraticCurveTo(cx + 2.0, cy + 7.0, cx + 4.0, cy + 5.2);
    ctx.stroke();
  });

  makeHiResCanvas(scene, 'hero-ball-face-happy', ballBox, ballBox, 4, (ctx) => {
    drawBlush(ctx, 0.56);
    ctx.strokeStyle = HERO_PALETTE.eye;
    ctx.lineWidth = 2.0;
    for (const ex of [cx - 4.9, cx + 4.9]) {
      ctx.beginPath();
      ctx.moveTo(ex - 2.6, cy - 0.6);
      ctx.quadraticCurveTo(ex, cy - 3.8, ex + 2.6, cy - 0.6);
      ctx.stroke();
    }
    ctx.strokeStyle = HERO_PALETTE.mouth;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(cx - 3.8, cy + 3.8);
    ctx.quadraticCurveTo(cx, cy + 7.6, cx + 3.8, cy + 3.8);
    ctx.stroke();
  });

  // 1b. 地面软阴影（多层同心半透明冷色椭圆，零渐变）
  makeHiResCanvas(scene, 'ball-shadow', 52, 18, 4, (ctx, w, h) => {
    const layers = [
      [w * 0.48, h * 0.46, 0.11],
      [w * 0.36, h * 0.34, 0.17],
      [w * 0.24, h * 0.22, 0.22],
    ];
    for (const [rx, ry, a] of layers) {
      ctx.fillStyle = hexToRgba(HERO_PALETTE.groundShadow, a);
      ctx.beginPath();
      ctx.ellipse(w / 2, h / 2, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  // 1c. 气球形态三层贴图（轻盈莓粉 + 橡胶气球结与短飘带 + 柔亮弯月高光）
  const bPal = BALL_PALETTES.balloon;
  makeHiResCanvas(scene, 'balloon-ball-body', ballBox, ballBox, 4, (ctx) => {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, R - 0.3, 0, Math.PI * 2);
    ctx.closePath();
    ctx.fillStyle = bPal.base;
    ctx.fill();
    ctx.clip();

    // 轻柔的竖向弧条纹（滚动时方向清晰且富有气球质感）
    ctx.strokeStyle = bPal.band;
    ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.arc(cx + 13, cy, R * 1.18, Math.PI * 0.64, Math.PI * 1.36);
    ctx.stroke();

    ctx.strokeStyle = hexToRgba(bPal.highlight, 0.35);
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(cx - 12, cy, R * 1.15, -Math.PI * 0.34, Math.PI * 0.34);
    ctx.stroke();
    ctx.restore();
  });

  makeHiResCanvas(scene, 'balloon-ball-shade', ballBox, ballBox, 4, (ctx) => {
    // 底部可爱的小气球结与一截轻飘短绳（在主球体下方留出清晰剪影）
    ctx.strokeStyle = bPal.outline;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(cx, cy + R + 1);
    ctx.quadraticCurveTo(cx - 3.5, cy + R + 3.5, cx + 1.5, cy + R + 4.0);
    ctx.stroke();

    ctx.fillStyle = bPal.knot;
    ctx.strokeStyle = bPal.outline;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(cx - 3.8, cy + R + 2.6);
    ctx.lineTo(cx, cy + R - 1.2);
    ctx.lineTo(cx + 3.8, cy + R + 2.6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, R - 0.4, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();

    // 柔和半透明气球立体渐变 + 笔触肌理
    const bVol = ctx.createRadialGradient(cx - 7, cy - 8, 2, cx + 2, cy + 2, R * 1.15);
    bVol.addColorStop(0, hexToRgba(bPal.highlight, 0.48));
    bVol.addColorStop(0.5, 'rgba(0,0,0,0)');
    bVol.addColorStop(1, hexToRgba(bPal.shadow, 0.65));
    ctx.fillStyle = bVol;
    ctx.fillRect(0, 0, ballBox, ballBox);
    addPainterlyGrain(ctx, ballBox, ballBox, 2048, 26, 0.05);

    // 左上方大而通透的气球光泽弧 + 小圆点
    ctx.save();
    ctx.translate(cx - 7.8, cy - 8.4);
    ctx.rotate(-0.68);
    ctx.fillStyle = hexToRgba(bPal.highlight, 0.85);
    ctx.beginPath();
    ctx.ellipse(0, 0, 6.4, 3.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = hexToRgba(bPal.highlight, 0.8);
    ctx.beginPath();
    ctx.arc(cx - 12.2, cy - 2.6, 2.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.beginPath();
    ctx.arc(cx, cy, R - 0.5, 0, Math.PI * 2);
    ctx.lineWidth = 1.75;
    ctx.strokeStyle = bPal.outline;
    ctx.stroke();
  });

  // 1d. 铁球形态三层贴图（冷钢蓝灰 + 十字铆钉钢带 + 斜向金属高光 + 硬朗眉眼）
  const iPal = BALL_PALETTES.iron;
  makeHiResCanvas(scene, 'iron-ball-body', ballBox, ballBox, 4, (ctx) => {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, R - 0.3, 0, Math.PI * 2);
    ctx.closePath();
    ctx.fillStyle = iPal.base;
    ctx.fill();
    ctx.clip();

    // 纵向与横向铆钉钢带（滚动旋转一眼可辨）
    ctx.fillStyle = iPal.band;
    ctx.fillRect(cx - 4.2, cy - R, 8.4, R * 2);
    ctx.fillRect(cx - R, cy - 3.6, R * 2, 7.2);

    ctx.strokeStyle = iPal.outline;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(cx - 4.2, cy - R);
    ctx.lineTo(cx - 4.2, cy + R);
    ctx.moveTo(cx + 4.2, cy - R);
    ctx.lineTo(cx + 4.2, cy + R);
    ctx.moveTo(cx - R, cy - 3.6);
    ctx.lineTo(cx + R, cy - 3.6);
    ctx.moveTo(cx - R, cy + 3.6);
    ctx.lineTo(cx + R, cy + 3.6);
    ctx.stroke();

    // 四象限厚实钢铆钉
    for (const [rx, ry] of [
      [cx, cy - 11.5],
      [cx, cy + 11.5],
      [cx - 11.5, cy],
      [cx + 11.5, cy],
      [cx - 10, cy - 10],
      [cx + 10, cy - 10],
      [cx - 10, cy + 10],
      [cx + 10, cy + 10],
    ]) {
      ctx.fillStyle = iPal.rivetDark;
      ctx.beginPath();
      ctx.arc(rx + 0.4, ry + 0.4, 2.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = iPal.rivet;
      ctx.beginPath();
      ctx.arc(rx, ry, 1.7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  });

  makeHiResCanvas(scene, 'iron-ball-shade', ballBox, ballBox, 4, (ctx) => {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, R - 0.4, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();

    // 柔和金属拉丝立体体积光影 + 锻打微肌理
    const iVol = ctx.createRadialGradient(cx - 8, cy - 8, 2, cx + 2, cy + 3, R * 1.16);
    iVol.addColorStop(0, hexToRgba(iPal.highlight, 0.45));
    iVol.addColorStop(0.42, 'rgba(0,0,0,0)');
    iVol.addColorStop(0.84, hexToRgba(iPal.shadow, 0.72));
    iVol.addColorStop(1, hexToRgba('#1A202B', 0.84));
    ctx.fillStyle = iVol;
    ctx.fillRect(0, 0, ballBox, ballBox);
    addPainterlyGrain(ctx, ballBox, ballBox, 3072, 38, 0.075);

    // 左上方利落斜向金属拉丝高光
    ctx.save();
    ctx.translate(cx - 7.0, cy - 8.2);
    ctx.rotate(-0.72);
    ctx.fillStyle = hexToRgba(iPal.highlight, 0.65);
    drawRoundedRectPath(ctx, -6.2, -2.0, 12.4, 3.8, 1.8);
    ctx.fill();
    ctx.restore();
    ctx.restore();

    // 厚重深钢外描边
    ctx.beginPath();
    ctx.arc(cx, cy, R - 0.5, 0, Math.PI * 2);
    ctx.lineWidth = 2.3;
    ctx.strokeStyle = iPal.outline;
    ctx.stroke();
  });

  // 铁球专属坚毅表情（略压眉梢，显出“不怕刺”的沉稳感）
  makeHiResCanvas(scene, 'iron-ball-face-normal', ballBox, ballBox, 4, (ctx) => {
    for (const [ex, dir] of [
      [cx - 5.0, 1],
      [cx + 5.0, -1],
    ]) {
      ctx.fillStyle = UI_PALETTE.hudText;
      ctx.strokeStyle = iPal.outline;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.ellipse(ex, cy - 0.8, 2.5, 3.0, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = iPal.eye;
      ctx.beginPath();
      ctx.arc(ex + 0.3 * dir, cy - 0.5, 1.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = iPal.outline;
      ctx.lineWidth = 2.3;
      ctx.beginPath();
      ctx.moveTo(ex - 3.3 * dir, cy - 4.7);
      ctx.lineTo(ex + 3.0 * dir, cy - 3.0);
      ctx.stroke();
    }
  });

  makeHiResCanvas(scene, 'iron-ball-face-jump', ballBox, ballBox, 4, (ctx) => {
    for (const [ex, dir] of [
      [cx - 5.0, 1],
      [cx + 5.0, -1],
    ]) {
      ctx.fillStyle = UI_PALETTE.hudText;
      ctx.strokeStyle = iPal.outline;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.ellipse(ex, cy - 1.2, 2.6, 3.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = iPal.eye;
      ctx.beginPath();
      ctx.arc(ex + 0.3 * dir, cy - 1.0, 1.6, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = iPal.outline;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(ex - 3.4 * dir, cy - 5.4);
      ctx.lineTo(ex + 3.0 * dir, cy - 3.6);
      ctx.stroke();
    }
    ctx.strokeStyle = iPal.mouth;
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(cx - 3.2, cy + 5.0);
    ctx.lineTo(cx + 3.2, cy + 5.0);
    ctx.stroke();
  });

  // 1e. 球体形态图标（用于 HUD 切换槽与关卡内拾取能量球，统一精致造型）
  const drawMiniBallIcon = (ctx, type, bx, by, rad) => {
    const pal = BALL_PALETTES[type];
    if (type === 'balloon') {
      ctx.strokeStyle = pal.outline;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(bx, by + rad + 1);
      ctx.quadraticCurveTo(bx - 3.5, by + rad + 4.5, bx + 2.5, by + rad + 6.5);
      ctx.stroke();

      ctx.fillStyle = pal.knot;
      ctx.beginPath();
      ctx.moveTo(bx - 4, by + rad + 3);
      ctx.lineTo(bx, by + rad - 1);
      ctx.lineTo(bx + 4, by + rad + 3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    ctx.beginPath();
    ctx.arc(bx, by, rad, 0, Math.PI * 2);
    ctx.fillStyle = pal.base;
    ctx.fill();

    ctx.save();
    ctx.beginPath();
    ctx.arc(bx, by, rad, 0, Math.PI * 2);
    ctx.clip();
    if (type === 'iron') {
      ctx.fillStyle = pal.band;
      ctx.fillRect(bx - 3.2, by - rad, 6.4, rad * 2);
      ctx.fillRect(bx - rad, by - 2.8, rad * 2, 5.6);
      for (const [rx, ry] of [
        [bx - 7.5, by - 7.5],
        [bx + 7.5, by - 7.5],
        [bx - 7.5, by + 7.5],
        [bx + 7.5, by + 7.5],
      ]) {
        ctx.fillStyle = pal.rivet;
        ctx.beginPath();
        ctx.arc(rx, ry, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (type === 'flesh') {
      ctx.strokeStyle = pal.band;
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.arc(bx + 9, by, rad * 1.15, Math.PI * 0.65, Math.PI * 1.35);
      ctx.stroke();
    }
    ctx.fillStyle = hexToRgba(pal.shadow, 0.72);
    ctx.beginPath();
    ctx.arc(bx, by, rad + 1, -0.25, Math.PI * 0.88, false);
    ctx.arc(bx - 4.2, by - 4.6, rad * 0.96, Math.PI * 0.82, -0.18, true);
    ctx.closePath();
    ctx.fill();

    ctx.save();
    ctx.translate(bx - rad * 0.38, by - rad * 0.42);
    ctx.rotate(-0.68);
    ctx.fillStyle = hexToRgba(pal.highlight, type === 'balloon' ? 0.86 : 0.62);
    ctx.beginPath();
    ctx.ellipse(0, 0, rad * 0.34, rad * 0.17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.restore();

    ctx.beginPath();
    ctx.arc(bx, by, rad, 0, Math.PI * 2);
    ctx.lineWidth = type === 'iron' ? 2.2 : 1.9;
    ctx.strokeStyle = pal.outline;
    ctx.stroke();

    // 迷你眼睛增强角色识别度
    for (const ex of [bx - 3.6, bx + 3.6]) {
      ctx.fillStyle = pal.eye;
      ctx.beginPath();
      ctx.ellipse(ex, by - 0.5, 1.45, 2.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pal.eyeGlint;
      ctx.beginPath();
      ctx.arc(ex - 0.45, by - 1.3, 0.65, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  for (const type of ['flesh', 'balloon', 'iron']) {
    makeHiResCanvas(scene, `ui-ball-icon-${type}`, 44, 48, 4, (ctx) => {
      drawMiniBallIcon(ctx, type, 22, 21, 15.5);
    });

    makeHiResCanvas(scene, `ball-pickup-halo-${type}`, 64, 64, 2, (ctx) => {
      const pal = BALL_PALETTES[type];
      ctx.fillStyle = hexToRgba(pal.orbGlow, 0.28);
      ctx.beginPath();
      ctx.arc(32, 32, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = hexToRgba(UI_PALETTE.hudText, 0.85);
      ctx.lineWidth = 2.4;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.arc(32, 32, 24, 0, Math.PI * 2);
      ctx.stroke();
    });
  }

  // 未解锁球体的小锁徽章
  makeHiResCanvas(scene, 'ui-lock', 24, 26, 4, (ctx) => {
    ctx.strokeStyle = UI_PALETTE.ink;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(12, 10, 5.2, Math.PI, 0, false);
    ctx.stroke();
    drawRoundedRectPath(ctx, 4.5, 10, 15, 12.5, 3);
    ctx.fillStyle = UI_PALETTE.paperWarm;
    ctx.fill();
    ctx.lineWidth = 2.0;
    ctx.strokeStyle = UI_PALETTE.paperBorder;
    ctx.stroke();
    ctx.fillStyle = UI_PALETTE.ink;
    ctx.beginPath();
    ctx.arc(12, 15.5, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(11.1, 16.5, 1.8, 3.2);
  });

  // 门印钥匙（与 switchGatePairs 同色同图标，直观对应目标大门）
  PROP_PALETTE.switchGatePairs.forEach((pair, idx) => {
    makeHiResCanvas(scene, `key-seal-${idx}`, 44, 44, 4, (ctx) => {
      // 柔和外圈底托
      ctx.fillStyle = hexToRgba(pair.highlight, 0.34);
      ctx.beginPath();
      ctx.arc(22, 22, 19.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = pair.outline;
      ctx.lineWidth = 2.2;
      ctx.fillStyle = pair.fill;
      ctx.beginPath();
      ctx.arc(22, 22, 14.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.save();
      ctx.beginPath();
      ctx.arc(22, 22, 14.5, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = pair.shadow;
      ctx.beginPath();
      ctx.arc(27, 27, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = hexToRgba(pair.highlight, 0.72);
      ctx.beginPath();
      ctx.ellipse(15.5, 14.5, 4.5, 2.5, -0.65, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.beginPath();
      ctx.arc(22, 22, 14.5, 0, Math.PI * 2);
      ctx.stroke();
      drawPairEmblem(ctx, pair.icon, 22, 22, 7.2, pair.iconColor, pair.outline);
    });

    // 双向配对传送门漩涡环
    makeHiResCanvas(scene, `portal-ring-${idx}`, 68, 86, 3, (ctx) => {
      ctx.fillStyle = hexToRgba(pair.fill, 0.25);
      ctx.beginPath();
      ctx.ellipse(34, 43, 28, 37, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = pair.outline;
      ctx.lineWidth = 4.6;
      ctx.beginPath();
      ctx.ellipse(34, 43, 24, 33, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = pair.highlight;
      ctx.lineWidth = 3.0;
      ctx.setLineDash([12, 8]);
      ctx.beginPath();
      ctx.ellipse(34, 43, 18, 26, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = hexToRgba(pair.fill, 0.55);
      ctx.beginPath();
      ctx.ellipse(34, 43, 13, 19, 0, 0, Math.PI * 2);
      ctx.fill();

      drawPairEmblem(ctx, pair.icon, 34, 43, 6.5, UI_PALETTE.hudText, pair.outline);
    });
  });

  // 立体关卡导向箭头木牌（可按任意角度旋转指引左行/上升/下潜）
  makeHiResCanvas(scene, 'dir-arrow-sign', 48, 36, 4, (ctx) => {
    const pal = PROP_PALETTE.sign;
    ctx.beginPath();
    ctx.moveTo(6, 11);
    ctx.lineTo(28, 11);
    ctx.lineTo(28, 4);
    ctx.lineTo(44, 18);
    ctx.lineTo(28, 32);
    ctx.lineTo(28, 25);
    ctx.lineTo(6, 25);
    ctx.closePath();
    ctx.fillStyle = pal.board;
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = pal.outline;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(10, 14.5);
    ctx.lineTo(31, 14.5);
    ctx.strokeStyle = hexToRgba(pal.highlight, 0.9);
    ctx.lineWidth = 2.2;
    ctx.stroke();
  });

  // =========================================================================
  // 2. 平涂松木箱（4.3 规范：零渐变，左上方受光，深棕描边）
  // =========================================================================
  makeHiResCanvas(scene, 'crate', 64, 64, 4, (ctx) => {
    const pal = PROP_PALETTE.crate;
    drawRoundedRectPath(ctx, 1.5, 1.5, 61, 61, 5);
    ctx.fillStyle = pal.frame;
    ctx.fill();

    // 外框右下硬边阴影与左上浅高光
    ctx.save();
    drawRoundedRectPath(ctx, 1.5, 1.5, 61, 61, 5);
    ctx.clip();
    ctx.fillStyle = pal.frameShadow;
    ctx.beginPath();
    ctx.moveTo(62.5, 1.5);
    ctx.lineTo(62.5, 62.5);
    ctx.lineTo(1.5, 62.5);
    ctx.lineTo(10, 54);
    ctx.lineTo(54, 54);
    ctx.lineTo(54, 10);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = pal.highlight;
    ctx.fillRect(2, 2, 58, 3);
    ctx.fillRect(2, 2, 3, 58);
    ctx.restore();

    // 内部凹陷木板
    drawRoundedRectPath(ctx, 9.5, 9.5, 45, 45, 2.5);
    ctx.fillStyle = pal.panel;
    ctx.fill();

    ctx.save();
    drawRoundedRectPath(ctx, 9.5, 9.5, 45, 45, 2.5);
    ctx.clip();
    // 顶部与左侧内框投影（冷暖统一）
    ctx.fillStyle = pal.panelShadow;
    ctx.fillRect(9.5, 9.5, 45, 4.5);
    ctx.fillRect(9.5, 9.5, 4.5, 45);

    // 简洁平涂木板接缝
    ctx.strokeStyle = hexToRgba(pal.outline, 0.5);
    ctx.lineWidth = 1.5;
    for (const y of [21, 32, 43]) {
      ctx.beginPath();
      ctx.moveTo(9.5, y);
      ctx.lineTo(54.5, y);
      ctx.stroke();
    }

    // 斜撑木梁（平涂底色 + 一档下沿硬影 + 上沿浅边）
    ctx.fillStyle = pal.frameShadow;
    ctx.beginPath();
    ctx.moveTo(7, 60);
    ctx.lineTo(60, 7);
    ctx.lineTo(64, 11);
    ctx.lineTo(11, 64);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = pal.frame;
    ctx.beginPath();
    ctx.moveTo(4, 55);
    ctx.lineTo(55, 4);
    ctx.lineTo(60, 9);
    ctx.lineTo(9, 60);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = pal.highlight;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(6, 54);
    ctx.lineTo(54, 6);
    ctx.stroke();

    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(4, 55);
    ctx.lineTo(55, 4);
    ctx.moveTo(9, 60);
    ctx.lineTo(60, 9);
    ctx.stroke();
    ctx.restore();

    drawRoundedRectPath(ctx, 9.5, 9.5, 45, 45, 2.5);
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = pal.outline;
    ctx.stroke();

    // 哑光角铁钉
    for (const [nx, ny] of [
      [5.5, 5.5],
      [58.5, 5.5],
      [5.5, 58.5],
      [58.5, 58.5],
    ]) {
      ctx.fillStyle = pal.nail;
      ctx.beginPath();
      ctx.arc(nx, ny, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pal.nailLight;
      ctx.beginPath();
      ctx.arc(nx - 0.5, ny - 0.5, 0.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = pal.outline;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(nx, ny, 2.2, 0, Math.PI * 2);
      ctx.stroke();
    }

    drawRoundedRectPath(ctx, 1.5, 1.5, 61, 61, 5);
    ctx.lineWidth = 2.0;
    ctx.strokeStyle = pal.outline;
    ctx.stroke();
  });

  // =========================================================================
  // 3. 哑光炭灰石块精灵敌人（4.2 规范：平涂方块、有色描边、两只怒眼、不加毛边）
  // =========================================================================
  makeHiResCanvas(scene, 'enemy-minion', 44, 44, 4, (ctx) => {
    const pal = PROP_PALETTE.enemy;
    drawRoundedRectPath(ctx, 2, 2, 40, 40, 6);
    ctx.fillStyle = pal.base;
    ctx.fill();

    ctx.save();
    drawRoundedRectPath(ctx, 2, 2, 40, 40, 6);
    ctx.clip();
    // 右侧与底面一档硬边冷阴影
    ctx.fillStyle = pal.shadow;
    ctx.beginPath();
    ctx.moveTo(33, 2);
    ctx.lineTo(42, 2);
    ctx.lineTo(42, 42);
    ctx.lineTo(2, 42);
    ctx.lineTo(2, 33);
    ctx.lineTo(31, 33);
    ctx.lineTo(33, 30);
    ctx.closePath();
    ctx.fill();

    // 左上简洁平涂石面受光
    ctx.fillStyle = pal.highlight;
    ctx.fillRect(3, 3, 28, 3.2);
    ctx.fillRect(3, 3, 3.2, 24);

    // 一道轻微石纹小缺口，强调“石块精灵”质感
    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(33, 4);
    ctx.lineTo(30, 8.5);
    ctx.lineTo(32.5, 11.5);
    ctx.stroke();
    ctx.restore();

    drawRoundedRectPath(ctx, 2, 2, 40, 40, 6);
    ctx.lineWidth = 1.9;
    ctx.strokeStyle = pal.outline;
    ctx.stroke();

    // 两只简单清晰的怒眼
    for (const [ex, flip] of [
      [14, 1],
      [30, -1],
    ]) {
      ctx.fillStyle = pal.eyeWhite;
      ctx.beginPath();
      ctx.moveTo(ex - 4.8 * flip, 15.5);
      ctx.lineTo(ex + 4.8 * flip, 18.2);
      ctx.lineTo(ex + 3.8 * flip, 24.5);
      ctx.lineTo(ex - 3.8 * flip, 24.5);
      ctx.closePath();
      ctx.fill();
      ctx.lineWidth = 1.3;
      ctx.strokeStyle = pal.outline;
      ctx.stroke();

      ctx.fillStyle = pal.pupil;
      ctx.beginPath();
      ctx.arc(ex + 0.6 * flip, 21.2, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pal.eyeWhite;
      ctx.beginPath();
      ctx.arc(ex - 0.1 * flip, 20.3, 0.75, 0, Math.PI * 2);
      ctx.fill();
    }

    // 简洁怒眉
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = pal.brow;
    ctx.beginPath();
    ctx.moveTo(7.5, 13.0);
    ctx.lineTo(19.2, 17.4);
    ctx.moveTo(36.5, 13.0);
    ctx.lineTo(24.8, 17.4);
    ctx.stroke();
  });

  // 3b. 草原石块精灵青苔配件（平涂小青苔簇，紧贴石块顶部）
  makeHiResCanvas(scene, 'enemy-acc-meadow', 44, 18, 4, (ctx) => {
    const pal = PROP_PALETTE.enemy.meadow;
    ctx.beginPath();
    ctx.moveTo(6, 15);
    ctx.quadraticCurveTo(8, 7, 14, 8);
    ctx.quadraticCurveTo(19, 3, 25, 7.5);
    ctx.quadraticCurveTo(31, 5, 36, 11);
    ctx.quadraticCurveTo(38, 14, 34, 15.5);
    ctx.lineTo(10, 15.5);
    ctx.closePath();
    ctx.fillStyle = pal.main;
    ctx.fill();

    ctx.save();
    ctx.clip();
    ctx.fillStyle = pal.shadow;
    ctx.fillRect(0, 11.5, 44, 6);
    ctx.fillStyle = pal.highlight;
    ctx.beginPath();
    ctx.ellipse(18, 7.5, 4.5, 2, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.lineWidth = 1.6;
    ctx.strokeStyle = pal.outline;
    ctx.stroke();

    // 两根小嫩草芽
    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(22, 6);
    ctx.quadraticCurveTo(20, 2, 17.5, 2);
    ctx.moveTo(24, 6.5);
    ctx.quadraticCurveTo(26, 2.5, 29, 3);
    ctx.stroke();
  });

  // 3c. 冰原石块精灵积雪帽配件
  makeHiResCanvas(scene, 'enemy-acc-ice', 46, 18, 4, (ctx) => {
    const pal = PROP_PALETTE.enemy.ice;
    const drawSnow = () => {
      ctx.beginPath();
      ctx.moveTo(4, 13);
      ctx.quadraticCurveTo(5, 5, 13, 6);
      ctx.quadraticCurveTo(22, 1.5, 31, 6);
      ctx.quadraticCurveTo(40, 5.5, 41.5, 12.5);
      ctx.quadraticCurveTo(38, 16, 34, 12.8);
      ctx.quadraticCurveTo(29, 16.5, 24, 12.6);
      ctx.quadraticCurveTo(17, 16, 11, 13.0);
      ctx.quadraticCurveTo(6.5, 15.8, 4, 13);
      ctx.closePath();
    };
    drawSnow();
    ctx.fillStyle = pal.main;
    ctx.fill();
    ctx.save();
    drawSnow();
    ctx.clip();
    ctx.fillStyle = pal.shadow;
    ctx.fillRect(0, 10.5, 46, 8);
    ctx.fillStyle = pal.highlight;
    ctx.beginPath();
    ctx.ellipse(17, 6.5, 7, 2.2, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    drawSnow();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = pal.outline;
    ctx.stroke();
  });

  // 3d. 深海石块精灵贝壳与海藻配件
  makeHiResCanvas(scene, 'enemy-acc-underwater', 46, 20, 4, (ctx) => {
    const pal = PROP_PALETTE.enemy.underwater;
    // 左后海藻两片
    for (const [bx, tx, bend] of [
      [12, 8, -4],
      [16, 19, 3],
    ]) {
      ctx.beginPath();
      ctx.moveTo(bx - 2.5, 17);
      ctx.quadraticCurveTo(bx + bend, 9, tx, 2.5);
      ctx.quadraticCurveTo(bx + bend + 4.5, 10, bx + 2.5, 17);
      ctx.closePath();
      ctx.fillStyle = pal.kelp;
      ctx.fill();
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = pal.kelpOutline;
      ctx.stroke();
    }
    // 右侧小扇贝壳
    const drawShell = () => {
      ctx.beginPath();
      ctx.moveTo(29, 17);
      ctx.lineTo(22.5, 10.5);
      ctx.quadraticCurveTo(29, 4.5, 36.5, 10.5);
      ctx.closePath();
    };
    drawShell();
    ctx.fillStyle = pal.shell;
    ctx.fill();
    ctx.save();
    drawShell();
    ctx.clip();
    ctx.fillStyle = pal.shellShadow;
    ctx.fillRect(29, 5, 10, 14);
    ctx.restore();
    ctx.strokeStyle = pal.shellOutline;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(29, 16);
    ctx.lineTo(26.5, 8.8);
    ctx.moveTo(29, 16);
    ctx.lineTo(31.8, 8.6);
    ctx.stroke();
    drawShell();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = pal.shellOutline;
    ctx.stroke();
  });

  // 3e. 火山石块精灵裂缝微光配件（叠在石块表面，不加毛边）
  makeHiResCanvas(scene, 'enemy-acc-volcano', 44, 44, 4, (ctx) => {
    const pal = PROP_PALETTE.enemy.volcano;
    const drawCracks = () => {
      ctx.beginPath();
      // 右上裂缝
      ctx.moveTo(31, 4);
      ctx.lineTo(27.5, 9);
      ctx.lineTo(30.5, 13.5);
      ctx.lineTo(27.5, 17);
      // 左下裂缝
      ctx.moveTo(4, 29);
      ctx.lineTo(10, 31.5);
      ctx.lineTo(13, 36);
      ctx.lineTo(17, 38.5);
      // 右下微裂纹
      ctx.moveTo(35, 31);
      ctx.lineTo(31, 35.5);
      ctx.lineTo(33.5, 39.5);
    };
    drawCracks();
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = pal.crackShadow;
    ctx.stroke();

    drawCracks();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = pal.ember;
    ctx.stroke();

    ctx.lineWidth = 0.9;
    ctx.strokeStyle = pal.emberCore;
    ctx.beginPath();
    ctx.moveTo(28.5, 9.5);
    ctx.lineTo(30.2, 13.2);
    ctx.moveTo(10.2, 31.8);
    ctx.lineTo(12.8, 35.4);
    ctx.stroke();
  });

  // 3f. 月面石块精灵浅灰尘土配件
  makeHiResCanvas(scene, 'enemy-acc-moon', 44, 16, 4, (ctx) => {
    const pal = PROP_PALETTE.enemy.moon;
    const drawDust = () => {
      ctx.beginPath();
      ctx.moveTo(7, 13);
      ctx.quadraticCurveTo(11, 6, 19, 8.2);
      ctx.quadraticCurveTo(26, 4.5, 34, 9.2);
      ctx.quadraticCurveTo(38, 11.2, 37, 13.5);
      ctx.lineTo(7, 13.5);
      ctx.closePath();
    };
    drawDust();
    ctx.fillStyle = pal.dust;
    ctx.fill();
    ctx.save();
    drawDust();
    ctx.clip();
    ctx.fillStyle = pal.dustShadow;
    ctx.fillRect(0, 10.5, 44, 5);
    ctx.fillStyle = pal.dustHighlight;
    ctx.beginPath();
    ctx.ellipse(23, 7.6, 5, 1.8, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    drawDust();
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = pal.outline;
    ctx.stroke();
  });

  // 3g. 云巅石块精灵藤蔓配件
  makeHiResCanvas(scene, 'enemy-acc-sky', 46, 22, 4, (ctx) => {
    const pal = PROP_PALETTE.enemy.sky;
    // 顶沿弯曲藤茎
    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 3.6;
    ctx.beginPath();
    ctx.moveTo(5, 14);
    ctx.quadraticCurveTo(16, 6, 27, 11);
    ctx.quadraticCurveTo(34, 14, 41, 10);
    ctx.stroke();
    ctx.strokeStyle = pal.vine;
    ctx.lineWidth = 1.9;
    ctx.stroke();

    // 三片平涂小叶子
    for (const [lx, ly, ang] of [
      [13, 8.5, -0.5],
      [25, 9, 0.35],
      [35, 11.5, 0.6],
    ]) {
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.moveTo(-4.5, 0);
      ctx.quadraticCurveTo(0, -3.5, 5, 0);
      ctx.quadraticCurveTo(0, 3.5, -4.5, 0);
      ctx.closePath();
      ctx.fillStyle = pal.leaf;
      ctx.fill();
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = pal.outline;
      ctx.stroke();
      ctx.restore();
    }
    // 一朵极小暖金花苞
    ctx.fillStyle = pal.flower;
    ctx.beginPath();
    ctx.arc(20, 7.5, 2.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 1.1;
    ctx.strokeStyle = pal.outline;
    ctx.stroke();
  });

  // =========================================================================
  // 4. 平涂星星与闪光（4.3 规范）
  // =========================================================================
  makeHiResCanvas(scene, 'star', 42, 42, 4, (ctx) => {
    const pal = PROP_PALETTE.star;
    const sx = 21;
    const sy = 21;
    drawStarPolygon(ctx, sx, sy, 16.5, 7.8);
    ctx.fillStyle = pal.base;
    ctx.fill();

    ctx.save();
    drawStarPolygon(ctx, sx, sy, 16.5, 7.8);
    ctx.clip();
    // 右下硬边阴影
    ctx.fillStyle = pal.shadow;
    ctx.beginPath();
    ctx.moveTo(sx + 18, sy - 6);
    ctx.lineTo(sx + 18, sy + 18);
    ctx.lineTo(sx - 12, sy + 18);
    ctx.lineTo(sx + 1, sy + 2);
    ctx.closePath();
    ctx.fill();
    // 左上柔和浅金切面
    ctx.fillStyle = pal.highlight;
    ctx.beginPath();
    ctx.moveTo(sx, sy - 16.5);
    ctx.lineTo(sx - 4.5, sy - 6.2);
    ctx.lineTo(sx - 15.5, sy - 5.2);
    ctx.lineTo(sx - 2, sy - 1.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    drawStarPolygon(ctx, sx, sy, 16.5, 7.8);
    ctx.lineWidth = 1.9;
    ctx.strokeStyle = pal.outline;
    ctx.stroke();
  });

  makeHiResCanvas(scene, 'star-glow', 58, 58, 2, (ctx, w, h) => {
    const pal = PROP_PALETTE.star;
    for (const [r, a] of [
      [w * 0.46, 0.08],
      [w * 0.34, 0.14],
      [w * 0.22, 0.16],
    ]) {
      ctx.fillStyle = hexToRgba(pal.sparkle, a);
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, r, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  makeHiResCanvas(scene, 'star-sparkle', 20, 20, 4, (ctx) => {
    ctx.fillStyle = PROP_PALETTE.star.sparkle;
    ctx.beginPath();
    ctx.moveTo(10, 1);
    ctx.quadraticCurveTo(10.8, 9.2, 19, 10);
    ctx.quadraticCurveTo(10.8, 10.8, 10, 19);
    ctx.quadraticCurveTo(9.2, 10.8, 1, 10);
    ctx.quadraticCurveTo(9.2, 9.2, 10, 1);
    ctx.closePath();
    ctx.fill();
  });

  // =========================================================================
  // 5. 放大且统一的危险尖刺（4.3 规范：约 0.8 球高 = 32px，统一危险色）
  // =========================================================================
  makeHiResCanvas(scene, 'spike-tooth', 32, 34, 4, (ctx) => {
    const pal = PROP_PALETTE.danger;
    for (const ox of [0, 16]) {
      // 左受光面
      ctx.fillStyle = pal.light;
      ctx.beginPath();
      ctx.moveTo(ox + 1.5, 28);
      ctx.lineTo(ox + 8, 2);
      ctx.lineTo(ox + 8, 28);
      ctx.closePath();
      ctx.fill();

      // 右阴影面
      ctx.fillStyle = pal.shadow;
      ctx.beginPath();
      ctx.moveTo(ox + 8, 2);
      ctx.lineTo(ox + 14.5, 28);
      ctx.lineTo(ox + 8, 28);
      ctx.closePath();
      ctx.fill();

      ctx.lineWidth = 1.8;
      ctx.strokeStyle = pal.outline;
      ctx.beginPath();
      ctx.moveTo(ox + 1.5, 28);
      ctx.lineTo(ox + 8, 2);
      ctx.lineTo(ox + 14.5, 28);
      ctx.stroke();
    }
    // 底座
    drawRoundedRectPath(ctx, 0.5, 26.5, 31, 7, 2);
    ctx.fillStyle = pal.pedestal;
    ctx.fill();
    ctx.fillStyle = pal.pedestalShadow;
    ctx.fillRect(1.5, 30, 29, 3);
    drawRoundedRectPath(ctx, 0.5, 26.5, 31, 7, 2);
    ctx.lineWidth = 1.7;
    ctx.strokeStyle = pal.outline;
    ctx.stroke();
  });

  // =========================================================================
  // 6. 弹簧组件（4.3 规范：平涂底座 + 之字形线圈 + 平涂顶盖）
  // =========================================================================
  makeHiResCanvas(scene, 'spring-base', 60, 12, 4, (ctx) => {
    const pal = PROP_PALETTE.spring;
    drawRoundedRectPath(ctx, 1.5, 1.5, 57, 9, 3);
    ctx.fillStyle = pal.base;
    ctx.fill();
    ctx.fillStyle = pal.baseShadow;
    ctx.fillRect(2.5, 6.2, 55, 3.8);
    drawRoundedRectPath(ctx, 1.5, 1.5, 57, 9, 3);
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = pal.baseOutline;
    ctx.stroke();
  });

  makeHiResCanvas(scene, 'spring-coil', 44, 24, 4, (ctx) => {
    const pal = PROP_PALETTE.spring;
    const drawZigZag = () => {
      ctx.beginPath();
      ctx.moveTo(9, 2);
      ctx.lineTo(35, 6.5);
      ctx.lineTo(9, 12);
      ctx.lineTo(35, 17.5);
      ctx.lineTo(9, 22);
    };
    drawZigZag();
    ctx.lineWidth = 6.2;
    ctx.strokeStyle = pal.coilOutline;
    ctx.stroke();

    drawZigZag();
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = pal.coil;
    ctx.stroke();

    // 下折段暗面强调层次
    ctx.strokeStyle = pal.coilShadow;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(35, 6.5);
    ctx.lineTo(9, 12);
    ctx.moveTo(35, 17.5);
    ctx.lineTo(9, 22);
    ctx.stroke();
  });

  makeHiResCanvas(scene, 'spring-cap', 62, 14, 4, (ctx) => {
    const pal = PROP_PALETTE.spring;
    drawRoundedRectPath(ctx, 1.5, 1.5, 59, 11, 5.5);
    ctx.fillStyle = pal.capBase;
    ctx.fill();

    ctx.save();
    drawRoundedRectPath(ctx, 1.5, 1.5, 59, 11, 5.5);
    ctx.clip();
    ctx.fillStyle = pal.capShadow;
    ctx.fillRect(0, 7.5, 62, 6);
    ctx.fillStyle = pal.capHighlight;
    drawRoundedRectPath(ctx, 6, 2.6, 36, 2.8, 1.4);
    ctx.fill();
    ctx.restore();

    drawRoundedRectPath(ctx, 1.5, 1.5, 59, 11, 5.5);
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = pal.capOutline;
    ctx.stroke();
  });

  // =========================================================================
  // 7. 终点旗帜与存档点小旗（4.3 规范：统一套系，无 GOAL 文字）
  // =========================================================================
  makeHiResCanvas(scene, 'goal-pole', 36, 138, 4, (ctx) => {
    const pal = PROP_PALETTE.goal;
    // 石墩底座
    drawRoundedRectPath(ctx, 4, 122, 28, 14, 4);
    ctx.fillStyle = pal.pedestal;
    ctx.fill();
    ctx.save();
    drawRoundedRectPath(ctx, 4, 122, 28, 14, 4);
    ctx.clip();
    ctx.fillStyle = pal.pedestalShadow;
    ctx.fillRect(18, 122, 16, 14);
    ctx.fillRect(4, 131, 28, 6);
    ctx.restore();
    drawRoundedRectPath(ctx, 4, 122, 28, 14, 4);
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = pal.pedestalOutline;
    ctx.stroke();

    // 旗杆
    drawRoundedRectPath(ctx, 14.5, 14, 7, 110, 2);
    ctx.fillStyle = pal.pole;
    ctx.fill();
    ctx.fillStyle = pal.poleShadow;
    ctx.fillRect(18.5, 14, 3, 110);
    drawRoundedRectPath(ctx, 14.5, 14, 7, 110, 2);
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = pal.poleOutline;
    ctx.stroke();

    // 顶珠
    ctx.fillStyle = pal.finial;
    ctx.beginPath();
    ctx.arc(18, 10, 6.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = pal.poleOutline;
    ctx.stroke();
  });

  makeHiResCanvas(scene, 'goal-flag', 78, 46, 4, (ctx) => {
    const pal = PROP_PALETTE.goal;
    const drawPennant = () => {
      ctx.beginPath();
      ctx.moveTo(2, 4);
      ctx.quadraticCurveTo(28, 1, 52, 6);
      ctx.lineTo(74, 5);
      ctx.lineTo(62, 22);
      ctx.lineTo(74, 39);
      ctx.quadraticCurveTo(46, 42, 24, 37);
      ctx.lineTo(2, 40);
      ctx.closePath();
    };
    drawPennant();
    ctx.fillStyle = pal.flagBase;
    ctx.fill();

    ctx.save();
    drawPennant();
    ctx.clip();
    ctx.fillStyle = pal.flagShadow;
    ctx.fillRect(0, 26, 78, 20);
    ctx.fillStyle = pal.flagTrim;
    ctx.fillRect(2, 4, 72, 4.5);
    ctx.fillRect(2, 35, 72, 4.5);
    ctx.restore();

    // 中央星徽
    drawStarPolygon(ctx, 31, 22, 9.5, 4.4);
    ctx.fillStyle = pal.flagTrim;
    ctx.fill();
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = pal.flagOutline;
    ctx.stroke();

    drawPennant();
    ctx.lineWidth = 2.0;
    ctx.strokeStyle = pal.flagOutline;
    ctx.stroke();
  });

  makeHiResCanvas(scene, 'cp-pole', 28, 86, 4, (ctx) => {
    const pal = PROP_PALETTE.checkpoint;
    drawRoundedRectPath(ctx, 4, 74, 20, 10, 3);
    ctx.fillStyle = pal.pedestal;
    ctx.fill();
    ctx.fillStyle = pal.pedestalShadow;
    ctx.fillRect(14, 74, 10, 10);
    drawRoundedRectPath(ctx, 4, 74, 20, 10, 3);
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = pal.poleOutline;
    ctx.stroke();

    drawRoundedRectPath(ctx, 11.5, 11, 5, 65, 2);
    ctx.fillStyle = pal.pole;
    ctx.fill();
    ctx.fillStyle = pal.poleShadow;
    ctx.fillRect(14.5, 11, 2, 65);
    drawRoundedRectPath(ctx, 11.5, 11, 5, 65, 2);
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = pal.poleOutline;
    ctx.stroke();

    ctx.fillStyle = pal.finial;
    ctx.beginPath();
    ctx.arc(14, 8.5, 4.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = pal.poleOutline;
    ctx.stroke();
  });

  const makeCheckpointFlag = (key, fill, shadow, outline, trim = null) => {
    makeHiResCanvas(scene, key, 48, 28, 4, (ctx) => {
      const drawShape = () => {
        ctx.beginPath();
        ctx.moveTo(2, 3);
        ctx.quadraticCurveTo(20, 1, 44, 5);
        ctx.lineTo(36, 14);
        ctx.lineTo(44, 23);
        ctx.quadraticCurveTo(22, 26, 2, 24);
        ctx.closePath();
      };
      drawShape();
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.save();
      drawShape();
      ctx.clip();
      ctx.fillStyle = shadow;
      ctx.fillRect(0, 16, 48, 12);
      if (trim) {
        ctx.fillStyle = trim;
        ctx.fillRect(2, 3, 44, 3);
      }
      ctx.restore();
      drawShape();
      ctx.lineWidth = 1.7;
      ctx.strokeStyle = outline;
      ctx.stroke();
    });
  };
  makeCheckpointFlag(
    'cp-flag-off',
    PROP_PALETTE.checkpoint.inactiveFlag,
    PROP_PALETTE.checkpoint.inactiveShadow,
    PROP_PALETTE.checkpoint.inactiveOutline
  );
  makeCheckpointFlag(
    'cp-flag-on',
    PROP_PALETTE.checkpoint.activeFlag,
    PROP_PALETTE.checkpoint.activeShadow,
    PROP_PALETTE.checkpoint.activeOutline,
    PROP_PALETTE.checkpoint.activeTrim
  );

  // =========================================================================
  // 8. 压力板底座与配对按钮帽（4.3 规范：同色 + 同图标）
  // =========================================================================
  makeHiResCanvas(scene, 'switch-base', 76, 12, 4, (ctx) => {
    const pal = PROP_PALETTE.switchBase;
    drawRoundedRectPath(ctx, 1.5, 1.5, 73, 9, 3);
    ctx.fillStyle = pal.body;
    ctx.fill();
    ctx.fillStyle = pal.shadow;
    ctx.fillRect(2.5, 6.2, 71, 3.8);
    drawRoundedRectPath(ctx, 1.5, 1.5, 73, 9, 3);
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = pal.outline;
    ctx.stroke();
  });

  PROP_PALETTE.switchGatePairs.forEach((pair, idx) => {
    for (const active of [false, true]) {
      const key = `switch-cap-${idx}-${active ? 'on' : 'off'}`;
      makeHiResCanvas(scene, key, 64, 16, 4, (ctx) => {
        drawRoundedRectPath(ctx, 2, 1.5, 60, 13, 4.5);
        ctx.fillStyle = active ? pair.active : pair.fill;
        ctx.fill();
        ctx.save();
        drawRoundedRectPath(ctx, 2, 1.5, 60, 13, 4.5);
        ctx.clip();
        ctx.fillStyle = active ? pair.activeShadow : pair.shadow;
        ctx.fillRect(0, 9.5, 64, 6);
        ctx.fillStyle = pair.highlight;
        ctx.fillRect(6, 2.5, 32, 2.2);
        ctx.restore();
        drawRoundedRectPath(ctx, 2, 1.5, 60, 13, 4.5);
        ctx.lineWidth = 1.8;
        ctx.strokeStyle = pair.outline;
        ctx.stroke();

        drawPairEmblem(ctx, pair.icon, 32, 8, 4.4, pair.iconColor, pair.outline);
      });
    }
  });

  // =========================================================================
  // 9. 平涂木路牌与 360° 弹力星环
  // =========================================================================
  makeHiResCanvas(scene, 'deco-sign', 56, 66, 3, (ctx) => {
    const pal = PROP_PALETTE.sign;
    drawRoundedRectPath(ctx, 24, 24, 8, 40, 2);
    ctx.fillStyle = pal.post;
    ctx.fill();
    ctx.fillStyle = pal.postShadow;
    ctx.fillRect(28.5, 24, 3.5, 40);
    drawRoundedRectPath(ctx, 24, 24, 8, 40, 2);
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = pal.outline;
    ctx.stroke();

    const drawBoard = () => {
      ctx.beginPath();
      ctx.moveTo(7, 10);
      ctx.lineTo(39, 10);
      ctx.lineTo(50, 21);
      ctx.lineTo(39, 32);
      ctx.lineTo(7, 32);
      ctx.closePath();
    };
    drawBoard();
    ctx.fillStyle = pal.board;
    ctx.fill();

    ctx.save();
    drawBoard();
    ctx.clip();
    ctx.fillStyle = pal.boardShadow;
    ctx.fillRect(6, 24.5, 46, 8);
    ctx.fillStyle = pal.highlight;
    ctx.fillRect(7, 10.5, 32, 3);
    ctx.restore();

    drawBoard();
    ctx.lineWidth = 1.9;
    ctx.strokeStyle = pal.outline;
    ctx.stroke();

    ctx.strokeStyle = pal.arrow;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(15, 21);
    ctx.lineTo(36, 21);
    ctx.moveTo(30.5, 15.8);
    ctx.lineTo(36, 21);
    ctx.lineTo(30.5, 26.2);
    ctx.stroke();
  });

  makeHiResCanvas(scene, 'bumper-ring', 64, 64, 4, (ctx) => {
    const pal = PROP_PALETTE.bumper;
    ctx.fillStyle = pal.outer;
    ctx.beginPath();
    ctx.arc(32, 32, 28, 0, Math.PI * 2);
    ctx.fill();

    // 右下硬边阴影
    ctx.save();
    ctx.beginPath();
    ctx.arc(32, 32, 28, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = pal.outerShadow;
    ctx.beginPath();
    ctx.arc(32, 32, 29, -0.2, Math.PI * 0.9, false);
    ctx.arc(26, 26, 28, Math.PI * 0.85, -0.15, true);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.lineWidth = 4.2;
    ctx.strokeStyle = pal.innerRing;
    ctx.beginPath();
    ctx.arc(32, 32, 20.5, 0, Math.PI * 2);
    ctx.stroke();

    ctx.lineWidth = 2.2;
    ctx.strokeStyle = pal.outline;
    ctx.beginPath();
    ctx.arc(32, 32, 28, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = pal.core;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const r = i % 2 === 0 ? 11.5 : 5;
      const a = (i * Math.PI) / 4;
      const px = 32 + Math.cos(a) * r;
      const py = 32 + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = pal.outline;
    ctx.stroke();
  });

  // =========================================================================
  // 10. 粒子、气泡、飘落树叶与波纹（零渐变）
  // =========================================================================
  makeHiResCanvas(scene, 'particle', 16, 16, 4, (ctx) => {
    for (const [r, a] of [
      [7.2, 0.25],
      [5.4, 0.55],
      [3.6, 0.95],
    ]) {
      ctx.fillStyle = hexToRgba(UI_PALETTE.hudText, a);
      ctx.beginPath();
      ctx.arc(8, 8, r, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  makeHiResCanvas(scene, 'ball-trail', ballBox, ballBox, 2, (ctx) => {
    for (const [r, a] of [
      [R * 0.95, 0.16],
      [R * 0.72, 0.28],
    ]) {
      ctx.fillStyle = hexToRgba(HERO_PALETTE.trail, a);
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  makeHiResCanvas(scene, 'balloon-ball-trail', ballBox, ballBox, 2, (ctx) => {
    for (const [r, a] of [
      [R * 0.92, 0.14],
      [R * 0.68, 0.25],
    ]) {
      ctx.fillStyle = hexToRgba(BALL_PALETTES.balloon.trail, a);
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  makeHiResCanvas(scene, 'iron-ball-trail', ballBox, ballBox, 2, (ctx) => {
    for (const [r, a] of [
      [R * 0.92, 0.16],
      [R * 0.68, 0.26],
    ]) {
      ctx.fillStyle = hexToRgba(BALL_PALETTES.iron.trail, a);
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  makeHiResCanvas(scene, 'spark-particle', 18, 18, 4, (ctx) => {
    ctx.beginPath();
    ctx.moveTo(9, 1);
    ctx.lineTo(11.8, 6.2);
    ctx.lineTo(17, 9);
    ctx.lineTo(11.8, 11.8);
    ctx.lineTo(9, 17);
    ctx.lineTo(6.2, 11.8);
    ctx.lineTo(1, 9);
    ctx.lineTo(6.2, 6.2);
    ctx.closePath();
    ctx.fillStyle = '#F9E59A';
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = '#D28B2C';
    ctx.stroke();
  });

  makeHiResCanvas(scene, 'ring-wave', 48, 20, 4, (ctx, w, h) => {
    ctx.strokeStyle = hexToRgba(PROP_PALETTE.particles.ringWave, 0.84);
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(w / 2, h / 2, w / 2 - 4, h / 2 - 3, 0, 0, Math.PI * 2);
    ctx.stroke();
  });

  makeHiResCanvas(scene, 'bubble-particle', 24, 24, 4, (ctx) => {
    const p = PROP_PALETTE.particles;
    ctx.fillStyle = hexToRgba(p.bubbleFill, 0.42);
    ctx.beginPath();
    ctx.arc(12, 12, 9.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = hexToRgba(p.bubbleOutline, 0.85);
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = hexToRgba(p.bubbleHighlight, 0.92);
    ctx.beginPath();
    ctx.ellipse(8.8, 8.4, 2.6, 1.7, -0.7, 0, Math.PI * 2);
    ctx.fill();
  });

  // 草原飘落小树叶（3 种自然色，平涂带叶脉）
  THEME_PALETTES.meadow.leafColors.forEach((col, idx) => {
    makeHiResCanvas(scene, `meadow-leaf-${idx}`, 20, 14, 4, (ctx) => {
      ctx.beginPath();
      ctx.moveTo(2, 7);
      ctx.quadraticCurveTo(10, 1, 18, 7);
      ctx.quadraticCurveTo(10, 13, 2, 7);
      ctx.closePath();
      ctx.fillStyle = col;
      ctx.fill();
      ctx.lineWidth = 1.3;
      ctx.strokeStyle = THEME_PALETTES.meadow.terrainOutline;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(4, 7);
      ctx.lineTo(15, 7);
      ctx.lineWidth = 0.9;
      ctx.stroke();
    });
  });

  // 其它 5 个主题的少量飘落物与 4.3 无边框区域流线/光点粒子（零渐变）
  makeHiResCanvas(scene, 'snow-flake', 16, 16, 4, (ctx) => {
    const p = PROP_PALETTE.particles;
    ctx.fillStyle = p.snowFill;
    ctx.beginPath();
    ctx.arc(8, 8, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = p.snowOutline;
    ctx.stroke();
  });

  makeHiResCanvas(scene, 'volcano-ash', 14, 14, 4, (ctx) => {
    ctx.fillStyle = PROP_PALETTE.particles.ashFill;
    ctx.beginPath();
    ctx.ellipse(7, 7, 5, 3.2, 0.35, 0, Math.PI * 2);
    ctx.fill();
  });

  makeHiResCanvas(scene, 'volcano-ember', 14, 14, 4, (ctx) => {
    ctx.fillStyle = PROP_PALETTE.particles.ashEmber;
    ctx.beginPath();
    ctx.arc(7, 7, 3.4, 0, Math.PI * 2);
    ctx.fill();
  });

  makeHiResCanvas(scene, 'moon-mote', 14, 14, 4, (ctx) => {
    ctx.fillStyle = hexToRgba(PROP_PALETTE.particles.moonMote, 0.65);
    ctx.beginPath();
    ctx.arc(7, 7, 3.5, 0, Math.PI * 2);
    ctx.fill();
  });

  makeHiResCanvas(scene, 'sky-petal', 18, 12, 4, (ctx) => {
    ctx.beginPath();
    ctx.moveTo(2, 6);
    ctx.quadraticCurveTo(9, 1.5, 16, 6);
    ctx.quadraticCurveTo(9, 10.5, 2, 6);
    ctx.closePath();
    ctx.fillStyle = PROP_PALETTE.particles.skyPetal;
    ctx.fill();
    ctx.lineWidth = 1.0;
    ctx.strokeStyle = THEME_PALETTES.sky.terrainOutline;
    ctx.stroke();
  });

  // 气流流线短丝带（平涂柔和两端收尖弧线，无边框箭头）
  makeHiResCanvas(scene, 'wind-streamline', 68, 14, 4, (ctx) => {
    ctx.strokeStyle = hexToRgba(UI_PALETTE.hudText, 0.72);
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(4, 7);
    ctx.quadraticCurveTo(22, 3, 36, 7);
    ctx.quadraticCurveTo(50, 11, 64, 7);
    ctx.stroke();
  });

  // 轻重力场缓慢上浮光点
  makeHiResCanvas(scene, 'gravity-mote', 22, 22, 4, (ctx) => {
    const g = PROP_PALETTE.zones.gravity;
    ctx.fillStyle = hexToRgba(g.mote, 0.35);
    ctx.beginPath();
    ctx.arc(11, 11, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = hexToRgba(g.moteCore, 0.92);
    ctx.beginPath();
    ctx.arc(11, 11, 3.8, 0, Math.PI * 2);
    ctx.fill();
  });

  // 浮空球形水泡（带弧形高光、内阴影和浅色外圈，零渐变）
  makeHiResCanvas(scene, 'swim-sphere-bubble', 180, 180, 2, (ctx) => {
    const s = PROP_PALETTE.zones.swim;
    ctx.fillStyle = hexToRgba(s.fill, 0.24);
    ctx.beginPath();
    ctx.arc(90, 90, 82, 0, Math.PI * 2);
    ctx.fill();

    // 下沿柔和半透明冷弧阴影
    ctx.save();
    ctx.beginPath();
    ctx.arc(90, 90, 82, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = hexToRgba(s.deep, 0.18);
    ctx.beginPath();
    ctx.arc(90, 90, 86, 0.15, Math.PI * 0.92, false);
    ctx.arc(78, 72, 82, Math.PI * 0.85, 0.08, true);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 清晰柔和球形外缘
    ctx.lineWidth = 3.0;
    ctx.strokeStyle = hexToRgba(s.rim, 0.72);
    ctx.beginPath();
    ctx.arc(90, 90, 82, 0, Math.PI * 2);
    ctx.stroke();

    // 左上方弯月形高光
    ctx.strokeStyle = hexToRgba(s.highlight, 0.86);
    ctx.lineWidth = 7.5;
    ctx.beginPath();
    ctx.arc(90, 90, 64, Math.PI * 1.08, Math.PI * 1.42);
    ctx.stroke();

    ctx.fillStyle = hexToRgba(s.highlight, 0.88);
    ctx.beginPath();
    ctx.ellipse(42, 62, 6.5, 4.2, -0.75, 0, Math.PI * 2);
    ctx.fill();
  });

  // =========================================================================
  // 11. 手绘平涂 HUD 图标与米白水彩纸九宫格贴图（9.1 & 9.2 规范）
  // =========================================================================
  makeHiResCanvas(scene, 'ui-heart-full', 38, 36, 4, (ctx) => {
    drawHeartPath(ctx, 19, 19, 15.5);
    ctx.fillStyle = UI_PALETTE.heartFill;
    ctx.fill();

    ctx.save();
    drawHeartPath(ctx, 19, 19, 15.5);
    ctx.clip();
    ctx.fillStyle = UI_PALETTE.heartShadow;
    ctx.beginPath();
    ctx.ellipse(27, 25, 14, 15, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = hexToRgba(UI_PALETTE.heartHighlight, 0.72);
    ctx.beginPath();
    ctx.ellipse(12.2, 12.2, 3.6, 2.2, -0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    drawHeartPath(ctx, 19, 19, 15.5);
    ctx.lineWidth = 2.0;
    ctx.strokeStyle = UI_PALETTE.heartOutline;
    ctx.stroke();
  });

  makeHiResCanvas(scene, 'ui-heart-empty', 38, 36, 4, (ctx) => {
    drawHeartPath(ctx, 19, 19, 15.5);
    ctx.fillStyle = hexToRgba(UI_PALETTE.heartEmptyFill, 0.45);
    ctx.fill();
    ctx.lineWidth = 2.0;
    ctx.strokeStyle = UI_PALETTE.heartEmptyOutline;
    ctx.stroke();
  });

  makeHiResCanvas(scene, 'ui-pause', 48, 48, 4, (ctx) => {
    // 略带手绘感的不规则圆形纸章
    ctx.beginPath();
    ctx.ellipse(24, 24, 20.5, 19.8, 0.08, 0, Math.PI * 2);
    ctx.fillStyle = UI_PALETTE.paperBg;
    ctx.fill();

    ctx.save();
    ctx.clip();
    ctx.fillStyle = UI_PALETTE.paperEdge;
    ctx.beginPath();
    ctx.arc(28, 28, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = UI_PALETTE.paperBg;
    ctx.beginPath();
    ctx.arc(22, 21, 18.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.beginPath();
    ctx.ellipse(24, 24, 20.5, 19.8, 0.08, 0, Math.PI * 2);
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = UI_PALETTE.paperBorder;
    ctx.stroke();

    // 两条深棕手绘暂停竖杠
    ctx.fillStyle = UI_PALETTE.ink;
    drawRoundedRectPath(ctx, 16.5, 15.5, 5.2, 17, 2);
    ctx.fill();
    drawRoundedRectPath(ctx, 26.3, 15.5, 5.2, 17, 2);
    ctx.fill();
  });

  // 米白水彩纸九宫格贴图（144x144，切片 34px，边缘手工微波动、纸纹颗粒感）
  makeHiResCanvas(scene, 'ui-paper-panel', 144, 144, 2, (ctx, w, h) => {
    const drawDeckledPath = (inset) => {
      const m = inset;
      ctx.beginPath();
      ctx.moveTo(m + 14, m + 1.2);
      ctx.quadraticCurveTo(w * 0.32, m - 0.6, w * 0.5, m + 0.9);
      ctx.quadraticCurveTo(w * 0.72, m + 1.8, w - m - 14, m + 0.5);
      ctx.quadraticCurveTo(w - m, m + 0.8, w - m - 0.6, m + 14);
      ctx.quadraticCurveTo(w - m + 0.9, h * 0.38, w - m - 0.8, h * 0.64);
      ctx.quadraticCurveTo(w - m + 0.5, h - m - 16, w - m - 1.2, h - m - 13);
      ctx.quadraticCurveTo(w - m - 1.5, h - m, w - m - 14, h - m - 0.6);
      ctx.quadraticCurveTo(w * 0.68, h - m + 1.0, w * 0.46, h - m - 0.8);
      ctx.quadraticCurveTo(w * 0.24, h - m + 0.9, m + 14, h - m - 0.4);
      ctx.quadraticCurveTo(m + 0.8, h - m - 0.8, m + 1.0, h - m - 14);
      ctx.quadraticCurveTo(m - 0.8, h * 0.62, m + 0.9, h * 0.36);
      ctx.quadraticCurveTo(m - 0.4, m + 18, m + 1.2, m + 13);
      ctx.quadraticCurveTo(m + 1.4, m + 1.0, m + 14, m + 1.2);
      ctx.closePath();
    };

    // 底部轻投影
    ctx.save();
    ctx.translate(2, 4);
    drawDeckledPath(5);
    ctx.fillStyle = hexToRgba(UI_PALETTE.paperShadow, 0.24);
    ctx.fill();
    ctx.restore();

    // 纸面底色
    drawDeckledPath(5);
    ctx.fillStyle = UI_PALETTE.paperBg;
    ctx.fill();

    // 水彩晕染斑块 + 纸面颗粒（确定性伪随机）
    ctx.save();
    drawDeckledPath(5);
    ctx.clip();

    // 纸张边缘微黄复古晕边
    ctx.strokeStyle = hexToRgba(UI_PALETTE.paperEdge, 0.85);
    ctx.lineWidth = 10;
    drawDeckledPath(8);
    ctx.stroke();

    // 几处淡雅水彩纸色晕
    let seed = 4219;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < 14; i++) {
      ctx.fillStyle = hexToRgba(UI_PALETTE.paperWarm, 0.26);
      ctx.beginPath();
      ctx.ellipse(
        18 + rand() * (w - 36),
        18 + rand() * (h - 36),
        12 + rand() * 18,
        8 + rand() * 14,
        rand() * Math.PI,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
    for (let i = 0; i < 180; i++) {
      ctx.fillStyle = hexToRgba(UI_PALETTE.paperGrain, 0.22);
      ctx.fillRect(8 + rand() * (w - 16), 8 + rand() * (h - 16), 1.4, 1.4);
    }
    ctx.restore();

    // 内细装饰线 + 外层手绘深棕描边
    drawDeckledPath(10);
    ctx.lineWidth = 1.1;
    ctx.strokeStyle = hexToRgba(UI_PALETTE.paperBorder, 0.32);
    ctx.stroke();

    drawDeckledPath(5);
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = UI_PALETTE.paperBorder;
    ctx.stroke();
  });

  // 12. 生成扩展成品质感贴图（装扮配饰、新敌人、裂纹砖、终局 Boss、成就勋章）
  generateExtraTextures(scene);
}
