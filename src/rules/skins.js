/**
 * 球体装扮与星星解锁工坊配置（纯 JS）
 * 累计收集关卡星星即可逐步解锁 8 款手绘配饰
 */

export const BALL_SKINS = [
  {
    id: 'classic',
    name: '经典红球',
    desc: '元气满满的原味冒险家',
    starsRequired: 0,
    textureKey: null,
    offsetY: 0,
  },
  {
    id: 'leafsprout',
    name: '绿野嫩芽',
    desc: '从草原沾上的幸运小叶芽',
    starsRequired: 4,
    textureKey: 'skin-leafsprout',
    offsetY: -22,
  },
  {
    id: 'strawhat',
    name: '冒险草帽',
    desc: '迎着微风滚向远方的旅人帽',
    starsRequired: 10,
    textureKey: 'skin-strawhat',
    offsetY: -20,
  },
  {
    id: 'sunglasses',
    name: '酷炫墨镜',
    desc: '斜坡飞跃也要保持淡定气场',
    starsRequired: 16,
    textureKey: 'skin-sunglasses',
    offsetY: -2,
  },
  {
    id: 'eyepatch',
    name: '海盗眼罩',
    desc: '深海遗迹的神秘寻宝头巾',
    starsRequired: 24,
    textureKey: 'skin-eyepatch',
    offsetY: -7,
  },
  {
    id: 'halo',
    name: '星光天使环',
    desc: '云巅神殿赐予的悬浮金环',
    starsRequired: 34,
    textureKey: 'skin-halo',
    offsetY: -28,
  },
  {
    id: 'wizard',
    name: '星尘巫师帽',
    desc: '点缀月面星辉的尖顶魔法帽',
    starsRequired: 44,
    textureKey: 'skin-wizard',
    offsetY: -24,
  },
  {
    id: 'crown',
    name: '蹦球之王冠',
    desc: '全星野冒险家的至高荣耀王冠',
    starsRequired: 54,
    textureKey: 'skin-crown',
    offsetY: -23,
  },
];

export function getSkinById(skinId) {
  return BALL_SKINS.find((s) => s.id === skinId) || BALL_SKINS[0];
}

export function isSkinUnlocked(skinId, totalStars) {
  const skin = getSkinById(skinId);
  return Number(totalStars || 0) >= skin.starsRequired;
}

export function getUnlockedSkins(totalStars) {
  const count = Number(totalStars || 0);
  return BALL_SKINS.filter((s) => count >= s.starsRequired);
}
