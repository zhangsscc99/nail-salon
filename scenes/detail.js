import { instrument } from '../detail/instruments.js';
import { act, createGame, tick, tools, ornaments, accuracy, levels, matches } from '../salon.js';
import { singleTap, inside } from '../tap.js';
import { background, label, rect, gradient, well, hand, nail, jewel, inks, theme, star, mat, bottle } from '../studio.js';
import { layout } from '../detail/layout.js';

const { ink, rose, card, rim, shadow, coral, blush } = theme;

function panel(c, x, y, w, h, radius, active = false) {
  const surface = active ? gradient(c, x, y, x, y + h, ['#ffced7', '#ffa6b4']) : card;
  rect(c, x, y + 3, w, h, radius, shadow);
  rect(c, x, y, w, h, radius, surface, active ? coral : rim, active ? 3 : 2);
}

const names = ['指甲剪', '磨甲片', '建构甲片', '甲油胶', 'UV 烤灯'];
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
  return b.targets.find(target => inside(p, target.box));
}

export function createScene() {
  let app, b, g, expanded = false, time = 0, feedback = '', slide = 0;
  const tap = singleTap();
  let click, finish;
  function sound(delivery) {
    if (typeof Audio !== 'function') return;
    if (!click) {
      click = new Audio('detail/assets/tap.mp3');
      finish = new Audio('detail/assets/finish.mp3');
    }
    const cue = delivery ? finish : click;
    cue.currentTime = 0;
    cue.play()?.catch(error => console.warn('[音效] 暂时无法播放', error));
  }
  function cancel() {
    tap.cancel();
    click?.pause();
    finish?.pause();
  }
  function resize() {
    tap.cancel();
    b = layout(app.box);
    if (b) b.targets = [
      ...b.tools.map((box, i) => ({ box, action: tools[i] })),
      ...b.colors.map((box, value) => ({ box, action: 'color', value })),
      ...b.accessories.map((box, i) => ({ box, action: 'accessory', value: ornaments[i] })),
      ...b.nails.map((box, value) => ({ box, action: 'nail', value })),
    ];
  }
  function play(key) {
    if (key === 'ticket') {
      expanded = !expanded;
      slide = 1;
      return;
    }
    const { action, value } = typeof key === 'string' ? { action: key } : key;
    const prev = g.stage;
    if (prev === 'deliver' && action !== 'deliver') return;
    const ok = act(g, action, value);
    feedback = '';
    if (!ok) {
      if (prev === 'accept') expanded = true;
      else if (prev === 'paint' && action === 'nail') {
        feedback = g.nails[value].color !== null ? '这片已上色 · 换一指' : '选右侧' + inks[g.order[value].color][0] + '再点这片';
      } else if (prev === 'decorate' && action === 'nail') {
        const target = g.order[value].accessory;
        feedback = target && !g.nails[value].accessory ? '选左侧' + decor[target] + '再点这片' : '这片已完成 · 换一指';
      } else feedback = '请先' + instruction(g);
      return;
    }
    if (g.stage === 'accept') { expanded = false; slide = 0; }
    sound(key === 'deliver');
    if (g.stage !== prev) app.vibrate();
  }
  return {
    mount(host) {
      app = host;
      const previous = app.store.game;
      if (!previous || (previous.stage === 'accept' && !previous.completed && previous.tint !== app.store.tint)) {
        app.store.game = createGame(previous?.index ?? 0, app.store.tint);
      }
      g = app.store.game;
      resize();
    },
    unmount() { cancel(); app = null; },
    cancelPress: cancel, onLayout: resize,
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
      text('第 ' + (g.index + 1) + ' 关', x - w * 0.355, top + 35, 34, w * 0.26, ink, true);
      text(Math.floor(remain / 60) + ':' + String(remain % 60).padStart(2, '0'), x, top + 35, 45, w * 0.27, remain < 15 ? '#b2214c' : rose, true);
      text('交付 ' + completed + '/' + level.targetOrders, x + w * 0.335, top + 35, 30, w * 0.32, ink, true);
      const ratio = (g.nails.reduce((sum, n) => sum + n.prep + (n.color !== null) + !!n.accessory + n.cured, 0)) /
        (25 + g.order.filter(n => n.accessory).length);
      rect(c, r.x, top + 64, w, 7, 4, blush);
      if (ratio) rect(c, r.x, top + 64, w * ratio, 7, 4, coral);
      c.save();
      const zoom = 1 - 0.75 * (1 - slide) ** 3;
      c.translate((r.x + w) * (1 - zoom), (r.y + r.h / 2) * (1 - zoom));
      c.scale(zoom, zoom);
      const height = expanded ? r.h : r.h - 34;
      const compact = r.h < 180;
      panel(c, r.x, r.y, w, height, 24);
      text('订单 ' + Math.min(completed + 1, level.targetOrders) + '    ·    ' + (expanded ? '点此收起' : '点开看细节'), x, r.y + 26, 28, w - 30, rose, true);
      g.order.forEach((goal, i) => {
        const cx = x + (i - 2) * w / 5;
        const caption = expanded ? (compact ? 42 : 66) : 0;
        const room = height - 54 - caption;
        const nScale = Math.min(1.22, Math.max(0.55, (room - 10) / 68));
        nail(c, goal, cx, r.y + 48 + room / 2 + 7 * nScale, 0, nScale);
        if (matches(g.nails[i], goal)) {
          star(c, cx + 27, r.y + height / 2 - 8, 12, '#e89a34', 5);
        }
        if (expanded) {
          if (!compact) text(['拇指','食指','中指','无名指','小指'][i], cx, r.y + r.h - 50, 28, w / 5 - 16);
          text(inks[goal.color][0] + ({ gem: '钻', bow: '结', pearl: '珠' }[goal.accessory] || ''), cx, r.y + r.h - 21, 28, w / 5 - 16, rose);
        }
      });
      c.restore();
      if (!expanded) text('学徒在做另一只', x, r.y + r.h - 14, 28, w);
      mat(c, b.hx, b.y + 225 * b.scale, 354 * b.scale, 540 * b.scale, time);
      c.save();
      if (ended) c.globalAlpha = 0.24;
      hand(c, b.hx, b.y, b.scale, g.nails);
      c.restore();
      const button = (box, str) => {
        panel(c, box.x, box.y, box.w, box.h, box.h / 2, box === action);
        text(str, x, box.y + box.h / 2, 36, box.w - 30, ink, true);
      };
      if (ended) {
        const ty = b.cy + 41;
        text(won ? '本关完成' : '时间到', x, ty, 46, w - 32, ink, true);
        for (let i = 0; i < 3; i++) star(c, x + (i - 1) * 75, ty + 74, 35, i < g.rating ? '#ffb323' : '#ecc0c7', 5);
        text('用时 ' + Math.ceil(g.elapsed) + ' 秒   准确度 ' + Math.round(accuracy(g) * 100) + '%', x, action.y - 33, 30, w);
        button(action, won ? (g.index + 1 === levels.length ? '全通关 · 从头开始' : '下一关') : '再试一次');
        if (won) button(b.retry, '重玩本关');
        return;
      }
      b.colors.forEach((box, i) => {
        bottle(c, box, i, stage === 'paint' && g.selected === i, time);
      });
      b.accessories.forEach((box, i) => {
        well(c, box.x + 44, box.y + 44, g.selected === ornaments[i]);
        jewel(c, ornaments[i], box.x + 44, box.y + 44, 1.8);
      });
      b.tools.forEach((box, i) => {
        const active = stage === tools[i];
        panel(c, box.x + 3, box.y, box.w - 6, box.h, 26, active);
        instrument(c, i, box.x + box.w / 2, box.y + 41);
        text(names[i], box.x + box.w / 2, box.y + 87, 28, box.w - 9, ink, true);
      });
      if (stage === 'accept') button(action, '接单');
      else if (stage === 'deliver') button(action, '交付  ' + done + '/5');
      else {
        panel(c, action.x, action.y + 6, action.w, 77, 36);
        text(feedback || instruction(g), x, action.y + 44, 32, action.w - 20, feedback ? rose : ink, true);
      }
    },
  };
}
