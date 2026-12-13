// 在无头 Chrome 中运行，兼容 DPR=1（360×780）与 DPR=2（720×1560）双倍率画布像素与几何测量。
export async function measureFrame(selected, bottles = [], bgTargetHex = '#fdeff2') {
  const canvas = document.querySelector('canvas');
  const { width, height } = canvas;
  const scale = Math.min(width / 720, height / 1560);
  const ox = (width - 720 * scale) / 2;
  const oy = (height - 1560 * scale) / 2;
  const toPx = (x, y) => [x * scale + ox, y * scale + oy];

  const ctx = canvas.getContext('2d');
  const base = canvas.cloneNode().getContext('2d');
  const { background } = await import('./studio.js');
  background(base, {
    canvas,
    applyDesignTransform(t) { t.setTransform(scale, 0, 0, scale, ox, oy); },
  });
  const backdrop = base.getImageData(0, 0, width, height).data;

  // 在字形落笔前读出其下方的真实底色（含渐变、图案），仅拦截一帧。
  const labels = [];
  const draw = ctx.fillText;
  ctx.fillText = function (text, x, y, maxWidth) {
    const size = parseFloat(this.font.match(/[\d.]+px/)[0]);
    const [px, py] = toPx(x, y);
    const pSize = size * scale;
    const pMaxW = (maxWidth || 400) * scale;
    const left = Math.max(0, Math.floor(px - pMaxW / 2));
    const top = Math.max(0, Math.floor(py - pSize));
    const rw = Math.min(width - left, Math.ceil(pMaxW) + 2);
    const rh = Math.min(height - top, Math.ceil(2 * pSize) + 2);
    if (rw > 0 && rh > 0) {
      const under = this.getImageData(left, top, rw, rh);
      labels.push({ text, x, y, maxWidth, font: this.font, left, top, under });
    }
    draw.call(this, text, x, y, maxWidth);
  };
  await new Promise(requestAnimationFrame);
  delete ctx.fillText;
  const frame = ctx.getImageData(0, 0, width, height).data;

  const linear = Array.from({ length: 256 }, (_, byte) => {
    const s = byte / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  function luminance(p, i) {
    return 0.2126 * linear[p[i]] + 0.7152 * linear[p[i + 1]] + 0.0722 * linear[p[i + 2]];
  }
  function contrast(a, b) {
    return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  }
  function rgbToLab(r, g, b) {
    const rl = linear[Math.round(r)], gl = linear[Math.round(g)], bl = linear[Math.round(b)];
    const x = (0.4124564 * rl + 0.3575761 * gl + 0.1804375 * bl) / 0.95047;
    const y = (0.2126729 * rl + 0.7151522 * gl + 0.0721750 * bl) / 1.00000;
    const z = (0.0193339 * rl + 0.1191920 * gl + 0.9503041 * bl) / 1.08883;
    const f = t => t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
    const fx = f(x), fy = f(y), fz = f(z);
    return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
  }
  function hexToRgb(hex) {
    const n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function deltaE(rgb1, rgb2) {
    const [l1, a1, b1] = rgbToLab(...rgb1);
    const [l2, a2, b2] = rgbToLab(...rgb2);
    return Math.hypot(l1 - l2, a1 - a2, b1 - b2);
  }

  let foreground = 0, dark = 0, sum = 0, backgroundSum = 0;
  let bgR = 0, bgG = 0, bgB = 0;
  for (let i = 0; i < frame.length; i += 4) {
    const light = luminance(frame, i);
    sum += light;
    backgroundSum += luminance(backdrop, i);
    bgR += backdrop[i];
    bgG += backdrop[i + 1];
    bgB += backdrop[i + 2];
    if (light < 0.2) dark++;
    if (frame[i + 3] && (Math.abs(frame[i] - backdrop[i]) > 16 ||
      Math.abs(frame[i + 1] - backdrop[i + 1]) > 16 || Math.abs(frame[i + 2] - backdrop[i + 2]) > 16)) foreground++;
  }
  const count = width * height;
  const bgMeanRgb = [bgR / count, bgG / count, bgB / count];
  const bgDeltaE = deltaE(bgMeanRgb, hexToRgb(bgTargetHex));

  // 同时在主画面四角背景纯色区采样，校验实际输出帧底色与 #FDEFF2 的 ΔE
  const cornerPts = [[4, 4], [width - 5, 4], [4, height - 5], [width - 5, height - 5]];
  let cr = 0, cg = 0, cb = 0;
  for (const [cx, cy] of cornerPts) {
    const off = 4 * (cy * width + cx);
    cr += frame[off]; cg += frame[off + 1]; cb += frame[off + 2];
  }
  const frameBgDeltaE = deltaE([cr / 4, cg / 4, cb / 4], hexToRgb(bgTargetHex));

  const mask = canvas.cloneNode().getContext('2d', { willReadFrequently: true });
  mask.textAlign = 'center';
  mask.textBaseline = 'middle';
  const ratios = labels.map(({ text, x, y, maxWidth, font, left, top, under }) => {
    mask.setTransform(1, 0, 0, 1, 0, 0);
    mask.clearRect(left, top, under.width, under.height);
    mask.setTransform(scale, 0, 0, scale, ox, oy);
    mask.font = font;
    mask.fillText(text, x, y, maxWidth);
    const coverage = mask.getImageData(left, top, under.width, under.height).data;
    let minimum = Infinity;
    for (let i = 0; i < coverage.length; i += 4) {
      if (coverage[i + 3] !== 255) continue;
      const px = left + (i / 4) % under.width;
      const py = top + Math.floor(i / 4 / under.width);
      minimum = Math.min(minimum, contrast(luminance(frame, 4 * (py * width + px)), luminance(under.data, i)));
    }
    return { text, ratio: Number.isFinite(minimum) ? minimum : 0 };
  });

  if (selected) {
    const u = selected.u || 1;
    const at = (dx, dy) => {
      const [px, py] = toPx(selected.x + dx * u, selected.y + dy * u);
      return luminance(frame, 4 * (Math.round(py) * width + Math.round(px)));
    };
    ratios.push({ text: '选色勾', ratio: contrast(at(-1.5, 4.8), at(-2, -4.5)) });
  }

  // 采样每个甲油瓶液芯区域均值 RGB，计算与颜色库定义色的 CIE76 ΔE
  const half = Math.max(1, Math.round(4 * scale));
  const colorErrors = bottles.map(({ index, name, hex, x, y }) => {
    const [fx, fy] = toPx(x, y);
    const cx = Math.round(fx), cy = Math.round(fy);
    let sr = 0, sg = 0, sb = 0, n = 0;
    for (let dy = -half; dy <= half; dy++) {
      for (let dx = -half; dx <= half; dx++) {
        const off = 4 * ((cy + dy) * width + (cx + dx));
        sr += frame[off];
        sg += frame[off + 1];
        sb += frame[off + 2];
        n++;
      }
    }
    const rendered = [sr / n, sg / n, sb / n];
    const target = hexToRgb(hex);
    return { index, name, hex, rendered: rendered.map(Math.round), deltaE: deltaE(rendered, target) };
  });

  return {
    width, height, scale,
    foreground: foreground / count,
    background: backgroundSum / count,
    bgDeltaE,
    frameBgDeltaE,
    mean: sum / count,
    dark: dark / count,
    ratios,
    colorErrors,
  };
}

// 在离屏画布真实渲染大/中/小三档圆钻并测量实际非透明像素外接半径，校验 1.6:1.2:1 比例
export async function measureGemRadii() {
  const { drawRoundGem, gemSizes, gemSizeRadii } = await import('./studio.js');
  const out = {};
  for (const sz of gemSizes) {
    const c = document.createElement('canvas');
    c.width = 160;
    c.height = 160;
    const ctx = c.getContext('2d');
    drawRoundGem(ctx, 80, 80, gemSizeRadii[sz] * 4, 2);
    const data = ctx.getImageData(0, 0, 160, 160).data;
    let maxR = 0;
    for (let y = 0; y < 160; y++) {
      for (let x = 0; x < 160; x++) {
        if (data[4 * (y * 160 + x) + 3] > 200) {
          const r = Math.hypot(x - 80, y - 80);
          if (r > maxR) maxR = r;
        }
      }
    }
    out[sz] = maxR / 4;
  }
  return out;
}

// 在离屏画布真实渲染落到甲面上的圆钻与爱心钻（覆盖全部 8 色），实测核心区域 RGB 与所选色 base 的 CIE76 ΔE
// 并验证切换颜色时落钻像素确实改变。
export async function measurePlacedGemColors() {
  const { nail, gemColors, nailShapes } = await import('./studio.js');
  const linear = Array.from({ length: 256 }, (_, byte) => {
    const s = byte / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  function rgbToLab(r, g, b) {
    const rl = linear[Math.round(r)], gl = linear[Math.round(g)], bl = linear[Math.round(b)];
    const x = (0.4124564 * rl + 0.3575761 * gl + 0.1804375 * bl) / 0.95047;
    const y = (0.2126729 * rl + 0.7151522 * gl + 0.0721750 * bl) / 1.00000;
    const z = (0.0193339 * rl + 0.1191920 * gl + 0.9503041 * bl) / 1.08883;
    const f = t => t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
    const fx = f(x), fy = f(y), fz = f(z);
    return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
  }
  function hexToRgb(hex) {
    const n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function deltaE(rgb1, rgb2) {
    const [l1, a1, b1] = rgbToLab(...rgb1);
    const [l2, a2, b2] = rgbToLab(...rgb2);
    return Math.hypot(l1 - l2, a1 - a2, b1 - b2);
  }
  const dim = nailShapes.almond;
  const gy = dim.bottom - dim.h * 0.36;
  const results = [];
  for (const shape of ['round', 'heart']) {
    for (let ci = 0; ci < gemColors.length; ci++) {
      const c = document.createElement('canvas');
      c.width = 200;
      c.height = 240;
      const ctx = c.getContext('2d');
      const sc = 2.0;
      const ox = 100, oy = 140;
      nail(ctx, {
        prep: 3, color: 4, style: 'solid', shape: 'almond',
        accessory: { shape, size: 'M', gemColor: ci, layout: 'single' },
      }, ox, oy, 0, sc, 'almond');
      const cx = Math.round(ox), cy = Math.round(oy + gy * sc);
      const d = ctx.getImageData(cx - 2, cy - 2, 5, 5).data;
      let r = 0, g = 0, b = 0, n = 0;
      for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; }
      const rgb = [r / n, g / n, b / n];
      results.push({
        shape,
        colorIndex: ci,
        name: gemColors[ci][0],
        hex: gemColors[ci][1],
        rgb: rgb.map(Math.round),
        deltaE: Number(deltaE(rgb, hexToRgb(gemColors[ci][1])).toFixed(2)),
      });
    }
  }
  return results;
}

// 对比初始不规则本甲（prep=0）与已剪磨平整本甲（prep=2）的真实渲染像素，确保视觉上明显可区分“需要修”
export async function measureIrregularVsSmooth() {
  const { hand } = await import('./studio.js');
  const { createGame } = await import('./salon.js');
  const W = 420, H = 560;
  function renderNails(nails) {
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const ctx = c.getContext('2d');
    hand(ctx, W / 2, 110, 0.88, nails, 'almond');
    return ctx.getImageData(0, 0, W, H).data;
  }
  const g = createGame(3, 0);
  const rawPx = renderNails(g.nails);
  const smoothNails = g.nails.map(n => ({ ...n, prep: 2, irregular: false }));
  const smoothPx = renderNails(smoothNails);
  let diff = 0;
  for (let i = 0; i < rawPx.length; i += 4) {
    if (Math.abs(rawPx[i] - smoothPx[i]) + Math.abs(rawPx[i + 1] - smoothPx[i + 1]) + Math.abs(rawPx[i + 2] - smoothPx[i + 2]) + Math.abs(rawPx[i + 3] - smoothPx[i + 3]) > 24) {
      diff++;
    }
  }
  return { diffPixels: diff, totalPixels: W * H, diffRatio: Number((diff / (W * H)).toFixed(4)) };
}
