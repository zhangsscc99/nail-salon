// 在浏览器上下文中真实渲染 hand() 与 nail()（与竖屏 390×844 DPR2 实机像素缩放一致），
// 通过皮肤层和含甲层分别量取指轴、两侧轮廓和比例。
export async function measureHandPixels(scale = 1.0, shapeName = 'almond', prep = 3, level = 0, order = 0) {
  const { hand, nail, tips, nailScales } = await import('./studio.js');
  const W = Math.round(360 * scale);
  const H = Math.round(680 * scale);
  const ox = Math.round(W / 2);
  const oy = Math.round(130 * scale);

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });

  const { makeRawProfile } = await import('./salon.js');
  const sampleNails = Array.from({ length: 5 }, (_, i) => prep < 3
    ? { prep, shape: shapeName, ...makeRawProfile(level, order, i) }
    : { prep: 3, color: 6, style: 'solid', shape: shapeName, cured: false, wet: false, accessory: null });
  hand(ctx, ox, oy, scale, sampleNails, shapeName);
  const data = ctx.getImageData(0, 0, W, H).data;

  // 无甲层单独测量，避免延长甲影响指身轴线和皮肤长度。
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

  // 分开量五指。按实际皮肤轮廓寻找指蹼，不依赖某一版手模的绝对坐标。
  const axes = tips.map(([x, y]) => ({ x: ox + x * scale, y: Math.round(oy + y * scale) }));
  const skin = allSpans.map((_, y) => rowSpans(y, skinData));
  const spanAt = (rows, y, x) => rows[y].find(([l, r]) => l <= x && r + 1 >= x);
  const webs = axes.slice(1).map(({ x, y }, i) => {
    const left = axes[i];
    for (let row = Math.max(left.y, y); row < H; row++) {
      if (spanAt(skin, row, left.x)?.[1] >= x) return row;
    }
    throw new Error('未找到指蹼 ' + i);
  });
  // 每缝逐行取最大间距，分母用两根指尖中较窄的一个，排除指端圆弧与延长甲。
  const tipWidths = axes.map(({ x, y }) => {
    const [l, r] = spanAt(skin, y, x);
    return r - l + 1;
  });
  const gaps = webs.map((web, i) => {
    const left = axes[i], right = axes[i + 1];
    let gapPx = 0;
    for (let y = Math.max(left.y, right.y); y < web; y++) {
      const a = spanAt(skin, y, left.x), b = spanAt(skin, y, right.x);
      gapPx = Math.max(gapPx, b[0] - a[1] - 1);
    }
    const tipWidth = Math.min(tipWidths[i], tipWidths[i + 1]);
    return { gapPx, tipWidth, ratio: gapPx / tipWidth };
  });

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
    const fScale = nailScales[fingerIdx];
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
    // 从甲尖往两肩扫描上缘，记录最大反向凹口深度，避免水平拟合掩盖锯齿。
    let notch = 0;
    for (const sign of [-1, 1]) {
      let last = -Infinity;
      for (let d = 0; d < width / 2; d++) {
        const y = sampleEdge(yTopMap, cx + sign * d);
        if (y === null) break;
        notch = Math.max(notch, last - y);
        last = Math.max(last, y);
      }
    }
    const crown = rows[Math.floor(height * 0.1)].y;
    const [l, r] = rowSpans(crown, nd)[0];
    return {
      index: fingerIdx,
      notch, tipFraction: (r - l + 1) / width,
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

  // 4. 腕宽 / 掌宽：
  // 掌骨段掌宽：指蹼下方 [maxWeb + 4% handH, maxWeb + 10% handH] 中主掌体的最大宽度（不含分离拇指）
  // 手腕最窄宽：手底部上方 [minY + 80% handH, maxY - 2% handH] 区间内的最小整行宽度
  const maxWeb = Math.max(...webs.slice(0, 3));
  let palmW = 0;
  const palmY0 = Math.round(maxWeb + handH * 0.04);
  const palmY1 = Math.round(maxWeb + handH * 0.10);
  for (let y = palmY0; y <= palmY1; y++) {
    const spans = allSpans[y] || [];
    if (!spans.length) continue;
    // 取包含中指中心线附近的主掌体 span（若拇指与掌体分离则自动排除拇指）
    const mainSpan = spans.reduce((best, s) => ((s[1] - s[0]) > (best[1] - best[0]) ? s : best), spans[0]);
    const w = mainSpan[1] - mainSpan[0] + 1;
    palmW = Math.max(palmW, w);
  }

  let wristW = Infinity;
  const wristY0 = Math.round(minY + handH * 0.80);
  const wristY1 = Math.round(maxY - Math.max(4, handH * 0.02));
  for (let y = wristY0; y <= wristY1; y++) {
    const spans = allSpans[y] || [];
    if (!spans.length) continue;
    const w = spans[spans.length - 1][1] - spans[0][0] + 1;
    wristW = Math.min(wristW, w);
  }

  // 5. 拇指外缘与掌缘连接平滑度：在手腕/右侧大鱼际至拇指中段区间沿右外轮廓等距采样，计算相邻线段切向角突变最大值
  const curvePts = [];
  const curveStep = Math.max(6, Math.round(12 * scale));
  const curveYTop = Math.round(oy + 278 * scale);
  const curveYBot = Math.round(oy + 448 * scale);
  for (let y = curveYTop; y <= curveYBot; y += curveStep) {
    const sp = skin[y];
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

  // 双侧均可见的独立段取靠上的指蹼，保守地测量每根指长，避免低侧蹼虚增长度。
  const fingers = axes.map(({ x, y }, i) => {
    const web = Math.min(webs[i - 1] ?? H, webs[i] ?? H);
    const tip = allSpans.findIndex((_, j) => spanAt(allSpans, j, x));
    if (tip < 0 || tip > y) throw new Error('缺少指尖 ' + i);
    const spans = [];
    for (let j = tip; j < web; j++) {
      const span = spanAt(skin, j, x);
      if (span) spans.push({ y: j, l: span[0], r: span[1] });
    }
    const shaft = measureShaft(spans);
    const totalLen = web - tip;
    const skinLen = web - spans[0].y;
    return { shaft, tip, web, totalLen, aspect: totalLen / shaft.width, skinAspect: skinLen / shaft.width };
  });
  return {
    bounds: {
      minX: (minX - ox) / scale, maxX: (maxX + 1 - ox) / scale,
      minY: (minY - oy) / scale, maxY: (maxY + 1 - oy) / scale,
    },
    handW, handH, wristToPalm: wristW / palmW, thumbBaseCurvatureMaxDeg,
    fingers, gaps, nails: nailMetrics,
  };
}
