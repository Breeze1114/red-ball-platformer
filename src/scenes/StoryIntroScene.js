import Phaser from 'phaser';
import { TUNING } from '../config/tuning.js';
import { saveSettingsToStorage } from '../rules/settings.js';
import { UI_PALETTE, PROP_PALETTE, HERO_PALETTE, hexToInt, hexToRgba } from '../gfx/palette.js';
import { synthAudio } from '../audio/synthAudio.js';
import {
  ensurePaperPanelTexture,
  makePaperButton,
  playIrisIn,
  playIrisOut,
} from '../ui/transitions.js';

/**
 * 4 格无字绘本风开场故事漫画（5~8 秒建立世界观与冒险动机）
 * 1. 晴空草原上，圆滚滚的红球伙伴们在金色星星下快乐玩耍
 * 2. 乌云压境！巨型机械黑方块从天而降，把圆球伙伴压扁成方糖、夺走星星！
 * 3. 红球怒气冲冲地蓄力弹起，燃起斗志
 * 4. 冲向远方的六大奇境，誓要夺回星星、击败方块王！
 */
export default class StoryIntroScene extends Phaser.Scene {
  constructor() {
    super('story-intro');
  }

  init(data = {}) {
    this.nextScene = data.nextScene || 'worldmap';
    this.currentPanel = 0;
    this.isTransitioning = false;
  }

  create() {
    const W = TUNING.VIEW_WIDTH;
    const H = TUNING.VIEW_HEIGHT;
    const font = UI_PALETTE.fontFamily;
    this.cameras.main.setBackgroundColor('#241E22');
    this.game.events.emit('hud-menu-state', true);

    this._generateComicTextures();

    const boardKey = ensurePaperPanelTexture(this, 'story-board-paper', 1640, 860);
    this.add.image(W * 0.5, H * 0.5 - 12, boardKey).setDepth(1);

    this.add.text(W * 0.5, 134, '故 事 序 幕', {
      fontFamily: font,
      fontSize: '42px',
      color: UI_PALETTE.ink,
      fontStyle: 'bold',
    }).setOrigin(0.5).setDepth(3);

    const panels = [
      {
        key: this.textures.exists('art-story-panel-1') ? 'art-story-panel-1' : 'comic-panel-1',
        x: W * 0.5 - 372,
        y: 374,
        caption: '① 晴空草原上，圆球伙伴守护着璀璨星辉',
      },
      {
        key: this.textures.exists('art-story-panel-2') ? 'art-story-panel-2' : 'comic-panel-2',
        x: W * 0.5 + 372,
        y: 374,
        caption: '② 机械方块王突袭，夺走星星并将世界方化！',
      },
      {
        key: this.textures.exists('art-story-panel-3') ? 'art-story-panel-3' : 'comic-panel-3',
        x: W * 0.5 - 372,
        y: 696,
        caption: '③ 小红球握紧斗志：绝不向方块妥协！',
      },
      {
        key: this.textures.exists('art-story-panel-4') ? 'art-story-panel-4' : 'comic-panel-4',
        x: W * 0.5 + 372,
        y: 696,
        caption: '④ 跨越六大奇境，夺回星辰、迎战方块王！',
      },
    ];

    this.panelContainers = [];
    panels.forEach((p, idx) => {
      const c = this.add.container(p.x, p.y).setAlpha(0).setScale(0.92).setDepth(5);
      const frame = this.add.rectangle(0, 0, 696, 266, hexToInt(UI_PALETTE.paperShadow), 0.18)
        .setPosition(5, 6);
      const img = this.add.image(0, -10, p.key).setDisplaySize(684, 232);
      const border = this.add.rectangle(0, -10, 684, 232, 0x000000, 0)
        .setStrokeStyle(4, hexToInt(UI_PALETTE.paperBorder), 1);
      const cap = this.add.text(0, 126, p.caption, {
        fontFamily: font,
        fontSize: '21px',
        color: UI_PALETTE.ink,
        fontStyle: 'bold',
      }).setOrigin(0.5);
      c.add([frame, img, border, cap]);
      this.panelContainers.push(c);

      // 自动按节奏逐格揭示（也可随时点击或按空格加速）
      this.time.delayedCall(260 + idx * 1450, () => this._revealPanel(idx));
    });

    this.btnNext = makePaperButton(this, W * 0.5 + 160, H - 82, 260, 56, '踏上冒险！', () => {
      this._finish();
    }, { variant: 'primary', keycap: 'Space' });
    this.btnNext.container.setDepth(10);

    const btnSkip = makePaperButton(this, W * 0.5 - 160, H - 82, 210, 52, '跳过序幕', () => {
      this._finish();
    }, { variant: 'secondary', keycap: 'Esc' });
    btnSkip.container.setDepth(10);

    const onKey = (ev) => {
      synthAudio.unlock();
      if (ev.code === 'Escape') {
        this._finish();
      } else if (ev.code === 'Space' || ev.code === 'Enter') {
        if (this.currentPanel < this.panelContainers.length) {
          this._revealPanel(this.currentPanel);
        } else {
          this._finish();
        }
      }
    };
    const onPointer = () => {
      synthAudio.unlock();
      if (this.currentPanel < this.panelContainers.length) {
        this._revealPanel(this.currentPanel);
      }
    };
    this.input.keyboard.on('keydown', onKey);
    this.input.on('pointerdown', onPointer);
    this.events.once('shutdown', () => {
      this.input?.keyboard?.off('keydown', onKey);
      this.input?.off('pointerdown', onPointer);
    });

    playIrisIn(this, { duration: 380 });
  }

  _revealPanel(idx) {
    if (idx < 0 || idx >= this.panelContainers.length) return;
    const c = this.panelContainers[idx];
    if (c.alpha > 0.1) return;
    this.currentPanel = Math.max(this.currentPanel, idx + 1);
    if (idx === 1) synthAudio.playBossRoar();
    else if (idx === 2) synthAudio.playJump('flesh');
    else synthAudio.playUiClick();

    this.tweens.add({
      targets: c,
      alpha: 1,
      scaleX: 1,
      scaleY: 1,
      duration: 420,
      ease: 'Back.easeOut',
    });
  }

  _finish() {
    if (this.isTransitioning) return;
    this.isTransitioning = true;
    const settings = this.registry.get('settings') || {};
    settings.seenIntro = true;
    this.registry.set('settings', settings);
    saveSettingsToStorage(settings);

    playIrisOut(this, {
      duration: 340,
      onComplete: () => this.scene.start(this.nextScene),
    });
  }

  _generateComicTextures() {
    const makePanel = (key, drawFn) => {
      if (this.textures.exists(key)) return;
      const tex = this.textures.createCanvas(key, 684, 232);
      const ctx = tex.getContext();
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      drawFn(ctx, 684, 232);
      tex.refresh();
    };

    const drawCuteBall = (ctx, x, y, r, color, outline, mood = 'happy') => {
      const grad = ctx.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.1, x, y, r);
      grad.addColorStop(0, '#FFE4D8');
      grad.addColorStop(0.32, color);
      grad.addColorStop(1, outline);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = outline;
      ctx.stroke();

      ctx.strokeStyle = '#2B1B17';
      ctx.fillStyle = '#2B1B17';
      ctx.lineWidth = 2.6;
      if (mood === 'happy') {
        for (const ex of [x - r * 0.28, x + r * 0.28]) {
          ctx.beginPath();
          ctx.arc(ex, y - 2, r * 0.14, Math.PI * 1.1, Math.PI * 1.9);
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(x, y + 4, r * 0.22, 0.15, Math.PI - 0.15);
        ctx.stroke();
      } else if (mood === 'angry') {
        for (const [ex, dir] of [[x - r * 0.28, 1], [x + r * 0.28, -1]]) {
          ctx.beginPath();
          ctx.arc(ex, y + 1, r * 0.13, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(ex - dir * 8, y - 10);
          ctx.lineTo(ex + dir * 7, y - 4);
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.moveTo(x - 8, y + 10);
        ctx.quadraticCurveTo(x, y + 6, x + 8, y + 10);
        ctx.stroke();
      } else {
        for (const ex of [x - r * 0.28, x + r * 0.28]) {
          ctx.beginPath();
          ctx.arc(ex, y - 2, r * 0.13, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };

    const drawStar = (ctx, x, y, r) => {
      ctx.fillStyle = PROP_PALETTE.star.base;
      ctx.strokeStyle = PROP_PALETTE.star.outline;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const rr = i % 2 === 0 ? r : r * 0.48;
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const px = x + Math.cos(a) * rr;
        const py = y + Math.sin(a) * rr;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    };

    // Panel 1: 晴空和平草原
    makePanel('comic-panel-1', (ctx, w, h) => {
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, '#96C9E6');
      sky.addColorStop(1, '#E9F2DE');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = '#FFEFA8';
      ctx.beginPath();
      ctx.arc(580, 56, 46, 0, Math.PI * 2);
      ctx.fill();

      // 远山与草坡
      ctx.fillStyle = '#89B664';
      ctx.beginPath();
      ctx.moveTo(0, 172);
      ctx.quadraticCurveTo(180, 130, 380, 168);
      ctx.quadraticCurveTo(540, 140, w, 166);
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#6D9B46';
      ctx.fillRect(0, 176, w, 58);

      drawStar(ctx, 342, 72, 26);
      drawStar(ctx, 275, 95, 14);
      drawStar(ctx, 412, 92, 14);
      drawCuteBall(ctx, 220, 152, 28, HERO_PALETTE.base, HERO_PALETTE.outline, 'happy');
      drawCuteBall(ctx, 336, 156, 24, '#E86A92', '#6F223F', 'happy');
      drawCuteBall(ctx, 452, 154, 25, '#E8A83B', '#7A4C12', 'happy');
    });

    // Panel 2: 方块王入侵
    makePanel('comic-panel-2', (ctx, w, h) => {
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, '#3D354B');
      sky.addColorStop(1, '#78576A');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // 紫色吸入光束
      ctx.fillStyle = 'rgba(235, 120, 74, 0.25)';
      ctx.beginPath();
      ctx.moveTo(300, 118);
      ctx.lineTo(390, 118);
      ctx.lineTo(480, 232);
      ctx.lineTo(200, 232);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#534955';
      ctx.fillRect(0, 182, w, 50);

      // 巨型机械方块王
      ctx.fillStyle = '#423E4A';
      ctx.strokeStyle = '#1E1B24';
      ctx.lineWidth = 4;
      ctx.fillRect(278, 34, 128, 108);
      ctx.strokeRect(278, 34, 128, 108);
      // 王冠尖角
      ctx.fillStyle = '#D88B2C';
      ctx.beginPath();
      ctx.moveTo(298, 34);
      ctx.lineTo(312, 12);
      ctx.lineTo(342, 28);
      ctx.lineTo(372, 12);
      ctx.lineTo(386, 34);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // 凶恶红眼
      ctx.fillStyle = '#F25A3C';
      ctx.fillRect(304, 72, 24, 14);
      ctx.fillRect(356, 72, 24, 14);

      // 被吸走的星星 & 被吓坏的小红球
      drawStar(ctx, 342, 162, 18);
      drawStar(ctx, 294, 184, 12);
      drawCuteBall(ctx, 130, 164, 26, HERO_PALETTE.base, HERO_PALETTE.outline, 'angry');

      // 被变成方块的小伙伴
      ctx.fillStyle = '#7A6F82';
      ctx.fillRect(512, 152, 34, 34);
      ctx.strokeRect(512, 152, 34, 34);
    });

    // Panel 3: 红球燃起斗志
    makePanel('comic-panel-3', (ctx, w, h) => {
      const bg = ctx.createRadialGradient(w * 0.5, h * 0.5, 20, w * 0.5, h * 0.5, 360);
      bg.addColorStop(0, '#FFF1C9');
      bg.addColorStop(0.55, '#EBA463');
      bg.addColorStop(1, '#B84B36');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // 漫画速度线
      ctx.strokeStyle = hexToRgba('#FFF6DE', 0.55);
      ctx.lineWidth = 3;
      for (let i = 0; i < 20; i++) {
        const a = (i / 20) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(w * 0.5 + Math.cos(a) * 95, h * 0.5 + Math.sin(a) * 65);
        ctx.lineTo(w * 0.5 + Math.cos(a) * 340, h * 0.5 + Math.sin(a) * 200);
        ctx.stroke();
      }

      // 三个球体剪影：气球 / 红球 / 铁球
      drawCuteBall(ctx, 195, 118, 32, '#E86A92', '#6F223F', 'normal');
      drawCuteBall(ctx, 490, 122, 34, '#718193', '#222A35', 'angry');
      drawCuteBall(ctx, w * 0.5, 118, 52, HERO_PALETTE.base, HERO_PALETTE.outline, 'angry');
    });

    // Panel 4: 冲向六大奇境
    makePanel('comic-panel-4', (ctx, w, h) => {
      const sky = ctx.createLinearGradient(0, 0, w, 0);
      sky.addColorStop(0, '#95C6E0');
      sky.addColorStop(0.45, '#E6D6A8');
      sky.addColorStop(1, '#4C4A76');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // 远景奇境剪影：雪山、火山、月球、神殿
      ctx.fillStyle = '#C7D9E8';
      ctx.beginPath();
      ctx.moveTo(190, 190);
      ctx.lineTo(270, 82);
      ctx.lineTo(350, 190);
      ctx.fill();

      ctx.fillStyle = '#6D5463';
      ctx.beginPath();
      ctx.moveTo(340, 190);
      ctx.lineTo(425, 76);
      ctx.lineTo(510, 190);
      ctx.fill();

      ctx.fillStyle = '#DCE0F2';
      ctx.beginPath();
      ctx.arc(590, 62, 34, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#6B9947';
      ctx.beginPath();
      ctx.moveTo(0, 165);
      ctx.quadraticCurveTo(180, 185, 360, 196);
      ctx.lineTo(w, 196);
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fill();

      // 跃起轨迹虚线
      ctx.setLineDash([10, 8]);
      ctx.strokeStyle = '#FFF4D4';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(84, 165);
      ctx.quadraticCurveTo(190, 56, 290, 108);
      ctx.stroke();
      ctx.setLineDash([]);

      drawCuteBall(ctx, 294, 106, 28, HERO_PALETTE.base, HERO_PALETTE.outline, 'happy');
      drawStar(ctx, 592, 134, 20);
    });
  }
}
