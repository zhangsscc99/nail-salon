// Generate CLI simulator selftest actions outside the project so JSON fixtures never enter the mobile package.
// Coordinates match the actual douyin-interact-bridge-cli simulator safeArea on 390×844 (detail) and 390×761 (feed).
import { writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { safeBox } from '../safe-box.js';
import { layout } from '../detail/layout.js';
import { feedLayout } from '../scenes/feed.js';

const out = mkdtempSync(join(tmpdir(), 'salon-actions-'));

function simScale(scene) {
  const cw = 390, ch = scene === 'detail' ? 844 : 761;
  const scale = Math.min(cw / 720, ch / 1560);
  const ox = (cw - 720 * scale) / 2;
  const oy = (ch - 1560 * scale) / 2;
  return { cw, ch, scale, ox, oy };
}

function simRectToDesign(r, scene) {
  const { scale, ox, oy } = simScale(scene);
  return {
    left: (r.left - ox) / scale,
    top: (r.top - oy) / scale,
    right: (r.right - ox) / scale,
    bottom: (r.bottom - oy) / scale,
  };
}

function designToSim(x, y, scene) {
  const { cw, ch, scale, ox, oy } = simScale(scene);
  return { x: (x * scale + ox) / cw, y: (y * scale + oy) / ch };
}

function tapBox(name, box, region, min_fraction, scene = 'detail') {
  const cx = box.x + box.w / 2;
  const cy = box.y + box.h / 2;
  const pt = designToSim(cx, cy, scene);
  const r = region || box;
  const p0 = designToSim(r.x, r.y, scene);
  const p1 = designToSim(r.x + r.w, r.y + r.h, scene);
  return {
    name,
    scene,
    canvas_point: { x: pt.x, y: pt.y },
    gesture: { type: 'tap' },
    expect: {
      region_change: {
        x: Math.max(0, p0.x),
        y: Math.max(0, p0.y),
        width: Math.min(1 - Math.max(0, p0.x), Math.max(0.01, p1.x - p0.x)),
        height: Math.min(1 - Math.max(0, p0.y), Math.max(0.01, p1.y - p0.y)),
        min_fraction,
      },
    },
  };
}

function save(file, steps) {
  const cases = steps.map((s, i) => ({ ...s, id: file + '-' + i }));
  writeFileSync(join(out, file + '.json'), JSON.stringify({ steps: cases }));
}

// 模拟器实际下发的安全区（390×844 详情、390×761 Feed）
const simDetailBox = safeBox(simRectToDesign({ left: 30, top: 108, right: 346, bottom: 824 }, 'detail'), []);
const simFeedBox = safeBox(
  simRectToDesign({ left: 12, top: 116, right: 378, bottom: 620 }, 'feed'),
  [simRectToDesign({ left: 329, top: 356, right: 390, bottom: 658 }, 'feed')],
);

const b = layout(simDetailBox);
const fv = feedLayout(simFeedBox);

const feedHandRegion = { x: fv.x - 160 * fv.scale, y: fv.y - 20 * fv.scale, w: 320 * fv.scale, h: 320 * fv.scale };
const feedTap = tapBox('Feed点柠檬黄试色', fv.swatches[2], feedHandRegion, 0.01, 'feed');
const feedRet = tapBox('返回Feed换正红', fv.swatches[4], feedHandRegion, 0.01, 'feed-return');

const ticketOpen = tapBox('展开订单看细节', b.ticket, b.ticket, 0.004);
const ticketFold = tapBox('收起订单', b.ticket, b.ticket, 0.004);
const accept = tapBox('接单', b.action, b.action, 0.06);
const wrongSkip = tapBox('未修剪跳步提示', b.tools[2], b.action, 0.02);
const clipTool = tapBox('选指甲剪', b.tools[0], b.action, 0.02);
const clipNails = b.nails.map((nb, i) => tapBox('剪甲' + i, nb, nb, 0.005));
const fileTool = tapBox('选磨甲片', b.tools[1], b.action, 0.02);
const fileNails = b.nails.map((nb, i) => tapBox('磨甲' + i, nb, nb, 0.003));
const gel = tapBox('甲油胶黏合', b.tools[2], b.action, 0.02);
const build = tapBox('贴建构甲片', b.tools[3], b.action, 0.02);
const uvBond = tapBox('烤灯固化甲片', b.tools[5], b.action, 0.02);
const pickColor = tapBox('选目标色甲油瓶', b.colors[0], b.action, 0.01);

save('scenes', [feedTap, ticketOpen, ticketFold, accept, wrongSkip, clipTool, clipNails[0], clipNails[1], clipNails[2], feedRet]);
save('atelier', [accept, clipTool, ...clipNails, fileTool, fileNails[0], fileNails[1]]);
save('hand', [feedTap, accept, clipTool, ...clipNails, fileTool, fileNails[0], fileNails[1], feedRet]);
console.log(out);
