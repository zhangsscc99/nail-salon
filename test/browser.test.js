import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { layout } from '../detail/layout.js';
import { feedLayout } from '../scenes/feed.js';
import { levels, makeOrder, makeRawProfile, ornaments, artStyles } from '../salon.js';
import { inks, gemColors, gemSizes, tips, bottleCorePoint, bottleCheckPoint } from '../studio.js';
import { measureFrame, measureGemRadii, measurePlacedGemColors, measureIrregularVsSmooth } from '../qa/visual.js';
import { HAND_PROPORTION_TARGETS, THUMB_PROPORTION_TARGETS, HAND_PROPORTION_HISTORY, measureHandPixels } from '../qa/hand-metrics.js';
import { chrome } from '../qa/chrome.js';

const FALLBACK_FEED = { left: 56, top: 196, right: 576, bottom: 1170 };
const FALLBACK_DETAIL = { left: 12, top: 108, right: 708, bottom: 1524 };
const MAX_DELTA_E = 8.0;
const MAX_BG_DELTA_E = 3.0;

function bottleSpecs(boxes, selectedIndex = -1) {
  return boxes.map((box, index) => {
    const pt = bottleCorePoint(box, index === selectedIndex);
    return { index, name: inks[index][0], hex: inks[index][1], x: pt.x, y: pt.y };
  });
}

function checkSpec(box) {
  const pt = bottleCheckPoint(box);
  return { x: pt.x, y: pt.y, u: Math.min(box.w, box.h) / 88 };
}

function overlaps(a, b) {
  return Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > 1e-7 &&
    Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > 1e-7;
}

const output = new URL('../qa/shots/', import.meta.url);
const types = { html: 'text/html', js: 'text/javascript', ttf: 'font/ttf', mp3: 'audio/mpeg' };

async function serve(t) {
  const server = createServer((req, res) => {
    const path = new URL(req.url, 'http://localhost').pathname.replace(/^\/(nail\/)?/, '') || 'index.html';
    const type = types[path.split('.').pop()];
    if (type && /^[\w/-]+\.\w+$/.test(path)) {
      try {
        const data = readFileSync(new URL('../' + path, import.meta.url));
        return res.writeHead(200, { 'Content-Type': type }).end(data);
      } catch { /* 资源缺失时返回 404 */ }
    }
    res.writeHead(404).end();
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  return 'http://127.0.0.1:' + server.address().port;
}

function observeDrawing() {
  window.labels = new Set();
  const draw = CanvasRenderingContext2D.prototype.fillText;
  CanvasRenderingContext2D.prototype.fillText = function (text, ...args) {
    labels.add(text);
    const a = this.getTransform().a;
    if (text.startsWith('订单 ') && Math.abs(a - Math.min(this.canvas.width / 720, this.canvas.height / 1560)) < 1e-4) {
      window.ticketReady = true;
    }
    return draw.call(this, text, ...args);
  };
}

test('双 DPR（1x/2x）视觉与版式断言、#FDEFF2 底色 ΔE、三档钻尺寸像素比、完整五关触屏通关', { timeout: 90000 }, async t => {
  const origin = await serve(t);
  const send = await chrome(t);
  await send('Page.enable');
  mkdirSync(output, { recursive: true });
  await send('Page.addScriptToEvaluateOnNewDocument', { source: '(' + observeDrawing + ')()' });

  async function evaluate(expression) {
    const { result, exceptionDetails } = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description || exceptionDetails.text);
    return result.value;
  }

  async function checkFrame(name, expected, selected = null, bottles = []) {
    const stats = await evaluate('(' + measureFrame + ')(' + JSON.stringify(selected) + ',' + JSON.stringify(bottles) + ',"#fdeff2")');
    const { foreground, background, bgDeltaE, frameBgDeltaE, mean, dark, ratios, colorErrors } = stats;
    const min = Math.min(...ratios.map(r => r.ratio));
    const maxDe = colorErrors.length ? Math.max(...colorErrors.map(e => e.deltaE)) : 0;
    const deNote = colorErrors.length ? ` 最大瓶色ΔE=${maxDe.toFixed(2)}` : '';
    t.diagnostic(`${name} 背景L=${background.toFixed(4)} #FDEFF2 ΔE=${frameBgDeltaE.toFixed(2)} 整帧L=${mean.toFixed(4)} 暗像素${(100 * dark).toFixed(2)}% 最低对比度${min.toFixed(2)}:1${deNote}`);
    assert.ok(foreground > 0.05, name + ' 前景不足');
    assert.ok(background > 0.85 && mean > 0.85, name + ' 亮度不足');
    assert.ok(bgDeltaE < MAX_BG_DELTA_E && frameBgDeltaE < MAX_BG_DELTA_E, `${name} 背景色偏离 #FDEFF2: bg=${bgDeltaE.toFixed(2)} frame=${frameBgDeltaE.toFixed(2)}`);
    assert.ok(dark <= 0.05, name + ' 暗像素过多');
    for (const text of expected) assert.ok(ratios.some(r => r.text === text), '缺少采样 ' + text);
    for (const { text, ratio } of ratios) assert.ok(ratio >= 4.5, name + '「' + text + '」对比度 ' + ratio);
    for (const e of colorErrors) {
      assert.ok(e.deltaE < MAX_DELTA_E, `${name} 甲油瓶[${e.index} ${e.name}] ΔE=${e.deltaE.toFixed(2)} >= ${MAX_DELTA_E}`);
    }
  }

  // 双 DPR 版式几何硬断言（DPR 1 与 DPR 2）
  for (const dpr of [1, 2]) {
    await t.test(`DPR=${dpr} 详情页四区版式、#FDEFF2 底色与热区不重叠截图断言`, async () => {
      await send('Emulation.setDeviceMetricsOverride', { width: 360, height: 780, deviceScaleFactor: dpr, mobile: true });
      const url = origin + '/?scene=detail';
      await send('Page.navigate', { url });
      await waitFor(() => evaluate('location.href === ' + JSON.stringify(url) + ' && window.ticketReady'));
      await waitFor(() => evaluate("document.fonts.check('32px GameFont') && document.fonts.size > 0"));
      assert.equal(await evaluate('document.title'), '急速美甲室');
      const labels = await evaluate('[...labels]');
      assert.ok(!labels.some(l => l.includes('🐴')), '运行时标题与文案不得含 🐴');
      assert.ok(labels.includes('磁铁'), '工具栏须包含磁铁');
      assert.ok(labels.includes('UV烤灯'), '工具栏须包含UV烤灯');

      const { data } = await send('Page.captureScreenshot', { format: 'png' });
      const shotName = dpr === 2 ? 'detail' : 'detail-dpr1';
      writeFileSync(new URL(shotName + '.png', output), Buffer.from(data, 'base64'));

      const b = layout(FALLBACK_DETAIL);
      // 四区版式位置与侧栏加大量化断言：左右两列宽度占屏比显著高于旧版 92/720(12.78%)、贴边 ≤8px、手中心偏移 ≤2%、工具栏压底、热区互不重叠
      const prevSidebarRatio = 92 / 720;
      const leftRatio = b.accessories[0].w / 720;
      const rightRatio = b.colors[0].w / 720;
      assert.ok(leftRatio > prevSidebarRatio + 0.025 && rightRatio > prevSidebarRatio + 0.025, `DPR=${dpr} 两侧栏占屏比应高于旧版`);
      t.diagnostic(`DPR=${dpr} 侧栏加大量化: 左栏 ${b.accessories[0].w}×${b.accessories[0].h.toFixed(0)}(${(leftRatio * 100).toFixed(2)}%) 右栏 ${b.colors[0].w}×${b.colors[0].h.toFixed(0)}(${(rightRatio * 100).toFixed(2)}%) 改造前 92px(12.78%)`);
      const leftOuter = Math.min(...[...b.accessories, ...b.gemSizes, b.gemColorBtn].map(r => r.x));
      const rightOuter = Math.max(...b.colors.map(r => r.x + r.w));
      assert.ok(leftOuter <= FALLBACK_DETAIL.left + 8, `DPR=${dpr} 左列距左安全区过远`);
      assert.ok(720 - rightOuter <= (720 - FALLBACK_DETAIL.right) + 8, `DPR=${dpr} 右列距右安全区过远`);
      assert.ok(Math.abs(b.hx - 360) / 720 <= 0.02, `DPR=${dpr} 手中心偏移屏中线 > 2%`);
      for (const tb of b.tools) {
        assert.ok(tb.y >= FALLBACK_DETAIL.top && tb.y + tb.h <= FALLBACK_DETAIL.bottom && Math.abs(tb.y + tb.h - FALLBACK_DETAIL.bottom) <= 8);
      }
      const allBoxes = [b.ticket, b.action, ...b.colors, ...b.accessories, ...b.gemSizes, b.gemColorBtn, ...b.subbar, ...b.tools, ...b.nails];
      allBoxes.forEach((a, i) => {
        allBoxes.slice(i + 1).forEach(r => assert.ok(!overlaps(a, r), `DPR=${dpr} 热区重叠`));
      });

      await checkFrame(shotName, ['接单', '第 1 关', '指甲剪', '磁铁', 'UV烤灯'], null, bottleSpecs(b.colors, -1));
    });
  }

  // 竖屏 390×844 DPR=2 纤细美女手型五项比例收紧硬断言（在 1f93360 基础上继续加细，详见 docs/HAND-PROPORTIONS.md）
  await t.test('竖屏 390×844 DPR=2 手型比例、五指轴线和双侧轮廓', async () => {
    await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    const url = origin + '/';
    await send('Page.navigate', { url });
    await waitFor(() => evaluate('location.href === ' + JSON.stringify(url) + ' && window.labels && labels.has("急速美甲室")'));
    const viewScale = await evaluate('Math.min(document.querySelector("canvas").width / 720, document.querySelector("canvas").height / 1560)');
    const report = await evaluate(`(${measureHandPixels})(${(viewScale * 1.05).toFixed(4)}, 'almond')`);
    for (const [key, spec] of Object.entries(HAND_PROPORTION_TARGETS)) {
      const actual = report.metrics[key];
      const diffPct = ((actual - spec.target) / spec.target) * 100;
      t.diagnostic(`${spec.label}(${key}): 实测=${actual} 目标=${spec.target} [${spec.min}, ${spec.max}] 偏差=${diffPct >= 0 ? '+' : ''}${diffPct.toFixed(1)}%（理由：${spec.reason}）`);
      assert.ok(
        actual >= spec.min && actual <= spec.max,
        `${spec.label}(${key})=${actual} 超出收紧区间 [${spec.min}, ${spec.max}]；理由：${spec.reason}`,
      );
    }
    const r2 = HAND_PROPORTION_HISTORY.round2;
    assert.ok(report.metrics.handAspectWH < r2.handAspectWH, '手整体宽高比应严格窄于 1f93360');
    assert.ok(report.metrics.fingerAspect > r2.fingerAspect, '单指长宽比应严格长细于 1f93360');
    assert.ok(report.metrics.fingerGapRatio > r2.fingerGapRatio, '指缝间隙应严格大于 1f93360');
    assert.ok(report.metrics.wristToPalm < r2.wristToPalm, '腕宽/掌宽应严格细于 1f93360');

    // 验证左手手背朝外（拇指在右侧，与参考照同侧不镜像）且五片甲零旋转正面平铺
    for (let i = 0; i < 5; i++) {
      assert.equal(tips[i][2], 0, `第 ${i} 片甲旋转角应为 0（正面平铺无倾角）`);
      if (i > 0) assert.ok(tips[i][0] > tips[i - 1][0], '五指应从左至右依次排布：小指→无名指→中指→食指→拇指');
    }
    assert.ok(tips[4][0] > 0 && tips[4][1] > tips[3][1], '拇指须位于照片同侧（右侧下方）、不镜像');

    const detail = (shape, raw = false) =>
      evaluate(`(${measureHandPixels})(${viewScale * 1.1}, '${shape}', ${raw})`);
    const initial = await detail('oval', true);
    const samples = [
      ['首单本甲', initial, true],
      ['长杏仁甲 1.05×', report, false],
      ['短椭圆', await detail('oval'), false],
      ['长杏仁', await detail('almond'), false],
      ['长棺材', await detail('coffin'), false],
    ];
    const fingerNames = ['小指', '无名指', '中指', '食指', '拇指'];
    const detailBox = layout(FALLBACK_DETAIL);
    for (const [label, sample, isRaw] of samples) {
      const { shafts, nails: nailStats, bounds, pinkyToRing, thumbMetrics, thumbProfile, fingers } = sample;
      const lengths = [...fingers.map(f => f.totalLen), thumbProfile.length];
      t.diagnostic(`${label} 指长(小/无名/中/食/拇) ${lengths.map(v => v.toFixed(1)).join('/')} px，小指/无名指 ${pinkyToRing.toFixed(3)}`);
      assert.ok(lengths.slice(1).every(len => lengths[0] < len), label + ' 小指应为五指最短');
      assert.ok(pinkyToRing >= 0.72 && pinkyToRing <= 0.80, label + ' 小指/无名指 ' + pinkyToRing);

      // 每根手指轴线与竖轴夹角 ≤ 2°（含近节、远节与整体轴）
      for (const [i, shaft] of shafts.entries()) {
        const name = label + fingerNames[i];
        const { angle, proximal, distal, bend, drift, turns } = shaft;
        t.diagnostic(`${name} 轴角=${angle.toFixed(2)}° 近/远节=${proximal.toFixed(2)}°/${distal.toFixed(2)}° 夹角=${bend.toFixed(2)}° 两侧转角=${turns.map(v => v.toFixed(2)).join('/')}°`);
        assert.ok(Math.abs(angle) <= 2, `${name} 整指轴线偏离竖轴 ${angle.toFixed(2)}° > 2°`);
        assert.ok(Math.abs(proximal) <= 2, `${name} 近节轴线偏离竖轴 ${proximal.toFixed(2)}° > 2°`);
        assert.ok(Math.abs(distal) <= 2, `${name} 远节轴线偏离竖轴 ${distal.toFixed(2)}° > 2°`);
        assert.ok(bend <= 4, name + ' 近远节夹角过大');
        assert.ok(drift <= 1.5, name + ' 中线偏离拟合轴 ' + drift + ' px');
        assert.ok(turns.every(v => v <= 12), name + ' 轮廓有折角');
      }

      // 每片甲的甲轴与竖轴夹角 ≤ 2°、甲上下边缘与水平线夹角 ≤ 1°、五甲宽高比风格一致
      for (const [i, ns] of nailStats.entries()) {
        const name = label + fingerNames[i] + '甲';
        t.diagnostic(`${name} 甲轴=${ns.axisDeg.toFixed(2)}° 上缘=${ns.topEdgeDeg.toFixed(2)}° 下缘=${ns.bottomEdgeDeg.toFixed(2)}° 宽高比=${ns.aspectWH.toFixed(3)}`);
        assert.ok(Math.abs(ns.axisDeg) <= 2, `${name} 甲轴偏离竖轴 ${ns.axisDeg.toFixed(2)}° > 2°`);
        assert.ok(Math.abs(ns.bottomEdgeDeg) <= 1, `${name} 甲下缘偏离水平 ${ns.bottomEdgeDeg.toFixed(2)}° > 1°`);
        if (!isRaw) {
          assert.ok(Math.abs(ns.topEdgeDeg) <= 1, `${name} 甲上缘偏离水平 ${ns.topEdgeDeg.toFixed(2)}° > 1°`);
        }
      }
      if (!isRaw) {
        const avgAspect = nailStats.reduce((s, n) => s + n.aspectWH, 0) / nailStats.length;
        for (const [i, ns] of nailStats.entries()) {
          const relDiff = Math.abs(ns.aspectWH - avgAspect) / avgAspect;
          assert.ok(relDiff <= 0.06, `${label}${fingerNames[i]}甲宽高比 ${ns.aspectWH} 偏离均值 ${avgAspect.toFixed(3)} 超过 6%`);
        }
      }

      // 实测渲染手模外接框落在详情页中央走廊内，不遮左右栏、顶部条与工具栏
      const handLeftPx = detailBox.hx + bounds.minX * detailBox.scale;
      const handRightPx = detailBox.hx + bounds.maxX * detailBox.scale;
      const handTopPx = detailBox.y + bounds.minY * detailBox.scale;
      const handBotPx = detailBox.y + bounds.maxY * detailBox.scale;
      const subBottom = detailBox.subbar.length ? detailBox.subbar[0].y + detailBox.subbar[0].h : detailBox.workTop;
      const toolTop = Math.min(...detailBox.tools.map(tb => tb.y));
      assert.ok(handLeftPx >= detailBox.handLeft, `${label} 手部左缘 ${handLeftPx.toFixed(1)} 遮挡左侧栏 ${detailBox.handLeft}`);
      assert.ok(handRightPx <= detailBox.handRight, `${label} 手部右缘 ${handRightPx.toFixed(1)} 遮挡右侧栏 ${detailBox.handRight}`);
      assert.ok(handTopPx >= subBottom, `${label} 手部顶缘 ${handTopPx.toFixed(1)} 遮挡上方栏 ${subBottom}`);
      assert.ok(handBotPx <= detailBox.action.y && handBotPx <= toolTop, `${label} 手部底缘 ${handBotPx.toFixed(1)} 遮挡操作条/工具栏`);

      for (const [key, spec] of Object.entries(THUMB_PROPORTION_TARGETS)) {
        const actual = thumbMetrics[key];
        t.diagnostic(`${label} ${spec.label}=${actual.toFixed(3)} [${spec.min}, ${spec.max}]`);
        assert.ok(actual >= spec.min && actual <= spec.max, `${label} ${spec.label}=${actual}，${spec.reason}`);
      }
    }
  });

  // 回到 DPR=2 (360×780) 验证三档圆钻像素比例、多色圆钻/爱心钻落钻 ΔE≤8 及不规则本甲渲染差异
  await send('Emulation.setDeviceMetricsOverride', { width: 360, height: 780, deviceScaleFactor: 2, mobile: true });
  await t.test('施华洛世奇圆钻大/中/小三档真实渲染像素半径比例 1.6:1.2:1 (±8%)', async () => {
    const radii = await evaluate('(' + measureGemRadii + ')()');
    const rMS = radii.M / radii.S;
    const rLS = radii.L / radii.S;
    t.diagnostic(`实测圆钻像素半径 S=${radii.S.toFixed(2)} M=${radii.M.toFixed(2)} L=${radii.L.toFixed(2)} (M/S=${rMS.toFixed(3)}, L/S=${rLS.toFixed(3)})`);
    assert.ok(Math.abs(rMS - 1.2) / 1.2 <= 0.08, '实测中/小圆钻半径比超容差: ' + rMS);
    assert.ok(Math.abs(rLS - 1.6) / 1.6 <= 0.08, '实测大/小圆钻半径比超容差: ' + rLS);
  });

  await t.test('圆钻与爱心钻全部 8 色落钻像素 ΔE ≤ 8，且切换颜色确实改变落钻色', async () => {
    const gemResults = await evaluate('(' + measurePlacedGemColors + ')()');
    assert.equal(gemResults.length, gemColors.length * 2);
    for (const shape of ['round', 'heart']) {
      const group = gemResults.filter(r => r.shape === shape);
      assert.ok(group.length >= 6, `${shape} 可选颜色数应 ≥ 6`);
      const maxDe = Math.max(...group.map(r => r.deltaE));
      t.diagnostic(`${shape} 落钻 ${group.length} 色最大 ΔE=${maxDe.toFixed(2)}`);
      for (const r of group) {
        assert.ok(r.deltaE <= MAX_DELTA_E, `${r.shape}[${r.colorIndex} ${r.name}] ΔE=${r.deltaE} > ${MAX_DELTA_E}`);
      }
      // 切换不同颜色（如极光白 vs 玫红钻 vs 海洋蓝）落钻像素应显著不同
      const rgb0 = group[0].rgb, rgb2 = group[2].rgb, rgb7 = group[7].rgb;
      assert.ok(Math.hypot(rgb0[0] - rgb2[0], rgb0[1] - rgb2[1], rgb0[2] - rgb2[2]) > 40, `${shape} 切换钻色应改变落钻颜色`);
      assert.ok(Math.hypot(rgb2[0] - rgb7[0], rgb2[1] - rgb7[1], rgb2[2] - rgb7[2]) > 60, `${shape} 切换钻色应改变落钻颜色`);
    }
  });

  await t.test('本甲初始不规则（长短不一与缺口）渲染与剪磨平整态存在显著像素差异', async () => {
    const diff = await evaluate('(' + measureIrregularVsSmooth + ')()');
    t.diagnostic(`不规则本甲 vs 剪磨平整差异像素=${diff.diffPixels} (${(diff.diffRatio * 100).toFixed(2)}%)`);
    assert.ok(diff.diffPixels >= 800, '本甲初始不规则渲染差异像素过小，肉眼难以一眼看出需要修');
  });

  async function open(path, detail, screenshot) {
    const url = origin + path;
    await send('Page.navigate', { url });
    const ready = detail ? 'window.ticketReady' : 'labels.has("点色板试色 · ' + inks[0][0] + '")';
    await t.test(path, async () => {
      await waitFor(() => evaluate('location.href === ' + JSON.stringify(url) + ' && window.labels && ' + ready));
      assert.equal(await evaluate('document.title'), '急速美甲室');
      const labels = await evaluate('[...labels]');
      assert.equal(labels.includes('急速美甲室'), !detail);
      assert.equal(labels.includes('接单'), detail);
      if (screenshot) {
        await waitFor(() => evaluate("document.fonts.check('32px GameFont') && document.fonts.size > 0"));
        const { data } = await send('Page.captureScreenshot', { format: 'png' });
        writeFileSync(new URL(screenshot + '.png', output), Buffer.from(data, 'base64'));
        if (!detail) {
          const fv = feedLayout(FALLBACK_FEED);
          await checkFrame(screenshot, ['急速美甲室', '点色板试色 · ' + inks[0][0], '选色勾'], checkSpec(fv.swatches[0]), bottleSpecs(fv.swatches, 0));
        }
      }
    });
  }

  async function tap({ x, y, w, h }) {
    const point = { x: (x + w / 2) / 2, y: (y + h / 2) / 2 };
    await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
    await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  }

  async function drag(p0, p1) {
    const a = { x: p0.x / 2, y: p0.y / 2 };
    const m = { x: (p0.x + p1.x) / 4, y: (p0.y + p1.y) / 4 };
    const b = { x: p1.x / 2, y: p1.y / 2 };
    await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [a] });
    await send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [m] });
    await send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [b] });
    await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  }

  await open('/', false, 'feed');
  const feedView = feedLayout(FALLBACK_FEED);
  await tap(feedView.swatches[8]);
  await waitFor(() => evaluate('labels.has("点色板试色 · ' + inks[8][0] + '")'));
  await open('/nail/#detail', true);
  await open('/nail/?scene=detail', true);

  await t.test('从 /nail/ 触屏完整通完五关（含照灯硬规则、款式条、三形制三尺寸钻色与猫眼磁铁实拖）', async () => {
    const b = layout(FALLBACK_DETAIL);
    for (const [index, level] of levels.entries()) {
      if (index) await tap(b.action);
      await waitFor(() => evaluate('labels.has("第 ' + (index + 1) + ' 关")'));
      await evaluate('labels.clear()');
      for (let k = 0; k < level.targetOrders; k++) {
        await tap(b.action); // 接单
        if (!index && !k) {
          await tap(b.ticket);
          await checkFrame('展开订单与工具选中', ['点指甲剪修齐本甲', inks[0][0], '指甲剪']);
          await tap(b.ticket);
        }
        // 逐指修剪 → 逐指打磨 → 甲油胶黏合 → 贴建构甲片 → UV 烤灯固化
        await tap(b.tools[0]);
        for (let ni = 0; ni < 5; ni++) {
          const prof = makeRawProfile(index, k, ni);
          for (let r = 0; r < prof.trimNeed; r++) await tap(b.nails[ni]);
        }
        await tap(b.tools[1]);
        for (let ni = 0; ni < 5; ni++) {
          const prof = makeRawProfile(index, k, ni);
          for (let r = 0; r < prof.fileNeed; r++) await tap(b.nails[ni]);
        }
        for (const ti of [2, 3, 5]) await tap(b.tools[ti]);
        const order = makeOrder(level, k, 0);
        for (const [i, goal] of order.entries()) {
          if (!index && !k && !i) {
            await tap(b.colors[7]);
            await waitFor(() => evaluate('labels.has("' + inks[7][0] + ' · 点对应指甲上色")'));
          }
          await tap(b.colors[goal.color]);
          if (!index && !k && !i) {
            await checkFrame('选色', [inks[goal.color][0] + ' · 点对应指甲上色', '选色勾'], checkSpec(b.colors[goal.color]), bottleSpecs(b.colors, goal.color));
          }
          await tap(b.nails[i]);
        }
        // 猫眼磁铁实拖（第 5 关）
        if (order.some(n => n.style === 'cateye')) {
          await tap(b.tools[4]); // 选磁铁工具
          for (const [i, goal] of order.entries()) {
            if (goal.style !== 'cateye') continue;
            const nb = b.nails[i];
            const cx = nb.x + nb.w / 2;
            const cy = nb.y + nb.h * goal.targetPos;
            const worldAngle = goal.targetAngle + tips[i][2];
            await drag(
              { x: cx - Math.cos(worldAngle) * 20, y: cy - Math.sin(worldAngle) * 20 },
              { x: cx + Math.cos(worldAngle) * 20, y: cy + Math.sin(worldAngle) * 20 },
            );
          }
        }
        // 涂色后 UV 烘干
        await tap(b.tools[5]);

        // 款式图案层（若有）+ UV 烘干
        if (order.some(n => artStyles.includes(n.style))) {
          for (const [i, goal] of order.entries()) {
            const si = artStyles.indexOf(goal.style);
            if (si < 0) continue;
            await tap(b.subbar[si]);
            await tap(b.nails[i]);
          }
          await tap(b.tools[5]);
        }

        // 钻饰层（若有）：先选形制 → 再选颜色 → 再选尺寸 + UV 烘干
        if (order.some(n => n.accessory)) {
          let curGemColor = 0;
          for (const [i, goal] of order.entries()) {
            if (!goal.accessory) continue;
            await tap(b.accessories[ornaments.indexOf(goal.accessory.shape)]);
            if (goal.accessory.shape !== 'bow') {
              const wantColor = goal.accessory.gemColor;
              if (curGemColor !== wantColor) {
                const curPage = curGemColor >= 4 ? 4 : 0;
                const wantPage = wantColor >= 4 ? 4 : 0;
                if (curPage !== wantPage) {
                  await tap(b.gemColorBtn);
                  curGemColor = (curGemColor + 4) % 8;
                }
                if (curGemColor !== wantColor) {
                  await tap(b.subbar[wantColor - wantPage]);
                  curGemColor = wantColor;
                }
              }
              await tap(b.gemSizes[gemSizes.indexOf(goal.accessory.size)]);
            }
            await tap(b.nails[i]);
          }
          await tap(b.tools[5]);
        }

        if (!index && !k) await checkFrame('交付', ['交付  5/5']);
        if (index === 4 && k === 0) {
          // 顺手保存第 5 关猫眼混搭满配交付前截图以便肉眼复核
          const { data } = await send('Page.captureScreenshot', { format: 'png' });
          writeFileSync(new URL('level5-cateye.png', output), Buffer.from(data, 'base64'));
        }
        await tap(b.action);
      }
      await waitFor(() => evaluate('labels.has("本关完成")'));
    }
    await waitFor(() => evaluate('labels.has("全通关 · 从头开始")'));
    await checkFrame('结算', ['本关完成', '重玩本关', '全通关 · 从头开始']);
  });

  // 验证原生宿主标识仍锁定 Feed 初始场景且响应切页事件
  const { identifier } = await send('Page.addScriptToEvaluateOnNewDocument', { source: 'window.GameGlobal = window' });
  await open('/?scene=detail#detail', false);
  await send('Page.removeScriptToEvaluateOnNewDocument', { identifier });
  await send('Page.addScriptToEvaluateOnNewDocument', {
    source: 'window.tt = { onGameContainerEvent(name, callback) { window.sceneChange = callback } }',
  });
  await open('/nail/?scene=detail#detail', false);
  await evaluate('sceneChange({scene: "detail"})');
  await waitFor(() => evaluate('labels.has("接单")'));
});

async function waitFor(check) {
  const deadline = Date.now() + 5000;
  while (!await check()) {
    if (Date.now() > deadline) assert.fail('等待场景绘制超时');
    await new Promise(resolve => setTimeout(resolve, 50));
  }
}
