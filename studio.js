// 9 款实拍甲油色值程序化取样自 docs/refs/nail-styles-9.jpg（3×3 行优先，取样规则见 docs/DESIGN.md）
// 每项：[名称, 基准色(base), 高光色(light), 暗部色(dark), 细闪(shimmer)]
export const inks = [
  ['薄荷绿', '#accabf', '#ccded7', '#849597', false],
  ['奶油黄', '#f6e9b2', '#f9f1cf', '#bcac8d', false],
  ['柠檬黄', '#f1d322', '#f6e476', '#b99c1b', false],
  ['薰衣草紫', '#c7bdda', '#dcd6e8', '#988cad', false],
  ['正红', '#940812', '#bd666c', '#71060e', false],
  ['深紫', '#69335f', '#a2819c', '#50264b', true],
  ['裸粉细闪', '#e4cabf', '#eeded7', '#af9597', true],
  ['珊瑚粉', '#d37073', '#e4a6a8', '#a2535b', false],
  ['青绿', '#177f89', '#6fb0b6', '#125e6d', false],
];

// 8 色施华洛世奇水晶钻色库：程序化取样自 docs/refs/rhinestone-colors-8th.jpg（8 行对角钻带，详见 docs/DESIGN.md）
// 每项：[名称, 基准色(base), 高光色(light), 暗部色(dark), 彩边火彩(fire)]
export const gemColors = [
  ['极光白', '#e2e1d4', '#f7f7f2', '#7f7e77', '#cce8ff'],
  ['樱花粉', '#dbc8be', '#f4eae5', '#7b706b', '#ffc8de'],
  ['玫红钻', '#e28f97', '#f6d2d6', '#7f5055', '#ff9ab6'],
  ['鎏金黄', '#d9cb90', '#f3edd4', '#7a7251', '#ffec8b'],
  ['香槟橘', '#d6b89b', '#f1e3d6', '#786757', '#ffd2a4'],
  ['橄榄绿', '#c3caaa', '#e8ebde', '#6d715f', '#b2f0c4'],
  ['冰川银', '#c5d6d4', '#eaf2f1', '#6e7877', '#bdeaff'],
  ['海洋蓝', '#9ac3d4', '#d5e7ef', '#566d77', '#7ad8ff'],
];

// 圆钻/爱心钻三档尺寸比例（大:中:小 = 1.6:1.2:1.0，像素半径与面积严格按档位区分）
export const gemSizes = ['S', 'M', 'L'];
export const gemSizeLabels = { S: '小', M: '中', L: '大' };
export const gemSizeRatios = { S: 1.0, M: 1.2, L: 1.6 };
export const gemSizeRadii = { S: 6.5, M: 7.8, L: 10.4 };

// 甲形尺寸定义（关卡越高甲形越修长复杂：短椭圆 → 长杏仁 → 长棺材）
export const nailShapes = {
  oval:   { name: '短椭圆', w: 35, h: 56, bottom: 26 },
  almond: { name: '长杏仁', w: 34, h: 78, bottom: 27 },
  coffin: { name: '长棺材', w: 34, h: 82, bottom: 27 },
};

// 修长手型指尖坐标（拇指到小指）
export const tips = [[-136, 268, -0.62], [-86, 58, -0.11], [0, 8, 0], [86, 52, 0.08], [136, 166, 0.14]];

// 淡樱 Pale Sakura #FDEFF2 浅粉白视觉体系（docs/refs/pale-sakura-FDEFF2.jpg）
export const theme = {
  paper: '#fdeff2', card: '#ffffff', blush: '#fee6ec',
  ink: '#543543', rose: '#9a2c4f', coral: '#ef8193',
  rim: '#f2c2ce', shadow: '#f9e3e9',
};

export function gradient(c, x, y, dx, dy, colors) {
  const g = c.createLinearGradient(x, y, dx, dy);
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
  return g;
}

export function rect(c, x, y, w, h, radius, fill, strokeColor, width = 2) {
  c.beginPath();
  c.roundRect(x, y, w, h, radius);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (strokeColor) { c.strokeStyle = strokeColor; c.lineWidth = width; c.stroke(); }
}

export function dot(c, x, y, r, color) {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fillStyle = color;
  c.fill();
}

export function label(c, font, str, x, y, size, width, color = theme.ink, bold = false) {
  c.textBaseline = 'middle';
  c.textAlign = 'center';
  c.font = (bold ? 'bold ' : '') + size + 'px ' + font;
  c.fillStyle = color;
  c.fillText(str, x, y, width);
}

export function star(c, x, y, r, color, points = 4) {
  c.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const a = Math.PI * i / points;
    const radius = i % 2 ? r * (points === 4 ? 0.26 : 0.52) : r;
    c.lineTo(x + radius * Math.sin(a), y - radius * Math.cos(a));
  }
  c.closePath();
  c.fillStyle = color;
  c.fill();
}

export function stroke(c, color, width) {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}

// 主背景：淡樱 Pale Sakura #FDEFF2，仅叠极轻淡樱点纹（采样 ΔE < 1.5，亮度 > 0.88）
export function background(c, app) {
  const { width, height } = app.canvas;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.fillStyle = theme.paper;
  c.fillRect(0, 0, width, height);
  app.applyDesignTransform(c);
  c.save();
  c.globalAlpha = 0.22;
  for (let i = -8; i < 24; i++) {
    for (let j = 0; j < 9; j++) {
      dot(c, j * 96 + (i % 2) * 48, i * 84, 2.5, theme.rim);
    }
  }
  c.restore();
}

// 施华洛世奇切面圆钻：多面星冠 + 彩边火彩 + 镜面高光（非纯色圆点）
export function drawRoundGem(c, x, y, radius, colorIdx = 0) {
  const [, base, light, dark, fire] = gemColors[colorIdx] || gemColors[0];
  c.save();
  c.translate(x, y);
  // 1. 金属托底与棱彩外圈
  c.beginPath();
  c.arc(0, 0, radius + 1.0, 0, Math.PI * 2);
  c.fillStyle = dark;
  c.fill();
  c.beginPath();
  c.arc(0, 0, radius, 0, Math.PI * 2);
  c.fillStyle = gradient(c, -radius, -radius, radius, radius, [fire, light, base, dark]);
  c.fill();

  // 2. 八面星形切面（交替明暗折射）
  for (let i = 0; i < 8; i++) {
    const a0 = (i * Math.PI) / 4;
    const a1 = a0 + Math.PI / 4;
    const am = a0 + Math.PI / 8;
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(Math.cos(a0) * radius * 0.96, Math.sin(a0) * radius * 0.96);
    c.lineTo(Math.cos(am) * radius * 0.72, Math.sin(am) * radius * 0.72);
    c.lineTo(Math.cos(a1) * radius * 0.96, Math.sin(a1) * radius * 0.96);
    c.closePath();
    c.fillStyle = i % 2 === 0 ? light : (i % 4 === 1 ? base : dark);
    c.fill();
  }

  // 3. 中央八边形台面（table facet）与棱彩折射边
  c.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + Math.PI / 8;
    const rx = Math.cos(a) * radius * 0.48;
    const ry = Math.sin(a) * radius * 0.48;
    if (i === 0) c.moveTo(rx, ry); else c.lineTo(rx, ry);
  }
  c.closePath();
  c.fillStyle = gradient(c, -radius * 0.4, -radius * 0.4, radius * 0.4, radius * 0.4, ['#ffffff', light, base]);
  c.fill();
  stroke(c, fire, Math.max(0.8, radius * 0.11));

  // 4. 施华洛世奇十字星芒与偏心高光点
  dot(c, -radius * 0.26, -radius * 0.28, Math.max(1.3, radius * 0.22), '#ffffff');
  star(c, -radius * 0.3, -radius * 0.32, radius * 0.46, '#ffffff', 4);
  c.restore();
}

// 施华洛世奇切面爱心钻
export function drawHeartGem(c, x, y, radius, colorIdx = 0) {
  const [, base, light, dark, fire] = gemColors[colorIdx] || gemColors[0];
  const s = radius / 9.0;
  function heartPath(scale) {
    const k = s * scale;
    c.beginPath();
    c.moveTo(0, 9.5 * k);
    c.bezierCurveTo(-11.5 * k, 2.8 * k, -11.8 * k, -7.2 * k, -5.2 * k, -8.8 * k);
    c.bezierCurveTo(-1.6 * k, -9.6 * k, 0, -6.2 * k, 0, -4.4 * k);
    c.bezierCurveTo(0, -6.2 * k, 1.6 * k, -9.6 * k, 5.2 * k, -8.8 * k);
    c.bezierCurveTo(11.8 * k, -7.2 * k, 11.5 * k, 2.8 * k, 0, 9.5 * k);
    c.closePath();
  }
  c.save();
  c.translate(x, y);
  // 外托底与渐变主体
  heartPath(1.1);
  c.fillStyle = dark;
  c.fill();
  heartPath(1.0);
  c.fillStyle = gradient(c, -9 * s, -8 * s, 9 * s, 9 * s, [fire, light, base, dark]);
  c.fill();
  // 左右上瓣折射切面
  c.beginPath();
  c.moveTo(0, -3.6 * s);
  c.lineTo(-7.2 * s, -5.2 * s);
  c.lineTo(-4.8 * s, 1.4 * s);
  c.lineTo(0, 7.6 * s);
  c.closePath();
  c.fillStyle = light;
  c.fill();
  c.beginPath();
  c.moveTo(0, -3.6 * s);
  c.lineTo(7.2 * s, -5.2 * s);
  c.lineTo(4.8 * s, 1.4 * s);
  c.lineTo(0, 7.6 * s);
  c.closePath();
  c.fillStyle = base;
  c.fill();
  // 中央心形台面
  heartPath(0.55);
  c.fillStyle = gradient(c, -4 * s, -4 * s, 4 * s, 5 * s, ['#ffffff', light, base]);
  c.fill();
  stroke(c, fire, Math.max(0.8, 1.0 * s));
  // 彩边描边 + 星芒
  heartPath(1.0);
  stroke(c, '#ffffff', Math.max(0.7, 0.8 * s));
  star(c, -3.5 * s, -4.2 * s, 4.4 * s, '#ffffff', 4);
  c.restore();
}

// 立体蝴蝶结配饰
export function drawBow(c, x, y, k = 1) {
  c.save();
  c.translate(x, y);
  c.scale(k, k);
  // 缎带飘尾
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side, 1);
    c.beginPath();
    c.moveTo(2, 2);
    c.lineTo(10, 14);
    c.lineTo(4, 15);
    c.lineTo(0, 5);
    c.closePath();
    c.fillStyle = '#e46285';
    c.fill();
    c.restore();
  }
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side, 1);
    c.rotate(0.12);
    rect(c, 1, -8.5, 14.5, 16, 5, '#e96888', '#ffebbd', 1.6);
    rect(c, 3, -7.2, 11.5, 12, 4, '#ff9db2');
    rect(c, 3, -1.8, 9.5, 3.6, 1.8, '#db527b');
    c.restore();
  }
  dot(c, 0, 0, 5.2, '#fff1bc');
  dot(c, -1.3, -1.4, 2.0, '#ffffff');
  c.restore();
}

// 兼容统一配饰绘制入口：支持字符串或对象 { shape, size, gemColor, layout }
export function jewel(c, spec, x, y, k = 1) {
  if (!spec) return;
  if (typeof spec === 'string') {
    if (spec === 'bow') return drawBow(c, x, y, k);
    if (spec === 'heart') return drawHeartGem(c, x, y, gemSizeRadii.M * k, 1);
    if (spec === 'pearl') {
      c.save(); c.translate(x, y); c.scale(k, k);
      dot(c, 0, 0, 11, '#d39a70');
      dot(c, 0, 0, 9.5, gradient(c, -7, -9, 6, 9, ['#fff', '#fff9e8', '#ddacbc']));
      dot(c, -3.5, -3.5, 3.5, '#fff');
      c.restore();
      return;
    }
    return drawRoundGem(c, x, y, gemSizeRadii.M * k, 0);
  }
  const { shape = 'round', size = 'M', gemColor = 0 } = spec;
  const r = (gemSizeRadii[size] || gemSizeRadii.M) * k;
  if (shape === 'bow') return drawBow(c, x, y, k * 0.92);
  if (shape === 'heart') return drawHeartGem(c, x, y, r, gemColor);
  return drawRoundGem(c, x, y, r, gemColor);
}

// 甲形路径：短椭圆（oval）、长杏仁（almond，更长更收尖）、长棺材/芭蕾甲（coffin，修长平尖）
function nailPath(c, shape, w, top, bottom) {
  const hw = w / 2;
  const h = bottom - top;
  c.beginPath();
  if (shape === 'coffin') {
    // 长棺材甲：两侧向甲尖收窄，顶部留优雅微圆平切边
    const tipHw = hw * 0.46;
    const baseCurve = bottom - h * 0.2;
    c.moveTo(-tipHw, top + 1.5);
    c.quadraticCurveTo(0, top, tipHw, top + 1.5);
    c.lineTo(hw, baseCurve);
    c.bezierCurveTo(hw, bottom - h * 0.04, hw * 0.85, bottom, 0, bottom);
    c.bezierCurveTo(-hw * 0.85, bottom, -hw, bottom - h * 0.04, -hw, baseCurve);
    c.closePath();
  } else if (shape === 'almond') {
    // 长杏仁甲：参照 docs/refs/nail-french-rhinestone-long.jpg，纤长流畅收尖
    const shoulder = top + h * 0.48;
    const baseCurve = bottom - h * 0.18;
    c.moveTo(0, top);
    c.bezierCurveTo(hw * 0.42, top + h * 0.04, hw * 0.94, shoulder - h * 0.18, hw, shoulder);
    c.bezierCurveTo(hw, baseCurve, hw * 0.88, bottom, 0, bottom);
    c.bezierCurveTo(-hw * 0.88, bottom, -hw, baseCurve, -hw, shoulder);
    c.bezierCurveTo(-hw * 0.94, shoulder - h * 0.18, -hw * 0.42, top + h * 0.04, 0, top);
    c.closePath();
  } else {
    // 短椭圆甲
    const shoulder = top + h * 0.34;
    const baseCurve = bottom - h * 0.22;
    c.moveTo(0, top);
    c.bezierCurveTo(hw * 0.76, top, hw, shoulder - h * 0.12, hw, shoulder);
    c.bezierCurveTo(hw, baseCurve, hw * 0.92, bottom, 0, bottom);
    c.bezierCurveTo(-hw * 0.92, bottom, -hw, baseCurve, -hw, shoulder);
    c.bezierCurveTo(-hw, shoulder - h * 0.12, -hw * 0.76, top, 0, top);
    c.closePath();
  }
}

// 根据甲面纵坐标 t ∈ [0, 1]（0=尖端，1=甲根）近似该高度甲面半宽，用于在不调用 clip() 下严密绘制款式与钻饰
function nailHalfWidthAt(shape, w, t) {
  const hw = w / 2;
  if (shape === 'coffin') {
    if (t < 0.8) return hw * (0.46 + (t / 0.8) * 0.52);
    return hw * Math.max(0.2, 1 - ((t - 0.8) / 0.2) * 0.42);
  }
  if (shape === 'almond') {
    if (t < 0.48) return hw * Math.pow(t / 0.48, 0.56);
    if (t < 0.82) return hw;
    return hw * Math.max(0.22, 1 - ((t - 0.82) / 0.18) * 0.48);
  }
  if (t < 0.34) return hw * Math.pow(t / 0.34, 0.48);
  if (t < 0.78) return hw;
  return hw * Math.max(0.25, 1 - ((t - 0.78) / 0.22) * 0.45);
}

// 绘制法式甲尖（不依赖 ctx.clip，严密贴合各甲形上缘曲线）
function drawFrenchTip(c, shape, w, top, bottom) {
  const h = bottom - top;
  const smileT = shape === 'oval' ? 0.34 : 0.32;
  const smileY = top + h * smileT;
  const sideHw = nailHalfWidthAt(shape, w, smileT) - 0.8;
  c.beginPath();
  if (shape === 'coffin') {
    const tipHw = (w / 2) * 0.46 - 0.5;
    c.moveTo(-tipHw, top + 1.5);
    c.quadraticCurveTo(0, top, tipHw, top + 1.5);
    c.lineTo(sideHw, smileY);
    c.quadraticCurveTo(0, smileY + h * 0.11, -sideHw, smileY);
  } else if (shape === 'almond') {
    c.moveTo(0, top + 0.6);
    c.bezierCurveTo(w * 0.2, top + h * 0.04, sideHw * 0.96, smileY - h * 0.1, sideHw, smileY);
    c.quadraticCurveTo(0, smileY + h * 0.12, -sideHw, smileY);
    c.bezierCurveTo(-sideHw * 0.96, smileY - h * 0.1, -w * 0.2, top + h * 0.04, 0, top + 0.6);
  } else {
    c.moveTo(0, top + 0.6);
    c.bezierCurveTo(w * 0.36, top + 0.6, sideHw, smileY - h * 0.08, sideHw, smileY);
    c.quadraticCurveTo(0, smileY + h * 0.1, -sideHw, smileY);
    c.bezierCurveTo(-sideHw, smileY - h * 0.08, -w * 0.36, top + 0.6, 0, top + 0.6);
  }
  c.closePath();
  c.fillStyle = gradient(c, -sideHw, top, sideHw, smileY, ['#fff7fa', '#ffffff', '#f8e9ef']);
  c.fill();
  // 微笑线细珠光描边
  c.beginPath();
  c.moveTo(-sideHw + 1, smileY);
  c.quadraticCurveTo(0, smileY + h * 0.11, sideHw - 1, smileY);
  stroke(c, '#f6dce4', 1.2);
}

// 绘制闪粉渐变（甲尖密、向下渐疏的银白碎钻闪粉，参考 hand-mixed-nude-glitter.jpg）
function drawGlitterGradient(c, shape, w, top, bottom) {
  const h = bottom - top;
  const specks = [
    [0.0, 0.10, 2.2, '#ffffff'], [-0.36, 0.16, 1.9, '#f2edf7'], [0.34, 0.17, 2.1, '#ffffff'],
    [-0.12, 0.21, 2.5, '#fff9eb'], [0.16, 0.23, 1.8, '#e3e8f8'], [-0.52, 0.26, 2.0, '#ffffff'],
    [0.50, 0.27, 2.2, '#fff5dc'], [0.02, 0.30, 2.1, '#ffffff'], [-0.30, 0.34, 1.9, '#e9ecf7'],
    [0.28, 0.35, 1.8, '#ffffff'], [-0.62, 0.38, 1.7, '#fff7e8'], [0.58, 0.39, 1.9, '#f0f4ff'],
    [-0.14, 0.43, 1.6, '#ffffff'], [0.18, 0.45, 1.7, '#fff4dc'], [-0.46, 0.49, 1.5, '#e8eef8'],
    [0.42, 0.51, 1.5, '#ffffff'], [-0.04, 0.56, 1.4, '#fff8ea'], [0.24, 0.60, 1.2, '#ffffff'],
    [-0.28, 0.63, 1.2, '#eef2fc'], [0.08, 0.70, 1.0, '#ffffff'],
  ];
  for (const [u, t, r, col] of specks) {
    const hw = Math.max(2, nailHalfWidthAt(shape, w, t) - 2.6);
    dot(c, u * hw, top + h * t, r, col);
  }
  star(c, -2, top + h * 0.20, 4.5, '#ffffff', 4);
  star(c, 5, top + h * 0.33, 3.6, '#fff8e2', 4);
}

// 绘制甲根亮片弧（沿甲根月牙排列的幻彩亮片弧）
function drawCuticleSequins(c, shape, w, top, bottom) {
  const h = bottom - top;
  const cols = ['#fff6dc', '#f6dce9', '#d8f0ff', '#fff8eb', '#ffe6f0', '#dff4ff', '#fff6dc'];
  for (let i = 0; i < 7; i++) {
    const f = (i - 3) / 3; // -1..1
    const t = 0.86 - (1 - f * f) * 0.06;
    const hw = nailHalfWidthAt(shape, w, t) - 3.2;
    const sx = f * hw * 0.86;
    const sy = top + h * t;
    dot(c, sx, sy, i === 3 ? 2.8 : 2.2, cols[i]);
    dot(c, sx - 0.6, sy - 0.6, 0.9, '#ffffff');
  }
  star(c, 0, top + h * 0.80, 4.2, '#ffffff', 4);
}

// 绘制黑波点（参考 hand-mixed-nude-glitter.jpg 的错落精致黑色波点）
function drawPolkaDots(c, shape, w, top, bottom) {
  const h = bottom - top;
  const pts = [
    [-0.22, 0.20, 2.0], [0.26, 0.27, 2.2], [-0.46, 0.38, 2.1],
    [0.06, 0.43, 2.3], [0.52, 0.49, 2.0], [-0.30, 0.58, 2.3],
    [0.24, 0.65, 2.1], [-0.48, 0.74, 1.9], [0.02, 0.78, 2.2],
    [0.44, 0.81, 1.8],
  ];
  for (const [u, t, r] of pts) {
    const hw = Math.max(2, nailHalfWidthAt(shape, w, t) - 3.2);
    dot(c, u * hw, top + h * t, r, '#2f2228');
  }
}

// 绘制猫眼光带（未拉磁前呈均匀细磁粉；拉磁后形成带角度与位置的高光丝绸光带）
function drawCatEye(c, shape, w, top, bottom, catEye) {
  const h = bottom - top;
  const cy = top + h * 0.5;
  if (!catEye || !catEye.formed) {
    // 未拉磁状态：均匀散落的细微磁粉颗粒
    const specks = [
      [-0.4, 0.24], [0.3, 0.28], [-0.2, 0.38], [0.45, 0.42],
      [-0.5, 0.52], [0.1, 0.54], [0.4, 0.64], [-0.3, 0.68],
      [0.2, 0.76], [-0.1, 0.82],
    ];
    for (const [u, t] of specks) {
      const hw = Math.max(2, nailHalfWidthAt(shape, w, t) - 3);
      dot(c, u * hw, top + h * t, 1.25, '#f2e8f8');
    }
    return;
  }
  // 已拉磁光带：沿 angle 方向、在 pos ∈ [0.15, 0.85] 处呈现丝绒光晕带
  const angle = catEye.angle ?? -0.55;
  const pos = Math.max(0.18, Math.min(0.82, catEye.pos ?? 0.5));
  const bandY = top + h * pos;
  const hw = nailHalfWidthAt(shape, w, pos) - 2.2;
  const dx = Math.cos(angle) * hw * 0.92;
  const dy = Math.sin(angle) * hw * 0.92;
  c.save();
  c.lineCap = 'round';
  // 外层宽丝绸柔光
  c.beginPath();
  c.moveTo(-dx, bandY - dy);
  c.lineTo(dx, bandY + dy);
  stroke(c, '#f8e6f4', 9.5);
  // 中层亮丝光带
  c.beginPath();
  c.moveTo(-dx * 0.88, bandY - dy * 0.88);
  c.lineTo(dx * 0.88, bandY + dy * 0.88);
  stroke(c, '#fff6fc', 5.2);
  // 核心高光细丝
  c.beginPath();
  c.moveTo(-dx * 0.74, bandY - dy * 0.74);
  c.lineTo(dx * 0.74, bandY + dy * 0.74);
  stroke(c, '#ffffff', 2.2);
  star(c, 0, bandY, 5.2, '#ffffff', 4);
  c.restore();
}

// 在甲面上贴放钻饰/蝴蝶结（支持大水钻 single、钻链 chain、满铺 full、爱心钻、蝴蝶结）
function drawNailAccessory(c, acc, shape, w, top, bottom) {
  if (!acc) return;
  const h = bottom - top;
  if (typeof acc === 'string') {
    jewel(c, acc, 0, bottom - h * 0.36, 1.0);
    return;
  }
  const { shape: kind = 'round', size = 'M', gemColor = 0, layout = 'single' } = acc;
  const r = gemSizeRadii[size] || gemSizeRadii.M;
  if (kind === 'bow') {
    drawBow(c, 0, bottom - h * 0.36, 0.92);
    return;
  }
  if (layout === 'chain') {
    // 钻链：沿甲面中部弧线排列 5 颗施华洛世奇小钻（参考 hand-mixed-nude-glitter & nail-french-rhinestone-long）
    const chainR = Math.min(r * 0.62, 4.4);
    const tCenter = 0.56;
    const hw = nailHalfWidthAt(shape, w, tCenter) - chainR - 1.2;
    for (let i = -2; i <= 2; i++) {
      const f = i / 2;
      const gx = f * hw;
      const gy = top + h * (tCenter - (1 - f * f) * 0.06);
      const stoneR = i === 0 ? chainR * 1.18 : chainR * 0.9;
      if (kind === 'heart') drawHeartGem(c, gx, gy, stoneR, gemColor);
      else drawRoundGem(c, gx, gy, stoneR, gemColor);
    }
    return;
  }
  if (layout === 'full') {
    // 满铺：错落排布的多颗施华洛世奇水晶铺满甲面中下区
    const stoneR = Math.min(r * 0.56, 4.6);
    const rows = [
      [0.36, [-0.4, 0.4]],
      [0.50, [-0.62, 0, 0.62]],
      [0.64, [-0.66, 0, 0.66]],
      [0.78, [-0.42, 0.42]],
    ];
    for (const [t, xs] of rows) {
      const hw = Math.max(4, nailHalfWidthAt(shape, w, t) - stoneR - 1.5);
      for (const u of xs) {
        if (kind === 'heart') drawHeartGem(c, u * hw, top + h * t, stoneR, gemColor);
        else drawRoundGem(c, u * hw, top + h * t, stoneR, gemColor);
      }
    }
    return;
  }
  // 单颗主钻（大/中/小圆钻或爱心钻，半径严格遵循 gemSizeRadii）
  const gy = bottom - h * 0.36;
  if (kind === 'heart') drawHeartGem(c, 0, gy, r, gemColor);
  else drawRoundGem(c, 0, gy, r, gemColor);
}

export function nail(c, n, x, y, angle, scale, shapeName = 'almond') {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale(scale, scale);
  const shape = nailShapes[n.shape || shapeName] ? (n.shape || shapeName) : 'almond';
  const dim = nailShapes[shape];
  const ink = inks[n.color] || (n.prep >= 3
    ? ['', '#ffe9e1', '#fffbf9', '#ecc0ba', false] : ['', '#f5b8ba', '#ffe3dc', '#e5959d', false]);
  const h = n.prep === 1 || n.prep === 2 ? Math.min(46, dim.h) : dim.h;
  const bottom = dim.bottom;
  const top = bottom - h;
  const w = dim.w;

  // 柔和甲缘阴影
  nailPath(c, shape, w + 2.4, top + 1.5, bottom + 1.8);
  c.fillStyle = '#dba0ab';
  c.fill();

  // 甲面主体底色
  nailPath(c, shape, w, top, bottom);
  c.fillStyle = gradient(c, -w / 2, 0, w / 2, 0, [ink[3], ink[2], ink[1], ink[1], ink[3]]);
  c.fill();
  stroke(c, '#fff6ee', 1.4);

  // 细闪甲油微粒
  if (ink[4]) {
    const specks = [
      [-6, top + h * 0.30, 1.2], [5, top + h * 0.25, 1.0],
      [7, top + h * 0.46, 1.3], [-5, top + h * 0.58, 1.1],
      [2, top + h * 0.68, 1.3], [-7, top + h * 0.74, 1.0],
      [6, top + h * 0.76, 1.1], [-1, top + h * 0.38, 1.0],
    ];
    for (const [sx, sy, sr] of specks) dot(c, sx, sy, sr, '#fff8ea');
  }

  // 款式图案层（法式 / 闪粉渐变 / 甲根亮片弧 / 黑波点 / 猫眼）
  const style = n.pattern || n.style;
  if (style === 'french') drawFrenchTip(c, shape, w, top, bottom);
  else if (style === 'glitter') drawGlitterGradient(c, shape, w, top, bottom);
  else if (style === 'cuticle') drawCuticleSequins(c, shape, w, top, bottom);
  else if (style === 'polka') drawPolkaDots(c, shape, w, top, bottom);
  if (n.style === 'cateye' || n.catEye) {
    drawCatEye(c, shape, w, top, bottom, n.catEye || (n.targetAngle !== undefined ? { formed: true, angle: n.targetAngle, pos: n.targetPos ?? 0.5 } : null));
  }

  // 纵向弧形玻璃高光带（打磨磨砂阶段 prep === 2 时隐藏）
  if (n.prep !== 2) {
    c.save();
    c.beginPath();
    c.moveTo(-w * 0.23, top + h * 0.16);
    c.quadraticCurveTo(-w * 0.31, top + h * 0.46, -w * 0.21, top + h * 0.68);
    c.lineCap = 'round';
    stroke(c, '#fff7f3', 3.0);
    dot(c, -w * 0.14, top + h * 0.11, 2.0, '#ffffff');
    c.restore();
  }

  // 未烘干水润提示光晕（提醒需照 UV 灯）
  if (n.wet) {
    dot(c, w * 0.22, top + h * 0.22, 3.0, '#ffe8f8');
    dot(c, w * 0.22, top + h * 0.22, 1.5, '#ffffff');
  }

  // 钻饰与蝴蝶结层
  if (n.accessory) drawNailAccessory(c, n.accessory, shape, w, top, bottom);

  // 已固化闪光星标
  if (n.cured && !n.wet) star(c, 12, top + 12, 8, '#ffffff');
  c.restore();
}

function arcLine(c, x, y, w, bend, color, thickness) {
  c.beginPath();
  c.moveTo(x - w, y);
  c.quadraticCurveTo(x, y + bend, x + w, y);
  stroke(c, color, thickness);
}

// 修长手型轮廓（参考 hand-mixed-nude-glitter.jpg，纤长手指、柔润肤色）
function silhouette(c) {
  c.beginPath();
  c.moveTo(-54, 473);
  c.bezierCurveTo(-48, 417, -86, 398, -110, 356);
  c.bezierCurveTo(-126, 330, -144, 304, -160, 278);
  c.bezierCurveTo(-182, 240, -146, 222, -122, 244);
  c.bezierCurveTo(-108, 256, -96, 272, -88, 275);
  c.bezierCurveTo(-72, 280, -96, 208, -98, 158);
  c.bezierCurveTo(-102, 128, -110, 82, -112, 58);
  c.bezierCurveTo(-116, 14, -68, 10, -61, 51);
  c.bezierCurveTo(-55, 84, -46, 140, -37, 194);
  c.bezierCurveTo(-30, 220, -26, 188, -27, 168);
  c.bezierCurveTo(-28, 114, -27, 42, -25, 5);
  c.bezierCurveTo(-22, -38, 22, -38, 25, 5);
  c.bezierCurveTo(27, 46, 26, 120, 29, 178);
  c.bezierCurveTo(31, 206, 38, 208, 40, 178);
  c.bezierCurveTo(46, 124, 54, 80, 60, 48);
  c.bezierCurveTo(68, 8, 113, 11, 111, 53);
  c.bezierCurveTo(109, 94, 99, 142, 100, 212);
  c.bezierCurveTo(101, 248, 108, 202, 113, 165);
  c.bezierCurveTo(119, 128, 158, 128, 158, 165);
  c.bezierCurveTo(157, 204, 148, 242, 144, 283);
  c.bezierCurveTo(139, 342, 102, 371, 104, 433);
  c.lineTo(106, 470);
  c.closePath();
}

function knuckles(c, i) {
  const [x, y, a] = tips[i];
  c.save();
  c.translate(x, y);
  c.rotate(a);
  const l = [67, 158, 212, 172, 92][i];
  const width = i === 4 ? 21 : 24;
  c.beginPath();
  c.moveTo(-width, 2);
  c.bezierCurveTo(-width, -40, width, -41, width, 2);
  c.lineTo(width - 1, l * 0.67);
  c.quadraticCurveTo(13, l + 22, -5, l);
  c.quadraticCurveTo(-width, l * 0.83, -width, 2);
  c.fillStyle = gradient(c, -width, 0, width, 0, ['#ce676322', '#fff4e075', '#fff4e030', '#ae454428']);
  c.fill();
  c.lineCap = 'round';
  arcLine(c, 0, 44, 11, -4, '#ae4c4a52', 1.6);
  arcLine(c, 1, 49, 7, -3, '#ae4c4a3d', 1.2);
  if (i > 0 && i < 4) {
    arcLine(c, 0, 106, 13, 6, '#bf61544e', 1.8);
    arcLine(c, 0, 111, 9, 5, '#bf61543d', 1.3);
  }
  if (i === 2) {
    // 纤细银白素圈戒指（呼应 hand-mixed-nude-glitter.jpg）
    arcLine(c, 0, 140, 23, 8, '#b9bcc8', 5.5);
    arcLine(c, 0, 139, 23, 8, '#f4f6fb', 3.4);
    arcLine(c, -4, 139, 10, 4, '#ffffff', 1.8);
  }
  if (i === 3) {
    arcLine(c, -1, 132, 24, 8, '#ca895e', 6);
    arcLine(c, -1, 131, 24, 8, '#f6c46c', 4.2);
    dot(c, 0, 139, 9.5, '#d09248');
    drawRoundGem(c, 0, 138, 6.2, 0);
  }
  c.restore();
}

export function hand(c, x, y, k, nails, shapeName = 'almond') {
  c.save();
  c.translate(x, y);
  c.scale(k, k);
  c.save();
  c.translate(5, 9);
  silhouette(c);
  c.globalAlpha = 0.16;
  c.fillStyle = theme.coral;
  c.fill();
  c.restore();
  silhouette(c);
  c.fillStyle = gradient(c, -142, 72, 136, 100, ['#f8cfc3', '#ffeae0', '#fff4ee', '#ffe4d9', '#f7c8be']);
  c.fill();
  stroke(c, '#dfa39d', 1.8);
  for (let i = 0; i < 5; i++) knuckles(c, i);
  // 淡粉绸缎袖口与珍珠细手链
  const satin = gradient(c, -70, 0, 118, 0, ['#f5b5c5', '#ffdce5', '#fff4f6', '#ffccd9', '#f2aac0']);
  rect(c, -71, 445, 192, 48, 20, satin, '#e594a9');
  for (let i = 0; i < 10; i++) {
    const sx = -53 + 17.5 * i;
    rect(c, sx - 3.5, 452, 6.5, 38, 3.5, '#ffd4da');
    dot(c, sx, 446, 10, '#fff7ee');
    dot(c, sx, 445, 3.5, '#e6a68d');
  }
  arcLine(c, 24, 419, 82, 30, '#d69766', 5.5);
  arcLine(c, 24, 419, 82, 30, '#ffdd8d', 2.8);
  for (let i = -5; i <= 5; i++) {
    jewel(c, 'pearl', 24 + 15 * i, 422 - 0.45 * i * i, 0.56);
  }
  drawBow(c, 24, 438, 1.5);
  nails.forEach((n, i) => nail(c, n, ...tips[i], i === 4 ? 0.88 : 1, shapeName));
  c.restore();
}

export function well(c, x, y, selected, r = 40) {
  dot(c, x, y + 3, r, theme.shadow);
  dot(c, x, y, r + 1, selected ? theme.rose : theme.rim);
  dot(c, x, y, selected ? r - 4 : r - 1, selected ? theme.blush : theme.card);
}

// 甲油瓶中央液面采样锚点（相对于热区中心的偏移系数，供视觉 ΔE 测试对齐真实渲染液芯）
export function bottleCorePoint(box, selected = false) {
  const u = Math.min(box.w, box.h) / 88;
  const lift = selected ? -4 * u : 0;
  return {
    x: box.x + box.w / 2,
    y: box.y + box.h / 2 + lift + 17 * u,
  };
}

// 选中态徽章中心点（用于验证高对比度勾选标记）
export function bottleCheckPoint(box) {
  const u = Math.min(box.w, box.h) / 88;
  return {
    x: Math.round(box.x + box.w / 2 + 23 * u),
    y: Math.round(box.y + box.h / 2 - 24 * u),
  };
}

function bottleGlassPath(c, bw, top, bot, shoulder) {
  const hw = bw / 2;
  c.beginPath();
  c.moveTo(-hw * 0.42, top);
  c.lineTo(hw * 0.42, top);
  c.quadraticCurveTo(hw, top + 1, hw, shoulder);
  c.lineTo(hw * 0.96, bot - 8);
  c.quadraticCurveTo(hw * 0.94, bot, hw * 0.62, bot);
  c.lineTo(-hw * 0.62, bot);
  c.quadraticCurveTo(-hw * 0.94, bot, -hw * 0.96, bot - 8);
  c.lineTo(-hw, shoulder);
  c.quadraticCurveTo(-hw, top + 1, -hw * 0.42, top);
  c.closePath();
}

// 真实甲油瓶造型：玻璃瓶身装满该颜色甲油、瓶盖、瓶颈、玻璃高光与液面起伏
export function bottle(c, box, i, selected, phase = 0) {
  const [, base, light, dark, shimmer] = inks[i];
  const u = Math.min(box.w, box.h) / 88;
  const cx = box.x + box.w / 2;
  const cy = box.y + box.h / 2;
  const lift = selected ? -4 * u : 0;

  c.save();
  if (selected) {
    rect(c, box.x + 2, box.y + 2, box.w - 4, box.h - 4, 18 * u, '#ffe4ec', theme.rose, 2.8);
    star(c, cx - 28 * u, cy - 26 * u, 6.5 * u, '#f6b84c', 4);
  } else {
    rect(c, box.x + 3, box.y + 3, box.w - 6, box.h - 6, 16 * u, '#fffafc', '#f0cfd8', 1.4);
  }

  c.translate(cx, cy + lift);
  c.scale(u, u);

  c.beginPath();
  c.ellipse(0, selected ? 39 : 36.5, selected ? 23 : 25, selected ? 4.2 : 5, 0, 0, Math.PI * 2);
  c.fillStyle = selected ? '#efb6c7' : theme.shadow;
  c.fill();

  rect(c, -8.5, -14.5, 17, 10, 3, gradient(c, -8.5, 0, 8.5, 0, ['#ead4dc', '#ffffff', '#f6e3ea', '#d6b4c1']), '#b88595', 1.4);
  rect(c, -2, -13, 4, 8, 1.5, '#c99ba9');

  c.beginPath();
  c.moveTo(-9, -37);
  c.quadraticCurveTo(0, -39.5, 9, -37);
  c.lineTo(11, -15);
  c.lineTo(-11, -15);
  c.closePath();
  c.fillStyle = gradient(c, -11, 0, 11, 0, ['#e8c6d1', '#fffbf9', '#f7e0e7', '#cfa1b1']);
  c.fill();
  stroke(c, selected ? theme.rose : '#9d6b7d', selected ? 1.8 : 1.5);
  rect(c, -5.5, -35, 3, 18, 1.5, '#fffcfd');
  rect(c, -11.5, -17.5, 23, 4.2, 2, gradient(c, -11, 0, 11, 0, ['#d9a252', '#fff0be', '#e7ba6d']), '#b07b38', 1);

  bottleGlassPath(c, 54, -5.5, 36.5, 6.5);
  c.fillStyle = gradient(c, -27, 0, 27, 0, ['#f3dde5', '#ffffff', '#fffafd', '#eed3dd']);
  c.fill();

  const wave = Math.sin(phase * 2.4 + i * 1.15) * (selected ? 2.4 : 1.7);
  const wave2 = Math.cos(phase * 2.0 + i * 0.9) * (selected ? 1.8 : 1.3);
  const liqTop = 2.6;
  const liqL = -22.5, liqR = 22.5, liqBot = 31.2;

  function liquidPath(topLeftY, cp1y, cp2y, topRightY) {
    c.beginPath();
    c.moveTo(liqL, topLeftY);
    c.bezierCurveTo(-8, cp1y, 8, cp2y, liqR, topRightY);
    c.lineTo(liqR - 0.8, liqBot - 6);
    c.quadraticCurveTo(liqR - 1.2, liqBot, liqR - 7.5, liqBot);
    c.lineTo(liqL + 7.5, liqBot);
    c.quadraticCurveTo(liqL + 1.2, liqBot, liqL + 0.8, liqBot - 6);
    c.closePath();
  }

  liquidPath(liqTop + 0.4 + wave * 0.5, liqTop - 3.6 + wave2, liqTop + 3.4 - wave2, liqTop - 0.4 - wave * 0.5);
  c.fillStyle = light;
  c.fill();

  liquidPath(liqTop + 2.8 - wave * 0.45, liqTop + 5.8 + wave, liqTop - 1.4 - wave, liqTop + 2.2 + wave * 0.45);
  const liqGrad = c.createLinearGradient(liqL, 0, liqR, 0);
  liqGrad.addColorStop(0, dark);
  liqGrad.addColorStop(0.16, base);
  liqGrad.addColorStop(0.84, base);
  liqGrad.addColorStop(1, dark);
  c.fillStyle = liqGrad;
  c.fill();

  if (shimmer) {
    const specks = [
      [-14, 12, 1.3], [14, 13, 1.2], [-14, 24, 1.3], [13, 25, 1.2],
      [-9, 27, 1.1], [9, 9, 1.1],
    ];
    for (const [sx, sy, sr] of specks) dot(c, sx, sy, sr, '#fff9eb');
  }

  c.beginPath();
  c.moveTo(-19, liqTop + 2.7 - wave * 0.35);
  c.bezierCurveTo(-7, liqTop + 5.3 + wave * 0.9, 8, liqTop - 0.8 - wave * 0.9, 19, liqTop + 2.1 + wave * 0.35);
  c.lineCap = 'round';
  stroke(c, '#fff8fb', 1.5);

  rect(c, -16, 32.3, 32, 2.5, 1.2, '#ffffff');
  c.beginPath();
  c.moveTo(-20.2, 4.5);
  c.quadraticCurveTo(-22, 16, -20.2, 27.5);
  c.lineCap = 'round';
  stroke(c, '#fffcfd', 3.0);
  dot(c, -18.5, 0.2, 1.9, '#ffffff');
  c.beginPath();
  c.moveTo(20.6, 7.5);
  c.lineTo(20.1, 25.5);
  c.lineCap = 'round';
  stroke(c, '#fff5f8', 1.5);

  bottleGlassPath(c, 54, -5.5, 36.5, 6.5);
  stroke(c, selected ? theme.rose : '#ae7c8c', selected ? 2.4 : 1.7);
  c.restore();

  if (selected) {
    const badge = bottleCheckPoint(box);
    const br = 12 * u;
    dot(c, badge.x, badge.y, br + 1.5, theme.rose);
    dot(c, badge.x, badge.y, br, theme.card);
    c.beginPath();
    c.moveTo(badge.x - 6.5 * u, badge.y + 0.2 * u);
    c.lineTo(badge.x - 1.5 * u, badge.y + 5.2 * u);
    c.lineTo(badge.x + 7 * u, badge.y - 4.2 * u);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    stroke(c, theme.rose, 3.6 * u);
  }
}

export function swatch(c, x, y, i, selected, phase = 0) {
  bottle(c, { x: x - 44, y: y - 44, w: 88, h: 88 }, i, selected, phase);
}

export function mat(c, x, y, w, h, phase) {
  const radius = Math.min(w / 2, h / 2);
  const satin = gradient(c, x, y - h / 2, x, y + h / 2, ['#fff6f8', '#ffffff', '#fff3f6']);
  rect(c, x - w / 2, y - h / 2, w, h, radius, satin, theme.rim, 2);
  rect(c, x - w / 2 + 10, y - h / 2 + 10, w - 20, h - 20, radius - 10, null, theme.card, 2.5);
  for (let i = 0; i < 6; i++) {
    const a = (i - 2.5) / 3;
    const sx = x + Math.cos(a * 1.1) * (i % 2 ? 1 : -1) * w * 0.46;
    const sy = y + a * h * 0.5;
    star(c, sx, sy, 9 + 6 * Math.sin(phase * 3 + i * 5), '#fffef3');
  }
}
