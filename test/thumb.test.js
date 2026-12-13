import test from 'node:test';
import assert from 'node:assert/strict';
import { thumbBasePath, silhouetteOpenPath } from '../studio.js';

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

// 直接按绘制顺序量整条开放路径，覆盖两侧、圆头、所有指蹼和两段掌缘。
// 最窄的蹼底半径为 2，按 0.35 个手模单位一条弦取点，避免在蹼底或圆头用扫描行丢掉近水平轮廓。
test('腕到腕的整条手部轮廓相邻弦转角 ≤12°，所有曲线接点同向相切', t => {
  let start, tangent, last, chord;
  let peak = 0, joinPeak = 0;
  function turn(u, v) {
    return Math.atan2(Math.abs(cross(u, v)), u[0] * v[0] + u[1] * v[1]) * 180 / Math.PI;
  }
  silhouetteOpenPath({
    beginPath() {},
    moveTo(x, y) {
      assert.equal(start, undefined, '手部轮廓中断');
      start = last = [x, y];
    },
    bezierCurveTo(x1, y1, x2, y2, x, y) {
      const a = [x1, y1], b = [x2, y2], end = [x, y];
      if (tangent) joinPeak = Math.max(joinPeak, turn(tangent, edge(start, a)));
      tangent = edge(b, end);
      // |B′| ≤ 3 × 最长控制边，细分步长至多 0.01。
      const longest = Math.max(...[edge(start, a), edge(a, b), tangent].map(v => Math.hypot(...v)));
      const steps = Math.ceil(300 * longest);
      for (let i = 1; i <= steps; i++) {
        const u = i / steps, v = 1 - u;
        const point = [0, 1].map(k => v ** 3 * start[k] + 3 * v * v * u * a[k] +
          3 * v * u * u * b[k] + u ** 3 * end[k]);
        const next = edge(last, point);
        if (Math.hypot(...next) < 0.35) continue;
        if (chord) peak = Math.max(peak, turn(chord, next));
        chord = next;
        last = point;
      }
      start = end;
    },
  });
  t.diagnostic(`轮廓最大弦转角 ${peak.toFixed(3)}°，接点最大切向差 ${joinPeak.toFixed(3)}°`);
  assert.ok(peak > 0 && peak <= 12);
  assert.ok(joinPeak < 1e-9);
});
