import { singleTap, inside, center } from '../tap.js';
import { background, inks, label, hand, mat, bottle, theme } from '../studio.js';

export function feedLayout(box) {
  if (!box) return null;
  const w = box.right - box.left, h = box.bottom - box.top;
  if (w < 440 || h < 880) return null;
  const x = box.left + w / 2;
  const count = inks.length;
  const topRow = Math.ceil(count / 2);
  const botRow = count - topRow;
  const stepX = Math.min(100, w / topRow);
  const rowH = Math.min(96, Math.max(88, h * 0.098));
  const swatches = [];
  if (stepX >= 88) {
    for (let i = 0; i < count; i++) {
      const second = i >= topRow;
      const idx = second ? i - topRow : i;
      const rowLen = second ? botRow : topRow;
      const cx = x + (idx - (rowLen - 1) / 2) * stepX;
      const cy = box.bottom - (second ? rowH * 0.5 : rowH * 1.5);
      swatches.push(center(cx, cy, stepX, rowH));
    }
  }
  const handTop = box.top + 178;
  const handBot = box.bottom - rowH * 2 - 14;
  const scale = Math.min(w / 425, (handBot - handTop) / 585);
  const y = (handTop + handBot) / 2 - 218 * scale;
  return { x, y, scale, swatches };
}

export function createScene() {
  let app, time = 0, view = null;
  const tap = singleTap();
  function layout() {
    tap.cancel();
    view = feedLayout(app.box);
  }
  return {
    mount(host) { app = host; layout(); },
    unmount() { tap.cancel(); app = null; },
    cancelPress: tap.cancel, onLayout: layout,
    update(dt) { time += dt; },
    onPointer(type, p, e) {
      if (!view) return;
      const hit = view.swatches.findIndex(r => inside(p, r));
      if (tap.handle(type, p, e, hit + 1)) {
        app.store.tint = hit;
        app.vibrate();
      }
    },
    render(c) {
      background(c, app);
      if (!app.box || !view) return;
      const { top, left, right } = app.box;
      const w = right - left;
      const { x, y, scale, swatches } = view;
      const tint = ((app.store.tint % inks.length) + inks.length) % inks.length;
      const nails = [null, 'gem', null, 'bow', 'pearl'].map(accessory => ({ color: tint, accessory, cured: true }));
      label(c, app.font, app.title, x, top + 60, 68, w, theme.rose, true);
      label(c, app.font, '点色板试色 · ' + inks[tint][0], x, top + 132, 32, w);
      mat(c, x, y + 220 * scale, 392 * scale, 578 * scale, time);
      hand(c, x, y, scale, nails);
      swatches.forEach((r, i) => bottle(c, r, i, tint === i, time));
    },
  };
}
