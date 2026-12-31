/**
 * 游戏全局设置持久化模块（纯 JS，兼容浏览器 localStorage 与 Node 单测）
 */

const SETTINGS_STORAGE_KEY = 'red-ball-settings-v1';

export const DEFAULT_SETTINGS = {
  bgmVolume: 0.55,
  sfxVolume: 0.8,
  muted: false,
  screenShake: true,
  unlockAllLevels: false,
  seenIntro: false,
  selectedSkin: 'classic',
};

export function createSettings(initial = {}) {
  const clamp01 = (v, fallback) => {
    const n = Number(v);
    if (!Number.isFinite(n)) return fallback;
    return Math.max(0, Math.min(1, n));
  };
  return {
    bgmVolume: clamp01(initial.bgmVolume, DEFAULT_SETTINGS.bgmVolume),
    sfxVolume: clamp01(initial.sfxVolume, DEFAULT_SETTINGS.sfxVolume),
    muted: typeof initial.muted === 'boolean' ? initial.muted : DEFAULT_SETTINGS.muted,
    screenShake: typeof initial.screenShake === 'boolean' ? initial.screenShake : DEFAULT_SETTINGS.screenShake,
    unlockAllLevels:
      typeof initial.unlockAllLevels === 'boolean'
        ? initial.unlockAllLevels
        : DEFAULT_SETTINGS.unlockAllLevels,
    seenIntro: typeof initial.seenIntro === 'boolean' ? initial.seenIntro : DEFAULT_SETTINGS.seenIntro,
    selectedSkin: typeof initial.selectedSkin === 'string' && initial.selectedSkin
      ? initial.selectedSkin
      : DEFAULT_SETTINGS.selectedSkin,
  };
}

export function loadSettingsFromStorage() {
  if (typeof window === 'undefined' || !window.localStorage) {
    return createSettings();
  }
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return createSettings();
    return createSettings(JSON.parse(raw));
  } catch {
    return createSettings();
  }
}

export function saveSettingsToStorage(settings) {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(createSettings(settings)));
  } catch {
    // 隐私模式静默忽略
  }
}
