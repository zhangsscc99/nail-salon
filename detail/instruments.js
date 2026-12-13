import { rect, dot, stroke, gradient, star } from '../studio.js';

// 6 件美甲工具图标：0 指甲剪 / 1 磨甲片 / 2 甲油胶(黏合剂) / 3 建构甲片 / 4 磁铁 / 5 UV 烤灯
export function instrument(c, index, x, y, scale = 0.88) {
  const edge = '#ac596f';
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);
  c.rotate([-0.64, 0.66, -0.12, 0.35, -0.25, 0][index] || 0);
  const silver = gradient(c, -15, 0, 15, 0, ['#b2c1d6', '#ffffff', '#b9cee4', '#9babc2']);
  const pink = gradient(c, -20, 0, 20, 0, ['#e77991', '#ffd6d9', '#f88fa4']);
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
      // 甲油胶（黏合本甲与建构甲片的胶瓶）
      rect(c, -11, -33, 22, 32, 5, pink, edge);
      rect(c, -6, -28, 4, 22, 2, '#fff1ef');
      rect(c, -21, -5, 42, 36, 10, pink, edge, 3);
      rect(c, -14, -10, 28, 7, 3, '#ffde9f', edge);
      star(c, 0, 13, 13, '#fff3e3');
      break;
    case 3:
      // 建构甲片（延长贴片）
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
    case 4:
      // 猫眼磁铁棒（粉金双极 U 型磁铁 + 吸光磁感星芒）
      c.beginPath();
      c.arc(0, -4, 20, Math.PI, 0, false);
      c.lineTo(20, 20);
      c.lineTo(9, 20);
      c.lineTo(9, -4);
      c.arc(0, -4, 9, 0, Math.PI, true);
      c.lineTo(-9, 20);
      c.lineTo(-20, 20);
      c.closePath();
      c.fillStyle = gradient(c, -20, 0, 20, 0, ['#e56b8c', '#ffb6c8', '#e56b8c']);
      c.fill();
      stroke(c, edge, 2.6);
      // 银色磁极头
      rect(c, -20, 12, 11, 11, 2.5, silver, edge, 2);
      rect(c, 9, 12, 11, 11, 2.5, silver, edge, 2);
      // 磁力高光波纹
      star(c, 0, 26, 7, '#f2a43c', 4);
      break;
    case 5:
      rect(c, -35, -22, 70, 47, 20, '#f8cfdd', edge, 3);
      rect(c, -35, 8, 70, 18, 8, '#c48cbc', edge, 3);
      rect(c, -26, 10, 52, 13, 6, '#e6c6fc');
      rect(c, -11, -15, 22, 11, 4, edge);
      dot(c, 0, -10, 3, '#ffdb98');
      for (let i = -1; i <= 1; i++) star(c, 14 * i, 16, 7, '#fff');
      break;
  }
  c.restore();
}
