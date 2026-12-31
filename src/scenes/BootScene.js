import Phaser from 'phaser';
import { generatePrototypeTextures } from '../gfx/textures.js';
import { LEVELS } from '../rules/levelData.js';
import { loadProgressFromStorage } from '../rules/gameState.js';
import { loadSettingsFromStorage } from '../rules/settings.js';
import { synthAudio } from '../audio/synthAudio.js';

export default class BootScene extends Phaser.Scene {
  constructor() {
    super('boot');
  }

  preload() {
    const v = '20261229r4';
    // 1. 预加载晴空草原主题图，确保标题主界面首帧即可完整呈现
    for (const [suffix, file] of [
      ['bg-far', 'bg-far.webp'],
      ['bg-mid', 'bg-mid.webp'],
      ['terrain-cap', 'terrain-cap.webp'],
      ['terrain-body', 'terrain-body.webp'],
    ]) {
      const key = `meadow-${suffix}`;
      if (!this.textures.exists(key)) {
        this.load.image(key, `./assets/art/meadow/${file}?v=${v}`);
      }
    }

    // 2. 预加载方向 1 手绘厚涂精灵图集（16 张，合计仅 ~170 KB）
    const spriteNames = [
      'hero-flesh',
      'hero-balloon',
      'hero-iron',
      'enemy-minion',
      'enemy-armored',
      'enemy-drone',
      'enemy-charger',
      'boss-body',
      'prop-star',
      'prop-crate',
      'prop-bomb-crate',
      'prop-cracked-block',
      'prop-spikes',
      'prop-spring',
      'prop-boulder',
      'prop-seesaw-plank',
    ];
    for (const name of spriteNames) {
      const key = `art-${name}`;
      if (!this.textures.exists(key)) {
        this.load.image(key, `./assets/art/sprites/${name}.webp?v=${v}`);
      }
    }

    // 3. 预加载方向 3 绘本插画图集（大地图 / 4 格开场漫画 / 标题卷轴饰带）
    const illustNames = [
      'world-map',
      'story-panel-1',
      'story-panel-2',
      'story-panel-3',
      'story-panel-4',
      'title-logo-emblem',
    ];
    for (const name of illustNames) {
      const key = `art-${name}`;
      if (!this.textures.exists(key)) {
        this.load.image(key, `./assets/art/illustrations/${name}.webp?v=${v}`);
      }
    }
  }

  create() {
    generatePrototypeTextures(this);

    const progress = loadProgressFromStorage();
    const settings = loadSettingsFromStorage();
    this.registry.set('progressStore', progress);
    this.registry.set('settings', settings);
    synthAudio.applySettings(settings);

    let directLevel = null;
    let debugEnabled = false;
    let forceUnlock = false;
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const lvParam = Number(params.get('level'));
      if (Number.isInteger(lvParam) && lvParam >= 1 && lvParam <= LEVELS.length) {
        directLevel = lvParam - 1;
      }
      debugEnabled = params.get('debug') === '1';
      forceUnlock = params.get('unlock') === '1';
    }
    if (forceUnlock) {
      settings.unlockAllLevels = true;
    }

    this.registry.set('debugEnabled', debugEnabled);

    // 若 URL 显式指定 ?level=N，保留直达关卡以便快速试玩/调试；否则进入正式标题主界面
    if (directLevel !== null) {
      this.registry.set('currentLevelIndex', directLevel);
      this.scene.start('play', { levelIndex: directLevel });
      if (!this.scene.isActive('hud')) {
        this.scene.launch('hud');
      }
      this.scene.bringToTop('hud');
    } else {
      // 默认聚焦到玩家最新解锁关卡
      let latestIdx = 0;
      for (let i = 0; i < LEVELS.length; i++) {
        if (progress[LEVELS[i].id]?.completed) {
          latestIdx = Math.min(LEVELS.length - 1, i + 1);
        }
      }
      this.registry.set('currentLevelIndex', latestIdx);
      this.scene.start('title');
    }
  }
}
