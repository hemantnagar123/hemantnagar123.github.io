// The Cellophane page. The cells are what our model returned for one test photo, see build/cells.py
(() => {
const root = $('cellophane'), TAU = Math.PI * 2, RED = [232, 69, 60], BLUE = [59, 157, 255], VIOLET = [168, 92, 255];
const ease = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t), span = (t, a, b) => ease((t - a) / (b - a)), mix = (a, b, k) => a + (b - a) * k, rgba = (c, a) => `rgba(${c.map(Math.round)},${a})`;
const picture = src => new Promise(done => { const i = new Image(); i.onload = () => done(i); i.src = 'cellophane/' + src; });
const pen = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })]; };
let visible = false, loaded;

// ---- lift them apart. every cell is a sheet of clear film, blue or red, so purple is where two of them overlap
const deck = $('deck'), glass = deck.firstElementChild, view = glass.querySelector('canvas'), g = view.getContext('2d'), says = [...glass.querySelectorAll('.says p')], hand = $('peel');
// deeper than the colours of the site, because light adds up where films overlap
const DEEP = [30, 84, 255], WARM = [240, 26, 50], COLOURS = [DEEP, WARM, DEEP, WARM, WARM, WARM, DEEP], MID = [633, 631], FILM = [150, 46, 966, 1170]; // the middle of the pile, and the size of a sheet, in pixels of the photo
let W = 0, H = 0, films, photo, p = 0, goal = 0, last = 0, moving = false, side = 0, tilt = 0;
function film(img, c, colour) {
  const [body, a] = pen(c.w, c.h), [marks, b] = pen(c.w, c.h); a.drawImage(img, c.sx, c.sy, c.w, c.h, 0, 0, c.w, c.h); const d = a.getImageData(0, 0, c.w, c.h), q = d.data, m = b.createImageData(c.w, c.h);
  for (let i = 0; i < q.length; i += 4) {
    const dense = q[i] / 255, shared = q[i + 1], x = i / 4 % c.w, y = i / 4 / c.w | 0, v = .2 + dense * 1.5, white = Math.max(0, dense - .36) * .8;
    for (let n = 0; n < 3; n++) q[i + n] = Math.min(255, mix(colour[n], 255, white) * v); if (q[i + 3] < 3) q[i + 3] = 0;
    if (shared > 90 && (x + y) % 17 < 2.4) { m.data[i] = m.data[i + 1] = m.data[i + 2] = 255; m.data[i + 3] = q[i + 3] * .34; }
  }
  a.putImageData(d, 0, 0); b.putImageData(m, 0, 0); const line = new Path2D(); for (let i = 0; i < c.line.length; i += 2) line.lineTo(c.line[i], c.line[i + 1]); line.closePath();
  const shine = a.createLinearGradient(0, 0, c.w, c.h); for (const [at, v] of [[0, 0], [.24, .02], [.3, .16], [.34, .03], [.38, .1], [.42, 0], [.72, 0], [.76, .07], [.8, 0], [1, 0]]) shine.addColorStop(at, `rgba(255,255,255,${v})`); a.globalCompositeOperation = 'source-atop'; a.fillStyle = shine; a.fillRect(0, 0, c.w, c.h); // light on the film
  return { body, marks, line, colour, middle: [c.x + c.w / 2, c.y + c.h / 2] };
}
// the photo without a hard border
function soft(img) { const n = img.width, [c, x] = pen(n, n); x.drawImage(img, 0, 0); x.globalCompositeOperation = 'destination-in'; for (const [a, b] of [[n, 0], [0, n]]) { const f = x.createLinearGradient(0, 0, a, b); for (const [at, v] of [[.02, 0], [.12, 1], [.88, 1], [.98, 0]]) f.addColorStop(at, `rgba(0,0,0,${v})`); x.fillStyle = f; x.fillRect(0, 0, n, n); } return c; }
function size() {
  const w = view.clientWidth, h = view.clientHeight, d = Math.min(devicePixelRatio || 1, 2); if (!w || !h) return; W = w; H = h; view.width = w * d; view.height = h * d; g.setTransform(d, 0, 0, d, 0, 0); paint();
}
function paint() {
  if (!films || !W) return; g.clearRect(0, 0, W, H); const wide = W > 620, cols = wide ? 4 : 2, rows = 8 / cols, tw = W / cols, th = H / rows, colour = span(p, .05, .13), lean = span(p, .14, .36), names = span(p, .87, .94);
  const steep = 1.06, spin = -.62 + tilt * .12, flat = Math.min(H * .97 / 1130, W * .9 / 870), stack = Math.min(W * .84 / (FILM[2] * Math.cos(spin) + FILM[3] * Math.sin(-spin)), H * .43 / ((FILM[2] * Math.sin(-spin) + FILM[3] * Math.cos(spin)) * Math.cos(steep))), foot = (FILM[2] * Math.sin(-spin) + FILM[3] * Math.cos(spin)) * stack * Math.cos(steep), gap = Math.max(16, (H * .95 - foot) / 7), small = Math.min(tw * .84 / 566, (th - 40) * .9 / 516);
  // one sheet: where it is, how it lies and how big it is. n is its place in the stack, slot its place at the end
  const place = (n, slot, middle, draw) => {
    const k = span(p, .56 + slot * .014, .8 + slot * .014), up = span(p, .17 + n * .02, .4 + n * .02), a = lean * (1 - k), th1 = steep * a, ph = spin * a, z = (n - 3) * gap * up * (1 - k);
    const s = mix(mix(flat, stack, lean), small, k), X = mix(W / 2, (slot % cols + .5) * tw, k), Y = mix(H / 2 - z, (Math.floor(slot / cols) + .5) * th - 14, k);
    g.save(); g.translate(X, Y); g.transform(Math.cos(ph), Math.sin(ph) * Math.cos(th1), -Math.sin(ph), Math.cos(ph) * Math.cos(th1), 0, 0); g.scale(s, s); g.translate(-mix(MID[0], middle[0], k), -mix(MID[1], middle[1], k)); draw(k, a, s); g.restore();
    if (names > 0) { g.globalAlpha = names; g.fillStyle = '#c4c4c8'; g.font = `${wide ? 16 : 14.5}px "Schibsted Grotesk",sans-serif`; g.textAlign = 'center'; g.fillText(slot ? `${CELLS[slot - 1].shared}% overlapped` : 'The photo', (slot % cols + .5) * tw, (Math.floor(slot / cols) + 1) * th - 12); g.globalAlpha = 1; }
  };
  const sheet = (tone, a, s) => { if (a < .02) return; const [x, y, w, h] = FILM; g.save(); g.globalAlpha = a; g.beginPath(); g.roundRect(x, y, w, h, 30); g.fillStyle = rgba(tone, .045); g.fill(); g.lineWidth = 1 / s; g.strokeStyle = 'rgba(255,255,255,.26)'; g.stroke(); g.clip(); const move = p * 900 % 1500 - 300; g.fillStyle = 'rgba(255,255,255,.035)'; for (const [m, b] of [[0, 150], [210, 46]]) { g.beginPath(); g.moveTo(x + move + m, y); g.lineTo(x + move + m + b, y); g.lineTo(x + move + m + b - 420, y + h); g.lineTo(x + move + m - 420, y + h); g.fill(); } g.restore(); };
  place(0, 0, MID, (k, a, s) => { const v = Math.max(1 - colour, span(p, .2, .36) * mix(.75, 1, k)); sheet([255, 255, 255], a, s); g.globalAlpha = v; g.globalCompositeOperation = 'screen'; if (k > 0) { const f = mix(1, .58, k); g.translate(MID[0], MID[1]); g.scale(f, f); g.translate(-MID[0], -MID[1]); } g.drawImage(photo, 0, 0); });
  films.forEach((f, i) => place(i + 1, i + 1, f.middle, (k, a, s) => { sheet(f.colour, a, s); if (!colour) return; const c = CELLS[i]; g.globalCompositeOperation = 'screen'; g.globalAlpha = colour; g.translate(c.x, c.y); g.drawImage(f.body, 0, 0); const mark = span(p, .8, .9); if (mark) { g.globalAlpha = mark; g.drawImage(f.marks, 0, 0); } g.globalAlpha = colour * .95; g.lineWidth = 1.5 / s; g.strokeStyle = rgba(f.colour === DEEP ? [96, 170, 255] : [255, 92, 84], 1); g.stroke(f.line); }));
  const now = p < .13 ? 0 : p < .57 ? 1 : 2; says.forEach((e, i) => e.classList.toggle('on', i === now));
}
function where() { // how far the page is scrolled through this part
  if (calm) return; const a = deck.getBoundingClientRect(), b = glass.clientHeight; goal = Math.max(0, Math.min(1, ($('bar').offsetHeight - a.top) / (a.height - b))); wake();
}
function wake() { if (!moving && visible) { moving = true; last = performance.now(); requestAnimationFrame(step); } }
function step(now) {
  const k = 1 - Math.exp(-Math.min(60, now - last) / 85); last = now; p += (goal - p) * k; tilt += (side - tilt) * k; const still = Math.abs(goal - p) < .0004 && Math.abs(side - tilt) < .002; if (still) { p = goal; tilt = side; } paint(); if (!still && visible) requestAnimationFrame(step); else moving = false;
}
root.addEventListener('scroll', where, { passive: true }); if (!calm) glass.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { side = (e.offsetX / W - .5) * 2; wake(); } });
if (calm) { deck.classList.add('calm'); hand.oninput = () => { p = hand.value / 100; paint(); }; } else hand.parentNode.remove();

// ---- two parts make one cell. red and blue make purple
const join = $('join'), jc = join.querySelector('canvas'), key = $('merge').firstElementChild; let parts, j = 0, to = 0, joined = false, seen = false;
async function split() {
  const [a, b] = await Promise.all([picture('parts.webp'), picture('whole.webp')]), n = 960, [, x] = pen(n, n), [, y] = pen(n, n); x.drawImage(a, 0, 0); y.drawImage(b, 0, 0); const q = x.getImageData(0, 0, n, n).data, w = y.getImageData(0, 0, n, n).data, out = {};
  const make = f => { const [c, o] = pen(n, n), d = o.createImageData(n, n); for (let i = 0; i < q.length; i += 4) { const [r, s, t, u] = f(q[i] / 255, i); d.data[i] = r; d.data[i + 1] = s; d.data[i + 2] = t; d.data[i + 3] = u; } o.putImageData(d, 0, 0); return c; }, tone = (c, v) => c.map(k => Math.min(255, mix(k, 255, Math.max(0, v - .55) * .7) * (.34 + v * 1.1)));
  out.photo = make((v) => [v * 235, v * 235, v * 240, 255]); out.photo = soft(out.photo); out.red = make((v, i) => [...tone(RED, v), q[i + 1]]); out.blue = make((v, i) => [...tone(BLUE, v), q[i + 2] * (1 - q[i + 1] / 255)]); out.whole = make((v, i) => [...tone(VIOLET, v), w[i]]); parts = out;
}
function drawJoin() {
  if (!parts || !jc.clientWidth) return; const [g, w] = sheet(jc, Math.min(jc.clientWidth * .74, 420)), h = parseFloat(jc.style.height), s = Math.min(w / 900, h / 790), k = ease(j), far = 62 * (1 - k); g.fillStyle = '#050506'; g.fillRect(0, 0, w, h); g.translate(w / 2, h / 2); g.scale(s, s); g.translate(-475, -478);
  g.globalAlpha = .34; g.drawImage(parts.photo, 0, 0); g.globalAlpha = 1; const done = span(j, .82, 1); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1 - done; g.drawImage(parts.red, far * .75, -far); g.drawImage(parts.blue, -far * .75, far * .8); g.globalAlpha = done; g.drawImage(parts.whole, 0, 0);
  const flash = Math.max(0, 1 - Math.abs(j - .9) / .1) * (calm ? 0 : 1); if (flash) { const f = g.createRadialGradient(480, 480, 0, 480, 480, 460); f.addColorStop(0, `rgba(205,150,255,${.55 * flash})`); f.addColorStop(1, 'rgba(120,40,255,0)'); g.globalCompositeOperation = 'screen'; g.globalAlpha = 1; g.fillStyle = f; g.fillRect(-300, -300, 1600, 1600); g.fillStyle = `rgba(240,222,255,${ease(flash)})`; g.font = '900 260px "Noto Serif JP",serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('茈', 490, 490); } // Gojo's purple
}
function meet() { to = joined ? 1 : 0; key.textContent = joined ? 'Take it apart' : 'Join the parts'; if (calm) { j = to; drawJoin(); return; } if (meet.on) return; meet.on = true; let before = performance.now(); const go = now => { const d = (now - before) / 1100; before = now; j += Math.sign(to - j) * Math.min(Math.abs(to - j), d); drawJoin(); if (j !== to && visible) requestAnimationFrame(go); else { meet.on = false; j = to; drawJoin(); } }; requestAnimationFrame(go); }
key.onclick = () => { joined = !joined; seen = true; meet(); };
new IntersectionObserver(e => { if (e[0].isIntersecting && visible && !seen) { seen = true; setTimeout(() => { if (!joined) { joined = true; meet(); } }, calm ? 0 : 900); } }, { threshold: .7 }).observe(jc);

// ---- a check without a slope. the same pixel, once rounded and once not
const slope = $('slope'), sc = slope.querySelector('canvas'), knob = $('sure'), told = slope.querySelector('p');
function drawSlope() {
  if (!sc.clientWidth) return; const narrow = sc.clientWidth < 460, [g, w] = sheet(sc, narrow ? 200 : 236), h = parseFloat(sc.style.height), v = knob.value / 10, sig = x => 1 / (1 + Math.exp(-x)), here = sig(v), each = (w - (narrow ? 22 : 44)) / 2; g.font = `${narrow ? 14 : 15}px "Schibsted Grotesk",sans-serif`;
  [[0, 'Rounded to 0 or 1', x => x > 0 ? 1 : 0, 0, '#8b8b93'], [w - each, 'Not rounded', sig, here * (1 - here), rgba(BLUE, 1)]].forEach(([x0, name, f, rise, colour]) => {
    const top = 46, low = h - 14, X = x => x0 + 6 + (x + 6) / 12 * (each - 12), Y = y => low - y * (low - top); g.fillStyle = '#f5f5f3'; g.textAlign = 'left'; g.fillText(name, x0, 17); g.strokeStyle = '#ffffff26'; g.lineWidth = 1; g.beginPath(); g.moveTo(x0, low + .5); g.lineTo(x0 + each, low + .5); g.stroke();
    g.strokeStyle = colour; g.lineWidth = 2; g.beginPath(); for (let i = 0; i <= 240; i++) { const x = i / 20 - 6; g.lineTo(X(x), Y(f(x))); } g.stroke();
    const dx = each * .17, dy = rise * dx / (each - 12) * 12 * (low - top); g.strokeStyle = rise > .004 ? '#f5f5f3' : rgba(RED, 1); g.lineWidth = 2; g.beginPath(); g.moveTo(X(v) - dx, Y(f(v)) + dy); g.lineTo(X(v) + dx, Y(f(v)) - dy); g.stroke(); g.fillStyle = g.strokeStyle; g.beginPath(); g.arc(X(v), Y(f(v)), 5, 0, TAU); g.fill();
  });
  told.textContent = `The model is ${Math.round(here * 100)}% sure that this pixel is part of the cell. Rounded, the slope is 0, so nothing changes. Not rounded, the slope is ${(here * (1 - here)).toFixed(2)}.`;
}
knob.oninput = drawSlope;

// ---- to scale: 8 units are one pixel
{ const u = 8, x = 12, y = 22, edge = [[4, 0], [8, 0], [11, 2], [13, 5], [13, 9], [11, 12], [7, 13], [3, 12], [0, 9], [0, 4], [2, 1]], X = x + 10 * u, Y = y + 9 * u; const at = i => { const [a, b] = edge[i % edge.length], [c, d] = edge[(i + 1) % edge.length]; return `${X + (a + c) / 2 * u} ${Y + (b + d) / 2 * u}`; }, round = `M${at(0)}` + edge.map((_, i) => { const [a, b] = edge[(i + 1) % edge.length]; return `Q${X + a * u} ${Y + b * u} ${at(i + 1)}`; }).join(''); let grid = ''; for (let i = 1; i < 32; i++) grid += `M${x + i * u} ${y}v${32 * u}M${x} ${y + i * u}h${32 * u}`;
  $('tiny').firstElementChild.innerHTML = `<path d="${grid}" stroke="#ffffff12"/><radialGradient id="nucleus"><stop stop-color="#8cc6ff"/><stop offset="1" stop-color="rgb(${BLUE})"/></radialGradient><path d="${round}" fill="url(#nucleus)"/><rect x="${x}" y="${y}" width="${32 * u}" height="${32 * u}" rx="3" fill="none" stroke="rgb(${RED})" stroke-width="2.5"/><g fill="#c4c4c8"><path d="M${x + 32 * u + 6} ${y + 40}h26M${X + 13 * u + 8} ${Y + 6.5 * u}H${x + 32 * u + 32}" stroke="#8b8b93"/><text x="${x + 32 * u + 42}" y="${y + 36}">DoNet’s smallest box</text><text x="${x + 32 * u + 42}" y="${y + 58}" fill="#f5f5f3">32 pixels</text><text x="${x + 32 * u + 42}" y="${Y + 6 * u}">A small nucleus</text><text x="${x + 32 * u + 42}" y="${Y + 6 * u + 22}" fill="#f5f5f3">about 13 pixels</text></g>`; }

// ---- every dot is one training run
const RUNS = [['Dice', 'how well the shapes match', [88.78, 88.57, 88.72], [92.71, 92.55, 92.69]], ['F1', 'how many cells are found', [94.81, 94.85, 94.75], [96.1, 95.85, 95.52]], ['AJI', 'both in one number', [82.45, 82.62, 82.48], [83.31, 82.85, 82.69]], ['mAP', 'precision, from loose to strict', [70.29, 70.23, 70.24], [71, 70.57, 70.71]]];
const mean = a => a.reduce((x, y) => x + y) / a.length;
$('runs').innerHTML = RUNS.map(([name, text, a, b]) => { const row = (l, c) => `<p class="track ${c}"><span aria-hidden="true">${l.map(v => `<i style="left:${((v - 68) / 30 * 100).toFixed(2)}%"></i>`).join('')}</span><b>${(Math.round(mean(l) * 100 + 1e-6) / 100).toFixed(2)}</b></p>`; return `<div><h6><b>${name}</b> ${text}</h6>${row(a, '')}${row(b, 'us')}</div>`; }).join('');

async function turn(name) {
  visible = name === 'cellophane'; if (!visible) return;
  loaded ??= Promise.all([picture('cells.webp'), picture('photo.webp'), split(), document.fonts.load('16px "Schibsted Grotesk"').catch(() => {}), document.fonts.load('900 40px "Noto Serif JP"', '茈').catch(() => {})]).then(([a, b]) => { photo = soft(b); films = CELLS.map((c, i) => film(a, c, COLOURS[i])); });
  await loaded; size(); where(); p = calm ? hand.value / 100 : goal; paint(); drawJoin(); drawSlope();
}
new ResizeObserver(() => { if (visible) { size(); where(); drawJoin(); drawSlope(); } }).observe(root.querySelector('.body'));
addEventListener('page', e => turn(e.detail)); turn(open);
})();
