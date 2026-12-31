import Phaser from 'phaser';
import { TUNING } from '../config/tuning.js';
import { LEVELS } from '../rules/levelData.js';
import { getBallForm } from '../rules/ballFeel.js';
import {
  UI_PALETTE,
  BALL_PALETTES,
  PROP_PALETTE,
  getThemePalette,
  hexToInt,
} from '../gfx/palette.js';
import { formatTimeMs } from '../rules/gameState.js';
import { getLevelParTimeMs, formatParDeltaMs, isLevelUnlocked } from '../rules/medals.js';
import { synthAudio } from '../audio/synthAudio.js';

/**
 * 利用手绘水彩纸九宫格贴图拼接任意尺寸的自适应纸面面板（兼容 WebGL 与 Canvas2D）
 */
function ensurePaperPanelTexture(scene, key, w, h) {
  if (scene.textures.exists(key)) return key;
  const srcImg = scene.textures.get('ui-paper-panel')?.getSourceImage();
  const tex = scene.textures.createCanvas(key, Math.ceil(w), Math.ceil(h));
  const ctx = tex.getContext();
  if (srcImg) {
    const sw = srcImg.width;
    const sh = srcImg.height;
    const s = 68; // 源图 288x288 的九宫格切边
    const d = Math.min(34, Math.floor(Math.min(w, h) * 0.28));
    const midSW = sw - s * 2;
    const midSH = sh - s * 2;
    const midDW = Math.max(1, w - d * 2);
    const midDH = Math.max(1, h - d * 2);

    // 四角
    ctx.drawImage(srcImg, 0, 0, s, s, 0, 0, d, d);
    ctx.drawImage(srcImg, sw - s, 0, s, s, w - d, 0, d, d);
    ctx.drawImage(srcImg, 0, sh - s, s, s, 0, h - d, d, d);
    ctx.drawImage(srcImg, sw - s, sh - s, s, s, w - d, h - d, d, d);
    // 四边
    ctx.drawImage(srcImg, s, 0, midSW, s, d, 0, midDW, d);
    ctx.drawImage(srcImg, s, sh - s, midSW, s, d, h - d, midDW, d);
    ctx.drawImage(srcImg, 0, s, s, midSH, 0, d, d, midDH);
    ctx.drawImage(srcImg, sw - s, s, s, midSH, w - d, d, d, midDH);
    // 中心
    ctx.drawImage(srcImg, s, s, midSW, midSH, d, d, midDW, midDH);
  }
  tex.refresh();
  return key;
}

export default class HudScene extends Phaser.Scene {
  constructor() {
    super('hud');
  }

  init() {
    this.debugEnabled = Boolean(this.registry.get('debugEnabled'));
    this.debugVisible = false;
    this.pauseVisible = false;
    this.levelSelectVisible = false;
    this.winVisible = false;
    this.isMuted = false;
    this.touchMode = Boolean(this.registry.get('touchControlsVisible'));
    this.currentLevelIndex = 0;
    this.currentBall = 'flesh';
    this.unlockedBalls = new Set(['flesh']);
    this.ballSlots = [];
    this.levelCards = [];
    this.pauseButtons = [];
    this.winButtons = [];
    this.focusGroup = null;
    this.focusIndex = 0;
    this.lastPadNavMs = 0;
    this.lastPadConfirmDown = false;
    this.lastPadCancelDown = false;
  }

  get isMenuOpen() {
    return this.pauseVisible || this.levelSelectVisible || this.winVisible;
  }

  create() {
    const W = TUNING.VIEW_WIDTH; // 1920
    const H = TUNING.VIEW_HEIGHT; // 1080
    const font = UI_PALETTE.fontFamily;

    // -------------------------------------------------------------------------
    // 1. 极简无顶栏 HUD：左上红心 + 星星进度；右上计时 + 手绘暂停图标
    // -------------------------------------------------------------------------
    this.heartIcons = [];
    for (let i = 0; i < TUNING.MAX_HEARTS; i++) {
      const icon = this.add.image(56 + i * 48, 52, 'ui-heart-full')
        .setDisplaySize(40, 38)
        .setDepth(12);
      this.heartIcons.push(icon);
    }

    const starTex = this.textures.exists('art-prop-star') ? 'art-prop-star' : 'star';
    this.starIcon = this.add.image(232, 52, starTex)
      .setDisplaySize(38, 38)
      .setDepth(12);

    this.starsText = this.add.text(260, 52, '0 / 8', {
      fontFamily: font,
      fontSize: '30px',
      color: UI_PALETTE.hudText,
      fontStyle: 'bold',
      stroke: UI_PALETTE.hudStroke,
      strokeThickness: 6,
    }).setOrigin(0, 0.5).setDepth(12);

    this.timerText = this.add.text(W - 118, 52, '00:00', {
      fontFamily: font,
      fontSize: '29px',
      color: UI_PALETTE.hudText,
      fontStyle: 'bold',
      stroke: UI_PALETTE.hudStroke,
      strokeThickness: 6,
    }).setOrigin(1, 0.5).setDepth(12);

    this.pauseIconBtn = this.add.image(W - 60, 52, 'ui-pause')
      .setDisplaySize(50, 50)
      .setDepth(12);
    this.pauseHitZone = this.add.zone(W - 60, 52, 116, 116)
      .setDepth(13)
      .setInteractive({ useHandCursor: true });
    this.pauseHitZone.on('pointerover', () => {
      const target = this.touchMode ? 68 : 54;
      this.tweens.add({ targets: this.pauseIconBtn, displayWidth: target, displayHeight: target, duration: 90 });
    });
    this.pauseHitZone.on('pointerout', () => {
      const s = this.touchMode ? 62 : 50;
      this.pauseIconBtn.setDisplaySize(s, s);
    });
    this.pauseHitZone.on('pointerdown', () => {
      if (!this.winVisible) this.togglePause();
    });

    // -------------------------------------------------------------------------
    // 1b. 桌面端顶部居中三球切换栏（触控模式隐藏，由右下拇指栏接管避免重复）
    // -------------------------------------------------------------------------
    this._buildBallDock(W);

    // -------------------------------------------------------------------------
    // 2. 开局画面淡入遮罩与 2.5 秒关卡标题卡（不常驻）
    // -------------------------------------------------------------------------
    this.fadeVeil = this.add.rectangle(W / 2, H / 2, W, H, hexToInt(UI_PALETTE.dimOverlay), 0)
      .setDepth(18);

    this.titleCard = this.add.container(W / 2, 260).setAlpha(0).setDepth(19);
    this.titleCardMain = this.add.text(0, -18, '', {
      fontFamily: font,
      fontSize: '58px',
      color: UI_PALETTE.hudText,
      fontStyle: 'bold',
      stroke: UI_PALETTE.hudStroke,
      strokeThickness: 8,
    }).setOrigin(0.5);
    this.titleCardLine = this.add.rectangle(0, 26, 260, 3, hexToInt(UI_PALETTE.focusRing), 0.92);
    this.titleCardSub = this.add.text(0, 56, '', {
      fontFamily: font,
      fontSize: '26px',
      color: UI_PALETTE.hudText,
      fontStyle: 'bold',
      stroke: UI_PALETTE.hudStroke,
      strokeThickness: 6,
    }).setOrigin(0.5);
    this.titleCard.add([this.titleCardMain, this.titleCardLine, this.titleCardSub]);

    // -------------------------------------------------------------------------
    // 3. 水彩纸短提示 Toast
    // -------------------------------------------------------------------------
    this.toastContainer = this.add.container(W / 2, 152).setAlpha(0).setDepth(22);
    this.toastBgKey = ensurePaperPanelTexture(this, 'hud-toast-paper', 460, 58);
    this.toastBg = this.add.image(0, 0, this.toastBgKey).setDisplaySize(460, 58);
    this.toastText = this.add.text(0, -1, '', {
      fontFamily: font,
      fontSize: '23px',
      color: UI_PALETTE.ink,
      fontStyle: 'bold',
    }).setOrigin(0.5);
    this.toastContainer.add([this.toastBg, this.toastText]);

    // -------------------------------------------------------------------------
    // 4. 调试面板（仅 URL 带 ?debug=1 时允许打开，不使用等宽字体）
    // -------------------------------------------------------------------------
    const dbgKey = ensurePaperPanelTexture(this, 'hud-debug-paper', 560, 250);
    this.debugBg = this.add.image(34, 102, dbgKey)
      .setOrigin(0, 0)
      .setAlpha(0.94)
      .setVisible(false)
      .setDepth(15);
    this.debugText = this.add.text(58, 122, '', {
      fontFamily: font,
      fontSize: '19px',
      color: UI_PALETTE.ink,
      lineSpacing: 6,
    }).setVisible(false).setDepth(16);

    // -------------------------------------------------------------------------
    // 5. 暂停菜单 / 选关面板 / 通关结算面板
    // -------------------------------------------------------------------------
    this._buildPausePanel(W, H);
    this._buildLevelSelectPanel(W, H);
    this._buildWinPanel(W, H);

    // 菜单方向键、回车、Esc 与手柄导航
    this._bindMenuKeyboard();

    // 事件绑定
    const onHudSync = (payload) => this._syncSummary(payload);
    const onTitleCard = (info) => this._showTitleCard(info);
    const onToast = (msg) => this._showToast(msg);
    const onDebug = (info) => this._updateDebug(info);
    const onWin = (summary) => this._showWin(summary);
    const onMuteChanged = (muted) => {
      this.isMuted = Boolean(muted);
      this._refreshPauseLabels();
    };
    const onResetUi = () => {
      this.winVisible = false;
      this.winPanel.setVisible(false);
      this.pauseVisible = false;
      this.pausePanel.setVisible(false);
      this.levelSelectVisible = false;
      this.levelSelectPanel.setVisible(false);
      this._clearFocus();
      this._emitMenuState();
    };
    const onToggleLevelSelect = () => this.toggleLevelSelect();
    const onTogglePause = () => this.togglePause();
    const onTouchModeChanged = (enabled) => {
      this.touchMode = Boolean(enabled);
      this._refreshTouchModeUi();
    };

    this.events.on('hud-sync', onHudSync);
    this.events.on('show-title-card', onTitleCard);
    this.events.on('toast', onToast);
    this.events.on('debug-info', onDebug);
    this.events.on('level-won', onWin);
    this.events.on('mute-changed', onMuteChanged);
    this.events.on('reset-ui', onResetUi);
    this.events.on('toggle-level-select', onToggleLevelSelect);
    this.events.on('toggle-pause', onTogglePause);
    this.events.on('touch-mode-changed', onTouchModeChanged);

    this._buildMinimap(W);
    this._buildBossBar(W);
    const onMinimapStatic = (snap) => this._setMinimapStatic(snap);
    const onMinimapPlayer = (info) => this._updateMinimapPlayer(info);
    const onBossSync = (info) => this._syncBossBar(info);
    this.events.on('minimap-static', onMinimapStatic);
    this.events.on('minimap-player', onMinimapPlayer);
    this.events.on('boss-sync', onBossSync);

    this.events.once('shutdown', () => {
      this.events.off('hud-sync', onHudSync);
      this.events.off('show-title-card', onTitleCard);
      this.events.off('toast', onToast);
      this.events.off('debug-info', onDebug);
      this.events.off('level-won', onWin);
      this.events.off('mute-changed', onMuteChanged);
      this.events.off('reset-ui', onResetUi);
      this.events.off('toggle-level-select', onToggleLevelSelect);
      this.events.off('toggle-pause', onTogglePause);
      this.events.off('touch-mode-changed', onTouchModeChanged);
      this.events.off('minimap-static', onMinimapStatic);
      this.events.off('minimap-player', onMinimapPlayer);
      this.events.off('boss-sync', onBossSync);
      if (this._onMenuKeyDown) {
        this.input?.keyboard?.off('keydown', this._onMenuKeyDown);
      }
    });

    this._refreshTouchModeUi();
    this._emitMenuState();
    const initial = this.registry.get('hudState');
    if (initial) this._syncSummary(initial);
    const initialMap = this.registry.get('minimapStatic');
    if (initialMap) this._setMinimapStatic(initialMap);
  }

  _buildBallDock(W) {
    const font = UI_PALETTE.fontFamily;
    const dockW = 296;
    const dockH = 78;
    const dockKey = ensurePaperPanelTexture(this, 'hud-ball-dock-paper', dockW, dockH);
    this.ballDock = this.add.container(W / 2, 54).setDepth(12);
    const bg = this.add.image(0, 0, dockKey).setDisplaySize(dockW, dockH).setAlpha(0.94);
    this.ballDock.add(bg);

    const order = TUNING.BALL_ORDER || ['flesh', 'balloon', 'iron'];
    this.ballSlots = [];
    order.forEach((ballType, idx) => {
      const form = getBallForm(ballType, TUNING);
      const sx = (idx - 1) * 90;
      const slot = this.add.container(sx, 0);

      const focusRing = this.add.rectangle(0, 0, 80, 62, 0x000000, 0)
        .setStrokeStyle(3.5, hexToInt(UI_PALETTE.focusRing), 1)
        .setVisible(false);
      const slotBg = this.add.rectangle(0, 0, 74, 56, hexToInt(UI_PALETTE.paperWarm), 0.92)
        .setStrokeStyle(1.8, hexToInt(UI_PALETTE.paperBorder), 0.6)
        .setInteractive({ useHandCursor: true });
      const artBallKey = `art-hero-${ballType}`;
      const iconKey = this.textures.exists(artBallKey) ? artBallKey : `ui-ball-icon-${ballType}`;
      const icon = this.add.image(-6, 0, iconKey).setDisplaySize(40, 40);
      const lockIcon = this.add.image(16, 12, 'ui-lock').setDisplaySize(18, 20).setVisible(true);
      const keyBadgeBg = this.add.rectangle(22, -16, 20, 19, hexToInt(UI_PALETTE.keycapBg), 1)
        .setStrokeStyle(1.2, hexToInt(UI_PALETTE.keycapBorder), 1);
      const keyBadgeTxt = this.add.text(22, -16.5, form.keyHint, {
        fontFamily: font,
        fontSize: '13px',
        color: UI_PALETTE.ink,
        fontStyle: 'bold',
      }).setOrigin(0.5);
      const nameTxt = this.add.text(19, 13, form.name.slice(0, 1), {
        fontFamily: font,
        fontSize: '13px',
        color: UI_PALETTE.inkMuted,
        fontStyle: 'bold',
      }).setOrigin(0.5).setVisible(false);

      slotBg.on('pointerdown', () => {
        this.scene.get('play')?.events.emit('switch-ball', ballType);
      });

      slot.add([focusRing, slotBg, icon, lockIcon, keyBadgeBg, keyBadgeTxt, nameTxt]);
      this.ballDock.add(slot);
      this.ballSlots.push({
        ballType,
        slot,
        focusRing,
        slotBg,
        icon,
        lockIcon,
        nameTxt,
      });
    });
  }

  _refreshBallDock() {
    if (!this.ballSlots?.length) return;
    for (const entry of this.ballSlots) {
      const unlocked = this.unlockedBalls.has(entry.ballType);
      const active = unlocked && this.currentBall === entry.ballType;
      entry.focusRing.setVisible(active);
      entry.slot.setScale(active ? 1.07 : 1);
      entry.icon.setAlpha(unlocked ? 1 : 0.34);
      entry.lockIcon.setVisible(!unlocked);
      entry.nameTxt.setVisible(unlocked);
      entry.slotBg.setFillStyle(
        hexToInt(active ? UI_PALETTE.hudText : UI_PALETTE.paperWarm),
        unlocked ? 0.96 : 0.72
      );
    }
  }

  _buildMinimap(W) {
    this.minimapData = null;
    this.minimapKeyDots = new Map();
    this.minimapContainer = this.add.container(W - 118, 134).setDepth(11).setVisible(false);
    this.minimapBg = this.add.graphics();
    this.minimapTerrain = this.add.graphics();
    this.minimapGoalDot = this.add.circle(0, 0, 4.5, hexToInt(PROP_PALETTE.goal.flagTrim), 1)
      .setStrokeStyle(1.4, hexToInt(UI_PALETTE.ink), 1);
    this.minimapPlayerDot = this.add.circle(0, 0, 4.2, hexToInt(BALL_PALETTES.flesh.base), 1)
      .setStrokeStyle(1.4, hexToInt(UI_PALETTE.hudText), 1);
    this.minimapContainer.add([
      this.minimapBg,
      this.minimapTerrain,
      this.minimapGoalDot,
      this.minimapPlayerDot,
    ]);
  }

  _setMinimapStatic(snap) {
    if (!this.minimapContainer) return;
    for (const d of this.minimapKeyDots.values()) d.destroy();
    this.minimapKeyDots.clear();

    if (!snap || !snap.enabled) {
      this.minimapData = null;
      this.minimapContainer.setVisible(false);
      return;
    }

    const maxW = 164;
    const maxH = 82;
    const scale = Math.min(maxW / snap.worldW, maxH / snap.worldH);
    const mw = Math.max(84, Math.round(snap.worldW * scale));
    const mh = Math.max(38, Math.round(snap.worldH * scale));
    const ox = -mw * 0.5;
    const oy = -mh * 0.5;

    this.minimapData = { ...snap, scale, ox, oy, mw, mh };
    this.minimapContainer.setPosition(TUNING.VIEW_WIDTH - 36 - mw * 0.5, 96 + mh * 0.5);

    this.minimapBg.clear();
    this.minimapBg.fillStyle(hexToInt(UI_PALETTE.paperBg), 0.72);
    this.minimapBg.lineStyle(2, hexToInt(UI_PALETTE.paperBorder), 0.78);
    this.minimapBg.fillRoundedRect(ox - 6, oy - 6, mw + 12, mh + 12, 8);
    this.minimapBg.strokeRoundedRect(ox - 6, oy - 6, mw + 12, mh + 12, 8);

    this.minimapTerrain.clear();
    this.minimapTerrain.fillStyle(hexToInt(UI_PALETTE.inkMuted), 0.58);
    for (const p of snap.platforms || []) {
      const rx = ox + (p.x - p.w * 0.5) * scale;
      const ry = oy + (p.y - p.h * 0.5) * scale;
      const rw = Math.max(1.5, p.w * scale);
      const rh = Math.max(1.5, p.h * scale);
      this.minimapTerrain.fillRect(rx, ry, rw, rh);
    }
    this.minimapTerrain.fillStyle(hexToInt(UI_PALETTE.focusRing), 0.65);
    for (const ow of snap.oneWayPlatforms || []) {
      const rx = ox + (ow.x - ow.w * 0.5) * scale;
      const ry = oy + (ow.y - ow.h * 0.5) * scale;
      this.minimapTerrain.fillRect(rx, ry, Math.max(2, ow.w * scale), 1.8);
    }

    for (const ky of snap.keys || []) {
      const pair = PROP_PALETTE.switchGatePairs[ky.pairIdx % PROP_PALETTE.switchGatePairs.length];
      const dot = this.add.circle(
        ox + ky.x * scale,
        oy + ky.y * scale,
        3.4,
        hexToInt(pair.fill),
        1
      ).setStrokeStyle(1, hexToInt(UI_PALETTE.ink), 1);
      this.minimapContainer.add(dot);
      this.minimapKeyDots.set(ky.id, dot);
    }

    this.minimapGoalDot.setPosition(ox + snap.goal.x * scale, oy + snap.goal.y * scale);
    this.minimapContainer.bringToTop(this.minimapPlayerDot);
    this.minimapContainer.setVisible(!this.isMenuOpen);
  }

  _updateMinimapPlayer(info) {
    if (!this.minimapData || !this.minimapContainer) return;
    if (this.isMenuOpen) {
      this.minimapContainer.setVisible(false);
      return;
    }
    this.minimapContainer.setVisible(true);
    const { scale, ox, oy } = this.minimapData;
    this.minimapPlayerDot.setPosition(ox + info.x * scale, oy + info.y * scale);
    const bPal = BALL_PALETTES[info.ballType] || BALL_PALETTES.flesh;
    this.minimapPlayerDot.setFillStyle(hexToInt(bPal.base), 1);
  }

  _refreshTouchModeUi() {
    if (this.ballDock) {
      this.ballDock.setVisible(!this.touchMode);
    }
    if (this.pauseIconBtn) {
      const s = this.touchMode ? 62 : 50;
      this.pauseIconBtn.setDisplaySize(s, s);
    }
    this.pauseTouchBtn?.setLabel(this.touchMode ? '触控：开' : '触控：关');
    if (this.pauseGuideTouch) this.pauseGuideTouch.setVisible(this.touchMode);
    if (this.pauseGuideDesktop) this.pauseGuideDesktop.setVisible(!this.touchMode);
  }

  /**
   * 统一按钮组件：带底部厚度的手绘平涂按钮 + 底部小号键帽提示 + 独立焦点框
   */
  _makePaperButton(x, y, w, h, label, onClick, opts = {}) {
    const variant = opts.variant || 'secondary';
    const keycap = opts.keycap || null;
    const font = UI_PALETTE.fontFamily;

    const styles = {
      primary: {
        fill: UI_PALETTE.primaryBtn,
        hover: UI_PALETTE.primaryBtnHover,
        depth: UI_PALETTE.primaryBtnDepth,
        outline: UI_PALETTE.primaryBtnOutline,
        text: UI_PALETTE.hudText,
      },
      positive: {
        fill: UI_PALETTE.positiveBtn,
        hover: UI_PALETTE.positiveBtnHover,
        depth: UI_PALETTE.positiveBtnDepth,
        outline: UI_PALETTE.positiveBtnOutline,
        text: UI_PALETTE.hudText,
      },
      secondary: {
        fill: UI_PALETTE.secondaryBtn,
        hover: UI_PALETTE.secondaryBtnHover,
        depth: UI_PALETTE.secondaryBtnDepth,
        outline: UI_PALETTE.secondaryBtnOutline,
        text: UI_PALETTE.ink,
      },
    };
    const st = styles[variant] || styles.secondary;

    const container = this.add.container(x, y);
    const depthH = 6;

    const focusRing = this.add.rectangle(0, 2, w + 12, h + depthH + 10, 0x000000, 0)
      .setStrokeStyle(3.5, hexToInt(UI_PALETTE.focusRing), 1)
      .setVisible(false);

    const depthBar = this.add.rectangle(0, depthH * 0.5 + 1, w, h, hexToInt(st.depth), 1)
      .setStrokeStyle(2, hexToInt(st.outline), 1);

    const face = this.add.rectangle(0, -depthH * 0.5, w, h, hexToInt(st.fill), 1)
      .setStrokeStyle(2, hexToInt(st.outline), 1)
      .setInteractive({ useHandCursor: true });

    const textObj = this.add.text(0, -depthH * 0.5 - 1, label, {
      fontFamily: font,
      fontSize: opts.fontSize || '24px',
      color: st.text,
      fontStyle: 'bold',
    }).setOrigin(0.5);

    const items = [focusRing, depthBar, face, textObj];

    if (keycap) {
      const capW = Math.max(36, keycap.length * 13 + 18);
      const capY = h * 0.5 + 21;
      const capDepth = this.add.rectangle(0, capY + 2, capW, 24, hexToInt(UI_PALETTE.keycapDepth), 1)
        .setStrokeStyle(1.4, hexToInt(UI_PALETTE.keycapBorder), 1);
      const capFace = this.add.rectangle(0, capY, capW, 24, hexToInt(UI_PALETTE.keycapBg), 1)
        .setStrokeStyle(1.4, hexToInt(UI_PALETTE.keycapBorder), 1);
      const capTxt = this.add.text(0, capY - 0.5, keycap, {
        fontFamily: font,
        fontSize: '14px',
        color: UI_PALETTE.inkMuted,
        fontStyle: 'bold',
      }).setOrigin(0.5);
      items.push(capDepth, capFace, capTxt);
    }

    container.add(items);

    const btn = {
      container,
      face,
      textObj,
      focusRing,
      st,
      onClick,
      setLabel: (nextText) => textObj.setText(nextText),
      setFocused: (focused) => {
        focusRing.setVisible(focused);
        container.setScale(focused ? 1.03 : 1);
      },
      setVisible: (vis) => container.setVisible(vis),
    };

    face.on('pointerover', () => {
      face.setFillStyle(hexToInt(st.hover), 1);
    });
    face.on('pointerout', () => {
      face.setFillStyle(hexToInt(st.fill), 1);
      face.setY(-depthH * 0.5);
      textObj.setY(-depthH * 0.5 - 1);
    });
    face.on('pointerdown', () => {
      face.setY(1);
      textObj.setY(0);
      onClick();
    });
    face.on('pointerup', () => {
      face.setY(-depthH * 0.5);
      textObj.setY(-depthH * 0.5 - 1);
    });

    return btn;
  }

  _makeKeycapRow(x, y, keys, desc) {
    const font = UI_PALETTE.fontFamily;
    const row = this.add.container(x, y);
    let cursorX = 0;
    for (const k of keys) {
      const kw = Math.max(36, k.length * 14 + 18);
      const depth = this.add.rectangle(cursorX + kw * 0.5, 2, kw, 28, hexToInt(UI_PALETTE.keycapDepth), 1)
        .setStrokeStyle(1.5, hexToInt(UI_PALETTE.keycapBorder), 1);
      const face = this.add.rectangle(cursorX + kw * 0.5, 0, kw, 28, hexToInt(UI_PALETTE.keycapBg), 1)
        .setStrokeStyle(1.5, hexToInt(UI_PALETTE.keycapBorder), 1);
      const txt = this.add.text(cursorX + kw * 0.5, -1, k, {
        fontFamily: font,
        fontSize: '15px',
        color: UI_PALETTE.ink,
        fontStyle: 'bold',
      }).setOrigin(0.5);
      row.add([depth, face, txt]);
      cursorX += kw + 8;
    }
    const label = this.add.text(cursorX + 6, 0, desc, {
      fontFamily: font,
      fontSize: '19px',
      color: UI_PALETTE.inkMuted,
      fontStyle: 'bold',
    }).setOrigin(0, 0.5);
    row.add(label);
    return row;
  }

  _buildPausePanel(W, H) {
    const font = UI_PALETTE.fontFamily;
    this.pausePanel = this.add.container(W / 2, H / 2).setVisible(false).setDepth(32);

    const dim = this.add.rectangle(0, 0, W, H, hexToInt(UI_PALETTE.dimOverlay), 0.48)
      .setInteractive();
    const panelW = 860;
    const panelH = this.debugEnabled ? 620 : 560;
    const paperKey = ensurePaperPanelTexture(this, `pause-paper-${panelW}x${panelH}`, panelW, panelH);
    const panelBg = this.add.image(0, 0, paperKey);

    const header = this.add.text(0, -panelH * 0.5 + 56, '暂 停', {
      fontFamily: font,
      fontSize: '44px',
      color: UI_PALETTE.ink,
      fontStyle: 'bold',
    }).setOrigin(0.5);

    const dividerTop = this.add.rectangle(0, -panelH * 0.5 + 98, panelW - 120, 2, hexToInt(UI_PALETTE.paperBorder), 0.28);

    const btnResume = this._makePaperButton(-234, -104, 206, 58, '继续冒险', () => {
      this.togglePause(false);
    }, { variant: 'primary', keycap: 'Esc / P' });

    const btnRestart = this._makePaperButton(0, -104, 206, 58, '重新开始', () => {
      this.togglePause(false);
      this.scene.get('play')?.events.emit('restart-run');
    }, { variant: 'secondary', keycap: 'R' });

    const btnSelect = this._makePaperButton(234, -104, 206, 58, '选择关卡', () => {
      this.togglePause(false);
      this.toggleLevelSelect(true);
    }, { variant: 'secondary', keycap: 'L' });

    const btnMute = this._makePaperButton(
      -234,
      10,
      206,
      54,
      '声音：开',
      () => {
        this.scene.get('play')?.events.emit('toggle-mute');
      },
      { variant: 'secondary', keycap: 'M' }
    );
    this.pauseMuteBtn = btnMute;

    const btnWorldMap = this._makePaperButton(
      0,
      10,
      206,
      54,
      '冒险地图',
      () => {
        this.togglePause(false);
        this.scene.get('play')?.events.emit('go-world-map');
      },
      { variant: 'positive' }
    );

    const btnTouch = this._makePaperButton(
      234,
      10,
      206,
      54,
      this.touchMode ? '触控：开' : '触控：关',
      () => {
        this.game.events.emit('set-touch-controls', !this.touchMode, true);
      },
      { variant: 'secondary' }
    );
    this.pauseTouchBtn = btnTouch;

    const btnList = [btnResume, btnRestart, btnSelect, btnMute, btnWorldMap, btnTouch];

    if (this.debugEnabled) {
      const btnDebug = this._makePaperButton(0, 84, 206, 48, '调试：关', () => {
        this.toggleDebug();
      }, { variant: 'secondary', keycap: 'H' });
      this.pauseDebugBtn = btnDebug;
      btnList.push(btnDebug);
    }

    this.pauseButtons = btnList;

    // 完整按键表（桌面）与触控提示（手机）
    const guideY = this.debugEnabled ? 132 : 108;
    const dividerBot = this.add.rectangle(0, guideY - 12, panelW - 120, 2, hexToInt(UI_PALETTE.paperBorder), 0.25);
    const guideTitle = this.add.text(0, guideY + 12, '操作说明', {
      fontFamily: font,
      fontSize: '23px',
      color: UI_PALETTE.ink,
      fontStyle: 'bold',
    }).setOrigin(0.5);

    this.pauseGuideDesktop = this.add.container(0, 0);
    const row1 = this._makeKeycapRow(-360, guideY + 60, ['←', '→', 'A', 'D'], '滚动');
    const row2 = this._makeKeycapRow(12, guideY + 60, ['空格', 'W', '↑'], '跳跃 / 划水');
    const row3 = this._makeKeycapRow(-360, guideY + 110, ['1', '2', '3', 'Q', 'E'], '切换球体');
    const row4 = this._makeKeycapRow(12, guideY + 110, ['↓', 'S'], '铁球空中重砸');
    this.pauseGuideDesktop.add([row1, row2, row3, row4]);

    this.pauseGuideTouch = this.add.text(0, guideY + 78, '左下滑动滚动  ·  右下大键跳跃 / 划水\n上方三枚圆钮切换肉球 / 气球 / 铁球（铁球时显示「重砸」按钮）', {
      fontFamily: font,
      fontSize: '22px',
      color: UI_PALETTE.inkMuted,
      fontStyle: 'bold',
      align: 'center',
      lineSpacing: 12,
    }).setOrigin(0.5).setVisible(false);

    this.pausePanel.add([
      dim,
      panelBg,
      header,
      dividerTop,
      ...btnList.map((b) => b.container),
      dividerBot,
      guideTitle,
      this.pauseGuideDesktop,
      this.pauseGuideTouch,
    ]);
  }

  _buildLevelSelectPanel(W, H) {
    const font = UI_PALETTE.fontFamily;
    this.levelSelectPanel = this.add.container(W / 2, H / 2).setVisible(false).setDepth(35);

    const backdrop = this.add.rectangle(0, 0, W, H, hexToInt(UI_PALETTE.dimOverlay), 0.56).setInteractive();
    const panelW = 1580;
    const panelH = 910;
    const paperKey = ensurePaperPanelTexture(this, `select-paper-${panelW}x${panelH}`, panelW, panelH);
    const panelBg = this.add.image(0, 0, paperKey);

    const header = this.add.text(0, -396, '选择关卡（共 12 关）', {
      fontFamily: font,
      fontSize: '40px',
      color: UI_PALETTE.ink,
      fontStyle: 'bold',
    }).setOrigin(0.5);

    this.totalStarsSummary = this.add.text(0, -348, '', {
      fontFamily: font,
      fontSize: '21px',
      color: UI_PALETTE.inkMuted,
      fontStyle: 'bold',
    }).setOrigin(0.5);

    this.levelSelectPanel.add([backdrop, panelBg, header, this.totalStarsSummary]);

    const cols = 4;
    const cardW = 352;
    const cardH = 178;
    const gapX = 24;
    const gapY = 20;
    const startX = -((cols - 1) * (cardW + gapX)) * 0.5;
    const startY = -208;

    this.levelCards = [];
    LEVELS.forEach((lv, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const cx = startX + col * (cardW + gapX);
      const cy = startY + row * (cardH + gapY);
      const themePal = getThemePalette(lv.theme);
      const accentInt = hexToInt(themePal.accent);

      const cardContainer = this.add.container(cx, cy);
      const focusRing = this.add.rectangle(0, 0, cardW + 14, cardH + 14, 0x000000, 0)
        .setStrokeStyle(4, hexToInt(UI_PALETTE.focusRing), 1)
        .setVisible(false);

      const cardBg = this.add.rectangle(0, 0, cardW, cardH, hexToInt(UI_PALETTE.paperWarm), 1)
        .setStrokeStyle(2.5, hexToInt(UI_PALETTE.paperBorder), 0.72)
        .setInteractive({ useHandCursor: true });

      const topBand = this.add.rectangle(0, -cardH / 2 + 24, cardW - 6, 46, accentInt, 0.85);

      const bigNum = this.add.text(-cardW / 2 + 22, -cardH / 2 + 24, `${idx + 1}`, {
        fontFamily: font,
        fontSize: '33px',
        color: UI_PALETTE.hudText,
        fontStyle: 'bold',
        stroke: UI_PALETTE.hudStroke,
        strokeThickness: 5,
      }).setOrigin(0, 0.5);

      const themeName = this.add.text(-cardW / 2 + (idx >= 9 ? 76 : 58), -cardH / 2 + 24, themePal.name, {
        fontFamily: font,
        fontSize: '20px',
        color: UI_PALETTE.hudText,
        fontStyle: 'bold',
        stroke: UI_PALETTE.hudStroke,
        strokeThickness: 4,
      }).setOrigin(0, 0.5);

      const titleLabel = this.add.text(-cardW / 2 + 20, -14, lv.shortTitle, {
        fontFamily: font,
        fontSize: '27px',
        color: UI_PALETTE.ink,
        fontStyle: 'bold',
      }).setOrigin(0, 0.5);

      const mechLabel = this.add.text(-cardW / 2 + 20, 22, lv.mechanicTag, {
        fontFamily: font,
        fontSize: '17px',
        color: UI_PALETTE.inkMuted,
      }).setOrigin(0, 0.5);

      const starThumb = this.add.image(
        -cardW / 2 + 32,
        60,
        this.textures.exists('art-prop-star') ? 'art-prop-star' : 'star'
      ).setDisplaySize(24, 24);
      const statusLabel = this.add.text(-cardW / 2 + 52, 60, '0 / 8   点击试玩', {
        fontFamily: font,
        fontSize: '19px',
        color: UI_PALETTE.ink,
        fontStyle: 'bold',
      }).setOrigin(0, 0.5);

      const currentBadge = this.add.text(cardW / 2 - 16, -cardH / 2 + 24, '当前', {
        fontFamily: font,
        fontSize: '16px',
        color: UI_PALETTE.ink,
        backgroundColor: UI_PALETTE.paperBg,
        padding: { x: 8, y: 3 },
        fontStyle: 'bold',
      }).setOrigin(1, 0.5).setVisible(false);

      const onSelect = () => {
        const store = this.registry.get('progressStore') || {};
        const settings = this.registry.get('settings') || {};
        if (!isLevelUnlocked(idx, LEVELS, store, settings.unlockAllLevels)) {
          synthAudio.playHurt();
          this._showToast('请先通关上一关（或在主界面设置开启「自由选关」）');
          return;
        }
        this.toggleLevelSelect(false);
        this.scene.get('play')?.events.emit('select-level', idx);
      };

      cardBg.on('pointerover', () => cardBg.setFillStyle(hexToInt(UI_PALETTE.paperBg), 1));
      cardBg.on('pointerout', () => cardBg.setFillStyle(hexToInt(UI_PALETTE.paperWarm), 1));
      cardBg.on('pointerdown', onSelect);

      cardContainer.add([
        focusRing,
        cardBg,
        topBand,
        bigNum,
        themeName,
        titleLabel,
        mechLabel,
        starThumb,
        statusLabel,
        currentBadge,
      ]);
      this.levelSelectPanel.add(cardContainer);

      this.levelCards.push({
        level: lv,
        idx,
        cardContainer,
        cardBg,
        focusRing,
        statusLabel,
        currentBadge,
        accentInt,
        onClick: onSelect,
        setFocused: (focused) => {
          focusRing.setVisible(focused);
          cardContainer.setScale(focused ? 1.03 : 1);
        },
      });
    });

    this.selectCloseBtn = this._makePaperButton(0, 364, 220, 52, '返回游戏', () => {
      this.toggleLevelSelect(false);
    }, { variant: 'secondary', keycap: 'Esc / L' });
    this.levelSelectPanel.add(this.selectCloseBtn.container);
  }

  _buildBossBar(W) {
    const font = UI_PALETTE.fontFamily;
    this.bossBarContainer = this.add.container(W * 0.5, 134).setDepth(14).setVisible(false);
    const barKey = ensurePaperPanelTexture(this, 'hud-boss-bar-paper', 540, 64);
    const bg = this.add.image(0, 0, barKey).setAlpha(0.95);
    this.bossNameText = this.add.text(-236, -12, '巨型机械方块王', {
      fontFamily: font,
      fontSize: '19px',
      color: UI_PALETTE.ink,
      fontStyle: 'bold',
    }).setOrigin(0, 0.5);
    this.bossHintText = this.add.text(236, -12, '撞壁眩晕后踩头或铁球重砸！', {
      fontFamily: font,
      fontSize: '16px',
      color: UI_PALETTE.primaryBtn,
      fontStyle: 'bold',
    }).setOrigin(1, 0.5);
    this.bossHpTrack = this.add.rectangle(0, 14, 472, 14, hexToInt(UI_PALETTE.paperEdge), 1)
      .setStrokeStyle(1.6, hexToInt(UI_PALETTE.paperBorder), 0.9);
    this.bossHpFill = this.add.rectangle(-234, 14, 468, 10, hexToInt(UI_PALETTE.primaryBtn), 1)
      .setOrigin(0, 0.5);
    this.bossBarContainer.add([bg, this.bossNameText, this.bossHintText, this.bossHpTrack, this.bossHpFill]);
  }

  _syncBossBar(info) {
    if (!this.bossBarContainer) return;
    if (!info || !info.active || info.defeated) {
      this.bossBarContainer.setVisible(false);
      return;
    }
    this.bossBarContainer.setVisible(true);
    this.bossNameText.setText(`${info.name || '巨型机械方块王'}  (阶段 ${info.phase || 1})`);
    const ratio = Math.max(0, Math.min(1, (info.hp || 0) / Math.max(1, info.maxHp || 3)));
    this.bossHpFill.setDisplaySize(Math.max(4, 468 * ratio), 10);
    let hint = '躲避冲锋，引它撞壁眩晕！';
    if (info.mode === 'stunned') {
      hint = '露出破绽！快踩头或铁球重砸！';
    } else if (info.mode === 'laser' || info.mode === 'hover') {
      hint = '切气球高飘躲避扫射！';
    } else if (info.archetype === 'tower-leap' || info.mode === 'leap') {
      hint = '躲开纵向跃压与熔岩震荡波！';
    } else if (info.archetype === 'star-portal' || info.mode === 'warp_out' || info.mode === 'warp_in') {
      hint = '留意星界传送位置，借低重力反击！';
    }
    this.bossHintText.setText(hint);
  }

  _buildWinPanel(W, H) {
    const font = UI_PALETTE.fontFamily;
    this.winPanel = this.add.container(W / 2, H / 2).setVisible(false).setDepth(34);

    const dim = this.add.rectangle(0, 0, W, H, hexToInt(UI_PALETTE.dimOverlay), 0.56).setInteractive();
    const paperKey = ensurePaperPanelTexture(this, 'win-paper-820x610', 820, 610);
    const winBg = this.add.image(0, 0, paperKey);

    this.winTitle = this.add.text(0, -236, '通 关 大 捷！', {
      fontFamily: font,
      fontSize: '48px',
      color: UI_PALETTE.primaryBtn,
      fontStyle: 'bold',
    }).setOrigin(0.5);

    this.winSubTitle = this.add.text(0, -180, '', {
      fontFamily: font,
      fontSize: '24px',
      color: UI_PALETTE.inkMuted,
      fontStyle: 'bold',
    }).setOrigin(0.5);

    // 3 枚动态依次弹出的成就勋章（通关 / 全星 / 速通或无伤）
    this.winMedals = [];
    const medalMeta = [
      { x: -195, title: '冒险通关' },
      { x: 0, title: '全星收集' },
      { x: 195, title: '速通 / 无伤' },
    ];
    for (const m of medalMeta) {
      const icon = this.add.image(m.x, -86, 'medal-locked').setDisplaySize(92, 92);
      const lbl = this.add.text(m.x, -22, m.title, {
        fontFamily: font,
        fontSize: '19px',
        color: UI_PALETTE.inkMuted,
        fontStyle: 'bold',
      }).setOrigin(0.5);
      this.winMedals.push({ icon, lbl });
    }

    this.winStatsText = this.add.text(0, 74, '', {
      fontFamily: font,
      fontSize: '24px',
      color: UI_PALETTE.ink,
      align: 'center',
      lineSpacing: 12,
    }).setOrigin(0.5);

    this.winNextBtn = this._makePaperButton(0, 206, 214, 58, '下一关', () => {
      this.scene.get('play')?.events.emit('next-level');
    }, { variant: 'primary', keycap: 'Enter' });

    this.winReplayBtn = this._makePaperButton(-236, 206, 174, 56, '重玩', () => {
      this.scene.get('play')?.events.emit('restart-run');
    }, { variant: 'secondary', keycap: 'R' });

    this.winSelectBtn = this._makePaperButton(236, 206, 174, 56, '冒险地图', () => {
      this.winVisible = false;
      this.winPanel.setVisible(false);
      this.scene.get('play')?.events.emit('go-world-map');
    }, { variant: 'positive', keycap: 'M' });

    this.winButtons = [this.winReplayBtn, this.winNextBtn, this.winSelectBtn];

    this.winPanel.add([
      dim,
      winBg,
      this.winTitle,
      this.winSubTitle,
      ...this.winMedals.flatMap((m) => [m.icon, m.lbl]),
      this.winStatsText,
      this.winNextBtn.container,
      this.winReplayBtn.container,
      this.winSelectBtn.container,
    ]);
  }

  _bindMenuKeyboard() {
    this._onMenuKeyDown = (event) => {
      if (!this.isMenuOpen) return;
      const code = event.code;
      if (this.levelSelectVisible) {
        if (code === 'ArrowRight' || code === 'KeyD') this._moveFocus(1);
        else if (code === 'ArrowLeft' || code === 'KeyA') this._moveFocus(-1);
        else if (code === 'ArrowDown' || code === 'KeyS') this._moveFocus(4);
        else if (code === 'ArrowUp' || code === 'KeyW') this._moveFocus(-4);
        else if (code === 'Enter' || code === 'Space') this._activateFocus();
      } else if (this.pauseVisible || this.winVisible) {
        if (code === 'ArrowRight' || code === 'KeyD' || code === 'ArrowDown' || code === 'KeyS') {
          this._moveFocus(1);
        } else if (code === 'ArrowLeft' || code === 'KeyA' || code === 'ArrowUp' || code === 'KeyW') {
          this._moveFocus(-1);
        } else if (code === 'Enter' || code === 'Space') {
          this._activateFocus();
        }
      }
    };
    this.input.keyboard.on('keydown', this._onMenuKeyDown);
  }

  _setFocusGroup(items, startIdx = 0) {
    this._clearFocus();
    this.focusGroup = items;
    if (!items || !items.length) return;
    this.focusIndex = Math.max(0, Math.min(items.length - 1, startIdx));
    items[this.focusIndex]?.setFocused(true);
  }

  _clearFocus() {
    if (this.focusGroup) {
      for (const item of this.focusGroup) item.setFocused(false);
    }
    this.focusGroup = null;
    this.focusIndex = 0;
  }

  _moveFocus(delta) {
    if (!this.focusGroup || !this.focusGroup.length) return;
    this.focusGroup[this.focusIndex]?.setFocused(false);
    const len = this.focusGroup.length;
    this.focusIndex = (this.focusIndex + delta + len * 4) % len;
    this.focusGroup[this.focusIndex]?.setFocused(true);
  }

  _activateFocus() {
    if (!this.focusGroup || !this.focusGroup.length) return;
    this.focusGroup[this.focusIndex]?.onClick?.();
  }

  update(time) {
    // 支持手柄在暂停菜单与选关面板内切换焦点与确认
    if (!this.isMenuOpen || !this.input.gamepad || this.input.gamepad.total === 0) return;
    const pad = this.input.gamepad.getPad(0);
    if (!pad) return;
    if (time - this.lastPadNavMs > 190) {
      const ax = pad.axes.length > 0 ? pad.axes[0].getValue() : 0;
      const ay = pad.axes.length > 1 ? pad.axes[1].getValue() : 0;
      if (pad.right || ax > 0.55) {
        this._moveFocus(1);
        this.lastPadNavMs = time;
      } else if (pad.left || ax < -0.55) {
        this._moveFocus(-1);
        this.lastPadNavMs = time;
      } else if (pad.down || ay > 0.55) {
        this._moveFocus(this.levelSelectVisible ? 3 : 1);
        this.lastPadNavMs = time;
      } else if (pad.up || ay < -0.55) {
        this._moveFocus(this.levelSelectVisible ? -3 : -1);
        this.lastPadNavMs = time;
      }
    }
    const confirmDown = Boolean(pad.A);
    if (confirmDown && !this.lastPadConfirmDown) this._activateFocus();
    this.lastPadConfirmDown = confirmDown;

    const cancelDown = Boolean(pad.B);
    if (cancelDown && !this.lastPadCancelDown) {
      if (this.levelSelectVisible) this.toggleLevelSelect(false);
      else if (this.pauseVisible) this.togglePause(false);
    }
    this.lastPadCancelDown = cancelDown;
  }

  _emitMenuState() {
    this.game?.events?.emit('hud-menu-state', this.isMenuOpen);
  }

  _refreshPauseLabels() {
    this.pauseMuteBtn?.setLabel(this.isMuted ? '声音：关' : '声音：开');
    this.pauseDebugBtn?.setLabel(this.debugVisible ? '调试：开' : '调试：关');
    this.pauseTouchBtn?.setLabel(this.touchMode ? '触控：开' : '触控：关');
  }

  _refreshLevelCards() {
    const store = this.registry.get('progressStore') || {};
    const settings = this.registry.get('settings') || {};
    let totalCollected = 0;
    let totalPossible = 0;
    let clearedCount = 0;

    for (const card of this.levelCards) {
      const rec = store[card.level.id];
      const maxStars = card.level.stars.length;
      const got = rec ? rec.bestStars : 0;
      const unlocked = isLevelUnlocked(card.idx, LEVELS, store, settings.unlockAllLevels);
      totalCollected += got;
      totalPossible += maxStars;
      if (rec?.completed) clearedCount += 1;

      const clearText = rec?.completed
        ? `已通关 · ${formatTimeMs(rec.bestTimeMs ?? 0)}`
        : unlocked
          ? '未通关 · 点击出发'
          : '未解锁';
      card.statusLabel.setText(`${got} / ${maxStars}   ${clearText}`);
      card.cardContainer.setAlpha(unlocked ? 1 : 0.56);
      const isCurrent = card.idx === this.currentLevelIndex;
      card.currentBadge.setVisible(isCurrent);
      card.cardBg.setStrokeStyle(
        isCurrent ? 3.5 : 2.2,
        isCurrent ? hexToInt(UI_PALETTE.primaryBtn) : hexToInt(UI_PALETTE.paperBorder),
        isCurrent ? 1 : 0.72
      );
    }

    this.totalStarsSummary.setText(
      `已通关 ${clearedCount} / ${LEVELS.length} 关    累计星星 ${totalCollected} / ${totalPossible}`
    );
  }

  togglePause(forceState) {
    if (this.winVisible) return;
    if (this.levelSelectVisible) {
      this.toggleLevelSelect(false);
      return;
    }
    const next = typeof forceState === 'boolean' ? forceState : !this.pauseVisible;
    this.pauseVisible = next;
    this.pausePanel.setVisible(next);
    if (next) {
      this._refreshPauseLabels();
      this._setFocusGroup(this.pauseButtons, 0);
    } else {
      this._clearFocus();
    }
    this._emitMenuState();
  }

  toggleDebug() {
    if (!this.debugEnabled) return;
    this.debugVisible = !this.debugVisible;
    this.debugBg.setVisible(this.debugVisible);
    this.debugText.setVisible(this.debugVisible);
    this._refreshPauseLabels();
  }

  toggleLevelSelect(forceState) {
    const next = typeof forceState === 'boolean' ? forceState : !this.levelSelectVisible;
    if (next && this.pauseVisible) {
      this.pauseVisible = false;
      this.pausePanel.setVisible(false);
    }
    this.levelSelectVisible = next;
    if (next) {
      this._refreshLevelCards();
      this._setFocusGroup([...this.levelCards, this.selectCloseBtn], this.currentLevelIndex);
    } else {
      this._clearFocus();
    }
    this.levelSelectPanel.setVisible(next);
    this._emitMenuState();
  }

  _showTitleCard({ title, mechanicTag }) {
    if (this._titleTween) this._titleTween.stop();
    if (this._titleFadeOutTimer) this._titleFadeOutTimer.remove(false);
    if (this._veilTween) this._veilTween.stop();

    this.fadeVeil.setAlpha(0.5);
    this._veilTween = this.tweens.add({
      targets: this.fadeVeil,
      alpha: 0,
      duration: 420,
      ease: 'Cubic.easeOut',
    });

    this.titleCardMain.setText(title || '');
    this.titleCardSub.setText(mechanicTag || '');
    this.titleCard.setAlpha(0).setY(264);

    this._titleTween = this.tweens.add({
      targets: this.titleCard,
      alpha: 1,
      y: 242,
      duration: 360,
      delay: 180,
      ease: 'Cubic.easeOut',
      onComplete: () => {
        this._titleFadeOutTimer = this.time.delayedCall(2500, () => {
          this._titleTween = this.tweens.add({
            targets: this.titleCard,
            alpha: 0,
            y: 222,
            duration: 540,
            ease: 'Cubic.easeIn',
          });
        });
      },
    });
  }

  _syncSummary(s) {
    for (let i = 0; i < this.heartIcons.length; i++) {
      this.heartIcons[i].setTexture(i < s.hearts ? 'ui-heart-full' : 'ui-heart-empty');
    }
    this.starsText.setText(`${s.stars} / ${s.totalStars}`);
    const totalSec = Math.max(0, Math.floor((s.elapsedMs || 0) / 1000));
    const mm = String(Math.floor(totalSec / 60)).padStart(2, '0');
    const ss = String(totalSec % 60).padStart(2, '0');
    this.timerText.setText(`${mm}:${ss}`);
    if (typeof s.levelIndex === 'number') this.currentLevelIndex = s.levelIndex;
    if (s.currentBall) this.currentBall = s.currentBall;
    if (Array.isArray(s.unlockedBalls)) this.unlockedBalls = new Set(s.unlockedBalls);
    if (Array.isArray(s.keysCollected) && this.minimapKeyDots) {
      const got = new Set(s.keysCollected);
      for (const [id, dot] of this.minimapKeyDots.entries()) {
        dot.setVisible(!got.has(id));
      }
    }
    this._refreshBallDock();
  }

  _showToast(msg) {
    if (!msg) return;
    if (this._toastTween) this._toastTween.stop();
    this.toastText.setText(msg);
    const targetW = Math.max(280, Math.min(720, this.toastText.width + 64));
    this.toastBg.setDisplaySize(targetW, 56);
    this.toastContainer.setAlpha(1).setY(152);
    this._toastTween = this.tweens.add({
      targets: this.toastContainer,
      alpha: 0,
      y: 126,
      duration: 1300,
      delay: 1000,
      ease: 'Cubic.easeOut',
    });
  }

  _updateDebug(info) {
    if (!this.debugVisible) return;
    const envFlags = [];
    if (info.inWater) envFlags.push('水底游泳');
    if (info.gravityScale < 0.95 && !info.inWater) envFlags.push(`轻重力 ${info.gravityScale.toFixed(2)}G`);
    if (info.surface === 'ice') envFlags.push('冰面');
    if (info.inWind) envFlags.push('气流');
    const envStr = envFlags.length ? envFlags.join(' · ') : '标准 1.00G';

    const ballForm = getBallForm(info.ballType || this.currentBall, TUNING);
    this.debugText.setText([
      `关卡：${info.levelId} (${info.theme})  环境：${envStr}`,
      `形态：${ballForm.name} (${ballForm.id})  坐标：(${Math.round(info.x)}, ${Math.round(info.y)})`,
      `速度：(${info.vx.toFixed(2)}, ${info.vy.toFixed(2)}) px/tick`,
      `接地：${info.onGround}  法线=(${info.nx.toFixed(2)}, ${info.ny.toFixed(2)})`,
      `形变：(${info.squashX.toFixed(2)}, ${info.squashY.toFixed(2)})`,
      `跳跃：${info.totalJumps} (土狼:${info.coyoteHits} 预输入:${info.bufferHits})`,
      `存档点：${info.checkpointId}  失误：${info.deaths}`,
      `画布：1920x1080 (${TUNING.CAM_ZOOM}x) | 60Hz Matter`,
    ].join('\n'));
  }

  _showWin(summary) {
    const hasNext = summary.levelIndex < LEVELS.length - 1;
    this.winTitle.setText(hasNext ? '通 关 大 捷！' : '全 境 制 霸 · 方 块 王 已 击 败！');
    this.winSubTitle.setText(summary.levelTitle || '');

    const medals = summary.medals || {};
    const parMs = medals.parTimeMs || getLevelParTimeMs(LEVELS[summary.levelIndex]?.id);
    const parDeltaStr = formatParDeltaMs(summary.elapsedMs, parMs);
    const parStatusTag = summary.elapsedMs <= parMs ? `快于标准 ${parDeltaStr}` : `距标准 ${parDeltaStr}`;

    const lines = [
      `本关星星：${summary.stars} / ${summary.totalStars}     踩灭敌人：${summary.stompCount}     失误：${summary.deaths}`,
      `通关用时：${formatTimeMs(summary.elapsedMs)}  （标准 ${formatTimeMs(parMs)} · ${parStatusTag}）`,
    ];
    if (summary.newlyUnlockedSkin) {
      lines.push(`★ 装扮工坊新解锁：${summary.newlyUnlockedSkin}！`);
    } else if (!hasNext && typeof summary.totalStarsAll === 'number') {
      lines.push(`全 ${LEVELS.length} 关累计星星：${summary.totalStarsAll} / ${summary.maxStarsAll}`);
    }
    this.winStatsText.setText(lines.join('\n'));

    // 3 枚勋章逐颗弹出点亮演出
    const medalStates = [
      { earned: true, tex: 'medal-clear', label: '冒险通关' },
      { earned: Boolean(medals.allStars), tex: 'medal-star', label: medals.allStars ? '全星金冠!' : '全星收集' },
      {
        earned: Boolean(medals.speedGold || medals.noDamage),
        tex: medals.noDamage ? 'medal-nodmg' : 'medal-speed',
        label: medals.noDamage && medals.speedGold
          ? '速通+无伤!'
          : medals.noDamage
            ? '无伤大师!'
            : medals.speedGold
              ? '速通金杯!'
              : '速通 / 无伤',
      },
    ];

    this.winMedals.forEach((m, idx) => {
      const st = medalStates[idx];
      const baseScale = 92 / Math.max(1, m.icon.width);
      m.icon.setTexture('medal-locked').setScale(baseScale * 0.6).setAlpha(0.5);
      m.lbl.setText(st.label).setColor(UI_PALETTE.inkMuted);
      this.time.delayedCall(260 + idx * 320, () => {
        if (!this.winVisible) return;
        if (st.earned) {
          m.icon.setTexture(st.tex).setAlpha(1);
          m.lbl.setColor(UI_PALETTE.primaryBtn);
          synthAudio.playMedalPop(idx);
          this.tweens.add({
            targets: m.icon,
            scale: baseScale,
            duration: 340,
            ease: 'Back.easeOut',
          });
        } else {
          this.tweens.add({
            targets: m.icon,
            scale: baseScale * 0.85,
            alpha: 0.6,
            duration: 240,
            ease: 'Cubic.easeOut',
          });
        }
      });
    });

    this.winNextBtn.setVisible(hasNext);
    if (hasNext) {
      this.winReplayBtn.container.setX(-236);
      this.winSelectBtn.container.setX(236);
      this._setFocusGroup([this.winReplayBtn, this.winNextBtn, this.winSelectBtn], 1);
    } else {
      this.winReplayBtn.container.setX(-130);
      this.winSelectBtn.container.setX(130);
      this._setFocusGroup([this.winReplayBtn, this.winSelectBtn], 1);
    }

    this.winVisible = true;
    this.winPanel.setVisible(true);
    this._emitMenuState();
  }
}
