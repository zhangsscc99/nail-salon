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
    max: 16.0,
    reason: '掌外缘至拇指外缘相邻采样段切向角突变 ≤ 16°，保证平滑过渡、消除生硬斜插感',
  },
  thumbToIndexLen: {
    label: '拇指/食指长度比',
    target: 0.570,
    min: 0.540,
    max: 0.610,
    reason: '拇指露指长与食指露指长之比落入 [0.54, 0.61]，消除过短粗钝感并与四长指协调',
  },
  thumbToIndexWidth: {
    label: '拇指/食指宽度比',
    target: 1.000,
    min: 0.900,
    max: 1.080,
    reason: '拇指指身中段宽与食指宽度比落入 [0.90, 1.08]，保持整体纤细修长风格一致',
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
// 通过扫描实际不透明像素轮廓量取五项手型比例指标与五项拇指造型指标。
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

  const isOpaque = (x, y) => {
    if (x < 0 || x >= W || y < 0 || y >= H) return false;
    return data[4 * (y * W + x) + 3] > 160;
  };

  function rowSpans(y) {
    const spans = [];
    let start = -1;
    for (let x = 0; x < W; x++) {
      const on = isOpaque(x, y);
      if (on && start < 0) start = x;
      else if (!on && start >= 0) {
        if (x - start >= Math.max(3, Math.round(4 * scale))) spans.push([start, x - 1]);
        start = -1;
      }
    }
    if (start >= 0 && W - start >= Math.max(3, Math.round(4 * scale))) spans.push([start, W - 1]);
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

  // 2. 定位四长指（食/中/无名/小指，对应 tips[1..4]）的指尖、指蹼与中段宽度
  // 辅助：在行 y 的 spans 中找距离预期中心 x 最近且宽度合理的指段
  const tipPx = tips.map(([tx, ty, a]) => ({ x: ox + tx * scale, y: oy + ty * scale, a }));

  function fingerSpanAt(y, fingerIdx) {
    const spans = allSpans[Math.round(y)] || [];
    const tp = tipPx[fingerIdx];
    // 沿手指中心轴线性投影预期 x（角度 a=0 竖直向下为 +y，轴向向量为 (-sin a, cos a)）
    const dy = y - tp.y;
    const expectedX = tp.x - Math.sin(tp.a) * dy;
    let best = null, bestDist = Infinity;
    for (const s of spans) {
      const cx = (s[0] + s[1]) / 2;
      const w = s[1] - s[0] + 1;
      // 必须处于单指合理宽度范围（避免匹配已并入掌体的整段）
      if (w > 110 * scale) continue;
      const dist = Math.abs(cx - expectedX);
      if (dist < bestDist && dist < 55 * scale) {
        bestDist = dist;
        best = s;
      }
    }
    return best;
  }

  // 找每根长指的最顶端不透明像素（甲尖 y）
  const fingerTipY = {};
  for (const idx of [1, 2, 3, 4]) {
    let topY = H;
    const startY = Math.max(0, Math.floor(tipPx[idx].y - 105 * scale));
    const endY = Math.min(H - 1, Math.ceil(tipPx[idx].y + 20 * scale));
    for (let y = startY; y <= endY; y++) {
      if (fingerSpanAt(y, idx)) { topY = y; break; }
    }
    fingerTipY[idx] = topY;
  }

  // 找三处相邻长指指蹼（1-2, 2-3, 3-4）：从较高指尖往下扫描，最后一个仍存在分离间隙的行即指蹼
  function findWebY(leftIdx, rightIdx) {
    const startY = Math.ceil(Math.max(fingerTipY[leftIdx], fingerTipY[rightIdx]) + 25 * scale);
    const endY = Math.min(maxY, Math.ceil(oy + 340 * scale));
    let lastGapY = startY;
    for (let y = startY; y <= endY; y++) {
      const sl = fingerSpanAt(y, leftIdx);
      const sr = fingerSpanAt(y, rightIdx);
      if (sl && sr && sr[0] > sl[1] + 1) {
        lastGapY = y;
      } else if (y > lastGapY + Math.round(12 * scale)) {
        break;
      }
    }
    return lastGapY;
  }

  const web12 = findWebY(1, 2);
  const web23 = findWebY(2, 3);
  const web34 = findWebY(3, 4);
  const fingerWebY = {
    1: web12,
    2: (web12 + web23) / 2,
    3: (web23 + web34) / 2,
    4: web34,
  };

  // 量取四长指甲面真实像素长（独立渲染 nail() 以精确获取每指的甲长）
  function measureNailLen(fingerIdx) {
    const nc = document.createElement('canvas');
    const ns = Math.round(180 * scale);
    nc.width = ns;
    nc.height = ns;
    const nctx = nc.getContext('2d', { willReadFrequently: true });
    const fScale = nailScales ? nailScales[fingerIdx] : (fingerIdx === 4 ? 0.86 : 1.0);
    nail(nctx, sampleNails[fingerIdx], ns / 2, ns * 0.6, 0, scale * fScale, shapeName);
    const nd = nctx.getImageData(0, 0, ns, ns).data;
    let ny0 = ns, ny1 = -1;
    for (let y = 0; y < ns; y++) {
      for (let x = 0; x < ns; x++) {
        if (nd[4 * (y * ns + x) + 3] > 160) {
          if (y < ny0) ny0 = y;
          if (y > ny1) ny1 = y;
          break;
        }
      }
    }
    return ny1 - ny0 + 1;
  }

  // 计算每根长指的中段垂直宽、露指全长、单指长宽比、甲长/指节长
  const fingers = [];
  for (const idx of [1, 2, 3, 4]) {
    const tipY = fingerTipY[idx];
    const webY = fingerWebY[idx];
    const a = tipPx[idx].a;
    const totalLen = (webY - tipY) / Math.cos(a);
    const nailLen = measureNailLen(idx);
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
    { name: 'index-middle', l: 1, r: 2, web: web12 },
    { name: 'middle-ring',  l: 2, r: 3, web: web23 },
    { name: 'ring-pinky',   l: 3, r: 4, web: web34 },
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
  // 掌骨段掌宽：指蹼下方 [maxWeb + 4% handH, maxWeb + 10% handH]（对齐 Ref1 y=785 位于 maxWeb=725 下方 8.8% 处）中主掌体的最大宽度（不含分离拇指）
  // 手腕最窄宽：手底部上方 [minY + 80% handH, maxY - 2% handH] 区间内的最小整行宽度
  const maxWeb = Math.max(web12, web23, web34);
  let palmW = 0, palmY = maxWeb;
  const palmY0 = Math.round(maxWeb + handH * 0.04);
  const palmY1 = Math.round(maxWeb + handH * 0.10);
  for (let y = palmY0; y <= palmY1; y++) {
    const spans = allSpans[y] || [];
    if (!spans.length) continue;
    // 取包含中指中心线附近的主掌体 span（若拇指与掌体分离则自动排除拇指尖）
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

  // 5. 拇指造型五项像素实测（BRIEF-ROUND2 第 6 节：基部平滑、长度/宽度比例、甲面积/末段指节、甲轴与指轴夹角）
  const isSkinOpaque = (x, y) => {
    if (x < 0 || x >= W || y < 0 || y >= H) return false;
    return skinData[4 * (y * W + x) + 3] > 160;
  };
  function skinRowSpans(y) {
    const spans = [];
    let start = -1;
    for (let x = 0; x < W; x++) {
      const on = isSkinOpaque(x, y);
      if (on && start < 0) start = x;
      else if (!on && start >= 0) {
        if (x - start >= Math.max(3, Math.round(4 * scale))) spans.push([start, x - 1]);
        start = -1;
      }
    }
    if (start >= 0 && W - start >= Math.max(3, Math.round(4 * scale))) spans.push([start, W - 1]);
    return spans;
  }

  // 5.1 拇指外缘与掌缘连接平滑度：在手腕/大鱼际至拇指中段区间沿左外轮廓等距采样，计算相邻线段切向角突变最大值
  const curvePts = [];
  const curveStep = Math.max(6, Math.round(12 * scale));
  const curveYTop = Math.round(oy + 278 * scale);
  const curveYBot = Math.round(oy + 448 * scale);
  for (let y = curveYTop; y <= curveYBot; y += curveStep) {
    const sp = skinRowSpans(y);
    if (sp.length) curvePts.push([sp[0][0], y]);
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

  // 5.2 定位拇指虎口（拇指最左侧 span 与主掌体分离的最后一行）及拇指皮肤尖端
  const thumbStartY = Math.round(oy + 190 * scale);
  const thumbEndY = Math.round(oy + 380 * scale);
  let thumbSkinTipY = H;
  let thumbWebY = thumbStartY;
  const thumbSpans = [];
  for (let y = thumbStartY; y <= thumbEndY; y++) {
    const sp = skinRowSpans(y);
    if (sp.length >= 2) {
      const leftSpan = sp[0];
      if (leftSpan[1] < ox - 60 * scale) {
        if (y < thumbSkinTipY) thumbSkinTipY = y;
        thumbWebY = y;
        thumbSpans.push({ y, l: leftSpan[0], r: leftSpan[1] });
      }
    }
  }

  // 拟合拇指中段像素中心轴角度（避开圆头指尖 18% 与虎口根部 15%）
  const fitStart = Math.floor(thumbSpans.length * 0.18);
  const fitEnd = Math.max(fitStart + 2, Math.floor(thumbSpans.length * 0.85));
  const axisSamples = thumbSpans.slice(fitStart, fitEnd).map(s => ({ x: (s.l + s.r) / 2, y: s.y, w: s.r - s.l + 1 }));
  // 关节回弯时，甲轴应对齐远节。分别拟合远节与近节的像素中线。
  function axis(rows, from, to) {
    const points = rows.slice(Math.floor(rows.length * from), Math.floor(rows.length * to));
    if (points.length < 3) throw new Error('拇指轴线样本不足');
    const meanY = points.reduce((sum, p) => sum + p.y, 0) / points.length;
    const xy = points.reduce((sum, p) => sum + (p.y - meanY) * p.x, 0);
    const yy = points.reduce((sum, p) => sum + (p.y - meanY) ** 2, 0);
    return Math.atan(-xy / yy);
  }
  const degrees = a => a * 180 / Math.PI;
  const distal = axis(axisSamples, 0, 0.4);
  const proximal = axis(axisSamples, 0.64, 1);
  const thumbShaftAngle = axis(axisSamples, 0, 1);
  // 拇指中段垂直宽与露指全长（含甲尖至虎口）
  const thumbMidW = (axisSamples.reduce((s, p) => s + p.w, 0) / Math.max(1, axisSamples.length)) * Math.cos(thumbShaftAngle);
  let thumbTipWithNailY = H;
  for (let y = Math.max(0, Math.round(oy + 170 * scale)); y <= thumbWebY; y++) {
    const sp = allSpans[y] || [];
    if (sp.length >= 2 && sp[0][1] < ox - 60 * scale) { thumbTipWithNailY = y; break; }
  }
  const thumbTotalLen = (thumbWebY - thumbTipWithNailY) / Math.cos(thumbShaftAngle);
  const indexFinger = fingers.find(f => f.index === 1);
  const thumbToIndexLen = thumbTotalLen / indexFinger.totalLen;
  const thumbToIndexWidth = thumbMidW / indexFinger.midW;

  // 5.3 拇指甲实测像素面积 vs 拇指末段指节实测像素面积
  const tnCanvas = document.createElement('canvas');
  tnCanvas.width = W;
  tnCanvas.height = H;
  const tnCtx = tnCanvas.getContext('2d', { willReadFrequently: true });
  nail(tnCtx, sampleNails[0], ox + tips[0][0] * scale, oy + tips[0][1] * scale, tips[0][2], scale * nailScales[0], shapeName);
  const tnData = tnCtx.getImageData(0, 0, W, H).data;
  let thumbNailArea = 0;
  const nailRows = [];
  for (let y = 0; y < H; y++) {
    let left = W, right = -1;
    for (let x = 0; x < W; x++) {
      if (tnData[4 * (y * W + x) + 3] <= 160) continue;
      left = Math.min(left, x);
      right = x;
      thumbNailArea++;
    }
    if (right >= left) nailRows.push({ y, x: (left + right) / 2 });
  }
  const nailAxis = axis(nailRows, 0.3, 0.75);
  const thumbAxisAngleDiffDeg = Math.abs(degrees(nailAxis - distal));

  // 拇指末段指节（从拇指含甲最顶端起向下至皮肤露指 72% 高度处的拇指实体像素面积）
  const distalBottomY = Math.round(thumbSkinTipY + (thumbWebY - thumbSkinTipY) * 0.72);
  let thumbDistalArea = 0;
  for (let y = thumbTipWithNailY; y <= distalBottomY; y++) {
    const sp = allSpans[y] || [];
    if (sp.length >= 2 && sp[0][1] < ox - 60 * scale) {
      thumbDistalArea += (sp[0][1] - sp[0][0] + 1);
    }
  }
  const thumbNailAreaRatio = thumbNailArea / Math.max(1, thumbDistalArea);

  const r3 = v => Number(v.toFixed(3));
  return {
    scale,
    shapeName,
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
      distalDeg: r3(degrees(distal)), proximalDeg: r3(degrees(proximal)), nailDeg: r3(degrees(nailAxis)),
      webY: thumbWebY - oy, indexWebY: web12 - oy, tipY: thumbTipWithNailY - oy,
      width: r3(thumbMidW), length: r3(thumbTotalLen), thumbNailArea, thumbDistalArea,
    },
    thumbMetrics: {
      thumbBaseCurvatureMaxDeg: r3(thumbBaseCurvatureMaxDeg),
      thumbToIndexLen: r3(thumbToIndexLen),
      thumbToIndexWidth: r3(thumbToIndexWidth),
      thumbNailAreaRatio: r3(thumbNailAreaRatio),
      thumbAxisAngleDiffDeg: r3(thumbAxisAngleDiffDeg),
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
