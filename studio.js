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

// 甲形尺寸定义（关卡越高甲形越修长复杂：短椭圆 → 长杏仁 → 长棺材；宽度贴合更纤细指型）
export const nailShapes = {
  oval:   { name: '短椭圆', w: 25, h: 56, bottom: 25 },
  almond: { name: '长杏仁', w: 25, h: 88, bottom: 29 },
  coffin: { name: '长棺材', w: 25, h: 92, bottom: 29 },
};

// 拇指锚点沿回弯的远节，中段向外展开。
export const tips = [[-105.75, 235, 0.14], [-72, 38, -0.095], [0, -10, 0], [67, 30, 0.072], [118, 148, 0.122]];
export const nailScales = [0.89, 0.96, 1.0, 0.95, 0.78];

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

// 施华洛世奇切面圆钻：多面星冠 + 彩边火彩 + 镜面高光（中央台面忠实还原所选钻色 base，实测 ΔE ≤ 8）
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
  c.fillStyle = gradient(c, -radius, -radius, radius, radius, [light, base, base, dark]);
  c.fill();

  // 2. 八面星形切面（交替明暗折射，凸显所选钻色饱和度）
  for (let i = 0; i < 8; i++) {
    const a0 = (i * Math.PI) / 4;
    const a1 = a0 + Math.PI / 4;
    const am = a0 + Math.PI / 8;
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(Math.cos(a0) * radius * 0.96, Math.sin(a0) * radius * 0.96);
    c.lineTo(Math.cos(am) * radius * 0.74, Math.sin(am) * radius * 0.74);
    c.lineTo(Math.cos(a1) * radius * 0.96, Math.sin(a1) * radius * 0.96);
    c.closePath();
    c.fillStyle = i % 2 === 0 ? base : (i % 4 === 1 ? light : dark);
    c.fill();
  }

  // 3. 中央八边形台面（table facet）以基准钻色 base 实心呈色 + 棱彩折射边
  c.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + Math.PI / 8;
    const rx = Math.cos(a) * radius * 0.56;
    const ry = Math.sin(a) * radius * 0.56;
    if (i === 0) c.moveTo(rx, ry); else c.lineTo(rx, ry);
  }
  c.closePath();
  c.fillStyle = base;
  c.fill();
  stroke(c, fire, Math.max(0.8, radius * 0.11));

  // 4. 施华洛世奇十字星芒与左上偏心高光点（位于冠部外缘，不冲淡台面核心呈色）
  dot(c, -radius * 0.48, -radius * 0.48, Math.max(1.1, radius * 0.16), '#ffffff');
  star(c, -radius * 0.52, -radius * 0.52, radius * 0.34, '#ffffff', 4);
  c.restore();
}

// 施华洛世奇切面爱心钻（多色可选，心形台面忠实还原所选钻色 base，实测 ΔE ≤ 8）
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
  c.fillStyle = gradient(c, -9 * s, -8 * s, 9 * s, 9 * s, [light, base, base, dark]);
  c.fill();
  // 左右上瓣折射切面
  c.beginPath();
  c.moveTo(0, -3.6 * s);
  c.lineTo(-7.6 * s, -5.2 * s);
  c.lineTo(-5.0 * s, 1.6 * s);
  c.lineTo(0, 8.0 * s);
  c.closePath();
  c.fillStyle = light;
  c.fill();
  c.beginPath();
  c.moveTo(0, -3.6 * s);
  c.lineTo(7.6 * s, -5.2 * s);
  c.lineTo(5.0 * s, 1.6 * s);
  c.lineTo(0, 8.0 * s);
  c.closePath();
  c.fillStyle = dark;
  c.fill();
  // 中央心形台面（基准钻色 base 饱满呈色 + 棱彩折射边）
  heartPath(0.64);
  c.fillStyle = base;
  c.fill();
  stroke(c, fire, Math.max(0.8, 1.0 * s));
  // 外缘高光描边 + 左上星芒
  heartPath(1.0);
  stroke(c, '#ffffff', Math.max(0.7, 0.75 * s));
  star(c, -4.6 * s, -5.0 * s, 3.6 * s, '#ffffff', 4);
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
    // 长杏仁甲：参照 docs/refs/hand-mixed-nude-glitter.jpg，纤长柔润微圆收尖（不尖锐扎手）
    const shoulder = top + h * 0.46;
    const baseCurve = bottom - h * 0.18;
    c.moveTo(0, top);
    c.bezierCurveTo(hw * 0.54, top + h * 0.02, hw * 0.96, shoulder - h * 0.16, hw, shoulder);
    c.bezierCurveTo(hw, baseCurve, hw * 0.88, bottom, 0, bottom);
    c.bezierCurveTo(-hw * 0.88, bottom, -hw, baseCurve, -hw, shoulder);
    c.bezierCurveTo(-hw * 0.96, shoulder - h * 0.16, -hw * 0.54, top + h * 0.02, 0, top);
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

// 初始不规则本甲轮廓（长短不一、斜断边与锯齿缺口，视觉上一眼看出需要修剪与打磨）
function irregularNailPath(c, w, top, bottom, skew, notches) {
  const hw = w / 2;
  const h = bottom - top;
  const baseCurve = bottom - Math.min(12, h * 0.24);
  const leftY = top + skew * hw * 1.65;
  const rightY = top - skew * hw * 1.65;
  const sorted = [...(notches || [])].sort((a, b) => a.u - b.u);

  c.beginPath();
  c.moveTo(-hw, baseCurve);
  c.lineTo(-hw * 1.02, leftY + 4);
  c.lineTo(-hw * 0.86, leftY);
  for (const nt of sorted) {
    const nx = nt.u * hw;
    const baseEdgeY = leftY + ((nt.u + 1) / 2) * (rightY - leftY);
    c.lineTo(nx - 2.6, baseEdgeY - 0.8);
    c.lineTo(nx, baseEdgeY + nt.depth);
    c.lineTo(nx + 2.6, baseEdgeY - 0.6);
  }
  c.lineTo(hw * 0.86, rightY);
  c.lineTo(hw * 1.02, rightY + 4);
  c.lineTo(hw, baseCurve);
  c.bezierCurveTo(hw, bottom - h * 0.04, hw * 0.88, bottom, 0, bottom);
  c.bezierCurveTo(-hw * 0.88, bottom, -hw, bottom - h * 0.04, -hw, baseCurve);
  c.closePath();
}

export function nail(c, n, x, y, angle, scale, shapeName = 'almond') {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale(scale, scale);
  const shape = nailShapes[n.shape || shapeName] ? (n.shape || shapeName) : 'almond';
  const dim = nailShapes[shape];
  const isNatural = typeof n.prep === 'number' && n.prep < 3;
  const bottom = dim.bottom;
  const w = dim.w;

  // 1. 初始不规则本甲（prep === 0）：长短不一、斜断与缺口明显，一眼可见需要修剪
  if (isNatural && n.prep === 0) {
    const remainRatio = n.trimNeed > 1 && n.trimDone > 0 ? 0.52 : 1.0;
    const rawLen = n.rawLength || 1.25;
    const effLen = 1 + (rawLen - 1) * remainRatio;
    const h = Math.max(32, Math.round(42 * effLen));
    const top = bottom - h;
    const skew = (n.rawSkew || 0.14) * remainRatio;
    const notches = (n.notches && n.notches.length ? n.notches : [{ u: -0.35, depth: 5 }, { u: 0.32, depth: 4.5 }])
      .map(nt => ({ u: nt.u, depth: nt.depth * (0.65 + 0.35 * remainRatio) }));

    // 投影
    irregularNailPath(c, w + 2, top + 1.5, bottom + 1.8, skew, notches);
    c.fillStyle = '#d397a2';
    c.fill();

    // 自然甲床粉肉色 + 过长参差泛白游离缘
    irregularNailPath(c, w, top, bottom, skew, notches);
    const bedGrad = c.createLinearGradient(0, top, 0, bottom);
    bedGrad.addColorStop(0, '#f6eee4');
    bedGrad.addColorStop(0.28, '#f0dfd4');
    bedGrad.addColorStop(0.42, '#f3b7ba');
    bedGrad.addColorStop(1, '#e89ca4');
    c.fillStyle = bedGrad;
    c.fill();
    stroke(c, '#b97884', 1.5);

    // 明显缺口裂纹与毛糙断边提示线
    const leftY = top + skew * (w / 2) * 1.65;
    const rightY = top - skew * (w / 2) * 1.65;
    for (const nt of notches) {
      const nx = nt.u * (w / 2);
      const ey = leftY + ((nt.u + 1) / 2) * (rightY - leftY);
      c.beginPath();
      c.moveTo(nx - 2.6, ey - 0.5);
      c.lineTo(nx, ey + nt.depth);
      c.lineTo(nx + 2.6, ey - 0.5);
      stroke(c, '#9a4f61', 1.4);
    }
    // 顶部虚线目标修剪参照线（若过长需要剪）
    if (h > 44) {
      c.save();
      c.setLineDash([3, 3]);
      c.beginPath();
      c.moveTo(-w * 0.48, bottom - 42);
      c.lineTo(w * 0.48, bottom - 42);
      stroke(c, '#a53659', 1.3);
      c.restore();
    }
    c.restore();
    return;
  }

  // 2. 已修剪未打磨（prep === 1）或已打磨平整/已涂黏合甲油胶（prep === 2）的本甲
  if (isNatural) {
    const h = n.overClipped ? 35 : 42;
    const top = bottom - h;
    nailPath(c, 'oval', w + 2, top + 1.5, bottom + 1.8);
    c.fillStyle = '#dba0ab';
    c.fill();

    const natInk = n.prep === 2
      ? ['', '#f8cbc8', '#ffebe6', '#e49da4', false]
      : ['', '#f5b8ba', '#ffe3dc', '#e5959d', false];
    nailPath(c, 'oval', w, top, bottom);
    c.fillStyle = gradient(c, -w / 2, 0, w / 2, 0, [natInk[3], natInk[2], natInk[1], natInk[1], natInk[3]]);
    c.fill();
    stroke(c, n.prep === 1 ? '#b97884' : '#fff4ee', 1.4);

    if (n.prep === 1) {
      // 刚剪完仍有毛刺锯齿感与待打磨纹路（提示使用磨甲片）
      c.beginPath();
      for (let i = -3; i <= 3; i++) {
        const bx = (i / 3) * (w * 0.36);
        const by = top + 2.5 + (i % 2 ? 2.4 : 0);
        if (i === -3) c.moveTo(bx, by); else c.lineTo(bx, by);
      }
      stroke(c, '#a95f70', 1.4);
      for (let k = 0; k < 3; k++) {
        c.beginPath();
        c.moveTo(-w * 0.24, top + 11 + k * 6);
        c.lineTo(w * 0.24, top + 9 + k * 6);
        stroke(c, '#d796a0', 1.0);
      }
    } else if (n.gel) {
      // 已涂甲油胶黏合剂：通透晶亮湿胶光膜，等待贴合建构甲片
      nailPath(c, 'oval', w - 3, top + 2, bottom - 2);
      c.fillStyle = 'rgba(255, 245, 250, 0.45)';
      c.fill();
      c.beginPath();
      c.moveTo(-w * 0.22, top + h * 0.18);
      c.quadraticCurveTo(-w * 0.28, top + h * 0.48, -w * 0.18, top + h * 0.72);
      c.lineCap = 'round';
      stroke(c, '#ffffff', 3.0);
      dot(c, w * 0.18, top + h * 0.26, 2.8, '#ffe6f6');
      dot(c, w * 0.18, top + h * 0.26, 1.4, '#ffffff');
    }
    c.restore();
    return;
  }

  // 3. 已粘合建构甲片（prep === 3）及成品预览甲
  const ink = inks[n.color] || ['', '#ffe9e1', '#fffbf9', '#ecc0ba', false];
  const h = dim.h;
  const top = bottom - h;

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

  // 纵向弧形玻璃高光带
  c.save();
  c.beginPath();
  c.moveTo(-w * 0.23, top + h * 0.16);
  c.quadraticCurveTo(-w * 0.31, top + h * 0.46, -w * 0.21, top + h * 0.68);
  c.lineCap = 'round';
  stroke(c, '#fff7f3', 2.8);
  dot(c, -w * 0.14, top + h * 0.11, 1.9, '#ffffff');
  c.restore();

  // 未烘干水润提示光晕（提醒需照 UV 灯）
  if (n.wet) {
    dot(c, w * 0.22, top + h * 0.22, 3.0, '#ffe8f8');
    dot(c, w * 0.22, top + h * 0.22, 1.5, '#ffffff');
  }

  // 钻饰与蝴蝶结层
  if (n.accessory) drawNailAccessory(c, n.accessory, shape, w, top, bottom);

  // 已固化闪光星标
  if (n.cured && !n.wet) star(c, 11, top + 12, 7.5, '#ffffff');
  c.restore();
}

function arcLine(c, x, y, w, bend, color, thickness) {
  c.beginPath();
  c.moveTo(x - w, y);
  c.quadraticCurveTo(x, y + bend, x + w, y);
  stroke(c, color, thickness);
}

function softBlush(c, x, y, r, color = '244,174,178', alpha = 0.22) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${color},${alpha})`);
  g.addColorStop(0.55, `rgba(${color},${(alpha * 0.42).toFixed(3)})`);
  g.addColorStop(1, `rgba(${color},0)`);
  c.fillStyle = g;
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
}

// 从腕缘到拇指关节用一条连续三次曲线，末端切线沿远节转向掌内。
export function thumbBasePath(c) {
  c.moveTo(-50, 496);
  c.bezierCurveTo(-51, 420, -133, 324, -129, 275);
  // 第二段起始切矢为上一段末端的 1/5，法向二阶导数为 1/25，保持曲率连续。
  c.bezierCurveTo(-128.2, 265.2, -123.56, 252.38, -122, 232);
}

function silhouetteOpenPath(c) {
  c.beginPath();
  thumbBasePath(c);
  c.bezierCurveTo(-120.44, 211.62, -88, 209, -88, 232);
  // 关节内侧稍收，向虎口自然放宽，再接回食指掌骨。
  c.bezierCurveTo(-88, 249, -93, 267, -93, 275);
  c.bezierCurveTo(-93, 287, -85, 301, -82, 318);
  c.bezierCurveTo(-79, 335, -72, 345, -73, 326);
  c.bezierCurveTo(-74, 307, -78, 290, -72, 266);
  c.bezierCurveTo(-70, 258, -69.5, 254, -70, 248);
  // 食指外侧（更长更纤细，紧贴 tips[1] = [-72, 38, -0.095]）
  c.bezierCurveTo(-75, 192, -82, 118, -89, 46);
  c.bezierCurveTo(-92, 12, -59, 8, -54, 42);
  // 食指内侧至食-中宽舒指缝（加大指缝呼吸感）
  c.bezierCurveTo(-49, 104, -43, 180, -34, 236);
  c.bezierCurveTo(-31, 248, -23, 248, -20, 234);
  // 中指左侧（更修长纤细笔直，紧贴 tips[2] = [0, -10, 0]）
  c.bezierCurveTo(-20, 174, -19, 76, -17.5, -4);
  c.bezierCurveTo(-16, -38, 16, -38, 17.5, -4);
  // 中指右侧至中-无名宽舒指缝
  c.bezierCurveTo(19, 76, 20, 174, 20, 232);
  c.bezierCurveTo(23, 246, 32, 246, 36, 232);
  // 无名指左侧（更长更细，紧贴 tips[3] = [67, 30, 0.072]）
  c.bezierCurveTo(44, 172, 49, 92, 50, 36);
  c.bezierCurveTo(52, 2, 83, 6, 83, 38);
  // 无名指右侧至无名-小指深宽指缝（拉长小指并加大指缝）
  c.bezierCurveTo(81, 108, 77, 198, 76, 276);
  c.bezierCurveTo(77, 292, 90, 292, 95, 276);
  // 小指左侧（纤细秀长，紧贴 tips[4] = [118, 148, 0.122]）
  c.bezierCurveTo(100, 238, 104, 190, 105, 148);
  c.bezierCurveTo(108, 118, 133, 122, 132, 152);
  // 小指外侧至更窄掌外缘与超细收腕
  c.bezierCurveTo(129, 200, 121, 250, 112, 298);
  c.bezierCurveTo(104, 348, 86, 392, 66, 440);
  c.bezierCurveTo(58, 462, 58, 478, 60, 496);
}

// 纤细美女手型闭合轮廓
function silhouette(c) {
  silhouetteOpenPath(c);
  c.closePath();
}

// 拇指位于手掌侧后方。沿弯曲的指腹铺柔光，在虎口内收一小片接触阴影。
function thumbShading(c) {
  c.save();
  softBlush(c, -107, 254, 15, '231,139,141', 0.25);
  softBlush(c, -112, 273, 16, '255,250,244', 0.57);
  softBlush(c, -111, 285, 16, '236,158,151', 0.13);
  softBlush(c, -103, 304, 15, '255,251,245', 0.44);
  // 用手轮廓填径向渐变，避免把阴影画进虎口留白。
  const shade = c.createRadialGradient(-79, 331, 0, -79, 331, 32);
  shade.addColorStop(0, '#ba64573d');
  shade.addColorStop(0.55, '#c9796916');
  shade.addColorStop(1, '#c9796900');
  silhouette(c);
  c.fillStyle = shade;
  c.fill();
  c.beginPath();
  c.moveTo(-76, 335);
  c.bezierCurveTo(-72, 341, -73, 353, -69, 369);
  c.bezierCurveTo(-76, 353, -79, 340, -76, 335);
  c.fillStyle = gradient(c, -76, 335, -69, 369, ['#bb6e6530', '#bf7e7314', '#bf7e7300']);
  c.fill();
  c.lineCap = 'round';
  arcLine(c, -111, 280, 7, -2.6, '#cb838033', 1.1);
  c.restore();
}

function knuckles(c, i) {
  if (i === 0) return thumbShading(c);
  const [x, y, a] = tips[i];
  c.save();
  c.translate(x, y);
  c.rotate(a);
  const l = [204, 248, 212, 136][i - 1];
  const width = [16.5, 18.0, 16.0, 13.5][i - 1];
  // 纤细指身圆柱柔光与浅通透侧影
  c.beginPath();
  c.moveTo(-width, 2);
  c.bezierCurveTo(-width, -26, width, -26, width, 2);
  c.lineTo(width + 0.4, l * 0.78);
  c.quadraticCurveTo(5, l + 14, -4, l);
  c.quadraticCurveTo(-width - 0.4, l * 0.82, -width, 2);
  c.fillStyle = gradient(c, -width, 0, width, 0, ['#e4a6a216', '#ffffff70', '#fffaf63a', '#d998951a']);
  c.fill();

  // 指尖甲根处柔和羽化粉红晕（径向渐变无硬边）
  softBlush(c, 0, 26, width * 1.12, '244,166,170', 0.15);

  // 极浅柔的关节弧纹（若有若无，不显老）
  c.lineCap = 'round';
  arcLine(c, 0, 58, width * 0.40, -2.2, '#cf949024', 1.0);
  if (i > 0 && i < 4) {
    arcLine(c, 0, 136, width * 0.46, 3.2, '#cf949020', 1.05);
  }
  if (i === 2) {
    // 极简纤细铂金/银色素圈戒指（贴合更细的中指）
    arcLine(c, 0, 188, 18.2, 4.6, '#a7adbd', 3.8);
    arcLine(c, 0, 187.2, 18.2, 4.6, '#f5f7fd', 2.2);
    arcLine(c, -4, 186.8, 8, 2.0, '#ffffff', 1.3);
  }
  c.restore();
}

export function hand(c, x, y, k, nails, shapeName = 'almond') {
  c.save();
  c.translate(x, y);
  c.scale(k, k);
  // 柔和浅樱投影
  c.save();
  c.translate(4, 8);
  silhouette(c);
  c.globalAlpha = 0.12;
  c.fillStyle = '#d992a0';
  c.fill();
  c.restore();

  // 浅通透冷暖瓷肌主体渐变
  silhouette(c);
  c.fillStyle = gradient(c, -124, 90, 118, 120, ['#f7d9d2', '#fff1eb', '#fff9f6', '#ffefe9', '#f3d1ca']);
  c.fill();

  // 仅描左右与指尖轮廓，不封手腕底部硬横边
  silhouetteOpenPath(c);
  stroke(c, '#e4b8b3', 1.25);

  // 手背纤细掌骨肌腱柔光与径向羽化指节通透红晕
  c.save();
  c.lineCap = 'round';
  for (const [x0, y0, x1, y1] of [
    [-42, 260, -20, 400],
    [-2, 254, 4, 404],
    [36, 260, 22, 404],
    [78, 294, 44, 400],
  ]) {
    c.beginPath();
    c.moveTo(x0, y0);
    c.lineTo(x1, y1);
    stroke(c, '#ffffff38', 8);
    stroke(c, '#ffffff58', 2.8);
  }
  for (const [kx, ky] of [[-50, 258], [-1, 252], [48, 258], [90, 296]]) {
    softBlush(c, kx, ky, 20, '242,165,170', 0.15);
  }
  c.restore();

  for (let i = 0; i < 5; i++) knuckles(c, i);

  // 极细玫瑰金细链手链（严密收在超细手腕内侧，衬托细腕而不加宽）
  c.save();
  c.lineCap = 'round';
  arcLine(c, 5, 464, 47, 12, '#dfb18f', 2.0);
  arcLine(c, 5, 463.4, 47, 12, '#fff1d8', 0.9);
  dot(c, 5, 470, 3.4, '#e6b892');
  dot(c, 5, 470, 2.4, '#fff9ef');
  dot(c, 4.3, 469.2, 0.9, '#ffffff');
  c.restore();

  // 手腕底部沿轮廓内部轻柔雾化过渡（无外溢矩形边，消除生硬截断感）
  c.save();
  silhouette(c);
  const fade = c.createLinearGradient(0, 480, 0, 502);
  fade.addColorStop(0, 'rgba(255,248,250,0)');
  fade.addColorStop(1, 'rgba(255,248,250,0.68)');
  c.fillStyle = fade;
  c.fill();
  c.restore();

  nails.forEach((n, i) => nail(c, n, ...tips[i], nailScales[i], shapeName));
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
