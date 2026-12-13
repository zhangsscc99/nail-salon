import { inks, gemColors, gemSizes } from './studio.js';

export const tools = ['clip', 'file', 'build', 'gel', 'magnet', 'uv'];
export const ornaments = ['round', 'heart', 'bow'];
export const artStyles = ['french', 'glitter', 'cuticle', 'polka'];
export const allStyles = ['solid', 'contrast', 'french', 'glitter', 'cuticle', 'polka', 'cateye'];

export const CATEYE_ANGLE_TOL = 0.52; // ~30°（光带对称，按模 π 折算）
export const CATEYE_POS_TOL = 0.28;   // 归一化甲面纵坐标容差
export const CATEYE_MIN_PULL = 18;    // 最小拖动距离，防止误点成带

function gem(shape, size = 'M', gemColor = 0, layout = 'single') {
  return shape === 'bow'
    ? { shape: 'bow', size: 'M', gemColor: null, layout: 'single' }
    : { shape, size, gemColor, layout };
}

// 五关难度曲线（纯色 → 跳色 → 法式/闪粉/亮片/波点 → 带钻 → 猫眼 + 五指混搭满配）
// 甲形逐关升级：短椭圆(oval) → 长杏仁(almond) → 长棺材(coffin)
// 每关 recipes 数组按单号轮换，确保同关不同单款式有变化且五指混搭数精确等于 mix
export const levels = [
  {
    name: '纯色入门',
    category: 'solid',
    shape: 'oval',
    timeLimit: 140,
    targetOrders: 2,
    mix: 1,
    colorShift: 0,
    recipes: [
      [[0, 'solid', null], [0, 'solid', null], [0, 'solid', null], [0, 'solid', null], [0, 'solid', null]],
    ],
  },
  {
    name: '跳色撞色',
    category: 'contrast',
    shape: 'almond',
    timeLimit: 128,
    targetOrders: 2,
    mix: 2,
    colorShift: 1,
    recipes: [
      [[0, 'solid', null], [1, 'solid', null], [0, 'solid', null], [1, 'solid', null], [0, 'solid', null]],
    ],
  },
  {
    name: '法式闪粉',
    category: 'french_glitter',
    shape: 'almond',
    timeLimit: 118,
    targetOrders: 2,
    mix: 3,
    colorShift: 3,
    recipes: [
      [[0, 'solid', null], [1, 'french', null], [0, 'glitter', null], [1, 'french', null], [0, 'solid', null]],
      [[0, 'solid', null], [1, 'cuticle', null], [0, 'polka', null], [1, 'cuticle', null], [0, 'solid', null]],
    ],
  },
  {
    name: '奢华带钻',
    category: 'rhinestone',
    shape: 'coffin',
    timeLimit: 108,
    targetOrders: 3,
    mix: 4,
    colorShift: 4,
    recipes: [
      [[0, 'solid', null], [0, 'solid', gem('round', 'S', 0, 'chain')], [1, 'solid', gem('round', 'L', 2, 'single')], [0, 'solid', null], [1, 'solid', gem('heart', 'L', 1, 'single')]],
      [[0, 'solid', null], [1, 'solid', gem('round', 'M', 3, 'full')], [2, 'solid', gem('bow')], [0, 'solid', null], [1, 'solid', gem('heart', 'M', 4, 'single')]],
      [[0, 'solid', null], [1, 'solid', gem('round', 'S', 5, 'chain')], [2, 'solid', gem('round', 'L', 7, 'single')], [0, 'solid', null], [1, 'solid', gem('bow')]],
    ],
  },
  {
    name: '猫眼混搭',
    category: 'cateye_mix',
    shape: 'coffin',
    timeLimit: 100,
    targetOrders: 3,
    mix: 5,
    colorShift: 5,
    recipes: [
      [[0, 'cateye', null, -0.55, 0.50], [1, 'french', null], [2, 'glitter', gem('heart', 'L', 2, 'single')], [0, 'solid', gem('round', 'S', 0, 'chain')], [1, 'solid', gem('bow')]],
      [[0, 'cateye', null, 0.50, 0.48], [1, 'cuticle', null], [2, 'polka', gem('round', 'M', 6, 'full')], [0, 'solid', gem('round', 'L', 3, 'single')], [1, 'solid', gem('heart', 'M', 7, 'single')]],
      [[0, 'cateye', null, 0.0, 0.50], [1, 'french', gem('round', 'S', 1, 'chain')], [2, 'glitter', null], [0, 'solid', gem('bow')], [1, 'solid', gem('round', 'L', 4, 'single')]],
    ],
  },
];

export function bandAngleError(a, b) {
  let d = (((a - b) % Math.PI) + Math.PI) % Math.PI;
  if (d > Math.PI / 2) d = Math.PI - d;
  return d;
}

export function makeOrder(level, number, tint = 0) {
  const count = inks.length;
  const recipe = level.recipes[number % level.recipes.length];
  const shift = level.colorShift || 0;
  return recipe.map((_, i) => {
    const [offset, style = 'solid', accessory = null, targetAngle = -0.55, targetPos = 0.5] = recipe[(i + number * 2) % 5];
    const color = (((offset + shift + number * 2 + tint) % count) + count) % count;
    const item = {
      color,
      style,
      shape: level.shape,
      accessory: accessory ? { ...accessory } : null,
    };
    if (style === 'cateye') {
      item.targetAngle = targetAngle;
      item.targetPos = targetPos;
    }
    return item;
  });
}

export function stars(level, completed, elapsed, accuracy) {
  if (completed < level.targetOrders || elapsed >= level.timeLimit) return 0;
  const speed = 1 - elapsed / level.timeLimit;
  const points = 40 * Math.min(1, completed / level.targetOrders) + 30 * speed + 30 * accuracy;
  if (points >= 82 && accuracy >= (level.mix === 5 ? 1 : 0.94)) return 3;
  return points >= 71 ? 2 : 1;
}

export function accessoryMatches(actual, goal) {
  if (!goal) return actual === null;
  if (!actual) return false;
  if (actual.shape !== goal.shape) return false;
  if (goal.shape === 'bow') return true;
  return actual.size === goal.size && actual.gemColor === goal.gemColor && (actual.layout || 'single') === (goal.layout || 'single');
}

export function matches(nail, goal) {
  if (nail.color !== goal.color) return false;
  if (artStyles.includes(goal.style) && nail.pattern !== goal.style) return false;
  if (goal.style === 'cateye' && (!nail.catEye || !nail.catEye.formed || !nail.catEye.valid)) return false;
  if (!accessoryMatches(nail.accessory, goal.accessory)) return false;
  return true;
}

function resetHand(game) {
  game.nails = Array.from({ length: 5 }, () => ({
    prep: 0,
    gel: false,
    color: null,
    style: 'solid',
    pattern: null,
    catEye: null,
    accessory: null,
    wet: false,
    cured: false,
    curedCoats: 0,
    shape: game.level.shape,
  }));
  game.selected = null;
  game.gemSize = 'M';
  game.gemColor = 0;
  game.magnetActive = false;
  game.uncuredLayer = null;
  game.coatLayers = 0;
  game.uvCures = 0;
  game.stage = 'accept';
  game.order = makeOrder(game.level, game.completed, game.tint);
}

export function createGame(index = 0, tint = 0) {
  const count = inks.length;
  const safeTint = ((tint % count) + count) % count;
  const game = {
    index,
    tint: safeTint,
    level: levels[index],
    completed: 0,
    elapsed: 0,
    hits: 0,
    errors: 0,
    rating: 0,
    totalCoatLayers: 0,
    totalUvCures: 0,
  };
  resetHand(game);
  return game;
}

export function accuracy(game) {
  return game.hits + game.errors ? game.hits / (game.hits + game.errors) : 1;
}

export function tick(game, seconds) {
  if (['won', 'lost'].includes(game.stage) || (!game.completed && game.stage === 'accept')) return;
  game.elapsed = Math.min(game.elapsed + seconds, game.level.timeLimit);
  if (game.elapsed >= game.level.timeLimit) game.stage = 'lost';
}

function hasPendingArt(nails, order) {
  return order.some((g, i) => artStyles.includes(g.style) && nails[i].pattern !== g.style);
}

function hasPendingDecorate(nails, order) {
  return order.some((g, i) => g.accessory !== null && !accessoryMatches(nails[i].accessory, g.accessory));
}

function hasPendingCatEye(nails, order) {
  return order.some((g, i) => g.style === 'cateye' && !(nails[i].catEye && nails[i].catEye.valid));
}

export function act(game, action, value) {
  const { stage, nails, order } = game;
  if (stage === 'won' || stage === 'lost') {
    if (action !== 'retry' && !(action === 'next' && stage === 'won')) return false;
    const index = action === 'retry' ? game.index : (game.index + 1) % levels.length;
    Object.assign(game, createGame(index, game.tint));
    return true;
  }
  if (stage === 'accept') {
    if (action !== 'accept') return false;
    game.stage = 'clip';
    return true;
  }

  function miss() {
    game.errors++;
    return false;
  }

  // 允许在 decorate 阶段自由切换尺寸与钻色（不记错步）
  if (stage === 'decorate') {
    if (action === 'accessory') {
      if (!ornaments.includes(value)) return miss();
      game.selected = value;
      return true;
    }
    if (action === 'gemSize') {
      if (!gemSizes.includes(value)) return miss();
      game.gemSize = value;
      return true;
    }
    if (action === 'gemColor') {
      if (!Number.isInteger(value) || value < 0 || value >= gemColors.length) return miss();
      game.gemColor = value;
      return true;
    }
    if (action === 'gemColorNext') {
      game.gemColor = (game.gemColor + 1) % gemColors.length;
      return true;
    }
    if (action === 'nail') {
      if (game.uncuredLayer !== null) return miss();
      const nail = nails[value];
      const goal = order[value];
      if (!nail || !goal || !goal.accessory || nail.accessory !== null) return miss();
      const want = goal.accessory;
      if (game.selected !== want.shape) return miss();
      if (want.shape !== 'bow' && (game.gemSize !== want.size || game.gemColor !== want.gemColor)) return miss();
      nail.accessory = { ...want };
      nail.wet = true;
      nail.cured = false;
      game.hits++;
      if (!hasPendingDecorate(nails, order)) {
        game.coatLayers++;
        game.uncuredLayer = 'decorate';
        game.selected = null;
        game.stage = 'uv';
      }
      return true;
    }
    return miss();
  }

  // 上色阶段（必须先完成甲油胶照灯烘干）
  if (stage === 'paint') {
    if (action === 'color') {
      if (!Number.isInteger(value) || value < 0 || value >= inks.length) return miss();
      game.selected = value;
      return true;
    }
    if (action === 'nail') {
      if (game.uncuredLayer !== null) return miss();
      const nail = nails[value];
      const goal = order[value];
      if (!nail || !goal || game.selected === null || nail.color !== null || goal.color !== game.selected) return miss();
      nail.color = game.selected;
      nail.wet = true;
      nail.cured = false;
      if (goal.style === 'cateye') {
        nail.style = 'cateye';
        nail.catEye = { formed: false, angle: 0, pos: 0.5, valid: false };
      }
      game.hits++;
      if (nails.every((n, i) => n.color === order[i].color)) {
        game.coatLayers++;
        game.uncuredLayer = 'color';
        game.selected = null;
        if (hasPendingCatEye(nails, order)) {
          game.stage = 'magnet';
          game.magnetActive = false;
        } else {
          game.stage = 'uv';
        }
      }
      return true;
    }
    return miss();
  }

  // 猫眼磁铁吸光带阶段（仅在猫眼甲油未烘干时操作）
  if (stage === 'magnet') {
    if (action === 'magnet') {
      game.magnetActive = true;
      game.selected = 'magnet';
      return true;
    }
    if (action === 'magnet_pull') {
      if (!game.magnetActive || !value || typeof value !== 'object') return miss();
      const idx = value.nail;
      const nail = nails[idx];
      const goal = order[idx];
      if (!nail || !goal || goal.style !== 'cateye' || (nail.catEye && nail.catEye.valid)) return miss();
      const dist = Number(value.distance) || 0;
      const angle = Number(value.angle);
      const pos = Number(value.pos);
      if (dist < CATEYE_MIN_PULL || !Number.isFinite(angle) || !Number.isFinite(pos)) {
        nail.catEye = { formed: false, angle: 0, pos: 0.5, valid: false };
        return miss();
      }
      const angleErr = bandAngleError(angle, goal.targetAngle);
      const posErr = Math.abs(pos - goal.targetPos);
      if (angleErr > CATEYE_ANGLE_TOL || posErr > CATEYE_POS_TOL) {
        nail.catEye = { formed: true, angle, pos: Math.max(0.15, Math.min(0.85, pos)), valid: false };
        return miss();
      }
      nail.catEye = { formed: true, angle, pos: Math.max(0.15, Math.min(0.85, pos)), valid: true };
      game.hits++;
      if (!hasPendingCatEye(nails, order)) {
        game.magnetActive = false;
        game.selected = null;
        game.stage = 'uv';
      }
      return true;
    }
    return miss();
  }

  // 款式图案层（法式 / 闪粉渐变 / 甲根亮片弧 / 黑波点 — 必须底色已烘干）
  if (stage === 'art') {
    if (action === 'art') {
      if (!artStyles.includes(value)) return miss();
      game.selected = value;
      return true;
    }
    if (action === 'nail') {
      if (game.uncuredLayer !== null) return miss();
      const nail = nails[value];
      const goal = order[value];
      if (!nail || !goal || game.selected === null || nail.pattern !== null || goal.style !== game.selected) return miss();
      nail.pattern = game.selected;
      nail.wet = true;
      nail.cured = false;
      game.hits++;
      if (!hasPendingArt(nails, order)) {
        game.coatLayers++;
        game.uncuredLayer = 'art';
        game.selected = null;
        game.stage = 'uv';
      }
      return true;
    }
    return miss();
  }

  // 其余阶段严格按序执行（含照灯硬规则）
  if (action !== stage) return miss();

  if (action === 'deliver') {
    if (game.uncuredLayer !== null || game.uvCures !== game.coatLayers ||
        !nails.every((n, i) => n.cured && !n.wet && matches(n, order[i]))) return miss();
    game.totalCoatLayers += game.coatLayers;
    game.totalUvCures += game.uvCures;
    game.completed++;
    if (game.completed === game.level.targetOrders) {
      game.rating = stars(game.level, game.completed, game.elapsed, accuracy(game));
      game.stage = 'won';
    } else {
      resetHand(game);
    }
    return true;
  }

  if (action === 'uv') {
    if (game.uncuredLayer === null) return miss();
    if (game.uncuredLayer === 'color' && hasPendingCatEye(nails, order)) return miss();
    const curedKind = game.uncuredLayer;
    game.uvCures++;
    game.uncuredLayer = null;
    nails.forEach(n => {
      n.wet = false;
      n.cured = true;
      n.curedCoats++;
    });
    if (curedKind === 'gel') {
      game.stage = 'paint';
      game.selected = null;
    } else if (curedKind === 'color') {
      if (hasPendingArt(nails, order)) {
        game.stage = 'art';
        game.selected = null;
      } else if (hasPendingDecorate(nails, order)) {
        game.stage = 'decorate';
        game.selected = 'round';
      } else {
        game.stage = 'deliver';
      }
    } else if (curedKind === 'art') {
      if (hasPendingDecorate(nails, order)) {
        game.stage = 'decorate';
        game.selected = 'round';
      } else {
        game.stage = 'deliver';
      }
    } else {
      game.stage = 'deliver';
    }
    return true;
  }

  if (action === 'gel') {
    if (!nails.every(n => n.prep === 3) || game.uncuredLayer !== null) return miss();
    nails.forEach(n => { n.gel = true; n.wet = true; n.cured = false; });
    game.coatLayers++;
    game.uncuredLayer = 'gel';
    game.stage = 'uv';
    return true;
  }

  // clip -> file -> build -> gel
  nails.forEach(n => { n.prep++; });
  game.stage = tools[tools.indexOf(action) + 1];
  return true;
}
