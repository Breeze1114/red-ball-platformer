import { BALL_PALETTES, UI_PALETTE } from '../gfx/palette.js';

const TOUCH_PREF_KEY = 'red-ball-touch-pref-v1';

function detectDefaultTouchMode() {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  const override = params.get('touch');
  if (override === '1' || override === 'true') return true;
  if (override === '0' || override === 'false') return false;

  try {
    const saved = window.localStorage.getItem(TOUCH_PREF_KEY);
    if (saved === '1') return true;
    if (saved === '0') return false;
  } catch {
    // 隐私模式忽略
  }

  const coarse = window.matchMedia?.('(pointer: coarse)')?.matches;
  if (coarse) return true;
  const uaMobile = /Mobi|Android|iPhone|iPad|iPod|HarmonyOS/i.test(navigator.userAgent || '');
  if (uaMobile) return true;
  return Boolean((navigator.maxTouchPoints > 0 || 'ontouchstart' in window) && window.innerWidth <= 1024);
}

function ballSvgMarkup(type) {
  const pal = BALL_PALETTES[type];
  const knot = '';
  const band = type === 'iron'
    ? `<rect x="17" y="4" width="6" height="30" fill="${pal.band}" opacity="0.9"/>`
      + `<rect x="5" y="16" width="30" height="6" fill="${pal.band}" opacity="0.9"/>`
      + `<circle cx="12" cy="11" r="1.4" fill="${pal.rivet}"/>`
      + `<circle cx="28" cy="11" r="1.4" fill="${pal.rivet}"/>`
      + `<circle cx="12" cy="27" r="1.4" fill="${pal.rivet}"/>`
      + `<circle cx="28" cy="27" r="1.4" fill="${pal.rivet}"/>`
    : '';
  return `<svg viewBox="0 0 40 42" width="28" height="30" aria-hidden="true">
    ${knot}
    <clipPath id="rb-clip-${type}"><circle cx="20" cy="19" r="13.5"/></clipPath>
    <circle cx="20" cy="19" r="13.5" fill="${pal.base}"/>
    <g clip-path="url(#rb-clip-${type})">
      ${band}
      <circle cx="24" cy="24" r="14" fill="${pal.shadow}" opacity="0.34"/>
      <ellipse cx="14.5" cy="13.5" rx="4.2" ry="2.2" transform="rotate(-35 14.5 13.5)" fill="${pal.highlight}" opacity="0.82"/>
    </g>
    <circle cx="20" cy="19" r="13.5" fill="none" stroke="${pal.outline}" stroke-width="2.1"/>
    <ellipse cx="16.4" cy="18.5" rx="1.4" ry="2.2" fill="${pal.eye}"/>
    <ellipse cx="23.6" cy="18.5" rx="1.4" ry="2.2" fill="${pal.eye}"/>
  </svg>`;
}

function injectStyles() {
  if (document.getElementById('rb-touch-styles')) return;
  const style = document.createElement('style');
  style.id = 'rb-touch-styles';
  style.textContent = `
    .rb-touch-layer {
      position: fixed;
      inset: 0;
      pointer-events: none;
      z-index: 40;
      touch-action: none;
      user-select: none;
      -webkit-user-select: none;
      -webkit-touch-callout: none;
      display: none;
      font-family: ${UI_PALETTE.fontFamily};
    }
    .rb-touch-layer.is-active {
      display: block;
    }
    .rb-touch-layer.is-menu-open {
      display: none;
    }

    .rb-dpad {
      position: fixed;
      left: max(16px, env(safe-area-inset-left));
      bottom: max(16px, env(safe-area-inset-bottom));
      display: flex;
      gap: 12px;
      pointer-events: auto;
      touch-action: none;
      padding: 4px;
    }
    .rb-dir-btn {
      width: 72px;
      height: 72px;
      border-radius: 20px;
      border: 2.5px solid ${UI_PALETTE.paperBorder};
      background: rgba(244, 236, 224, 0.86);
      box-shadow: 0 5px 0 rgba(91, 67, 50, 0.65), 0 8px 18px rgba(35, 27, 26, 0.25);
      display: flex;
      align-items: center;
      justify-content: center;
      color: ${UI_PALETTE.ink};
      transition: transform 60ms ease, background 60ms ease, box-shadow 60ms ease;
      pointer-events: none;
    }
    .rb-dir-btn.is-pressed {
      transform: translateY(3px) scale(0.97);
      background: rgba(250, 244, 230, 0.96);
      border-color: ${UI_PALETTE.focusRing};
      box-shadow: 0 2px 0 rgba(91, 67, 50, 0.72), 0 0 0 3px rgba(227, 164, 59, 0.45);
    }

    .rb-right-cluster {
      position: fixed;
      right: max(18px, env(safe-area-inset-right));
      bottom: max(16px, env(safe-area-inset-bottom));
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      gap: 12px;
      pointer-events: none;
    }

    .rb-ball-bar {
      display: flex;
      gap: 8px;
      padding: 5px;
      border-radius: 16px;
      background: rgba(244, 236, 224, 0.78);
      border: 2px solid ${UI_PALETTE.paperBorder};
      box-shadow: 0 4px 12px rgba(35, 27, 26, 0.22);
      pointer-events: auto;
      touch-action: none;
    }
    .rb-ball-slot {
      position: relative;
      width: 46px;
      height: 46px;
      border-radius: 12px;
      border: 2px solid rgba(91, 67, 50, 0.45);
      background: rgba(235, 224, 205, 0.9);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 0;
      cursor: pointer;
      touch-action: none;
      transition: transform 80ms ease, border-color 80ms ease, opacity 120ms ease;
    }
    .rb-ball-slot.is-locked {
      opacity: 0.42;
      filter: grayscale(0.65);
    }
    .rb-ball-slot.is-current {
      border: 2.8px solid ${UI_PALETTE.focusRing};
      background: #FAF4E6;
      transform: scale(1.07);
      box-shadow: 0 0 0 2px rgba(227, 164, 59, 0.35);
    }
    .rb-ball-lock {
      position: absolute;
      right: -3px;
      bottom: -3px;
      width: 17px;
      height: 17px;
      display: flex;
      align-items: center;
      justify-content: center;
      color: ${UI_PALETTE.ink};
      background: rgba(244, 236, 224, 0.96);
      border-radius: 999px;
      border: 1.5px solid ${UI_PALETTE.paperBorder};
      box-shadow: 0 1px 2px rgba(35, 27, 26, 0.25);
    }

    .rb-action-row {
      display: flex;
      align-items: flex-end;
      gap: 12px;
      pointer-events: none;
    }
    .rb-slam-btn {
      width: 62px;
      height: 62px;
      border-radius: 999px;
      border: 2.5px solid #222A35;
      background: rgba(113, 129, 147, 0.92);
      color: ${UI_PALETTE.hudText};
      box-shadow: 0 5px 0 #3D4858, 0 8px 16px rgba(20, 24, 32, 0.28);
      display: none;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      font-family: ${UI_PALETTE.fontFamily};
      font-weight: 700;
      font-size: 13px;
      pointer-events: auto;
      touch-action: none;
    }
    .rb-slam-btn.is-iron {
      display: flex;
    }
    .rb-slam-btn:active,
    .rb-slam-btn.is-pressed {
      transform: translateY(3px) scale(0.95);
      background: rgba(132, 150, 170, 0.98);
      box-shadow: 0 2px 0 #3D4858, 0 0 0 3px rgba(227, 164, 59, 0.45);
    }
    .rb-jump-btn {
      width: 84px;
      height: 84px;
      border-radius: 999px;
      border: 2.5px solid ${UI_PALETTE.primaryBtnOutline};
      background: rgba(210, 65, 47, 0.9);
      color: ${UI_PALETTE.hudText};
      box-shadow: 0 6px 0 ${UI_PALETTE.primaryBtnDepth}, 0 10px 20px rgba(35, 27, 26, 0.28);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 1px;
      font-family: ${UI_PALETTE.fontFamily};
      font-weight: 700;
      font-size: 16px;
      pointer-events: auto;
      touch-action: none;
      transition: transform 55ms ease, box-shadow 55ms ease, background 55ms ease;
    }
    .rb-jump-btn.is-pressed {
      transform: translateY(4px) scale(0.95);
      background: rgba(221, 82, 64, 0.98);
      box-shadow: 0 2px 0 ${UI_PALETTE.primaryBtnDepth}, 0 0 0 3px rgba(227, 164, 59, 0.48);
    }

    @media (max-height: 360px) {
      .rb-dir-btn { width: 60px; height: 60px; border-radius: 16px; }
      .rb-slam-btn { width: 54px; height: 54px; font-size: 12px; }
      .rb-jump-btn { width: 70px; height: 70px; font-size: 14px; }
      .rb-ball-slot { width: 40px; height: 40px; }
      .rb-right-cluster { gap: 8px; }
    }

    .rb-rotate-tip {
      position: fixed;
      inset: 0;
      z-index: 60;
      background: rgba(39, 53, 69, 0.92);
      display: none;
      align-items: center;
      justify-content: center;
      padding: 24px;
      font-family: ${UI_PALETTE.fontFamily};
    }
    .rb-rotate-card {
      width: min(320px, 90vw);
      background: ${UI_PALETTE.paperBg};
      border: 3px solid ${UI_PALETTE.paperBorder};
      border-radius: 20px;
      padding: 28px 24px 22px;
      text-align: center;
      color: ${UI_PALETTE.ink};
      box-shadow: 0 12px 32px rgba(20, 16, 16, 0.45);
    }
    .rb-rotate-icon {
      display: inline-block;
      margin-bottom: 12px;
      animation: rb-tilt 2.2s ease-in-out infinite;
    }
    @keyframes rb-tilt {
      0%, 20% { transform: rotate(0deg); }
      55%, 80% { transform: rotate(90deg); }
      100% { transform: rotate(0deg); }
    }
    .rb-rotate-title {
      font-size: 22px;
      font-weight: 700;
      margin-bottom: 6px;
    }
    .rb-rotate-sub {
      font-size: 14px;
      color: ${UI_PALETTE.inkMuted};
      margin-bottom: 18px;
      line-height: 1.5;
    }
    .rb-rotate-dismiss {
      appearance: none;
      border: 2px solid ${UI_PALETTE.secondaryBtnOutline};
      background: ${UI_PALETTE.secondaryBtn};
      color: ${UI_PALETTE.ink};
      font-family: ${UI_PALETTE.fontFamily};
      font-size: 15px;
      font-weight: 700;
      padding: 10px 22px;
      border-radius: 12px;
      box-shadow: 0 4px 0 ${UI_PALETTE.secondaryBtnDepth};
      cursor: pointer;
    }
    .rb-rotate-dismiss:active {
      transform: translateY(2px);
      box-shadow: 0 2px 0 ${UI_PALETTE.secondaryBtnDepth};
    }

    @media (orientation: portrait) and (max-width: 760px) {
      .rb-rotate-tip.is-enabled:not(.is-dismissed) {
        display: flex;
      }
    }
  `;
  document.head.appendChild(style);
}

/**
 * 挂载移动端触控覆盖层与竖屏旋转提示
 * - 左下滑动方向键（单指左右滑无缝切换）
 * - 右下跳跃键 + 上方三球快速切换栏（与 PlayScene 通过 registry/events 解耦通信）
 */
export function setupTouchControls(game) {
  if (typeof document === 'undefined' || !game) return null;
  injectStyles();

  const touchInput = { moveDir: 0, jumpHeld: false, jumpPressCount: 0, jumpReleaseCount: 0, slamPressCount: 0 };
  game.registry.set('touchInput', touchInput);

  let enabled = detectDefaultTouchMode();
  let menuOpen = false;
  let activeMovePointerId = null;
  let activeJumpPointerId = null;

  const layer = document.createElement('div');
  layer.className = 'rb-touch-layer';
  layer.setAttribute('aria-label', '移动端触控按键');

  // 左下方向键（滑动无缝切换）
  const dpad = document.createElement('div');
  dpad.className = 'rb-dpad';

  const leftBtn = document.createElement('div');
  leftBtn.className = 'rb-dir-btn';
  leftBtn.innerHTML = `<svg viewBox="0 0 24 24" width="32" height="32" aria-hidden="true"><path d="M15.5 5.5 8 12l7.5 6.5" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

  const rightBtn = document.createElement('div');
  rightBtn.className = 'rb-dir-btn';
  rightBtn.innerHTML = `<svg viewBox="0 0 24 24" width="32" height="32" aria-hidden="true"><path d="M8.5 5.5 16 12l-7.5 6.5" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

  dpad.append(leftBtn, rightBtn);

  // 右下操作簇（三球切换 + 跳跃）
  const rightCluster = document.createElement('div');
  rightCluster.className = 'rb-right-cluster';

  const ballBar = document.createElement('div');
  ballBar.className = 'rb-ball-bar';

  const ballButtons = new Map();
  const ballMeta = [
    { id: 'flesh', label: '切换到肉球' },
    { id: 'balloon', label: '切换到气球' },
    { id: 'iron', label: '切换到铁球' },
  ];

  for (const meta of ballMeta) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'rb-ball-slot is-locked';
    btn.setAttribute('aria-label', meta.label);
    btn.innerHTML = `${ballSvgMarkup(meta.id)}<span class="rb-ball-lock" aria-hidden="true"><svg viewBox="0 0 16 16" width="11" height="11"><path d="M5 7V5a3 3 0 0 1 6 0v2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><rect x="3.5" y="7" width="9" height="6.5" rx="1.6" fill="currentColor"/></svg></span>`;
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const play = game.scene.getScene('play');
      play?.events?.emit('switch-ball', meta.id);
    });
    ballBar.appendChild(btn);
    ballButtons.set(meta.id, {
      btn,
      lock: btn.querySelector('.rb-ball-lock'),
    });
  }

  const actionRow = document.createElement('div');
  actionRow.className = 'rb-action-row';

  const slamBtn = document.createElement('button');
  slamBtn.type = 'button';
  slamBtn.className = 'rb-slam-btn';
  slamBtn.setAttribute('aria-label', '铁球重砸');
  slamBtn.innerHTML = `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M12 5v13M6.5 12.5 12 18l5.5-5.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg><span>重砸</span>`;
  slamBtn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    touchInput.slamPressCount += 1;
    slamBtn.classList.add('is-pressed');
  });
  const endSlam = () => slamBtn.classList.remove('is-pressed');
  slamBtn.addEventListener('pointerup', endSlam);
  slamBtn.addEventListener('pointercancel', endSlam);
  slamBtn.addEventListener('pointerleave', endSlam);

  const jumpBtn = document.createElement('button');
  jumpBtn.type = 'button';
  jumpBtn.className = 'rb-jump-btn';
  jumpBtn.setAttribute('aria-label', '跳跃');
  jumpBtn.innerHTML = `<svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><path d="M12 19V6M6.5 11.5 12 6l5.5 5.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg><span>跳</span>`;

  actionRow.append(slamBtn, jumpBtn);
  rightCluster.append(ballBar, actionRow);
  layer.append(dpad, rightCluster);
  document.body.appendChild(layer);

  // 竖屏旋转提示
  const rotateTip = document.createElement('div');
  rotateTip.className = 'rb-rotate-tip';
  rotateTip.innerHTML = `
    <div class="rb-rotate-card">
      <div class="rb-rotate-icon">
        <svg viewBox="0 0 48 48" width="52" height="52" aria-hidden="true">
          <rect x="14" y="6" width="20" height="36" rx="4" fill="#FAF4E6" stroke="${UI_PALETTE.paperBorder}" stroke-width="3"/>
          <circle cx="24" cy="36.5" r="1.8" fill="${UI_PALETTE.paperBorder}"/>
          <path d="M38 14c3 3 4 7 3 11" fill="none" stroke="${UI_PALETTE.primaryBtn}" stroke-width="2.6" stroke-linecap="round"/>
        </svg>
      </div>
      <div class="rb-rotate-title">横屏游玩体验更佳</div>
      <div class="rb-rotate-sub">旋转手机至横屏即可获得更开阔视野与顺手操控</div>
      <button type="button" class="rb-rotate-dismiss">继续竖屏玩</button>
    </div>
  `;
  const dismissBtn = rotateTip.querySelector('.rb-rotate-dismiss');
  dismissBtn?.addEventListener('click', () => {
    rotateTip.classList.add('is-dismissed');
  });
  document.body.appendChild(rotateTip);

  const setMoveDir = (dir) => {
    touchInput.moveDir = dir;
    leftBtn.classList.toggle('is-pressed', dir === -1);
    rightBtn.classList.toggle('is-pressed', dir === 1);
  };

  const resolveDpadDir = (clientX) => {
    const rect = dpad.getBoundingClientRect();
    const mid = rect.left + rect.width * 0.5;
    return clientX < mid ? -1 : 1;
  };

  dpad.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (activeMovePointerId !== null && activeMovePointerId !== e.pointerId) return;
    activeMovePointerId = e.pointerId;
    try {
      dpad.setPointerCapture(e.pointerId);
    } catch {
      // 忽略旧浏览器异常
    }
    setMoveDir(resolveDpadDir(e.clientX));
  });
  dpad.addEventListener('pointermove', (e) => {
    if (e.pointerId !== activeMovePointerId) return;
    e.preventDefault();
    setMoveDir(resolveDpadDir(e.clientX));
  });
  const endMove = (e) => {
    if (e && activeMovePointerId !== null && e.pointerId !== activeMovePointerId) return;
    activeMovePointerId = null;
    setMoveDir(0);
  };
  dpad.addEventListener('pointerup', endMove);
  dpad.addEventListener('pointercancel', endMove);
  dpad.addEventListener('lostpointercapture', endMove);

  const setJumpHeld = (held) => {
    if (held && !touchInput.jumpHeld) touchInput.jumpPressCount += 1;
    else if (!held && touchInput.jumpHeld) touchInput.jumpReleaseCount += 1;
    touchInput.jumpHeld = held;
    jumpBtn.classList.toggle('is-pressed', held);
  };
  jumpBtn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (activeJumpPointerId !== null && activeJumpPointerId !== e.pointerId) return;
    activeJumpPointerId = e.pointerId;
    try {
      jumpBtn.setPointerCapture(e.pointerId);
    } catch {
      // 忽略
    }
    setJumpHeld(true);
  });
  const endJump = (e) => {
    if (e && activeJumpPointerId !== null && e.pointerId !== activeJumpPointerId) return;
    activeJumpPointerId = null;
    setJumpHeld(false);
  };
  jumpBtn.addEventListener('pointerup', endJump);
  jumpBtn.addEventListener('pointercancel', endJump);
  jumpBtn.addEventListener('lostpointercapture', endJump);

  const releaseAll = () => {
    activeMovePointerId = null;
    activeJumpPointerId = null;
    setMoveDir(0);
    setJumpHeld(false);
    slamBtn.classList.remove('is-pressed');
  };

  window.addEventListener('blur', releaseAll);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) releaseAll();
  });

  const syncVisuals = () => {
    layer.classList.toggle('is-active', enabled);
    layer.classList.toggle('is-menu-open', menuOpen);
    rotateTip.classList.toggle('is-enabled', enabled);
    game.registry.set('touchControlsVisible', enabled);
    if (!enabled || menuOpen) releaseAll();
    const hud = game.scene.getScene('hud');
    hud?.events?.emit('touch-mode-changed', enabled);
  };

  const syncBallBar = (hudState) => {
    if (!hudState) return;
    const unlocked = new Set(hudState.unlockedBalls || ['flesh']);
    const current = hudState.currentBall || 'flesh';
    for (const [id, refs] of ballButtons.entries()) {
      const isUnlocked = unlocked.has(id);
      const isCurrent = isUnlocked && current === id;
      refs.btn.classList.toggle('is-locked', !isUnlocked);
      refs.btn.classList.toggle('is-current', isCurrent);
      refs.lock.style.display = isUnlocked ? 'none' : 'flex';
    }
    slamBtn.classList.toggle('is-iron', unlocked.has('iron') && current === 'iron');
  };

  game.registry.events.on('changedata-hudState', (_parent, val) => syncBallBar(val));
  game.events.on('hud-menu-state', (isOpen) => {
    menuOpen = Boolean(isOpen);
    syncVisuals();
  });
  game.events.on('set-touch-controls', (nextEnabled, persist = true) => {
    enabled = Boolean(nextEnabled);
    if (persist) {
      try {
        window.localStorage.setItem(TOUCH_PREF_KEY, enabled ? '1' : '0');
      } catch {
        // 忽略
      }
    }
    syncVisuals();
  });

  // 首次检测到真实触屏手势时自动唤起虚拟按键（前提是用户未手动在设置中关闭）
  window.addEventListener(
    'pointerdown',
    (e) => {
      if (e.pointerType !== 'touch' || enabled) return;
      try {
        if (window.localStorage.getItem(TOUCH_PREF_KEY) === '0') return;
      } catch {
        // ignore
      }
      enabled = true;
      syncVisuals();
    },
    { passive: true }
  );

  // 视口尺寸/旋转实时刷新 Phaser 缩放居中
  let resizeTimer = null;
  const refreshScale = () => {
    if (resizeTimer) clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      game.scale?.refresh();
    }, 80);
  };
  window.addEventListener('resize', refreshScale);
  window.addEventListener('orientationchange', refreshScale);
  window.visualViewport?.addEventListener('resize', refreshScale);

  syncVisuals();
  syncBallBar(game.registry.get('hudState'));

  return {
    setEnabled: (val) => game.events.emit('set-touch-controls', val, true),
    isEnabled: () => enabled,
  };
}
