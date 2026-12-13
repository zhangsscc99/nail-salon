export const inks = [
  ['莓红', '#f57591', '#ffc4cd', '#d94b71'],
  ['蜜橘', '#ffac71', '#ffe4b4', '#ed804f'],
  ['丁香', '#be96ed', '#eedbff', '#976ad2'],
  ['薄荷', '#63cdb8', '#caf8e9', '#36a799'],
  ['海蓝', '#79aeef', '#d6ecff', '#5686d3'],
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

export function nail(c, n, x, y, angle, scale) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale(scale, scale);
  const ink = inks[n.color] || (n.prep >= 3
    ? ['', '#ffe6dc', '#fffbf7', '#eebdb7'] : ['', '#f4afb0', '#ffded5', '#e48e96']);
  const h = n.prep === 1 || n.prep === 2 ? 43 : 58;
  const top = 27 - h;
  rect(c, -21, top + 2, 42, h + 1, 19, '#da8793');
  rect(c, -20, top, 40, h, 18, gradient(c, -20, 0, 20, 0, [ink[3], ink[2], ink[1], ink[1], ink[3]]), '#fff6ea', 1.6);
  if (n.prep !== 2) {
    rect(c, -12, top + 10, 4, 17, 2, '#fff4ee');
    dot(c, -8, top + 7, 2.4, '#fff');
  }
  if (n.accessory) jewel(c, n.accessory, 0, 4, 1.08);
  if (n.cured) star(c, 15, -19, 9, '#fff');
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

export function swatch(c, x, y, i, selected) {
  const [, base, light, dark] = inks[i];
  well(c, x, y, selected);
  dot(c, x, y, 34, gradient(c, x - 27, y - 26, x + 25, y + 29, ['#f6bd9e', '#fffbea', '#e5989e']));
  dot(c, x, y, 32, gradient(c, x - 17, y - 30, x + 15, y + 25, [light, base, base, dark]));
  arcLine(c, x - 6, y - 17, 12, -9, '#ffffffa8', 4);
  dot(c, x - 21, y - 10, 3, theme.card);
  if (selected) {
    dot(c, x, y, 18, theme.card);
    c.beginPath();
    c.moveTo(x - 13, y);
    c.lineTo(x - 3, y + 10);
    c.lineTo(x + 14, y - 7);
    stroke(c, theme.rose, 5);
  }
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
