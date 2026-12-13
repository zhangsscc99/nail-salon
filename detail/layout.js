import { center } from '../tap.js';
import { tips } from '../studio.js';

// All coordinates use the same 720-wide design space as the host pointer adapter.
export function layout(box) {
  if (!box) return null;
  const w = box.right - box.left;
  const h = Math.min(1320, box.bottom - box.top);
  if (w < 440 || h < 880) return null;
  const x = box.left + w / 2, top = (box.top + box.bottom - h) / 2;
  const bottom = top + h;
  const workTop = top + Math.min(308, h * 0.26);
  const workBottom = bottom - 210;
  const cy = (workTop + workBottom) / 2;
  const scale = Math.min((w - 160) / 352, (workBottom - workTop) / 550, 1.26);
  const y = cy - 218 * scale;
  const reach = w / 2 - 132;
  const span = Math.max(88, 90 * scale);
  const xs = [-Math.min(reach, 150 * scale), -span, 0, span, Math.min(reach, 153 * scale)];
  const nails = tips.map((tip, i) => center(x + xs[i], y + tip[1] * scale));
  const step = Math.max(88, Math.min(119, (workBottom - workTop) / 5));
  return {
    x, y, cy, scale, w, h, top, nails,
    tools: Array.from({ length: 5 }, (_, i) => center(x + (i - 2) * w / 5, bottom - 55, w / 5, 110)),
    colors: Array.from({ length: 5 }, (_, i) => center(box.right - 44, cy + (i - 2) * step)),
    accessories: Array.from({ length: 3 }, (_, i) => center(box.left + 44, cy + (i - 1) * step)),
    ticket: { x: box.left, y: top + 77, w, h: workTop - top - 82 },
    retry: center(x, bottom - 65, 300, 90),
    action: center(x, bottom - 160, Math.min(440, w), 92),
  };
}
