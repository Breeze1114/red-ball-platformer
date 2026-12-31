import Phaser from 'phaser';
import { TUNING } from '../config/tuning.js';
import { LEVELS, getLevelByIndex } from '../rules/levelData.js';
import {
  createBallFeelState,
  resetBallFeelState,
  stepBallFeel,
  getBallForm,
} from '../rules/ballFeel.js';
import {
  createGameState,
  reachGoal,
  recordLevelCompletion,
  saveProgressToStorage,
  cycleUnlockedBall,
} from '../rules/gameState.js';
import {
  buildParallaxBackdrop,
  renderThemeMergedTerrain,
  decorateTerrainProps,
} from '../gfx/terrainRenderer.js';
import { PROP_PALETTE, UI_PALETTE, hexToInt } from '../gfx/palette.js';
import { synthAudio } from '../audio/synthAudio.js';
import { evaluateRunMedals, summarizeCampaignProgress } from '../rules/medals.js';
import { getUnlockedSkins } from '../rules/skins.js';
import { playIrisIn, playIrisOut } from '../ui/transitions.js';
import {
  buildEnergyConduits,
  updateEnergyConduits,
  buildCrackedBlocks,
  triggerGroundPoundShockwave,
  buildEnhancedEnemies,
  stepEnhancedEnemies,
  buildBossArena,
  stepBossArena,
} from './playHelpers.js';
import {
  buildSeesaws,
  stepSeesaws,
  buildBoulders,
  stepBoulders,
  resetBouldersOnRespawn,
  buildSpinners,
  stepSpinners,
  buildBombCrates,
  stepBombCrates,
} from './physicsProps.js';
import { setupCamera, snapCameraTo, updateCamera } from './play/cameraController.js';
import {
  createFeedbackSystems,
  addTrauma,
  triggerHitStop,
  spawnRingWave,
  updateTrailPool,
  updateAmbientLife,
} from './play/feedbackSystem.js';
import {
  buildPlayerEntity,
  switchToBall,
  findGroundSurfaceBelow,
  syncPlayerVisuals,
} from './play/playerVisual.js';
import {
  buildGravityAndSwimZones,
  buildWindZones,
  buildWaterAndHazards,
  buildCrumblePlatforms,
  buildMovingPlatforms,
  buildSwitchesAndGates,
  buildOneWayPlatforms,
  buildKeySeals,
  buildPortals,
  buildDirectionSigns,
  buildSprings,
  buildBumpers,
  buildCrates,
  buildStars,
  buildBallPickups,
  buildCheckpointsAndGoal,
  handleCollisions,
  handleCollisionEnd,
  handleInstantDeath,
  stepWorldContraptions,
} from './play/hazardsAndInteractions.js';

function lerpAngleShortest(from, to, alpha) {
  return from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * alpha;
}

export default class PlayScene extends Phaser.Scene {
  constructor() {
    super('play');
  }

  init(data = {}) {
    const requestedIndex =
      typeof data.levelIndex === 'number'
        ? data.levelIndex
        : this.registry.get('currentLevelIndex') ?? 0;

    this.level = getLevelByIndex(requestedIndex);
    this.levelIndex = this.level.index;
    this.registry.set('currentLevelIndex', this.levelIndex);

    this.baseGravityScale = this.level.environment?.gravityScale ?? 1.0;
    this.levelUnderwater = Boolean(this.level.environment?.underwater);

    this.gameState = createGameState(this.level);
    this.feelState = createBallFeelState(TUNING);
    this.feelState.ballType = this.gameState.currentBall;

    // 零延迟输入状态与 SOCD 后按优先
    this.pendingJumpPress = false;
    this.pendingJumpRelease = false;
    this.pendingDownPress = false;
    this.pendingAction = null;
    this.pendingBallSwitch = null;
    this.lastHorizDir = 0;
    this.physicsAccMs = 0;
    this.touchSeenPressCount = 0;
    this.touchSeenReleaseCount = 0;
    this.touchSeenSlamCount = 0;
    this.wasInWater = this.levelUnderwater;
    this.pushingCrateThisTick = false;
    this.isSceneSwitching = false;
    this.currentTrailKey = 'ball-trail';

    // 接触追踪与撞墙冲量积累
    this.contactMap = new Map();
    this.bodyRoles = new Map();
    this.wallImpactAccum = 0;
    this.inWindThisTick = false;

    // 相机平滑状态与震屏
    this.camFocus = { x: this.level.spawn.x, y: this.level.spawn.y };
    this.lookAheadOffsetX = 0;
    this.lookAheadOffsetY = 0;
    this.trauma = 0;
    this.shakeTime = 0;
    this.hitStopRemainingMs = 0;
    this.playerPrev = { x: this.level.spawn.x, y: this.level.spawn.y, angle: 0 };

    // 红球表情与眨眼状态
    this.faceOffsetX = 0;
    this.faceOffsetY = 0;
    this.hurtFaceRemainingMs = 0;
    this.blinkCooldownMs = 3000 + Math.random() * 2000;
    this.blinkHoldMs = 0;
    this.currentFaceKey = 'hero-ball-face-normal';

    // 实体集合
    this.movingPlatforms = [];
    this.crumblePlatforms = [];
    this.oneWayPlatforms = [];
    this.bumpers = [];
    this.windZones = [];
    this.gravityZones = [];
    this.swimZones = [];
    this.crates = [];
    this.enemies = [];
    this.springs = [];
    this.switches = [];
    this.gates = new Map();
    this.stars = new Map();
    this.keySeals = new Map();
    this.portals = new Map();
    this.portalCooldownUntilTick = 0;
    this.ballPickups = new Map();
    this.checkpoints = new Map();
    this.waterShimmers = [];
    this.meadowBackdrop = null;
    this.meadowTerrain = null;
    this.meadowGustTimerMs = 4500;
    this.meadowGustX = -9999;
    this.tutorialBubbles = null;
    this.tutorialMoved = false;
    this.tutorialJumped = false;
    this.trailCooldownMs = 0;
    this.trailPool = [];
    this.trailPoolCursor = 0;
    this.minimapPlayerPayload = { x: 0, y: 0, ballType: 'flesh' };
    this.debugInfoPayload = {};
    this.lastTimerSyncSec = -1;
    this.isShuttingDown = false;
  }

  preload() {
    const theme = this.level.theme || 'meadow';
    for (const [suffix, file] of [
      ['bg-far', 'bg-far.webp'],
      ['bg-mid', 'bg-mid.webp'],
      ['terrain-cap', 'terrain-cap.webp'],
      ['terrain-body', 'terrain-body.webp'],
    ]) {
      const key = `${theme}-${suffix}`;
      if (!this.textures.exists(key)) {
        this.load.image(key, `./assets/art/${theme}/${file}`);
      }
    }
  }

  create() {
    const W = this.level.worldWidth;
    const H = this.level.worldHeight;
    const theme = this.level.theme || 'meadow';

    // 1. 主题视差背景、环境动态与主题音乐
    this.meadowBackdrop = buildParallaxBackdrop(this, W, H, theme);
    synthAudio.setMusicTheme(theme);

    // 2. 配置 Matter 物理世界基准重力并关闭 autoUpdate（同帧 60Hz 零延迟步进 + 插值）
    this.matter.world.setGravity(
      0,
      TUNING.WORLD_GRAVITY_Y * this.baseGravityScale,
      TUNING.WORLD_GRAVITY_SCALE
    );
    this.matter.world.autoUpdate = false;

    // 3. 构建地形、机关、敌人、收集品与三层红球
    this._buildTerrain();
    decorateTerrainProps(this, this.level);
    buildGravityAndSwimZones(this);
    buildWindZones(this);
    buildWaterAndHazards(this);
    buildOneWayPlatforms(this);
    buildCrumblePlatforms(this);
    buildMovingPlatforms(this);
    buildSwitchesAndGates(this);
    buildKeySeals(this);
    buildEnergyConduits(this);
    buildCrackedBlocks(this);
    buildSeesaws(this);
    buildSpinners(this);
    buildBombCrates(this);
    buildBoulders(this);
    buildPortals(this);
    buildSprings(this);
    buildBumpers(this);
    buildCrates(this);
    buildEnhancedEnemies(this);
    buildStars(this);
    buildBallPickups(this);
    buildDirectionSigns(this);
    buildCheckpointsAndGoal(this);
    buildBossArena(this);
    buildPlayerEntity(this);
    this._buildFirstLevelTutorialBubbles();

    // 4. 粒子发射器与高速拖尾对象池
    createFeedbackSystems(this);

    // 5. 高清缩放相机初始化
    setupCamera(this, W, H);

    // 6. 键盘与触控控制
    this.cursors = this.input.keyboard.createCursorKeys();
    this.keys = this.input.keyboard.addKeys({
      a: Phaser.Input.Keyboard.KeyCodes.A,
      d: Phaser.Input.Keyboard.KeyCodes.D,
      w: Phaser.Input.Keyboard.KeyCodes.W,
      space: Phaser.Input.Keyboard.KeyCodes.SPACE,
      enter: Phaser.Input.Keyboard.KeyCodes.ENTER,
      r: Phaser.Input.Keyboard.KeyCodes.R,
      h: Phaser.Input.Keyboard.KeyCodes.H,
      m: Phaser.Input.Keyboard.KeyCodes.M,
      l: Phaser.Input.Keyboard.KeyCodes.L,
      p: Phaser.Input.Keyboard.KeyCodes.P,
      esc: Phaser.Input.Keyboard.KeyCodes.ESC,
    });

    const isJumpCode = (code) => code === 'Space' || code === 'KeyW' || code === 'ArrowUp';
    const isLeftCode = (code) => code === 'ArrowLeft' || code === 'KeyA';
    const isRightCode = (code) => code === 'ArrowRight' || code === 'KeyD';

    const onKeyDown = (event) => {
      synthAudio.unlock();
      if (!event.repeat) {
        if (isJumpCode(event.code)) this.pendingJumpPress = true;
        if (event.code === 'ArrowDown' || event.code === 'KeyS') this.pendingDownPress = true;
        if (isLeftCode(event.code)) this.lastHorizDir = -1;
        if (isRightCode(event.code)) this.lastHorizDir = 1;
        if (event.code === 'KeyL') this.pendingAction = 'toggle-level-select';
        if (event.code === 'Escape' || event.code === 'KeyP') this.pendingAction = 'toggle-pause';
        if (event.code === 'KeyH') this.pendingAction = 'toggle-debug';
        if (event.code === 'KeyM') this.pendingAction = 'toggle-mute';
        if (event.code === 'KeyR') this.pendingAction = 'restart';
        if (event.code === 'Enter') this.pendingAction = 'next-level';
        if (event.code === 'Digit1') this.pendingBallSwitch = 'flesh';
        if (event.code === 'Digit2') this.pendingBallSwitch = 'balloon';
        if (event.code === 'Digit3') this.pendingBallSwitch = 'iron';
        if (event.code === 'KeyQ') this.pendingBallSwitch = 'prev';
        if (event.code === 'KeyE') this.pendingBallSwitch = 'next';
      }
    };
    const onKeyUp = (event) => {
      if (isJumpCode(event.code)) {
        this.pendingJumpRelease = true;
      }
      if (isLeftCode(event.code) && (this.cursors.right.isDown || this.keys.d.isDown)) {
        this.lastHorizDir = 1;
      } else if (isRightCode(event.code) && (this.cursors.left.isDown || this.keys.a.isDown)) {
        this.lastHorizDir = -1;
      }
    };
    const onPointerDown = () => synthAudio.unlock();
    this.input.keyboard.on('keydown', onKeyDown);
    this.input.keyboard.on('keyup', onKeyUp);
    this.input.on('pointerdown', onPointerDown);

    // 7. 注册 Matter 碰撞监听
    const onCollisionStart = (event) => handleCollisions(this, event.pairs, true);
    const onCollisionActive = (event) => handleCollisions(this, event.pairs, false);
    const onCollisionEnd = (event) => handleCollisionEnd(this, event.pairs);

    this.matter.world.on('collisionstart', onCollisionStart);
    this.matter.world.on('collisionactive', onCollisionActive);
    this.matter.world.on('collisionend', onCollisionEnd);

    // 8. 来自 HUD 的控制事件
    const onToggleMute = () => {
      const muted = synthAudio.toggleMute();
      this.scene.get('hud')?.events.emit('mute-changed', muted);
    };
    const onRestartRun = () => this._switchToLevel(this.levelIndex);
    const onSelectLevel = (idx) => this._switchToLevel(idx);
    const onNextLevel = () => {
      if (this.levelIndex < LEVELS.length - 1) {
        this._switchToLevel(this.levelIndex + 1);
      } else {
        this.scene.get('hud')?.events.emit('toggle-level-select');
      }
    };
    const onSwitchBall = (ballType) => {
      synthAudio.unlock();
      this.pendingBallSwitch = ballType;
    };
    const onGoWorldMap = () => {
      if (this.isSceneSwitching) return;
      this.isSceneSwitching = true;
      synthAudio.stopRollSound();
      playIrisOut(this, {
        duration: 320,
        onComplete: () => {
          if (this.scene.isActive('hud')) this.scene.stop('hud');
          this.scene.start('worldmap', { focusIndex: this.levelIndex });
        },
      });
    };

    this.events.on('toggle-mute', onToggleMute);
    this.events.on('restart-run', onRestartRun);
    this.events.on('select-level', onSelectLevel);
    this.events.on('next-level', onNextLevel);
    this.events.on('switch-ball', onSwitchBall);
    this.events.on('go-world-map', onGoWorldMap);

    // 8b. 失焦 / 切标签自动暂停
    const onAutoPause = () => {
      if (this.isShuttingDown || this.isSceneSwitching || this.gameState.won) return;
      synthAudio.stopRollSound();
      this.pendingJumpPress = false;
      this.pendingJumpRelease = false;
      this.pendingDownPress = false;
      this.pendingBallSwitch = null;
      const activeHud = this.scene.get('hud');
      if (activeHud && !activeHud.isMenuOpen) {
        activeHud.togglePause(true);
      }
    };
    const onVisibilityChange = () => {
      if (typeof document !== 'undefined' && document.hidden) {
        onAutoPause();
      }
    };
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', onVisibilityChange);
    }
    this.game.events.on('blur', onAutoPause);

    // 9. 安全清理监听
    this.events.once('shutdown', () => {
      this.isShuttingDown = true;
      synthAudio.stopRollSound();
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', onVisibilityChange);
      }
      this.game?.events?.off('blur', onAutoPause);
      this.matter?.world?.off('collisionstart', onCollisionStart);
      this.matter?.world?.off('collisionactive', onCollisionActive);
      this.matter?.world?.off('collisionend', onCollisionEnd);
      this.input?.keyboard?.off('keydown', onKeyDown);
      this.input?.keyboard?.off('keyup', onKeyUp);
      this.input?.off('pointerdown', onPointerDown);
      this.events?.off('toggle-mute', onToggleMute);
      this.events?.off('restart-run', onRestartRun);
      this.events?.off('select-level', onSelectLevel);
      this.events?.off('next-level', onNextLevel);
      this.events?.off('switch-ball', onSwitchBall);
      this.events?.off('go-world-map', onGoWorldMap);
      this.contactMap.clear();
      this.bodyRoles.clear();
    });

    this._emitHudSync();
    this.game.events.emit('hud-menu-state', false);
    const minimapSnap = this._buildMinimapSnapshot();
    this.registry.set('minimapStatic', minimapSnap);
    const hud = this.scene.get('hud');
    hud?.events.emit('reset-ui');
    hud?.events.emit('boss-sync', null);
    hud?.events.emit('minimap-static', minimapSnap);
    hud?.events.emit('show-title-card', {
      title: this.level.title,
      mechanicTag: this.level.mechanicTag,
    });
    playIrisIn(this, { duration: 360 });
  }

  _buildTerrain() {
    for (const p of this.level.platforms || []) {
      const isIce = p.surface === 'ice' || p.kind === 'ice';
      const body = this.matter.add.rectangle(p.x, p.y, p.w, p.h, {
        isStatic: true,
        friction: isIce ? 0.02 : 0.45,
        restitution: 0.05,
        label: `ground:${p.id}`,
      });
      this.bodyRoles.set(body.id, { type: 'ground', surface: isIce ? 'ice' : 'normal' });
    }

    for (const s of this.level.slopes || []) {
      const isIce = s.surface === 'ice' || s.kind === 'ice';
      const cx = (s.verts[0].x + s.verts[1].x + s.verts[2].x) / 3;
      const cy = (s.verts[0].y + s.verts[1].y + s.verts[2].y) / 3;
      const body = this.matter.add.fromVertices(cx, cy, s.verts, {
        isStatic: true,
        friction: isIce ? 0.01 : 0.04,
        restitution: 0.05,
        label: `slope:${s.id}`,
      });
      this.bodyRoles.set(body.id, { type: 'ground', surface: isIce ? 'ice' : 'normal' });
    }

    this.meadowTerrain = renderThemeMergedTerrain(this, this.level);
  }

  _buildFirstLevelTutorialBubbles() {
    if (this.levelIndex !== 0 || this.registry.get('tutorialShown')) return;
    this.registry.set('tutorialShown', true);

    const makeBubble = (x, y, label) => {
      const c = this.add.container(x, y).setDepth(16).setAlpha(0);
      const w = Math.max(106, label.length * 16 + 30);
      const h = 34;
      const bg = this.add.graphics();
      bg.fillStyle(hexToInt(UI_PALETTE.paperBg), 0.94);
      bg.lineStyle(2, hexToInt(UI_PALETTE.paperBorder), 0.9);
      bg.fillRoundedRect(-w / 2, -h / 2, w, h, 10);
      bg.strokeRoundedRect(-w / 2, -h / 2, w, h, 10);
      bg.fillTriangle(-6, h / 2 - 1, 6, h / 2 - 1, 0, h / 2 + 7);
      bg.lineBetween(-6, h / 2, 0, h / 2 + 7);
      bg.lineBetween(6, h / 2, 0, h / 2 + 7);

      const txt = this.add.text(0, -1, label, {
        fontFamily: UI_PALETTE.fontFamily,
        fontSize: '16px',
        color: UI_PALETTE.ink,
        fontStyle: 'bold',
      }).setOrigin(0.5);

      c.add([bg, txt]);
      this.tweens.add({
        targets: c,
        alpha: 1,
        y: y - 4,
        duration: 280,
        delay: 160,
        ease: 'Cubic.easeOut',
      });
      return c;
    };

    const isTouch = Boolean(this.registry.get('touchControlsVisible'));
    const moveBubble = makeBubble(
      this.level.spawn.x + 12,
      this.level.spawn.y - 54,
      isTouch ? '左/右 滚动' : '← → 滚动'
    );
    const jumpBubble = makeBubble(
      this.level.spawn.x + 258,
      this.level.spawn.y - 58,
      isTouch ? '右下 跳跃' : '空格 跳跃'
    );
    this.tutorialBubbles = { moveBubble, jumpBubble };
  }

  _buildMinimapSnapshot() {
    const W = this.level.worldWidth;
    const H = this.level.worldHeight;
    return {
      enabled: W >= 4000 || H >= 1150,
      worldW: W,
      worldH: H,
      platforms: (this.level.platforms || [])
        .filter((p) => !/wall_(left|right|l|r)$/.test(p.id))
        .map((p) => ({ x: p.x, y: p.y, w: p.w, h: p.h })),
      oneWayPlatforms: (this.level.oneWayPlatforms || []).map((p) => ({
        x: p.x, y: p.y, w: p.w, h: p.h,
      })),
      goal: { x: this.level.goal.x, y: this.level.goal.y },
      keys: (this.level.keys || []).map((k) => {
        const g = this.gates.get(k.targetGateId);
        return {
          id: k.id,
          x: k.x,
          y: k.y,
          pairIdx: typeof k.colorIdx === 'number' ? k.colorIdx : (g?.pairIdx ?? 0),
        };
      }),
      ballPickups: (this.level.ballPickups || []).map((bp) => ({
        id: bp.id,
        x: bp.x,
        y: bp.y,
        ballType: bp.ballType,
      })),
    };
  }

  _pointInBox(px, py, box) {
    return (
      px >= box.x - box.w * 0.5 &&
      px <= box.x + box.w * 0.5 &&
      py >= box.y - box.h * 0.5 &&
      py <= box.y + box.h * 0.5
    );
  }

  _stepPhysicsTick() {
    if (this.isShuttingDown || this.gameState.won) return;

    const dtSec = 1 / TUNING.TICK_RATE;
    const pBody = this.playerBody;

    // 1~3. 平台、开关大门与木箱步进
    stepWorldContraptions(this, dtSec);

    // 4. 物理机关、敌人 AI 与 Boss 战步进
    stepSeesaws(this);
    stepSpinners(this);
    stepBombCrates(this);
    stepBoulders(this);
    stepEnhancedEnemies(this);
    stepBossArena(this, this.time.now);

    // 5. 地面接触筛选与移动平台携行
    let bestGround = null;
    for (const c of this.contactMap.values()) {
      if (c.ny <= TUNING.MIN_GROUND_NORMAL_Y) {
        if (!bestGround || c.ny < bestGround.ny) {
          bestGround = c;
        }
      }
    }

    if (bestGround?.moving) {
      const mp = this.movingPlatforms.find((m) => m.body.id === bestGround.bodyId);
      if (mp && Math.abs(mp.lastDeltaX) > 0.0001) {
        this.matter.body.setPosition(
          pBody,
          { x: pBody.position.x + mp.lastDeltaX, y: pBody.position.y },
          false
        );
      } else {
        const role = this.bodyRoles.get(bestGround.bodyId);
        const wb = role?.windmillBlade;
        if (wb && (Math.abs(wb.lastDeltaX) > 0.0001 || Math.abs(wb.lastDeltaY) > 0.0001)) {
          this.matter.body.setPosition(
            pBody,
            { x: pBody.position.x + wb.lastDeltaX, y: pBody.position.y + wb.lastDeltaY },
            false
          );
        }
      }
    }

    // 6. 实时物理环境判定
    let activeGravityScale = this.baseGravityScale;
    for (const gz of this.gravityZones) {
      if (this._pointInBox(pBody.position.x, pBody.position.y, gz)) {
        activeGravityScale = gz.gravityScale;
        break;
      }
    }
    let inWater = this.levelUnderwater;
    if (!inWater) {
      for (const sz of this.swimZones) {
        if (this._pointInBox(pBody.position.x, pBody.position.y, sz)) {
          inWater = true;
          break;
        }
      }
    }

    if (inWater !== this.wasInWater) {
      this.wasInWater = inWater;
      synthAudio.playSplash();
      this.bubbleEmitter.emitParticleAt(pBody.position.x, pBody.position.y, 12);
    }

    // 6.5 球体形态切换
    if (this.pendingBallSwitch) {
      const req = this.pendingBallSwitch;
      this.pendingBallSwitch = null;
      if (req === 'next' || req === 'prev') {
        const nextBall = cycleUnlockedBall(this.gameState, req === 'next' ? 1 : -1);
        if (nextBall && nextBall !== this.feelState.ballType) {
          switchToBall(this, nextBall, { fromPickup: true });
          synthAudio.playBallSwitch(nextBall);
        }
      } else {
        switchToBall(this, req);
      }
    }

    const touch = this.registry.get('touchInput');
    if (touch) {
      const pCount = Number(touch.jumpPressCount) || 0;
      const rCount = Number(touch.jumpReleaseCount) || 0;
      if (pCount !== this.touchSeenPressCount) {
        this.touchSeenPressCount = pCount;
        synthAudio.unlock();
        this.pendingJumpPress = true;
      }
      if (rCount !== this.touchSeenReleaseCount) {
        this.touchSeenReleaseCount = rCount;
        this.pendingJumpRelease = true;
      }
      const sCount = Number(touch.slamPressCount) || 0;
      if (sCount !== this.touchSeenSlamCount) {
        this.touchSeenSlamCount = sCount;
        synthAudio.unlock();
        this.pendingDownPress = true;
      }
    }

    const moveDir = this._readMoveDir();
    const jumpHeld = this._isJumpHeld();
    const input = {
      moveDir,
      jumpPressed: this.pendingJumpPress,
      jumpReleased: this.pendingJumpRelease,
      jumpHeld,
      downPressed: this.pendingDownPress,
    };
    this.pendingJumpPress = false;
    this.pendingJumpRelease = false;
    this.pendingDownPress = false;

    if (this.tutorialBubbles) {
      if (moveDir !== 0 && !this.tutorialMoved) {
        this.tutorialMoved = true;
        this.tweens.add({
          targets: this.tutorialBubbles.moveBubble,
          alpha: 0,
          y: this.tutorialBubbles.moveBubble.y - 12,
          duration: 380,
          delay: 500,
          onComplete: () => this.tutorialBubbles?.moveBubble?.destroy(),
        });
      }
      if (input.jumpPressed && !this.tutorialJumped) {
        this.tutorialJumped = true;
        this.tweens.add({
          targets: this.tutorialBubbles.jumpBubble,
          alpha: 0,
          y: this.tutorialBubbles.jumpBubble.y - 12,
          duration: 380,
          delay: 400,
          onComplete: () => this.tutorialBubbles?.jumpBubble?.destroy(),
        });
      }
    }

    const wallImpact = this.wallImpactAccum;
    this.wallImpactAccum = 0;

    let coyoteHold = false;
    if (
      !bestGround &&
      !inWater &&
      this.feelState.tick - this.feelState.lastJumpTick > 4 &&
      pBody.velocity.y > -4.8 &&
      pBody.velocity.y < 2.2
    ) {
      const below = findGroundSurfaceBelow(this, pBody.position.x, pBody.position.y, 34);
      if (below && below.dist <= 11) {
        coyoteHold = true;
      }
    }

    const result = stepBallFeel(
      this.feelState,
      {
        onGround: Boolean(bestGround),
        normalX: bestGround?.nx ?? 0,
        normalY: bestGround?.ny ?? -1,
        surface: bestGround?.surface ?? 'normal',
        moving: Boolean(bestGround?.moving),
        coyoteHold,
        wallImpact,
      },
      input,
      {
        vx: pBody.velocity.x,
        vy: pBody.velocity.y,
        angularVelocity: pBody.angularVelocity,
      },
      TUNING,
      {
        gravityScale: activeGravityScale,
        inWater,
        ballType: this.gameState.currentBall,
      }
    );

    // 7. 风柱 / 气泡喷泉 / 热气流叠加
    const activeForm = getBallForm(this.gameState.currentBall, TUNING);
    let finalVx = result.nextVx;
    let finalVy = result.nextVy;
    this.inWindThisTick = false;
    const windMult = activeForm.windMult ?? 1.0;
    const windSpeedCapMult = this.gameState.currentBall === 'balloon' ? 1.15 : 1.0;
    for (const wz of this.windZones) {
      if (this._pointInBox(pBody.position.x, pBody.position.y, wz)) {
        this.inWindThisTick = true;
        if (wz.fy) {
          if (wz.fy < 0 && finalVy > 0) {
            finalVy *= this.gameState.currentBall === 'iron' ? 0.92 : 0.76;
          }
          finalVy += wz.fy * windMult;
          if (typeof wz.maxVy === 'number' && wz.fy < 0 && finalVy < wz.maxVy * windSpeedCapMult) {
            finalVy = wz.maxVy * windSpeedCapMult;
          }
        }
        if (wz.fx) {
          finalVx += wz.fx * windMult;
          if (typeof wz.maxVx === 'number') {
            const capVx = wz.maxVx * windSpeedCapMult;
            if (wz.fx > 0 && finalVx > capVx) finalVx = capVx;
            if (wz.fx < 0 && finalVx < capVx) finalVx = capVx;
          }
        }
      }
    }

    this.matter.body.setVelocity(pBody, { x: finalVx, y: finalVy });
    this.matter.body.setAngularVelocity(pBody, result.nextAngularVel);

    // 8. 重力差值补偿
    const gravDelta = result.gravityMult - this.baseGravityScale;
    if (Math.abs(gravDelta) > 0.0001) {
      const extraY = pBody.mass * TUNING.WORLD_GRAVITY_Y * TUNING.WORLD_GRAVITY_SCALE * gravDelta;
      this.matter.body.applyForce(pBody, pBody.position, { x: 0, y: extraY });
    }

    if (result.groundPoundStarted) {
      synthAudio.playGroundPoundStart();
      this._spawnRingWave(pBody.position.x, pBody.position.y, 0.9);
      this.sparkEmitter.emitParticleAt(pBody.position.x, pBody.position.y, 8);
    }
    if (result.groundPoundLanded) {
      triggerGroundPoundShockwave(this, pBody.position.x, pBody.position.y);
    } else if (result.swam) {
      synthAudio.playSwim();
      this.bubbleEmitter.emitParticleAt(pBody.position.x, pBody.position.y + 8, 6);
    } else if (result.jumped) {
      synthAudio.playJump(this.gameState.currentBall);
      this.dustEmitter.emitParticleAt(pBody.position.x, pBody.position.y + TUNING.BALL_RADIUS - 2, 7);
    }
    if (!result.groundPoundLanded && result.landedThisTick && result.bounceImpact > 0) {
      synthAudio.playBounce(result.bounceImpact, this.gameState.currentBall);
      if (this.gameState.currentBall === 'iron' && result.bounceImpact > 0.25) {
        synthAudio.playIronClink();
        this.sparkEmitter.emitParticleAt(pBody.position.x, pBody.position.y + TUNING.BALL_RADIUS - 3, 6);
        this._addTrauma(0.24 * result.bounceImpact);
      }
      this.dustEmitter.emitParticleAt(pBody.position.x, pBody.position.y + TUNING.BALL_RADIUS - 2, 8);
      if (result.bounceImpact > 0.35) {
        this._spawnRingWave(pBody.position.x, pBody.position.y + TUNING.BALL_RADIUS - 2, result.bounceImpact);
      }
    }

    if (pBody.position.y > this.level.worldHeight + 60) {
      handleInstantDeath(this, 'abyss');
    }
  }

  _respawnPlayer(toastMsg) {
    const { x, y } = this.gameState.checkpointPos;
    this.contactMap.clear();
    resetBallFeelState(this.feelState);
    this.feelState.invulnTicks = 36;
    this.matter.body.setPosition(this.playerBody, { x, y }, false);
    this.matter.body.setVelocity(this.playerBody, { x: 0, y: 0 });
    this.matter.body.setAngularVelocity(this.playerBody, 0);
    this.playerPrev.x = x;
    this.playerPrev.y = y;
    this.playerPrev.angle = this.playerBody.angle;

    for (const cp of this.crumblePlatforms) {
      cp.state = 'solid';
      cp.timerTicks = 0;
      cp.body.isSensor = false;
      cp.visual.setPosition(cp.cfg.x, cp.cfg.y).setVisible(true).setAlpha(1);
    }
    resetBouldersOnRespawn(this);

    snapCameraTo(this, x, y);
    if (toastMsg) {
      this.scene.get('hud')?.events.emit('toast', toastMsg);
    }
  }

  _winLevel() {
    if (!reachGoal(this.gameState)) return;
    synthAudio.stopRollSound();
    this.matter.body.setVelocity(this.playerBody, { x: 0, y: 0 });
    this.matter.body.setAngularVelocity(this.playerBody, 0);
    this.burstEmitter.setParticleTint(PROP_PALETTE.particles.winBurst);
    this.burstEmitter.emitParticleAt(this.level.goal.x, this.level.goal.y - 24, 36);
    synthAudio.playWin();

    const store = this.registry.get('progressStore') || {};
    const beforeSummary = summarizeCampaignProgress(LEVELS, store);
    const beforeSkinsCount = getUnlockedSkins(beforeSummary.totalStars).length;

    const medals = evaluateRunMedals(this.level.id, {
      stars: this.gameState.starsCollected.size,
      totalStars: this.gameState.totalStars,
      elapsedMs: this.gameState.elapsedMs,
      deaths: this.gameState.deaths,
      tookDamage: this.gameState.tookDamage,
    });

    recordLevelCompletion(store, this.level.id, {
      stars: this.gameState.starsCollected.size,
      totalStars: this.gameState.totalStars,
      elapsedMs: this.gameState.elapsedMs,
      noDamage: medals.noDamage,
      speedGold: medals.speedGold,
    });
    this.registry.set('progressStore', store);
    saveProgressToStorage(store);

    const afterSummary = summarizeCampaignProgress(LEVELS, store);
    const afterSkins = getUnlockedSkins(afterSummary.totalStars);
    const newlyUnlockedSkin =
      afterSkins.length > beforeSkinsCount ? afterSkins[afterSkins.length - 1].name : null;

    this._emitHudSync();
    this.scene.get('hud')?.events.emit('level-won', {
      levelIndex: this.levelIndex,
      levelTitle: this.level.title,
      stars: this.gameState.starsCollected.size,
      totalStars: this.gameState.totalStars,
      elapsedMs: this.gameState.elapsedMs,
      deaths: this.gameState.deaths,
      stompCount: this.gameState.stompCount,
      medals,
      newlyUnlockedSkin,
      totalStarsAll: afterSummary.totalStars,
      maxStarsAll: afterSummary.maxStars,
    });
  }

  _switchToLevel(index) {
    if (this.isSceneSwitching) return;
    this.isSceneSwitching = true;
    synthAudio.stopRollSound();
    const safeIndex = Math.max(0, Math.min(LEVELS.length - 1, Number(index) || 0));
    this.registry.set('currentLevelIndex', safeIndex);
    playIrisOut(this, {
      duration: 280,
      onComplete: () => this.scene.restart({ levelIndex: safeIndex }),
    });
  }

  _readMoveDir() {
    const touch = this.registry.get('touchInput');
    const touchDir = Number(touch?.moveDir) || 0;
    const left = this.cursors.left.isDown || this.keys.a.isDown;
    const right = this.cursors.right.isDown || this.keys.d.isDown;
    if (left && right) {
      return this.lastHorizDir !== 0 ? this.lastHorizDir : touchDir;
    }
    if (right) return 1;
    if (left) return -1;
    return touchDir;
  }

  _isJumpHeld() {
    const touch = this.registry.get('touchInput');
    return (
      this.cursors.up.isDown ||
      this.keys.w.isDown ||
      this.keys.space.isDown ||
      Boolean(touch?.jumpHeld)
    );
  }

  _addTrauma(amount) {
    addTrauma(this, amount);
  }

  _triggerHitStop(ms) {
    triggerHitStop(this, ms);
  }

  _spawnRingWave(x, y, intensity = 0.6) {
    spawnRingWave(this, x, y, intensity);
  }

  _emitHudSync() {
    const payload = {
      levelIndex: this.levelIndex,
      levelTitle: this.gameState.levelTitle,
      mechanicTag: this.gameState.mechanicTag,
      hearts: this.gameState.hearts,
      maxHearts: this.gameState.maxHearts,
      stars: this.gameState.starsCollected.size,
      totalStars: this.gameState.totalStars,
      elapsedMs: this.gameState.elapsedMs,
      currentBall: this.gameState.currentBall,
      unlockedBalls: Array.from(this.gameState.unlockedBalls),
      keysCollected: Array.from(this.gameState.keysCollected),
    };
    this.registry.set('hudState', payload);
    this.scene.get('hud')?.events.emit('hud-sync', payload);
  }

  _capturePrevTransforms() {
    this.playerPrev.x = this.playerBody.position.x;
    this.playerPrev.y = this.playerBody.position.y;
    this.playerPrev.angle = this.playerBody.angle;
    for (const c of this.crates) {
      c.prevX = c.body.position.x;
      c.prevY = c.body.position.y;
      c.prevAngle = c.body.angle;
    }
    for (const e of this.enemies) {
      if (e.alive) {
        e.prevX = e.body.position.x;
        e.prevY = e.body.position.y;
        e.prevAngle = e.body.angle;
      }
    }
    for (const mp of this.movingPlatforms) {
      mp.prevX = mp.body.position.x;
      mp.prevY = mp.body.position.y;
      mp.prevAngle = mp.body.angle;
    }
    for (const b of this.boulders || []) {
      if (b.state === 'rolling') {
        b.prevX = b.body.position.x;
        b.prevY = b.body.position.y;
        b.prevAngle = b.body.angle;
      }
    }
  }

  update(time, delta) {
    const rawDtMs = Math.min(delta, 50);
    const rawDtSec = rawDtMs / 1000;
    const hud = this.scene.get('hud');

    const action = this.pendingAction;
    this.pendingAction = null;
    if (action === 'toggle-pause') {
      hud?.togglePause();
      return;
    }
    if (action === 'toggle-level-select') {
      hud?.toggleLevelSelect();
      return;
    }
    if (action === 'restart') {
      this._switchToLevel(this.levelIndex);
      return;
    }
    if (action === 'toggle-debug') {
      hud?.toggleDebug();
    }
    if (action === 'toggle-mute') {
      const muted = synthAudio.toggleMute();
      hud?.events.emit('mute-changed', muted);
    }

    if (this.gameState.won && action === 'next-level') {
      if (this.levelIndex < LEVELS.length - 1) {
        this._switchToLevel(this.levelIndex + 1);
      } else {
        hud?.toggleLevelSelect(true);
      }
      return;
    }

    if (hud?.isMenuOpen) {
      synthAudio.stopRollSound();
      this.pendingJumpPress = false;
      this.pendingJumpRelease = false;
      this.pendingDownPress = false;
      this.pendingBallSwitch = null;
      return;
    }

    if (this.hitStopRemainingMs > 0) {
      this.hitStopRemainingMs = Math.max(0, this.hitStopRemainingMs - rawDtMs);
    } else {
      this.physicsAccMs += rawDtMs;
      let steps = 0;
      while (this.physicsAccMs >= TUNING.FIXED_DT_MS && steps < 3) {
        this._capturePrevTransforms();
        this._stepPhysicsTick();
        this.matter.world.step(TUNING.FIXED_DT_MS);
        this.physicsAccMs -= TUNING.FIXED_DT_MS;
        steps += 1;
      }
      if (steps === 3 && this.physicsAccMs >= TUNING.FIXED_DT_MS) {
        this.physicsAccMs %= TUNING.FIXED_DT_MS;
      }
    }

    if (!this.gameState.won && this.hitStopRemainingMs <= 0) {
      this.gameState.elapsedMs += rawDtMs;
      const wholeSec = Math.floor(this.gameState.elapsedMs / 1000);
      if (wholeSec !== this.lastTimerSyncSec) {
        this.lastTimerSyncSec = wholeSec;
        this._emitHudSync();
      }
    }

    const alpha = Phaser.Math.Clamp(this.physicsAccMs / TUNING.FIXED_DT_MS, 0, 1);

    for (const mp of this.movingPlatforms) {
      mp.visual.setPosition(
        mp.prevX + (mp.body.position.x - mp.prevX) * alpha,
        mp.prevY + (mp.body.position.y - mp.prevY) * alpha
      );
    }
    for (const c of this.crates) {
      c.visual.setPosition(
        c.prevX + (c.body.position.x - c.prevX) * alpha,
        c.prevY + (c.body.position.y - c.prevY) * alpha
      );
      c.visual.setRotation(lerpAngleShortest(c.prevAngle, c.body.angle, alpha));
    }
    for (const e of this.enemies) {
      if (e.alive) {
        const ex = e.prevX + (e.body.position.x - e.prevX) * alpha;
        const ey = e.prevY + (e.body.position.y - e.prevY) * alpha;
        e.visual.setPosition(ex, ey);
        e.visual.setRotation(lerpAngleShortest(e.prevAngle, e.body.angle, alpha));
        if (e.accessory) {
          e.accessory.setPosition(ex, ey + e.accOffsetY);
        }
      }
    }
    for (const b of this.boulders || []) {
      if (b.state === 'rolling') {
        b.visual.setPosition(
          b.prevX + (b.body.position.x - b.prevX) * alpha,
          b.prevY + (b.body.position.y - b.prevY) * alpha
        );
        b.visual.setRotation(lerpAngleShortest(b.prevAngle, b.body.angle, alpha));
      }
    }

    const px = this.playerPrev.x + (this.playerBody.position.x - this.playerPrev.x) * alpha;
    const py = this.playerPrev.y + (this.playerBody.position.y - this.playerPrev.y) * alpha;
    const pAngle = lerpAngleShortest(this.playerPrev.angle, this.playerBody.angle, alpha);
    const vx = this.playerBody.velocity.x;
    const vy = this.playerBody.velocity.y;
    const sx = this.feelState.squashX;
    const sy = this.feelState.squashY;

    const groundAlignY = syncPlayerVisuals(this, rawDtMs, px, py, pAngle, vx, vy);
    updateTrailPool(this, rawDtMs, px, py, vx, vy, sx, sy, groundAlignY);
    updateAmbientLife(this, time, rawDtMs);
    updateEnergyConduits(this, time);

    synthAudio.updateRollSound({
      speed: vx,
      onGround: this.feelState.onGround && !this.feelState.inWater && !this.gameState.won,
      surface: this.feelState.groundSurface,
      ballType: this.gameState.currentBall,
      pushingCrate: this.pushingCrateThisTick,
    });
    this.pushingCrateThisTick = false;

    updateCamera(this, rawDtSec, vx, vy, px, py);

    this.minimapPlayerPayload.x = px;
    this.minimapPlayerPayload.y = py;
    this.minimapPlayerPayload.ballType = this.gameState.currentBall;
    hud?.events.emit('minimap-player', this.minimapPlayerPayload);

    if (hud?.debugVisible) {
      const dbg = this.debugInfoPayload;
      dbg.levelId = this.level.id;
      dbg.theme = this.level.theme;
      dbg.inWater = this.feelState.inWater;
      dbg.gravityScale = this.feelState.gravityScale;
      dbg.surface = this.feelState.groundSurface;
      dbg.inWind = this.inWindThisTick;
      dbg.x = px;
      dbg.y = py;
      dbg.vx = vx;
      dbg.vy = vy;
      dbg.onGround = this.feelState.onGround;
      dbg.nx = this.feelState.groundNormalX;
      dbg.ny = this.feelState.groundNormalY;
      dbg.squashX = sx;
      dbg.squashY = sy;
      dbg.totalJumps = this.feelState.totalJumps;
      dbg.coyoteHits = this.feelState.coyoteHits;
      dbg.bufferHits = this.feelState.bufferHits;
      dbg.checkpointId = this.gameState.checkpointId;
      dbg.deaths = this.gameState.deaths;
      dbg.ballType = this.gameState.currentBall;
      hud.events.emit('debug-info', dbg);
    }
  }
}
