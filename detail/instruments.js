import { rect, dot, stroke, gradient, star } from '../studio.js';

export function instrument(c, index, x, y) {
  const edge = '#773d57';
  c.save();
  c.translate(x, y);
  c.rotate([-0.64, 0.66, 0.35, -0.12, 0][index]);
  const silver = gradient(c, -15, 0, 15, 0, ['#91a2bb', '#ffffff', '#b9cee4', '#8190ad']);
  const pink = gradient(c, -20, 0, 20, 0, ['#c24469', '#ffb6ca', '#e75983']);
  switch (index) {
    case 0:
      rect(c, -15, -29, 30, 61, 10, silver, edge, 3);
      rect(c, -19, -30, 38, 10, 3, '#eff6ff', edge, 3);
      rect(c, -11, -20, 22, 41, 7, pink, edge);
      dot(c, 0, -10, 6, edge);
      dot(c, 0, -11, 4, '#ffdf94');
      dot(c, 0, 26, 3, edge);
      break;
    case 1:
      rect(c, -12, -34, 24, 71, 12, '#e08490', edge, 3);
      rect(c, -12, -35, 24, 67, 12, '#ffcecc', edge);
      for (let i = -4; i <= 4; i++) {
        c.beginPath();
        c.moveTo(-7, i * 5);
        c.lineTo(7, i * 5 - 5);
        stroke(c, '#d5838c', 2);
      }
      break;
    case 2:
      for (const a of [-0.48, 0.22]) {
        c.save();
        c.rotate(a);
        rect(c, -16, -29, 32, 58, 15, '#fff5ec', edge, 3);
        rect(c, -12, -17, 24, 42, 12, '#f6afb0');
        rect(c, -8, -13, 5, 15, 3, '#fff4ef');
        c.restore();
      }
      star(c, 18, -20, 14, '#e1a63e');
      break;
    case 3:
      rect(c, -11, -33, 22, 32, 5, edge, '#ffdc98');
      rect(c, -6, -28, 4, 22, 2, '#b68695');
      rect(c, -21, -5, 42, 36, 10, pink, edge, 3);
      rect(c, -14, -10, 28, 7, 3, '#ffde9f', edge);
      star(c, 0, 13, 13, '#fff3e3');
      break;
    case 4:
      rect(c, -35, -22, 70, 47, 20, '#f8cfdd', edge, 3);
      rect(c, -35, 8, 70, 18, 8, '#9864ab', edge, 3);
      rect(c, -26, 10, 52, 13, 6, '#d7a2ff');
      rect(c, -11, -15, 22, 11, 4, edge);
      dot(c, 0, -10, 3, '#ffdb98');
      for (let i = -1; i <= 1; i++) star(c, 14 * i, 16, 7, '#fff');
  }
  c.restore();
}
