// 在无头 Chrome 中运行。360×780 @2x 下，稳定帧的设计坐标与画布像素一一对应。
export async function measureFrame(selected) {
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
    const at = (dx, dy) => luminance(frame, 4 * ((selected.y + dy) * width + selected.x + dx));
    ratios.push({ text: '选色勾', ratio: contrast(at(-3, 8), at(0, -8)) });
  }
  const count = width * height;
  return { foreground: foreground / count, background: backgroundSum / count, mean: sum / count, dark: dark / count, ratios };
}
