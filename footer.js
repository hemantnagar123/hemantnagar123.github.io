// The footer. There is only one, and it moves to the end of whatever page is open, the projects too.
// A message typed here falls into the black hole, letter by letter, and arrives in the inbox behind this key.
// The key is meant to be public. To get one, enter your email address on https://web3forms.com, and it arrives by email.
// Without a key, the message is copied and the visitor can paste it on LinkedIn.
const MAILBOX = '8b8fd3a3-e7e9-4b4b-a399-f2d8190c724e';

(() => {
const end = $('end'), form = end.querySelector('form'), { name, email, message, botcheck } = form.elements, mirror = end.querySelector('.mirror');
const got = end.querySelector('.got'), wrong = end.querySelector('.wrong'), sheetOf = end.querySelector('.fall'), pen = sheetOf.getContext('2d');
const hole = Hole(end.querySelector('.sky'), (w, h) => w <= 1000 ? { x: w * .5, y: innerHeight * .23, size: Math.min(innerHeight * .56, w * 1.15) } : { x: w * .765, y: Math.min(h * .44, innerHeight * .4), size: Math.min(h, innerHeight) * .98 });
const LINKEDIN = 'https://www.linkedin.com/in/hemant-nagar-305822327', smooth = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
let busy = false, box;
if (!MAILBOX) { end.querySelector('.names').hidden = end.querySelector('small').hidden = true; end.querySelector('.about').textContent = 'Your words fall into the black hole. Then you paste them to me on LinkedIn.'; form.querySelector('button').textContent = 'Copy it'; }

// it belongs to the open page
addEventListener('page', e => {
  const at = e.detail || 'domain'; (document.querySelector(`#${at} .slot`) || $(at)).append(end); end.hidden = false; grow();
  hole.show(true);
});
const down = () => { // a page can still grow on the way down, so it looks again at the end
  const page = $(open || 'domain'), low = () => page.scrollHeight - page.scrollTop - page.clientHeight < 5, go = () => page.scrollTo({ top: 1e7, behavior: calm ? 'auto' : 'smooth' }); if (low()) return;
  const stop = new AbortController(), signal = stop.signal; for (const n of ['wheel', 'pointerdown', 'keydown']) addEventListener(n, () => stop.abort(), { signal, passive: true }); // the visitor scrolls
  page.addEventListener('scrollend', () => { stop.abort(); if (!low()) go(); }, { signal }); go();
};
$('write').onclick = e => { if (fired) { e.preventDefault(); down(); } };
end.querySelector('.up').onclick = e => { e.preventDefault(); $(open || 'domain').scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' }); };

// short messages are huge, long ones get smaller
function grow() {
  const n = message.value.length; end.dataset.size = n < 44 ? 'l' : n < 130 ? 'm' : 's';
  message.style.height = 'auto'; message.style.height = message.scrollHeight + 'px'; if (!busy) hole.grow = 1 + Math.min(n, 400) / 400 * .22;
}
new ResizeObserver(() => { if (end.isConnected && !end.hidden) grow(); }).observe(end.querySelector('.say'));

// where every letter stands on the screen. a hidden copy of the text has the same shape as the text field
function letters(from = 0, to = message.value.length) {
  mirror.textContent = message.value + '\u200b'; const text = mirror.firstChild, r = document.createRange(), o = end.getBoundingClientRect(), css = getComputedStyle(mirror), size = parseFloat(css.fontSize), out = [];
  for (let i = from; i < to && out.length < 1500;) {
    const ch = String.fromCodePoint(message.value.codePointAt(i)); r.setStart(text, i); r.setEnd(text, i += ch.length); if (!ch.trim()) continue;
    const b = r.getBoundingClientRect(), x = b.left - o.left + b.width / 2, y = b.top - o.top + b.height / 2;
    out.push({ ch, x, y, size, far: Math.hypot(x - hole.x, y - hole.y), turn: Math.atan2(y - hole.y, x - hole.x), luck: Math.random() });
  }
  return out;
}
function paper() { const w = end.clientWidth, h = end.clientHeight, d = Math.min(devicePixelRatio || 1, 2); if (box?.[0] !== w || box[1] !== h || box[2] !== d) { box = [w, h, d]; sheetOf.width = w * d; sheetOf.height = h * d; } pen.setTransform(1, 0, 0, 1, 0, 0); pen.clearRect(0, 0, sheetOf.width, sheetOf.height); }
// every letter is drawn once in all the colours it goes through (white, purple or red, white), and then only its picture moves
const TONES = 10; let set = null;
function stamps(l) {
  if (set?.size === l.size && set.d === box[2] && set.rows.has(l.ch)) return set;
  const all = [...new Set(message.value + l.ch)].filter(c => c.trim()), d = box[2], cell = Math.ceil(l.size * 1.5 * d), sheet = document.createElement('canvas'), p = sheet.getContext('2d'); sheet.width = cell * TONES * 2; sheet.height = cell * all.length;
  p.font = `600 ${l.size * d}px "Schibsted Grotesk",sans-serif`; p.textAlign = 'center'; const m = p.measureText('x'), drop = (m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2;
  for (let i = 0; i < TONES * 2; i++) { const e = i % TONES / (TONES - 1), k = smooth(.02, .5, e), hot = smooth(.6, 1, e), to = i < TONES ? [170, 120, 255] : [255, 70, 90]; p.fillStyle = `rgb(${[245, 245, 243].map((v, n) => Math.round((v + (to[n] - v) * k) * (1 - hot) + 255 * hot))})`; all.forEach((c, n) => p.fillText(c, (i + .5) * cell, (n + .5) * cell + drop)); }
  return set = { size: l.size, d, cell, sheet, rows: new Map(all.map((c, n) => [c, n])) };
}
// one letter on its way. u goes from 0 (in the text) to 1 (behind the horizon). it is pulled long like everything that falls in
function put(l, u, red, dim = 1) {
  const e = u ** 2.3, at = e => { const r = l.far * (1 - e), a = l.turn + (1.5 + l.luck * 1.3) * e ** 1.25; const room = Math.min(1, (box[0] / 2 - 16) / l.far); return [hole.x + Math.cos(a) * r * (1 - (1 - room) * Math.sin(Math.min(1, e * 1.6) * Math.PI / 2)), hole.y + Math.sin(a) * r * (1 - .5 * Math.sin(e * Math.PI))]; };
  const [x, y] = at(e), [bx, by] = at(Math.max(0, e - .012)), way = Math.atan2(y - by, x - bx), shake = Math.min(1, u * 9) * (1 - smooth(.1, .5, u)) * 2.2, d = box[2];
  pen.setTransform(d, 0, 0, d, (x + (Math.random() - .5) * shake) * d, (y + (Math.random() - .5) * shake) * d); pen.rotate(way); pen.scale(1 + e * 2.6, 1 - e * .62); pen.rotate(-way); pen.scale(1 - e * .5, 1 - e * .5);
  const m = stamps(l); if (!m) return; const k = Math.round(e * (TONES - 1)); pen.globalAlpha = dim * (1 - smooth(.93, 1, e));
  pen.drawImage(m.sheet, (red ? k + TONES : k) * m.cell, m.rows.get(l.ch) * m.cell, m.cell, m.cell, -m.cell / 2 / d, -m.cell / 2 / d, m.cell / d, m.cell / d);
}
const film = (ms, f) => new Promise(done => { let t0; const step = t => { t0 ??= t; const p = Math.min(1, (t - t0) / ms); f(p); p < 1 ? requestAnimationFrame(step) : done(); }; requestAnimationFrame(step); });
async function fall(list, back) { // the nearest letters go first
  if (!list.length || calm) return; const reach = Math.max(...list.map(l => l.far)), near = Math.min(...list.map(l => l.far)), wide = Math.max(1, reach - near); for (const l of list) l.wait = ((l.far - near) / wide * .8 + l.luck * .2) * .46;
  const big = hole.grow;
  await film((back ? 1100 : 1900) + Math.min(700, list.length * 4), q => { const p = back ? 1 - q : q; paper(); for (const l of list) { const u = (p - l.wait) / .54; if (u < 1) put(l, Math.max(0, u), back); } hole.charge = smooth(.25, .95, p); if (!back) hole.grow = big + p * .2; });
  paper();
}
async function blast() { // blue and red have met. purple leaves
  if (calm) return; const big = hole.grow;
  await film(230, p => { hole.grow = big * (1 - p * .72); hole.flash = p * p * 1.5; });
  film(1500, p => { hole.wave = p < 1 ? .02 + p * 2.3 : 0; hole.flash = 1.5 * (1 - smooth(0, .5, p)); hole.grow = big * .28 + (1 - big * .28) * smooth(.12, .75, p); hole.charge = 1 - smooth(.1, .8, p); });
}

// every key throws a faint copy of the letter into the hole
let sparks = [];
message.addEventListener('input', e => {
  grow(); if (wrong.textContent) tell(''); if (calm || busy || !e.data || e.isComposing || sparks.length > 22) return; const i = message.selectionStart, [l] = letters(Math.max(0, i - 1), i); if (!l) return;
  sparks.push({ l, t: performance.now() }); if (sparks.length > 1) return;
  const step = t => { if (busy) { sparks = []; return; } paper(); sparks = sparks.filter(s => t - s.t < 900); for (const s of sparks) put(s.l, Math.max(0, (t - s.t) / 900), false, .5); if (sparks.length) requestAnimationFrame(step); }; requestAnimationFrame(step);
});

async function deliver() {
  if (!MAILBOX) return navigator.clipboard.writeText(message.value.trim());
  const answer = await fetch('https://api.web3forms.com/submit', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, signal: AbortSignal.timeout(20000),
    body: JSON.stringify({ access_key: MAILBOX, subject: `${name.value.trim()} wrote to you on your site`, from_name: 'Your portfolio', name: name.value.trim(), email: email.value.trim(), message: message.value.trim(), botcheck: botcheck.checked }) });
  const said = await answer.json().catch(() => ({})); if (!answer.ok || !said.success) throw Error(said.message || said.body?.message || `answer ${answer.status}`);
}
function tell(text, field, fine) { wrong.textContent = text; for (const f of [name, email, message]) f.toggleAttribute('aria-invalid', f === field && !fine); if (field) { field.focus(); wrong.scrollIntoView({ block: 'nearest' }); } }
form.addEventListener('submit', async e => {
  e.preventDefault(); if (busy) return;
  if (!message.value.trim()) return tell('Write something first.', message);
  if (MAILBOX && !name.value.trim()) return tell('Tell me your name.', name);
  if (MAILBOX && (!email.value.trim() || !email.validity.valid)) return tell('I need your email address to write back.', email);
  tell(''); busy = true; end.setAttribute('aria-busy', 'true'); const all = letters(), sent = deliver().then(() => null, e => e); end.classList.add('away'); document.activeElement.blur();
  if (innerWidth <= 1000) $(open || 'domain').scrollBy({ top: end.getBoundingClientRect().top - $('bar').offsetHeight, behavior: calm ? 'auto' : 'smooth' }); // on a phone the black hole is above the text
  await fall(all); const problem = await sent;
  if (problem) {
    console.warn(problem); await fall(all, true); end.classList.remove('away'); busy = false; end.removeAttribute('aria-busy'); hole.charge = 0; grow();
    tell(MAILBOX ? 'That didn’t get through, but your message is still here. Try again in a moment.' : 'Your browser didn’t let me copy it. Please copy it yourself.', message, true); return;
  }
  await blast(); const first = name.value.trim().split(/\s+/)[0];
  got.querySelector('h3').textContent = !MAILBOX ? 'Copied.' : `Got it, ${first}.`; got.querySelector('p').textContent = MAILBOX ? `It’s in my inbox. I’ll write back to ${email.value.trim()}.` : 'Now paste it to me on LinkedIn.'; got.querySelector('a').hidden = !!MAILBOX;
  form.hidden = true; got.hidden = false; got.focus({ preventScroll: true }); message.value = ''; busy = false; end.classList.remove('away'); end.removeAttribute('aria-busy');
});
got.querySelector('button').onclick = () => { got.hidden = true; form.hidden = false; grow(); message.focus({ preventScroll: true }); };
end.addEventListener('keydown', e => { // Escape only leaves the form, it does not close the page
  if (e.key === 'Escape' && form.contains(document.activeElement)) { e.preventDefault(); document.activeElement.blur(); } if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && e.target === message) form.requestSubmit(); });
})();
