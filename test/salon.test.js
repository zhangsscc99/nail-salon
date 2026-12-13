import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createGame, act, tick, levels, stars, makeOrder, ornaments, artStyles,
  accuracy, prepScore, tools, CATEYE_ANGLE_TOL, CATEYE_POS_TOL, CATEYE_MIN_PULL,
} from '../salon.js';
import { inks, gemColors, gemSizes, gemSizeRadii, gemSizeRatios } from '../studio.js';

function ok(g, key, arg) {
  assert.equal(act(g, key, arg), true, g.stage + ' -> ' + key + ' ' + JSON.stringify(arg));
}

function solvePrep(g, doAct) {
  // 1. 接单 → 选指甲剪逐指修剪不规则本甲 → 选磨甲片逐指打磨平整 → 涂甲油胶黏合 → 贴建构甲片 → UV 烤灯固化
  doAct('accept');
  doAct('clip');
  g.nails.forEach((n, i) => {
    for (let k = 0; k < n.trimNeed; k++) doAct('nail', i);
  });
  assert.equal(g.stage, 'file');
  doAct('file');
  g.nails.forEach((n, i) => {
    for (let k = 0; k < n.fileNeed; k++) doAct('nail', i);
  });
  assert.equal(g.stage, 'gel');
  doAct('gel');
  assert.equal(g.stage, 'build');
  doAct('build');
  assert.equal(g.stage, 'uv');
  doAct('uv');
  assert.equal(g.stage, 'paint');
  assert.equal(g.coatLayers, 1);
  assert.equal(g.uvCures, 1);
}

function solveOrder(g, pace = 0, review = 0) {
  let taps = 0;
  const doAct = (a, v) => { ok(g, a, v); taps++; };
  solvePrep(g, doAct);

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

  // 6. 若含钻饰/蝴蝶结：先选形制 → 再选颜色 → 再选尺寸，贴饰后必须 UV 烘干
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
        if (g.gemColor !== want.gemColor) doAct('gemColor', want.gemColor);
        if (g.gemSize !== want.size) doAct('gemSize', want.size);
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

test('本甲初始不规则、关卡越高越乱，以及 剪→磨→甲油胶黏合→建构甲片→烤灯固化 严格顺序拦截与剪磨到位度进准确度', () => {
  assert.deepEqual(tools, ['clip', 'file', 'gel', 'build', 'magnet', 'uv']);
  // 1. 初始本甲不规则：长短不一、带缺口、关卡越高越乱
  const g0 = createGame(0, 0);
  const g4 = createGame(4, 0);
  for (const g of [g0, g4]) {
    assert.equal(g.nails.length, 5);
    const lens = g.nails.map(n => n.rawLength);
    assert.ok(Math.max(...lens) - Math.min(...lens) >= 0.30, '初始五片本甲应明显长短不一');
    for (const n of g.nails) {
      assert.equal(n.prep, 0);
      assert.equal(n.irregular, true);
      assert.ok(n.notches.length >= 2, '每片本甲应有缺口/毛边');
      assert.ok(n.trimNeed >= 1);
    }
  }
  const lv0Trims = g0.nails.reduce((s, n) => s + n.trimNeed, 0);
  const lv4Trims = g4.nails.reduce((s, n) => s + n.trimNeed, 0);
  const lv0Notches = g0.nails.reduce((s, n) => s + n.notches.length, 0);
  const lv4Notches = g4.nails.reduce((s, n) => s + n.notches.length, 0);
  assert.ok(lv4Trims > lv0Trims, '高关严重过长需修剪次数应多于首关');
  assert.ok(lv4Notches > lv0Notches, '高关缺口数应多于首关');

  // 2. 跳步直接失败 & 剪过头 / 剪不齐 / 磨过头 全部进准确度评分
  const g = createGame(0, 0);
  ok(g, 'accept');
  assert.equal(g.stage, 'clip');
  // 未选指甲剪点指甲、未修剪直接磨甲/甲油胶/建构甲/烤灯/上色/交付 → 全部失败
  assert.equal(act(g, 'nail', 0), false);
  assert.equal(act(g, 'file'), false);
  assert.equal(act(g, 'gel'), false);
  assert.equal(act(g, 'build'), false);
  assert.equal(act(g, 'uv'), false);
  assert.equal(act(g, 'color', 0), false);
  assert.equal(act(g, 'deliver'), false);

  ok(g, 'clip');
  ok(g, 'nail', 0);
  // 剪不齐（只剪了 1 指）尝试跳去磨甲片 → 失败
  assert.equal(act(g, 'file'), false, '剪不齐不能跳去磨甲片');
  // 剪过头（重复剪已经修齐的指 0）→ 失败且 clipQuality 与准确度下降
  const accBeforeOverClip = accuracy(g);
  assert.equal(act(g, 'nail', 0), false, '重复剪已修齐本甲应判剪过头失败');
  assert.equal(g.nails[0].overClipped, true);
  assert.ok(g.nails[0].clipQuality < 1);
  assert.ok(accuracy(g) < accBeforeOverClip, '剪过头必须降低准确度');
  for (let i = 1; i < 5; i++) ok(g, 'nail', i);
  assert.equal(g.stage, 'file');

  // 未打磨平整直接上甲油胶/建构甲/烤灯/上色 → 失败
  assert.equal(act(g, 'gel'), false);
  assert.equal(act(g, 'build'), false);
  assert.equal(act(g, 'uv'), false);
  assert.equal(act(g, 'color', 0), false);
  ok(g, 'file');
  ok(g, 'nail', 0);
  // 磨不够平（仅磨 1 指）尝试上甲油胶 → 失败
  assert.equal(act(g, 'gel'), false, '未全部磨平不能上甲油胶');
  // 磨过头 → 失败且准确度下降
  const accBeforeOverFile = accuracy(g);
  assert.equal(act(g, 'nail', 0), false, '重复磨已平整本甲应判磨过头失败');
  assert.equal(g.nails[0].overFiled, true);
  assert.ok(accuracy(g) < accBeforeOverFile, '磨过头必须降低准确度');
  for (let i = 1; i < 5; i++) ok(g, 'nail', i);
  assert.equal(g.stage, 'gel');
  assert.ok(g.nails.every(n => !n.irregular && n.prep === 2));
  const ps = prepScore(g.nails);
  assert.ok(ps.clipAvg < 1 && ps.fileAvg < 1, '存在过剪过磨时剪磨到位度均值应小于 1');

  // 3. 甲油胶 = 黏合剂：必须先涂甲油胶 → 再贴建构甲片 → 再烤灯固化；未固化不许上色/贴钻/交付
  assert.equal(act(g, 'build'), false, '未涂甲油胶黏合剂不许直接贴建构甲片');
  assert.equal(act(g, 'uv'), false);
  assert.equal(act(g, 'color', 0), false);
  ok(g, 'gel');
  assert.equal(g.stage, 'build');
  assert.equal(act(g, 'uv'), false, '仅涂甲油胶未贴建构甲片不许提前烤灯');
  assert.equal(act(g, 'color', 0), false, '未贴建构甲片不许上色');
  ok(g, 'build');
  assert.equal(g.stage, 'uv');
  assert.equal(g.uncuredLayer, 'bond');
  assert.equal(act(g, 'color', g.order[0].color), false, '建构甲片未烤灯固化不许上色');
  assert.equal(act(g, 'accessory', 'round'), false, '建构甲片未烤灯固化不许贴钻');
  assert.equal(act(g, 'deliver'), false, '建构甲片未烤灯固化不许交付');
  ok(g, 'uv');
  assert.equal(g.stage, 'paint');
  assert.equal(g.uvCures, 1);
  assert.ok(g.nails.every(n => n.prep === 3 && n.gel && n.built && n.cured && !n.wet));
});

test('钻饰色库（圆钻与爱心钻各 8 色 ≥6）、形制→颜色→尺寸交互与色号/尺寸准确度断言', () => {
  assert.ok(gemColors.length >= 6 && gemColors.length === 8, '实拍钻饰色库应含 8 色（≥6）');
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

  // 验证圆钻与爱心钻各自均可选全部 8 色与三档尺寸，且色号与尺寸共同参与准确度
  const g = createGame(3, 0);
  solvePrep(g, (a, v) => ok(g, a, v));
  for (const c of new Set(g.order.map(n => n.color))) {
    ok(g, 'color', c);
    g.order.forEach((goal, i) => { if (goal.color === c) ok(g, 'nail', i); });
  }
  ok(g, 'uv');
  assert.equal(g.stage, 'decorate');
  for (const shape of ['round', 'heart']) {
    ok(g, 'accessory', shape);
    assert.equal(g.selected, shape);
    for (let ci = 0; ci < gemColors.length; ci++) {
      ok(g, 'gemColor', ci);
      assert.equal(g.gemColor, ci);
    }
    for (const sz of gemSizes) {
      ok(g, 'gemSize', sz);
      assert.equal(g.gemSize, sz);
    }
  }
  ok(g, 'accessory', 'bow');
  assert.equal(g.selected, 'bow');

  // 1) 圆钻：选错尺寸档 → 失败且准确度下降；选错色号 → 失败且准确度下降；选对后落钻与目标一致
  const bigIdx = g.order.findIndex(n => n.accessory && n.accessory.shape === 'round' && n.accessory.size === 'L');
  assert.ok(bigIdx >= 0);
  const want = g.order[bigIdx].accessory;
  const accBeforeSize = accuracy(g);
  ok(g, 'accessory', 'round');
  ok(g, 'gemColor', want.gemColor);
  ok(g, 'gemSize', 'S');
  assert.equal(act(g, 'nail', bigIdx), false, '选错尺寸档贴钻必须判失败');
  assert.ok(accuracy(g) < accBeforeSize, '选错尺寸档必须降低准确度评分');
  const accBeforeColor = accuracy(g);
  ok(g, 'gemSize', 'L');
  ok(g, 'gemColor', (want.gemColor + 1) % gemColors.length);
  assert.equal(act(g, 'nail', bigIdx), false, '选错钻色贴圆钻必须判失败');
  assert.ok(accuracy(g) < accBeforeColor, '选错钻色必须降低准确度评分');
  ok(g, 'gemColor', want.gemColor);
  ok(g, 'nail', bigIdx);
  assert.deepEqual(g.nails[bigIdx].accessory, want);

  // 2) 爱心钻：先选形制 → 选错颜色失败 → 切换正确颜色后成功落钻
  const heartIdx = g.order.findIndex(n => n.accessory && n.accessory.shape === 'heart');
  assert.ok(heartIdx >= 0);
  const wantHeart = g.order[heartIdx].accessory;
  ok(g, 'accessory', 'heart');
  ok(g, 'gemColor', (wantHeart.gemColor + 2) % gemColors.length);
  ok(g, 'gemSize', wantHeart.size);
  assert.equal(act(g, 'nail', heartIdx), false, '选错颜色贴爱心钻必须判失败');
  ok(g, 'gemColor', wantHeart.gemColor);
  ok(g, 'nail', heartIdx);
  assert.deepEqual(g.nails[heartIdx].accessory, wantHeart);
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

test('照灯硬规则：每次甲油胶黏合建构甲片、涂色、上款、贴钻后未固化均不可叠层或交付，照灯次数与涂层数 1:1 一致', () => {
  const g = createGame(4, 0); // 第 5 关：黏合甲片 + 涂色(含猫眼) + 图案 + 钻饰 = 4 涂层 / 4 照灯
  ok(g, 'accept');
  ok(g, 'clip');
  g.nails.forEach((n, i) => { for (let k = 0; k < n.trimNeed; k++) ok(g, 'nail', i); });
  ok(g, 'file');
  g.nails.forEach((n, i) => { for (let k = 0; k < n.fileNeed; k++) ok(g, 'nail', i); });
  ok(g, 'gel');
  assert.equal(act(g, 'uv'), false, '未贴建构甲片前不可烤灯');
  ok(g, 'build');
  assert.equal(g.coatLayers, 1);
  assert.equal(g.uvCures, 0);
  assert.equal(g.uncuredLayer, 'bond');
  // 甲片未固化不能选色、上色、交付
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
      ok(g, 'gemColor', goal.accessory.gemColor);
      ok(g, 'gemSize', goal.accessory.size);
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
  solvePrep(g, (a, v) => ok(g, a, v));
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

test('首关新手模拟（每步 2.4 秒 + 读图 5 秒 + 每单 1 错步）仍可达两星', () => {
  const g = createGame(0, 0);
  for (let i = 0; i < 2; i++) {
    ok(g, 'accept');
    ok(g, 'clip');
    for (let n = 0; n < 5; n++) ok(g, 'nail', n);
    ok(g, 'file');
    for (let n = 0; n < 5; n++) ok(g, 'nail', n);
    ok(g, 'gel');
    ok(g, 'build');
    // 模拟新手未固化就误点颜色（1 次错步）
    assert.equal(act(g, 'color', g.order[0].color), false);
    ok(g, 'uv');
    ok(g, 'color', g.order[0].color);
    for (let n = 0; n < 5; n++) ok(g, 'nail', n);
    ok(g, 'uv');
    tick(g, 24 * 2.4 + 5);
    ok(g, 'deliver');
  }
  assert.ok(Math.abs(g.elapsed - 125.2) < 1e-6);
  assert.equal(g.rating, 2);
});

test('全部 5 关最优路径耗时 ≤ 时限 × 70%，照灯数与涂层数一致且每关均可达三星', () => {
  const g = createGame(0, 0);
  for (const [index, level] of levels.entries()) {
    assert.equal(g.index, index);
    let totalTaps = 0;
    for (let i = 0; i < level.targetOrders; i++) totalTaps += solveOrder(g, 0.55, 2);
    assert.ok(g.elapsed <= level.timeLimit * 0.7, `第 ${index + 1} 关耗时 ${g.elapsed.toFixed(2)}s (${totalTaps}步) > 70% (${(level.timeLimit * 0.7).toFixed(2)}s)`);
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

test('末关三星只接受零错步且用时不超过 82.8 秒，限时前仍能一星', () => {
  const l = levels.at(-1);
  assert.equal(stars(l, 3, 82.8, 1), 3);
  assert.equal(stars(l, 3, 82.9, 1), 2);
  assert.equal(stars(l, 3, 0, 0.999), 2);
  const g = createGame(4);
  solveOrder(g); solveOrder(g); solveOrder(g, 0, l.timeLimit - 0.1);
  assert.equal(g.rating, 1);
});

test('交付复位五指为新一单不规则本甲和零涂层状态，下一单仍计时，超时锁定且重试不跳关', () => {
  const g = createGame(4);
  const original = g.order;
  solveOrder(g);
  assert.ok(g.nails.every(n => n.prep === 0 && n.irregular && n.trimDone === 0 && n.fileDone === 0 && !n.gel && !n.built && n.color === null && !n.cured));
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
