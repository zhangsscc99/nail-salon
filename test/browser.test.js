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
import { measureHandPixels } from '../qa/hand-metrics.js';
import { references } from '../qa/measure-refs.js';
import { dimensions, targets, overlap, photos } from '../qa/hand-reference.js';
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
  window.runtimeErrors = [];
  const error = console.error;
  console.error = (...args) => { runtimeErrors.push(args.join(' ')); error(...args); };
  addEventListener('error', e => runtimeErrors.push(e.message));
  addEventListener('unhandledrejection', e => runtimeErrors.push(String(e.reason)));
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
    // 肤色和阴影随手的占屏面积变化，独立保留背景、文字和暗像素限制。
    assert.ok(background > 0.85 && mean > 0.82, name + ' 亮度不足');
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

  await t.test('390×844 DPR2 逐指测量三阶段、四道指缝及五甲轮廓', async () => {
    await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    const url = origin + '/?scene=detail';
    await send('Page.navigate', { url });
    await waitFor(() => evaluate('location.href === ' + JSON.stringify(url) + ' && window.ticketReady'));
    const viewScale = await evaluate('Math.min(document.querySelector("canvas").width / 720, document.querySelector("canvas").height / 1560)');
    const box = layout(FALLBACK_DETAIL);
    const available = box.workBottom - box.handTop;
    const measure = (shape, prep, index = 0, order = 0, trimDone = 0) =>
      evaluate(`(${measureHandPixels})(${viewScale * box.scale}, '${shape}', ${prep}, ${index}, ${order}, ${trimDone})`);

    for (const [i, [x, , angle]] of tips.entries()) {
      assert.equal(angle, 0, '正视甲片无旋转');
      if (i) assert.ok(x > tips[i - 1][0], '手背朝外，指序从小指到右侧拇指');
    }
    assert.ok(tips[4][1] > tips[3][1] && tips[4][0] > 0, '拇指在右下方');
    const initial = await measure('oval', 0);
    const cut = await measure('oval', 1);
    const built = await measure('oval', 3);
    const longRaw = await measure('coffin', 0, 4);
    const halfCut = await measure('coffin', 0, 4, 0, 1);
    for (const i of tips.keys()) {
      if (makeRawProfile(4, 0, i).trimNeed !== 2) continue;
      const height = halfCut.nails[i].height;
      assert.ok(cut.nails[i].height < height && height < longRaw.nails[i].height, '第一剪保留待剪长度');
    }
    const samples = [
      ['首单本甲', initial, 0], ['剪后', cut, 1], ['磨后', await measure('oval', 2), 2],
      ['首单建构', built, 3], ['长杏仁', await measure('almond', 3), 3],
      ['超长杏仁', await measure('coffin', 3), 3],
    ];
    const refs = await references(evaluate);
    const fullTargets = targets(refs);
    const skinTargets = targets(refs, true);
    writeFileSync(new URL('masks.json', output), JSON.stringify({ samples }));
    // 每笔订单会轮换原始长度、斜度，长短不能靠固定首单排列凑出。
    for (const [index, level] of levels.entries()) {
      for (let order = index ? 0 : 1; order < level.targetOrders; order++) {
        samples.push([`第${index + 1}关第${order + 1}单`, await measure(level.shape, 0, index, order), 0]);
      }
    }
    for (const [label, sample, prep] of samples) {
      const { fingers, nails, gaps, bounds, handH } = sample;
      // 参考照戴的是延长甲。本甲各阶段只对照皮肤比例，实际甲片仍计入轮廓交并比。
      const short = prep < 3;
      const { ratios } = dimensions(sample, short);
      const target = short ? skinTargets : fullTargets;
      for (const [key, value] of Object.entries(target)) {
        // 照片小指外展、拇指侧弯，会增加投影总宽。直立图单独约束高宽。
        if (key === '整手高/宽') continue;
        assert.ok(Math.abs(ratios[key] / value - 1) <= 0.10, label + ' ' + key + ' ' + ratios[key] + ' 参考 ' + value);
      }
      assert.ok(handH / sample.handW > 1.70 && handH / sample.handW < 1.96, label + ' 整手高宽');
      const scores = refs.map((ref, i) => {
        const { iou } = overlap(ref, sample);
        assert.ok(iou >= 0.80, label + ' ' + photos[i].name + ' IoU=' + iou);
        return iou.toFixed(4);
      });
      t.diagnostic(label + ' IoU ' + scores.join(' / '));
      const widths = fingers.map(f => f.shaft.width);
      const skin = fingers.map(f => f.skinLen);
      const coverage = handH / viewScale / available;
      const summary = values => values.map(v => v.toFixed(2)).join('/');
      t.diagnostic(`${label} 指身 ${summary(fingers.map(f => f.skinAspect))} 甲长宽比 ${summary(nails.map(n => n.height / n.width))} 缝宽比 ${summary(gaps.map(g => g.ratio))} 腕掌比 ${ratios['腕宽/掌宽'].toFixed(2)} 占高 ${(coverage * 100).toFixed(1)}%`);
      assert.ok(skin[4] < skin[0] && skin[0] < Math.min(skin[1], skin[3]), label + ' 拇指和小指分层');
      assert.ok(skin[2] > Math.max(skin[1], skin[3]) && Math.abs(skin[1] - skin[3]) < widths[2] / 2, label + ' 中指最高，两侧相近');
      assert.ok(widths[0] < widths[1] && widths[4] > widths[3], label + ' 小指较细，拇指较宽');
      assert.ok(ratios['掌长/掌宽'] >= 1.05 && ratios['掌长/掌宽'] <= 1.25, label + ' 掌长宽比');
      assert.equal(gaps.length, 4);
      for (const gap of gaps) {
        assert.ok(gap.ratio > 0.08 && gap.ratio < 0.52 && gap.baseRatio < gap.ratio, label + ' 缝向根部收拢');
      }
      for (const [i, f] of fingers.entries()) {
        const name = label + ['小指', '无名指', '中指', '食指', '拇指'][i];
        assert.ok(f.tip < f.web && f.web < sample.wrist, name + ' 甲尖、指根、手腕顺序');
        const [min, max] = [[3.6, 4.5], [4.4, 5.4], [4.8, 5.7], [4.1, 5.1], [2.1, 2.8]][i];
        assert.ok(f.skinAspect >= min && f.skinAspect <= max, name + ' 去甲指身比例 ' + f.skinAspect);
        const { angle, distal, proximal, bend, drift, turns } = f.shaft;
        // 分节测量，防止弯曲的手指两端偏移互相抵消。
        for (const v of [angle, distal, proximal]) assert.ok(Math.abs(v) <= 2, name + ' 指轴偏竖直 ' + v);
        assert.ok(bend <= 4 && drift <= 1.5 && turns.every(v => v <= 12), name + ' 指身弯折');
        const n = nails[i];
        assert.ok(Math.abs(n.axisDeg) <= 2, name + ' 甲轴偏竖直 ' + n.axisDeg);
        assert.ok(Math.abs(n.topEdgeDeg) <= 1 && Math.abs(n.bottomEdgeDeg) <= 1,
          name + ' 上下缘水平偏角 ' + n.topEdgeDeg + '/' + n.bottomEdgeDeg);
        // 边缘只容许 1 个物理像素的栅格误差；杏仁甲的上 10% 收至约半宽，排除平头与针尖。
        assert.ok(n.notch <= 1, name + ' 甲尖有凹口 ' + n.notch);
        if (prep === 0 || prep === 3) {
          assert.ok(n.tipFraction < cut.nails[i].tipFraction, name + ' 甲尖应比短甲收束');
          const ratio = n.height / n.width;
          const [low, high] = prep === 0 ? [1.7, 2.5] : [2.35, 3.15];
          assert.ok(ratio >= low && ratio <= high, name + ' 甲长宽比 ' + ratio);
          assert.ok(n.tipFraction >= 0.32 && n.tipFraction <= 0.68, name + ' 甲尖未自然收束');
        }
        if (prep === 0) assert.ok(n.height > cut.nails[i].height, name + ' 修剪应变短');
        if (prep === 1 || prep === 2) {
          assert.ok(n.height / n.width >= 1.35 && n.height / n.width <= 1.65, name + ' 短甲保留甲床');
          assert.equal(n.height, cut.nails[i].height, name + ' 打磨保持短甲');
        }
        if (prep === 3) {
          assert.ok(n.height > cut.nails[i].height * 1.6, name + ' 建构应明显加长');
          assert.ok(n.width / f.padWidth >= 0.66 && n.width / f.padWidth <= 0.82, name + ' 两侧须留皮肤边');
        }
      }
      const aspects = nails.map(n => n.height / n.width);
      const mean = aspects.reduce((a, b) => a + b) / aspects.length;
      if (prep === 0) {
        assert.ok(Math.max(...aspects) - Math.min(...aspects) > 0.2, label + ' 原生甲应有可辨识长度差');
      } else {
        assert.ok(aspects.every(v => Math.abs(v / mean - 1) <= 0.06), label + ' 修整后比例应一致');
      }
      // 沿用细腕和掌缘平滑度要求。虎口须独立下沉到掌侧。
      assert.ok(ratios['腕宽/掌宽'] >= 0.65 && ratios['腕宽/掌宽'] <= 0.80, label + ' 腕掌比');
      assert.ok(sample.thumbBaseCurvatureMaxDeg <= 12, label + ' 拇指根部折角');
      assert.ok(fingers[4].web > fingers[3].web + widths[3], label + ' 虎口与指蹼混在一起');
      assert.ok(coverage >= 0.82 && coverage <= 0.98, label + ' 手部占高');
      assert.ok(box.hx + bounds.minX * box.scale >= box.handLeft && box.hx + bounds.maxX * box.scale <= box.handRight, label + ' 遮挡侧栏');
      assert.ok(box.y + bounds.minY * box.scale >= box.handTop && box.y + bounds.maxY * box.scale <= box.workBottom, label + ' 遮挡款式条、操作条或工具栏');
    }
    assert.deepEqual(await evaluate('runtimeErrors'), []);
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

  await t.test('本甲初始参差（长短不一与弧度差）渲染与剪磨平整态存在显著像素差异', async () => {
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
        async function firstHand(stage) {
          if (index || k) return;
          await evaluate('new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve(true))))');
          const { data } = await send('Page.captureScreenshot', { format: 'jpeg', quality: 95 });
          const shots = new URL('../.douyin-interact-bridge-cli/hand-shots/', import.meta.url);
          mkdirSync(shots, { recursive: true });
          writeFileSync(new URL(stage + '.jpg', shots), Buffer.from(data, 'base64'));
        }
        await firstHand('raw');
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
        await firstHand('cut');
        await tap(b.tools[1]);
        for (let ni = 0; ni < 5; ni++) {
          const prof = makeRawProfile(index, k, ni);
          for (let r = 0; r < prof.fileNeed; r++) await tap(b.nails[ni]);
        }
        for (const ti of [2, 3, 5]) await tap(b.tools[ti]);
        await firstHand('built');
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

        await firstHand('sage');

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
