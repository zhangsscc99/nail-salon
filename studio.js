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
export const tips = [[-140, 265, -0.64], [-90, 64, -0.12], [0, 12, 0], [90, 57, 0.09], [140, 170, 0.15]];
export const theme = {
  paper: '#fff7f8', card: '#ffffff', blush: '#ffe1e6',
  ink: '#593b48', rose: '#a53659', coral: '#ef8193',
  rim: '#f3beca', shadow: '#f7dae1',
};

export function gradient(c, x, y, dx, dy, colors) {
  const g = c.createLinearGradient(x, y, dx, dy);
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
  return g;
}

export function rect(c, x, y, w, h, radius, fill, stroke, width = 2) {
  c.beginPath();
  c.roundRect(x, y, w, h, radius);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(); }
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

export function background(c, app) {
  const { width, height } = app.canvas;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.fillStyle = gradient(c, 0, 0, width * 0.4, height, ['#fdf3f4', theme.paper, '#fffbfb', theme.paper, '#fdf3f4']);
  c.fillRect(0, 0, width, height);
  app.applyDesignTransform(c);
  c.save();
  c.globalAlpha = 0.32;
  for (let i = -10; i < 25; i++) {
    for (let j = 0; j < 9; j++) {
      dot(c, j * 95 + (i % 2) * 47, i * 80, 3, theme.rim);
    }
  }
  c.restore();
}

export function jewel(c, kind, x, y, k) {
  c.save();
  c.translate(x, y);
  c.scale(k, k);
  if (kind === 'bow') {
    for (const side of [-1, 1]) {
      c.save();
      c.scale(side, 1);
      c.rotate(0.12);
      rect(c, 1, -9, 15, 17, 5, '#e96888', '#ffebbd');
      rect(c, 3, -8, 12, 13, 4, '#ff9db2');
      rect(c, 3, -2, 10, 4, 2, '#db527b');
      c.restore();
    }
    dot(c, 0, 0, 5, '#fff1bc');
  } else if (kind === 'pearl') {
    dot(c, 0, 0, 13, '#d39a70');
    dot(c, 0, 0, 11, gradient(c, -8, -10, 7, 10, ['#fff','#fff9e8','#ddacbc']));
    dot(c, -4, -4, 4, '#fff');
  } else {
    star(c, 0, 0, 18, '#da9b6e', 8);
    dot(c, 0, 0, 14, '#fffbf7');
    star(c, 0, 0, 13, '#628fd0', 6);
    star(c, 0, 0, 10, '#8ae8fa', 5);
    star(c, -3, -4, 9, '#fff');
  }
  c.restore();
}

// 椭圆偏长甲型路径（参考 docs/refs/nail-styles-9.jpg：修长微收尖的椭圆形甲面）
function nailPath(c, w, top, bottom) {
  const hw = w / 2;
  const h = bottom - top;
  const shoulder = top + h * 0.34;
  const baseCurve = bottom - h * 0.22;
  c.beginPath();
  c.moveTo(0, top);
  c.bezierCurveTo(hw * 0.72, top, hw, shoulder - h * 0.12, hw, shoulder);
  c.bezierCurveTo(hw, baseCurve, hw * 0.92, bottom, 0, bottom);
  c.bezierCurveTo(-hw * 0.92, bottom, -hw, baseCurve, -hw, shoulder);
  c.bezierCurveTo(-hw, shoulder - h * 0.12, -hw * 0.72, top, 0, top);
  c.closePath();
}

export function nail(c, n, x, y, angle, scale) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale(scale, scale);
  const ink = inks[n.color] || (n.prep >= 3
    ? ['', '#ffe6dc', '#fffbf7', '#eebdb7', false] : ['', '#f4afb0', '#ffded5', '#e48e96', false]);
  const h = n.prep === 1 || n.prep === 2 ? 46 : 68;
  const bottom = 27;
  const top = bottom - h;
  const w = 36;
  // Soft cuticle / side shadow
  nailPath(c, w + 2.4, top + 1.5, bottom + 1.8);
  c.fillStyle = '#d98b97';
  c.fill();
  // Main elongated oval nail body
  nailPath(c, w, top, bottom);
  c.fillStyle = gradient(c, -w / 2, 0, w / 2, 0, [ink[3], ink[2], ink[1], ink[1], ink[3]]);
  c.fill();
  stroke(c, '#fff6ee', 1.5);
  // Subtle fine shimmer specks for shimmer finishes (e.g. 裸粉细闪 / 深紫), drawn inside nail interior without clip/alpha
  if (ink[4]) {
    const specks = [
      [-6, top + h * 0.30, 1.2], [5, top + h * 0.25, 1.0],
      [7, top + h * 0.46, 1.3], [-5, top + h * 0.58, 1.1],
      [2, top + h * 0.68, 1.3], [-7, top + h * 0.74, 1.0],
      [6, top + h * 0.76, 1.1], [-1, top + h * 0.38, 1.0],
    ];
    for (const [sx, sy, sr] of specks) dot(c, sx, sy, sr, '#fff8ea');
  }
  // Curved longitudinal gloss ribbon (omitted in matte filed prep===2 state)
  if (n.prep !== 2) {
    c.save();
    c.beginPath();
    c.moveTo(-w * 0.24, top + h * 0.16);
    c.quadraticCurveTo(-w * 0.32, top + h * 0.44, -w * 0.22, top + h * 0.64);
    c.lineCap = 'round';
    stroke(c, '#fff7f3', 3.2);
    dot(c, -w * 0.15, top + h * 0.11, 2.2, '#ffffff');
    c.restore();
  }
  if (n.accessory) jewel(c, n.accessory, 0, bottom - h * 0.36, 1.02);
  if (n.cured) star(c, 13, top + 10, 8.5, '#fff');
  c.restore();
}

export function stroke(c, color, width) {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}

function arcLine(c, x, y, w, bend, color, thickness) {
  c.beginPath();
  c.moveTo(x - w, y);
  c.quadraticCurveTo(x, y + bend, x + w, y);
  stroke(c, color, thickness);
}

// One silhouette keeps the finger webs, knuckles and wrist continuous.
function silhouette(c) {
  c.beginPath();
  c.moveTo(-58, 473);
  c.bezierCurveTo(-51, 417, -88, 398, -113, 356);
  c.bezierCurveTo(-128, 330, -148, 303, -164, 276);
  c.bezierCurveTo(-188, 238, -150, 219, -126, 241);
  c.bezierCurveTo(-111, 254, -99, 271, -91, 275);
  c.bezierCurveTo(-74, 280, -101, 209, -102, 161);
  c.bezierCurveTo(-106, 132, -114, 88, -117, 64);
  c.bezierCurveTo(-121, 18, -72, 14, -65, 55);
  c.bezierCurveTo(-58, 87, -49, 142, -39, 194);
  c.bezierCurveTo(-32, 221, -28, 190, -29, 170);
  c.bezierCurveTo(-31, 118, -30, 47, -28, 9);
  c.bezierCurveTo(-25, -36, 25, -36, 28, 9);
  c.bezierCurveTo(30, 50, 29, 123, 32, 180);
  c.bezierCurveTo(34, 207, 41, 209, 43, 180);
  c.bezierCurveTo(49, 127, 57, 85, 63, 52);
  c.bezierCurveTo(71, 10, 118, 13, 116, 56);
  c.bezierCurveTo(114, 97, 103, 143, 104, 212);
  c.bezierCurveTo(105, 248, 112, 203, 117, 167);
  c.bezierCurveTo(123, 130, 164, 130, 164, 167);
  c.bezierCurveTo(163, 206, 154, 242, 149, 283);
  c.bezierCurveTo(144, 342, 106, 371, 108, 433);
  c.lineTo(110, 470);
  c.closePath();
}

function knuckles(c, i) {
  const [x, y, a] = tips[i];
  c.save();
  c.translate(x, y);
  c.rotate(a);
  const l = [67, 155, 209, 170, 90][i];
  const width = i === 4 ? 22 : 26;
  // Tapered side lighting and slim joint creases.
  c.beginPath();
  c.moveTo(-width, 2);
  c.bezierCurveTo(-width, -42, width, -43, width, 2);
  c.lineTo(width - 1, l * 0.67);
  c.quadraticCurveTo(14, l + 22, -6, l);
  c.quadraticCurveTo(-width, l * 0.83, -width, 2);
  c.fillStyle = gradient(c, -width, 0, width, 0, ['#ce676326','#fff3d777','#fff3d733','#ae45442e']);
  c.fill();
  c.lineCap = 'round';
  arcLine(c, 0, 44, 12, -4, '#ae4c4a5c', 1.7);
  arcLine(c, 1, 49, 8, -3, '#ae4c4a47', 1.3);
  if (i > 0 && i < 4) {
    arcLine(c, 0, 104, 14, 6, '#bf615458', 2);
    arcLine(c, 0, 109, 10, 5, '#bf615447', 1.4);
  }
  if (i === 3 || i === 1) {
    const y = i === 3 ? 131 : 74;
    for (const dy of i === 3 ? [0, 10] : [0]) {
      arcLine(c, -1, y + dy, 26, 9, '#ca895e', 7);
      arcLine(c, -1, y + dy - 1, 26, 9, '#f6c46c', 5);
      arcLine(c, -4, y + dy - 1, 14, 6, '#fff6c2', 3);
    }
    if (i === 3) {
      dot(c, 0, y + 9, 12, '#d09248');
      jewel(c, 'pearl', 0, y + 8, 0.78);
    }
  }
  c.restore();
}

export function hand(c, x, y, k, nails) {
  c.save();
  c.translate(x, y);
  c.scale(k, k);
  c.save();
  c.translate(6, 10);
  silhouette(c);
  c.globalAlpha = 0.18;
  c.fillStyle = theme.coral;
  c.fill();
  c.restore();
  silhouette(c);
  c.fillStyle = gradient(c, -147, 72, 140, 100, ['#f6b19f','#ffd1b9','#ffdfca','#ffc5b2','#f5a99e']);
  c.fill();
  stroke(c, '#db8f89', 2);
  for (let i = 0; i < 5; i++) knuckles(c, i);
  // Pleated silk cuff, scalloped lace and a gold and pearl bracelet.
  const satin = gradient(c, -74, 0, 122, 0, ['#ec879e','#ffbcc7','#ffe4e2','#ffa2b6','#e87795']);
  rect(c, -75, 445, 199, 49, 21, satin, '#df7890');
  for (let i = 0; i < 10; i++) {
    const sx = -56 + 18 * i;
    rect(c, sx - 4, 452, 7, 39, 4, '#ffd1d6');
    dot(c, sx, 446, 11, '#fff5e9');
    dot(c, sx, 445, 4, '#e6a68d');
  }
  arcLine(c, 25, 418, 85, 32, '#d69766', 6);
  arcLine(c, 25, 418, 85, 32, '#ffdd8d', 3);
  for (let i = -6; i <= 6; i++) {
    jewel(c, 'pearl', 25 + 14 * i, 421 - 0.45 * i * i, 0.57);
  }
  jewel(c, 'bow', 25, 438, 1.68);
  nails.forEach((n, i) => nail(c, n, ...tips[i], i === 4 ? 0.87 : 1));
  c.restore();
}

export function well(c, x, y, selected) {
  dot(c, x, y + 4, 41, theme.shadow);
  dot(c, x, y, 42, selected ? theme.rose : theme.rim);
  dot(c, x, y, selected ? 37 : 40, selected ? theme.blush : theme.card);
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
  // 1. 背景托盘 / 选中高亮外框（确保淡粉白背景上无论浅色还是深色甲油都清晰可辨）
  if (selected) {
    rect(c, box.x + 3, box.y + 3, box.w - 6, box.h - 6, 18 * u, '#ffe4ec', theme.rose, 2.8);
    star(c, cx - 28 * u, cy - 26 * u, 6.5 * u, '#f6b84c', 4);
  } else {
    rect(c, box.x + 4, box.y + 5, box.w - 8, box.h - 8, 16 * u, '#fffafc', '#f0cfd8', 1.4);
  }

  c.translate(cx, cy + lift);
  c.scale(u, u);

  // 2. 瓶底浅粉投影
  c.beginPath();
  c.ellipse(0, selected ? 39 : 36.5, selected ? 23 : 25, selected ? 4.2 : 5, 0, 0, Math.PI * 2);
  c.fillStyle = selected ? '#efb6c7' : theme.shadow;
  c.fill();

  // 3. 瓶颈（透明磨砂玻璃 + 内含细刷杆）
  rect(c, -8.5, -14.5, 17, 10, 3, gradient(c, -8.5, 0, 8.5, 0, ['#ead4dc', '#ffffff', '#f6e3ea', '#d6b4c1']), '#b88595', 1.4);
  rect(c, -2, -13, 4, 8, 1.5, '#c99ba9');

  // 4. 瓶盖（珠光淡粉白修长圆角瓶盖 + 鎏金颈环）
  c.beginPath();
  c.moveTo(-9, -37);
  c.quadraticCurveTo(0, -39.5, 9, -37);
  c.lineTo(11, -15);
  c.lineTo(-11, -15);
  c.closePath();
  c.fillStyle = gradient(c, -11, 0, 11, 0, ['#e8c6d1', '#fffbf9', '#f7e0e7', '#cfa1b1']);
  c.fill();
  stroke(c, selected ? theme.rose : '#9d6b7d', selected ? 1.8 : 1.5);
  // 瓶盖竖向高光棱
  rect(c, -5.5, -35, 3, 18, 1.5, '#fffcfd');
  // 鎏金颈环
  rect(c, -11.5, -17.5, 23, 4.2, 2, gradient(c, -11, 0, 11, 0, ['#d9a252', '#fff0be', '#e7ba6d']), '#b07b38', 1);

  // 5. 玻璃瓶身外壳（厚玻璃壁）
  bottleGlassPath(c, 54, -5.5, 36.5, 6.5);
  c.fillStyle = gradient(c, -27, 0, 27, 0, ['#f3dde5', '#ffffff', '#fffafd', '#eed3dd']);
  c.fill();

  // 6. 瓶内甲油液体 + 液面起伏（直接闭合路径绘制，不依赖 clip 或半透明填充）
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

  // 液面后缘（淡色弯月面，体现 3D 液面起伏）
  liquidPath(liqTop + 0.4 + wave * 0.5, liqTop - 3.6 + wave2, liqTop + 3.4 - wave2, liqTop - 0.4 - wave * 0.5);
  c.fillStyle = light;
  c.fill();

  // 主体甲油液（中央区域保持纯正颜色库基准色 base，两侧保留玻璃折射暗部过渡）
  liquidPath(liqTop + 2.8 - wave * 0.45, liqTop + 5.8 + wave, liqTop - 1.4 - wave, liqTop + 2.2 + wave * 0.45);
  const liqGrad = c.createLinearGradient(liqL, 0, liqR, 0);
  liqGrad.addColorStop(0, dark);
  liqGrad.addColorStop(0.16, base);
  liqGrad.addColorStop(0.84, base);
  liqGrad.addColorStop(1, dark);
  c.fillStyle = liqGrad;
  c.fill();

  // 细闪款式（裸粉细闪 / 深紫）在瓶内边缘点缀细微珠光闪点，避开中心采样区
  if (shimmer) {
    const specks = [
      [-14, 12, 1.3], [14, 13, 1.2], [-14, 24, 1.3], [13, 25, 1.2],
      [-9, 27, 1.1], [9, 9, 1.1],
    ];
    for (const [sx, sy, sr] of specks) dot(c, sx, sy, sr, '#fff9eb');
  }

  // 液面高光弧线
  c.beginPath();
  c.moveTo(-19, liqTop + 2.7 - wave * 0.35);
  c.bezierCurveTo(-7, liqTop + 5.3 + wave * 0.9, 8, liqTop - 0.8 - wave * 0.9, 19, liqTop + 2.1 + wave * 0.35);
  c.lineCap = 'round';
  stroke(c, '#fff8fb', 1.5);

  // 7. 玻璃厚底反光 + 两侧玻璃高光条
  rect(c, -16, 32.3, 32, 2.5, 1.2, '#ffffff');
  // 左侧竖向弧形玻璃高光
  c.beginPath();
  c.moveTo(-20.2, 4.5);
  c.quadraticCurveTo(-22, 16, -20.2, 27.5);
  c.lineCap = 'round';
  stroke(c, '#fffcfd', 3.0);
  dot(c, -18.5, 0.2, 1.9, '#ffffff');
  // 右侧细玻璃反光
  c.beginPath();
  c.moveTo(20.6, 7.5);
  c.lineTo(20.1, 25.5);
  c.lineCap = 'round';
  stroke(c, '#fff5f8', 1.5);

  // 8. 玻璃瓶身清晰外轮廓（选中态玫瑰红加粗描边，未选中态玫瑰灰描边）
  bottleGlassPath(c, 54, -5.5, 36.5, 6.5);
  stroke(c, selected ? theme.rose : '#ae7c8c', selected ? 2.4 : 1.7);
  c.restore();

  // 9. 选中态右上角高对比度勾选徽章（不遮挡瓶身颜色液芯）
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
  const satin = gradient(c, x, y - h / 2, x, y + h / 2, [theme.blush, '#fff2ef', '#ffdde7']);
  rect(c, x - w / 2, y - h / 2, w, h, radius, satin, theme.rim, 2);
  rect(c, x - w / 2 + 10, y - h / 2 + 10, w - 20, h - 20, radius - 10, null, theme.card, 3);
  for (let i = 0; i < 6; i++) {
    const a = (i - 2.5) / 3;
    const sx = x + Math.cos(a * 1.1) * (i % 2 ? 1 : -1) * w * 0.46;
    const sy = y + a * h * 0.5;
    star(c, sx, sy, 10 + 7 * Math.sin(phase * 3 + i * 5), '#fffef3');
  }
}
