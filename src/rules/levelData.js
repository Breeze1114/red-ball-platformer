import { LEVEL_1 } from './levels/level1_meadow.js';
import { LEVEL_2 } from './levels/level2_ice.js';
import { LEVEL_3 } from './levels/level3_underwater.js';
import { LEVEL_4 } from './levels/level4_volcano.js';
import { LEVEL_5 } from './levels/level5_moon.js';
import { LEVEL_6 } from './levels/level6_sky.js';
import { LEVEL_7 } from './levels/level7_balloon.js';
import { LEVEL_8 } from './levels/level8_iron.js';
import { LEVEL_9 } from './levels/level9_trio.js';
import { LEVEL_10 } from './levels/level10_windmill.js';
import { LEVEL_11 } from './levels/level11_gauntlet.js';
import { LEVEL_12 } from './levels/level12_citadel.js';

export const LEVELS = [
  LEVEL_1, // 1. 绿野弹跳坡 (滚跳 + 斜坡 + 弹簧 + 踩怪 + 浮台)
  LEVEL_7, // 2. 轻云气球谷 (解锁气球 + 浮空晶翼怪)
  LEVEL_2, // 3. 凛冬双径谷 (双路分岔 + 冰面摆锤 + 炸药密室)
  LEVEL_8, // 4. 铁甲荆棘窟 (解锁铁球 + U型返程 + 裂纹砖)
  LEVEL_3, // 5. 幽蓝深海遗迹 (双层水底 + 深海风车与摆锤)
  LEVEL_4, // 6. 赤焰盘旋塔 (纵向爬塔 + 塔顶中段 Boss 战)
  LEVEL_5, // 7. 月面星环站 (轻重力 + 传送门 + 轨道风车)
  LEVEL_6, // 8. 苍穹三翼殿 (中心大厅 + 三翼门印回溯)
  LEVEL_9, // 9. 星野试炼合集 (中章三球连切 + 冲锋机械方块王 Boss 战)
  LEVEL_10, // 10. 极风风车峡谷 (联动风车 + 双跷跷板 + 炸药破壁)
  LEVEL_11, // 11. 暗影滚石地窟 (双段巨型滚石大逃亡 + 尖刺摆锤)
  LEVEL_12, // 12. 星耀王座终章 (全机关终极试炼 + 4血星耀方块皇终局 Boss)
];
export {
  LEVEL_1,
  LEVEL_2,
  LEVEL_3,
  LEVEL_4,
  LEVEL_5,
  LEVEL_6,
  LEVEL_7,
  LEVEL_8,
  LEVEL_9,
  LEVEL_10,
  LEVEL_11,
  LEVEL_12,
};

export function getLevelByIndex(index) {
  const safeIdx = Math.max(0, Math.min(LEVELS.length - 1, Number(index) || 0));
  return LEVELS[safeIdx];
}

export function getLevelById(id) {
  return LEVELS.find((l) => l.id === id) || LEVELS[0];
}

/**
 * 单关结构与防软锁静态校验（对应 `level-design` Check it）
 */
export function validateLevel(level) {
  const errors = [];
  if (!level || typeof level !== 'object') {
    return { ok: false, errors: ['level object missing'] };
  }
  if (!level.id || !level.title || !level.theme) {
    errors.push('level missing id/title/theme');
  }
  if (!level.spawn || level.spawn.x < 0 || level.spawn.x > level.worldWidth) {
    errors.push('spawn out of world bounds');
  }

  const gates = level.gates || [];
  const switches = level.switches || [];
  const crates = level.crates || [];
  const stars = level.stars || [];
  const enemies = level.enemies || [];
  const crackedBlocks = level.crackedBlocks || [];
  const gravityZones = level.gravityZones || [];
  const windZones = level.windZones || [];
  const crumblePlatforms = level.crumblePlatforms || [];
  const oneWayPlatforms = level.oneWayPlatforms || [];
  const keys = level.keys || [];
  const portals = level.portals || [];
  const ballPickups = level.ballPickups || [];
  const validBalls = new Set(['flesh', 'balloon', 'iron']);

  if (level.initialBall && !validBalls.has(level.initialBall)) {
    errors.push(`invalid initialBall: ${level.initialBall}`);
  }
  for (const bt of level.initialUnlockedBalls || []) {
    if (!validBalls.has(bt)) errors.push(`invalid initialUnlockedBalls entry: ${bt}`);
  }
  const pickupIds = new Set();
  for (const bp of ballPickups) {
    if (!bp.id || pickupIds.has(bp.id)) errors.push(`duplicate or missing ballPickup id: ${bp.id}`);
    pickupIds.add(bp.id);
    if (!validBalls.has(bp.ballType)) errors.push(`ballPickup ${bp.id} has invalid ballType: ${bp.ballType}`);
    if (bp.x < 0 || bp.x > level.worldWidth || bp.y < 0 || bp.y > level.worldHeight) {
      errors.push(`ballPickup ${bp.id} out of bounds`);
    }
  }

  const gateIds = new Set(gates.map((g) => g.id));
  for (const sw of switches) {
    if (!gateIds.has(sw.targetGateId)) {
      errors.push(`switch ${sw.id} references missing gate ${sw.targetGateId}`);
    }
    const gate = gates.find((g) => g.id === sw.targetGateId);
    if (gate && !sw.latch) {
      const hasAccessibleCrate = crates.some((c) => c.x < gate.x && sw.x < gate.x);
      if (!hasAccessibleCrate) {
        errors.push(`gate ${gate.id} has no crate on the switch side (${sw.id})`);
      }
    }
    // 防止在推箱到达压感开关的路径（及推箱站位处）误放尖刺造成软锁
    for (const c of crates) {
      if (Math.abs(c.y - sw.y) < 100 && Math.abs(c.x - sw.x) < 900) {
        const pushMinX = Math.min(c.x, sw.x) - 56;
        const pushMaxX = Math.max(c.x, sw.x) + 56;
        for (const spk of level.spikes || []) {
          if (
            Math.abs(spk.y - sw.y) < 80 &&
            spk.x + spk.w * 0.5 >= pushMinX &&
            spk.x - spk.w * 0.5 <= pushMaxX
          ) {
            errors.push(`spike ${spk.id} blocks crate ${c.id} push path to switch ${sw.id}`);
          }
        }
      }
    }
  }

  const keyIds = new Set();
  for (const ky of keys) {
    if (!ky.id || keyIds.has(ky.id)) errors.push(`duplicate or missing key id: ${ky.id}`);
    keyIds.add(ky.id);
    if (!gateIds.has(ky.targetGateId)) {
      errors.push(`key ${ky.id} references missing gate ${ky.targetGateId}`);
    }
    if (ky.x < 0 || ky.x > level.worldWidth || ky.y < 0 || ky.y > level.worldHeight) {
      errors.push(`key ${ky.id} out of bounds`);
    }
  }

  const portalIds = new Set(portals.map((pt) => pt.id));
  for (const pt of portals) {
    if (!pt.id || !pt.targetId || !portalIds.has(pt.targetId) || pt.targetId === pt.id) {
      errors.push(`portal ${pt.id} has invalid targetId: ${pt.targetId}`);
    }
    if (pt.x < 0 || pt.x > level.worldWidth || pt.y < 0 || pt.y > level.worldHeight) {
      errors.push(`portal ${pt.id} out of bounds`);
    }
  }

  for (const ow of oneWayPlatforms) {
    if (!(ow.w > 0 && ow.h > 0)) {
      errors.push(`oneWayPlatform ${ow.id} has invalid dimensions`);
    }
  }

  const starIds = new Set();
  for (const st of stars) {
    if (starIds.has(st.id)) errors.push(`duplicate star id: ${st.id}`);
    starIds.add(st.id);
    if (st.x < 0 || st.x > level.worldWidth || st.y < 0 || st.y > level.worldHeight) {
      errors.push(`star ${st.id} out of bounds`);
    }
  }

  const validEnemyKinds = new Set(['minion', 'armored', 'drone', 'charger']);
  for (const enemy of enemies) {
    if (enemy.minX >= enemy.maxX) {
      errors.push(`enemy ${enemy.id} has invalid patrol bounds`);
    }
    if (enemy.kind && !validEnemyKinds.has(enemy.kind)) {
      errors.push(`enemy ${enemy.id} has invalid kind: ${enemy.kind}`);
    }
  }

  for (const cb of crackedBlocks) {
    if (cb.x < 0 || cb.x > level.worldWidth || cb.y < 0 || cb.y > level.worldHeight) {
      errors.push(`crackedBlock ${cb.id} out of bounds`);
    }
  }

  for (const s of level.slopes || []) {
    const xs = s.verts.map((v) => v.x);
    const ys = s.verts.map((v) => v.y);
    const sx0 = Math.min(...xs);
    const sx1 = Math.max(...xs);
    const sy0 = Math.min(...ys);
    const sy1 = Math.max(...ys);
    for (const p of level.platforms || []) {
      if (/wall_/.test(p.id)) continue;
      const px0 = p.x - p.w * 0.5;
      const px1 = p.x + p.w * 0.5;
      const py0 = p.y - p.h * 0.5;
      const py1 = p.y + p.h * 0.5;
      const ox = Math.min(sx1, px1) - Math.max(sx0, px0);
      const oy = Math.min(sy1, py1) - Math.max(sy0, py0);
      if (ox > 4 && oy > 4) {
        errors.push(`slope ${s.id} overlaps platform ${p.id} by ${Math.round(ox)}x${Math.round(oy)}`);
      }
    }
  }

  for (const ss of level.seesaws || []) {
    if (!(ss.w > 0 && ss.h > 0)) errors.push(`seesaw ${ss.id} invalid dimensions`);
  }
  for (const bd of level.boulders || []) {
    if (!(bd.r > 0)) errors.push(`boulder ${bd.id} invalid radius`);
    if (bd.x < 0 || bd.x > level.worldWidth) errors.push(`boulder ${bd.id} out of bounds`);
  }
  for (const sp of level.spinners || []) {
    if (sp.kind !== 'windmill' && sp.kind !== 'pendulum') {
      errors.push(`spinner ${sp.id} invalid kind: ${sp.kind}`);
    }
  }
  for (const bc of level.bombCrates || []) {
    if (bc.x < 0 || bc.x > level.worldWidth || bc.y < 0 || bc.y > level.worldHeight) {
      errors.push(`bombCrate ${bc.id} out of bounds`);
    }
  }

  if (level.boss) {
    if (level.boss.minX >= level.boss.maxX) {
      errors.push(`boss ${level.boss.id} has invalid arena bounds`);
    }
    if (!(level.boss.maxHp >= 1)) {
      errors.push(`boss ${level.boss.id} must have maxHp >= 1`);
    }
  }

  for (const gz of gravityZones) {
    if (!(gz.gravityScale > 0 && gz.gravityScale <= 2.5)) {
      errors.push(`gravityZone ${gz.id} has invalid gravityScale`);
    }
  }

  for (const wz of windZones) {
    if (wz.w <= 0 || wz.h <= 0) {
      errors.push(`windZone ${wz.id} has invalid dimensions`);
    }
  }

  for (const cp of crumblePlatforms) {
    if (!(cp.delayTicks > 0 && cp.respawnTicks > 0)) {
      errors.push(`crumblePlatform ${cp.id} must respawn to prevent softlock`);
    }
  }

  if (!level.goal || Math.hypot(level.goal.x - level.spawn.x, level.goal.y - level.spawn.y) < 300) {
    errors.push('goal must be separated from spawn');
  }

  return { ok: errors.length === 0, errors };
}

/**
 * 校验全部关卡无重名 ID、无断链与软锁
 */
export function validateAllLevels(levels = LEVELS) {
  const errors = [];
  const levelIds = new Set();
  const themes = new Set();

  for (let i = 0; i < levels.length; i++) {
    const lv = levels[i];
    if (levelIds.has(lv.id)) {
      errors.push(`duplicate level id: ${lv.id}`);
    }
    levelIds.add(lv.id);
    themes.add(lv.theme);
    const res = validateLevel(lv);
    if (!res.ok) {
      for (const e of res.errors) {
        errors.push(`[${lv.id}] ${e}`);
      }
    }
  }

  return {
    ok: errors.length === 0,
    errors,
    count: levels.length,
    uniqueThemes: themes.size,
  };
}
