/**
 * 相机跟随、水平/垂直预判与 trauma 屏幕震动模块
 */
import Phaser from 'phaser';
import { TUNING } from '../../config/tuning.js';

export function setupCamera(scene, worldWidth, worldHeight) {
  scene.camFocus = { x: scene.level.spawn.x, y: scene.level.spawn.y };
  scene.lookAheadOffsetX = 0;
  scene.lookAheadOffsetY = 0;
  scene.cameras.main.setZoom(TUNING.CAM_ZOOM);
  scene.cameras.main.setBounds(0, 0, worldWidth, worldHeight);
  scene.cameras.main.centerOn(scene.level.spawn.x, scene.level.spawn.y);
}

export function snapCameraTo(scene, x, y) {
  scene.camFocus.x = x;
  scene.camFocus.y = y;
  scene.lookAheadOffsetX = 0;
  scene.lookAheadOffsetY = 0;
  scene.cameras.main.centerOn(x, y);
}

export function updateCamera(
  scene,
  dtSec,
  vx,
  vy = 0,
  renderX = scene.playerBody.position.x,
  renderY = scene.playerBody.position.y
) {
  const cam = scene.cameras.main;
  const px = renderX;
  const py = renderY;
  const dx = px - scene.camFocus.x;
  const dy = py - scene.camFocus.y;

  if (Math.abs(dx) > TUNING.CAM_DEADZONE_X) {
    scene.camFocus.x += dx - Math.sign(dx) * TUNING.CAM_DEADZONE_X;
  }
  if (Math.abs(dy) > TUNING.CAM_DEADZONE_Y) {
    scene.camFocus.y += dy - Math.sign(dy) * TUNING.CAM_DEADZONE_Y;
  }

  const targetLead = Math.abs(vx) > 0.6 ? Math.sign(vx) * TUNING.CAM_LOOK_AHEAD_X : 0;
  const leadT = 1 - Math.exp(-TUNING.CAM_LOOK_AHEAD_SMOOTH * dtSec);
  scene.lookAheadOffsetX += (targetLead - scene.lookAheadOffsetX) * leadT;

  const fallVyThreshold = TUNING.CAM_FALL_LOOKAHEAD_VY ?? 6.0;
  const maxFallOffsetY = TUNING.CAM_FALL_LOOKAHEAD_Y ?? 60;
  const fallSmooth = TUNING.CAM_FALL_LOOKAHEAD_SMOOTH ?? 6.5;
  let targetLeadY = 0;
  if (vy > fallVyThreshold) {
    const fallRange = Math.max(1, (TUNING.MAX_FALL_SPEED - fallVyThreshold) * 0.75);
    const fallRatio = Phaser.Math.Clamp((vy - fallVyThreshold) / fallRange, 0, 1);
    targetLeadY = fallRatio * maxFallOffsetY;
  }
  const leadYT = 1 - Math.exp(-fallSmooth * dtSec);
  scene.lookAheadOffsetY += (targetLeadY - scene.lookAheadOffsetY) * leadYT;

  const goalX = scene.camFocus.x + scene.lookAheadOffsetX;
  const goalY = scene.camFocus.y - 30 + scene.lookAheadOffsetY;
  const tx = 1 - Math.exp(-TUNING.CAM_FOLLOW_RATE_X * dtSec);
  const ty = 1 - Math.exp(-TUNING.CAM_FOLLOW_RATE_Y * dtSec);

  const halfW = (cam.width * 0.5) / cam.zoom;
  const halfH = (cam.height * 0.5) / cam.zoom;
  const currCenterX = cam.scrollX + cam.width * 0.5;
  const currCenterY = cam.scrollY + cam.height * 0.5;
  const nextCenterX = currCenterX + (goalX - currCenterX) * tx;
  const nextCenterY = currCenterY + (goalY - currCenterY) * ty;

  let shakeX = 0;
  let shakeY = 0;
  const shakeEnabled = scene.registry.get('settings')?.screenShake !== false;
  if (scene.trauma > 0) {
    scene.trauma = Math.max(0, scene.trauma - TUNING.SHAKE_DECAY_PER_SEC * dtSec);
    if (shakeEnabled) {
      const shake = scene.trauma * scene.trauma;
      scene.shakeTime += dtSec * 32;
      shakeX = TUNING.SHAKE_MAX_OFFSET_X * shake * Math.sin(scene.shakeTime * 1.7);
      shakeY = TUNING.SHAKE_MAX_OFFSET_Y * shake * Math.sin(scene.shakeTime * 2.3);
    }
  }

  const clampedX = Phaser.Math.Clamp(nextCenterX, halfW, scene.level.worldWidth - halfW);
  const clampedY = Phaser.Math.Clamp(nextCenterY, halfH, scene.level.worldHeight - halfH);
  cam.centerOn(clampedX + shakeX, clampedY + shakeY);
}
