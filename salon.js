import { inks } from './studio.js';

// A recipe is indexed from the thumb to the little finger.
// Each entry specifies a palette offset and an optional ornament.
export const levels = [
  { timeLimit: 120, targetOrders: 2, mix: 1, recipe: [[0], [0], [0], [0], [0]] },
  { timeLimit: 105, targetOrders: 2, mix: 2, recipe: [[0], [0], [1, 'gem'], [0], [0]] },
  { timeLimit: 95, targetOrders: 2, mix: 3, recipe: [[0], [1, 'gem'], [0], [2, 'bow'], [0]] },
  { timeLimit: 90, targetOrders: 3, mix: 4, recipe: [[0], [1, 'bow'], [2, 'gem'], [0], [3, 'pearl']] },
  { timeLimit: 80, targetOrders: 3, mix: 5, recipe: [[0, 'gem'], [1], [2, 'bow'], [3, 'pearl'], [4, 'gem']] },
];

export function makeOrder(level, number, tint = 0) {
  const count = inks.length;
  return level.recipe.map((_, i) => {
    const [offset, accessory = null] = level.recipe[(i + number * 2) % 5];
    return { color: (((offset + number * 2 + tint) % count) + count) % count, accessory };
  });
}

export function stars(level, completed, elapsed, accuracy) {
  if (completed < level.targetOrders || elapsed >= level.timeLimit) return 0;
  const speed = 1 - elapsed / level.timeLimit;
  const points = 40 * Math.min(1, completed / level.targetOrders) + 30 * speed + 30 * accuracy;
  if (points >= 82 && accuracy >= (level.mix === 5 ? 1 : 0.94)) return 3;
  return points >= 71 ? 2 : 1;
}

function resetHand(game) {
  game.nails = Array.from({ length: 5 }, () => ({
    prep: 0, color: null, accessory: null, cured: false,
  }));
  game.selected = null;
  game.stage = 'accept';
  game.order = makeOrder(game.level, game.completed, game.tint);
}

export function createGame(index = 0, tint = 0) {
  const count = inks.length;
  const safeTint = ((tint % count) + count) % count;
  const game = { index, tint: safeTint, level: levels[index], completed: 0, elapsed: 0, hits: 0, errors: 0, rating: 0 };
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

export function matches(nail, goal) {
  return nail.color === goal.color && nail.accessory === goal.accessory;
}

export const tools = ['clip', 'file', 'build', 'gel', 'uv'];
export const ornaments = ['gem', 'bow', 'pearl'];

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
  if (stage === 'paint' || stage === 'decorate') {
    const key = stage === 'paint' ? 'color' : 'accessory';
    if (action === key) {
      if (key === 'color' ? !Number.isInteger(value) || value < 0 || value >= inks.length : !ornaments.includes(value)) return miss();
      game.selected = value;
      return true;
    }
    const nail = nails[value];
    if (action !== 'nail' || !nail || game.selected === null || nail[key] !== null ||
        order[value][key] !== game.selected) return miss();
    nail[key] = game.selected;
    game.hits++;
    if (nails.every((n, i) => n[key] === order[i][key])) {
      game.stage = nails.every((n, i) => matches(n, order[i])) ? 'uv' : 'decorate';
      game.selected = null;
    }
    return true;
  }
  if (action !== stage) return miss();
  if (action === 'deliver') {
    if (!nails.every((n, i) => n.cured && matches(n, order[i]))) return miss();
    game.completed++;
    if (game.completed === game.level.targetOrders) {
      game.rating = stars(game.level, game.completed, game.elapsed, accuracy(game));
      game.stage = 'won';
    } else resetHand(game);
  } else if (action === 'uv') {
    if (!nails.every((n, i) => n.prep === 3 && matches(n, order[i]))) return miss();
    nails.forEach(n => { n.cured = true; });
    game.stage = 'deliver';
  } else if (action === 'gel') {
    game.stage = 'paint';
  } else {
    nails.forEach(n => { n.prep++; });
    game.stage = tools[tools.indexOf(action) + 1];
  }
  return true;
}
