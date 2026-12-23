// A secret. The page is cut into pieces and falls away, and behind it stands a shrine in black water. Who steps inside comes out on the page again.
// It opens when somebody runs "shrine" in the terminal. The shrine itself is in shrine3d.js.
const Shrine = (() => {
const DARK = 2050, BACK = 1700, ease = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t), shape = () => ({ w: innerWidth, h: innerHeight, d: Math.min(devicePixelRatio || 1, 1.5) });
let made = null, on = false;

// starts to build the shrine, as soon as it looks like somebody will want it
function prepare() {
  if (made) return made; const it = made = { heard() {}, send() {}, stop() {} }, fresh = () => it.canvas = document.createElement('canvas');
  it.ready = new Promise((yes, no) => {
    const hear = other => m => { if (m.ready) yes(); else if (m.failed) other(m.failed); else it.heard(m); };
    const here = () => { // in the page, for browsers that cannot draw in a worker
      const run = () => { const to = shrine3d(fresh(), calm, shape(), m => setTimeout(hear(no), 0, m)); if (to) { it.send = to; it.stop = () => to({ stop: true }); } };
      if (typeof shrine3d === 'function') run(); else { const s = document.createElement('script'); s.src = 'shrine3d.js'; s.onload = run; s.onerror = () => no('not loaded'); document.head.append(s); }
    };
    if (!fresh().transferControlToOffscreen) { here(); return; }
    const w = new Worker('shrine3d.js'), canvas = it.canvas.transferControlToOffscreen(), next = () => { w.terminate(); here(); };
    it.send = m => w.postMessage(m); it.stop = () => w.terminate(); w.onmessage = e => hear(next)(e.data); w.onerror = next; w.postMessage({ canvas, calm, box: shape() }, [canvas]);
  });
  it.ready.catch(() => {}); setTimeout(() => { if (!on && made === it) { it.stop(); made = null; } }, 30000); return it; // nobody came
}

function blade(g, w, h, [x, y, a, at], t) {
  const p = (t - at) / 595; if (p < 0 || p > 1) return; const L = Math.hypot(w, h) * 2, dx = Math.cos(a) * L / 2, dy = Math.sin(a) * L / 2, head = ease(p * 2.4), tail = ease(p * 2.4 - 1), fade = 1 - ease(p * 1.5 - .5);
  for (const [wide, c] of [[9, `rgba(226,40,34,${.25 * fade})`], [1.8, `rgba(255,255,255,${fade})`]]) { g.lineWidth = wide; g.strokeStyle = c; g.beginPath(); g.moveTo(x - dx + 2 * dx * tail, y - dy + 2 * dy * tail); g.lineTo(x - dx + 2 * dx * head, y - dy + 2 * dy * head); g.stroke(); }
}
// cuts a shape along a line. returns the parts on both sides
function split(shape, [x, y, a]) {
  const nx = -Math.sin(a), ny = Math.cos(a), far = p => (p[0] - x) * nx + (p[1] - y) * ny, sides = [[], []];
  shape.forEach((p, i) => { const q = shape[(i + 1) % shape.length], d = far(p), e = far(q); sides[d < 0 ? 0 : 1].push(p); if (d < 0 !== e < 0) { const k = d / (d - e), m = [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]; sides[0].push(m); sides[1].push(m); } });
  return sides.filter(s => s.length > 2);
}
// every piece is a copy of the whole page, but only its own part can be seen
function cut(page, real, w, h) {
  const box = document.createElement('div'), pen = document.createElement('canvas'), d = shape().d, g = pen.getContext('2d'), lines = [[w * .5, h * .42, -.42, 130], [w * .6, h * .62, .5, 322], [w * .36, h * .5, -1.25, 520]], pieces = []; box.className = 'cut'; box.inert = true; pen.width = w * d; pen.height = h * d; g.scale(d, d);
  let shapes = [[[0, 0], [w, 0], [w, h], [0, h]]]; for (const l of lines) shapes = shapes.flatMap(s => split(s, l));
  for (const s of shapes) {
    const el = document.createElement('div'), mx = s.reduce((a, p) => a + p[0], 0) / s.length, my = s.reduce((a, p) => a + p[1], 0) / s.length; el.style.clipPath = `polygon(${s.map(p => `${p[0]}px ${p[1]}px`).join()})`; el.style.transformOrigin = `${mx}px ${my}px`;
    for (const r of real) { const c = r.cloneNode(true), from = r.querySelectorAll('canvas'); c.querySelectorAll('canvas').forEach((x, i) => { if (from[i].width) x.getContext('2d')?.drawImage(from[i], 0, 0); }); el.append(c); }
    let dx = 0, dy = 0; for (const [x, y, a] of lines) { const side = Math.sign((mx - x) * -Math.sin(a) + (my - y) * Math.cos(a)); dx += -Math.sin(a) * side; dy += Math.cos(a) * side; }
    const far = Math.max(w, h) * .3, turn = (Math.random() - .5) * 16; box.append(el); pieces.push([el, (k, r, opacity = 1) => ({ transform: `translate(${dx * k}px,${dy * k}px) rotate(${r}deg)`, opacity }), far, turn]);
  }
  box.append(pen); const inner = [...page.querySelectorAll('*')].map((e, i) => [i, e.scrollTop]).filter(([, y]) => y), top = page.scrollTop;
  const play = (steps, duration) => Promise.all(pieces.map(([el, at, far, turn]) => el.animate(steps(at, far, turn), { duration, fill: 'both' }).finished)).catch(() => {});
  return { box,
    scroll() { box.querySelectorAll('main').forEach(m => { m.scrollTo({ top, behavior: 'instant' }); const c = m.querySelectorAll('*'); for (const [i, y] of inner) c[i].scrollTop = y; }); },
    apart() { const t0 = performance.now(), draw = now => { const t = Math.max(0, now - t0); g.clearRect(0, 0, w, h); if (t > 1200 || !box.isConnected) return; for (const l of lines) blade(g, w, h, l, t); requestAnimationFrame(draw); }; requestAnimationFrame(draw); return play((at, far, turn) => [{ ...at(0, 0), offset: 0 }, { ...at(0, 0), offset: .315 }, { ...at(9, turn * .06), offset: .448, easing: 'cubic-bezier(.5,0,.9,.6)' }, { ...at(far, turn, 0), offset: 1 }], DARK); },
    together() { return play((at, far, turn) => [{ ...at(far, turn, 0), offset: 0, easing: 'cubic-bezier(.1,.7,.2,1)' }, { ...at(5, 0), offset: .74 }, { ...at(0, 0), offset: 1 }], BACK); } };
}

async function open() {
  const page = document.querySelector('main.page:not([hidden])'); if (on || !page) return; on = true;
  const it = prepare(), real = [page, $('bar')], before = document.activeElement, w = innerWidth, h = innerHeight, all = document.createElement('div'); all.id = 'shrine'; all.setAttribute('role', 'dialog'); all.ariaModal = 'true'; all.ariaLabel = 'Malevolent shrine';
  all.innerHTML = `<p class="sign" lang="ja" aria-hidden="true">${[...'伏魔御厨子'].map((c, i) => `<span style="transition-delay:${i * .28}s">${c}</span>`).join('')}</p><p class="no" role="status"></p><button type="button" class="leave">Leave</button><div class="ask"><button type="button">Step inside</button></div>`;
  const leave = all.querySelector('.leave'), step = all.querySelector('.ask button'), see = on => real.forEach(e => { e.style.opacity = on ? '' : 0; }); let over = false, closing = false, fits = true;
  const pieces = calm ? null : cut(page, real, w, h); if (pieces) all.append(pieces.box); page.parentNode.append(all); pieces?.scroll();
  const aim = e => it.send({ aim: [e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1] }), resize = () => { fits = false; it.send({ box: shape() }); };
  const keys = e => { // the page behind it must not hear any key
    e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (e.key === 'Tab') { e.preventDefault(); (document.activeElement === leave && all.classList.contains('asks') ? step : leave).focus(); }
  };
  const end = () => { if (over) return; over = true; all.remove(); see(true); for (const e of real) e.inert = false; removeEventListener('pointermove', aim); removeEventListener('resize', resize); removeEventListener('keydown', keys, true); removeEventListener('page', end); it.stop(); made = null; on = false; if (!page.hidden && matchMedia('(pointer:fine)').matches) before?.focus?.({ preventScroll: true }); };
  async function close(through) {
    if (closing) return; closing = true; all.classList.remove('there', 'named', 'asks');
    if (through && pieces && fits) { it.canvas.remove(); pieces.box.hidden = false; pieces.scroll(); await pieces.together(); } else { see(true); await all.animate({ opacity: [1, 0] }, { duration: 380, fill: 'both' }).finished.catch(() => {}); }
    end();
  }
  addEventListener('pointermove', aim, { passive: true }); addEventListener('resize', resize); addEventListener('keydown', keys, true); addEventListener('page', end); leave.onclick = () => close(); step.onclick = () => { all.classList.remove('named', 'asks'); leave.focus(); it.send({ enter: true }); };
  for (const e of real) e.inert = true; it.heard = m => { if (closing) return; if (m.through) { close(true); return; } all.classList.toggle('named', m.named); all.classList.toggle('asks', m.ask); };
  if (pieces) { see(false); await pieces.apart(); pieces.box.hidden = true; } else await all.animate({ opacity: [0, 1] }, 400).finished.catch(() => {});
  if (over || closing) return; all.classList.add('there'); leave.focus({ preventScroll: true });
  try { await it.ready; if (over || closing) return; all.prepend(it.canvas); it.send({ box: shape() }); it.send({ start: true }); } catch { all.querySelector('.no').textContent = 'This browser cannot draw the shrine.'; }
}
return { open, prepare, get on() { return on; } };
})();
