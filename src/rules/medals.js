/**
 * 关卡速通目标时间（Par Time）、徽章评价与冒险地图解锁逻辑（纯 JS）
 */

export const LEVEL_PAR_TIME_MS = {
  'level-1': 58_000,
  'level-7': 65_000,
  'level-2': 85_000,
  'level-8': 85_000,
  'level-3': 95_000,
  'level-4': 125_000,
  'level-5': 95_000,
  'level-6': 120_000,
  'level-9': 170_000,
  'level-10': 135_000,
  'level-11': 145_000,
  'level-12': 210_000,
};

export function getLevelParTimeMs(levelId) {
  return LEVEL_PAR_TIME_MS[levelId] || 75_000;
}

/**
 * 格式化通关用时与标准时间（Par Time）的差值，如 "−3.2s" 或 "+1.5s"
 */
export function formatParDeltaMs(elapsedMs, parTimeMs) {
  const diffSec = ((Number(elapsedMs) || 0) - (Number(parTimeMs) || 0)) / 1000;
  const absStr = Math.abs(diffSec).toFixed(1);
  if (diffSec <= 0) {
    return `−${absStr}s`;
  }
  return `+${absStr}s`;
}

/**
 * 评估单次通关获得的 4 项徽章与 3 星评级
 */
export function evaluateRunMedals(levelId, { stars, totalStars, elapsedMs, deaths = 0, tookDamage = false }) {
  const parTimeMs = getLevelParTimeMs(levelId);
  const cleared = true;
  const allStars = totalStars > 0 && stars >= totalStars;
  const speedGold = typeof elapsedMs === 'number' && elapsedMs > 0 && elapsedMs <= parTimeMs;
  const noDamage = deaths === 0 && !tookDamage;

  // 3 枚主显示勋章：通关、全星、精英（速通或无伤达成任一即点亮，双达成显示金色双料）
  let medalCount = 1;
  if (allStars) medalCount += 1;
  if (speedGold || noDamage) medalCount += 1;

  return {
    cleared,
    allStars,
    speedGold,
    noDamage,
    parTimeMs,
    medalCount,
  };
}

/**
 * 判断某关在冒险地图上是否已解锁（第 1 关常驻解锁；开启全解锁开关时全部开放）
 */
export function isLevelUnlocked(levelIndex, levels, progressStore = {}, unlockAll = false) {
  if (unlockAll || levelIndex <= 0) return true;
  const prevLevel = levels[levelIndex - 1];
  if (!prevLevel) return true;
  return Boolean(progressStore[prevLevel.id]?.completed);
}

/**
 * 汇总全关卡进度统计（累计星星、通关数、总勋章）
 */
export function summarizeCampaignProgress(levels, progressStore = {}) {
  let clearedCount = 0;
  let totalStars = 0;
  let maxStars = 0;
  let totalMedals = 0;
  const maxMedals = levels.length * 3;

  for (const lv of levels) {
    const lvMax = (lv.stars || []).length;
    maxStars += lvMax;
    const rec = progressStore[lv.id];
    if (!rec) continue;
    totalStars += Math.min(lvMax, rec.bestStars || 0);
    if (rec.completed) {
      clearedCount += 1;
      let m = 1;
      if (lvMax > 0 && (rec.bestStars || 0) >= lvMax) m += 1;
      if (rec.bestSpeedGold || rec.bestNoDamage) m += 1;
      totalMedals += m;
    }
  }

  return {
    clearedCount,
    totalLevels: levels.length,
    totalStars,
    maxStars,
    totalMedals,
    maxMedals,
  };
}
