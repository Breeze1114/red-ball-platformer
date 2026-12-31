/**
 * 扩展手绘厚涂质感贴图模块：
 * - 8 款星星解锁装扮配饰（skin-*）
 * - 3 种新敌人（铁甲刺盔怪 enemy-armored / 浮空晶翼怪 enemy-drone / 狂奔牛角怪 enemy-charger）
 * - 铁球可砸碎裂纹砖（cracked-block）
 * - 终局巨型机械方块王 Boss 部件（boss-*）
 * - 5 枚成就勋章图标（medal-*）
 */

import { PROP_PALETTE, UI_PALETTE, hexToRgba } from './palette.js';

function makeCanvas(scene, key, logicalW, logicalH, scale, drawFn) {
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

function drawRoundedRect(ctx, x, y, w, h, r) {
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

/** 微妙水粉笔触肌理叠加 */
export function addPainterlyGrain(ctx, w, h, seedStart = 9137, count = 42, alpha = 0.08) {
  let s = seedStart >>> 0;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  for (let i = 0; i < count; i++) {
    ctx.fillStyle = i % 2 === 0 ? `rgba(255,248,232,${alpha})` : `rgba(38,24,28,${alpha * 0.9})`;
    ctx.beginPath();
    ctx.ellipse(
      rand() * w,
      rand() * h,
      1.2 + rand() * 3.4,
      0.8 + rand() * 2.2,
      rand() * Math.PI,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }
}

export function generateExtraTextures(scene) {
  // =========================================================================
  // 1. 7 款球体装扮配饰（佩戴在球体顶部/面部）
  // =========================================================================
  makeCanvas(scene, 'skin-leafsprout', 32, 26, 4, (ctx) => {
    ctx.strokeStyle = '#385B26';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(16, 24);
    ctx.quadraticCurveTo(16, 15, 16, 11);
    ctx.stroke();

    // 左叶
    ctx.fillStyle = '#79B24B';
    ctx.beginPath();
    ctx.moveTo(16, 14);
    ctx.quadraticCurveTo(6, 5, 4, 13);
    ctx.quadraticCurveTo(10, 19, 16, 14);
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.stroke();
    // 右叶
    ctx.fillStyle = '#92C75C';
    ctx.beginPath();
    ctx.moveTo(16, 12);
    ctx.quadraticCurveTo(25, 3, 28, 10);
    ctx.quadraticCurveTo(22, 17, 16, 12);
    ctx.fill();
    ctx.stroke();
  });

  makeCanvas(scene, 'skin-strawhat', 52, 28, 4, (ctx) => {
    // 帽檐
    const brimG = ctx.createLinearGradient(0, 14, 0, 24);
    brimG.addColorStop(0, '#F4D88A');
    brimG.addColorStop(1, '#C49542');
    ctx.fillStyle = brimG;
    ctx.beginPath();
    ctx.ellipse(26, 19, 23, 6.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = '#6E4A1B';
    ctx.stroke();

    // 帽顶
    const domeG = ctx.createRadialGradient(21, 9, 2, 26, 13, 15);
    domeG.addColorStop(0, '#FAE7AE');
    domeG.addColorStop(1, '#CE9E47');
    ctx.fillStyle = domeG;
    ctx.beginPath();
    ctx.arc(26, 17, 12.5, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 红丝带
    ctx.fillStyle = '#D2412F';
    ctx.fillRect(14, 13.5, 24, 3.8);
    ctx.strokeRect(14, 13.5, 24, 3.8);
  });

  makeCanvas(scene, 'skin-sunglasses', 42, 18, 4, (ctx) => {
    ctx.fillStyle = '#252630';
    ctx.strokeStyle = '#12131A';
    ctx.lineWidth = 1.8;
    drawRoundedRect(ctx, 4, 4, 14, 10, 3);
    ctx.fill();
    ctx.stroke();
    drawRoundedRect(ctx, 24, 4, 14, 10, 3);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(18, 7.5);
    ctx.lineTo(24, 7.5);
    ctx.stroke();
    // 镜片斜高光
    ctx.strokeStyle = 'rgba(255,250,235,0.65)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(7, 11);
    ctx.lineTo(12, 6);
    ctx.moveTo(27, 11);
    ctx.lineTo(32, 6);
    ctx.stroke();
  });

  makeCanvas(scene, 'skin-eyepatch', 46, 26, 4, (ctx) => {
    // 红色海盗头巾带
    ctx.fillStyle = '#B8342A';
    ctx.strokeStyle = '#5E1A16';
    ctx.lineWidth = 1.7;
    drawRoundedRect(ctx, 5, 2, 36, 8, 4);
    ctx.fill();
    ctx.stroke();
    // 斜绑带 + 右眼罩
    ctx.strokeStyle = '#241D1D';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(6, 9);
    ctx.lineTo(38, 17);
    ctx.stroke();
    ctx.fillStyle = '#2A252B';
    ctx.beginPath();
    ctx.ellipse(29, 16, 6.2, 5.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  makeCanvas(scene, 'skin-halo', 42, 18, 4, (ctx) => {
    ctx.strokeStyle = 'rgba(255, 232, 140, 0.45)';
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.ellipse(21, 9, 15, 4.6, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#F7CD52';
    ctx.lineWidth = 3.2;
    ctx.stroke();
    ctx.strokeStyle = '#FFF7D4';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(21, 8.2, 14, 3.6, 0, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
  });

  makeCanvas(scene, 'skin-wizard', 48, 36, 4, (ctx) => {
    // 帽檐
    ctx.fillStyle = '#4B4478';
    ctx.strokeStyle = '#252142';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.ellipse(24, 29, 21, 5.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // 尖顶
    const g = ctx.createLinearGradient(12, 4, 34, 28);
    g.addColorStop(0, '#6B63A6');
    g.addColorStop(1, '#3A3462');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(11, 28);
    ctx.quadraticCurveTo(18, 12, 29, 3);
    ctx.quadraticCurveTo(30, 15, 37, 28);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // 金色小星
    ctx.fillStyle = '#F7D266';
    ctx.beginPath();
    ctx.arc(23, 17, 2.6, 0, Math.PI * 2);
    ctx.arc(29, 22, 1.8, 0, Math.PI * 2);
    ctx.fill();
  });

  makeCanvas(scene, 'skin-crown', 42, 26, 4, (ctx) => {
    const g = ctx.createLinearGradient(6, 4, 36, 23);
    g.addColorStop(0, '#FCE38A');
    g.addColorStop(0.55, '#E5AE32');
    g.addColorStop(1, '#B37B18');
    ctx.fillStyle = g;
    ctx.strokeStyle = '#6B4410';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(7, 22);
    ctx.lineTo(6, 8);
    ctx.lineTo(14, 15);
    ctx.lineTo(21, 5);
    ctx.lineTo(28, 15);
    ctx.lineTo(36, 8);
    ctx.lineTo(35, 22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // 红宝石点缀
    ctx.fillStyle = '#D93B2B';
    ctx.beginPath();
    ctx.arc(21, 16.5, 2.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5CA8E6';
    ctx.beginPath();
    ctx.arc(12.5, 17.5, 2.0, 0, Math.PI * 2);
    ctx.arc(29.5, 17.5, 2.0, 0, Math.PI * 2);
    ctx.fill();
  });

  // =========================================================================
  // 2. 3 种新敌人（厚涂立体质感 + 明确轮廓辨识度）
  // =========================================================================
  // ① 铁甲刺盔怪（头顶有钢刺，肉球/气球踩会受伤，需铁球或铁球重砸压碎！）
  makeCanvas(scene, 'enemy-armored', 46, 48, 4, (ctx) => {
    // 顶部三根危险金属尖刺
    ctx.fillStyle = '#C9473A';
    ctx.strokeStyle = '#4B1917';
    ctx.lineWidth = 1.8;
    for (const sx of [13, 23, 33]) {
      ctx.beginPath();
      ctx.moveTo(sx - 4.5, 13);
      ctx.lineTo(sx, 2);
      ctx.lineTo(sx + 4.5, 13);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    // 厚重金属盔甲机身
    const bodyG = ctx.createLinearGradient(6, 12, 40, 44);
    bodyG.addColorStop(0, '#8A96A6');
    bodyG.addColorStop(0.5, '#596473');
    bodyG.addColorStop(1, '#363E4A');
    drawRoundedRect(ctx, 5, 12, 36, 33, 6);
    ctx.fillStyle = bodyG;
    ctx.fill();
    ctx.save();
    ctx.clip();
    addPainterlyGrain(ctx, 46, 48, 401, 26, 0.08);
    ctx.restore();
    drawRoundedRect(ctx, 5, 12, 36, 33, 6);
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = '#202630';
    ctx.stroke();

    // 铆钉与怒眼
    ctx.fillStyle = '#C6D2DE';
    for (const [rx, ry] of [[10, 17], [36, 17], [10, 40], [36, 40]]) {
      ctx.beginPath();
      ctx.arc(rx, ry, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#FAF1DC';
    ctx.fillRect(11, 24, 9, 7);
    ctx.fillRect(26, 24, 9, 7);
    ctx.fillStyle = '#D94330';
    ctx.fillRect(14, 26, 4, 4);
    ctx.fillRect(28, 26, 4, 4);
  });

  // ② 浮空晶翼怪（双翼扑动巡航，用气球或弹跳踩头消灭）
  makeCanvas(scene, 'enemy-drone', 58, 42, 4, (ctx) => {
    // 左右半透明翅膀
    ctx.fillStyle = 'rgba(232, 244, 250, 0.86)';
    ctx.strokeStyle = '#4B6B82';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(9, 17, 8, 5, -0.4, 0, Math.PI * 2);
    ctx.ellipse(49, 17, 8, 5, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 紫蓝水晶核心方块
    const g = ctx.createRadialGradient(24, 15, 3, 29, 22, 18);
    g.addColorStop(0, '#9B92D4');
    g.addColorStop(0.65, '#645A9E');
    g.addColorStop(1, '#3C3468');
    drawRoundedRect(ctx, 14, 9, 30, 26, 7);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#241F45';
    ctx.stroke();

    // 亮黄单眼/双眼
    ctx.fillStyle = '#FCE38A';
    ctx.beginPath();
    ctx.arc(23, 22, 3.6, 0, Math.PI * 2);
    ctx.arc(35, 22, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2B1B17';
    ctx.beginPath();
    ctx.arc(23.5, 22, 1.7, 0, Math.PI * 2);
    ctx.arc(35.5, 22, 1.7, 0, Math.PI * 2);
    ctx.fill();
  });

  // ③ 狂奔牛角方块（看见玩家红光蓄力冲锋，撞边界眩晕）
  makeCanvas(scene, 'enemy-charger', 50, 44, 4, (ctx) => {
    // 牛角
    ctx.fillStyle = '#EFE6D2';
    ctx.strokeStyle = '#4D3C2C';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(10, 14);
    ctx.quadraticCurveTo(2, 6, 8, 3);
    ctx.quadraticCurveTo(13, 9, 17, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(40, 14);
    ctx.quadraticCurveTo(48, 6, 42, 3);
    ctx.quadraticCurveTo(37, 9, 33, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 暗红棕厚重机身
    const g = ctx.createLinearGradient(8, 10, 42, 42);
    g.addColorStop(0, '#9E4C3E');
    g.addColorStop(0.6, '#6E312B');
    g.addColorStop(1, '#441D1D');
    drawRoundedRect(ctx, 8, 10, 34, 31, 6);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = '#2A1214';
    ctx.stroke();

    // 凶悍眉眼 + 鼻环
    ctx.fillStyle = '#FFECC4';
    ctx.fillRect(13, 20, 8, 6);
    ctx.fillRect(29, 20, 8, 6);
    ctx.fillStyle = '#2A1214';
    ctx.fillRect(16, 22, 3.5, 3.5);
    ctx.fillRect(30.5, 22, 3.5, 3.5);
    ctx.strokeStyle = '#E8B84A';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(25, 33, 4.2, 0, Math.PI * 2);
    ctx.stroke();
  });

  // =========================================================================
  // 3. 铁球重砸专属可粉碎裂纹石砖（cracked-block）
  // =========================================================================
  makeCanvas(scene, 'cracked-block', 56, 56, 3, (ctx) => {
    const g = ctx.createLinearGradient(2, 2, 54, 54);
    g.addColorStop(0, '#B5A188');
    g.addColorStop(0.55, '#8A7660');
    g.addColorStop(1, '#5D4D40');
    drawRoundedRect(ctx, 2, 2, 52, 52, 6);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.save();
    ctx.clip();
    addPainterlyGrain(ctx, 56, 56, 772, 35, 0.1);
    ctx.restore();

    // 明显发光金橙裂纹 + 中央向下冲击标志，直觉提示“铁球重砸击碎”
    ctx.strokeStyle = '#2E221A';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(12, 4);
    ctx.lineTo(24, 20);
    ctx.lineTo(18, 36);
    ctx.lineTo(29, 52);
    ctx.moveTo(44, 6);
    ctx.lineTo(32, 24);
    ctx.lineTo(48, 38);
    ctx.moveTo(24, 20);
    ctx.lineTo(32, 24);
    ctx.stroke();

    ctx.strokeStyle = '#F7C45A';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    drawRoundedRect(ctx, 2, 2, 52, 52, 6);
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = '#3B2D24';
    ctx.stroke();
  });

  // =========================================================================
  // 4. 终局巨型机械方块王 Boss 贴图（96×96）
  // =========================================================================
  makeCanvas(scene, 'boss-body', 108, 108, 3, (ctx) => {
    // 顶部暗金王冠
    const crownG = ctx.createLinearGradient(24, 2, 84, 26);
    crownG.addColorStop(0, '#FAD97A');
    crownG.addColorStop(1, '#B37820');
    ctx.fillStyle = crownG;
    ctx.strokeStyle = '#4A2F0C';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(24, 24);
    ctx.lineTo(22, 6);
    ctx.lineTo(38, 16);
    ctx.lineTo(54, 3);
    ctx.lineTo(70, 16);
    ctx.lineTo(86, 6);
    ctx.lineTo(84, 24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 厚重装甲主方块
    const bodyG = ctx.createLinearGradient(10, 20, 98, 104);
    bodyG.addColorStop(0, '#6A6578');
    bodyG.addColorStop(0.5, '#464252');
    bodyG.addColorStop(1, '#282532');
    drawRoundedRect(ctx, 10, 22, 88, 82, 12);
    ctx.fillStyle = bodyG;
    ctx.fill();
    ctx.save();
    ctx.clip();
    addPainterlyGrain(ctx, 108, 108, 991, 60, 0.08);
    // 装甲接缝与护板
    ctx.strokeStyle = 'rgba(20,16,28,0.55)';
    ctx.lineWidth = 2.4;
    ctx.strokeRect(18, 30, 72, 66);
    ctx.restore();

    drawRoundedRect(ctx, 10, 22, 88, 82, 12);
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = '#1B1824';
    ctx.stroke();

    // 四角铆钉
    ctx.fillStyle = '#B8C2D1';
    for (const [rx, ry] of [[18, 30], [90, 30], [18, 96], [90, 96]]) {
      ctx.beginPath();
      ctx.arc(rx, ry, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  const makeBossFace = (key, mood) => {
    makeCanvas(scene, key, 108, 108, 3, (ctx) => {
      if (mood === 'stun') {
        ctx.strokeStyle = '#FCE6A4';
        ctx.lineWidth = 4;
        for (const cx of [36, 72]) {
          ctx.beginPath();
          ctx.moveTo(cx - 9, 48);
          ctx.lineTo(cx + 9, 64);
          ctx.moveTo(cx + 9, 48);
          ctx.lineTo(cx - 9, 64);
          ctx.stroke();
        }
        ctx.strokeStyle = '#E89B42';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(54, 82, 9, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        const eyeCol = mood === 'angry' ? '#FF5A3C' : '#F2A33A';
        ctx.fillStyle = '#1A1622';
        ctx.fillRect(24, 46, 24, 18);
        ctx.fillRect(60, 46, 24, 18);
        ctx.fillStyle = eyeCol;
        ctx.fillRect(28, 50, 16, 10);
        ctx.fillRect(64, 50, 16, 10);
        // 怒眉
        ctx.strokeStyle = '#1A1622';
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.moveTo(22, 42);
        ctx.lineTo(50, 50);
        ctx.moveTo(86, 42);
        ctx.lineTo(58, 50);
        ctx.stroke();
        // 锯齿铁嘴
        ctx.fillStyle = '#1A1622';
        ctx.fillRect(30, 74, 48, 16);
        ctx.fillStyle = '#EFE8D8';
        for (let tx = 34; tx < 74; tx += 10) {
          ctx.fillRect(tx, 76, 6, 6);
        }
      }
    });
  };
  makeBossFace('boss-face-normal', 'normal');
  makeBossFace('boss-face-angry', 'angry');
  makeBossFace('boss-face-stun', 'stun');

  // =========================================================================
  // 5. 5 枚成就勋章贴图（通关 / 全星 / 速通金杯 / 无伤心盾 / 未获得）
  // =========================================================================
  const makeMedal = (key, fillTop, fillBot, rim, drawEmblem) => {
    makeCanvas(scene, key, 80, 80, 3, (ctx) => {
      // 飘带
      ctx.fillStyle = rim;
      ctx.beginPath();
      ctx.moveTo(26, 54);
      ctx.lineTo(18, 76);
      ctx.lineTo(31, 69);
      ctx.lineTo(36, 76);
      ctx.lineTo(40, 56);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(54, 54);
      ctx.lineTo(62, 76);
      ctx.lineTo(49, 69);
      ctx.lineTo(44, 76);
      ctx.lineTo(40, 56);
      ctx.closePath();
      ctx.fill();

      // 圆形奖章本体
      const g = ctx.createRadialGradient(32, 28, 4, 40, 38, 28);
      g.addColorStop(0, fillTop);
      g.addColorStop(1, fillBot);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(40, 37, 27, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 3.2;
      ctx.strokeStyle = rim;
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255,250,235,0.52)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(40, 37, 21.5, 0, Math.PI * 2);
      ctx.stroke();

      drawEmblem(ctx);
    });
  };

  makeMedal('medal-locked', '#CFC5B4', '#A69A88', '#6B6054', (ctx) => {
    ctx.strokeStyle = 'rgba(92,80,68,0.65)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(40, 37, 9, 0, Math.PI * 2);
    ctx.stroke();
  });

  makeMedal('medal-clear', '#9AD67E', '#4F8A43', '#2B4E24', (ctx) => {
    ctx.strokeStyle = '#FFF7DE';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(28, 38);
    ctx.lineTo(36, 46);
    ctx.lineTo(53, 28);
    ctx.stroke();
  });

  makeMedal('medal-star', '#FCE692', '#D89624', '#704410', (ctx) => {
    ctx.fillStyle = '#FFF9DE';
    ctx.strokeStyle = '#855012';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 15 : 7;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const px = 40 + Math.cos(a) * r;
      const py = 37 + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  });

  makeMedal('medal-speed', '#9BE0F0', '#3C8AA6', '#1E4C61', (ctx) => {
    ctx.fillStyle = '#FFF9DF';
    ctx.beginPath();
    ctx.moveTo(43, 21);
    ctx.lineTo(29, 39);
    ctx.lineTo(39, 39);
    ctx.lineTo(36, 53);
    ctx.lineTo(51, 35);
    ctx.lineTo(41, 35);
    ctx.closePath();
    ctx.fill();
  });

  makeMedal('medal-nodmg', '#F7A492', '#C73C2D', '#661A16', (ctx) => {
    ctx.fillStyle = '#FFF6DF';
    ctx.beginPath();
    ctx.moveTo(40, 49);
    ctx.bezierCurveTo(26, 40, 26, 26, 34, 26);
    ctx.bezierCurveTo(38, 26, 40, 30, 40, 31);
    ctx.bezierCurveTo(40, 30, 42, 26, 46, 26);
    ctx.bezierCurveTo(54, 26, 54, 40, 40, 49);
    ctx.closePath();
    ctx.fill();
  });

  // =========================================================================
  // 6. 4 种全新物理机关贴图（跷跷板 / 巨型滚石 / 风车与摆锤 / 炸药箱）
  // =========================================================================
  makeCanvas(scene, 'seesaw-plank', 220, 22, 2, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#E3B06B');
    g.addColorStop(0.55, '#BD8240');
    g.addColorStop(1, '#8A5626');
    drawRoundedRect(ctx, 1.5, 1.5, w - 3, h - 3, 6);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.save();
    ctx.clip();
    addPainterlyGrain(ctx, w, h, 501, 40, 0.08);
    // 两侧止滑金属端箍
    ctx.fillStyle = '#6A7585';
    ctx.fillRect(0, 0, 18, h);
    ctx.fillRect(w - 18, 0, 18, h);
    ctx.fillStyle = '#9BA8B8';
    ctx.fillRect(w * 0.5 - 12, 0, 24, h);
    ctx.restore();
    drawRoundedRect(ctx, 1.5, 1.5, w - 3, h - 3, 6);
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = '#4B2B14';
    ctx.stroke();
  });

  makeCanvas(scene, 'seesaw-pivot', 32, 36, 3, (ctx) => {
    ctx.fillStyle = '#5F6978';
    ctx.strokeStyle = '#252B36';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(16, 4);
    ctx.lineTo(29, 32);
    ctx.lineTo(3, 32);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#E8B84A';
    ctx.beginPath();
    ctx.arc(16, 12, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  makeCanvas(scene, 'giant-boulder', 96, 96, 3, (ctx) => {
    const r = 44;
    const g = ctx.createRadialGradient(34, 30, 6, 48, 48, r);
    g.addColorStop(0, '#A69D90');
    g.addColorStop(0.55, '#787068');
    g.addColorStop(1, '#443E3B');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(48, 48, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.clip();
    addPainterlyGrain(ctx, 96, 96, 613, 75, 0.12);
    // 岩纹裂隙与石斑（旋转时视觉冲击力极强）
    ctx.strokeStyle = 'rgba(38, 32, 30, 0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(18, 34);
    ctx.lineTo(42, 46);
    ctx.lineTo(66, 26);
    ctx.moveTo(42, 46);
    ctx.lineTo(54, 76);
    ctx.moveTo(22, 68);
    ctx.lineTo(46, 62);
    ctx.stroke();
    ctx.fillStyle = 'rgba(220, 210, 194, 0.25)';
    ctx.beginPath();
    ctx.ellipse(30, 28, 12, 7, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = '#2B2523';
    ctx.beginPath();
    ctx.arc(48, 48, r, 0, Math.PI * 2);
    ctx.stroke();
  });

  makeCanvas(scene, 'pendulum-bob', 64, 64, 3, (ctx) => {
    // 8 根外圈钢刺
    ctx.fillStyle = '#C74436';
    ctx.strokeStyle = '#4A1816';
    ctx.lineWidth = 1.8;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const tipX = 32 + Math.cos(a) * 30;
      const tipY = 32 + Math.sin(a) * 30;
      const lX = 32 + Math.cos(a - 0.24) * 20;
      const lY = 32 + Math.sin(a - 0.24) * 20;
      const rX = 32 + Math.cos(a + 0.24) * 20;
      const rY = 32 + Math.sin(a + 0.24) * 20;
      ctx.beginPath();
      ctx.moveTo(lX, lY);
      ctx.lineTo(tipX, tipY);
      ctx.lineTo(rX, rY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    const g = ctx.createRadialGradient(25, 24, 3, 32, 32, 20);
    g.addColorStop(0, '#8E99A8');
    g.addColorStop(0.6, '#535D6B');
    g.addColorStop(1, '#2D343F');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(32, 32, 19, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = '#1D222B';
    ctx.stroke();
  });

  makeCanvas(scene, 'windmill-hub', 44, 44, 3, (ctx) => {
    const g = ctx.createRadialGradient(18, 17, 2, 22, 22, 18);
    g.addColorStop(0, '#F4D27C');
    g.addColorStop(0.65, '#C48D32');
    g.addColorStop(1, '#784E16');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(22, 22, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#4A2E0D';
    ctx.stroke();
    ctx.fillStyle = '#5F6978';
    ctx.beginPath();
    ctx.arc(22, 22, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  makeCanvas(scene, 'windmill-blade', 92, 22, 2, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#E8C589');
    g.addColorStop(0.6, '#C28D49');
    g.addColorStop(1, '#8C5C2A');
    drawRoundedRect(ctx, 1.5, 1.5, w - 3, h - 3, 6);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = '#4F3015';
    ctx.stroke();
    ctx.fillStyle = '#FAF2DC';
    ctx.fillRect(10, 4, w - 20, 3);
  });

  makeCanvas(scene, 'bomb-crate', 52, 52, 3, (ctx) => {
    const g = ctx.createLinearGradient(2, 2, 50, 50);
    g.addColorStop(0, '#DC5B42');
    g.addColorStop(0.55, '#B33828');
    g.addColorStop(1, '#751E19');
    drawRoundedRect(ctx, 2, 2, 48, 48, 6);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.save();
    ctx.clip();
    addPainterlyGrain(ctx, 52, 52, 811, 30, 0.09);
    // 醒目黄黑警示带
    ctx.fillStyle = '#F5CC58';
    ctx.fillRect(2, 19, 48, 14);
    ctx.fillStyle = '#2B1F1E';
    ctx.fillRect(2, 18, 48, 2);
    ctx.fillRect(2, 32, 48, 2);
    ctx.restore();
    drawRoundedRect(ctx, 2, 2, 48, 48, 6);
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = '#4A1514';
    ctx.stroke();
    // 中心炸弹火花徽章
    ctx.fillStyle = '#2B1F1E';
    ctx.beginPath();
    ctx.arc(26, 26, 6.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFE484';
    ctx.beginPath();
    ctx.arc(29, 20, 3.2, 0, Math.PI * 2);
    ctx.fill();
  });
}
