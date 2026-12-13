import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { chrome } from './chrome.js';
import { photos, readPhoto, dimensions, targets, overlap } from './hand-reference.js';

export async function references(evaluate) {
  const refs = [];
  for (const photo of photos) {
    const file = new URL('../docs/refs/' + photo.file, import.meta.url);
    const src = 'data:image/jpeg;base64,' + readFileSync(file, 'base64');
    refs.push(await evaluate('(' + readPhoto + ')(' + JSON.stringify(photo) + ',' + JSON.stringify(src) + ')'));
  }
  return refs;
}

// 直接用参与计数的扫描行画叠图。青色为照片，珊瑚色为渲染，深色为交集。
function overlayImage(pairs) {
  const canvas = Object.assign(document.createElement('canvas'), { width: 1080, height: 760 });
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#faf7f4';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  for (const [rows, spans] of pairs) {
    ctx.fillStyle = '#48bdb0';
    rows.forEach((row, y) => row.forEach(([l, r]) => ctx.fillRect(l, y, r - l + 1, 1)));
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = '#ff8c85';
    spans.forEach(([x, y, w]) => ctx.fillRect(x, y, w, 1));
    ctx.globalCompositeOperation = 'source-over';
    ctx.translate(540, 0);
  }
  return canvas.toDataURL().split(',')[1];
}

async function main() {
  let close;
  const send = await chrome({ after: fn => { close = fn; } });
  async function evaluate(expression) {
    const { result, exceptionDetails } = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (exceptionDetails) throw Error(exceptionDetails.exception.description);
    return result.value;
  }
  try {
    const refs = await references(evaluate);
    const [a, b] = refs.map(ref => dimensions(ref));
    const goal = targets(refs);
    const fmt = n => n == null ? '—' : n.toFixed(3);
    console.log('|指标|绿|裸粉|基准|±10%|\n|---|---:|---:|---:|---:|');
    for (const [k, v] of Object.entries(goal)) {
      console.log('|' + [k, fmt(a.ratios[k]), fmt(b.ratios[k]), fmt(v), fmt(v * .9) + '–' + fmt(v * 1.1)].join('|') + '|');
    }
    if (!process.argv[2]) return;
    const { samples } = JSON.parse(readFileSync(process.argv[2], 'utf8'));
    const [, hand] = samples.find(([name]) => name === '长杏仁');
    const { ratios } = dimensions(hand);
    for (const [k, v] of Object.entries(goal)) console.log(k, fmt(ratios[k]), (100 * (ratios[k] / v - 1)).toFixed(2) + '%');
    const pairs = refs.map((ref, i) => {
      const { overlay, ...stats } = overlap(ref, hand);
      console.log(photos[i].name, stats);
      return [ref.rows, overlay];
    });
    const png = await evaluate('(' + overlayImage + ')(' + JSON.stringify(pairs) + ')');
    writeFileSync(process.argv[3] || 'qa/shots/overlay.png', Buffer.from(png, 'base64'));
  } finally {
    await close();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
