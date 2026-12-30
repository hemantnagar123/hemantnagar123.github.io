// The Atlas page: a small terminal. It draws what the real program prints and sends it the keys you press.
(() => {
const term = $('term'), screen = $('screen'), keys = $('keys'), note = $('note');
const KEEP = '\u200b'; // one character always stays in the hidden text field, so that a phone can report "delete"
let worker, rows = [], visible = false, state = 0, cols = 0, many = 0, cellW = 9, cellH = 18, before = KEEP, typing = 0;
const color = { 30: '#0b0b0d', 31: '#f0623c', 32: '#3fae72', 33: '#f5b942', 34: '#5b8ae6', 35: '#e08fb0', 36: '#58c4e0', 37: '#f1ede4', 90: '#979084', 92: '#86e3a6' };
const cube = [0, 95, 135, 175, 215, 255], safe = t => t.replace(/[&<>]/g, c => '&#' + c.charCodeAt() + ';').replace(/█+/g, '<b>$&</b>');
const many256 = n => n > 231 ? `rgb(${Array(3).fill(8 + 10 * (n - 232))})` : `rgb(${cube[(n - 16) / 36 | 0]},${cube[((n - 16) / 6 | 0) % 6]},${cube[(n - 16) % 6]})`;
function html(line) { // codes for colours and fonts become styled text
  let out = '', on = {}, last = 0, m; const code = /\x1b\[([0-9;?]*)([A-Za-z])/g;
  const put = t => {
    if (!t) return; const front = on.turn ? '#0b0b0d' : on.fg || on[1] && '#fff', back = on.turn ? on.fg || '#f1ede4' : on.back;
    const style = [front && 'color:' + front, back && 'background:' + back, on[1] && 'font-weight:700', on[3] && 'font-style:italic', on[4] && 'text-decoration:underline;text-underline-offset:.2em'].filter(Boolean).join(';');
    out += style ? `<i style="${style}">${safe(t)}</i>` : safe(t);
  };
  while ((m = code.exec(line))) {
    put(line.slice(last, m.index)); last = code.lastIndex; if (m[2] !== 'm') continue;
    const n = m[1].split(';').map(Number);
    for (let i = 0; i < n.length; i++) {
      if (!n[i]) on = {};
      else if ((n[i] === 38 || n[i] === 48) && n[i + 1] === 5) { on[n[i] === 38 ? 'fg' : 'back'] = many256(n[i + 2]); i += 2; }
      else if (n[i] === 7) on.turn = true; else if (n[i] < 10) on[n[i]] = true;
      else if (color[n[i]]) on.fg = color[n[i]]; else if (color[n[i] - 10]) on.back = color[n[i] - 10];
    }
  }
  put(line.slice(last)); return out;
}
function start() {
  if (worker) return; note.textContent = 'Loading Atlas';
  try { worker = new Worker('atlas-worker.js'); } catch (e) { fail(); return; }
  worker.onerror = fail;
  worker.onmessage = ({ data }) => {
    if (data.part && !rows.length) note.textContent = `Loading Atlas and its index, ${Math.round(data.part * 100)}%`;
    if (data.failed) fail();
    if (data.rows) {
      note.textContent = ''; state = data.state;
      if (rows.length !== data.many) { screen.innerHTML = ''; rows = Array.from({ length: data.many }, () => screen.appendChild(document.createElement('div'))); }
      for (const [i, l] of data.rows) if (rows[i].line !== l) { rows[i].line = l; rows[i].innerHTML = html(l) || ' '; changed = performance.now(); }
      term.classList.toggle('list', state === 2);
    }
    if (data.hurt) survived(data.hurt);
    if (data.url) window.open(data.url, '_blank', 'noopener');
    if (data.quit) location.hash = 'projects';
  };
}
function fail() { note.textContent = 'Atlas could not load. Reload the page to try again, or read the code on GitHub.'; }
const send = k => worker?.postMessage({ keys: k });
function measure() { // as many columns and rows as fit, like a real terminal window
  if (!visible) return; const wide = term.clientWidth, phone = innerWidth < 800;
  const probe = document.createElement('div'); probe.style.cssText = 'position:absolute;visibility:hidden;white-space:pre'; probe.textContent = '0'.repeat(100); screen.append(probe);
  const dots = devicePixelRatio || 1; term.style.fontSize = '100px'; const em = probe.offsetWidth / 1e4; probe.remove();
  cellW = Math.max(1, Math.round((phone ? 7.2 : Math.max(7.5, Math.min(10.5, wide / 124))) * dots)) / dots; cellH = cellW * 2; // whole pixels, so that the block letters have no gaps
  term.style.fontSize = cellW / em + 'px'; term.style.lineHeight = cellH + 'px';
  const c = Math.floor(wide / cellW), r = Math.floor(term.clientHeight / cellH); if (c === cols && r === many) return; cols = c; many = r; worker?.postMessage({ size: [c, r] });
}
new ResizeObserver(measure).observe(term); document.fonts.load('16px "Cascadia Mono"').then(measure, () => {});

const clear = () => { keys.value = before = KEEP; };
keys.addEventListener('input', () => { used = true; // works for keyboards, phones and pasted text
  const v = keys.value; let i = 0; while (i < v.length && v[i] === before[i]) i++;
  send('\x7f'.repeat(before.length - i) + v.slice(i).replaceAll(KEEP, '')); before = v; if (!v || state > 1) clear();
});
const special = { ArrowUp: '\x1b[A', ArrowDown: '\x1b[B', ArrowRight: '\x1b[C', ArrowLeft: '\x1b[D', Home: '\x1b[H', End: '\x1b[F', PageUp: '\x1b[5~', PageDown: '\x1b[6~', Enter: '\r', Tab: '\t', Back: '\x1b[Z', Escape: '\x1b' };
keys.addEventListener('keydown', e => {
  if (e.ctrlKey && e.key === 'c' && !getSelection().toString()) { e.preventDefault(); send('\x03'); return; }
  if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return; const k = special[e.key === 'Tab' && e.shiftKey ? 'Back' : e.key]; clearTimeout(typing);
  if (!k || (e.key === 'Tab' && state !== 4 && (e.shiftKey || state !== 1)) || (e.key === 'Escape' && !state)) return; // Tab and Escape do their normal work when Atlas has no use for them
  e.preventDefault(); if (k !== '\x1b[A' && k !== '\x1b[B') clear(); send(k);
});
let down = null;
term.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
term.addEventListener('click', e => {
  if (flat < 1) { used = true; keys.focus({ preventScroll: true }); return; } // the first click only turns the window to you
  if (getSelection().toString() || (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 8)) return;
  keys.focus({ preventScroll: true }); const box = screen.getBoundingClientRect(); if (state > 1) worker?.postMessage({ click: [Math.floor((e.clientY - box.top) / cellH), Math.floor((e.clientX - box.left) / cellW)] });
});
let rest = 0, changed = 0, asked = 0, way = 0, end = false; // end: the list or the page did not move any more, so the wheel moves the site again
term.addEventListener('wheel', e => { if (state !== 2 && state !== 4) return; const now = performance.now(), to = Math.sign(e.deltaY); if (to !== way || changed > asked) { way = to; end = false; asked = 0; }
  if (asked && changed < asked && now - asked > 220) end = true; if (end) return; e.preventDefault(); rest += e.deltaMode ? e.deltaY * 20 : e.deltaY; const by = state === 4 ? 26 : 90, n = Math.trunc(rest / by); if (n) { rest -= n * by; if (!asked || changed > asked) asked = now; send((n > 0 ? '\x1b[B' : '\x1b[A').repeat(Math.min(12, Math.abs(n)))); } }, { passive: false });
$('tries').addEventListener('click', e => { // runs a demo like a person would: letter by letter, then the keys after each |
  const b = e.target.closest('button'); if (!b) return; clearTimeout(typing); clear(); used = true; send('\x1b'.repeat(4) + '\x15'); // back to an empty search, whatever screen is open
  const [word, ...then] = b.dataset.keys.split('|'), todo = calm ? [word, ...then] : [...word, ...then]; let i = 0;
  const next = () => { send(todo[i++]); if (i < todo.length) typing = setTimeout(next, i < word.length || calm ? 55 : 750); }; next();
  if (matchMedia('(pointer:fine)').matches) keys.focus({ preventScroll: true });
});
// the window stands in space. it turns flat when you scroll, type or click in it
const mac = $('mac'); let used = false, flat = 0;
for (let i = 12; i; i--) { const s = document.createElement('i'); s.className = 'slab'; s.style.transform = `translateZ(${-i * 1.6}px)`; mac.prepend(s); }
function stand() {
  if (!visible) return; requestAnimationFrame(stand);
  const goal = calm || used ? 1 : Math.min(1, $('atlas').scrollTop / (innerHeight * .3)); flat += (goal - flat) * .09; if (Math.abs(goal - flat) < .002) flat = goal;
  const k = (1 - flat) * (innerWidth < 800 ? .55 : 1), x = mouse.seen ? pos.x / innerWidth - .5 : 0, y = mouse.seen ? pos.y / innerHeight - .5 : 0;
  mac.style.transform = k ? `perspective(${Math.max(1500, innerWidth * 1.15)}px) translateY(${k * -6}px) rotateX(${(17 - y * 9) * k}deg) rotateY(${(-19 + x * 14) * k}deg) rotateZ(${3 * k}deg) scale(${1 - .08 * k})` : ''; mac.classList.toggle('flat', !k);
}
// the wheel turns one notch for every damaged file that Atlas survives
const wheel = $('mahoraga').firstElementChild, hurt = $('hurt'), hex = n => n.toString(16).padStart(2, '0'); let turns = 0;
hurt.querySelector('button').addEventListener('click', e => { e.target.disabled = true; worker?.postMessage({ hurt: true }); });
function survived({ place, value, cut, old, said, size }) {
  const n = v => v.toLocaleString('en'); hurt.querySelector('button').disabled = false; if (said !== 'crash') turns++;
  wheel.style.transform = `rotate(${turns * 45}deg)`;
  hurt.querySelector('p').textContent = `${cut ? `Cut off after ${n(place)} of ${n(size)} bytes.` : `Byte ${n(place)} changed from ${hex(old)} to ${hex(value)}.`} ${said === 'crash' ? 'Atlas crashed.' : said ? `Atlas refused the file: “${said.replace('corrupt segment: ', '')}”.` : 'Atlas opened it and four searches still work.'} ${turns} broken ${turns === 1 ? 'file' : 'files'} survived.`;
}
for (const b of document.querySelectorAll('.copy')) b.addEventListener('click', () => navigator.clipboard.writeText(b.previousElementSibling.textContent).then(() => { b.textContent = 'Copied'; setTimeout(() => { b.textContent = 'Copy'; }, 1600); }, () => {}));
// the "Index" card: a square for every page, bright when the page contains the word
const lists = $('lists'), squares = lists.querySelector('canvas'), picks = lists.querySelector('[role=group]'), told = lists.querySelector('.quiet'); let data = null, word = '';
function pages() {
  if (!data || !visible) return; const n = data.pages.length, w = squares.clientWidth, across = w > 500 ? 40 : 26, step = w / across, [g] = sheet(squares, Math.ceil(n / across) * step), on = new Set(data.words[word]);
  for (let i = 0; i < n; i++) { g.fillStyle = on.has(i) ? tint('--accent') : '#ffffff1f'; g.beginPath(); g.roundRect(i % across * step, (i / across | 0) * step, step - 3, step - 3, 2.5); g.fill(); }
  told.textContent = `“${word}” is on ${on.size} of ${n} pages, so a search for it only looks at those.`; squares.setAttribute('aria-label', told.textContent);
  for (const b of picks.children) b.setAttribute('aria-pressed', b.textContent === word);
}
picks.addEventListener('click', e => { if (e.target.closest('button')) { word = e.target.textContent; pages(); } });
let wide = 0; new ResizeObserver(() => { if (visible && lists.clientWidth !== wide) { wide = lists.clientWidth; pages(); } }).observe(lists);
function cards() { if (data) return; data = false; fetch('atlas/words.json').then(r => r.json()).then(d => { data = d; word = Object.keys(d.words)[0]; picks.innerHTML = Object.keys(d.words).map(w => `<button type="button">${w}</button>`).join(''); pages(); }).catch(() => { data = null; }); }

function turn(page) {
  const was = visible; visible = page === 'atlas'; if (visible === was) return;
  if (visible) { $('atlas').scrollTop = 0; used = false; flat = calm ? 1 : 0; requestAnimationFrame(stand); start(); cards(); cols = 0; measure(); clear(); if (matchMedia('(pointer:fine)').matches) setTimeout(() => keys.focus({ preventScroll: true }), 60); }
  worker?.postMessage({ run: visible && !calm });
}
addEventListener('page', e => turn(e.detail));
turn(open); // the page may already be open when this file loads
})();
