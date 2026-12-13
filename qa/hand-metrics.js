// 纤细美女手型五项几何比例基准与无头画布像素实测模块
// 所有阈值来源与测量口径详见 docs/HAND-PROPORTIONS.md

export const HAND_PROPORTION_TARGETS = {
  handAspectWH: {
    label: '手整体宽高比',
    target: 0.555,
    tol: 0.10,
    min: 0.500,
    max: 0.611,
    reason: 'Ref1 正俯视平展实测 377/679 = 0.555；超过 0.611 掌宽指短发胖，低于 0.500 过窄失真',
  },
  fingerAspect: {
    label: '单指长宽比',
    target: 5.57,
    tol: 0.10,
    min: 5.01,
    max: 6.13,
    reason: '三张参考图长指均值 (5.16+5.62+5.95)/3 = 5.57；低于 5.01 指身粗短，高于 6.13 过细失真',
  },
  fingerGapRatio: {
    label: '指缝间隙',
    target: 0.590,
    tol: 0.10,
    min: 0.531,
    max: 0.649,
    reason: 'Ref1 四长指中段三缝均值/均指宽 = 34.3/58.2 = 0.590；留白充足才显修长呼吸感且防误触',
  },
  wristToPalm: {
    label: '腕宽/掌宽',
    target: 0.710,
    tol: 0.10,
    min: 0.639,
    max: 0.781,
    reason: 'Ref1 最窄腕宽/掌骨段掌宽 = 206/290 = 0.710；需明显收腕，杜绝宽袖口导致的手腕显粗',
  },
  nailToPhalanx: {
    label: '甲长/指节长',
    target: 0.362,
    tol: 0.10,
    min: 0.326,
    max: 0.398,
    reason: '三张参考图直指长甲占比均值 (0.306+0.375+0.405)/3 = 0.362；呈现长杏仁/长棺材精致修长感',
  },
};

// 在浏览器上下文中真实渲染 hand() 与 nail()（与竖屏 390×844 DPR2 实机像素缩放一致），
// 通过扫描实际不透明像素轮廓量取五项手型比例指标。
export async function measureHandPixels(scale = 1.0, shapeName = 'almond') {
  const { hand, nail, tips, nailScales } = await import('./studio.js');
  const W = Math.round(560 * scale);
  const H = Math.round(760 * scale);
  const ox = Math.round(W / 2);
  const oy = Math.round(130 * scale);

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });

  const sampleNails = Array.from({ length: 5 }, () => ({
    prep: 3, color: 6, style: 'solid', shape: shapeName, cured: false, wet: false, accessory: null,
  }));
  hand(ctx, ox, oy, scale, sampleNails, shapeName);
  const data = ctx.getImageData(0, 0, W, H).data;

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
    nail(nctx, { prep: 3, color: 6, style: 'solid', shape: shapeName }, ns / 2, ns * 0.6, 0, scale * fScale, shapeName);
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
