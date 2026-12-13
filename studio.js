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

// 保留订单的形状键，建构甲统一用正视杏仁轮廓，按关卡改变延长量。
export const nailShapes = {
  oval:   { name: '长杏仁', w: 26, h: 68, bottom: 27 },
  almond: { name: '长杏仁', w: 26, h: 74, bottom: 27 },
  coffin: { name: '超长杏仁', w: 26, h: 80, bottom: 27 },
};

// 左手手背，从小指到拇指。锚点位于指腹圆头的起点，甲根始终贴合手指。
export const tips = [[-122, 115, 0], [-62, 23, 0], [0, -9, 0], [60, 29, 0], [122, 212, 0]];
export const nailScales = [1.00, 1.16, 1.23, 1.19, 1.24];
const webs = [250, 229, 233, 311];
const joints = [72, 115, 128, 110, 56];
const radii = [20, 23.8, 26, 25.5, 26];
const pads = [19, 21.5, 22.8, 22, 23.5];
const roots = [24, 28, 29, 27, 29];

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

// 杏仁尖端与甲根均水平相切，两侧平顺收束。剪后短甲保留较圆的前缘。
function nailPath(c, shape, w, top, bottom, fullness = 0.42) {
  const hw = w / 2;
  const h = bottom - top;
  const short = shape === 'oval';
  const shoulder = top + h * (short ? 0.37 : 0.61);
  const crown = hw * (short ? 0.78 : fullness);
  c.beginPath();
  c.moveTo(0, top);
  c.bezierCurveTo(crown, top, hw, shoulder - h * 0.27, hw, shoulder);
  c.bezierCurveTo(hw, bottom - 13, hw * 0.88, bottom, 0, bottom);
  c.bezierCurveTo(-hw * 0.88, bottom, -hw, bottom - 13, -hw, shoulder);
  c.bezierCurveTo(-hw, shoulder - h * 0.27, -crown, top, 0, top);
  c.closePath();
}

// 杏仁甲各高度的可绘制半宽，供图案和钻饰定位。
function nailHalfWidthAt(w, t) {
  const hw = w / 2;
  if (t < 0.53) return hw * Math.sqrt(t / 0.53);
  if (t < 0.82) return hw;
  return hw * Math.max(0.22, 1 - ((t - 0.82) / 0.18) * 0.48);
}

function drawFrenchTip(c, w, top, bottom) {
  const h = bottom - top;
  const smileY = top + h * 0.32;
  const sideHw = nailHalfWidthAt(w, 0.32) - 0.5;
  c.beginPath();
  c.moveTo(0, top + 0.6);
  c.bezierCurveTo(w * 0.2, top + 0.6, sideHw * 0.96, smileY - h * 0.1, sideHw, smileY);
  c.quadraticCurveTo(0, smileY + h * 0.12, -sideHw, smileY);
  c.bezierCurveTo(-sideHw * 0.96, smileY - h * 0.1, -w * 0.2, top + 0.6, 0, top + 0.6);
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
function drawGlitterGradient(c, w, top, bottom) {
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
    const hw = Math.max(2, nailHalfWidthAt(w, t) - 2.6);
    dot(c, u * hw, top + h * t, r, col);
  }
  star(c, -2, top + h * 0.20, 4.5, '#ffffff', 4);
  star(c, 5, top + h * 0.33, 3.6, '#fff8e2', 4);
}

// 绘制甲根亮片弧（沿甲根月牙排列的幻彩亮片弧）
function drawCuticleSequins(c, w, top, bottom) {
  const h = bottom - top;
  const cols = ['#fff6dc', '#f6dce9', '#d8f0ff', '#fff8eb', '#ffe6f0', '#dff4ff', '#fff6dc'];
  for (let i = 0; i < 7; i++) {
    const f = (i - 3) / 3; // -1..1
    const t = 0.86 - (1 - f * f) * 0.06;
    const hw = nailHalfWidthAt(w, t) - 3.2;
    const sx = f * hw * 0.86;
    const sy = top + h * t;
    dot(c, sx, sy, i === 3 ? 2.8 : 2.2, cols[i]);
    dot(c, sx - 0.6, sy - 0.6, 0.9, '#ffffff');
  }
  star(c, 0, top + h * 0.80, 4.2, '#ffffff', 4);
}

// 绘制黑波点（参考 hand-mixed-nude-glitter.jpg 的错落精致黑色波点）
function drawPolkaDots(c, w, top, bottom) {
  const h = bottom - top;
  const pts = [
    [-0.22, 0.20, 2.0], [0.26, 0.27, 2.2], [-0.46, 0.38, 2.1],
    [0.06, 0.43, 2.3], [0.52, 0.49, 2.0], [-0.30, 0.58, 2.3],
    [0.24, 0.65, 2.1], [-0.48, 0.74, 1.9], [0.02, 0.78, 2.2],
    [0.44, 0.81, 1.8],
  ];
  for (const [u, t, r] of pts) {
    const hw = Math.max(2, nailHalfWidthAt(w, t) - 3.2);
    dot(c, u * hw, top + h * t, r, '#2f2228');
  }
}

// 绘制猫眼光带（未拉磁前呈均匀细磁粉；拉磁后形成带角度与位置的高光丝绸光带）
function drawCatEye(c, w, top, bottom, catEye) {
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
      const hw = Math.max(2, nailHalfWidthAt(w, t) - 3);
      dot(c, u * hw, top + h * t, 1.25, '#f2e8f8');
    }
    return;
  }
  // 已拉磁光带：沿 angle 方向、在 pos ∈ [0.15, 0.85] 处呈现丝绒光晕带
  const angle = catEye.angle ?? -0.55;
  const pos = Math.max(0.18, Math.min(0.82, catEye.pos ?? 0.5));
  const bandY = top + h * pos;
  const hw = nailHalfWidthAt(w, pos) - 2.2;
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
function drawNailAccessory(c, acc, w, top, bottom) {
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
    const hw = nailHalfWidthAt(w, tCenter) - chainR - 1.2;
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
      const hw = Math.max(4, nailHalfWidthAt(w, t) - stoneR - 1.5);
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
  const dim = nailShapes[n.shape || shapeName] || nailShapes.almond;
  const isNatural = typeof n.prep === 'number' && n.prep < 3;
  const bottom = dim.bottom;
  const w = dim.w;

  // 初始长度仍来自原始档案。用轻微饱满度差表现待修的弧边，保留两剪的中间态。
  if (isNatural && n.prep === 0) {
    const remaining = n.trimNeed > 1 && n.trimDone > 0 ? 0.52 : 1;
    const h = 41 + (11 + 15 * ((n.rawLength ?? 1) - 0.84)) * remaining;
    const top = bottom - h;
    const fullness = 0.49 + (n.rawSkew || 0) * 0.32 * remaining;
    nailPath(c, 'almond', w, top, bottom, fullness);
    const bed = c.createLinearGradient(0, top, 0, bottom);
    bed.addColorStop(0, '#fff9f1');
    bed.addColorStop(0.32, '#ffe9e1');
    bed.addColorStop(0.56, '#fac4bf');
    bed.addColorStop(1, '#df9095');
    c.fillStyle = bed;
    c.fill();
    stroke(c, '#bb7379', 0.66);
    c.fillStyle = gradient(c, -w / 2, 0, w / 2, 0,
      ['#b5636940', '#ffffff53', '#fff6f022', '#fffaf52b', '#ac555c42']);
    c.fill();
    c.beginPath();
    c.moveTo(-4, top + h * 0.19);
    c.quadraticCurveTo(-8, top + h * 0.39, -7, top + h * 0.66);
    c.lineCap = 'round';
    stroke(c, '#ffffffce', 1.8);
    dot(c, -3, top + h * 0.13, 1, '#fff');
    arcLine(c, 0, bottom - 5, 7, -4, '#fff5ee40', 2);
    arcLine(c, 0, bottom - 3, 6, 2, '#fff8f58c', 0.9);
    dot(c, 7, bottom - 16, 0.9, '#fff5eb');
    c.restore();
    return;
  }

  // 2. 已修剪未打磨（prep === 1）或已打磨平整/已涂黏合甲油胶（prep === 2）的本甲
  if (isNatural) {
    const h = n.overClipped ? 35 : 41;
    const top = bottom - h;
    nailPath(c, 'oval', w + 1.4, top + 1, bottom + 1.1);
    c.fillStyle = gradient(c, 0, top, 0, bottom, ['#a35b5400', '#a35b5442']);
    c.fill();

    const natInk = n.prep === 2
      ? ['', '#f8cbc8', '#ffebe6', '#e49da4', false]
      : ['', '#f5b8ba', '#ffe3dc', '#e5959d', false];
    nailPath(c, 'oval', w, top, bottom);
    c.fillStyle = gradient(c, -w / 2, 0, w / 2, 0, [natInk[3], natInk[2], natInk[1], natInk[1], natInk[3]]);
    c.fill();
    stroke(c, n.prep === 1 ? '#b97884' : '#fff4ee', 0.85);

    if (n.prep === 1) {
      // 刚剪完是哑光短甲，打磨后提亮。
      arcLine(c, 0, top + 7, w * 0.32, -6, '#fff1ea', 2);
    } else if (n.gel) {
      // 已涂甲油胶黏合剂：通透晶亮湿胶光膜，等待贴合建构甲片
      nailPath(c, 'oval', w - 3, top + 2, bottom - 2);
      c.save();
      c.globalAlpha *= 0.45;
      c.fillStyle = '#fff5fa';
      c.fill();
      c.restore();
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
  const ink = inks[n.color] || ['', '#f1c3c2', '#ffebe6', '#cd858c', false];
  const h = dim.h;
  const top = bottom - h;

  // 柔和甲缘阴影
  nailPath(c, 'almond', w + 1.4, top + 1, bottom + 1.1);
  c.fillStyle = gradient(c, 0, top, 0, bottom, ['#a35b5400', '#a35b5442']);
  c.fill();

  // 甲面主体底色
  nailPath(c, 'almond', w, top, bottom);
  c.fillStyle = gradient(c, -w / 2, 0, w / 2, 0, [ink[3], ink[2], ink[1], ink[1], ink[3]]);
  c.fill();
  stroke(c, n.color == null ? '#c7888b' : '#fff6ee', 0.65);
  c.fillStyle = gradient(c, 0, top, 0, bottom, ['#fffdf738', '#fffcf500', '#772f401d']);
  c.fill();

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
  if (style === 'french') drawFrenchTip(c, w, top, bottom);
  else if (style === 'glitter') drawGlitterGradient(c, w, top, bottom);
  else if (style === 'cuticle') drawCuticleSequins(c, w, top, bottom);
  else if (style === 'polka') drawPolkaDots(c, w, top, bottom);
  if (n.style === 'cateye' || n.catEye) {
    drawCatEye(c, w, top, bottom, n.catEye || (n.targetAngle !== undefined ? { formed: true, angle: n.targetAngle, pos: n.targetPos ?? 0.5 } : null));
  }

  // 纵向弧形玻璃高光带
  c.save();
  c.beginPath();
  c.moveTo(-w * 0.13, top + h * 0.15);
  c.quadraticCurveTo(-w * 0.28, top + h * 0.34, -w * 0.24, top + h * 0.62);
  c.lineCap = 'round';
  stroke(c, gradient(c, 0, top, 0, bottom, ['#fff9f888', '#fffefa', '#fff8f400', '#fff8f400']), 1.6);
  dot(c, -w * 0.10, top + h * 0.1, 1.2, '#ffffff');
  arcLine(c, 0, bottom - 4, 6, 2, '#fff5ef5e', 0.8);
  c.restore();

  // 未烘干水润提示光晕（提醒需照 UV 灯）
  if (n.wet) {
    dot(c, w * 0.22, top + h * 0.22, 3.0, '#ffe8f8');
    dot(c, w * 0.22, top + h * 0.22, 1.5, '#ffffff');
  }

  // 钻饰与蝴蝶结层
  if (n.accessory) drawNailAccessory(c, n.accessory, w, top, bottom);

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

// 右侧腕缘到拇指根。两段为同一三次曲线的等分，接点曲率连续。
export function thumbBasePath(c) {
  c.moveTo(70, 496);
  c.bezierCurveTo(70, 468.5, 90.25, 445.25, 110.5, 417.875);
  c.bezierCurveTo(130.75, 390.5, 151, 359, 151, 315);
}

// 每条缝在指根处收窄成圆弧，两个端点分别与相邻指侧竖直相切。
function webRadius(i) {
  return (tips[i + 1][0] - roots[i + 1] - tips[i][0] - roots[i]) / 2;
}

export function silhouetteOpenPath(c) {
  c.beginPath();
  thumbBasePath(c);
  for (let i = 4; i >= 0; i--) {
    const [x, y] = tips[i];
    const r = radii[i], tip = pads[i], base = roots[i];
    const right = i === 4 ? 315 : webs[i] - webRadius(i);
    const left = i === 0 ? webs[0] : webs[i - 1] - webRadius(i - 1);
    const joint = y + joints[i];
    // 近节、关节、末节分别定宽。两侧沿同一条竖轴，蹼高可以不同。
    const waist = joint - joints[i] * 0.27;
    const neck = r - (i === 4 ? 1 : 1.6);
    c.bezierCurveTo(x + base, right - 17, x + r, joint + 18, x + r, joint);
    c.bezierCurveTo(x + r, joint - 11, x + neck, waist + 9, x + neck, waist);
    c.bezierCurveTo(x + neck, waist - 16, x + tip, y + 17, x + tip, y);
    c.bezierCurveTo(x + tip, y - tip * 1.35, x - tip, y - tip * 1.35, x - tip, y);
    c.bezierCurveTo(x - tip, y + 17, x - neck, waist - 16, x - neck, waist);
    c.bezierCurveTo(x - neck, waist + 9, x - r, joint - 11, x - r, joint);
    c.bezierCurveTo(x - r, joint + 18, x - base, left - 17, x - base, left);
    if (i) {
      const radius = webRadius(i - 1);
      const mid = x - base - radius;
      const k = radius * 0.552285;
      c.bezierCurveTo(x - base, left + k, mid + k, left + radius, mid, left + radius);
      c.bezierCurveTo(mid - k, left + radius, mid - radius, left + k, mid - radius, left);
    }
  }
  c.bezierCurveTo(-146, 283, -130, 311, -130, 340);
  c.bezierCurveTo(-130, 389, -102, 438, -102, 496);
}

function silhouette(c) {
  silhouetteOpenPath(c);
  c.closePath();
}

// 将径向光斑拉成椭圆，以透明尾端把指节、掌骨和手腕衔接起来。
function wash(c, x, y, rx, ry, color, alpha, tilt = 0) {
  c.save();
  c.translate(x, y);
  c.rotate(tilt);
  c.scale(rx, ry);
  softBlush(c, 0, 0, 1, color, alpha);
  c.restore();
}

function knuckles(c, i) {
  const [x, y] = tips[i];
  const r = radii[i];
  const length = Math.min(webs[i - 1] ?? Infinity, webs[i] ?? Infinity) - y;
  const joint = joints[i];
  c.save();
  c.translate(x, y);
  // 偏左上方的窗光。两侧色温不一样，暗侧延续到掌骨。
  const mid = length / 2;
  wash(c, -5, mid, r * 0.81, mid + 15, '255,251,236', 0.57);
  wash(c, r * 0.62, mid, r * 0.35, mid + 12, '146,72,63', 0.24);
  wash(c, -r * 0.68, mid, r * 0.28, mid + 9, '185,92,78', 0.22);
  wash(c, 0, 13, pads[i], 32, '188,70,78', 0.48);
  wash(c, 4, 25, pads[i] * 0.78, 13, '158,62,64', 0.29);
  wash(c, -3, 38, 15, 9, '255,245,230', 0.57);
  for (const j of (i === 4 ? [joint] : [joint * 0.45, joint])) {
    wash(c, 1, j, r, 22, '164,92,75', 0.22);
    wash(c, -5, j - 6, 14, 10, '255,242,227', 0.32);
    wash(c, 0, j + 11, 16, 10, '255,244,224', 0.4);
    c.save();
    c.translate(0, j);
    c.rotate((i - 2) * 0.036);
    arcLine(c, -2, -3, r * 0.38, -3, '#99534236', 0.75);
    arcLine(c, 1, 0, r * 0.46, -1.4, '#89473536', 0.72);
    arcLine(c, 2, 3, r * 0.34, 1.7, '#9b554930', 0.8);
    arcLine(c, 1, 4, r * 0.3, 1.5, '#fff6e66a', 0.95);
    c.restore();
  }
  if (i === 2) {
    c.lineCap = 'butt';
    c.scale(1.48, 1);
    wash(c, 1, 199, 18, 9, '119,62,49', 0.38);
    const metal = gradient(c, -18, 0, 18, 0, ['#ae8683', '#fffdf3', '#726979', '#e7d4ce', '#fff', '#846c6c']);
    arcLine(c, 0, 197, 18, 6, '#946860', 4.7);
    arcLine(c, 0, 197, 18, 6, metal, 3.8);
    arcLine(c, -6, 197, 6, 1.5, '#fff', 1);
    star(c, -10, 198, 3.7, '#fff', 4);
  }
  c.restore();
}

function handBack(c) {
  wash(c, -43, 344, 107, 126, '255,246,228', 0.35);
  // 指缝的暗部在掌背上逐渐消失。肌腱从每个掌指关节向腕部会聚。
  for (const [i, y, tilt] of [[0, 272, -0.41], [1, 262, -0.19], [2, 254, 0.09], [3, 263, 0.32]]) {
    const x = tips[i][0];
    const cx = x - 74 * Math.sin(tilt);
    wash(c, x, y - 12, 25, 40, '188,101,81', 0.21);
    wash(c, x - 4, y - 15, 18, 24, '255,248,228', 0.58);
    wash(c, cx + 12, y + 70, 16, 108, '144,77,66', 0.17, tilt);
    wash(c, cx, y + 70, 16, 107, '255,251,234', 0.52, tilt);
    const edge = x + roots[i] + webRadius(i);
    wash(c, edge, webs[i] + 6, 11, 24, '141,69,60', 0.21, tilt);
  }
  // 虎口阴影沿拇指掌骨收尖。
  wash(c, 64, 346, 19, 67, '131,62,50', 0.18, 0.59);
  wash(c, 79, 325, 6, 32, '139,64,56', 0.33, 0.52);
  wash(c, 99, 339, 25, 73, '255,246,226', 0.61, 0.49);
  wash(c, 33, 388, 37, 72, '237,136,114', 0.21, 0.38);
  wash(c, -21, 444, 43, 69, '255,242,226', 0.42);
}

export function hand(c, x, y, k, nails, shapeName = 'almond', scaleY = k) {
  c.save();
  c.translate(x, y);
  c.scale(k, scaleY);
  // 柔和浅樱投影
  c.save();
  c.translate(3, 3);
  silhouette(c);
  c.globalAlpha *= 0.10;
  c.fillStyle = gradient(c, 0, 450, 0, 495, ['#d992a0', '#d992a000']);
  c.fill();
  c.restore();

  silhouette(c);
  c.fillStyle = gradient(c, -144, 0, 150, 0, ['#edbcae', '#f8d7c9', '#fbe0d2', '#fee4d9', '#faded1', '#f5cfbf', '#eab2a4']);
  c.fill();
  silhouetteOpenPath(c);
  stroke(c, gradient(c, 0, 458, 0, 496, ['#a6574c74', '#a6574c00']), 0.72);

  for (let i = 0; i < 5; i++) knuckles(c, i);
  handBack(c);

  // 极细玫瑰金细链手链（严密收在细手腕内侧，衬托细腕而不加宽）
  c.save();
  c.lineCap = 'round';
  c.scale(1.5, 1);
  arcLine(c, -10, 465, 57, 12, '#b35e543b', 3);
  const gold = gradient(c, -67, 0, 47, 0, ['#b47860', '#f0c4a4', '#bf805c', '#f6ceae', '#ac6d53']);
  arcLine(c, -10, 464, 57, 12, gold, 2.2);
  arcLine(c, -10, 463.4, 57, 12, '#fff1d8', 0.9);
  for (const offset of [-10, 0, 10]) {
    const r = offset ? 2.4 : 4;
    dot(c, offset - 10, 470, r, '#bf835e');
    dot(c, offset - 10, 469.6, r - 0.8, '#fff4e0');
    dot(c, offset - 10.7, 468.8, r / 3, '#ffffff');
  }
  star(c, -8, 468, 4, '#fff', 4);
  c.restore();

  // 手腕底部沿轮廓内部轻柔雾化过渡（无外溢矩形边，消除生硬截断感）
  c.save();
  silhouette(c);
  const fade = c.createLinearGradient(0, 469, 0, 496);
  fade.addColorStop(0, 'rgba(255,248,250,0)');
  fade.addColorStop(1, 'rgba(253,239,242,0.98)');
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
