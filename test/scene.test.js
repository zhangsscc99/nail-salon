import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { safeBox } from '../safe-box.js';
import { layout } from '../detail/layout.js';
import { createScene as feed, feedLayout } from '../scenes/feed.js';
import { createScene as detail } from '../scenes/detail.js';
import { inside } from '../tap.js';
import { tips, nailScales, inks, gemSizes, silhouetteOpenPath } from '../studio.js';
import { tools, ornaments, artStyles } from '../salon.js';

const DETAIL_BOX = { left: 12, top: 108, right: 708, bottom: 1524 };
const FEED_BOX = { left: 56, top: 196, right: 576, bottom: 1170 };

function app(box = DETAIL_BOX) { return { box, store: { tint: 0 }, invalidate() {}, vibrate() {} }; }
function point(r) { return { x: r.x + r.w / 2, y: r.y + r.h / 2 }; }
function touch(scene, p, ms = 100, move) {
  const id = { pointerId: 7, timeStamp: 100 };
  scene.onPointer('pointerdown', p, id);
  if (move) scene.onPointer('pointermove', move, { ...id, timeStamp: 110 });
  scene.onPointer('pointerup', p, { ...id, timeStamp: 100 + ms });
}
function dragTouch(scene, p0, p1) {
  const id = { pointerId: 9, timeStamp: 200 };
  scene.onPointer('pointerdown', p0, id);
  scene.onPointer('pointermove', { x: (p0.x + p1.x) / 2, y: (p0.y + p1.y) / 2 }, { ...id, timeStamp: 240 });
  scene.onPointer('pointerup', p1, { ...id, timeStamp: 300 });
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
  assert.equal(safeBox(FEED_BOX, [FEED_BOX]), null);
});

test('版式四区硬断言：右瓶左钻贴边 ≤8px、手中心偏移 ≤2%、6 工具压底、全部热区 ≥88×88 且互不重叠', () => {
  // 1. 真实详情安全区与常见竖屏安全区校验四区位置关系
  for (const safe of [
    DETAIL_BOX,
    { left: 0, top: 100, right: 720, bottom: 1520 },
    { left: 20, top: 140, right: 700, bottom: 1490 },
    { left: 24, top: 120, right: 696, bottom: 1460 },
  ]) {
    const b = layout(safe);
    assert.ok(b);
    assert.equal(b.colors.length, inks.length);
    assert.equal(b.accessories.length, ornaments.length);
    assert.equal(b.gemSizes.length, gemSizes.length);
    assert.equal(b.tools.length, tools.length);
    assert.equal(b.nails.length, 5);
    assert.equal(b.subbar.length, artStyles.length);

    // 第二轮放大两侧栏量化断言（改造前 92/720 = 12.78%，改造后应明显提升且与手部零重叠）
    if (safe.right - safe.left >= 670) {
      const prevRatio = 92 / 720;
      const rightRatio = b.colors[0].w / 720;
      const leftRatio = b.accessories[0].w / 720;
      assert.ok(rightRatio > prevRatio + 0.025, `右侧甲油瓶栏占屏宽比例未显著提升: ${(rightRatio * 100).toFixed(2)}%`);
      assert.ok(leftRatio > prevRatio + 0.025, `左侧钻饰栏占屏宽比例未显著提升: ${(leftRatio * 100).toFixed(2)}%`);
      assert.ok(b.accessories[2].y < b.gemColorBtn.y && b.gemColorBtn.y < b.gemSizes[0].y, '左侧栏应按形制→颜色→尺寸排布');
    }

    // 左右两列外沿贴 safeArea 边缘（≤ 8px）
    const rightOuter = Math.max(...b.colors.map(r => r.x + r.w));
    const leftOuter = Math.min(...[...b.accessories, ...b.gemSizes, b.gemColorBtn].map(r => r.x));
    assert.ok(safe.right - rightOuter <= 8, '右侧甲油瓶应紧贴安全区右边缘');
    assert.ok(leftOuter - safe.left <= 8, '左侧钻饰栏应紧贴安全区左边缘');
    assert.ok(Math.max(...[...b.accessories, ...b.gemSizes, b.gemColorBtn].map(r => r.x + r.w)) <= b.handLeft + 1e-6, '左侧栏不得侵入中央手部走廊');
    assert.ok(Math.min(...b.colors.map(r => r.x)) >= b.handRight - 1e-6, '右侧栏不得侵入中央手部走廊');

    // 手中心与屏幕/安全区中线偏移 ≤ 2%
    const centerLine = (safe.left + safe.right) / 2;
    assert.ok(Math.abs(b.hx - centerLine) / 720 <= 0.02, '手中心偏移超过 2%');

    // 工具栏整条压在底部安全区内
    for (const tb of b.tools) {
      assert.ok(Math.abs(tb.y + tb.h - safe.bottom) <= 8, '工具栏应贴底部安全区');
      assert.ok(tb.x >= safe.left - 1e-6 && tb.x + tb.w <= safe.right + 1e-6);
    }

    // 五甲热区包裹实际甲心，且手部轮廓与甲面不被左右栏及工具栏遮挡
    let minSx = Infinity, maxSx = -Infinity, minSy = Infinity, maxSy = -Infinity;
    let cur = null;
    silhouetteOpenPath({
      beginPath() {},
      moveTo(x, y) { cur = [x, y]; minSx = Math.min(minSx, x); maxSx = Math.max(maxSx, x); minSy = Math.min(minSy, y); maxSy = Math.max(maxSy, y); },
      bezierCurveTo(x1, y1, x2, y2, x, y) {
        const [x0, y0] = cur;
        for (let k = 1; k <= 20; k++) {
          const u = k / 20, v = 1 - u;
          const px = v ** 3 * x0 + 3 * v * v * u * x1 + 3 * v * u * u * x2 + u ** 3 * x;
          const py = v ** 3 * y0 + 3 * v * v * u * y1 + 3 * v * u * u * y2 + u ** 3 * y;
          minSx = Math.min(minSx, px); maxSx = Math.max(maxSx, px);
          minSy = Math.min(minSy, py); maxSy = Math.max(maxSy, py);
        }
        cur = [x, y];
      },
    });
    assert.ok(b.hx + b.scale * minSx >= b.handLeft - 1e-6, '手模左侧不得遮挡左侧钻饰栏');
    assert.ok(b.hx + b.scale * maxSx <= b.handRight + 1e-6, '手模右侧不得遮挡右侧甲油瓶栏');
    assert.ok(b.y + b.scaleY * maxSy <= Math.min(...b.tools.map(t => t.y)) + 1e-6, '手模腕部不得遮挡底部工具栏');

    tips.forEach(([x, y, a], i) => {
      assert.equal(a, 0, '每片甲旋转角必须为 0（正面平铺）');
      const p = { x: b.hx + b.scale * x, y: b.y + b.scaleY * y };
      assert.ok(inside(p, b.nails[i]));
      assert.ok(p.x > b.handLeft && p.x < b.handRight, '甲面不得被左右侧栏遮挡');
    });
  }

  // 2. 全尺寸压力矩阵校验所有热区 ≥ 88×88、互不重叠、不出 safeArea
  for (const width of [440, 520, 522, 584, 670, 696, 720]) {
    for (const height of [880, 916, 970, 1050, 1250, 1306, 1416]) {
      const safe = { left: 0, top: 100, right: width, bottom: height + 100 };
      const b = layout(safe);
      // 甲尖、中指到腕底、最外侧小指与拇指都在手区。窄屏不单独拉长纵轴。
      assert.equal(b.scaleY, b.scale);
      assert.ok(b.y - 76 * b.scale >= b.handTop && b.y + 496 * b.scale <= b.workBottom);
      assert.ok(b.hx - 147 * b.scale >= b.handLeft && b.hx + 152 * b.scale <= b.handRight);
      const heightUse = 571 * b.scale / (b.workBottom - b.handTop);
      const widthUse = 297 * b.scale / (b.handRight - b.handLeft);
      assert.ok(Math.max(widthUse, heightUse) >= 0.89, '至少一边贴近手区边界');
      assert.equal(b.nails.length, 5);
      assert.equal(b.colors.length, inks.length);
      assert.equal(b.tools.length, 6);
      tips.forEach(([x, y], i) => assert.ok(inside({ x: b.hx + b.scale * x, y: b.y + b.scaleY * y }, b.nails[i])));
      const boxes = [
        b.ticket, b.action, ...b.colors, ...b.accessories, ...b.gemSizes,
        ...(b.gemColorBtn ? [b.gemColorBtn] : []), ...b.subbar, ...b.tools, ...b.nails,
      ];
      boxes.forEach((a, i) => {
        assert.ok(a.w >= 88 - 1e-6 && a.h >= 88 - 1e-6, JSON.stringify({ width, height, a }));
        assert.ok(a.x >= safe.left - 1e-6 && a.x + a.w <= safe.right + 1e-6 &&
          a.y >= safe.top - 1e-6 && a.y + a.h <= safe.bottom + 1e-6, JSON.stringify({ width, height, a }));
        boxes.slice(i + 1).forEach(r => assert.ok(!overlaps(a, r), JSON.stringify({ width, height, a, r })));
      });
    }
  }
});

test('首单五甲尖端、甲心和甲根均能独立修剪，靠近相邻热区也不串指', () => {
  for (const dy of [-32, 0, 23]) {
    const host = app(), b = layout(host.box), scene = detail();
    scene.mount(host);
    const g = host.store.game;
    touch(scene, point(b.action));
    touch(scene, point(b.tools[0]));
    for (const [i, [x, y]] of tips.entries()) {
      touch(scene, { x: b.hx + b.scale * x, y: b.y + b.scaleY * (y + dy * nailScales[i]) });
      assert.equal(g.nails[i].trimDone, 1, '甲片 ' + i + ' 纵向位置 ' + dy);
      assert.equal(g.errors, 0);
    }
    assert.equal(g.stage, 'file');
    scene.unmount();
  }
});

test('详情页点击某瓶后该瓶为选中态且上一瓶取消，可连续切换全部 9 瓶', () => {
  const host = app(DETAIL_BOX), b = layout(DETAIL_BOX), scene = detail();
  scene.mount(host);
  const g = host.store.game;
  touch(scene, point(b.action));
  // 剪 → 磨 → 甲油胶黏合 → 贴建构甲片 → 烤灯固化
  touch(scene, point(b.tools[0]));
  g.nails.forEach((n, i) => { for (let k = 0; k < n.trimNeed; k++) touch(scene, point(b.nails[i])); });
  touch(scene, point(b.tools[1]));
  g.nails.forEach((n, i) => { for (let k = 0; k < n.fileNeed; k++) touch(scene, point(b.nails[i])); });
  for (const idx of [2, 3, 5]) touch(scene, point(b.tools[idx]));
  assert.equal(g.stage, 'paint');
  let prev = null;
  for (let i = 0; i < inks.length; i++) {
    touch(scene, point(b.colors[i]));
    assert.equal(g.selected, i);
    if (prev !== null) assert.notEqual(g.selected, prev);
    prev = i;
  }
  assert.equal(g.errors, 0);
  scene.unmount();
});

test('Feed 全部甲油瓶热区 ≥88×88、互不重叠且在安全区内，只接单击试色并透传到详情首单', () => {
  const host = app(FEED_BOX), scene = feed();
  scene.mount(host);
  const view = feedLayout(host.box);
  assert.equal(view.swatches.length, inks.length);
  view.swatches.forEach((r, i) => {
    assert.ok(r.w >= 88 && r.h >= 88);
    assert.ok(r.x >= host.box.left - 1e-6 && r.x + r.w <= host.box.right + 1e-6 &&
      r.y >= host.box.top - 1e-6 && r.y + r.h <= host.box.bottom + 1e-6);
    view.swatches.slice(i + 1).forEach(other => assert.ok(!overlaps(r, other)));
  });

  const targetIdx = inks.length - 1;
  const p = point(view.swatches[targetIdx]);
  touch(scene, p, 800); // 长按无效
  touch(scene, p, 100, { x: p.x, y: p.y - 55 }); // 拖动无效
  assert.equal(host.store.tint, 0);
  touch(scene, p);
  assert.equal(host.store.tint, targetIdx);
  assert.equal(host.store.game, undefined);
  scene.unmount();

  host.box = DETAIL_BOX;
  const next = detail();
  next.mount(host);
  assert.equal(host.store.game.order[0].color, targetIdx);
});

test('真实场景热区通完五关（含照灯硬规则、款式条、三形制三尺寸多钻色与猫眼磁铁拖动）', () => {
  const host = app(DETAIL_BOX), b = layout(DETAIL_BOX);
  let scene = detail();
  scene.mount(host);
  const tap = r => { touch(scene, point(r)); scene.update(0.4); };
  const g = host.store.game;

  for (let level = 0; level < 5; level++) {
    assert.equal(g.index, level);
    for (let k = 0; k < g.level.targetOrders; k++) {
      tap(b.ticket);
      tap(b.action); // 接单
      // 逐指修剪 → 逐指打磨 → 甲油胶黏合 → 贴建构甲片 → UV 固化
      tap(b.tools[0]);
      g.nails.forEach((n, i) => { for (let r = 0; r < n.trimNeed; r++) tap(b.nails[i]); });
      tap(b.tools[1]);
      g.nails.forEach((n, i) => { for (let r = 0; r < n.fileNeed; r++) tap(b.nails[i]); });
      for (const idx of [2, 3, 5]) tap(b.tools[idx]);
      // 上色
      g.order.forEach((n, i) => { tap(b.colors[n.color]); tap(b.nails[i]); });
      // 若含猫眼：点磁铁工具并在对应指甲上拖动拉出合规光带
      if (g.stage === 'magnet') {
        tap(b.tools[4]);
        g.order.forEach((n, i) => {
          if (n.style !== 'cateye') return;
          const nb = b.nails[i];
          const cy = nb.y + nb.h * n.targetPos;
          const cx = nb.x + nb.w / 2;
          const worldAngle = n.targetAngle + tips[i][2];
          dragTouch(
            scene,
            { x: cx - Math.cos(worldAngle) * 20, y: cy - Math.sin(worldAngle) * 20 },
            { x: cx + Math.cos(worldAngle) * 20, y: cy + Math.sin(worldAngle) * 20 },
          );
          scene.update(0.4);
        });
      }
      // 涂色后照灯
      tap(b.tools[5]);
      // 模拟切页后回到详情仍保留进度
      scene.unmount();
      scene = detail();
      scene.mount(host);

      // 图案层（若有）+ 照灯
      if (g.stage === 'art') {
        g.order.forEach((n, i) => {
          const si = artStyles.indexOf(n.style);
          if (si >= 0) { tap(b.subbar[si]); tap(b.nails[i]); }
        });
        tap(b.tools[5]);
      }
      // 钻饰层（若有）：先选形制 → 再选颜色 → 再选尺寸 + 照灯
      if (g.stage === 'decorate') {
        g.order.forEach((n, i) => {
          if (!n.accessory) return;
          tap(b.accessories[ornaments.indexOf(n.accessory.shape)]);
          if (n.accessory.shape !== 'bow') {
            while (g.gemColor !== n.accessory.gemColor) {
              const page = g.gemColor >= 4 ? 4 : 0;
              if (n.accessory.gemColor >= page && n.accessory.gemColor < page + 4) {
                tap(b.subbar[n.accessory.gemColor - page]);
              } else {
                tap(b.gemColorBtn);
              }
            }
            tap(b.gemSizes[gemSizes.indexOf(n.accessory.size)]);
          }
          tap(b.nails[i]);
        });
        tap(b.tools[5]);
      }
      assert.equal(g.stage, 'deliver');
      assert.equal(g.uvCures, g.coatLayers);
      tap(b.action);
      assert.equal(g.completed, k + 1);
    }
    assert.equal(g.stage, 'won');
    assert.equal(g.errors, 0);
    tap(b.action);
  }
  assert.equal(g.index, 0);
});

test('离线业务入口、独立分包、禁用自由输入与无 emoji 标题', () => {
  const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
  assert.equal(JSON.parse(read(['openplay', 'json'].join('.'))).detailEntry, 'scenes/detail.js');
  assert.match(read('main.js'), /import\('\.\/scenes\/detail.js'\)/);
  assert.doesNotMatch(read('scenes/feed.js'), /salon\.js|detail\.js|\.game\b/);
  for (const path of ['index.html', 'main.js', 'scenes/feed.js', 'scenes/detail.js', 'salon.js', 'studio.js', 'detail/layout.js', 'detail/instruments.js', 'tap.js', 'safe-box.js']) {
    const src = read(path);
    assert.doesNotMatch(src, /https?:\/\/|<input|<textarea|showKeyboard|contenteditable|prompt\(|fetch\(/i);
    assert.doesNotMatch(src, /🐴/);
  }
});
