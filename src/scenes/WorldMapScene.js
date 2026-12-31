import Phaser from 'phaser';
import { TUNING } from '../config/tuning.js';
import { LEVELS } from '../rules/levelData.js';
import { formatTimeMs } from '../rules/gameState.js';
import {
  getLevelParTimeMs,
  isLevelUnlocked,
  summarizeCampaignProgress,
} from '../rules/medals.js';
import { getSkinById } from '../rules/skins.js';
import { UI_PALETTE, THEME_PALETTES, hexToInt, hexToRgba } from '../gfx/palette.js';
import { synthAudio } from '../audio/synthAudio.js';
import {
  ensurePaperPanelTexture,
  makePaperButton,
  playIrisIn,
  playIrisOut,
} from '../ui/transitions.js';

/**
 * 12 关手绘冒险世界路线图坐标（从左下晴空草原蜿蜒穿越六大奇境直抵右上星耀王座）
 */
const MAP_NODES = [
  { x: 185, y: 710 }, // 1. 绿野弹跳坡
  { x: 350, y: 585 }, // 2. 轻云气球谷
  { x: 525, y: 450 }, // 3. 凛冬双径谷
  { x: 705, y: 590 }, // 4. 铁甲荆棘窟
  { x: 875, y: 720 }, // 5. 幽蓝深海遗迹
  { x: 1055, y: 570 }, // 6. 赤焰盘旋塔 (中段 Boss)
  { x: 1230, y: 410 }, // 7. 月面星环站
  { x: 965, y: 315 }, // 8. 苍穹三翼殿
  { x: 1210, y: 235 }, // 9. 终极星野大合集 (Boss)
  { x: 1450, y: 265 }, // 10. 极风风车峡谷
  { x: 1615, y: 435 }, // 11. 暗影滚石地窟
  { x: 1715, y: 235 }, // 12. 星耀王座终章 (终局 Boss)
];

export default class WorldMapScene extends Phaser.Scene {
  constructor() {
    super('worldmap');
  }

  init(data = {}) {
    const savedIdx = this.registry.get('currentLevelIndex') ?? 0;
    this.selectedIdx = typeof data.focusIndex === 'number' ? data.focusIndex : savedIdx;
    this.isTransitioning = false;
  }

  create() {
    const W = TUNING.VIEW_WIDTH;
    const H = TUNING.VIEW_HEIGHT;
    const font = UI_PALETTE.fontFamily;
    this.cameras.main.setBackgroundColor('#2B3A4C');
    if (this.scene.isActive('hud')) this.scene.stop('hud');
    this.game.events.emit('hud-menu-state', true);

    const settings = this.registry.get('settings') || {};
    const store = this.registry.get('progressStore') || {};
    const summary = summarizeCampaignProgress(LEVELS, store);
    synthAudio.applySettings(settings);
    synthAudio.setMusicTheme('title');

    // 1. 优先使用高精手绘水彩羊皮纸世界大地图底图（无图时回退程序底图）
    if (this.textures.exists('art-world-map')) {
      this.add.image(W * 0.5, H * 0.5, 'art-world-map').setDisplaySize(W, H).setDepth(0);
    } else {
      this._generateWorldMapBackdrop();
      this.add.image(W * 0.5, H * 0.5, 'world-map-parchment').setDepth(0);
    }

    // 2. 顶部栏：标题 + 全局进度 + 返回主界面 / 装扮工坊
    const topBarKey = ensurePaperPanelTexture(this, 'map-topbar-paper', 1840, 88);
    this.add.image(W * 0.5, 58, topBarKey).setAlpha(0.95).setDepth(10);

    this.add.text(92, 58, '世 界 冒 险 地 图', {
      fontFamily: font,
      fontSize: '36px',
      color: UI_PALETTE.ink,
      fontStyle: 'bold',
    }).setOrigin(0, 0.5).setDepth(11);

    this.add.text(
      W * 0.5,
      58,
      `通关 ${summary.clearedCount}/${summary.totalLevels}   ·   ★ ${summary.totalStars}/${summary.maxStars}   ·   勋章 ${summary.totalMedals}/${summary.maxMedals}`,
      {
        fontFamily: font,
        fontSize: '24px',
        color: UI_PALETTE.inkMuted,
        fontStyle: 'bold',
      }
    ).setOrigin(0.5).setDepth(11);

    const btnWardrobe = makePaperButton(this, W - 368, 58, 200, 50, '装扮工坊', () => {
      this._goScene('wardrobe', { returnTo: 'worldmap' });
    }, { variant: 'positive', fontSize: '22px' });
    btnWardrobe.container.setDepth(12);

    const btnHome = makePaperButton(this, W - 156, 58, 180, 50, '主界面', () => {
      this._goScene('title');
    }, { variant: 'secondary', fontSize: '22px', keycap: 'Esc' });
    btnHome.container.setDepth(12);

    // 3. 绘制蜿蜒冒险路径（已走过段点亮金色光路，未解锁段为虚线）
    const pathG = this.add.graphics().setDepth(3);
    for (let i = 0; i < MAP_NODES.length - 1; i++) {
      const a = MAP_NODES[i];
      const b = MAP_NODES[i + 1];
      const unlockedNext = isLevelUnlocked(i + 1, LEVELS, store, settings.unlockAllLevels);
      const steps = 16;
      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        const mx = (a.x + b.x) * 0.5;
        const my = (a.y + b.y) * 0.5 - (i % 2 === 0 ? 34 : -28);
        const px = (1 - t) * (1 - t) * a.x + 2 * (1 - t) * t * mx + t * t * b.x;
        const py = (1 - t) * (1 - t) * a.y + 2 * (1 - t) * t * my + t * t * b.y;
        pathG.fillStyle(unlockedNext ? hexToInt(UI_PALETTE.focusRing) : hexToInt(UI_PALETTE.inkMuted), unlockedNext ? 0.95 : 0.42);
        pathG.fillCircle(px, py, unlockedNext ? 6.5 : 4.5);
        if (unlockedNext) {
          pathG.lineStyle(1.6, hexToInt(UI_PALETTE.paperBorder), 0.7);
          pathG.strokeCircle(px, py, 6.5);
        }
      }
    }

    // 4. 12 个关卡节点圆章（含第 6 / 9 / 12 关 Boss 皇冠标记）
    this.nodeObjs = [];
    LEVELS.forEach((lv, idx) => {
      const pos = MAP_NODES[idx] || { x: 160 + idx * 130, y: 480 };
      const rec = store[lv.id];
      const unlocked = isLevelUnlocked(idx, LEVELS, store, settings.unlockAllLevels);
      const themePal = THEME_PALETTES[lv.theme] || THEME_PALETTES.meadow;
      const isBossLv = Boolean(lv.boss);

      const c = this.add.container(pos.x, pos.y).setDepth(6);

      const pulseRing = this.add.circle(0, 0, isBossLv ? 54 : 44, hexToInt(UI_PALETTE.focusRing), 0)
        .setStrokeStyle(5, hexToInt(UI_PALETTE.focusRing), 0.95)
        .setVisible(false);

      const disc = this.add.circle(
        0,
        0,
        isBossLv ? 44 : 36,
        unlocked ? hexToInt(themePal.accent) : hexToInt(UI_PALETTE.paperEdge),
        1
      )
        .setStrokeStyle(4, hexToInt(UI_PALETTE.paperBorder), 1)
        .setInteractive({ useHandCursor: true });

      const inner = this.add.circle(0, -3, isBossLv ? 34 : 27, hexToInt(UI_PALETTE.paperBg), unlocked ? 0.92 : 0.65);

      const numTxt = this.add.text(0, -2, isBossLv ? '王' : `${idx + 1}`, {
        fontFamily: font,
        fontSize: isBossLv ? '32px' : '30px',
        color: unlocked ? (isBossLv ? UI_PALETTE.primaryBtn : UI_PALETTE.ink) : UI_PALETTE.inkMuted,
        fontStyle: 'bold',
      }).setOrigin(0.5);

      const nameBg = this.add.rectangle(0, isBossLv ? 62 : 54, 168, 30, hexToInt(UI_PALETTE.paperBg), 0.92)
        .setStrokeStyle(1.8, hexToInt(UI_PALETTE.paperBorder), 0.8);
      const nameTxt = this.add.text(0, isBossLv ? 61 : 53, lv.shortTitle, {
        fontFamily: font,
        fontSize: '18px',
        color: UI_PALETTE.ink,
        fontStyle: 'bold',
      }).setOrigin(0.5);

      const items = [pulseRing, disc, inner, numTxt, nameBg, nameTxt];

      if (!unlocked) {
        const lock = this.add.image(24, -22, 'ui-lock').setDisplaySize(26, 28);
        items.push(lock);
      } else if (rec?.completed) {
        const starPill = this.add.text(
          0,
          isBossLv ? 86 : 78,
          `★ ${rec.bestStars}/${lv.stars.length}`,
          {
            fontFamily: font,
            fontSize: '16px',
            color: UI_PALETTE.hudText,
            fontStyle: 'bold',
            stroke: UI_PALETTE.hudStroke,
            strokeThickness: 4,
          }
        ).setOrigin(0.5);
        items.push(starPill);
      }

      disc.on('pointerdown', () => {
        synthAudio.unlock();
        synthAudio.playUiClick();
        if (this.selectedIdx === idx && unlocked) {
          this._launchLevel(idx);
        } else {
          this._selectNode(idx);
        }
      });

      c.add(items);
      this.nodeObjs.push({ idx, container: c, pulseRing, unlocked, pos, lv });
    });

    // 5. 地图上跟着选中节点跳动的小红球化身（带装备的皮肤！）
    this.avatar = this.add.container(0, 0).setDepth(9);
    const hasArtHero = this.textures.exists('art-hero-flesh');
    const avBody = this.add.image(0, 0, hasArtHero ? 'art-hero-flesh' : 'hero-ball-body').setDisplaySize(46, 46);
    const avShade = this.add.image(0, 0, 'hero-ball-shade').setDisplaySize(46, 46).setVisible(!hasArtHero);
    const avFace = this.add.image(0, 0, 'hero-ball-face-happy').setDisplaySize(46, 46);
    const skin = getSkinById(settings.selectedSkin);
    const avParts = [avBody, avShade, avFace];
    if (skin.textureKey && this.textures.exists(skin.textureKey)) {
      avParts.push(this.add.image(0, skin.offsetY, skin.textureKey).setScale(0.24));
    }
    this.avatar.add(avParts);

    // 6. 底部选中关卡详情卡 + 3 枚勋章状态 + 出发按钮
    const infoKey = ensurePaperPanelTexture(this, 'map-info-paper', 1420, 174);
    const infoBox = this.add.container(W * 0.5, H - 108).setDepth(14);
    infoBox.add(this.add.image(0, 0, infoKey).setAlpha(0.97));

    this.infoTitle = this.add.text(-660, -40, '', {
      fontFamily: font,
      fontSize: '34px',
      color: UI_PALETTE.ink,
      fontStyle: 'bold',
    }).setOrigin(0, 0.5);

    this.infoSub = this.add.text(-660, 4, '', {
      fontFamily: font,
      fontSize: '21px',
      color: UI_PALETTE.inkMuted,
      fontStyle: 'bold',
    }).setOrigin(0, 0.5);

    this.infoRecord = this.add.text(-660, 44, '', {
      fontFamily: font,
      fontSize: '20px',
      color: UI_PALETTE.ink,
      fontStyle: 'bold',
    }).setOrigin(0, 0.5);

    // 3 枚勋章预览
    this.medalIcons = [];
    this.medalLabels = [];
    const medalNames = ['通关章', '全星冠', '速通/无伤'];
    for (let i = 0; i < 3; i++) {
      const mx = 105 + i * 114;
      const icon = this.add.image(mx, -14, 'medal-locked').setDisplaySize(60, 60);
      const lbl = this.add.text(mx, 34, medalNames[i], {
        fontFamily: font,
        fontSize: '16px',
        color: UI_PALETTE.inkMuted,
        fontStyle: 'bold',
      }).setOrigin(0.5);
      this.medalIcons.push(icon);
      this.medalLabels.push(lbl);
      infoBox.add([icon, lbl]);
    }

    this.btnPlay = makePaperButton(this, 535, 0, 260, 74, '出发冒险', () => {
      this._launchLevel(this.selectedIdx);
    }, { variant: 'primary', fontSize: '30px', keycap: 'Enter' });

    infoBox.add([this.infoTitle, this.infoSub, this.infoRecord, this.btnPlay.container]);

    this._selectNode(Math.max(0, Math.min(LEVELS.length - 1, this.selectedIdx)), true);

    // 键盘方向键切换节点 + 回车出发
    const onKey = (ev) => {
      synthAudio.unlock();
      if (this.isTransitioning) return;
      if (ev.code === 'Escape') {
        this._goScene('title');
      } else if (ev.code === 'ArrowRight' || ev.code === 'KeyD' || ev.code === 'ArrowUp' || ev.code === 'KeyW') {
        this._selectNode((this.selectedIdx + 1) % LEVELS.length);
        synthAudio.playUiHover();
      } else if (ev.code === 'ArrowLeft' || ev.code === 'KeyA' || ev.code === 'ArrowDown' || ev.code === 'KeyS') {
        this._selectNode((this.selectedIdx - 1 + LEVELS.length) % LEVELS.length);
        synthAudio.playUiHover();
      } else if (ev.code === 'Enter' || ev.code === 'Space') {
        this._launchLevel(this.selectedIdx);
      }
    };
    this.input.keyboard.on('keydown', onKey);
    this.events.once('shutdown', () => {
      this.input?.keyboard?.off('keydown', onKey);
    });

    playIrisIn(this, { duration: 400 });
  }

  _selectNode(idx, instant = false) {
    this.selectedIdx = idx;
    const node = this.nodeObjs[idx];
    const lv = node.lv;
    const store = this.registry.get('progressStore') || {};
    const rec = store[lv.id];
    const parMs = getLevelParTimeMs(lv.id);
    const themePal = THEME_PALETTES[lv.theme] || THEME_PALETTES.meadow;

    this.nodeObjs.forEach((n, i) => {
      n.pulseRing.setVisible(i === idx);
      n.container.setScale(i === idx ? 1.12 : 1);
    });

    const targetX = node.pos.x;
    const targetY = node.pos.y - 54;
    if (instant) {
      this.avatar.setPosition(targetX, targetY);
    } else {
      this.tweens.killTweensOf(this.avatar);
      this.tweens.add({
        targets: this.avatar,
        x: targetX,
        y: targetY,
        duration: 240,
        ease: 'Back.easeOut',
      });
    }

    this.infoTitle.setText(`${lv.title}  ·  ${themePal.name}`);
    this.infoSub.setText(`${lv.mechanicTag}   |   金牌速通目标：${formatTimeMs(parMs)}`);

    if (!node.unlocked) {
      this.infoRecord.setText('未解锁：通关上一关即可开启（或在主界面设置中开启「自由选关」）');
      this.btnPlay.setLabel('尚未解锁');
    } else if (rec?.completed) {
      const tags = [];
      if (rec.bestSpeedGold) tags.push('速通金杯');
      if (rec.bestNoDamage) tags.push('无伤大师');
      const extra = tags.length ? `  [${tags.join(' · ')}]` : '';
      this.infoRecord.setText(
        `最佳记录：★ ${rec.bestStars}/${lv.stars.length}   用时 ${formatTimeMs(rec.bestTimeMs ?? 0)}${extra}`
      );
      this.btnPlay.setLabel('再次挑战');
    } else {
      this.infoRecord.setText('尚未通关 · 首次挑战点亮冒险路线！');
      this.btnPlay.setLabel('出发冒险');
    }

    const gotClear = Boolean(rec?.completed);
    const gotStars = gotClear && (rec.bestStars || 0) >= lv.stars.length;
    const gotElite = gotClear && (rec.bestSpeedGold || rec.bestNoDamage);
    this.medalIcons[0].setTexture(gotClear ? 'medal-clear' : 'medal-locked');
    this.medalIcons[1].setTexture(gotStars ? 'medal-star' : 'medal-locked');
    this.medalIcons[2].setTexture(
      gotElite ? (rec.bestNoDamage ? 'medal-nodmg' : 'medal-speed') : 'medal-locked'
    );
  }

  _launchLevel(idx) {
    const node = this.nodeObjs[idx];
    if (!node?.unlocked) {
      synthAudio.playHurt();
      return;
    }
    if (this.isTransitioning) return;
    this.isTransitioning = true;
    this.registry.set('currentLevelIndex', idx);

    playIrisOut(this, {
      x: node.pos.x,
      y: node.pos.y,
      duration: 380,
      onComplete: () => {
        this.scene.start('play', { levelIndex: idx });
        if (!this.scene.isActive('hud')) this.scene.launch('hud');
        this.scene.bringToTop('hud');
      },
    });
  }

  _goScene(target, data = {}) {
    if (this.isTransitioning) return;
    this.isTransitioning = true;
    playIrisOut(this, {
      duration: 320,
      onComplete: () => this.scene.start(target, data),
    });
  }

  update(time) {
    if (this.avatar) {
      const node = this.nodeObjs[this.selectedIdx];
      if (node && !this.tweens.isTweening(this.avatar)) {
        this.avatar.y = node.pos.y - 54 + Math.sin(time * 0.0065) * 6;
      }
    }
  }

  _generateWorldMapBackdrop() {
    if (this.textures.exists('world-map-parchment')) return;
    const W = TUNING.VIEW_WIDTH;
    const H = TUNING.VIEW_HEIGHT;
    const tex = this.textures.createCanvas('world-map-parchment', W, H);
    const ctx = tex.getContext();

    // 温暖羊皮纸底色
    const baseG = ctx.createLinearGradient(0, 0, W, H);
    baseG.addColorStop(0, '#E9DEC7');
    baseG.addColorStop(0.5, '#EFE5D1');
    baseG.addColorStop(1, '#DFCFAE');
    ctx.fillStyle = baseG;
    ctx.fillRect(0, 0, W, H);

    // 六大生物群落水彩晕染岛屿
    const islands = [
      { x: 330, y: 635, rx: 280, ry: 170, col: '#8AB862', rim: '#5E883E', label: '晴空草原' },
      { x: 660, y: 420, rx: 210, ry: 135, col: '#BBD6E6', rim: '#6C98B8', label: '凛冬冰原' },
      { x: 1050, y: 700, rx: 230, ry: 135, col: '#69B1BF', rim: '#3A7C8E', label: '幽蓝深海' },
      { x: 1120, y: 540, rx: 260, ry: 135, col: '#C4775E', rim: '#7E3D2E', label: '赤焰火山' },
      { x: 1475, y: 375, rx: 195, ry: 130, col: '#8B87B3', rim: '#4E4B78', label: '深空月面' },
      { x: 1190, y: 270, rx: 210, ry: 115, col: '#E8D59C', rim: '#B5964C', label: '云巅神殿' },
      { x: 1645, y: 245, rx: 155, ry: 110, col: '#D97B66', rim: '#8C352B', label: '方块王城' },
    ];

    for (const isl of islands) {
      const rg = ctx.createRadialGradient(isl.x, isl.y, 18, isl.x, isl.y, isl.rx);
      rg.addColorStop(0, hexToRgba(isl.col, 0.72));
      rg.addColorStop(0.75, hexToRgba(isl.col, 0.36));
      rg.addColorStop(1, hexToRgba(isl.col, 0));
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.ellipse(isl.x, isl.y, isl.rx, isl.ry, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = hexToRgba(isl.rim, 0.35);
      ctx.lineWidth = 3;
      ctx.setLineDash([12, 8]);
      ctx.beginPath();
      ctx.ellipse(isl.x, isl.y, isl.rx * 0.74, isl.ry * 0.74, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // 经纬航海装饰线与指南针
    ctx.strokeStyle = hexToRgba(UI_PALETTE.paperBorder, 0.12);
    ctx.lineWidth = 1.5;
    for (let x = 160; x < W; x += 240) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 160; y < H; y += 220) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    // 左上复古指南针装饰
    const cx = 170;
    const cy = 240;
    ctx.strokeStyle = hexToRgba(UI_PALETTE.paperBorder, 0.4);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, 56, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = hexToRgba(UI_PALETTE.primaryBtn, 0.6);
    ctx.beginPath();
    ctx.moveTo(cx, cy - 48);
    ctx.lineTo(cx + 12, cy);
    ctx.lineTo(cx - 12, cy);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = hexToRgba(UI_PALETTE.inkMuted, 0.45);
    ctx.beginPath();
    ctx.moveTo(cx, cy + 48);
    ctx.lineTo(cx + 12, cy);
    ctx.lineTo(cx - 12, cy);
    ctx.closePath();
    ctx.fill();

    tex.refresh();
  }
}
