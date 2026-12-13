// 在无头 Chrome 中运行。360×780 @2x 下，稳定帧的设计坐标与画布像素一一对应。
export async function measureFrame(selected, bottles = []) {
  const canvas = document.querySelector('canvas');
  const { width, height } = canvas;
  const ctx = canvas.getContext('2d');
  const base = canvas.cloneNode().getContext('2d');
  const { background } = await import('./studio.js');
  background(base, { canvas, applyDesignTransform() {} });
  const backdrop = base.getImageData(0, 0, width, height).data;

  // 在字形落笔前读出其下方的真实底色（含渐变、图案），仅拦截一帧。
  const labels = [];
  const draw = ctx.fillText;
  ctx.fillText = function (text, x, y, maxWidth) {
    const size = parseFloat(this.font.match(/[\d.]+px/)[0]);
    const left = Math.floor(x - maxWidth / 2), top = Math.floor(y - size);
    const under = this.getImageData(left, top, Math.ceil(maxWidth) + 1, Math.ceil(2 * size));
    labels.push({ text, x, y, maxWidth, font: this.font, left, top, under });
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
  for (let i = 0; i < frame.length; i += 4) {
    const light = luminance(frame, i);
    sum += light;
    backgroundSum += luminance(backdrop, i);
    if (light < 0.2) dark++;
    if (frame[i + 3] && (Math.abs(frame[i] - backdrop[i]) > 16 ||
      Math.abs(frame[i + 1] - backdrop[i + 1]) > 16 || Math.abs(frame[i + 2] - backdrop[i + 2]) > 16)) foreground++;
  }

  // 透明画布复绘字形生成覆盖掩码，排除抗锯齿边缘。前景取最终画面，不读取主题色常量。
  const mask = canvas.cloneNode().getContext('2d', { willReadFrequently: true });
  mask.textAlign = 'center';
  mask.textBaseline = 'middle';
  const ratios = labels.map(({ text, x, y, maxWidth, font, left, top, under }) => {
    mask.clearRect(left, top, under.width, under.height);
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
    // 勾的下折点内侧与同一白色圆片上方空白，均避开边缘。
    const u = selected.u || 1;
    const at = (dx, dy) => luminance(frame, 4 * ((Math.round(selected.y + dy * u)) * width + Math.round(selected.x + dx * u)));
    ratios.push({ text: '选色勾', ratio: contrast(at(-1.5, 4.8), at(-2, -4.5)) });
  }

  // 采样每个甲油瓶液芯 9×9 区域均值 RGB，计算与颜色库定义色的 CIE76 ΔE
  const colorErrors = bottles.map(({ index, name, hex, x, y }) => {
    const cx = Math.round(x), cy = Math.round(y);
    let sr = 0, sg = 0, sb = 0, n = 0;
    for (let dy = -4; dy <= 4; dy++) {
      for (let dx = -4; dx <= 4; dx++) {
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

  const count = width * height;
  return { foreground: foreground / count, background: backgroundSum / count, mean: sum / count, dark: dark / count, ratios, colorErrors };
}
