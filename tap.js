// Resolve on release only. A cancelled swipe cannot become a tap by moving back.
export function singleTap() {
  let down;
  function cancel() { down = null; }
  function handle(type, p, e, target) {
    if (type === 'pointerdown') {
      down = target && { id: e.pointerId, start: e.timeStamp, p, target };
      return;
    }
    if (!down || e.pointerId !== down.id) return;
    const valid = e.timeStamp - down.start <= 450 && Math.hypot(p.x - down.p.x, p.y - down.p.y) <= 18;
    const tap = type === 'pointerup' && valid && target === down.target;
    if (!valid || type !== 'pointermove') cancel();
    return tap;
  }
  return { cancel, handle };
}

export function inside(p, r) {
  return p.x >= r.x && p.x < r.x + r.w && p.y >= r.y && p.y < r.y + r.h;
}

export function center(x, y, w = 88, h = 88) {
  return { x: x - w / 2, y: y - h / 2, w, h };
}
