import { TUNING } from '../config/tuning.js';
import { UI_PALETTE, hexToInt } from '../gfx/palette.js';
import { synthAudio } from '../audio/synthAudio.js';

/**
 * 利用手绘水彩纸九宫格贴图拼接任意尺寸的自适应纸面面板（全场景共享）
 */
export function ensurePaperPanelTexture(scene, key, w, h) {
  if (scene.textures.exists(key)) return key;
  const srcImg = scene.textures.get('ui-paper-panel')?.getSourceImage();
  const tex = scene.textures.createCanvas(key, Math.ceil(w), Math.ceil(h));
  const ctx = tex.getContext();
  if (srcImg) {
    const sw = srcImg.width;
    const sh = srcImg.height;
    const s = 68;
    const d = Math.min(34, Math.floor(Math.min(w, h) * 0.28));
    const midSW = sw - s * 2;
    const midSH = sh - s * 2;
    const midDW = Math.max(1, w - d * 2);
    const midDH = Math.max(1, h - d * 2);

    ctx.drawImage(srcImg, 0, 0, s, s, 0, 0, d, d);
    ctx.drawImage(srcImg, sw - s, 0, s, s, w - d, 0, d, d);
    ctx.drawImage(srcImg, 0, sh - s, s, s, 0, h - d, d, d);
    ctx.drawImage(srcImg, sw - s, sh - s, s, s, w - d, h - d, d, d);
    ctx.drawImage(srcImg, s, 0, midSW, s, d, 0, midDW, d);
    ctx.drawImage(srcImg, s, sh - s, midSW, s, d, h - d, midDW, d);
    ctx.drawImage(srcImg, 0, s, s, midSH, 0, d, d, midDH);
    ctx.drawImage(srcImg, sw - s, s, s, midSH, w - d, d, d, midDH);
    ctx.drawImage(srcImg, s, s, midSW, midSH, d, d, midDW, midDH);
  }
  tex.refresh();
  return key;
}

/**
 * 创建统一质感的水彩纸手绘立体按钮（带悬停/焦点光环与清脆点击音效）
 */
export function makePaperButton(scene, x, y, w, h, label, onClick, opts = {}) {
  const { variant = 'secondary', keycap = null, fontSize = '25px' } = opts;
  const font = UI_PALETTE.fontFamily;
  const container = scene.add.container(x, y);

  const colors =
    variant === 'primary'
      ? {
          fill: UI_PALETTE.primaryBtn,
          hover: UI_PALETTE.primaryBtnHover,
          depth: UI_PALETTE.primaryBtnDepth,
          outline: UI_PALETTE.primaryBtnOutline,
          text: UI_PALETTE.hudText,
        }
      : variant === 'positive'
        ? {
            fill: UI_PALETTE.positiveBtn,
            hover: UI_PALETTE.positiveBtnHover,
            depth: UI_PALETTE.positiveBtnDepth,
            outline: UI_PALETTE.positiveBtnOutline,
            text: UI_PALETTE.hudText,
          }
        : {
            fill: UI_PALETTE.secondaryBtn,
            hover: UI_PALETTE.secondaryBtnHover,
            depth: UI_PALETTE.secondaryBtnDepth,
            outline: UI_PALETTE.secondaryBtnOutline,
            text: UI_PALETTE.ink,
          };

  const focusRing = scene.add
    .rectangle(0, 0, w + 12, h + 12, 0x000000, 0)
    .setStrokeStyle(3.5, hexToInt(UI_PALETTE.focusRing), 1)
    .setVisible(false);

  const shadow = scene.add
    .rectangle(0, 4, w, h, hexToInt(colors.depth), 1)
    .setStrokeStyle(2, hexToInt(colors.outline), 0.9);

  const face = scene.add
    .rectangle(0, 0, w, h, hexToInt(colors.fill), 1)
    .setStrokeStyle(2.2, hexToInt(colors.outline), 1)
    .setInteractive({ useHandCursor: true });

  const textObj = scene.add
    .text(keycap ? -18 : 0, -1, label, {
      fontFamily: font,
      fontSize,
      color: colors.text,
      fontStyle: 'bold',
    })
    .setOrigin(0.5);

  const items = [focusRing, shadow, face, textObj];

  if (keycap) {
    const capW = Math.max(32, keycap.length * 10 + 14);
    const capX = w * 0.5 - capW * 0.5 - 12;
    const capBg = scene.add
      .rectangle(capX, 0, capW, 24, hexToInt(UI_PALETTE.keycapBg), 0.94)
      .setStrokeStyle(1.4, hexToInt(UI_PALETTE.keycapBorder), 1);
    const capTxt = scene.add
      .text(capX, -0.5, keycap, {
        fontFamily: font,
        fontSize: '13px',
        color: UI_PALETTE.ink,
        fontStyle: 'bold',
      })
      .setOrigin(0.5);
    items.push(capBg, capTxt);
  }

  container.add(items);

  face.on('pointerover', () => {
    face.setFillStyle(hexToInt(colors.hover), 1);
    container.setScale(1.025);
    synthAudio.playUiHover();
  });
  face.on('pointerout', () => {
    face.setFillStyle(hexToInt(colors.fill), 1);
    face.setY(0);
    textObj.setY(-1);
    container.setScale(1);
  });
  face.on('pointerdown', () => {
    synthAudio.unlock();
    synthAudio.playUiClick();
    face.setY(2);
    textObj.setY(1);
    onClick?.();
  });
  face.on('pointerup', () => {
    face.setY(0);
    textObj.setY(-1);
  });

  return {
    container,
    face,
    textObj,
    onClick: () => {
      synthAudio.unlock();
      synthAudio.playUiClick();
      onClick?.();
    },
    setLabel: (txt) => textObj.setText(txt),
    setVisible: (v) => container.setVisible(v),
    setFocused: (focused) => {
      focusRing.setVisible(focused);
      container.setScale(focused ? 1.03 : 1);
    },
  };
}

/**
 * 经典卡通圆形虹膜收合/展开转场（Iris Wipe）
 * 用纯 Graphics + GeometryMask / 环形遮罩绘制，零额外纹理分配，兼容 WebGL 与 Canvas
 */
export function playIrisOut(scene, { x = TUNING.VIEW_WIDTH * 0.5, y = TUNING.VIEW_HEIGHT * 0.5, duration = 360, onComplete } = {}) {
  const W = TUNING.VIEW_WIDTH;
  const H = TUNING.VIEW_HEIGHT;
  const maxR = Math.hypot(W, H) * 0.72;
  const overlay = scene.add.graphics().setDepth(999).setScrollFactor(0);
  const state = { r: maxR };

  const redraw = () => {
    overlay.clear();
    overlay.fillStyle(hexToInt(UI_PALETTE.dimOverlay), 1);
    if (state.r <= 2) {
      overlay.fillRect(0, 0, W, H);
      return;
    }
    // 用粗描边圆环完美模拟从外向内收拢的虹膜黑幕
    const strokeW = Math.max(2, maxR * 2);
    overlay.lineStyle(strokeW, hexToInt(UI_PALETTE.dimOverlay), 1);
    overlay.strokeCircle(x, y, state.r + strokeW * 0.5);
  };
  redraw();

  scene.tweens.add({
    targets: state,
    r: 0,
    duration,
    ease: 'Cubic.easeIn',
    onUpdate: redraw,
    onComplete: () => {
      onComplete?.();
      // 保留一小帧避免场景切换瞬间闪白
      scene.time?.delayedCall(60, () => overlay.destroy());
    },
  });
  return overlay;
}

export function playIrisIn(scene, { x = TUNING.VIEW_WIDTH * 0.5, y = TUNING.VIEW_HEIGHT * 0.5, duration = 420, onComplete } = {}) {
  const W = TUNING.VIEW_WIDTH;
  const H = TUNING.VIEW_HEIGHT;
  const maxR = Math.hypot(W, H) * 0.72;
  const overlay = scene.add.graphics().setDepth(999).setScrollFactor(0);
  const state = { r: 0 };

  const redraw = () => {
    overlay.clear();
    if (state.r <= 2) {
      overlay.fillStyle(hexToInt(UI_PALETTE.dimOverlay), 1);
      overlay.fillRect(0, 0, W, H);
      return;
    }
    const strokeW = Math.max(2, maxR * 2);
    overlay.lineStyle(strokeW, hexToInt(UI_PALETTE.dimOverlay), 1);
    overlay.strokeCircle(x, y, state.r + strokeW * 0.5);
  };
  redraw();

  scene.tweens.add({
    targets: state,
    r: maxR,
    duration,
    ease: 'Cubic.easeOut',
    onUpdate: redraw,
    onComplete: () => {
      overlay.destroy();
      onComplete?.();
    },
  });
  return overlay;
}
