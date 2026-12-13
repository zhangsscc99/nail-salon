import { center } from '../tap.js';
import { tips, inks, gemSizes } from '../studio.js';
import { tools, ornaments, artStyles } from '../salon.js';

// 版式规范（BRIEF-INTEGRATION.md 第 1 节）：
// - 右侧：9 瓶甲油瓶，贴屏幕/安全区右边缘（外沿距 safeArea 右边 = 0px）
// - 左侧：钻饰三形制 + 三档尺寸 + 钻色切换，贴屏幕/安全区左边缘（外沿距 safeArea 左边 = 0px）
// - 正中：做美甲的手，水平居中（手心 hx 对齐容器/屏幕中线，偏移 ≤ 2%），不被两侧栏遮挡
// - 底部：6 件美甲工具（指甲剪/磨甲片/建构甲/甲油胶/磁铁/UV 烤灯）整条压在底部安全区内
export function layout(box) {
  if (!box) return null;
  const w = box.right - box.left;
  const h = box.bottom - box.top;
  if (w < 440 || h < 880) return null;

  const x = box.left + w / 2;
  const top = box.top;
  const bottom = box.bottom;

  // 1. 底部工具栏（6 工具）：宽 ≥ 528 时单排 6 格紧贴底部安全区；极窄容器自适应 2×3 贴底
  const singleToolRow = w >= 528;
  const toolH = singleToolRow ? 98 : 88;
  const toolDockH = singleToolRow ? toolH : toolH * 2;
  const toolBoxes = singleToolRow
    ? Array.from({ length: tools.length }, (_, i) => {
        const tw = w / tools.length;
        return { x: box.left + i * tw, y: bottom - toolH, w: tw, h: toolH };
      })
    : Array.from({ length: tools.length }, (_, i) => {
        const tw = w / 3;
        const row = Math.floor(i / 3);
        const col = i % 3;
        return { x: box.left + col * tw, y: bottom - toolDockH + row * toolH, w: tw, h: toolH };
      });

  // 2. 操作/提示胶囊条：紧贴工具栏正上方
  const actionH = 88;
  const actionGap = 6;
  const actionW = Math.min(460, w);
  const action = { x: x - actionW / 2, y: bottom - toolDockH - actionGap - actionH, w: actionW, h: actionH };
  const workBottom = action.y - 6;

  // 3. 顶部 HUD + 订单卡（完整落在顶部安全区，不遮挡手部；极矮容器自动压缩为 ≥88 留足 5×88 工作区）
  const needWork = Math.ceil(inks.length / 2) * 88;
  const maxTicketBot = workBottom - needWork - 4;
  const ticketY = Math.min(top + 72, Math.max(top + 56, maxTicketBot - 88));
  const idealTicketH = Math.min(168, Math.max(122, Math.floor(h * 0.125)));
  const ticketH = Math.max(88, Math.min(idealTicketH, maxTicketBot - ticketY));
  const ticket = { x: box.left, y: ticketY, w, h: ticketH };
  const workTop = ticketY + ticketH + 4;
  const workH = workBottom - workTop;
  const cy = (workTop + workBottom) / 2;

  // 4. 右侧甲油瓶列（9 瓶）：第二轮整体放大侧栏宽（最高 116px，占 720 屏宽 16.11%，较旧版 92px/12.78% 提升 +26.1%）
  //    高 ≥ 792 时单列 9 瓶紧贴右边缘；极矮容器自适应 2 列贴右边缘
  const count = inks.length;
  const singleRightCol = workH >= count * 88;
  const colW = singleRightCol ? Math.min(116, Math.max(88, Math.floor((w - 392) / 2))) : 88;
  let colors;
  let rightOccupied;
  if (singleRightCol) {
    const rowH = Math.min(112, workH / count);
    const gridTop = cy - (rowH * count) / 2;
    const colX = box.right - colW;
    colors = Array.from({ length: count }, (_, i) => ({
      x: colX,
      y: gridTop + i * rowH,
      w: colW,
      h: rowH,
    }));
    rightOccupied = colW;
  } else {
    const outerCount = Math.ceil(count / 2);
    const innerCount = count - outerCount;
    const rowH = Math.max(88, Math.min(98, workH / outerCount));
    const gridTop = cy - (rowH * outerCount) / 2;
    const innerOffset = (outerCount - innerCount) / 2;
    const outerX = box.right - colW;
    const innerX = box.right - colW * 2;
    colors = Array.from({ length: count }, (_, i) => {
      const outer = i >= innerCount;
      const row = outer ? (i - innerCount) : (i + innerOffset);
      return { x: outer ? outerX : innerX, y: gridTop + row * rowH, w: colW, h: rowH };
    });
    rightOccupied = colW * 2;
  }

  // 5. 左侧钻饰与配饰列：同步放大至 leftW = colW，紧贴左边缘（外沿 = box.left）
  //    交互排布严格遵循「先选形制（圆钻/爱心/蝴蝶结）→ 再选钻色（8 色翻页）→ 再选尺寸（小/中/大）」共 7 格
  const leftW = colW;
  const leftTotal = ornaments.length + 1 + gemSizes.length; // 7
  const leftFitsSingle = workH >= leftTotal * 88;
  let accessories;
  let sizeBoxes;
  let gemColorBtn;
  let leftOccupied = leftW;

  if (leftFitsSingle) {
    const rowH = Math.min(130, workH / leftTotal);
    const startY = cy - (rowH * leftTotal) / 2;
    accessories = ornaments.map((_, i) => ({ x: box.left, y: startY + i * rowH, w: leftW, h: rowH }));
    gemColorBtn = { x: box.left, y: startY + ornaments.length * rowH, w: leftW, h: rowH };
    sizeBoxes = gemSizes.map((_, i) => ({ x: box.left, y: startY + (ornaments.length + 1 + i) * rowH, w: leftW, h: rowH }));
  } else {
    // 极矮容器回退：左外列排 3 形制 + 钻色，尺寸档尽量排在左内列（若宽度允许）
    const accCount = ornaments.length + 1;
    const rowH = Math.max(88, Math.min(96, workH / accCount));
    const startY = cy - (rowH * accCount) / 2;
    accessories = ornaments.map((_, i) => ({ x: box.left, y: startY + i * rowH, w: leftW, h: rowH }));
    gemColorBtn = { x: box.left, y: startY + ornaments.length * rowH, w: leftW, h: rowH };
    if (w - leftW - rightOccupied >= 264 + leftW) {
      const sRowH = Math.max(88, Math.min(96, workH / gemSizes.length));
      const sStartY = cy - (sRowH * gemSizes.length) / 2;
      sizeBoxes = gemSizes.map((_, i) => ({ x: box.left + leftW, y: sStartY + i * sRowH, w: leftW, h: sRowH }));
      leftOccupied = leftW * 2;
    } else {
      sizeBoxes = [];
    }
  }

  // 6. 中央走廊（手居中，左右对称贴边时 hx === x === 360，偏移 0%）
  const handLeft = box.left + leftOccupied;
  const handRight = box.right - rightOccupied;
  const handW = handRight - handLeft;
  const hx = singleRightCol && leftFitsSingle ? x : (handLeft + handRight) / 2;

  // 7. 款式/钻色快捷条（位于中央走廊顶部、订单卡正下方、手模上方，宽足够时 4 格横排）
  const subBarFits = handW >= artStyles.length * 88 && workH >= 520;
  let subbar = [];
  let handTop = workTop;
  if (subBarFits) {
    const subH = 88;
    const subW = Math.min(114, Math.floor((handW - 8) / artStyles.length));
    const totalSubW = subW * artStyles.length;
    const subX0 = hx - totalSubW / 2;
    subbar = Array.from({ length: artStyles.length }, (_, i) => ({
      x: subX0 + i * subW,
      y: workTop,
      w: subW,
      h: subH,
    }));
    handTop = workTop + subH + 6;
  }

  // 8. 手模比例与五甲 88×88 命中区（适配第三轮更修长手型，完全落在中央走廊内、互不重叠、精准包裹实际甲心）
  const handAreaH = workBottom - handTop;
  const scale = Math.max(0.57, Math.min((handW - 14) / 308, (handAreaH - 12) / 576, 1.10));
  const midOff = tips[2][1] * scale;
  const minHy = handTop + 88 - midOff;
  const idealHy = (handTop + workBottom) / 2 - 216 * scale;
  const maxHy = workBottom - Math.max(506 * scale, (Math.max(...tips.map(t => t[1])) * scale) + 44);
  const y = Math.max(minHy, Math.min(idealHy, Math.max(minHy, maxHy)));

  const ty = tips.map(t => y + t[1] * scale);
  const tx = tips.map(t => hx + t[0] * scale);

  const midBot = Math.max(
    handTop + 88,
    Math.min(ty[0] - 88 - 0.5, ty[3] - 0.5, ty[1] - 0.5, ty[2] + Math.max(2, Math.min(24, (ty[3] - ty[2]) * 0.45)))
  );
  const midBox = { x: Math.max(handLeft, Math.min(handRight - 88, tx[2] - 44)), y: midBot - 88, w: 88, h: 88 };
  const band1Top = midBot;
  const band1Bot = band1Top + 88;
  const rngBox = { x: Math.max(handLeft, Math.min(hx - 88, tx[1] - 44)), y: band1Top, w: 88, h: 88 };
  const idxBox = { x: Math.min(handRight - 88, Math.max(hx, tx[3] - 44)), y: band1Top, w: 88, h: 88 };
  const pnkBox = { x: Math.max(handLeft, Math.min(hx - 88, tx[0] - 44)), y: Math.max(band1Bot, Math.min(workBottom - 88, ty[0] - 44)), w: 88, h: 88 };
  const thmBox = { x: Math.min(handRight - 88, Math.max(hx, tx[4] - 44)), y: Math.max(band1Bot, Math.min(workBottom - 88, ty[4] - 44)), w: 88, h: 88 };
  const nails = [pnkBox, rngBox, midBox, idxBox, thmBox];

  return {
    x, hx, y, cy, scale, w, h, top, bottom, workTop, workBottom, handLeft, handRight,
    nails,
    tools: toolBoxes,
    colors,
    accessories,
    gemSizes: sizeBoxes,
    gemColorBtn,
    subbar,
    ticket,
    retry: center(x, bottom - 56, 300, 90),
    action,
  };
}
