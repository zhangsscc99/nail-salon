import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { safeBox } from '../safe-box.js';
import { layout } from '../detail/layout.js';
import { createScene as feed, feedLayout } from '../scenes/feed.js';
import { createScene as detail } from '../scenes/detail.js';
import { inside } from '../tap.js';
import { tips, inks } from '../studio.js';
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

test('五甲命中实际甲心，甲油瓶数等于颜色库，所有热区至少 88×88，互不重叠且不越 safeArea', () => {
  for (const width of [440, 468, 520, 583.9, 670, 720]) {
    for (const height of [880, 974, 1050, 1250, 1420]) {
      const safe = { left: 0, top: 100, right: width, bottom: height + 100 };
      const b = layout(safe);
      assert.equal(b.nails.length, 5);
      assert.equal(b.colors.length, inks.length);
      tips.forEach(([x, y], i) => assert.ok(inside({ x: b.hx + b.scale * x, y: b.y + b.scale * y }, b.nails[i])));
      // 重玩只在结算时可见，此时底部工具栏已隐藏。
      assert.ok(b.retry.w >= 88 && b.retry.h >= 88 && !overlaps(b.retry, b.action));
      assert.ok(b.retry.x >= safe.left && b.retry.x + b.retry.w <= safe.right &&
        b.retry.y >= safe.top && b.retry.y + b.retry.h <= safe.bottom);
      // 显式校验甲油瓶热区：每瓶 ≥88×88、靠右双列、互不重叠且都在 safeArea 内
      b.colors.forEach((bottleBox, i) => {
        assert.ok(bottleBox.w >= 88 && bottleBox.h >= 88, '瓶子热区不足 88×88');
        assert.ok(bottleBox.x >= safe.left - 1e-6 && bottleBox.x + bottleBox.w <= safe.right + 1e-6 &&
          bottleBox.y >= safe.top - 1e-6 && bottleBox.y + bottleBox.h <= safe.bottom + 1e-6, '瓶子越界 safeArea');
        assert.ok(bottleBox.x >= b.hx, '色板应靠右排列');
        b.colors.slice(i + 1).forEach(other => assert.ok(!overlaps(bottleBox, other), '瓶子热区重叠'));
      });
      const boxes = [b.ticket, b.action, ...b.colors, ...b.accessories, ...b.tools, ...b.nails];
      boxes.forEach((a, i) => {
        assert.ok(a.w >= 88 && a.h >= 88);
        assert.ok(a.x >= -1e-6 && a.x + a.w <= width + 1e-6 && a.y >= safe.top && a.y + a.h <= safe.bottom);
        boxes.slice(i + 1).forEach(r => assert.ok(!overlaps(a, r), JSON.stringify({ width, height, a, r })));
      });
    }
  }
});

test('详情页点击某瓶后该瓶为选中态且上一瓶取消，可连续切换全部 9 瓶', () => {
  const host = app(), b = layout(box), scene = detail();
  scene.mount(host);
  const g = host.store.game;
  // 进入上色阶段
  touch(scene, point(b.action));
  for (const tool of b.tools.slice(0, 4)) touch(scene, point(tool));
  assert.equal(g.stage, 'paint');
  assert.equal(g.selected, null);
  let prev = null;
  for (let i = 0; i < inks.length; i++) {
    touch(scene, point(b.colors[i]));
    assert.equal(g.selected, i, `点击第 ${i} 瓶后应为选中态`);
    if (prev !== null) {
      assert.notEqual(g.selected, prev, `上一瓶 ${prev} 应取消选中`);
    }
    for (let j = 0; j < inks.length; j++) {
      assert.equal(g.selected === j, j === i);
    }
    prev = i;
  }
  assert.equal(g.errors, 0);
  scene.unmount();
});

test('Feed 全部甲油瓶热区 ≥88×88、互不重叠且在安全区内，重排后仍可单击切换选中态', () => {
  const host = app(), scene = feed();
  scene.mount(host);
  for (const width of [440, 520, 583.9, 664]) {
    host.box = { ...box, right: box.left + width };
    scene.onLayout();
    const view = feedLayout(host.box);
    assert.equal(view.swatches.length, inks.length);
    view.swatches.forEach((r, i) => {
      assert.ok(r.w >= 88 && r.h >= 88);
      assert.ok(r.x >= host.box.left - 1e-6 && r.x + r.w <= host.box.right + 1e-6 &&
        r.y >= host.box.top - 1e-6 && r.y + r.h <= host.box.bottom + 1e-6);
      view.swatches.slice(i + 1).forEach(other => assert.ok(!overlaps(r, other)));
      const prev = (i + 1) % inks.length;
      for (const dx of [0.5, r.w - 0.5]) for (const dy of [0.5, r.h - 0.5]) {
        host.store.tint = prev;
        touch(scene, { x: r.x + dx, y: r.y + dy });
        assert.equal(host.store.tint, i);
        assert.notEqual(host.store.tint, prev);
      }
    });
  }
  scene.unmount();
});

test('Feed 只接单击试色，拖回、长按、取消和切页残留都不触发', () => {
  const host = app(), scene = feed();
  scene.mount(host);
  const view = feedLayout(host.box);
  const targetIdx = inks.length - 1;
  const p = point(view.swatches[targetIdx]);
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
  assert.equal(host.store.tint, targetIdx);
  assert.equal(host.store.game, undefined);
  scene.unmount();
  const next = detail();
  next.mount(host);
  assert.equal(host.store.game.order[0].color, targetIdx);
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
