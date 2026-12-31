import Phaser from 'phaser';
import { TUNING } from '../config/tuning.js';
import { LEVELS } from '../rules/levelData.js';
import { summarizeCampaignProgress } from '../rules/medals.js';
import { BALL_SKINS, isSkinUnlocked, getSkinById } from '../rules/skins.js';
import { saveSettingsToStorage } from '../rules/settings.js';
import { UI_PALETTE, THEME_PALETTES, hexToInt } from '../gfx/palette.js';
import { synthAudio } from '../audio/synthAudio.js';
import {
  ensurePaperPanelTexture,
  makePaperButton,
  playIrisIn,
  playIrisOut,
} from '../ui/transitions.js';

/**
 * 星星装扮工坊（收集关卡星星解锁 8 款手绘配饰，实时试穿并同步到所有球体形态）
 */
export default class WardrobeScene extends Phaser.Scene {
  constructor() {
    super('wardrobe');
  }

  init(data = {}) {
    this.returnTo = data.returnTo || 'title';
    this.previewBallType = 'flesh';
    this.isTransitioning = false;
  }

  create() {
    const W = TUNING.VIEW_WIDTH;
    const H = TUNING.VIEW_HEIGHT;
    const font = UI_PALETTE.fontFamily;
    this.cameras.main.setBackgroundColor(THEME_PALETTES.sky.bgHex);
    this.game.events.emit('hud-menu-state', true);

    const store = this.registry.get('progressStore') || {};
    const settings = this.registry.get('settings') || {};
    const summary = summarizeCampaignProgress(LEVELS, store);
    this.totalStars = summary.totalStars;

    // 主背景面板
    const mainPaper = ensurePaperPanelTexture(this, 'wardrobe-main-paper', 1660, 880);
    this.add.image(W * 0.5, H * 0.5, mainPaper).setDepth(1);

    this.add.text(190, 152, '星 光 装 扮 工 坊', {
      fontFamily: font,
      fontSize: '44px',
      color: UI_PALETTE.ink,
      fontStyle: 'bold',
    }).setOrigin(0, 0.5).setDepth(3);

    this.add.text(
      W - 430,
      152,
      `已收集星星：★ ${summary.totalStars} / ${summary.maxStars}`,
      {
        fontFamily: font,
        fontSize: '28px',
        color: UI_PALETTE.primaryBtn,
        fontStyle: 'bold',
      }
    ).setOrigin(1, 0.5).setDepth(3);

    const btnBack = makePaperButton(this, W - 260, 152, 180, 52, '返回', () => {
      this._goBack();
    }, { variant: 'secondary', keycap: 'Esc' });
    btnBack.container.setDepth(5);

    // =========================================================================
    // 左侧：实时试穿展示台（支持切换预览 肉球 / 气球 / 铁球）
    // =========================================================================
    const stageBg = this.add.rectangle(410, 520, 440, 560, hexToInt(UI_PALETTE.paperWarm), 0.95)
      .setStrokeStyle(3, hexToInt(UI_PALETTE.paperBorder), 0.75)
      .setDepth(2);

    this.stageHalo = this.add.circle(410, 460, 130, hexToInt(UI_PALETTE.focusRing), 0.16).setDepth(3);
    this.previewShadow = this.add.image(410, 588, 'ball-shadow')
      .setDisplaySize(140, 34)
      .setAlpha(0.55)
      .setDepth(3);

    this.previewBall = this.add.container(410, 480).setDepth(5);
    const sz = 160;
    this.pvBody = this.add.image(0, 0, 'hero-ball-body').setDisplaySize(sz, sz);
    this.pvShade = this.add.image(0, 0, 'hero-ball-shade').setDisplaySize(sz, sz);
    this.pvFace = this.add.image(0, 0, 'hero-ball-face-happy').setDisplaySize(sz, sz);
    this.pvSkin = this.add.image(0, -40, 'skin-crown').setVisible(false);
    this.previewBall.add([this.pvBody, this.pvShade, this.pvFace, this.pvSkin]);

    this.pvNameTxt = this.add.text(410, 650, '', {
      fontFamily: font,
      fontSize: '32px',
      color: UI_PALETTE.ink,
      fontStyle: 'bold',
    }).setOrigin(0.5).setDepth(5);

    this.pvDescTxt = this.add.text(410, 696, '', {
      fontFamily: font,
      fontSize: '20px',
      color: UI_PALETTE.inkMuted,
      fontStyle: 'bold',
    }).setOrigin(0.5).setDepth(5);

    // 切换试穿球体形态按钮
    const forms = [
      { id: 'flesh', label: '肉球', x: 282 },
      { id: 'balloon', label: '气球', x: 410 },
      { id: 'iron', label: '铁球', x: 538 },
    ];
    forms.forEach((f) => {
      const b = makePaperButton(this, f.x, 762, 114, 44, f.label, () => {
        this.previewBallType = f.id;
        this._refreshPreview();
      }, { fontSize: '20px' });
      b.container.setDepth(6);
    });

    // =========================================================================
    // 右侧：8 款手绘装扮网格（2 行 × 4 列）
    // =========================================================================
    this.skinCards = [];
    const cardW = 242;
    const cardH = 250;
    const startX = 790;
    const startY = 395;

    BALL_SKINS.forEach((skin, idx) => {
      const col = idx % 4;
      const row = Math.floor(idx / 4);
      const cx = startX + col * (cardW + 24);
      const cy = startY + row * (cardH + 26);
      const unlocked = isSkinUnlocked(skin.id, this.totalStars);

      const c = this.add.container(cx, cy).setDepth(5);
      const focusRing = this.add.rectangle(0, 0, cardW + 12, cardH + 12, 0x000000, 0)
        .setStrokeStyle(4, hexToInt(UI_PALETTE.focusRing), 1)
        .setVisible(false);

      const bg = this.add.rectangle(0, 0, cardW, cardH, hexToInt(UI_PALETTE.paperWarm), unlocked ? 1 : 0.62)
        .setStrokeStyle(2.5, hexToInt(UI_PALETTE.paperBorder), 0.78)
        .setInteractive({ useHandCursor: true });

      // 缩略球体 + 配饰图标
      const hasArtHero = this.textures.exists('art-hero-flesh');
      const miniBody = this.add.image(0, -24, hasArtHero ? 'art-hero-flesh' : 'hero-ball-body')
        .setDisplaySize(74, 74)
        .setAlpha(unlocked ? 1 : 0.45);
      const miniShade = this.add.image(0, -24, 'hero-ball-shade')
        .setDisplaySize(74, 74)
        .setAlpha(unlocked ? 1 : 0.45)
        .setVisible(!hasArtHero);
      const miniFace = this.add.image(0, -24, 'hero-ball-face-normal').setDisplaySize(74, 74).setAlpha(unlocked ? 1 : 0.45);

      const items = [focusRing, bg, miniBody, miniShade, miniFace];
      if (skin.textureKey && this.textures.exists(skin.textureKey)) {
        const acc = this.add.image(0, -24 + skin.offsetY * 1.5, skin.textureKey)
          .setScale(0.36)
          .setAlpha(unlocked ? 1 : 0.5);
        items.push(acc);
      }

      const name = this.add.text(0, 56, skin.name, {
        fontFamily: font,
        fontSize: '23px',
        color: unlocked ? UI_PALETTE.ink : UI_PALETTE.inkMuted,
        fontStyle: 'bold',
      }).setOrigin(0.5);

      const badge = this.add.text(
        0,
        92,
        unlocked ? (settings.selectedSkin === skin.id ? '✓ 穿戴中' : '点击装备') : `需要 ★ ${skin.starsRequired}`,
        {
          fontFamily: font,
          fontSize: '18px',
          color: unlocked ? UI_PALETTE.positiveBtn : UI_PALETTE.primaryBtn,
          fontStyle: 'bold',
        }
      ).setOrigin(0.5);

      items.push(name, badge);
      if (!unlocked) {
        items.push(this.add.image(86, -92, 'ui-lock').setDisplaySize(24, 26));
      }

      bg.on('pointerdown', () => {
        synthAudio.unlock();
        if (!unlocked) {
          synthAudio.playHurt();
          return;
        }
        settings.selectedSkin = skin.id;
        this.registry.set('settings', settings);
        saveSettingsToStorage(settings);
        synthAudio.playMedalPop(2);
        this._refreshCards();
        this._refreshPreview();
      });

      c.add(items);
      this.skinCards.push({ skin, unlocked, focusRing, badge, bg });
    });

    this._refreshCards();
    this._refreshPreview();

    const onKey = (ev) => {
      if (ev.code === 'Escape') this._goBack();
    };
    this.input.keyboard.on('keydown', onKey);
    this.events.once('shutdown', () => this.input?.keyboard?.off('keydown', onKey));

    playIrisIn(this, { duration: 360 });
  }

  _refreshCards() {
    const settings = this.registry.get('settings') || {};
    for (const card of this.skinCards) {
      const equipped = settings.selectedSkin === card.skin.id;
      card.focusRing.setVisible(equipped);
      if (card.unlocked) {
        card.badge.setText(equipped ? '✓ 穿戴中' : '点击装备');
        card.badge.setColor(equipped ? UI_PALETTE.primaryBtn : UI_PALETTE.positiveBtn);
      }
    }
  }

  _refreshPreview() {
    const settings = this.registry.get('settings') || {};
    const skin = getSkinById(settings.selectedSkin);

    const artKey = this.previewBallType === 'balloon'
      ? 'art-hero-balloon'
      : this.previewBallType === 'iron'
        ? 'art-hero-iron'
        : 'art-hero-flesh';
    const hasArt = this.textures.exists(artKey);
    const bodyKey = hasArt
      ? artKey
      : this.previewBallType === 'balloon'
        ? 'balloon-ball-body'
        : this.previewBallType === 'iron'
          ? 'iron-ball-body'
          : 'hero-ball-body';
    const shadeKey = this.previewBallType === 'balloon'
      ? 'balloon-ball-shade'
      : this.previewBallType === 'iron'
        ? 'iron-ball-shade'
        : 'hero-ball-shade';
    const faceKey = this.previewBallType === 'iron' ? 'iron-ball-face-happy' : 'hero-ball-face-happy';

    this.pvBody.setTexture(bodyKey);
    this.pvShade.setTexture(shadeKey).setVisible(!hasArt);
    this.pvFace.setTexture(this.textures.exists(faceKey) ? faceKey : 'hero-ball-face-happy');

    if (skin.textureKey && this.textures.exists(skin.textureKey)) {
      this.pvSkin.setTexture(skin.textureKey).setPosition(0, skin.offsetY * 3.1).setScale(0.78).setVisible(true);
    } else {
      this.pvSkin.setVisible(false);
    }

    this.pvNameTxt.setText(skin.name);
    this.pvDescTxt.setText(skin.desc);
  }

  _goBack() {
    if (this.isTransitioning) return;
    this.isTransitioning = true;
    playIrisOut(this, {
      duration: 300,
      onComplete: () => this.scene.start(this.returnTo),
    });
  }

  update(time) {
    if (this.previewBall) {
      this.previewBall.y = 480 + Math.sin(time * 0.004) * 14;
      this.pvBody.rotation = Math.sin(time * 0.0018) * 0.45;
    }
  }
}
