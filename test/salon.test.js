import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createGame, act, tick, levels, stars, makeOrder, ornaments, artStyles,
  accuracy, CATEYE_ANGLE_TOL, CATEYE_POS_TOL, CATEYE_MIN_PULL,
} from '../salon.js';
import { inks, gemColors, gemSizes, gemSizeRadii, gemSizeRatios } from '../studio.js';

function ok(g, key, arg) {
  assert.equal(act(g, key, arg), true, g.stage + ' -> ' + key + ' ' + JSON.stringify(arg));
}

function solveOrder(g, pace = 0, review = 0) {
  let taps = 0;
  const doAct = (a, v) => { ok(g, a, v); taps++; };
  // 1. 接单 → 修剪 → 打磨 → 建构 → 甲油胶 → UV 烘干底胶
  for (const step of ['accept', 'clip', 'file', 'build', 'gel', 'uv']) doAct(step);
  assert.equal(g.coatLayers, 1);
  assert.equal(g.uvCures, 1);

  // 2. 按颜色分组五指上色
  const colorSet = [...new Set(g.order.map(n => n.color))];
  for (const c of colorSet) {
    doAct('color', c);
    g.order.forEach((goal, i) => { if (goal.color === c) doAct('nail', i); });
  }

  // 3. 若含猫眼：未烘干前先选磁铁拉出合规光带
  if (g.stage === 'magnet') {
    doAct('magnet');
    g.order.forEach((goal, i) => {
      if (goal.style === 'cateye') {
        doAct('magnet_pull', { nail: i, angle: goal.targetAngle, pos: goal.targetPos, distance: 38 });
      }
    });
  }

  // 4. 涂色后必须 UV 烘干
  doAct('uv');
  assert.equal(g.coatLayers, 2);
  assert.equal(g.uvCures, 2);

  // 5. 若含图案款式（法式/闪粉/亮片/波点）：上款后必须 UV 烘干
  if (g.stage === 'art') {
    const styleSet = [...new Set(g.order.map(n => n.style).filter(s => artStyles.includes(s)))];
    for (const st of styleSet) {
      doAct('art', st);
      g.order.forEach((goal, i) => { if (goal.style === st) doAct('nail', i); });
    }
    doAct('uv');
    assert.equal(g.uvCures, g.coatLayers);
  }

  // 6. 若含钻饰/蝴蝶结：选形制+尺寸档+钻色贴饰后必须 UV 烘干
  if (g.stage === 'decorate') {
    const orderIdx = [0, 1, 2, 3, 4].filter(i => g.order[i].accessory);
    orderIdx.sort((a, b) => {
      const rank = s => s === 'round' ? 0 : s === 'heart' ? 1 : 2;
      return rank(g.order[a].accessory.shape) - rank(g.order[b].accessory.shape);
    });
    for (const i of orderIdx) {
      const want = g.order[i].accessory;
      if (g.selected !== want.shape) doAct('accessory', want.shape);
      if (want.shape !== 'bow') {
        if (g.gemSize !== want.size) doAct('gemSize', want.size);
        if (g.gemColor !== want.gemColor) doAct('gemColor', want.gemColor);
      }
      doAct('nail', i);
    }
    doAct('uv');
    assert.equal(g.uvCures, g.coatLayers);
  }

  assert.equal(g.stage, 'deliver');
  assert.equal(g.uncuredLayer, null);
  assert.equal(g.uvCures, g.coatLayers);
  taps++; // 含交付本身点击
  tick(g, pace * taps + review);
  ok(g, 'deliver');
  return taps;
}

test('五关难度曲线：纯色→跳色→法式闪粉→带钻→猫眼混搭，甲形升级、时限收紧、混搭递增', () => {
  assert.equal(levels.length, 5);
  assert.equal(levels[0].category, 'solid');
  assert.equal(levels[1].category, 'contrast');
  assert.equal(levels[2].category, 'french_glitter');
  assert.equal(levels[3].category, 'rhinestone');
  assert.equal(levels[4].category, 'cateye_mix');

  // 甲形升级：短椭圆 → 长杏仁 → 长棺材
  assert.deepEqual(levels.map(l => l.shape), ['oval', 'almond', 'almond', 'coffin', 'coffin']);

  // 第 1 关纯色无配饰；末关含猫眼且五指混搭满配
  const lv0Order = makeOrder(levels[0], 0, 0);
  assert.ok(lv0Order.every(n => n.style === 'solid' && n.accessory === null && n.color === lv0Order[0].color));
  const lv4Order = makeOrder(levels[4], 0, 0);
  assert.ok(lv4Order.some(n => n.style === 'cateye'), '末关必须包含猫眼款式');

  let prevAccCount = 0;
  levels.forEach((l, i) => {
    assert.ok(l.targetOrders >= 2);
    const accKinds = new Set(l.recipes.flat().map(r => r[2]?.shape).filter(Boolean)).size;
    if (i > 0) {
      assert.ok(l.timeLimit < levels[i - 1].timeLimit, '时限应逐关收紧');
      assert.ok(l.mix > levels[i - 1].mix, '混搭种类数应逐关递增');
      assert.ok(accKinds >= prevAccCount, '配饰种类应非递减');
    } else {
      assert.equal(l.mix, 1);
      assert.equal(accKinds, 0);
    }
    prevAccCount = accKinds;
  });
  assert.ok(prevAccCount >= 3, '高关配饰应涵盖三形制');
});

test('钻饰色库、三形制与大/中/小三档尺寸比例断言（1.6:1.2:1 ±8%）', () => {
  assert.equal(gemColors.length, 8, '实拍钻饰色库应含 8 色');
  for (const [name, base, light, dark, fire] of gemColors) {
    assert.ok(name.length > 0);
    for (const hex of [base, light, dark, fire]) assert.match(hex, /^#[0-9a-f]{6}$/i);
  }
  assert.deepEqual(ornaments, ['round', 'heart', 'bow']);
  assert.deepEqual(gemSizes, ['S', 'M', 'L']);

  const ratioMS = gemSizeRadii.M / gemSizeRadii.S;
  const ratioLS = gemSizeRadii.L / gemSizeRadii.S;
  assert.ok(Math.abs(ratioMS - 1.2) / 1.2 <= 0.08, '中/小半径比超 ±8% 容差: ' + ratioMS);
  assert.ok(Math.abs(ratioLS - 1.6) / 1.6 <= 0.08, '大/小半径比超 ±8% 容差: ' + ratioLS);
  assert.deepEqual(gemSizeRatios, { S: 1.0, M: 1.2, L: 1.6 });

  // 验证三种形制、三档尺寸、8 种钻色均可在 decorate 阶段选中，且尺寸档参与准确度评分
  const g = createGame(3, 0);
  for (const step of ['accept', 'clip', 'file', 'build', 'gel', 'uv']) ok(g, step);
  for (const c of new Set(g.order.map(n => n.color))) {
    ok(g, 'color', c);
    g.order.forEach((goal, i) => { if (goal.color === c) ok(g, 'nail', i); });
  }
  ok(g, 'uv');
  assert.equal(g.stage, 'decorate');
  for (const kind of ornaments) { ok(g, 'accessory', kind); assert.equal(g.selected, kind); }
  for (const sz of gemSizes) { ok(g, 'gemSize', sz); assert.equal(g.gemSize, sz); }
  for (let ci = 0; ci < gemColors.length; ci++) { ok(g, 'gemColor', ci); assert.equal(g.gemColor, ci); }

  // 找到一颗大圆钻目标，故意选小号 S 贴上 → 失败且准确度下降
  const bigIdx = g.order.findIndex(n => n.accessory && n.accessory.shape === 'round' && n.accessory.size === 'L');
  assert.ok(bigIdx >= 0);
  const want = g.order[bigIdx].accessory;
  const accBefore = accuracy(g);
  ok(g, 'accessory', 'round');
  ok(g, 'gemColor', want.gemColor);
  ok(g, 'gemSize', 'S');
  assert.equal(act(g, 'nail', bigIdx), false, '选错尺寸档贴钻必须判失败');
  assert.ok(accuracy(g) < accBefore, '选错尺寸档必须降低准确度评分');
  ok(g, 'gemSize', 'L');
  ok(g, 'nail', bigIdx);
  assert.deepEqual(g.nails[bigIdx].accessory, want);
});

test('所有关卡、试色与单号生成五片合法目标，覆盖全部 9 款甲油色与全部款式', () => {
  assert.equal(inks.length, 9);
  const usedColors = new Set();
  const usedStyles = new Set();
  const usedLayouts = new Set();
  for (const level of levels) {
    for (let tint = 0; tint < inks.length; tint++) {
      for (let k = 0; k < level.targetOrders; k++) {
        const order = makeOrder(level, k, tint);
        assert.equal(order.length, 5);
        for (const n of order) {
          assert.ok(Number.isInteger(n.color) && n.color >= 0 && n.color < inks.length);
          if (tint === 0) {
            usedColors.add(n.color);
            usedStyles.add(n.style);
            if (n.accessory) usedLayouts.add(n.accessory.shape === 'bow' ? 'bow' : (n.accessory.layout || 'single'));
          }
        }
        assert.equal(new Set(order.map(n => JSON.stringify(n))).size, level.mix);
        if (k) assert.notDeepEqual(order, makeOrder(level, k - 1, tint));
      }
    }
  }
  assert.equal(usedColors.size, inks.length, '五关流程需覆盖全部 9 色甲油');
  for (const st of ['solid', 'french', 'glitter', 'cuticle', 'polka', 'cateye']) {
    assert.ok(usedStyles.has(st), '款式库缺少: ' + st);
  }
  for (const ly of ['single', 'chain', 'full', 'bow']) {
    assert.ok(usedLayouts.has(ly), '带钻/配饰构型缺少: ' + ly);
  }
});

test('照灯硬规则：每次上甲油胶、涂色、上款、贴钻后未烘干均不可叠层或交付，照灯次数与涂层数 1:1 一致', () => {
  const g = createGame(4, 0); // 第 5 关：底胶 + 涂色(含猫眼) + 图案 + 钻饰 = 4 涂层 / 4 照灯
  for (const s of ['accept', 'clip', 'file', 'build', 'gel']) ok(g, s);
  assert.equal(g.coatLayers, 1);
  assert.equal(g.uvCures, 0);
  assert.equal(g.uncuredLayer, 'gel');
  // 甲油胶未烘干不能选色、上色、交付
  assert.equal(act(g, 'color', g.order[0].color), false);
  assert.equal(act(g, 'nail', 0), false);
  assert.equal(act(g, 'deliver'), false);
  ok(g, 'uv');
  assert.equal(g.uvCures, 1);

  // 五指涂色
  for (const c of new Set(g.order.map(n => n.color))) {
    ok(g, 'color', c);
    g.order.forEach((goal, i) => { if (goal.color === c) ok(g, 'nail', i); });
  }
  // 猫眼未拉磁时不能直接照灯
  assert.equal(g.stage, 'magnet');
  assert.equal(act(g, 'uv'), false);
  assert.equal(act(g, 'deliver'), false);
  ok(g, 'magnet');
  const catIdx = g.order.findIndex(n => n.style === 'cateye');
  ok(g, 'magnet_pull', { nail: catIdx, angle: g.order[catIdx].targetAngle, pos: g.order[catIdx].targetPos, distance: 35 });

  // 涂色（含猫眼）未烘干不能叠图案、贴钻、交付
  assert.equal(g.stage, 'uv');
  assert.equal(g.coatLayers, 2);
  assert.equal(g.uvCures, 1);
  assert.equal(act(g, 'art', 'french'), false);
  assert.equal(act(g, 'accessory', 'round'), false);
  assert.equal(act(g, 'deliver'), false);
  ok(g, 'uv');
  assert.equal(g.uvCures, 2);

  // 上图案后未烘干不能贴钻或交付
  assert.equal(g.stage, 'art');
  for (const st of new Set(g.order.map(n => n.style).filter(s => artStyles.includes(s)))) {
    ok(g, 'art', st);
    g.order.forEach((goal, i) => { if (goal.style === st) ok(g, 'nail', i); });
  }
  assert.equal(g.stage, 'uv');
  assert.equal(act(g, 'accessory', 'round'), false);
  assert.equal(act(g, 'deliver'), false);
  ok(g, 'uv');
  assert.equal(g.coatLayers, 3);
  assert.equal(g.uvCures, 3);

  // 贴钻后未烘干不能交付
  assert.equal(g.stage, 'decorate');
  g.order.forEach((goal, i) => {
    if (!goal.accessory) return;
    ok(g, 'accessory', goal.accessory.shape);
    if (goal.accessory.shape !== 'bow') {
      ok(g, 'gemSize', goal.accessory.size);
      ok(g, 'gemColor', goal.accessory.gemColor);
    }
    ok(g, 'nail', i);
  });
  assert.equal(g.stage, 'uv');
  assert.equal(act(g, 'deliver'), false);
  ok(g, 'uv');
  assert.equal(g.coatLayers, 4);
  assert.equal(g.uvCures, 4);
  ok(g, 'deliver');
  assert.equal(g.totalCoatLayers, 4);
  assert.equal(g.totalUvCures, 4);
});

test('猫眼与磁铁：光带未形成、方向超容差、位置超容差均判不合规，合规拉带后放行照灯', () => {
  const g = createGame(4, 0);
  for (const s of ['accept', 'clip', 'file', 'build', 'gel', 'uv']) ok(g, s);
  for (const c of new Set(g.order.map(n => n.color))) {
    ok(g, 'color', c);
    g.order.forEach((goal, i) => { if (goal.color === c) ok(g, 'nail', i); });
  }
  assert.equal(g.stage, 'magnet');
  const idx = g.order.findIndex(n => n.style === 'cateye');
  const goal = g.order[idx];

  // 未点磁铁工具直接拉带失败
  assert.equal(act(g, 'magnet_pull', { nail: idx, angle: goal.targetAngle, pos: goal.targetPos, distance: 40 }), false);
  ok(g, 'magnet');
  // 拖动距离过短（光带未形成）失败
  assert.equal(act(g, 'magnet_pull', { nail: idx, angle: goal.targetAngle, pos: goal.targetPos, distance: CATEYE_MIN_PULL - 5 }), false);
  assert.equal(g.nails[idx].catEye.formed, false);
  // 角度偏差超容差失败
  assert.equal(act(g, 'magnet_pull', { nail: idx, angle: goal.targetAngle + CATEYE_ANGLE_TOL + 0.25, pos: goal.targetPos, distance: 40 }), false);
  assert.equal(g.nails[idx].catEye.valid, false);
  // 位置偏差超容差失败
  assert.equal(act(g, 'magnet_pull', { nail: idx, angle: goal.targetAngle, pos: goal.targetPos + CATEYE_POS_TOL + 0.15, distance: 40 }), false);
  assert.equal(g.nails[idx].catEye.valid, false);
  // 角度与位置均在容差内（且支持反向 +π 对称拉带）→ 合规放行进入照灯
  ok(g, 'magnet_pull', { nail: idx, angle: goal.targetAngle + Math.PI + 0.1, pos: goal.targetPos + 0.05, distance: 36 });
  assert.equal(g.nails[idx].catEye.valid, true);
  assert.equal(g.stage, 'uv');
});

test('首关新手模拟（每步 3 秒 + 读图 5 秒 + 每单 1 错步）仍可达两星', () => {
  const g = createGame(0, 0);
  for (let i = 0; i < 2; i++) {
    for (const s of ['accept', 'clip', 'file', 'build', 'gel']) ok(g, s);
    // 模拟新手未烘干就误点颜色（1 次错步）
    assert.equal(act(g, 'color', g.order[0].color), false);
    ok(g, 'uv');
    ok(g, 'color', g.order[0].color);
    for (let n = 0; n < 5; n++) ok(g, 'nail', n);
    ok(g, 'uv');
    tick(g, 14 * 3 + 5);
    ok(g, 'deliver');
  }
  assert.equal(g.elapsed, 94);
  assert.equal(g.rating, 2);
});

test('全部 5 关最优路径耗时 ≤ 时限 × 70%，照灯数与涂层数一致且每关均可达三星', () => {
  const g = createGame(0, 0);
  for (const [index, level] of levels.entries()) {
    assert.equal(g.index, index);
    for (let i = 0; i < level.targetOrders; i++) solveOrder(g, 0.55, 2);
    assert.ok(g.elapsed <= level.timeLimit * 0.7, `第 ${index + 1} 关耗时 ${g.elapsed}s > 70% (${level.timeLimit * 0.7}s)`);
    assert.equal(g.totalUvCures, g.totalCoatLayers, '全关总照灯次数必须等于总涂层数');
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

test('末关三星只接受零错步且用时不超过 60 秒，限时前仍能一星', () => {
  const l = levels.at(-1);
  assert.equal(stars(l, 3, 60, 1), 3);
  assert.equal(stars(l, 3, 60.1, 1), 2);
  assert.equal(stars(l, 3, 0, 0.999), 2);
  const g = createGame(4);
  solveOrder(g); solveOrder(g); solveOrder(g, 0, 99.9);
  assert.equal(g.rating, 1);
});

test('交付复位五指和涂层状态，下一单仍计时，超时锁定且重试不跳关', () => {
  const g = createGame(4);
  const original = g.order;
  solveOrder(g);
  assert.deepEqual(g.nails, createGame(4).nails);
  assert.equal(g.coatLayers, 0);
  assert.equal(g.uvCures, 0);
  assert.equal(g.uncuredLayer, null);
  assert.notDeepEqual(g.order, original);
  tick(g, 2);
  assert.equal(g.elapsed, 2);
  ok(g, 'accept');
  tick(g, 200);
  assert.equal(g.stage, 'lost');
  assert.equal(act(g, 'next'), false);
  ok(g, 'retry');
  assert.deepEqual(g, createGame(4));
});
