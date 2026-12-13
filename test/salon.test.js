import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, act, tick, levels, stars, makeOrder, ornaments, accuracy } from '../salon.js';
import { inks } from '../studio.js';

function ok(g, key, arg) {
  assert.equal(act(g, key, arg), true, g.stage + ' -> ' + key + ' ' + arg);
}

function prep(g) {
  for (const tool of ['accept', 'clip', 'file', 'build', 'gel']) ok(g, tool);
}

function apply(g, field) {
  const choices = new Set(g.order.map(n => n[field]));
  choices.delete(null);
  let taps = 0;
  for (const choice of choices) {
    ok(g, field, choice);
    taps++;
    g.order.forEach((goal, i) => {
      if (goal[field] === choice) { ok(g, 'nail', i); taps++; }
    });
  }
  return taps;
}

function finish(g, pace = 0, review = 0) {
  prep(g);
  const taps = 7 + apply(g, 'color') + apply(g, 'accessory');
  ok(g, 'uv');
  tick(g, pace * taps + review);
  ok(g, 'deliver');
  return taps;
}

test('五关以上，订单下限、时限、混搭与配饰难度曲线', () => {
  assert.ok(levels.length >= 5);
  let last = 0;
  levels.forEach((l, i) => {
    assert.ok(l.targetOrders >= 2);
    const count = new Set(l.recipe.map(r => r[1]).filter(Boolean)).size;
    if (i) {
      assert.ok(l.timeLimit < levels[i - 1].timeLimit);
      assert.ok(l.mix >= levels[i - 1].mix);
      assert.ok(count >= last);
    } else {
      assert.ok(l.mix <= 2);
      assert.equal(count, 0);
    }
    last = count;
  });
  assert.ok(last > 0);
});

test('所有关卡、试色和单次序号生成五片合法目标，订单目标色全部来自 9 色颜色库且款式数精确', () => {
  assert.equal(inks.length, 9);
  for (const [name, base, light, dark] of inks) {
    assert.ok(name.length > 0);
    for (const hex of [base, light, dark]) assert.match(hex, /^#[0-9a-f]{6}$/i);
  }
  const usedColors = new Set();
  for (const level of levels) {
    for (let tint = 0; tint < inks.length; tint++) {
      for (let k = 0; k < level.targetOrders; k++) {
        const order = makeOrder(level, k, tint);
        assert.equal(order.length, 5);
        for (const n of order) {
          assert.ok(Number.isInteger(n.color) && n.color >= 0 && n.color < inks.length, '目标色越界: ' + n.color);
          assert.ok(Boolean(inks[n.color]), '目标色不在颜色库中');
          assert.ok(n.accessory === null || ornaments.includes(n.accessory));
          if (tint === 0) usedColors.add(n.color);
        }
        assert.equal(new Set(order.map(n => JSON.stringify(n))).size, level.mix);
        if (k) assert.notDeepEqual(order, makeOrder(level, k - 1, tint));
      }
    }
  }
  // 默认从第 1 关打到末关时，颜色库 9 色全部被关卡订单覆盖
  assert.equal(usedColors.size, inks.length);
  assert.equal(levels.at(-1).mix, 5);
});

test('首关模拟新手每次点按 3 秒，每单读图 5 秒，另有一次错步，仍有两星', () => {
  const g = createGame();
  for (let i = 0; i < 2; i++) {
    prep(g);
    assert.equal(act(g, 'uv'), false);
    apply(g, 'color');
    ok(g, 'uv');
    tick(g, 14 * 3 + 5);
    ok(g, 'deliver');
  }
  assert.equal(g.elapsed, 94);
  assert.equal(g.rating, 2);
});

test('最少点按路径按每次 0.55 秒另加每单 2 秒读图，可在 70% 时限内完成并进入下一关', () => {
  const g = createGame();
  for (const [index, level] of levels.entries()) {
    assert.equal(g.index, index);
    let taps = 0;
    for (let i = 0; i < level.targetOrders; i++) taps += finish(g, 0.55, 2);
    assert.equal(taps, [26, 32, 38, 66, 72][index]);
    assert.ok(g.elapsed <= level.timeLimit * 0.7);
    assert.equal(g.stage, 'won');
    assert.equal(g.rating, 3);
    ok(g, 'next');
  }
  assert.equal(g.index, 0);
});

test('订单数、速度（剩余时间）、准确度增加均不降星，每关一至三星可达', () => {
  for (const l of levels) {
    const reached = new Set();
    for (let n = 0; n <= l.targetOrders; n++) {
      for (let t = 1; t <= l.timeLimit; t++) {
        for (let a = 0; a <= 100; a++) {
          const score = stars(l, n, t, a / 100);
          reached.add(score);
          assert.ok(stars(l, n + 1, t, a / 100) >= score);
          assert.ok(stars(l, n, t - 1, a / 100) >= score);
          if (a < 100) assert.ok(stars(l, n, t, (a + 1) / 100) >= score);
          if (n < l.targetOrders) assert.equal(score, 0);
        }
      }
    }
    assert.deepEqual(reached, new Set([0, 1, 2, 3]));
  }
});

test('末关三星只接受零错步且用时不超过 48 秒，限时前仍能一星', () => {
  const l = levels.at(-1);
  assert.equal(stars(l, 3, 48, 1), 3);
  assert.equal(stars(l, 3, 48.1, 1), 2);
  assert.equal(stars(l, 3, 0, 0.999), 2);
  const g = createGame(4);
  finish(g); finish(g); finish(g, 0, 79.9);
  assert.equal(g.rating, 1);
});

test('未打磨不能上色，错色、错饰品、贴钻漏烤或少一指都不能交付', () => {
  const g = createGame(1);
  ok(g, 'accept'); ok(g, 'clip');
  assert.equal(act(g, 'gel'), false);
  assert.equal(act(g, 'color', 0), false);
  assert.equal(g.stage, 'file');
  ok(g, 'file'); ok(g, 'build'); ok(g, 'gel');
  ok(g, 'color', 1);
  assert.equal(act(g, 'nail', 0), false);
  assert.equal(g.nails[0].color, null);
  ok(g, 'nail', 2);
  ok(g, 'color', 0);
  for (const i of [0, 1, 3]) ok(g, 'nail', i);
  assert.equal(act(g, 'uv'), false);
  assert.equal(act(g, 'deliver'), false);
  ok(g, 'nail', 4);
  assert.equal(act(g, 'uv'), false);
  ok(g, 'accessory', 'bow');
  assert.equal(act(g, 'nail', 2), false);
  ok(g, 'accessory', 'gem'); ok(g, 'nail', 2);
  assert.equal(act(g, 'deliver'), false);
  assert.equal(g.completed, 0);
  ok(g, 'uv');
  assert.ok(g.nails.every(n => n.cured));
  ok(g, 'deliver');
  assert.equal(g.completed, 1);
  assert.equal(accuracy(g), 6 / 14);
});

test('交付复位五指和材料，下一单仍计时，可正常接单', () => {
  const g = createGame(4);
  const original = g.order;
  finish(g);
  assert.deepEqual(g.nails, createGame().nails);
  assert.notDeepEqual(g.order, original);
  assert.equal(g.selected, null);
  tick(g, 2);
  assert.equal(g.elapsed, 2);
  ok(g, 'accept');
  assert.equal(g.stage, 'clip');
});

test('首次接单前不计时，超时锁定，重试不跳关', () => {
  const g = createGame(2);
  tick(g, 200);
  assert.equal(g.elapsed, 0);
  finish(g);
  prep(g);
  tick(g, 96);
  assert.equal(g.stage, 'lost');
  assert.equal(act(g, 'next'), false);
  assert.equal(act(g, 'deliver'), false);
  ok(g, 'retry');
  assert.deepEqual(g, createGame(2));
});
