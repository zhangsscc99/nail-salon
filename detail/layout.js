import { center } from '../tap.js';
import { tips, inks } from '../studio.js';

// All coordinates use the same 720-wide design space as the host pointer adapter.
export function layout(box) {
  if (!box) return null;
  const w = box.right - box.left;
  const h = Math.min(1320, box.bottom - box.top);
  if (w < 440 || h < 880) return null;
  const x = box.left + w / 2;
  const top = (box.top + box.bottom - h) / 2;
  const bottom = top + h;
  const workTop = top + Math.min(296, Math.max(224, h * 0.258));
  const workBottom = bottom - 208;
  const workH = workBottom - workTop;
  const cy = (workTop + workBottom) / 2;

  // 右侧双列甲油瓶色板（与颜色库数量保持一致；9 瓶排为内列 4 瓶居中 + 外列 5 瓶）
  const count = inks.length;
  const outerCount = Math.ceil(count / 2);
  const innerCount = count - outerCount;
  const colW = Math.min(92, Math.max(88, Math.floor((w - 340) / 2)));
  const rowH = Math.max(88, Math.min(102, workH / outerCount));
  const rightColX = box.right - colW / 2;
  const innerColX = box.right - colW * 1.5;
  const gridTop = cy - (rowH * outerCount) / 2;
  const innerOffset = (outerCount - innerCount) / 2;
  const colors = Array.from({ length: count }, (_, i) => {
    const outer = i >= innerCount;
    const cx = outer ? rightColX : innerColX;
    const row = outer ? (i - innerCount) : (i + innerOffset);
    return center(cx, gridTop + (row + 0.5) * rowH, colW, rowH);
  });

  // 左侧配饰栏（3 枚）
  const accW = 88;
  const accStep = Math.max(88, Math.min(118, workH / 3));
  const accessories = Array.from({ length: 3 }, (_, i) => center(box.left + accW / 2, cy + (i - 1) * accStep, accW, 88));

  // 中央手模区（严格位于左侧配饰栏与右侧双列甲油瓶之间，不压手掌与工具栏）
  const handLeft = box.left + accW;
  const handRight = box.right - colW * 2;
  const handW = handRight - handLeft;
  const hx = (handLeft + handRight) / 2;
  const scale = Math.max(0.58, Math.min((handW - 10) / 332, (workH - 12) / 536, 1.15));
  const midOff = tips[2][1] * scale;
  const minHy = workTop + 88 - midOff - 2;
  const idealHy = cy - 216 * scale;
  const maxHy = workBottom - 492 * scale;
  const y = Math.max(minHy, Math.min(idealHy, Math.max(minHy, maxHy)));

  // 五片甲 88×88 命中区：均包裹对应甲心、互不重叠且留在手模走廊内
  const ty = tips.map(t => y + t[1] * scale);
  const tx = tips.map(t => hx + t[0] * scale);
  const midBot = Math.max(
    workTop + 88,
    Math.min(ty[4] - 88 - 0.5, ty[3] - 0.5, ty[2] + Math.max(2, Math.min(20, (ty[3] - ty[2]) * 0.45)))
  );
  const midBox = { x: Math.max(handLeft, Math.min(handRight - 88, tx[2] - 44)), y: midBot - 88, w: 88, h: 88 };
  const band1Top = midBot;
  const band1Bot = band1Top + 88;
  const idxBox = { x: Math.max(handLeft, Math.min(hx - 88, tx[1] - 44)), y: band1Top, w: 88, h: 88 };
  const rngBox = { x: Math.min(handRight - 88, Math.max(hx, tx[3] - 44)), y: band1Top, w: 88, h: 88 };
  const pnkBox = { x: Math.min(handRight - 88, Math.max(hx, tx[4] - 44)), y: Math.max(band1Bot, Math.min(workBottom - 88, ty[4] - 44)), w: 88, h: 88 };
  const thmBox = { x: Math.max(handLeft, Math.min(hx - 88, tx[0] - 44)), y: Math.max(band1Bot, Math.min(workBottom - 88, ty[0] - 44)), w: 88, h: 88 };
  const nails = [thmBox, idxBox, midBox, rngBox, pnkBox];

  return {
    x, hx, y, cy, scale, w, h, top, nails,
    tools: Array.from({ length: 5 }, (_, i) => center(x + (i - 2) * w / 5, bottom - 55, w / 5, 110)),
    colors, accessories,
    ticket: { x: box.left, y: top + 77, w, h: workTop - top - 82 },
    retry: center(x, bottom - 65, 300, 90),
    action: center(x, bottom - 160, Math.min(440, w), 92),
  };
}
