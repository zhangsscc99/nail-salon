import { act, createGame, tick, tools, ornaments, accuracy, levels } from '../salon.js';
import { singleTap, inside } from '../tap.js';
import { background, label, rect, dot, hand, nail, jewel, inks, plum, cream, berry, star } from '../studio.js';
import { layout } from '../detail/layout.js';

const names = ['指甲剪', '磨甲片', '建构', '甲油胶', 'UV 灯'];
const decor = { gem: '水钻', bow: '蝴蝶结', pearl: '珍珠' };
const hints = {
  clip: '点指甲剪修甲', file: '点磨甲片打磨', build: '点建构加长甲片',
  gel: '点甲油胶准备上色', uv: '点 UV 灯烤干五甲',
};

function instruction(g) {
  if (g.stage === 'paint') return g.selected === null ? '点右侧色板选色' : inks[g.selected][0] + ' · 点对应指甲上色';
  if (g.stage === 'decorate') return g.selected === null ? '点左侧选择配饰' : decor[g.selected] + ' · 点对应指甲贴饰';
  return hints[g.stage];
}

function control(b, g, p) {
  const ended = ['won', 'lost'].includes(g.stage);
  if (inside(p, b.ticket)) return 'ticket';
  if (inside(p, b.action)) {
    if (ended) return g.stage === 'won' ? 'next' : 'retry';
    if (g.stage === 'deliver' || g.stage === 'accept') return g.stage;
  }
  if (ended) return g.stage === 'won' && inside(p, b.retry) ? 'retry' : null;
  for (const [kind, group] of [['tool', b.tools], ['color', b.colors], ['accessory', b.accessories], ['nail', b.nails]]) {
    const index = group.findIndex(r => inside(p, r));
    if (index >= 0) return kind + index;
  }
}

export function createScene() {
  let app, b, g, expanded = false, time = 0, feedback = '', slide = 0;
  const tap = singleTap();
  function resize() {
    tap.cancel();
    b = layout(app.box);
  }
  function play(key) {
    if (key === 'ticket') {
      expanded = !expanded;
      slide = 1;
      return;
    }
    const i = Number(key.slice(-1));
    const operation = key.slice(0, -1);
    const prev = g.stage;
    const ok = key.startsWith('tool') ? act(g, tools[i]) :
      Number.isInteger(i) ? act(g, operation, operation === 'accessory' ? ornaments[i] : i) : act(g, key);
    feedback = '';
    if (!ok) {
      if (prev === 'accept') expanded = true;
      else feedback = '再看订单 · ' + instruction(g);
      return;
    }
    if (g.stage === 'accept') { expanded = false; slide = 0; }
    if (g.stage !== prev) app.vibrate();
  }
  return {
    mount(host) {
      app = host;
      g = app.store.game ??= createGame(0, app.store.tint);
      resize();
    },
    unmount() { tap.cancel(); app = null; },
    cancelPress: tap.cancel, onLayout: resize,
    update(dt) {
      if (!b) return false;
      time += dt;
      slide = Math.min(1, slide + dt * 1.6);
      tick(g, dt);
    },
    onPointer(type, p, e) {
      if (!b) return;
      const key = control(b, g, p);
      if (tap.handle(type, p, e, key)) { play(key); app.invalidate(); }
    },
    render(c) {
      background(c, app);
      if (!b) return;
      const { x, top, ticket: r, w, action } = b;
      const { stage, level, completed } = g;
      const won = stage === 'won', ended = won || stage === 'lost';
      const text = (str, cx, cy, size, width, color, bold) => label(c, app.font, str, cx, cy, size, width, color, bold);
      const remain = Math.ceil(level.timeLimit - g.elapsed);
      const done = g.nails.filter(n => n.cured).length;
      text('第 ' + (g.index + 1) + ' 关', x - w * 0.355, top + 35, 34, w * 0.26, plum, true);
      text(Math.floor(remain / 60) + ':' + String(remain % 60).padStart(2, '0'), x, top + 35, 45, w * 0.27, remain < 15 ? '#be1445' : plum, true);
      text('交付 ' + completed + '/' + level.targetOrders, x + w * 0.335, top + 35, 30, w * 0.32, plum, true);
      const ratio = (g.nails.reduce((sum, n) => sum + n.prep + (n.color !== null) + !!n.accessory + n.cured, 0)) /
        (25 + g.order.filter(n => n.accessory).length);
      rect(c, r.x, top + 64, w, 7, 4, '#ffffff91');
      if (ratio) rect(c, r.x, top + 64, w * ratio, 7, 4, berry);
      c.save();
      const zoom = 1 - 0.75 * (1 - slide) ** 3;
      c.translate((r.x + w) * (1 - zoom), (r.y + r.h / 2) * (1 - zoom));
      c.scale(zoom, zoom);
      const height = expanded ? r.h : r.h - 34;
      rect(c, r.x, r.y, w, height, 32, cream);
      text('订单 ' + Math.min(completed + 1, level.targetOrders) + '    ·    ' + (expanded ? '点此收起' : '点开看细节'), x, r.y + 26, 28, w - 30, berry, true);
      g.order.forEach((goal, i) => {
        const cx = x + (i - 2) * w / 5;
        nail(c, goal, cx, r.y + 81, 0, Math.min(1.36, (r.h - 105) / 60));
        if (expanded) {
          text(['拇指','食指','中指','无名指','小指'][i], cx, r.y + r.h - 49, 28, w / 5 - 6);
          text(inks[goal.color][0] + (decor[goal.accessory] || ''), cx, r.y + r.h - 18, 28, w / 5 - 6, berry);
        }
      });
      c.restore();
      if (!expanded) text('学徒在做另一只', x, r.y + r.h - 14, 28, w);
      hand(c, x, b.y, b.scale, g.nails);
      const button = (box, str) => {
        rect(c, box.x, box.y, box.w, box.h, box.h / 2, berry);
        text(str, x, box.y + box.h / 2, 36, box.w - 30, cream, true);
      };
      if (ended) {
        const ty = b.cy + 62;
        text(won ? '本关完成' : '时间到', x, ty, 46, w - 32, plum, true);
        for (let i = 0; i < 3; i++) star(c, x + (i - 1) * 75, ty + 74, 35, i < g.rating ? '#ffb323' : '#c88784', 5);
        text('用时 ' + Math.ceil(g.elapsed) + ' 秒   准确度 ' + Math.round(accuracy(g) * 100) + '%', x, action.y - 33, 30, w);
        button(action, won ? (g.index + 1 === levels.length ? '全通关 · 从头开始' : '下一关') : '再试一次');
        if (won) button(b.retry, '重玩本关');
        return;
      }
      b.colors.forEach((box, i) => {
        const cx = box.x + 44, cy = box.y + 44;
        dot(c, cx, cy, 43, stage === 'paint' && g.selected === i ? plum : cream);
        dot(c, cx, cy, 34, inks[i][1]);
      });
      b.accessories.forEach((box, i) => {
        dot(c, box.x + 44, box.y + 44, 42, g.selected === ornaments[i] ? plum : cream);
        jewel(c, ornaments[i], box.x + 44, box.y + 44, 1.8);
      });
      b.tools.forEach((box, i) => {
        const active = stage === tools[i];
        rect(c, box.x + 3, box.y, box.w - 6, box.h, 26, active ? plum : cream);
        text(names[i], box.x + box.w / 2, box.y + 87, 28, box.w - 9, active ? cream : plum, true);
      });
      if (stage === 'accept') button(action, '接单');
      else if (stage === 'deliver') button(action, '交付  ' + done + '/5');
      else text(feedback || instruction(g), x, action.y + 46, 33, w - 10, feedback ? berry : plum, true);
    },
  };
}
