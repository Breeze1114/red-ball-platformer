import Phaser from 'phaser';
import { TUNING } from '../config/tuning.js';
import { LEVELS } from '../rules/levelData.js';
import { summarizeCampaignProgress } from '../rules/medals.js';
import { saveSettingsToStorage } from '../rules/settings.js';
import { getSkinById } from '../rules/skins.js';
import { UI_PALETTE, THEME_PALETTES, hexToInt } from '../gfx/palette.js';
import { synthAudio } from '../audio/synthAudio.js';
import {
  ensurePaperPanelTexture,
  makePaperButton,
  playIrisIn,
  playIrisOut,
} from '../ui/transitions.js';

export default class TitleScene extends Phaser.Scene {
  constructor() {
    super('title');
  }

  preload() {
    for (const [suffix, file] of [
      ['bg-far', 'bg-far.webp'],
      ['bg-mid', 'bg-mid.webp'],
      ['terrain-cap', 'terrain-cap.webp'],
      ['terrain-body', 'terrain-body.webp'],
    ]) {
      const key = `meadow-${suffix}`;
      if (!this.textures.exists(key)) {
        this.load.image(key, `./assets/art/meadow/${file}`);
      }
    }
  }

  create() {
    const W = TUNING.VIEW_WIDTH;
    const H = TUNING.VIEW_HEIGHT;
    const font = UI_PALETTE.fontFamily;
    const pal = THEME_PALETTES.meadow;

    this.cameras.main.setBackgroundColor(pal.bgHex);
    this.isTransitioning = false;
    this.settingsVisible = false;
    this.focusIndex = 0;

    // 停掉 HUD 场景与触控层（主界面保持纯净）
    if (this.scene.isActive('hud')) this.scene.stop('hud');
    this.game.events.emit('hud-menu-state', true);

    const settings = this.registry.get('settings') || {};
    synthAudio.applySettings(settings);
    synthAudio.setMusicTheme('title');

    // =========================================================================
    // 1. 实时动态草原背景 + 滚动弹跳的活体红球演示
    // =========================================================================
    this.farBg = this.add.tileSprite(0, 0, W, H, 'meadow-bg-far')
      .setOrigin(0, 0)
      .setTileScale(0.95, 1.06)
      .setDepth(-30);

    this.midBg = this.add.tileSprite(0, 310, W, 620, 'meadow-bg-mid')
      .setOrigin(0, 0)
      .setTileScale(0.84, 0.84)
      .setDepth(-20);

    // 底部厚涂草地长带（持续向左滚动，营造红球奔跑向远方的生机）
    const groundY = 855;
    this.groundBody = this.add.tileSprite(0, groundY + 12, W, 240, 'meadow-terrain-body')
      .setOrigin(0, 0)
      .setTileScale(0.76, 0.76)
      .setDepth(2);
    this.groundCap = this.add.tileSprite(0, groundY - 40, W, 110, 'meadow-terrain-cap')
      .setOrigin(0, 0)
      .setTileScale(0.68, 0.68)
      .setDepth(3);

    // 柔和阳光氛围光晕
    this.sunGlow = this.add.circle(260, 170, 260, 0xfff3c8, 0.22).setDepth(-15);
    this.tweens.add({
      targets: this.sunGlow,
      scale: 1.12,
      alpha: 0.3,
      duration: 2800,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    // 缓慢飘落树叶
    this.add.particles(0, 0, 'meadow-leaf-0', {
      x: { min: 0, max: W },
      y: { min: -20, max: 240 },
      lifespan: 7000,
      speedX: { min: -55, max: -20 },
      speedY: { min: 24, max: 52 },
      rotate: { min: -60, max: 180 },
      scale: { start: 0.52, end: 0.36 },
      alpha: { start: 0.78, end: 0 },
      frequency: 650,
    }).setDepth(6);

    // 演示主角红球（戴着玩家当前装备的皮肤配饰，不断欢快滚跳！）
    this.demoGroundY = groundY - 30;
    this.demoShadow = this.add.image(420, groundY + 6, 'ball-shadow')
      .setDisplaySize(96, 26)
      .setAlpha(0.62)
      .setDepth(8);

    this.demoBall = this.add.container(420, this.demoGroundY).setDepth(10);
    const ballSize = 104;
    const hasArtHero = this.textures.exists('art-hero-flesh');
    this.demoBody = this.add.image(0, 0, hasArtHero ? 'art-hero-flesh' : 'hero-ball-body')
      .setDisplaySize(ballSize, ballSize);
    this.demoShade = this.add.image(0, 0, 'hero-ball-shade')
      .setDisplaySize(ballSize, ballSize)
      .setVisible(!hasArtHero);
    this.demoFace = this.add.image(0, 0, 'hero-ball-face-normal').setDisplaySize(ballSize, ballSize);
    const skin = getSkinById(settings.selectedSkin);
    this.demoSkin = null;
    const ballParts = [this.demoBody, this.demoShade, this.demoFace];
    if (skin.textureKey && this.textures.exists(skin.textureKey)) {
      this.demoSkin = this.add.image(0, skin.offsetY * 2.1, skin.textureKey)
        .setScale(0.525);
      ballParts.push(this.demoSkin);
    }
    this.demoBall.add(ballParts);
    this.demoBouncePhase = 0;

    // 演示星星从右侧飘来
    const starTex = this.textures.exists('art-prop-star') ? 'art-prop-star' : 'star';
    this.demoStars = [];
    for (let i = 0; i < 3; i++) {
      const st = this.add.image(980 + i * 320, groundY - 125 - (i % 2) * 48, starTex)
        .setDisplaySize(54, 54)
        .setDepth(9);
      this.demoStars.push({ sprite: st, baseY: st.y, phase: i * 1.4 });
    }

    // =========================================================================
    // 2. 手绘绘本感主标题 Logo（手绘羊皮纸卷轴徽标底托） + 进度徽章
    // =========================================================================
    this.logoGroup = this.add.container(W * 0.5, 224).setDepth(14);
    const logoItems = [];
    if (this.textures.exists('art-title-logo-emblem')) {
      const emblem = this.add.image(0, 6, 'art-title-logo-emblem').setDisplaySize(1060, 396);
      logoItems.push(emblem);
    }
    const titleShadow = this.add.text(0, 4, '蹦 球 大 冒 险', {
      fontFamily: font,
      fontSize: '104px',
      color: UI_PALETTE.paperShadow,
      fontStyle: 'bold',
    }).setOrigin(0.5).setAlpha(0.28);

    const titleMain = this.add.text(0, -4, '蹦 球 大 冒 险', {
      fontFamily: font,
      fontSize: '104px',
      color: UI_PALETTE.primaryBtn,
      fontStyle: 'bold',
      stroke: UI_PALETTE.hudText,
      strokeThickness: 12,
    }).setOrigin(0.5);

    const subBadgeBg = this.add.rectangle(0, 126, 480, 40, hexToInt(UI_PALETTE.paperBg), 0.92)
      .setStrokeStyle(2.2, hexToInt(UI_PALETTE.paperBorder), 0.88);
    const subText = this.add.text(0, 125, 'RED BALL ADVENTURE  ·  12 关完整版', {
      fontFamily: font,
      fontSize: '21px',
      color: UI_PALETTE.ink,
      fontStyle: 'bold',
    }).setOrigin(0.5);

    logoItems.push(titleShadow, titleMain, subBadgeBg, subText);
    this.logoGroup.add(logoItems);
    this.tweens.add({
      targets: this.logoGroup,
      y: 228,
      duration: 2100,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    // 右上角玩家冒险档案条
    const store = this.registry.get('progressStore') || {};
    const summary = summarizeCampaignProgress(LEVELS, store);
    const statPaper = ensurePaperPanelTexture(this, 'title-stat-paper', 400, 66);
    const statBox = this.add.container(W - 230, 62).setDepth(15);
    const statBg = this.add.image(0, 0, statPaper).setAlpha(0.95);
    const statTxt = this.add.text(
      0,
      -1,
      `已通关 ${summary.clearedCount}/${summary.totalLevels}   ★ ${summary.totalStars}/${summary.maxStars}   勋章 ${summary.totalMedals}`,
      {
        fontFamily: font,
        fontSize: '21px',
        color: UI_PALETTE.ink,
        fontStyle: 'bold',
      }
    ).setOrigin(0.5);
    statBox.add([statBg, statTxt]);

    // =========================================================================
    // 3. 主菜单按钮卡片区（水彩纸面板承载，层次清晰）
    // =========================================================================
    const menuPaper = ensurePaperPanelTexture(this, 'title-menu-paper', 460, 456);
    const menuBox = this.add.container(W * 0.5 + 220, 610).setDepth(16);
    menuBox.add(this.add.image(0, 0, menuPaper).setAlpha(0.96));

    const startLabel = summary.clearedCount > 0 ? '继续冒险' : '开始冒险';
    const btnStart = makePaperButton(this, 0, -148, 360, 66, startLabel, () => {
      this._onStartAdventure();
    }, { variant: 'primary', fontSize: '30px', keycap: 'Enter' });

    const btnMap = makePaperButton(this, 0, -64, 360, 58, '世界冒险地图', () => {
      this._goScene('worldmap');
    }, { variant: 'positive', fontSize: '25px' });

    const btnWardrobe = makePaperButton(this, 0, 14, 360, 58, `装扮工坊（★ ${summary.totalStars}）`, () => {
      this._goScene('wardrobe', { returnTo: 'title' });
    }, { variant: 'secondary', fontSize: '24px' });

    const btnSettings = makePaperButton(this, 0, 92, 360, 58, '游戏设置', () => {
      this._toggleSettings(true);
    }, { variant: 'secondary', fontSize: '24px' });

    const btnIntro = makePaperButton(this, 0, 168, 360, 50, '观看开场故事漫画', () => {
      this._goScene('story-intro', { nextScene: 'title' });
    }, { variant: 'secondary', fontSize: '20px' });

    this.menuButtons = [btnStart, btnMap, btnWardrobe, btnSettings, btnIntro];
    menuBox.add(this.menuButtons.map((b) => b.container));
    this._updateFocus(0);

    // 底部操作提示
    this.add.text(W * 0.5, H - 30, '键盘 ↑↓ / 鼠标选择 · Enter 确认 · 任意点击开启音乐', {
      fontFamily: font,
      fontSize: '19px',
      color: UI_PALETTE.hudText,
      fontStyle: 'bold',
      stroke: UI_PALETTE.hudStroke,
      strokeThickness: 5,
    }).setOrigin(0.5).setDepth(16);

    // =========================================================================
    // 4. 独立设置弹窗（BGM 音量 / SFX 音量 / 震屏 / 自由选关 / 触控开关）
    // =========================================================================
    this._buildSettingsModal(W, H);

    // 键盘导航 + 解锁音频
    const onKey = (ev) => {
      synthAudio.unlock();
      if (this.isTransitioning) return;
      if (this.settingsVisible) {
        if (ev.code === 'Escape') this._toggleSettings(false);
        return;
      }
      if (ev.code === 'ArrowDown' || ev.code === 'KeyS') {
        this._updateFocus((this.focusIndex + 1) % this.menuButtons.length);
        synthAudio.playUiHover();
      } else if (ev.code === 'ArrowUp' || ev.code === 'KeyW') {
        this._updateFocus((this.focusIndex - 1 + this.menuButtons.length) % this.menuButtons.length);
        synthAudio.playUiHover();
      } else if (ev.code === 'Enter' || ev.code === 'Space') {
        this.menuButtons[this.focusIndex]?.onClick();
      }
    };
    const onPointerUnlock = () => synthAudio.unlock();
    this.input.keyboard.on('keydown', onKey);
    this.input.on('pointerdown', onPointerUnlock);
    this.events.once('shutdown', () => {
      this.input?.keyboard?.off('keydown', onKey);
      this.input?.off('pointerdown', onPointerUnlock);
    });

    playIrisIn(this, { duration: 420 });
  }

  _updateFocus(idx) {
    this.focusIndex = idx;
    this.menuButtons.forEach((b, i) => b.setFocused(i === idx));
  }

  _onStartAdventure() {
    const settings = this.registry.get('settings') || {};
    if (!settings.seenIntro) {
      this._goScene('story-intro', { nextScene: 'worldmap' });
    } else {
      this._goScene('worldmap');
    }
  }

  _goScene(target, data = {}) {
    if (this.isTransitioning) return;
    this.isTransitioning = true;
    playIrisOut(this, {
      duration: 340,
      onComplete: () => this.scene.start(target, data),
    });
  }

  _buildSettingsModal(W, H) {
    const font = UI_PALETTE.fontFamily;
    this.settingsPanel = this.add.container(W * 0.5, H * 0.5).setVisible(false).setDepth(40);
    const dim = this.add.rectangle(0, 0, W, H, hexToInt(UI_PALETTE.dimOverlay), 0.56).setInteractive();
    const paperKey = ensurePaperPanelTexture(this, 'title-settings-paper', 780, 620);
    const bg = this.add.image(0, 0, paperKey);

    const header = this.add.text(0, -252, '游 戏 设 置', {
      fontFamily: font,
      fontSize: '42px',
      color: UI_PALETTE.ink,
      fontStyle: 'bold',
    }).setOrigin(0.5);

    const settings = this.registry.get('settings');

    const makeStepperRow = (y, label, getVal, onDelta) => {
      const lbl = this.add.text(-310, y, label, {
        fontFamily: font,
        fontSize: '26px',
        color: UI_PALETTE.ink,
        fontStyle: 'bold',
      }).setOrigin(0, 0.5);

      const valTxt = this.add.text(140, y, '', {
        fontFamily: font,
        fontSize: '26px',
        color: UI_PALETTE.primaryBtn,
        fontStyle: 'bold',
      }).setOrigin(0.5);

      const barBg = this.add.rectangle(-25, y, 200, 16, hexToInt(UI_PALETTE.paperEdge), 1)
        .setStrokeStyle(1.5, hexToInt(UI_PALETTE.paperBorder), 0.7);
      const barFill = this.add.rectangle(-125, y, 100, 12, hexToInt(UI_PALETTE.positiveBtn), 1)
        .setOrigin(0, 0.5);

      const refresh = () => {
        const v = getVal();
        valTxt.setText(`${Math.round(v * 100)}%`);
        barFill.setDisplaySize(Math.max(2, 196 * v), 12);
      };
      refresh();

      const btnMinus = makePaperButton(this, 224, y, 54, 44, '-', () => {
        onDelta(-0.1);
        refresh();
      }, { fontSize: '28px' });
      const btnPlus = makePaperButton(this, 290, y, 54, 44, '+', () => {
        onDelta(0.1);
        refresh();
      }, { fontSize: '28px' });

      return [lbl, barBg, barFill, valTxt, btnMinus.container, btnPlus.container];
    };

    const bgmRow = makeStepperRow(
      -145,
      '背景音乐',
      () => settings.bgmVolume,
      (d) => {
        settings.bgmVolume = Math.round(Math.max(0, Math.min(1, settings.bgmVolume + d)) * 10) / 10;
        if (settings.bgmVolume > 0 && settings.muted) settings.muted = false;
        synthAudio.applySettings(settings);
        saveSettingsToStorage(settings);
      }
    );

    const sfxRow = makeStepperRow(
      -68,
      '游戏音效',
      () => settings.sfxVolume,
      (d) => {
        settings.sfxVolume = Math.round(Math.max(0, Math.min(1, settings.sfxVolume + d)) * 10) / 10;
        if (settings.sfxVolume > 0 && settings.muted) settings.muted = false;
        synthAudio.applySettings(settings);
        saveSettingsToStorage(settings);
      }
    );

    const makeToggleRow = (y, label, getBool, onToggle) => {
      const lbl = this.add.text(-310, y, label, {
        fontFamily: font,
        fontSize: '26px',
        color: UI_PALETTE.ink,
        fontStyle: 'bold',
      }).setOrigin(0, 0.5);
      const btn = makePaperButton(this, 196, y, 224, 48, getBool() ? '已开启' : '已关闭', () => {
        onToggle();
        btn.setLabel(getBool() ? '已开启' : '已关闭');
      }, { variant: 'secondary', fontSize: '22px' });
      return [lbl, btn.container];
    };

    const shakeRow = makeToggleRow(
      12,
      '打击震屏反馈',
      () => settings.screenShake,
      () => {
        settings.screenShake = !settings.screenShake;
        saveSettingsToStorage(settings);
      }
    );

    const unlockRow = makeToggleRow(
      84,
      '自由选关（全解锁）',
      () => settings.unlockAllLevels,
      () => {
        settings.unlockAllLevels = !settings.unlockAllLevels;
        saveSettingsToStorage(settings);
      }
    );

    const touchRow = makeToggleRow(
      156,
      '屏幕触控按键',
      () => Boolean(this.registry.get('touchControlsVisible')),
      () => {
        const next = !this.registry.get('touchControlsVisible');
        this.game.events.emit('set-touch-controls', next, true);
      }
    );

    const btnClose = makePaperButton(this, 0, 246, 240, 56, '保存并返回', () => {
      this._toggleSettings(false);
    }, { variant: 'primary', keycap: 'Esc' });

    this.settingsPanel.add([
      dim,
      bg,
      header,
      ...bgmRow,
      ...sfxRow,
      ...shakeRow,
      ...unlockRow,
      ...touchRow,
      btnClose.container,
    ]);
  }

  _toggleSettings(show) {
    this.settingsVisible = Boolean(show);
    this.settingsPanel.setVisible(this.settingsVisible);
  }

  update(time, delta) {
    const dt = Math.min(delta, 50) / 1000;
    this.farBg.tilePositionX += 18 * dt;
    this.midBg.tilePositionX += 64 * dt;
    this.groundBody.tilePositionX += 210 * dt;
    this.groundCap.tilePositionX += 210 * dt;

    // 主角红球欢快弹性滚跳：球壳高光始终保持左上正向，五官随草地滚速真实 360° 翻滚！
    this.demoBouncePhase += dt * 3.1;
    const hopRaw = Math.sin(this.demoBouncePhase);
    const hop = hopRaw > 0 ? Math.pow(hopRaw, 0.72) * 112 : 0;
    const squash = hop > 8 ? -0.12 : Math.max(0, -hopRaw) * 0.14;
    this.demoBall.setPosition(420, this.demoGroundY - hop);
    this.demoBall.setScale(Math.exp(squash), Math.exp(-squash));
    this.demoFace.rotation += dt * 4.4;
    const wantFace = hop > 64 ? 'hero-ball-face-happy' : 'hero-ball-face-normal';
    if (this.demoFace.texture.key !== wantFace) {
      this.demoFace.setTexture(wantFace);
    }

    const shadowRatio = Math.max(0.35, 1 - hop / 160);
    this.demoShadow.setDisplaySize(98 * shadowRatio, 26 * shadowRatio).setAlpha(0.65 * shadowRatio);

    for (const s of this.demoStars) {
      s.sprite.x -= 210 * dt;
      s.sprite.y = s.baseY + Math.sin(time * 0.004 + s.phase) * 12;
      if (s.sprite.x < -60) {
        s.sprite.x = TUNING.VIEW_WIDTH + 120;
      }
    }
  }
}
