import test from 'node:test';
import assert from 'node:assert/strict';
import { thumbBasePath } from '../studio.js';

// 三次 Bézier 端点有向曲率，u、v 是按绘制顺序相邻的两条控制边。
const edge = ([x, y], [a, b]) => [a - x, b - y];
const cross = ([x, y], [a, b]) => x * b - y * a;

test('拇指基部与掌缘的切线同向、曲率连续', () => {
  const curves = [];
  thumbBasePath({
    moveTo() {},
    bezierCurveTo(x1, y1, x2, y2, x, y) {
      curves.push([[x1, y1], [x2, y2], [x, y]]);
    },
  });
  assert.equal(curves.length, 2);
  const [[a, b, join], [c, d]] = curves;
  const incoming = edge(b, join);
  const outgoing = edge(join, c);
  assert.ok(incoming[0] * outgoing[0] + incoming[1] * outgoing[1] > 0);
  assert.ok(Math.abs(cross(incoming, outgoing)) < 1e-9, '接点切线有折角');
  const before = 2 * cross(edge(a, b), incoming) / (3 * Math.hypot(...incoming) ** 3);
  const after = 2 * cross(outgoing, edge(c, d)) / (3 * Math.hypot(...outgoing) ** 3);
  assert.ok(Math.abs(before - after) < 1e-9, `曲率跳变 ${before} → ${after}`);
});
