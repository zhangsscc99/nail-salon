import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { layout } from '../detail/layout.js';
import { feedLayout } from '../scenes/feed.js';
import { levels, makeOrder, ornaments } from '../salon.js';
import { inks, bottleCorePoint, bottleCheckPoint } from '../studio.js';
import { measureFrame } from '../qa/visual.js';
import { chrome } from '../qa/chrome.js';

const FALLBACK_BOX = { left: 56, top: 196, right: 576, bottom: 1170 };
// CIE76 ΔE 阈值：8.0（远小于 9 色库最小色差 21.11，同时兼容瓶身轻微玻璃折射与 8-bit 合成）
const MAX_DELTA_E = 8.0;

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

// 记录实际绘制的文字，能检测详情启动前是否闪过 Feed。等订单入场动画完成再截图。
function observeDrawing() {
  window.labels = new Set();
  const draw = CanvasRenderingContext2D.prototype.fillText;
  CanvasRenderingContext2D.prototype.fillText = function (text, ...args) {
    labels.add(text);
    if (text.startsWith('订单 ') && this.getTransform().a === 1) window.ticketReady = true;
    return draw.call(this, text, ...args);
  };
}

test('手机浏览器直达详情，默认 Feed，容器保留场景控制权', { timeout: 60000 }, async t => {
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
    const stats = await evaluate('(' + measureFrame + ')(' + JSON.stringify(selected) + ',' + JSON.stringify(bottles) + ')');
    const { foreground, background, mean, dark, ratios, colorErrors } = stats;
    const min = Math.min(...ratios.map(r => r.ratio));
    const maxDe = colorErrors.length ? Math.max(...colorErrors.map(e => e.deltaE)) : 0;
    const deNote = colorErrors.length ? ` 最大瓶色ΔE=${maxDe.toFixed(2)}` : '';
    t.diagnostic(`${name} 背景 L=${background.toFixed(4)} 整帧 L=${mean.toFixed(4)} 暗像素 ${(100 * dark).toFixed(2)}% 最低对比度 ${min.toFixed(2)}:1${deNote}`);
    assert.ok(foreground > 0.05, name + ' 前景不足');
    assert.ok(background > 0.85 && mean > 0.85, name + ' 亮度不足');
    // 限制所有暗像素之和，任一暗块必然也不超过整幅画面的 5%。
    assert.ok(dark <= 0.05, name + ' 暗像素过多');
    for (const text of expected) assert.ok(ratios.some(r => r.text === text), '缺少采样 ' + text);
    for (const { text, ratio } of ratios) assert.ok(ratio >= 4.5, name + '「' + text + '」对比度 ' + ratio);
    for (const e of colorErrors) {
      assert.ok(e.deltaE < MAX_DELTA_E, `${name} 甲油瓶[${e.index} ${e.name}] 渲染色 rgb(${e.rendered}) 与库色 ${e.hex} 的 ΔE=${e.deltaE.toFixed(2)} >= ${MAX_DELTA_E}`);
    }
  }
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
      if (detail) {
        for (const label of ['第 1 关', '指甲剪', 'UV 烤灯', '订单 1    ·    点开看细节']) assert.ok(labels.includes(label), label);
      }
      if (screenshot) {
        await waitFor(() => evaluate("document.fonts.check('32px GameFont') && document.fonts.size > 0"));
        const { data } = await send('Page.captureScreenshot', { format: 'png' });
        writeFileSync(new URL(screenshot + '.png', output), Buffer.from(data, 'base64'));
        if (detail) {
          const b = layout(FALLBACK_BOX);
          await checkFrame(screenshot, ['接单', '第 1 关', '指甲剪', 'UV 烤灯'], null, bottleSpecs(b.colors, -1));
        } else {
          const fv = feedLayout(FALLBACK_BOX);
          await checkFrame(screenshot, ['急速美甲室', '点色板试色 · ' + inks[0][0], '选色勾'], checkSpec(fv.swatches[0]), bottleSpecs(fv.swatches, 0));
        }
      }
    });
  }
  async function tap({ x, y, w, h }) {
    // CDP 触点使用 CSS 像素。
    const point = { x: (x + w / 2) / 2, y: (y + h / 2) / 2 };
    await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
    await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  }
  await open('/?scene=detail', true, 'detail');
  await open('/', false, 'feed');
  const feedView = feedLayout(FALLBACK_BOX);
  await tap(feedView.swatches[8]);
  await waitFor(() => evaluate('labels.has("点色板试色 · ' + inks[8][0] + '")'));
  await open('/nail/#detail', true);
  await open('/nail/?scene=detail', true);
  await t.test('从 /nail/ 直接触屏接单并通关', async () => {
    const b = layout(FALLBACK_BOX);
    for (const [index, level] of levels.entries()) {
      if (index) await tap(b.action);
      await waitFor(() => evaluate('labels.has("第 ' + (index + 1) + ' 关")'));
      await evaluate('labels.clear()');
      for (let k = 0; k < level.targetOrders; k++) {
        await tap(b.action);
        if (!index && !k) {
          await tap(b.ticket);
          await checkFrame('展开订单与工具选中', ['点指甲剪修甲', inks[0][0], '指甲剪']);
          await tap(b.ticket);
        }
        for (const tool of b.tools.slice(0, 4)) await tap(tool);
        const order = makeOrder(level, k);
        for (const [i, goal] of order.entries()) {
          if (!index && !k && !i) {
            // 先点另一瓶（珊瑚粉），再切换到目标瓶（薄荷绿），验证切换选瓶
            await tap(b.colors[7]);
            await waitFor(() => evaluate('labels.has("' + inks[7][0] + ' · 点对应指甲上色")'));
          }
          await tap(b.colors[goal.color]);
          if (!index && !k && !i) {
            await checkFrame('选色', [inks[goal.color][0] + ' · 点对应指甲上色', '选色勾'], checkSpec(b.colors[goal.color]), bottleSpecs(b.colors, goal.color));
          }
          await tap(b.nails[i]);
        }
        for (const [i, goal] of order.entries()) {
          if (!goal.accessory) continue;
          await tap(b.accessories[ornaments.indexOf(goal.accessory)]);
          await tap(b.nails[i]);
        }
        await tap(b.tools[4]);
        if (!index && !k) await checkFrame('交付', ['交付  5/5']);
        await tap(b.action);
      }
      await waitFor(() => evaluate('labels.has("本关完成")'));
    }
    await waitFor(() => evaluate('labels.has("全通关 · 从头开始")'));
    await checkFrame('结算', ['本关完成', '重玩本关', '全通关 · 从头开始']);
  });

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
  const deadline = Date.now() + 4000;
  while (!await check()) {
    if (Date.now() > deadline) assert.fail('等待场景绘制超时');
    await new Promise(resolve => setTimeout(resolve, 50));
  }
}
