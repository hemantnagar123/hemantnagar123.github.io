// The live translation page: a recorded session of our model, shown at its real speed. The sound itself is the picture: every point is a pitch at a moment.
(() => {
const band = $('band'), hi = $('hi'), en = $('en'), wait = $('wait'), when = $('when'), waves = $('waves'), pen = waves.getContext('2d'), stop = $('stop');
let clips, clip, words = [], sound = null, visible = false, running = !calm, t = 0, W = 0, Hh = 0, then = 0, drawn = -1, box = null;

function start() {
  if (clips) return; clips = [];
  fetch('translation/clips.json').then(r => r.json()).then(list => {
    clips = list; $('clips').innerHTML = clips.map((c, i) => `<button type="button" data-i="${i}">${c.name}</button>`).join(''); choose(0);
  }).catch(() => { clips = null; $('how').textContent = 'The animation could not load. Reload the page to try again.'; });
}
function choose(i) {
  const c = clip = clips[i]; [...$('clips').children].forEach((b, k) => b.setAttribute('aria-pressed', k === i));
  const fill = (el, list) => { el.innerHTML = ''; return list.map(([w, at]) => { const s = document.createElement('span'); s.textContent = w; el.append(s, ' '); return { s, at, on: null }; }); };
  words = [...fill(hi, c.hindi), ...fill(en, c.english)];
  $('meant').textContent = c.meaning; $('before').textContent = c.before; $('after').textContent = c.after;
  when.max = c.length; t = calm ? c.length : 0; sound = null; measure();
  Field.voices(c.key).then(v => { if (clip === c) { sound = v; light(); } }).catch(() => {});
}
// the points of the recording move from right to left. what is spoken now lights up on the line in the middle
function light() {
  if (!visible || !sound) return;
  const v = sound, o = Field.o, jump = Float32Array.from({ length: v.n }, () => Math.random() - .5);
  Field.play({ own: true, n: v.n, d: new Float32Array(v.n * 5), live: j => {
    const d = v.t[j] - t, x = box.x + d * box.v; if (x < box.l || x > box.r) { o[4] = 0; o[0] = asp; return; }
    const e = v.lang[j]; if (e && d > 0) { o[4] = 0; o[0] = x; o[1] = box.y; return; } // no English before it is spoken
    const past = d < 0 ? Math.min(1, -d / 3) : 0, now = Math.exp(-((d * 9) ** 2)), h = (.05 + v.f[j] ** .72 * .95) * box.h * (1 + now * .12);
    o[0] = x + jump[j] * .004; o[1] = box.y + (e ? -h : h) + past * jump[j] * box.h * .28; o[2] = 2.7 + now * 2.6; o[3] = now > .5 ? 0 : e ? 1 : 1.5;
    o[4] = (d < 0 ? 1.15 * (1 - past * .68) : .4) * (.45 + v.e[j]) + now * .9; o[4] *= Math.max(0, Math.min(1, (x - box.l) * 7, (box.r - x) * 7));
  } });
}
function where() { const r = band.getBoundingClientRect(), a = toQ(r.left + r.width * .44, r.top + r.height / 2), phone = innerWidth < 800; box = { x: a[0], y: a[1], l: toQ(r.left, 0)[0], r: toQ(r.right, 0)[0], h: r.height / 2 / vh, v: asp / (phone ? 3.6 : 7.4) }; }
function measure() {
  if (!visible || !clip) return; where();
  const phone = innerWidth < 800;
  for (const el of [hi, en]) { // letters as large as the space allows
    let s = phone ? 30 : Math.min(52, innerWidth * .034); do { el.style.fontSize = s + 'px'; s -= 1; } while (s > 14 && el.scrollHeight > el.clientHeight + 2);
  }
  const d = Math.min(devicePixelRatio || 1, 2); W = waves.clientWidth; Hh = waves.clientHeight; waves.width = Math.round(W * d); waves.height = Math.round(Hh * d); pen.setTransform(d, 0, 0, d, 0, 0); drawn = -1;
}
function tape() { // the whole recording in small, to jump around in
  if (!W || t === drawn) return; drawn = t;
  const at = s => s / clip.length * W, n = clip.hindiBars.length, step = W / n, mid = Hh * .5, tall = mid - 3;
  pen.clearRect(0, 0, W, Hh);
  for (let i = 0; i < n; i++) for (const [bars, up, c] of [[clip.hindiBars, 1, '#e8453c'], [clip.englishBars, 0, '#3b9dff']]) {
    const h = bars[i] * tall; if (h < .7) continue; pen.globalAlpha = i * step <= at(t) ? 1 : .32; pen.fillStyle = c; pen.fillRect(i * step, up ? mid - 1 - h : mid + 1, Math.max(1, step - 1.6), h);
  }
  pen.globalAlpha = 1; const a = at(clip.hindiStart), b = at(clip.englishStart), y = mid + 9; pen.strokeStyle = '#ffffffaa'; pen.lineWidth = 1.5;
  pen.beginPath(); pen.moveTo(a + 1, y - 4); pen.lineTo(a + 1, y + 4); pen.moveTo(a + 1, y); pen.lineTo(b - 4, y); pen.moveTo(b - 4, y - 4); pen.lineTo(b - 4, y + 4); pen.stroke();
  pen.fillStyle = '#fff'; pen.fillRect(Math.min(W - 2, at(t)), 0, 2, Hh);
}
let hold = 0;
function paint(now) {
  if (!visible) return; requestAnimationFrame(paint);
  const dt = Math.min(.05, (now - then) / 1000); then = now; if (!clip) return;
  where();
  if (running && box.y > -.9 && box.y < .9) { if (t < clip.length) t = Math.min(clip.length, t + dt); else if ((hold += dt) > 2.4) { hold = 0; t = 0; } }
  for (const w of words) { const on = t >= w.at; if (on !== w.on) { w.on = on; w.s.classList.toggle('lit', on); } }
  const late = clip.englishStart - clip.hindiStart, gone = t - clip.hindiStart; wait.style.opacity = gone > .2 && gone < late ? 1 : 0; wait.textContent = `Listening for ${Math.max(0, Math.min(late, gone)).toFixed(1)} seconds`;
  tape(); if (document.activeElement !== when || running) when.value = t;
}
const sign = () => { stop.textContent = running ? 'Pause' : 'Play'; };
stop.addEventListener('click', () => { running = !running; if (running && t >= clip?.length) t = 0; hold = 0; sign(); }); sign();
when.addEventListener('input', () => { t = +when.value; hold = 0; });
$('clips').addEventListener('click', e => { const b = e.target.closest('button'); if (b) choose(+b.dataset.i); });
function turn(page) {
  const was = visible; visible = page === 'translation'; if (!visible || was) return;
  $('translation').scrollTop = 0; t = calm && clip ? clip.length : 0; start(); measure(); light(); charts(); requestAnimationFrame(paint);
}
new ResizeObserver(measure).observe(band); document.fonts.ready.then(measure);

// charts
const steps = [ // name, delay, its range, BLEU, its range
  ['The model we started from', 3.91, 3.74, 4.08, 30.77, 29.56, 32.02], ['Trained on earlier English', 2.46, 2.32, 2.64, 39.23, 37.88, 40.52],
  ['First stage', 3.35, 3.17, 3.54, 44.31, 42.95, 45.74], ['With our reward', 2.95, 2.78, 3.07, 45.22, 43.94, 46.62], ['Final model', 3.02, 2.85, 3.16, 47.29, 46.03, 48.63]];
const ours = [4.96, 4.6, 4.53, 4.49, 4.42, 4.39, 4.38, 4.29, 4.28, 4.24, 4.11], paper = [4.96, 4.89, 5.08];
function charts() {
  if ($('spread').firstChild) return;
  const x = v => 44 + (v - 2.2) / 2 * 500, y = v => 330 - (v - 26) / 26 * 310;
  let s = '<svg viewBox="0 0 560 384" role="img" aria-label="Quality against delay. Start: BLEU 30.8 at 3.9 seconds. Earlier English: 39.2 at 2.5 seconds. First stage: 44.3 at 3.4 seconds. With our reward: 45.2 at 3.0 seconds. Final model: 47.3 at 3.0 seconds.">';
  for (const v of [30, 40, 50]) s += `<path d="M44 ${y(v)}H544" stroke="var(--pale)" stroke-opacity=".16"/><text x="34" y="${y(v) + 5}" text-anchor="end" fill="var(--soft)">${v}</text>`;
  for (const v of [2.5, 3, 3.5, 4]) s += `<text x="${x(v)}" y="350" text-anchor="middle" fill="var(--soft)">${v} s</text>`;
  s += `<text x="44" y="${y(50) - 10}" fill="var(--soft)">BLEU</text><text x="544" y="376" text-anchor="end" fill="var(--soft)">Delay behind the speaker</text>`;
  const spots = [[73, 28, 'end'], [2, 32, 'middle'], [15, 24, 'start'], [-13, 22, 'end'], [14, -9, 'start']];
  steps.forEach(([name, l, l0, l1, b, b0, b1], i) => {
    const c = i === 4 ? 'var(--accent)' : 'var(--soft)', [dx, dy, anchor] = spots[i];
    s += `<g><title>${name}: BLEU ${b} (${b0} to ${b1}), delay ${l} s (${l0} to ${l1})</title><circle cx="${x(l)}" cy="${y(b)}" r="22" fill="transparent"/><path d="M${x(l0)} ${y(b)}H${x(l1)}M${x(l)} ${y(b0)}V${y(b1)}" stroke="${c}" stroke-opacity=".55" stroke-width="1.5"/><circle cx="${x(l)}" cy="${y(b)}" r="${i === 4 ? 9 : 6}" fill="${c}" stroke="var(--bg)" stroke-width="2"/><text x="${x(l) + dx}" y="${y(b) + dy}" text-anchor="${anchor}" fill="var(--pale)"${i === 4 ? ' font-weight="600"' : ''}>${name}</text></g>`;
  });
  $('spread').innerHTML = s + '</svg>';
  const u = v => 44 + v / 500 * 440, v = d => 20 + (5.2 - d) / 1.2 * 170, line = a => a.map((d, i) => `${i ? 'L' : 'M'}${u(i * 50)} ${v(d)}`).join('');
  s = '<svg viewBox="0 0 560 246" role="img" aria-label="With the published reward the delay went from 4.96 to 5.08 seconds after 100 updates. With ours it went to 4.53 after 100 and 4.11 after 500.">';
  for (const d of [5, 4.5, 4]) s += `<path d="M44 ${v(d)}H484" stroke="var(--pale)" stroke-opacity=".16"/><text x="34" y="${v(d) + 5}" text-anchor="end" fill="var(--soft)">${d} s</text>`;
  for (const n of [0, 100, 200, 300, 400, 500]) s += `<text x="${u(n)}" y="214" text-anchor="middle" fill="var(--soft)">${n}</text>`;
  s += `<text x="484" y="238" text-anchor="end" fill="var(--soft)">Training updates</text><path d="${line(paper)}" fill="none" stroke="var(--soft)" stroke-width="2"/><path d="${line(ours)}" fill="none" stroke="var(--accent)" stroke-width="3" stroke-linejoin="round"/>`;
  for (const [a, c, n] of [[paper, 'var(--soft)', 'Published reward'], [ours, 'var(--accent)', 'Our reward']]) a.forEach((d, i) => { s += `<g><title>${n}, update ${i * 50}: ${d} s</title><circle cx="${u(i * 50)}" cy="${v(d)}" r="14" fill="transparent"/><circle cx="${u(i * 50)}" cy="${v(d)}" r="${i === a.length - 1 ? 5 : 3}" fill="${c}"/></g>`; });
  s += `<text x="${u(100) + 12}" y="${v(5.08) + 1}" fill="var(--pale)">Published reward, 5.08 s</text><text x="${u(500)}" y="${v(4.11) - 46}" text-anchor="end" fill="var(--pale)" font-weight="600">Our reward, 4.11 s</text>`;
  $('lag').innerHTML = s + '</svg>';
}
// two example sentences: 8 Hindi words make 7 English ones, then 20 make 16
function count() {
  const n = +$('heard').value, done = n >= 28 ? 23 : n >= 8 ? 7 : 0, all = n <= 8 ? Math.floor(n / 8 * 7) : 7 + Math.floor((n - 8) / 20 * 16);
  const row = (name, many, first, total, mine) => `<div${mine ? ' class="mine"' : ''}><p>${name}</p><span aria-hidden="true">${Array.from({ length: total }, (_, i) => (i === first ? '<i class="gap"></i>' : '') + `<i${i < many ? ' class="on"' : ''}></i>`).join('')}</span></div>`;
  $('rows').innerHTML = row(`Hindi heard: ${n} of 28 words, in two sentences`, n, 8, 28) + row(`English that counts, published method: ${done} of 23 words`, done, 7, 23) + row(`English that counts, ours: ${all} of 23 words`, all, 7, 23, 1);
}
$('heard').addEventListener('input', count); count();

addEventListener('page', e => turn(e.detail));
turn(open); // the page may already be open when this file loads
})();
