// Generate CLI cases outside the project so JSON fixtures never enter the mobile package.
// All locations refer to the simulator canvas, not the surrounding desktop window.
import { writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const out = mkdtempSync(join(tmpdir(), 'salon-actions-'));
function tap(name, x, y, [left, top, width, height, min_fraction], scene = 'detail') {
  const h = scene === 'detail' ? 844 : 761;
  return {
    name, scene, canvas_point: { x: x / 390, y: y / h }, gesture: { type: 'tap' },
    expect: { region_change: { x: left / 390, y: top / h, width: width / 390, height: height / h, min_fraction } },
  };
}
function save(file, steps) {
  const cases = steps.map((s, i) => ({ ...s, id: file + '-' + i }));
  writeFileSync(join(out, file + '.json'), JSON.stringify({ steps: cases }));
}
const start = tap('接单', 188, 737, [85, 719, 210, 34, 0.3]);
const prep = ['修剪', '打磨', '建构', '甲油胶'].map((s, i) =>
  tap(s, 62 + 63 * i, 793, [39 + 63 * i, 772, 45, 45, 0.22]));
const paint = tap('选择莓红', 322, 364, [301, 342, 43, 43, 0.065]);
const fingers = [[96, 523], [129, 392], [188, 358], [247, 388], [280, 461]];
const nails = fingers.map(([x, y], i) => tap('上色' + (i + 1), x, y, [x - 9, y - 11, 18, 22, 0.32]));
const uv = tap('烤灯', 314, 793, [87, 718, 200, 34, 0.3]);
const ticket = tap('展开订单', 190, 209, [57, 238, 257, 30, 0.14]);
const fold = tap('收起订单', 190, 209, [57, 238, 257, 30, 0.14]);
const feed = tap('点薄荷试色', 227, 596, [160, 240, 20, 24, 0.5], 'feed');
const ret = tap('回到试色换莓红', 70, 596, [160, 240, 20, 24, 0.5], 'feed-return');
const wrong = tap('跳步提示', 251, 793, [96, 725, 178, 24, 0.05]);
save('atelier', [start, ...prep, paint, ...nails, uv]);
save('scenes', [feed, ticket, fold, start, wrong, ...prep, ret]);
console.log(out);
