import { instrument } from '../detail/instruments.js';
import {
  act, createGame, tick, tools, ornaments, artStyles, accuracy, levels, matches,
} from '../salon.js';
import { singleTap, inside } from '../tap.js';
import {
  background, label, rect, gradient, hand, nail, jewel, drawRoundGem, drawHeartGem, drawBow,
  inks, gemColors, gemSizes, gemSizeLabels, gemSizeRadii, nailShapes, nailScales, tips, theme, star, mat, bottle, stroke,
} from '../studio.js';
import { layout } from '../detail/layout.js';

const { ink, rose, card, rim, shadow, coral, blush } = theme;

function panel(c, x, y, w, h, radius, active = false) {
  const surface = active ? gradient(c, x, y, x, y + h, ['#ffe0e7', '#ffc2ce']) : card;
  rect(c, x, y + 3, w, h, radius, shadow);
  rect(c, x, y, w, h, radius, surface, active ? coral : rim, active ? 3 : 2);
}

const toolNames = ['指甲剪', '磨甲片', '甲油胶', '建构甲', '磁铁', 'UV烤灯'];
const decorNames = { round: '圆钻', heart: '爱心', bow: '蝴蝶结' };
const styleNames = { solid: '纯色', french: '法式', glitter: '闪粉', cuticle: '亮片', polka: '波点', cateye: '猫眼' };
const layoutNames = { single: '', chain: '链', full: '满' };

const hints = {
  gel: '点甲油胶涂胶贴合',
  build: '点建构甲片贴合本甲',
  uv: '未固化 · 点UV烤灯固化',
};

function instruction(g) {
  if (g.stage === 'clip') {
    return g.selected === 'clip' ? '点不齐指甲修剪齐整' : '点指甲剪修齐本甲';
  }
  if (g.stage === 'file') {
    return g.selected === 'file' ? '点指甲打磨平整' : '点磨甲片打磨平整';
  }
  if (g.stage === 'paint') {
    return g.selected === null ? '点右侧甲油瓶选色' : inks[g.selected][0] + ' · 点对应指甲上色';
  }
  if (g.stage === 'magnet') {
    return g.magnetActive ? '按住斜拖猫眼甲吸出光带' : '点底部磁铁工具吸猫眼';
  }
  if (g.stage === 'art') {
    return g.selected === null ? '点上方款式条选图案' : styleNames[g.selected] + ' · 点对应指甲上款';
  }
  if (g.stage === 'decorate') {
    const kind = decorNames[g.selected] || '钻饰';
    if (g.selected === 'bow') return '蝴蝶结 · 点对应指甲贴饰';
    const sz = gemSizeLabels[g.gemSize] || '中';
    const gc = gemColors[g.gemColor][0];
    return gc + sz + kind + ' · 点对应指甲贴钻';
  }
  if (g.stage === 'uv') {
    const tag = g.uncuredLayer === 'bond' ? '甲片' : g.uncuredLayer === 'color' ? '甲油色' : g.uncuredLayer === 'art' ? '款式层' : '钻饰胶';
    return tag + '未固化 · 点UV烤灯';
  }
  return hints[g.stage] || '';
}

function goalShortText(goal) {
  const col = inks[goal.color][0].slice(0, 2);
  if (goal.style === 'cateye') return col + '猫眼';
  const acc = goal.accessory;
  if (acc) {
    if (acc.shape === 'bow') return col + '结';
    const sz = gemSizeLabels[acc.size];
    const kind = acc.shape === 'heart' ? '心' : (layoutNames[acc.layout] || '钻');
    return gemColors[acc.gemColor][0].slice(0, 2) + sz + kind;
  }
  if (goal.style !== 'solid') return col + styleNames[goal.style];
  return inks[goal.color][0];
}

// 甲尖可能伸出交错排列的 88×88 热区。优先响应甲面，再回退到原有触控区。
function nailAt(b, p) {
  const i = tips.findIndex(([x, y], index) => {
    const dx = (p.x - b.hx) / b.scale - x;
    const dy = (p.y - b.y) / b.scaleY - y;
    const { w, h, bottom } = nailShapes.coffin;
    const k = nailScales[index];
    return Math.abs(dx) <= w * k / 2 + 2 && dy >= (bottom - h) * k && dy <= bottom * k + 2;
  });
  return i >= 0 ? i : b.nails.findIndex(r => inside(p, r));
}

function control(b, g, p) {
  const ended = ['won', 'lost'].includes(g.stage);
  if (inside(p, b.ticket)) return 'ticket';
  if (inside(p, b.action)) {
    if (ended) return g.stage === 'won' ? 'next' : 'retry';
    if (g.stage === 'deliver' || g.stage === 'accept') return g.stage;
  }
  if (ended) return g.stage === 'won' && inside(p, b.retry) ? 'retry' : null;
  if (b.subbar.length) {
    const si = b.subbar.findIndex(box => inside(p, box));
    if (si >= 0) {
      if (g.stage === 'decorate') {
        const page = g.gemColor >= 4 ? 4 : 0;
        return b.gemColorTargets[page + si];
      }
      return b.artTargets[si];
    }
  }
  const nailIndex = nailAt(b, p);
  return b.nailTargets[nailIndex] ?? b.targets.find(target => inside(p, target.box));
}

export function createScene() {
  let app, b, g, expanded = false, time = 0, feedback = '', slide = 0;
  let drag = null; // 仅用于详情页安全区内的猫眼磁铁拖动手势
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
    drag = null;
    click?.pause();
    finish?.pause();
  }

  function resize() {
    tap.cancel();
    drag = null;
    b = layout(app.box);
    if (b) {
      b.artTargets = artStyles.map(value => ({ action: 'art', value }));
      b.gemColorTargets = gemColors.map((_, value) => ({ action: 'gemColor', value }));
      b.nailTargets = b.nails.map((_, value) => ({ action: 'nail', value }));
      b.targets = [
        ...b.tools.map((box, i) => ({ box, action: tools[i] })),
        ...b.colors.map((box, value) => ({ box, action: 'color', value })),
        ...b.accessories.map((box, i) => ({ box, action: 'accessory', value: ornaments[i] })),
        ...(b.gemColorBtn ? [{ box: b.gemColorBtn, action: b.subbar.length ? 'gemColorPage' : 'gemColorNext' }] : []),
        ...b.gemSizes.map((box, i) => ({ box, action: 'gemSize', value: gemSizes[i] })),
      ];
    }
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
      if (prev === 'accept') {
        expanded = true;
      } else if (prev === 'clip') {
        if (action === 'nail' && g.selected === 'clip' && g.nails[value]?.overClipped) {
          feedback = '剪过头 · 换下一指';
        } else {
          feedback = '先用指甲剪修齐五指';
        }
      } else if (prev === 'file') {
        if (action === 'nail' && g.selected === 'file' && g.nails[value]?.overFiled) {
          feedback = '已磨平 · 换下一指';
        } else {
          feedback = '先用磨甲片磨平五指';
        }
      } else if (prev === 'gel') {
        feedback = '先涂甲油胶再贴甲片';
      } else if (prev === 'build') {
        feedback = '先贴建构甲片再烤灯';
      } else if (prev === 'uv') {
        feedback = '未固化 · 请先点UV烤灯';
      } else if (prev === 'paint' && action === 'nail') {
        feedback = g.nails[value].color !== null ? '这片已上色 · 换一指' : '选右侧' + inks[g.order[value].color][0] + '再涂这片';
      } else if (prev === 'art' && action === 'nail') {
        const st = g.order[value].style;
        feedback = artStyles.includes(st) && !g.nails[value].pattern ? '选上方' + styleNames[st] + '再点这片' : '这片无需图案 · 换一指';
      } else if (prev === 'decorate' && action === 'nail') {
        const want = g.order[value].accessory;
        if (!want || g.nails[value].accessory) feedback = '这片已完成 · 换一指';
        else if (g.selected !== want.shape) feedback = '形制不对 · 选左侧' + decorNames[want.shape];
        else if (want.shape !== 'bow' && g.gemSize !== want.size) feedback = '尺寸不对 · 选左侧' + gemSizeLabels[want.size] + '号';
        else if (want.shape !== 'bow' && g.gemColor !== want.gemColor) feedback = '钻色不对 · 选' + gemColors[want.gemColor][0];
        else feedback = '请先' + instruction(g);
      } else if (prev === 'magnet') {
        feedback = g.magnetActive ? '按住顺着斜线拖出猫眼光带' : '请先点底部磁铁工具';
      } else {
        feedback = '请先' + instruction(g);
      }
      return;
    }
    if (g.stage === 'accept') { expanded = false; slide = 0; }
    sound(action === 'deliver');
    if (g.stage !== prev) app.vibrate();
  }

  function inBox(p) {
    const r = app.box;
    return r && p.x >= r.left && p.x <= r.right && p.y >= r.top && p.y <= r.bottom;
  }

  function nailPullPos(idx, p) {
    const nb = b.nails[idx];
    const relY = (p.y - nb.y) / nb.h;
    return Math.max(0.18, Math.min(0.82, relY));
  }

  function handleMagnetPointer(type, p, e) {
    if (type === 'pointerdown') {
      const nailIdx = nailAt(b, p);
      if (nailIdx >= 0 && g.order[nailIdx].style === 'cateye' && !(g.nails[nailIdx].catEye?.valid) && inBox(p)) {
        drag = { id: e.pointerId, nail: nailIdx, start: p, cur: p };
        return true;
      }
      return false;
    }
    if (!drag || e.pointerId !== drag.id) return false;
    if (type === 'pointermove') {
      drag.cur = p;
      const dx = p.x - drag.start.x;
      const dy = p.y - drag.start.y;
      if (Math.hypot(dx, dy) >= 8) {
        const angle = Math.atan2(dy, dx) - tips[drag.nail][2];
        g.nails[drag.nail].catEye = { formed: true, angle, pos: nailPullPos(drag.nail, p), valid: false };
      }
      app.invalidate();
      return true;
    }
    if (type === 'pointerup') {
      const dx = p.x - drag.start.x;
      const dy = p.y - drag.start.y;
      const distance = Math.hypot(dx, dy);
      const angle = Math.atan2(dy, dx) - tips[drag.nail][2];
      const pos = nailPullPos(drag.nail, p);
      const idx = drag.nail;
      drag = null;
      const prev = g.stage;
      const ok = act(g, 'magnet_pull', { nail: idx, angle, pos, distance });
      if (!ok) {
        feedback = distance < 18 ? '请按住拖动磁铁拉出光带' : '光带方向偏差 · 顺虚线重拉';
      } else {
        feedback = '';
        sound(false);
        if (g.stage !== prev) app.vibrate();
      }
      app.invalidate();
      return true;
    }
    if (type === 'pointercancel') {
      drag = null;
      return true;
    }
    return false;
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
      if (g.stage === 'magnet' && g.magnetActive) {
        if (handleMagnetPointer(type, p, e)) return;
      }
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
      const done = g.nails.filter((n, i) => n.cured && !n.wet && matches(n, g.order[i])).length;

      // 顶部 HUD：关卡与甲形、计时器、交付数
      const shapeLabel = nailShapes[level.shape]?.name || '长杏仁';
      text('第 ' + (g.index + 1) + ' 关', x - w * 0.365, top + 30, 32, w * 0.25, ink, true);
      text(Math.floor(remain / 60) + ':' + String(remain % 60).padStart(2, '0'), x, top + 30, 42, w * 0.26, remain < 15 ? '#b2214c' : rose, true);
      text('交付 ' + completed + '/' + level.targetOrders, x + w * 0.345, top + 30, 29, w * 0.30, ink, true);

      // 进度条
      const artNeed = g.order.filter(n => artStyles.includes(n.style)).length;
      const accNeed = g.order.filter(n => n.accessory).length;
      const catNeed = g.order.filter(n => n.style === 'cateye').length;
      const totalSteps = 20 + artNeed + accNeed + catNeed + Math.max(2, g.coatLayers);
      const doneSteps = g.nails.reduce((sum, n, i) => sum + n.prep + (n.color !== null) +
        (n.pattern ? 1 : 0) + (n.accessory ? 1 : 0) + (n.catEye?.valid ? 1 : 0), 0) + g.uvCures;
      const ratio = Math.min(1, doneSteps / Math.max(1, totalSteps));
      rect(c, r.x, top + 58, w, 7, 4, blush);
      if (ratio) rect(c, r.x, top + 58, w * ratio, 7, 4, coral);

      // 订单样式卡（右上飘入，点开原地切换详情文字，绝不压手部）
      c.save();
      const zoom = 1 - 0.75 * (1 - slide) ** 3;
      c.translate((r.x + w) * (1 - zoom), (r.y + r.h / 2) * (1 - zoom));
      c.scale(zoom, zoom);
      panel(c, r.x, r.y, w, r.h, 22);
      text('订单 ' + Math.min(completed + 1, level.targetOrders) + ' · ' + shapeLabel + ' · ' + (expanded ? '收起' : '看细节'),
        x, r.y + 22, 26, w - 24, rose, true);
      g.order.forEach((goal, i) => {
        const cx = x + (i - 2) * (w - 16) / 5;
        const captionH = expanded ? 34 : 18;
        const room = r.h - 42 - captionH;
        const dim = nailShapes[level.shape] || nailShapes.almond;
        const nScale = Math.min(1.08, Math.max(0.52, (room - 6) / dim.h));
        nail(c, goal, cx, r.y + 38 + room / 2 + (dim.h / 2 - dim.bottom) * nScale, 0, nScale, level.shape);
        if (matches(g.nails[i], goal)) {
          star(c, cx + 22, r.y + 52, 10, '#e89a34', 5);
        }
        if (expanded) {
          text(goalShortText(goal), cx, r.y + r.h - 17, 24, (w - 20) / 5 - 6, rose, true);
        }
      });
      if (!expanded) text('学徒在做另一只 · ' + level.name, x, r.y + r.h - 14, 24, w - 24, ink);
      c.restore();

      // 中央手模（严格居中，第三轮更修长纤细手型，甲形随关升级）
      mat(c, b.hx, b.y + 207 * b.scaleY, Math.min(292 * b.scale, b.handRight - b.handLeft - 8), 590 * b.scaleY, time);
      c.save();
      if (ended) c.globalAlpha = 0.24;
      hand(c, b.hx, b.y, b.scale, g.nails, level.shape, b.scaleY);
      c.restore();

      // 剪磨阶段对尚未完成的指甲给予柔和提示点，清晰标出还需修剪或打磨的指尖
      if (!ended && ((stage === 'clip' && g.selected === 'clip') || (stage === 'file' && g.selected === 'file'))) {
        g.nails.forEach((n, i) => {
          const needMore = stage === 'clip' ? n.trimDone < n.trimNeed : n.fileDone < n.fileNeed;
          if (!needMore) return;
          const [tx, ty] = tips[i];
          const px = b.hx + tx * b.scale;
          const py = b.y + (ty - 24) * b.scaleY;
          star(c, px, py, 7 * b.scale, coral, 4);
        });
      }

      // 猫眼磁铁引导虚线与实时磁铁棒反馈
      if (stage === 'magnet') {
        g.order.forEach((goal, i) => {
          if (goal.style !== 'cateye' || g.nails[i].catEye?.valid) return;
          const nb = b.nails[i];
          const nx = nb.x + nb.w / 2;
          const ny = nb.y + nb.h * (goal.targetPos ?? 0.5);
          const worldAngle = (goal.targetAngle ?? -0.55) + tips[i][2];
          const dx = Math.cos(worldAngle) * 32;
          const dy = Math.sin(worldAngle) * 32;
          c.save();
          c.setLineDash([6, 5]);
          c.beginPath();
          c.moveTo(nx - dx, ny - dy);
          c.lineTo(nx + dx, ny + dy);
          stroke(c, rose, 3);
          c.restore();
        });
        if (drag) {
          instrument(c, 4, drag.cur.x + 26, drag.cur.y - 26, 0.72);
        }
      }

      const button = (box, str) => {
        panel(c, box.x, box.y, box.w, box.h, box.h / 2, box === action);
        text(str, x, box.y + box.h / 2, 34, box.w - 26, ink, true);
      };

      if (ended) {
        const ty = b.cy + 30;
        text(won ? '本关完成' : '时间到', x, ty, 46, w - 32, ink, true);
        for (let i = 0; i < 3; i++) star(c, x + (i - 1) * 75, ty + 72, 34, i < g.rating ? '#ffb323' : '#ecc0c7', 5);
        text('用时 ' + Math.ceil(g.elapsed) + ' 秒   准确度 ' + Math.round(accuracy(g) * 100) + '%', x, action.y - 30, 30, w);
        button(action, won ? (g.index + 1 === levels.length ? '全通关 · 从头开始' : '下一关') : '再试一次');
        if (won) button(b.retry, '重玩本关');
        return;
      }

      // 1. 右侧甲油瓶列（9 瓶，贴右边缘）
      b.colors.forEach((box, i) => {
        bottle(c, box, i, stage === 'paint' && g.selected === i, time);
      });

      // 2. 左侧钻饰与配饰列（整体放大并按「形制 → 钻色 → 尺寸」排布，紧贴左边缘）
      const gemShapeForPreview = g.selected === 'heart' ? 'heart' : 'round';
      const drawPreviewGem = (cx, cy, r, ci) => (
        gemShapeForPreview === 'heart' ? drawHeartGem(c, cx, cy, r, ci) : drawRoundGem(c, cx, cy, r, ci)
      );

      b.accessories.forEach((box, i) => {
        const kind = ornaments[i];
        const active = stage === 'decorate' && g.selected === kind;
        const u = Math.min(box.w, box.h) / 88;
        const fontSz = Math.round(23 * Math.min(1.28, u));
        panel(c, box.x + 2, box.y + 2, box.w - 4, box.h - 4, 20, active);
        const cx = box.x + box.w / 2;
        const cy = box.y + box.h * 0.39;
        if (kind === 'bow') drawBow(c, cx, cy, 1.38 * u);
        else if (kind === 'heart') drawHeartGem(c, cx, cy, Math.round(16 * u), g.gemColor);
        else drawRoundGem(c, cx, cy, Math.round(16 * u), g.gemColor);
        if (active) star(c, box.x + box.w - 18, box.y + 18, 8, rose, 4);
        text(decorNames[kind], cx, box.y + box.h - Math.round(19 * Math.min(1.18, u)), fontSz, box.w - 8, active ? rose : ink, true);
      });

      if (b.gemColorBtn) {
        const box = b.gemColorBtn;
        const active = stage === 'decorate' && g.selected !== 'bow';
        const u = Math.min(box.w, box.h) / 88;
        const fontSz = Math.round(22 * Math.min(1.28, u));
        panel(c, box.x + 2, box.y + 2, box.w - 4, box.h - 4, 20, active);
        const cx = box.x + box.w / 2;
        drawPreviewGem(cx, box.y + box.h * 0.39, Math.round(16 * u), g.gemColor);
        const pageTag = b.subbar.length ? (g.gemColor >= 4 ? '5-8色' : '1-4色') : (gemColors[g.gemColor][0].slice(0, 2) + '换');
        text(pageTag, cx, box.y + box.h - Math.round(19 * Math.min(1.18, u)), fontSz, box.w - 8, active ? rose : ink, true);
      }

      b.gemSizes.forEach((box, i) => {
        const sz = gemSizes[i];
        const active = stage === 'decorate' && g.selected !== 'bow' && g.gemSize === sz;
        const u = Math.min(box.w, box.h) / 88;
        const fontSz = Math.round(23 * Math.min(1.28, u));
        panel(c, box.x + 2, box.y + 2, box.w - 4, box.h - 4, 20, active);
        const cx = box.x + box.w / 2;
        const cy = box.y + box.h * 0.39;
        drawPreviewGem(cx, cy, gemSizeRadii[sz] * 1.48 * Math.min(1.32, u), g.gemColor);
        if (active) star(c, box.x + box.w - 18, box.y + 18, 8, rose, 4);
        text(gemSizeLabels[sz] + '号', cx, box.y + box.h - Math.round(19 * Math.min(1.18, u)), fontSz, box.w - 8, active ? rose : ink, true);
      });

      // 3. 中央上方快捷条：decorate 阶段按所选形制（圆钻/爱心）展示 8 色施华洛世奇钻色，其余阶段展示 4 大工艺款式
      if (b.subbar.length) {
        if (stage === 'decorate') {
          const page = g.gemColor >= 4 ? 4 : 0;
          b.subbar.forEach((box, i) => {
            const ci = page + i;
            const active = g.gemColor === ci;
            panel(c, box.x + 2, box.y + 2, box.w - 4, box.h - 4, 18, active);
            const cx = box.x + box.w / 2;
            drawPreviewGem(cx, box.y + 30, 16, ci);
            if (active) star(c, box.x + box.w - 16, box.y + 16, 7, rose, 4);
            text(gemColors[ci][0].slice(0, 3), cx, box.y + box.h - 18, 25, box.w - 8, active ? rose : ink, true);
          });
        } else {
          b.subbar.forEach((box, i) => {
            const st = artStyles[i];
            const active = stage === 'art' && g.selected === st;
            panel(c, box.x + 2, box.y + 2, box.w - 4, box.h - 4, 18, active);
            const cx = box.x + box.w / 2;
            nail(c, { color: 6, style: st, pattern: st, shape: 'almond' }, cx, box.y + 36, 0, 0.44, 'almond');
            text(styleNames[st], cx, box.y + box.h - 18, 25, box.w - 8, active ? rose : ink, true);
          });
        }
      }

      // 4. 底部工具栏（6 工具：指甲剪 / 磨甲片 / 甲油胶 / 建构甲 / 磁铁 / UV烤灯）
      b.tools.forEach((box, i) => {
        const key = tools[i];
        const active = stage === key || (key === 'magnet' && stage === 'magnet' && g.magnetActive);
        panel(c, box.x + 2, box.y + 2, box.w - 4, box.h - 4, 22, active);
        instrument(c, i, box.x + box.w / 2, box.y + 36, 0.78);
        text(toolNames[i], box.x + box.w / 2, box.y + box.h - 18, 25, box.w - 8, ink, true);
      });

      // 5. 底部主按钮或操作提示条
      if (stage === 'accept') button(action, '接单');
      else if (stage === 'deliver') button(action, '交付  ' + done + '/5');
      else {
        panel(c, action.x, action.y + 4, action.w, action.h - 8, 34);
        text(feedback || instruction(g), x, action.y + action.h / 2, 29, action.w - 22, feedback || stage === 'uv' ? rose : ink, true);
      }
    },
  };
}
