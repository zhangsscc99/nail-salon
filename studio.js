export const inks = [
  ['莓红', '#cf315e', '#ff93a5', '#91123b'],
  ['蜜橘', '#ff9251', '#ffd494', '#d45430'],
  ['丁香', '#9563dd', '#e4caff', '#6436a7'],
  ['薄荷', '#149d96', '#9aefe0', '#146061'],
  ['海蓝', '#336aca', '#91cbff', '#253e92'],
];
export const tips = [[-150, 265, -0.62], [-90, 64, -0.12], [0, 12, 0], [90, 57, 0.09], [153, 186, 0.21]];
export const plum = '#51213e', berry = '#af2455', cream = '#fffaf2';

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

export function label(c, font, str, x, y, size, width, color = plum, bold = false) {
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
  c.fillStyle = gradient(c, 0, 0, width * 0.4, height, ['#af667f','#f9cbd0','#ffe4da','#edbfcd','#a65878']);
  c.fillRect(0, 0, width, height);
  app.applyDesignTransform(c);
  for (let i = -10; i < 25; i++) {
    for (let j = 0; j < 9; j++) {
      dot(c, j * 95 + (i % 2) * 47, i * 80, 3, '#ffffff65');
    }
  }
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
      rect(c, 1, -9, 15, 17, 5, '#a71648', '#ffebbd');
      rect(c, 3, -8, 12, 13, 4, '#fc709d');
      rect(c, 3, -2, 10, 4, 2, '#c7336c');
      c.restore();
    }
    dot(c, 0, 0, 5, '#fff1bc');
  } else if (kind === 'pearl') {
    dot(c, 0, 0, 13, '#b6763e');
    dot(c, 0, 0, 11, gradient(c, -8, -10, 7, 10, ['#fff','#fff9e8','#ddacbc']));
    dot(c, -4, -4, 4, '#fff');
  } else {
    star(c, 0, 0, 18, '#ba784a', 8);
    dot(c, 0, 0, 14, '#fff9eb');
    star(c, 0, 0, 13, '#4774b3', 6);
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
    ? ['', '#ffdecf', '#fff9eb', '#e4ada6'] : ['', '#e99593', '#ffc1ae', '#ce777c']);
  const h = n.prep === 1 || n.prep === 2 ? 43 : 58;
  const top = 27 - h;
  rect(c, -21, top + 2, 42, h + 1, 19, '#a5474f66');
  rect(c, -20, top, 40, h, 18, gradient(c, -20, 0, 20, 0, [ink[3], ink[2], ink[1], ink[1], ink[3]]), '#fff6ea', 1.6);
  if (n.prep !== 2) {
    rect(c, -12, top + 10, 4, 17, 2, '#ffffffbe');
    dot(c, -8, top + 7, 2.4, '#fff');
  }
  if (n.accessory) jewel(c, n.accessory, 0, 4, 1.08);
  if (n.cured) star(c, 15, -19, 9, '#fff');
  c.restore();
}

export function hand(c, x, y, k, nails) {
  c.save();
  c.translate(x, y);
  c.scale(k, k);
  const skin = gradient(c, -140, 0, 179, 0, ['#cd7470','#ffbea1','#ffd4b4','#f09d8d']);
  for (const [fx, fy, a] of tips) {
    c.save();
    c.translate(fx, fy);
    c.rotate(a);
    rect(c, -31, -34, 62, 348 - fy * 0.6, 31, gradient(c, -31, 0, 31, 0, ['#d47b73','#ffc3a5','#ffdab9','#e29482']));
    c.restore();
  }
  rect(c, -104, 190, 254, 246, 84, skin);
  rect(c, -71, 345, 184, 148, 32, skin);
  nails.forEach((n, i) => nail(c, n, ...tips[i], 1));
  c.restore();
}
