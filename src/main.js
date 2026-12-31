import Phaser from 'phaser';
import { TUNING } from './config/tuning.js';
import { UI_PALETTE } from './gfx/palette.js';
import BootScene from './scenes/BootScene.js';
import TitleScene from './scenes/TitleScene.js';
import StoryIntroScene from './scenes/StoryIntroScene.js';
import WorldMapScene from './scenes/WorldMapScene.js';
import WardrobeScene from './scenes/WardrobeScene.js';
import PlayScene from './scenes/PlayScene.js';
import HudScene from './scenes/HudScene.js';
import { setupTouchControls } from './ui/touchControls.js';

async function waitForGameFonts() {
  if (typeof document === 'undefined' || !document.fonts || !document.fonts.load) return;
  try {
    const loads = Promise.all([
      document.fonts.load('400 24px "LXGW WenKai"'),
      document.fonts.load('700 24px "LXGW WenKai"'),
      document.fonts.ready,
    ]);
    await Promise.race([
      loads,
      new Promise((resolve) => setTimeout(resolve, 2500)),
    ]);
  } catch {
    // 字体加载异常时优雅回退，不阻断启动
  }
}

async function bootGame() {
  await waitForGameFonts();

  const config = {
    type: Phaser.AUTO,
    parent: 'game',
    width: TUNING.VIEW_WIDTH,
    height: TUNING.VIEW_HEIGHT,
    backgroundColor: UI_PALETTE.pageBg,
    render: {
      antialias: true,
      antialiasGL: true,
      roundPixels: false,
    },
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    input: {
      activePointers: 4,
    },
    physics: {
      default: 'matter',
      matter: {
        gravity: { x: 0, y: TUNING.WORLD_GRAVITY_Y, scale: TUNING.WORLD_GRAVITY_SCALE },
        autoUpdate: false, // 由 PlayScene 手动零延迟同步步进 + 插值，消除 MatterRunner 平滑延迟
        positionIterations: 8,
        velocityIterations: 6,
        debug: false,
      },
    },
    scene: [
      BootScene,
      TitleScene,
      StoryIntroScene,
      WorldMapScene,
      WardrobeScene,
      PlayScene,
      HudScene,
    ],
  };

  const game = new Phaser.Game(config);
  setupTouchControls(game);
  Object.assign(window, { game });
}

bootGame();
