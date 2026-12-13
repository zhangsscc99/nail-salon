// 在摆正后的原像素网格上手标轮廓搜索带、指蹼和甲片遮住的肉指尖位置。
// 顺序统一为小、无名、中、食、拇。坐标变换不涉及缩放、镜像或逐指校正。
export const photos = [
  {
    name: 'sage', file: 'hand-ref-long-almond-sage.jpg', origin: [200, 670], degrees: 46.5,
    webs: [420, 399, 391, 489], flesh: [228, 124, 82, 114, 333],
    axes: [[96,146],[233,205],[276,271],[349,342],[409,419]],
    outline: [
      [167,571],[143,520],[128,463],[117,390],[103,326],[98,263],[92,218],[91,187],[95,182],[101,185],
      [114,228],[125,233],[136,251],[146,308],[159,358],[174,418],[179,415],[187,313],[199,235],[201,165],
      [207,143],[218,127],[222,98],[229,78],[237,74],[242,79],[246,127],[252,149],[244,258],[245,300],
      [253,233],[257,125],[262,70],[268,35],[275,28],[282,30],[290,53],[294,85],[305,103],[310,175],
      [309,263],[301,369],[307,339],[325,225],[329,155],[335,124],[340,81],[345,65],[353,65],[359,76],
      [363,117],[375,136],[380,169],[378,356],[379,465],[383,474],[395,372],[401,337],[403,285],[408,279],
      [418,283],[431,309],[442,381],[459,424],[444,472],[438,533],[401,594],[392,626],[371,656],[362,681],
      [357,730],[100,730],
    ],
  },
  {
    name: 'nude', file: 'hand-mixed-nude-glitter.jpg', origin: [300,686], degrees: 5,
    webs: [431,388,386,489], flesh: [244,120,72,129,342], wrist: 710,
    axes: [[84,133],[185,208],[278,282],[388,359],[421,430]],
    outline: [
      [135,710],[151,657],[139,614],[122,540],[113,493],[103,419],[90,360],[80,301],[76,244],[80,222],
      [86,220],[94,226],[101,244],[111,249],[119,264],[126,304],[148,383],[163,430],[172,428],[178,418],
      [172,334],[168,260],[160,204],[160,142],[167,120],[175,94],[182,85],[190,86],[198,96],[202,122],
      [213,139],[216,178],[221,276],[232,314],[239,387],[245,388],[249,290],[253,216],[250,102],[256,76],
      [262,47],[270,31],[278,28],[285,31],[294,46],[299,74],[309,99],[312,204],[316,268],[314,374],
      [320,387],[325,384],[335,314],[347,232],[352,169],[361,132],[371,105],[381,87],[390,85],[398,95],
      [400,125],[408,146],[408,202],[401,275],[399,329],[392,411],[396,469],[400,488],[414,446],[406,397],
      [406,362],[412,345],[414,320],[420,310],[429,314],[441,330],[454,360],[461,399],[480,435],[479,455],
      [462,503],[453,559],[421,613],[389,675],[361,710],
    ],
  },
];

// 此函数也在 node --test 的 Chrome 会话运行。
export async function readPhoto(spec, src) {
  const img = new Image();
  img.src = src;
  await img.decode();
  if (img.width !== 589 || img.height !== 1280) throw Error('参考图尺寸变动，请复核标注');
  const w = 540, h = 760;
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h });
  const g = c.getContext('2d');
  g.translate(270, 390);
  g.rotate(-spec.degrees * Math.PI / 180);
  g.drawImage(img, -spec.origin[0], -spec.origin[1]);
  g.resetTransform();
  const data = g.getImageData(0, 0, w, h).data;
  const path = new Path2D();
  for (const [x, y] of spec.outline) path.lineTo(x, y);
  path.closePath();
  g.clearRect(0, 0, w, h);
  g.fill(path);
  const seed = g.getImageData(0, 0, w, h).data;
  // 在多边形两边各 4 px 内找 RGB 梯度峰，轻微偏好近邻，降低织物纹理影响。
  const rows = [], visible = [];
  for (let y = 0; y < h; y++) {
    const at = x => 4 * (y * w + x);
    function edge(x) {
      let best = x, peak = 0;
      for (let u = x - 4; u <= x + 4; u++) {
        let score = -6 * Math.abs(u - x);
        for (let k = 0; k < 3; k++) score += Math.abs(data[at(u + 1) + k] - data[at(u - 2) + k]);
        if (score > peak) { peak = score; best = u; }
      }
      return best;
    }
    const spans = [];
    let start = -1, left = w, right = -1;
    for (let x = 0; x <= w; x++) {
      if (x < w && data[at(x) + 3] > 127) { left = Math.min(x, left); right = x; }
      if (x < w && seed[at(x) + 3] > 127) {
        if (start < 0) start = x;
      } else if (start >= 0) {
        const l = Math.max(left, edge(start)), r = Math.min(w, edge(x));
        if (l < r && x > left) spans.push([l, r - 1]);
        start = -1;
      }
    }
    visible.push([left, right]);
    rows.push(spans);
  }
  const fingers = spec.axes.map(([tx, rx], i) => {
    const web = Math.min(spec.webs[i - 1] ?? h, spec.webs[i] ?? h);
    const tip = rows.findIndex(row => row.some(([l, r]) => l <= tx && r >= tx));
    const flesh = spec.flesh[i];
    return { tip, flesh, web, x: (tx + rx) / 2 };
  });
  return { rows, visible, fingers, webs: spec.webs, wrist: spec.wrist };
}

const names = ['小', '无名', '中', '食', '拇'];
export function dimensions({ rows, fingers, webs, wrist }, skinOnly = false) {
  if (skinOnly) fingers = fingers.map(f => ({ ...f, tip: f.flesh }));
  const palmY = Math.round((Math.max(...webs.slice(0, 3)) + webs[3]) / 2);
  const width = ([l, r]) => r - l + 1;
  const palm = rows[palmY].reduce((a, b) => width(a) > width(b) ? a : b);
  const palmW = width(palm);
  const mainRoot = fingers[2].web;
  const top = Math.min(...fingers.map(f => f.tip));
  const handH = wrist ? wrist - top : undefined;
  const spans = rows.flat();
  const handW = Math.max(...spans.map(s => s[1])) - Math.min(...spans.map(s => s[0])) + 1;
  const lengths = fingers.map(f => f.web - f.tip);
  const widths = fingers.map(({ web, flesh, x }) => {
    const sample = rows.slice(Math.round(flesh + (web - flesh) * 0.45), Math.round(flesh + (web - flesh) * 0.55));
    return sample.reduce((sum, row) => sum + width(row.find(([l, r]) => l <= x && r >= x)), 0) / sample.length;
  });
  const ratios = {};
  if (wrist) {
    ratios['掌长/掌宽'] = (wrist - mainRoot) / palmW;
    ratios['腕宽/掌宽'] = width(rows[wrist - 1][0]) / palmW;
    ratios['整手高/宽'] = handH / handW;
  }
  fingers.forEach(({ web, flesh }, i) => {
    const n = names[i];
    ratios[n + '指长/宽'] = lengths[i] / widths[i];
    ratios[n + '指身/宽'] = (web - flesh) / widths[i];
    ratios[n + '指长/无名'] = lengths[i] / lengths[1];
    ratios[n + '指长/手高'] = wrist ? lengths[i] / handH : undefined;
  });
  return { ratios, lengths, widths, palmW, handW, handH, palmX: (palm[0] + palm[1]) / 2, mainRoot };
}

export function targets(refs, skinOnly = false) {
  const [a, b] = refs.map(ref => dimensions(ref, skinOnly).ratios);
  return Object.fromEntries(Object.keys(b).map(k => [k, a[k] == null ? b[k] : (a[k] + b[k]) / 2]));
}

// 固定掌宽等比缩放。以掌中线、中指蹼初始化，在一个掌宽的 ±10% 内平移整手。
// 在参考图像素网格上逐行算并集和交集。绿图仅忽略左侧原图之外的未知区域。
export function overlap(ref, render) {
  const a = dimensions(ref), b = dimensions(render);
  const scale = a.palmW / b.palmW;
  const sx = Math.round(a.palmX - b.palmX * scale), sy = Math.round(a.mainRoot - b.mainRoot * scale);
  const rows = render.rows.map(row => row.map(([l, r]) => [Math.round(l * scale), Math.round((r + 1) * scale) - 1]));
  const area = ref.rows.flat().reduce((n, [l, r]) => n + r - l + 1, 0);
  function compare(dx, dy, save = false) {
    let intersection = 0, union = area;
    const overlay = [];
    for (let y = dy; y < dy + Math.round(rows.length * scale); y++) {
      const cuts = ref.rows[y] || [];
      const left = ref.wrist ? -Infinity : ref.visible[y]?.[0] ?? -Infinity;
      for (const [l, r] of rows[Math.floor((y - dy + 0.5) / scale)] || []) {
        const x = Math.max(left, l + dx), end = r + dx;
        if (x > end) continue;
        if (save) overlay.push([x, y, end - x + 1]);
        union += end - x + 1;
        for (const [u, v] of cuts) intersection += Math.max(0, Math.min(end, v) - Math.max(x, u) + 1);
      }
    }
    union -= intersection;
    return { iou: intersection / union, intersection, union, scale, dx, dy, overlay };
  }
  let best = compare(sx, sy);
  const limit = Math.floor(a.palmW * 0.1);
  for (const step of [4, 1]) {
    const radius = step === 4 ? limit : 4;
    const { dx, dy } = best;
    for (let x = dx - radius; x <= dx + radius; x += step) for (let y = dy - radius; y <= dy + radius; y += step) {
      if (Math.abs(x - sx) > limit || Math.abs(y - sy) > limit) continue;
      const score = compare(x, y);
      if (score.iou > best.iou) best = score;
    }
  }
  return compare(best.dx, best.dy, true);
}
