import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { layout } from '../detail/layout.js';
import { feedLayout } from '../scenes/feed.js';
import { levels, makeOrder, ornaments, artStyles } from '../salon.js';
import { inks, gemSizes, tips, bottleCorePoint, bottleCheckPoint } from '../studio.js';
import { measureFrame, measureGemRadii } from '../qa/visual.js';
import { HAND_PROPORTION_TARGETS, measureHandPixels } from '../qa/hand-metrics.js';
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
      // 四区版式位置断言：左右两列外沿距屏边 ≤ safeArea+8px、手中心与屏中线偏移 ≤2%、工具栏整条在底部安全区内、热区互不重叠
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

  // 竖屏 390×844 DPR=2 纤细美女手型五项比例硬断言（阈值来源详见 docs/HAND-PROPORTIONS.md）
  await t.test('竖屏 390×844 DPR=2 纤细手型五项几何比例断言（±10% 容差）', async () => {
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
        `${spec.label}(${key})=${actual} 超出基准 ${spec.target} ±10% [${spec.min}, ${spec.max}]；理由：${spec.reason}`,
      );
    }
  });

  // 回到 DPR=2 (360×780) 验证 Feed 截图与三档圆钻实测像素半径比例
  await send('Emulation.setDeviceMetricsOverride', { width: 360, height: 780, deviceScaleFactor: 2, mobile: true });
  await t.test('施华洛世奇圆钻大/中/小三档真实渲染像素半径比例 1.6:1.2:1 (±8%)', async () => {
    const radii = await evaluate('(' + measureGemRadii + ')()');
    const rMS = radii.M / radii.S;
    const rLS = radii.L / radii.S;
    t.diagnostic(`实测圆钻像素半径 S=${radii.S.toFixed(2)} M=${radii.M.toFixed(2)} L=${radii.L.toFixed(2)} (M/S=${rMS.toFixed(3)}, L/S=${rLS.toFixed(3)})`);
    assert.ok(Math.abs(rMS - 1.2) / 1.2 <= 0.08, '实测中/小圆钻半径比超容差: ' + rMS);
    assert.ok(Math.abs(rLS - 1.6) / 1.6 <= 0.08, '实测大/小圆钻半径比超容差: ' + rLS);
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
          await checkFrame('展开订单与工具选中', ['点指甲剪修甲', inks[0][0], '指甲剪']);
          await tap(b.ticket);
        }
        // clip -> file -> build -> gel -> uv(底胶烘干)
        for (const ti of [0, 1, 2, 3, 5]) await tap(b.tools[ti]);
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

        // 钻饰层（若有）+ UV 烘干
        if (order.some(n => n.accessory)) {
          let curGemColor = 0;
          for (const [i, goal] of order.entries()) {
            if (!goal.accessory) continue;
            await tap(b.accessories[ornaments.indexOf(goal.accessory.shape)]);
            if (goal.accessory.shape !== 'bow') {
              await tap(b.gemSizes[gemSizes.indexOf(goal.accessory.size)]);
              const wantColor = goal.accessory.gemColor;
              if (curGemColor !== wantColor) {
                const curPage = curGemColor >= 4 ? 4 : 0;
                const wantPage = wantColor >= 4 ? 4 : 0;
                if (curPage !== wantPage) {
                  // 切页：点左底换钻色直到跨页
                  while ((curGemColor >= 4 ? 4 : 0) !== wantPage) {
                    await tap(b.gemColorBtn);
                    curGemColor = (curGemColor + 1) % 8;
                  }
                }
                if (curGemColor !== wantColor) {
                  await tap(b.subbar[wantColor - wantPage]);
                  curGemColor = wantColor;
                }
              }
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
