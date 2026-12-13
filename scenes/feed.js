import { singleTap, inside, center } from '../tap.js';
import { background, inks, label, hand, star, dot, cream, berry } from '../studio.js';

export function createScene() {
  let app, time = 0, swatches, x, y, scale;
  const tap = singleTap();
  function layout() {
    tap.cancel();
    const box = app.box;
    swatches = [];
    if (!box) return;
    const w = box.right - box.left, h = box.bottom - box.top;
    x = box.left + w / 2;
    y = box.top + h * 0.26;
    scale = Math.min(w / 413, h / 875);
    const step = Math.min(108, w / 5);
    for (let i = 0; i < 5 && step >= 88; i++) {
      swatches.push(center(x + (i - 2) * step, box.bottom - 50, step, 96));
    }
  }
  return {
    mount(host) { app = host; layout(); },
    unmount() { tap.cancel(); app = null; },
    cancelPress: tap.cancel, onLayout: layout,
    update(dt) { time += dt; },
    onPointer(type, p, e) {
      const hit = swatches.findIndex(r => inside(p, r));
      if (tap.handle(type, p, e, hit + 1)) {
        app.store.tint = hit;
        app.vibrate();
      }
    },
    render(c) {
      background(c, app);
      if (!app.box) return;
      const { top, left, right, bottom } = app.box;
      const w = right - left;
      const tint = app.store.tint;
      const nails = [null, 'gem', null, 'bow', 'pearl'].map(accessory => ({ color: tint, accessory, cured: true }));
      label(c, app.font, app.title, x, top + 60, 68, w, berry, true);
      label(c, app.font, '点色板试色 · ' + inks[tint][0], x, top + 132, 32, w);
      hand(c, x, y, scale, nails);
      for (let i = 0; i < 6; i++) {
        star(c, x + (i % 2 ? 1 : -1) * w * 0.44, y + i * 85 * scale, 12 + 9 * Math.sin(time * 4 + i), cream);
      }
      swatches.forEach((r, i) => {
        const cx = r.x + r.w / 2;
        dot(c, cx, bottom - 50, 43, tint === i ? berry : cream);
        dot(c, cx, bottom - 50, 38, cream);
        dot(c, cx, bottom - 50, 31, inks[i][1]);
      });
    },
  };
}
