import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { layout } from '../detail/layout.js';
import { levels, makeOrder, ornaments } from '../salon.js';
import { chrome } from '../qa/chrome.js';

const output = new URL('../.douyin-interact-bridge-cli/acceptance/browser/', import.meta.url);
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

// 360×780 @2x 正好是 720×1560 设计画布。用同尺寸纯背景排除渐变和装饰点。
async function foreground() {
  const canvas = document.querySelector('canvas');
  const { width, height } = canvas;
  const bg = canvas.cloneNode();
  const { background } = await import('./studio.js');
  background(bg.getContext('2d'), { canvas: bg, applyDesignTransform() {} });
  const pixels = c => c.getContext('2d').getImageData(0, 0, width, height).data;
  const actual = pixels(canvas), base = pixels(bg);
  let count = 0;
  for (let i = 0; i < actual.length; i += 4) {
    if (actual[i + 3] && (Math.abs(actual[i] - base[i]) > 16 ||
      Math.abs(actual[i + 1] - base[i + 1]) > 16 || Math.abs(actual[i + 2] - base[i + 2]) > 16)) count++;
  }
  return count / (width * height);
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
  async function open(path, detail, screenshot) {
    const url = origin + path;
    await send('Page.navigate', { url });
    const ready = detail ? 'window.ticketReady' : 'labels.has("点色板试色 · 莓红")';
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
        const ratio = await evaluate('(' + foreground + ')()');
        t.diagnostic(screenshot + ' 前景像素 ' + (100 * ratio).toFixed(2) + '%');
        assert.ok(ratio > 0.05);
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
  await tap({ x: 368, y: 1072, w: 104, h: 96 });
  await waitFor(() => evaluate('labels.has("点色板试色 · 薄荷")'));
  await open('/nail/#detail', true);
  await open('/nail/?scene=detail', true);
  await t.test('从 /nail/ 直接触屏接单并通关', async () => {
    const b = layout({ left: 56, top: 196, right: 576, bottom: 1170 });
    for (const [index, level] of levels.entries()) {
      if (index) await tap(b.action);
      await waitFor(() => evaluate('labels.has("第 ' + (index + 1) + ' 关")'));
      await evaluate('labels.clear()');
      for (let k = 0; k < level.targetOrders; k++) {
        await tap(b.action);
        for (const tool of b.tools.slice(0, 4)) await tap(tool);
        const order = makeOrder(level, k);
        for (const [i, goal] of order.entries()) {
          await tap(b.colors[goal.color]);
          await tap(b.nails[i]);
        }
        for (const [i, goal] of order.entries()) {
          if (!goal.accessory) continue;
          await tap(b.accessories[ornaments.indexOf(goal.accessory)]);
          await tap(b.nails[i]);
        }
        await tap(b.tools[4]);
        await tap(b.action);
      }
      await waitFor(() => evaluate('labels.has("本关完成")'));
    }
    await waitFor(() => evaluate('labels.has("全通关 · 从头开始")'));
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
