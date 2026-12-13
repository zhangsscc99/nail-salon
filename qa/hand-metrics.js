// 纤细美女手型五项几何比例基准与无头画布像素实测模块
// 所有阈值来源、两轮 lane6b 历史对照与第二轮任务书（BRIEF-ROUND2）加细收紧口径详见 docs/HAND-PROPORTIONS.md

export const HAND_PROPORTION_HISTORY = {
  before: { handAspectWH: 0.609, fingerAspect: 3.151, fingerGapRatio: 0.347, wristToPalm: 0.670, nailToPhalanx: 0.517 },
  round1: { handAspectWH: 0.556, fingerAspect: 5.808, fingerGapRatio: 0.675, wristToPalm: 0.514, nailToPhalanx: 0.386 },
  round2: { handAspectWH: 0.545, fingerAspect: 5.778, fingerGapRatio: 0.634, wristToPalm: 0.711, nailToPhalanx: 0.387 },
};

export const HAND_PROPORTION_TARGETS = {
  handAspectWH: {
    label: '手整体宽高比',
    target: 0.490,
    tol: 0.082,
    min: 0.450,
    max: 0.530,
    reason: '在 1f93360（0.545）基础上继续收窄手掌与延长手指，目标 0.490 [0.450, 0.530]，严格小于 1f93360 且不失真',
  },
  fingerAspect: {
    label: '单指长宽比',
    target: 6.850,
    tol: 0.095,
    min: 6.200,
    max: 7.500,
    reason: '在 1f93360（5.778）基础上继续拉长收细四长指，目标 6.850 [6.200, 7.500]，严格大于 1f93360',
  },
  fingerGapRatio: {
    label: '指缝间隙',
    target: 0.760,
    tol: 0.105,
    min: 0.680,
    max: 0.840,
    reason: '在 1f93360（0.634）基础上继续加大指缝呼吸感，目标 0.760 [0.680, 0.840]，严格大于 1f93360 且利于防误触',
  },
  wristToPalm: {
    label: '腕宽/掌宽',
    target: 0.610,
    tol: 0.098,
    min: 0.550,
    max: 0.670,
    reason: '在 1f93360（0.711）基础上同步收窄掌骨段并更明显收细手腕，目标 0.610 [0.550, 0.670]，严格小于 1f93360',
  },
  nailToPhalanx: {
    label: '甲长/指节长',
    target: 0.362,
    tol: 0.088,
    min: 0.330,
    max: 0.394,
    reason: '对齐三张参考图长甲占比均值 0.362 并收紧容差至 [0.330, 0.394]，与更纤长手指协调',
  },
};

export const THUMB_PROPORTION_TARGETS = {
  thumbBaseCurvatureMaxDeg: {
    label: '拇指基部相邻弦转角峰值',
    target: 8.0,
    min: 0,
    max: 12.0,
    reason: '掌外缘至拇指外缘相邻采样段切向角突变 ≤ 12°，保证平滑过渡、消除生硬斜插感',
  },
  thumbToIndexLen: {
    label: '拇指/食指长度比',
    target: 0.570,
    min: 0.550,
    max: 0.600,
    reason: '拇指露指长与食指露指长之比落入 [0.55, 0.60]，消除过短粗钝感并与四长指协调',
  },
  thumbToIndexWidth: {
    label: '拇指/食指宽度比',
    target: 1.000,
    min: 0.950,
    max: 1.100,
    reason: '拇指指身中段宽与食指宽度比落入 [0.95, 1.10]，保持整体纤细修长风格一致',
  },
  thumbNailAreaRatio: {
    label: '拇指甲/末段指节面积比',
    target: 0.425,
    min: 0.350,
    max: 0.500,
    reason: '拇指甲实测像素面积占拇指末段指节像素面积严格落入 [0.35, 0.50]，杜绝大指甲压指节',
  },
  thumbAxisAngleDiffDeg: {
    label: '拇指甲轴与指轴夹角',
    target: 2.0,
    min: 0,
    max: 8.0,
    reason: '拇指甲中心轴与拇指远节像素中心轴夹角 ≤ 8°，保证自然顺直不歪斜',
  },
};

// 在浏览器上下文中真实渲染 hand() 与 nail()（与竖屏 390×844 DPR2 实机像素缩放一致），
// 通过皮肤层和含甲层分别量取指轴、两侧轮廓和比例。
export async function measureHandPixels(scale = 1.0, shapeName = 'almond', raw = false) {
  const { hand, nail, tips, nailScales } = await import('./studio.js');
  const W = Math.round(560 * scale);
  const H = Math.round(760 * scale);
  const ox = Math.round(W / 2);
  const oy = Math.round(130 * scale);

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });

  const { makeRawProfile } = await import('./salon.js');
  const sampleNails = Array.from({ length: 5 }, (_, i) => raw
    ? { prep: 0, shape: shapeName, ...makeRawProfile(0, 0, i) }
    : { prep: 3, color: 6, style: 'solid', shape: shapeName, cured: false, wet: false, accessory: null });
  hand(ctx, ox, oy, scale, sampleNails, shapeName);
  const data = ctx.getImageData(0, 0, W, H).data;

  // 额外渲染无甲纯皮肤手模，用于精确区分拇指末段皮肤指节与拇指甲面积/轴向
  const skinCanvas = document.createElement('canvas');
  skinCanvas.width = W;
  skinCanvas.height = H;
  const skinCtx = skinCanvas.getContext('2d', { willReadFrequently: true });
  hand(skinCtx, ox, oy, scale, [], shapeName);
  const skinData = skinCtx.getImageData(0, 0, W, H).data;

  function rowSpans(y, pixels = data) {
    const spans = [];
    let start = -1;
    for (let x = 0; x <= W; x++) {
      const on = x < W && pixels[4 * (y * W + x) + 3] > 160;
      if (on && start < 0) start = x;
      else if (!on && start >= 0) {
        if (x - start >= Math.max(3, Math.round(4 * scale))) spans.push([start, x - 1]);
        start = -1;
      }
    }
    return spans;
  }

  // 1. 手整体外接宽高（排除极淡投影：只取 alpha > 160 的实体像素）
  let minX = W, maxX = -1, minY = H, maxY = -1;
  const allSpans = new Array(H);
  for (let y = 0; y < H; y++) {
    const spans = rowSpans(y);
    allSpans[y] = spans;
    if (spans.length) {
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
      if (spans[0][0] < minX) minX = spans[0][0];
      if (spans[spans.length - 1][1] > maxX) maxX = spans[spans.length - 1][1];
    }
  }
  const handW = maxX - minX + 1;
  const handH = maxY - minY + 1;
  const handAspectWH = handW / handH;

  // 2. 定位四长指（小/无名/中/食指，对应 tips[0..3]，左手手背朝外不镜像）的指尖、指蹼与中段宽度
  // 辅助：在行 y 的 spans 中找距离预期中心 x 最近且宽度合理的指段
  const tipPx = tips.map(([tx, ty, a]) => ({ x: ox + tx * scale, y: oy + ty * scale, a }));

  function axisX(y, idx) {
    const tp = tipPx[idx];
    return tp.x - Math.tan(tp.a) * (y - tp.y);
  }

  function fingerSpanAt(y, idx, spans = allSpans[Math.round(y)]) {
    const x = axisX(y, idx);
    return spans.find(([l, r]) => Math.abs((l + r) / 2 - x) < 20 * scale && r - l < 58 * scale);
  }

  // 找每根长指的最顶端不透明像素（甲尖 y）
  const fingerTipY = {};
  for (const idx of [0, 1, 2, 3]) {
    let topY = H;
    const startY = Math.max(0, Math.floor(tipPx[idx].y - 105 * scale));
    const endY = Math.min(H - 1, Math.ceil(tipPx[idx].y + 20 * scale));
    for (let y = startY; y <= endY; y++) {
      if (fingerSpanAt(y, idx)) { topY = y; break; }
    }
    fingerTipY[idx] = topY;
  }

  // 找三处相邻长指指蹼（0-1 小-无名, 1-2 无名-中, 2-3 中-食）：从较高指尖往下扫描，最后一个仍存在分离间隙的行即指蹼
  function findWebY(leftIdx, rightIdx) {
    const startY = Math.ceil(Math.max(fingerTipY[leftIdx], fingerTipY[rightIdx]) + 25 * scale);
    const endY = Math.min(maxY, Math.ceil(oy + 340 * scale));
    // 一侧可能已与另一根指头并入同一连通段，按两条轴是否连通判定。
    for (let y = startY; y <= endY; y++) {
      const left = axisX(y, leftIdx);
      const right = axisX(y, rightIdx);
      if (allSpans[y].some(([l, r]) => l <= left && r >= right)) return y - 1;
    }
    throw new Error('未找到指蹼 ' + leftIdx + '-' + rightIdx);
  }

  const web01 = findWebY(0, 1);
  const web12 = findWebY(1, 2);
  const web23 = findWebY(2, 3);
  const fingerWebY = {
    0: web01,
    1: (web01 + web12) / 2,
    2: (web12 + web23) / 2,
    3: web23,
  };

  // 独立渲染并量取五片甲的几何指标：像素面积、甲长、甲宽、宽高比、甲轴倾角、甲上/下缘水平倾角
  function linearSlopeDeg(pts) {
    if (pts.length < 3) throw new Error('边缘样本不足');
    const meanX = pts.reduce((s, p) => s + p.x, 0) / pts.length;
    const meanY = pts.reduce((s, p) => s + p.y, 0) / pts.length;
    const xx = pts.reduce((s, p) => s + (p.x - meanX) ** 2, 0);
    const xy = pts.reduce((s, p) => s + (p.x - meanX) * (p.y - meanY), 0);
    return Math.atan(xy / xx) * 180 / Math.PI;
  }

  function measureNailMetrics(fingerIdx) {
    const nc = document.createElement('canvas');
    nc.width = W;
    nc.height = H;
    const nctx = nc.getContext('2d', { willReadFrequently: true });
    const fScale = nailScales ? nailScales[fingerIdx] : (fingerIdx === 0 ? 0.78 : 1.0);
    nail(nctx, sampleNails[fingerIdx], ox + tips[fingerIdx][0] * scale, oy + tips[fingerIdx][1] * scale, tips[fingerIdx][2], scale * fScale, shapeName);
    const nd = nctx.getImageData(0, 0, W, H).data;
    let nMinX = W, nMaxX = -1, nMinY = H, nMaxY = -1, area = 0;
    let sumX = 0, sumA = 0;
    const rows = [];
    for (let y = 0; y < H; y++) {
      let left = W, right = -1;
      for (let x = 0; x < W; x++) {
        const a = nd[4 * (y * W + x) + 3];
        if (a > 0) { sumX += x * a; sumA += a; }
        if (a <= 160) continue;
        if (x < left) left = x;
        if (x > right) right = x;
        if (x < nMinX) nMinX = x;
        if (x > nMaxX) nMaxX = x;
        if (y < nMinY) nMinY = y;
        if (y > nMaxY) nMaxY = y;
        area++;
      }
      if (right >= left) rows.push({ y, x: (left + right) / 2 });
    }
    const width = nMaxX - nMinX + 1;
    const height = nMaxY - nMinY + 1;
    const cx = sumX / Math.max(1, sumA);
    const slice = rows.slice(Math.floor(rows.length * 0.25), Math.floor(rows.length * 0.75));
    const meanY = slice.reduce((s, p) => s + p.y, 0) / slice.length;
    const xy = slice.reduce((s, p) => s + (p.y - meanY) * p.x, 0);
    const yy = slice.reduce((s, p) => s + (p.y - meanY) ** 2, 0);
    const axisDeg = Math.atan(-xy / yy) * 180 / Math.PI;

    // 亚像素上/下缘轮廓：在每列以 alpha=128 线性插值求精确边界，再相对质心 cx 对称采样拟合水平倾角
    const yTopMap = new Map();
    const yBotMap = new Map();
    for (let x = Math.max(0, nMinX - 1); x <= Math.min(W - 1, nMaxX + 1); x++) {
      let yt = -1, yb = -1;
      for (let y = Math.max(0, nMinY - 1); y <= Math.min(H - 1, nMaxY + 1); y++) {
        const a = nd[4 * (y * W + x) + 3];
        if (a >= 128) {
          if (yt < 0) {
            const prev = y > 0 ? nd[4 * ((y - 1) * W + x) + 3] : 0;
            yt = (y - 1) + (128 - prev) / Math.max(1, a - prev);
          }
          const next = y < H - 1 ? nd[4 * ((y + 1) * W + x) + 3] : 0;
          yb = y + (a - 128) / Math.max(1, a - next);
        }
      }
      if (yt >= 0) {
        yTopMap.set(x, yt);
        yBotMap.set(x, yb);
      }
    }
    function sampleEdge(map, xf) {
      const x0 = Math.floor(xf), x1 = Math.ceil(xf);
      if (!map.has(x0) || !map.has(x1)) return null;
      if (x0 === x1) return map.get(x0);
      const t = xf - x0;
      return map.get(x0) * (1 - t) + map.get(x1) * t;
    }
    const maxSpan = width * 0.30;
    const topPts = [];
    const botPts = [];
    for (let d = 0.5; d <= maxSpan; d += 0.5) {
      const tl = sampleEdge(yTopMap, cx - d), tr = sampleEdge(yTopMap, cx + d);
      const bl = sampleEdge(yBotMap, cx - d), br = sampleEdge(yBotMap, cx + d);
      if (tl !== null && tr !== null) {
        topPts.push({ x: cx - d, y: tl }, { x: cx + d, y: tr });
      }
      if (bl !== null && br !== null) {
        botPts.push({ x: cx - d, y: bl }, { x: cx + d, y: br });
      }
    }
    return {
      index: fingerIdx,
      area,
      width,
      height,
      aspectWH: width / Math.max(1, height),
      axisDeg,
      topEdgeDeg: linearSlopeDeg(topPts),
      bottomEdgeDeg: linearSlopeDeg(botPts),
    };
  }

  const nailMetrics = [0, 1, 2, 3, 4].map(measureNailMetrics);

  // 计算每根长指的中段垂直宽、露指全长、单指长宽比、甲长/指节长
  const fingers = [];
  for (const idx of [0, 1, 2, 3]) {
    const tipY = fingerTipY[idx];
    const webY = fingerWebY[idx];
    const a = tipPx[idx].a;
    const totalLen = (webY - tipY) / Math.cos(a);
    const nailLen = nailMetrics[idx].height;
    // 在皮肤指身中段（甲根下方至指蹼之间的 35%、50%、65% 处）采样垂直宽
    const cuticleY = tipY + nailLen * Math.cos(a);
    const sampleWidths = [];
    for (const frac of [0.35, 0.50, 0.65]) {
      const sy = Math.round(cuticleY + (webY - cuticleY) * frac);
      const sp = fingerSpanAt(sy, idx);
      if (sp) sampleWidths.push((sp[1] - sp[0] + 1) * Math.cos(a));
    }
    const midW = sampleWidths.reduce((s, v) => s + v, 0) / Math.max(1, sampleWidths.length);
    fingers.push({
      index: idx,
      tipY, webY,
      totalLen,
      nailLen,
      midW,
      aspect: totalLen / midW,
      nailToPhalanx: nailLen / totalLen,
    });
  }

  const avgFingerW = fingers.reduce((s, f) => s + f.midW, 0) / fingers.length;
  const fingerAspect = fingers.reduce((s, f) => s + f.aspect, 0) / fingers.length;
  const nailToPhalanx = fingers.reduce((s, f) => s + f.nailToPhalanx, 0) / fingers.length;

  // 3. 三处指缝中段水平留白间隙（各指对在距指蹼 50% 高度处）
  const gapPairs = [
    { name: 'pinky-ring',   l: 0, r: 1, web: web01 },
    { name: 'ring-middle',  l: 1, r: 2, web: web12 },
    { name: 'middle-index', l: 2, r: 3, web: web23 },
  ];
  const gaps = [];
  for (const pair of gapPairs) {
    const topRef = Math.max(fingerTipY[pair.l], fingerTipY[pair.r]);
    const midY = Math.round((pair.web + topRef) / 2);
    const sl = fingerSpanAt(midY, pair.l);
    const sr = fingerSpanAt(midY, pair.r);
    const gapPx = (sl && sr) ? Math.max(0, sr[0] - sl[1] - 1) : 0;
    gaps.push({ pair: pair.name, midY, gapPx });
  }
  const avgGapPx = gaps.reduce((s, g) => s + g.gapPx, 0) / gaps.length;
  const fingerGapRatio = avgGapPx / avgFingerW;

  // 4. 腕宽 / 掌宽：
  // 掌骨段掌宽：指蹼下方 [maxWeb + 4% handH, maxWeb + 10% handH] 中主掌体的最大宽度（不含分离拇指）
  // 手腕最窄宽：手底部上方 [minY + 80% handH, maxY - 2% handH] 区间内的最小整行宽度
  const maxWeb = Math.max(web01, web12, web23);
  let palmW = 0, palmY = maxWeb;
  const palmY0 = Math.round(maxWeb + handH * 0.04);
  const palmY1 = Math.round(maxWeb + handH * 0.10);
  for (let y = palmY0; y <= palmY1; y++) {
    const spans = allSpans[y] || [];
    if (!spans.length) continue;
    // 取包含中指中心线附近的主掌体 span（若拇指与掌体分离则自动排除拇指）
    const mainSpan = spans.reduce((best, s) => ((s[1] - s[0]) > (best[1] - best[0]) ? s : best), spans[0]);
    const w = mainSpan[1] - mainSpan[0] + 1;
    if (w > palmW) { palmW = w; palmY = y; }
  }

  let wristW = Infinity, wristY = maxY;
  const wristY0 = Math.round(minY + handH * 0.80);
  const wristY1 = Math.round(maxY - Math.max(4, handH * 0.02));
  for (let y = wristY0; y <= wristY1; y++) {
    const spans = allSpans[y] || [];
    if (!spans.length) continue;
    const w = spans[spans.length - 1][1] - spans[0][0] + 1;
    if (w < wristW) { wristW = w; wristY = y; }
  }
  const wristToPalm = wristW / palmW;

  // 5. 右侧拇指（与照片同侧不镜像）造型五项像素实测 + 五指轴线
  const skinRowSpans = y => rowSpans(y, skinData);

  // 5.1 拇指外缘与掌缘连接平滑度：在手腕/右侧大鱼际至拇指中段区间沿右外轮廓等距采样，计算相邻线段切向角突变最大值
  const curvePts = [];
  const curveStep = Math.max(6, Math.round(12 * scale));
  const curveYTop = Math.round(oy + 278 * scale);
  const curveYBot = Math.round(oy + 448 * scale);
  for (let y = curveYTop; y <= curveYBot; y += curveStep) {
    const sp = skinRowSpans(y);
    if (sp.length) curvePts.push([sp[sp.length - 1][1], y]);
  }
  let thumbBaseCurvatureMaxDeg = 0;
  for (let i = 1; i < curvePts.length - 1; i++) {
    const [x0, y0] = curvePts[i - 1];
    const [x1, y1] = curvePts[i];
    const [x2, y2] = curvePts[i + 1];
    const a1 = Math.atan2(y1 - y0, x1 - x0);
    const a2 = Math.atan2(y2 - y1, x2 - x1);
    let diff = Math.abs((a2 - a1) * 180 / Math.PI);
    if (diff > 180) diff = 360 - diff;
    if (diff > thumbBaseCurvatureMaxDeg) thumbBaseCurvatureMaxDeg = diff;
  }

  // 5.2 定位右侧拇指虎口（拇指最右侧 span 与主掌体分离的最后一行）及拇指皮肤尖端
  const thumbStartY = Math.round(oy + 190 * scale);
  const thumbEndY = Math.round(oy + 380 * scale);
  let thumbSkinTipY = H;
  let thumbWebY = thumbStartY;
  const thumbSpans = [];
  for (let y = thumbStartY; y <= thumbEndY; y++) {
    const sp = skinRowSpans(y);
    if (sp.length >= 2) {
      const rightSpan = sp[sp.length - 1];
      if (rightSpan[0] > ox + 60 * scale) {
        if (y < thumbSkinTipY) thumbSkinTipY = y;
        thumbWebY = y;
        thumbSpans.push({ y, l: rightSpan[0], r: rightSpan[1] });
      }
    }
  }

  // 分别拟合远节与近节的像素中线。
  function axis(rows, from, to) {
    const points = rows.slice(Math.floor(rows.length * from), Math.floor(rows.length * to));
    if (points.length < 3) throw new Error('指轴样本不足');
    const meanY = points.reduce((sum, p) => sum + p.y, 0) / points.length;
    const xy = points.reduce((sum, p) => sum + (p.y - meanY) * p.x, 0);
    const yy = points.reduce((sum, p) => sum + (p.y - meanY) ** 2, 0);
    return Math.atan(-xy / yy);
  }
  const degrees = a => a * 180 / Math.PI;
  // 取独立皮肤段 18%–85%，排除指尖圆弧与蹼底。中线偏离直线的
  // 最大距离另计，避免近远节平行、指身却呈 S 形的情况漏检。
  function measureShaft(spans) {
    const rows = spans.slice(Math.floor(spans.length * 0.18), Math.floor(spans.length * 0.85))
      .map(p => ({ ...p, x: (p.l + p.r) / 2 }));
    if (rows.length <= 2 * curveStep || rows.at(-1).y - rows[0].y !== rows.length - 1) {
      throw new Error('指身轮廓样本不足或断开');
    }
    const distal = degrees(axis(rows, 0, 0.4));
    const proximal = degrees(axis(rows, 0.64, 1));
    const angle = axis(rows, 0, 1);
    const offsets = rows.map(({ x, y }) => x * Math.cos(angle) + y * Math.sin(angle));
    const mean = offsets.reduce((a, b) => a + b, 0) / offsets.length;
    const drift = Math.max(...offsets.map(x => Math.abs(x - mean)));
    // 逐行滑动，左、右轮廓各量一遍，弦的纵向跨度与掌缘相同。
    const turns = ['l', 'r'].map(side => {
      let peak = 0;
      for (let i = curveStep; i < rows.length - curveStep; i++) {
        const a = rows[i - curveStep][side], b = rows[i][side], c = rows[i + curveStep][side];
        peak = Math.max(peak, Math.abs(degrees(Math.atan2(c - b, curveStep) - Math.atan2(b - a, curveStep))));
      }
      return peak;
    });
    const width = rows.reduce((sum, p) => sum + p.r - p.l + 1, 0) / rows.length * Math.cos(angle);
    return { proximal, distal, bend: Math.abs(proximal - distal), angle: degrees(angle), drift, turns, width };
  }

  // 五指轴线顺序（左→右）：小指(0)、无名指(1)、中指(2)、食指(3)、拇指(4)
  const shafts = [];
  for (const [i, web] of [web01, Math.min(web01, web12), Math.min(web12, web23), web23].entries()) {
    const spans = [];
    for (let y = fingerTipY[i]; y <= web; y++) {
      const span = fingerSpanAt(y, i, skinRowSpans(y));
      if (span) spans.push({ y, l: span[0], r: span[1] });
    }
    shafts.push(measureShaft(spans));
  }
  shafts.push(measureShaft(thumbSpans));

  const thumb = shafts[4];
  const thumbMidW = thumb.width;
  const thumbShaftAngle = thumb.angle * Math.PI / 180;
  let thumbTipWithNailY = H;
  for (let y = Math.max(0, Math.round(oy + 150 * scale)); y <= thumbWebY; y++) {
    const sp = allSpans[y] || [];
    if (sp.length >= 2 && sp[sp.length - 1][0] > ox + 60 * scale) { thumbTipWithNailY = y; break; }
  }
  const thumbTotalLen = (thumbWebY - thumbTipWithNailY) / Math.cos(thumbShaftAngle);
  const indexFinger = fingers.find(f => f.index === 3);
  const thumbToIndexLen = thumbTotalLen / indexFinger.totalLen;
  const thumbToIndexWidth = thumbMidW / indexFinger.midW;

  // 5.3 拇指甲实测像素面积 vs 拇指末段指节实测像素面积
  const thumbNailArea = nailMetrics[4].area;
  const thumbAxisAngleDiffDeg = Math.abs(nailMetrics[4].axisDeg - thumb.distal);

  // 拇指末段指节（从拇指含甲最顶端起向下至皮肤露指 72% 高度处的拇指实体像素面积）
  const distalBottomY = Math.round(thumbSkinTipY + (thumbWebY - thumbSkinTipY) * 0.72);
  let thumbDistalArea = 0;
  for (let y = thumbTipWithNailY; y <= distalBottomY; y++) {
    const sp = allSpans[y] || [];
    if (sp.length >= 2 && sp[sp.length - 1][0] > ox + 60 * scale) {
      const rs = sp[sp.length - 1];
      thumbDistalArea += (rs[1] - rs[0] + 1);
    }
  }
  const thumbNailAreaRatio = thumbNailArea / Math.max(1, thumbDistalArea);

  const r3 = v => Number(v.toFixed(3));
  return {
    scale,
    shapeName,
    bounds: {
      minX: r3((minX - ox) / scale),
      maxX: r3((maxX - ox) / scale),
      minY: r3((minY - oy) / scale),
      maxY: r3((maxY - oy) / scale),
    },
    shafts,
    nails: nailMetrics.map(n => ({
      index: n.index,
      area: n.area,
      width: n.width,
      height: n.height,
      aspectWH: r3(n.aspectWH),
      axisDeg: r3(n.axisDeg),
      topEdgeDeg: r3(n.topEdgeDeg),
      bottomEdgeDeg: r3(n.bottomEdgeDeg),
    })),
    pinkyToRing: fingers[0].totalLen / fingers[1].totalLen,
    handW: r3(handW),
    handH: r3(handH),
    palmW: r3(palmW),
    palmY,
    wristW: r3(wristW),
    wristY,
    avgFingerW: r3(avgFingerW),
    avgGapPx: r3(avgGapPx),
    metrics: {
      handAspectWH: r3(handAspectWH),
      fingerAspect: r3(fingerAspect),
      fingerGapRatio: r3(fingerGapRatio),
      wristToPalm: r3(wristToPalm),
      nailToPhalanx: r3(nailToPhalanx),
    },
    thumbProfile: {
      distalDeg: r3(thumb.distal), proximalDeg: r3(thumb.proximal), nailDeg: r3(nailMetrics[4].axisDeg),
      webY: thumbWebY - oy, indexWebY: web23 - oy, tipY: thumbTipWithNailY - oy,
      width: r3(thumbMidW), length: r3(thumbTotalLen), thumbNailArea, thumbDistalArea,
    },
    thumbMetrics: {
      thumbBaseCurvatureMaxDeg,
      thumbToIndexLen,
      thumbToIndexWidth,
      thumbNailAreaRatio,
      thumbAxisAngleDiffDeg,
    },
    fingers: fingers.map(f => ({
      index: f.index,
      midW: r3(f.midW),
      totalLen: r3(f.totalLen),
      nailLen: r3(f.nailLen),
      aspect: r3(f.aspect),
      nailToPhalanx: r3(f.nailToPhalanx),
    })),
    gaps: gaps.map(g => ({ pair: g.pair, midY: g.midY, gapPx: r3(g.gapPx) })),
  };
}
