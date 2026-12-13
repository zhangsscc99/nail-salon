import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { safeBox } from '../safe-box.js';
import { layout } from '../detail/layout.js';
import { createScene as feed } from '../scenes/feed.js';
import { createScene as detail } from '../scenes/detail.js';
import { inside } from '../tap.js';
import { tips } from '../studio.js';
import { ornaments } from '../salon.js';

const box = { left: 56, top: 196, right: 576, bottom: 1170 };
function app() { return { box, store: { tint: 0 }, invalidate() {}, vibrate() {} }; }
function point(r) { return { x: r.x + r.w / 2, y: r.y + r.h / 2 }; }
function touch(scene, p, ms = 100, move) {
  const id = { pointerId: 7, timeStamp: 100 };
  scene.onPointer('pointerdown', p, id);
  if (move) scene.onPointer('pointermove', move, { ...id, timeStamp: 110 });
  scene.onPointer('pointerup', p, { ...id, timeStamp: 100 + ms });
}
function overlaps(a, b) {
  return Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > 1e-7 &&
    Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > 1e-7;
}

test('宿主安全区减去避让区，排不下时暂停', () => {
  const safe = { left: 20, top: 100, right: 700, bottom: 1440 };
  const b = safeBox(safe, [{ left: 560, top: 680, right: 710, bottom: 1430 },
    { left: 10, top: 1400, right: 710, bottom: 1440 }]);
  assert.deepEqual(b, { ...safe, right: 560, bottom: 1400 });
  assert.equal(safeBox(box, [box]), null);
});

test('五甲命中实际甲心，所有热区至少 88×88，互不重叠且不越 safeArea', () => {
  for (const width of [440, 468, 520, 583.9, 670, 720]) {
    for (const height of [880, 974, 1050, 1250, 1420]) {
      const safe = { left: 0, top: 100, right: width, bottom: height + 100 };
      const b = layout(safe);
      assert.equal(b.nails.length, 5);
      tips.forEach(([x, y], i) => assert.ok(inside({ x: b.x + b.scale * x, y: b.y + b.scale * y }, b.nails[i])));
      // 重玩只在结算时可见，此时底部工具栏已隐藏。
      assert.ok(b.retry.w >= 88 && b.retry.h >= 88 && !overlaps(b.retry, b.action));
      assert.ok(b.retry.x >= safe.left && b.retry.x + b.retry.w <= safe.right &&
        b.retry.y >= safe.top && b.retry.y + b.retry.h <= safe.bottom);
      const boxes = [b.ticket, b.action, ...b.colors, ...b.accessories, ...b.tools, ...b.nails];
      boxes.forEach((a, i) => {
        assert.ok(a.w >= 88 && a.h >= 88);
        assert.ok(a.x >= -1e-6 && a.x + a.w <= width + 1e-6 && a.y >= safe.top && a.y + a.h <= safe.bottom);
        boxes.slice(i + 1).forEach(r => assert.ok(!overlaps(a, r), JSON.stringify({ width, height, a, r })));
      });
    }
  }
});

test('Feed 五枚色板的 88×88 热区都在安全区内，重排后仍可单击', () => {
  const host = app(), scene = feed();
  scene.mount(host);
  for (const width of [440, 520, 583.9, 664]) {
    host.box = { ...box, right: box.left + width };
    scene.onLayout();
    for (let i = 0; i < 5; i++) {
      const cx = box.left + width / 2 + (i - 2) * Math.min(108, width / 5);
      const cy = box.bottom - 50;
      assert.ok(cx - 44 >= box.left && cx + 44 <= host.box.right && cy - 44 >= box.top && cy + 44 <= box.bottom);
      for (const dx of [-44, 43.999]) for (const dy of [-44, 43.999]) {
        host.store.tint = (i + 1) % 5;
        touch(scene, { x: cx + dx, y: cy + dy });
        assert.equal(host.store.tint, i);
      }
    }
  }
  scene.unmount();
});

test('Feed 只接单击试色，拖回、长按、取消和切页残留都不触发', () => {
  const host = app(), scene = feed();
  scene.mount(host);
  const p = { x: 524, y: box.bottom - 50 };
  touch(scene, p, 800);
  touch(scene, p, 100, { x: p.x, y: p.y - 55 });
  const event = { pointerId: 3, timeStamp: 0 };
  for (const cancel of [() => scene.onPointer('pointercancel', p, event), scene.cancelPress, scene.onLayout]) {
    scene.onPointer('pointerdown', p, event);
    cancel();
    scene.onPointer('pointerup', p, event);
  }
  assert.equal(host.store.tint, 0);
  touch(scene, p);
  assert.equal(host.store.tint, 4);
  assert.equal(host.store.game, undefined);
  scene.unmount();
  const next = detail();
  next.mount(host);
  assert.equal(host.store.game.order[0].color, 4);
});

test('真实场景热区从冷启动连续单击通五关，切页保留进度，结算重开', () => {
  const host = app(), b = layout(box);
  let scene = detail();
  scene.mount(host);
  const tap = r => { touch(scene, point(r)); scene.update(0.55); };
  const g = host.store.game;
  for (let level = 0; level < 5; level++) {
    assert.equal(g.index, level);
    for (let k = 0; k < g.level.targetOrders; k++) {
      tap(b.ticket);
      tap(b.action);
      for (const r of b.tools.slice(0, 4)) tap(r);
      g.order.forEach((n, i) => { tap(b.colors[n.color]); tap(b.nails[i]); });
      scene.unmount();
      scene = detail();
      scene.mount(host);
      g.order.forEach((n, i) => {
        if (n.accessory) { tap(b.accessories[ornaments.indexOf(n.accessory)]); tap(b.nails[i]); }
      });
      tap(b.tools[4]);
      assert.equal(g.stage, 'deliver');
      tap(b.action);
      assert.equal(g.completed, k + 1);
    }
    assert.equal(g.stage, 'won');
    assert.equal(g.errors, 0);
    tap(b.action);
  }
  assert.equal(g.index, 0);
  tap(b.action);
  scene.update(121);
  assert.equal(g.stage, 'lost');
  tap(b.action);
  assert.equal(g.stage, 'accept');
});

test('离线业务入口、独立分包、禁用自由输入', () => {
  const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
  assert.equal(JSON.parse(read(['openplay', 'json'].join('.'))).detailEntry, 'scenes/detail.js');
  assert.match(read('main.js'), /import\('\.\/scenes\/detail.js'\)/);
  assert.doesNotMatch(read('scenes/feed.js'), /salon\.js|detail\.js|\.game\b/);
  for (const path of ['index.html', 'main.js', 'scenes/feed.js', 'scenes/detail.js', 'salon.js', 'studio.js', 'detail/layout.js', 'detail/instruments.js', 'tap.js', 'safe-box.js']) {
    assert.doesNotMatch(read(path), /https?:\/\/|<input|<textarea|showKeyboard|contenteditable|prompt\(|fetch\(/i);
  }
});
