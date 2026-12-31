import { TUNING } from '../config/tuning.js';

const STORAGE_KEY = 'red-ball-6level-progress-v1';

/**
 * 创建游戏局内状态（纯 JS 模块，脱离 Phaser 以便独立单测）
 */
export function createGameState(level) {
  const validBalls = new Set(TUNING.BALL_ORDER || ['flesh', 'balloon', 'iron']);
  const initialBall = validBalls.has(level.initialBall) ? level.initialBall : 'flesh';
  const unlockedBalls = new Set(['flesh', initialBall]);
  for (const bt of level.initialUnlockedBalls || []) {
    if (validBalls.has(bt)) unlockedBalls.add(bt);
  }

  return {
    levelId: level.id,
    levelIndex: level.index ?? 0,
    levelTitle: level.title,
    theme: level.theme ?? 'meadow',
    mechanicTag: level.mechanicTag ?? '标准弹跳',
    hearts: TUNING.MAX_HEARTS,
    maxHearts: TUNING.MAX_HEARTS,
    deaths: 0,
    tookDamage: false,
    stompCount: 0,
    bossDefeated: false,
    currentBall: initialBall,
    unlockedBalls,
    collectedBallPickups: new Set(),
    starsCollected: new Set(),
    totalStars: level.stars.length,
    checkpointId: 'spawn',
    checkpointPos: { x: level.spawn.x, y: level.spawn.y },
    activatedCheckpoints: new Set(),
    switchesPressed: new Set(),
    latchedSwitches: new Set(),
    keysCollected: new Set(),
    elapsedMs: 0,
    won: false,
    runEnded: false,
  };
}

/**
 * 解锁指定球体形态（返回是否为本次首次解锁）
 */
export function unlockBall(state, ballType) {
  const validBalls = TUNING.BALL_ORDER || ['flesh', 'balloon', 'iron'];
  if (!validBalls.includes(ballType)) return false;
  const isNew = !state.unlockedBalls.has(ballType);
  state.unlockedBalls.add(ballType);
  return isNew;
}

/**
 * 切换至已解锁的球体形态（返回是否实际发生了切换）
 */
export function switchBall(state, ballType) {
  if (!state.unlockedBalls?.has(ballType)) return false;
  if (state.currentBall === ballType) return false;
  state.currentBall = ballType;
  return true;
}

/**
 * 按顺序循环切换到下一个或上一个已解锁球体
 */
export function cycleUnlockedBall(state, dir = 1) {
  const order = TUNING.BALL_ORDER || ['flesh', 'balloon', 'iron'];
  const unlockedList = order.filter((b) => state.unlockedBalls?.has(b));
  if (unlockedList.length <= 1) return null;
  const idx = unlockedList.indexOf(state.currentBall);
  const step = dir >= 0 ? 1 : -1;
  const nextIdx = (idx + step + unlockedList.length) % unlockedList.length;
  const nextBall = unlockedList[nextIdx];
  state.currentBall = nextBall;
  return nextBall;
}

export function collectStar(state, starId) {
  if (state.starsCollected.has(starId)) return false;
  state.starsCollected.add(starId);
  return true;
}

export function collectKey(state, keyId) {
  if (state.keysCollected.has(keyId)) return false;
  state.keysCollected.add(keyId);
  return true;
}

export function latchSwitch(state, switchId) {
  if (state.latchedSwitches.has(switchId)) return false;
  state.latchedSwitches.add(switchId);
  return true;
}

export function activateCheckpoint(state, checkpointId, pos) {
  const isNew = !state.activatedCheckpoints.has(checkpointId);
  state.activatedCheckpoints.add(checkpointId);
  state.checkpointId = checkpointId;
  state.checkpointPos = { x: pos.x, y: pos.y };
  return isNew;
}

/**
 * 玩家受到伤害（敌人侧面碰撞等）
 * @returns {{ died: boolean, hearts: number }}
 */
export function applyDamage(state, amount = 1) {
  if (state.won) return { died: false, hearts: state.hearts };
  state.tookDamage = true;
  state.hearts = Math.max(0, state.hearts - amount);
  if (state.hearts <= 0) {
    state.deaths += 1;
    state.hearts = state.maxHearts;
    return { died: true, hearts: state.hearts };
  }
  return { died: false, hearts: state.hearts };
}

/**
 * 致命陷阱/掉入深渊/尖刺/熔岩直接重置回检查点并恢复满血
 */
export function triggerInstantRespawn(state) {
  if (state.won) return false;
  state.tookDamage = true;
  state.deaths += 1;
  state.hearts = state.maxHearts;
  return true;
}

export function reachGoal(state) {
  if (state.won) return false;
  state.won = true;
  state.runEnded = true;
  return true;
}

export function formatTimeMs(ms) {
  const totalSec = Math.max(0, ms / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = Math.floor(totalSec % 60);
  const tenths = Math.floor((totalSec * 10) % 10);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`;
}

/**
 * 多关卡通关进度记录（支持纯内存单测和浏览器 localStorage 持久化）
 */
export function createProgressStore(initial = {}) {
  const records = {};
  for (const [id, rec] of Object.entries(initial)) {
    if (rec && typeof rec === 'object') {
      records[id] = {
        completed: Boolean(rec.completed),
        bestStars: Number(rec.bestStars) || 0,
        totalStars: Number(rec.totalStars) || 0,
        bestTimeMs: typeof rec.bestTimeMs === 'number' ? rec.bestTimeMs : null,
        bestNoDamage: Boolean(rec.bestNoDamage),
        bestSpeedGold: Boolean(rec.bestSpeedGold),
      };
    }
  }
  return records;
}

export function recordLevelCompletion(
  store,
  levelId,
  { stars, totalStars, elapsedMs, noDamage = false, speedGold = false }
) {
  const prev = store[levelId] || {
    completed: false,
    bestStars: 0,
    totalStars,
    bestTimeMs: null,
    bestNoDamage: false,
    bestSpeedGold: false,
  };
  const next = {
    completed: true,
    bestStars: Math.max(prev.bestStars, stars),
    totalStars: Math.max(prev.totalStars, totalStars),
    bestTimeMs: prev.bestTimeMs === null ? elapsedMs : Math.min(prev.bestTimeMs, elapsedMs),
    bestNoDamage: Boolean(prev.bestNoDamage || noDamage),
    bestSpeedGold: Boolean(prev.bestSpeedGold || speedGold),
  };
  store[levelId] = next;
  return next;
}

export function loadProgressFromStorage() {
  if (typeof window === 'undefined' || !window.localStorage) {
    return createProgressStore();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createProgressStore();
    return createProgressStore(JSON.parse(raw));
  } catch {
    return createProgressStore();
  }
}

export function saveProgressToStorage(store) {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // 静默忽略隐私模式配额错误
  }
}
