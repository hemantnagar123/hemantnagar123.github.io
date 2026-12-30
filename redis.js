// The Redis page. The real server runs in redis-worker.js. Here every change becomes a window with the whole database after it,
// and the timeline moves through these windows.
(() => {
const box = $('rewind'), stack = $('stack'), ticks = $('ticks'), range = $('moment'), hint = $('hint'), fine = matchMedia('(pointer:fine)'), back = $('now'), ask = $('say'), reply = $('reply'), N = 8;
let worker, visible = false, moments = [], at = 0, goal = 0, version = 0, then = 0, done = '', typing = 0, sent = [], older = 0, told = '';
const safe = t => String(t).replace(/[&<>"]/g, c => '&#' + c.charCodeAt() + ';'), many = v => v.toLocaleString('en'), last = () => moments.length - 1, past = () => goal < last();
const clock = ms => new Date(ms).toLocaleTimeString('en-GB'), name = m => m.pos === 'start' ? 'empty database' : [m.name, m.key, m.rest].filter(Boolean).join(' ');

// the windows
const pool = Array.from({ length: N }, () => { const el = document.createElement('article'); el.className = 'win'; el.innerHTML = '<header><b></b><time></time></header><ul></ul>'; el.style.visibility = 'hidden'; stack.append(el); return { el, k: -1, version: -1 }; });
const kinds = { zset: 'sorted set' };
function value(d) {
  const v = d.type === 'string' ? d.text : d.type === 'list' ? d.rows.map(r => r[1]).join(', ') : d.type === 'zset' ? d.rows.map(r => r.join(' ')).reverse().join(', ') : `${d.length} ${d.length === 1 ? 'entry' : 'entries'}, last: ${d.rows.at(-1)?.[1] ?? ''}`;
  return v + (d.ttl > 0 ? ` (until ${clock(d.ttl)})` : '');
}
function fill(slot, k) {
  slot.k = k; slot.version = version; const m = moments[k], before = moments[k - 1]?.keys || [], end = moments[last()].keys, find = (list, n) => list.find(d => d.name === n);
  const gone = before.filter(d => !find(m.keys, d.name)), rows = [...m.keys, ...gone].sort((a, b) => a.name < b.name ? -1 : 1);
  slot.el.querySelector('b').textContent = name(m); slot.el.querySelector('time').textContent = m.time ? clock(m.time) : '';
  slot.el.querySelector('ul').innerHTML = rows.map(d => {
    const lost = gone.includes(d), old = find(before, d.name), now = find(end, d.name), text = value(d), kind = lost ? 'gone' : m.pos !== 'start' && (!old || value(old) !== text) ? 'new' : '';
    return `<li class="${kind}"><span>${safe(d.name)}</span><em>${kinds[d.type] || d.type}</em><p>${safe(text)}</p>${!now || value(now) !== text ? `<button type="button" data-key="${safe(d.name)}"${lost ? ' data-before="1"' : ''}>Bring back</button>` : ''}</li>`;
  }).join('') || '<li class="empty">No keys yet</li>';
  const list = slot.el.querySelector('ul'), li = list.querySelector('.new,.gone'); list.scrollTop = li ? li.offsetTop + li.offsetHeight - list.clientHeight + 6 : 0; // the change is always in view
}
function paint(now) {
  if (!visible) return; requestAnimationFrame(paint); if (!moments.length) return;
  const dt = Math.min(.05, (now - then) / 1000 || .016); then = now; at += (goal - at) * (calm ? 1 : 1 - Math.exp(-dt * 5.5)); if (Math.abs(goal - at) < .004) at = goal;
  const first = Math.min(last(), Math.floor(at) + 1), front = Math.round(at);
  for (let j = 0; j < N; j++) {
    const k = first - j, slot = pool[((k % N) + N) % N], el = slot.el, d = at - k;
    if (k < 0 || d <= -1 || d > N - 1.2) { if (slot.k !== -1) { slot.k = -1; el.style.visibility = 'hidden'; } continue; }
    if (slot.k !== k || slot.version !== version) { fill(slot, k); el.style.visibility = ''; }
    el.classList.toggle('front', k === front); el.inert = k !== front;
    el.style.transform = d >= 0 ? `translate3d(0,${-d * 13}px,${-d * 120}px)` : `translate3d(0,${-d * 90}px,${-d * 420}px)`;
    el.style.opacity = d < 0 ? 1 + d : Math.min(1, Math.max(0, (N - 1.2 - d) / 2)); el.style.setProperty('--far', Math.min(.8, Math.max(0, d) * .19).toFixed(3));
  }
  const still = calm || !mouse.seen || !fine.matches, x = still ? 0 : pos.x / innerWidth - .5, y = still ? 0 : pos.y / innerHeight - .5;
  stack.style.transform = `rotateX(${(-y * 3).toFixed(2)}deg) rotateY(${(x * 5).toFixed(2)}deg)`;
}

// the timeline
function draw() {
  const n = last(); range.max = n; range.value = goal; range.setAttribute('aria-valuetext', past() ? `${name(moments[goal])}, ${clock(moments[goal].time)}` : 'Now');
  if (ticks.childElementCount !== n + 1) ticks.innerHTML = moments.map((m, k) => `<i style="left:${n ? k / n * 100 : 0}%"${m.name === 'DEL' ? ' class="del"' : ''}></i>`).join('');
  [...ticks.children].forEach((t, k) => { t.classList.toggle('on', k === goal); t.classList.toggle('later', k > goal); });
  box.classList.toggle('past', past()); back.hidden = !past(); say();
}
function say() {
  const m = moments[goal], end = moments[last()]; let t;
  if (past()) { const ago = Math.round((Date.now() - m.time) / 60000); t = !m.time ? 'Before the first change there was nothing.' : `The shop ${ago > 0 ? `${ago} ${ago === 1 ? 'minute' : 'minutes'} ago` : 'a moment ago'}. The live data stays as it is until you press “Bring back”.`; }
  else if (done) t = done;
  else if (end.name === 'DEL') t = `${end.key} is gone. Drag the timeline back to before it happened.`;
  else t = 'A small shop. Delete the cart, then drag the timeline back in time.';
  if (t !== told) hint.textContent = told = t;
}
function to(k) { if (!moments.length) return; goal = Math.max(0, Math.min(last(), k)); draw(); }
range.addEventListener('input', () => to(+range.value)); back.addEventListener('click', () => { to(last()); range.focus({ preventScroll: true }); });
document.addEventListener('keydown', e => { if (visible && !e.defaultPrevented && e.key === 'Escape' && moments.length && past()) { e.preventDefault(); to(last()); } });
let restored = 0; const twice = () => performance.now() - restored < 500; // the second half of a double click
stack.addEventListener('click', e => {
  const b = e.target.closest('button'), w = e.target.closest('.win');
  if (b) { restored = performance.now(); worker.postMessage({ back: { Pos: moments[goal].pos, Key: b.dataset.key, Before: !!b.dataset.before } }); done = ''; } else if (w && !twice()) { const s = pool.find(p => p.el === w); if (s.k >= 0) to(s.k); }
});
// a window behind the first one is inert, so the click arrives at the stack
stack.parentNode.addEventListener('click', e => { if (e.target.closest('.win') || twice()) return; const r = pool.filter(p => p.k >= 0 && p.k < goal).sort((a, b) => b.k - a.k).find(p => { const q = p.el.getBoundingClientRect(); return e.clientX > q.left && e.clientX < q.right && e.clientY > q.top && e.clientY < q.bottom; }); if (r) to(r.k); });

// commands
function run(text) { if (!text.trim() || !worker) return; if (moments.length) to(last()); done = ''; sent = sent.filter(x => x !== text); sent.push(text); older = sent.length; asked = true; worker.postMessage({ run: text }); }
let asked = false;
$('ask').addEventListener('submit', e => { e.preventDefault(); clearTimeout(typing); const text = demo || ask.value; demo = ''; run(text); ask.value = ''; });
let demo = ''; const mine = () => { if (demo) { demo = ''; clearTimeout(typing); ask.value = ''; } }; ask.addEventListener('pointerdown', mine); // an example stops when you want to type
ask.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); ask.blur(); } else if (e.key !== 'Enter' && !e.ctrlKey && !e.metaKey && !e.altKey) mine(); });
ask.addEventListener('keydown', e => { const by = { ArrowUp: -1, ArrowDown: 1 }[e.key]; if (!by || !sent.length) return; e.preventDefault(); older = Math.max(0, Math.min(sent.length, older + by)); ask.value = sent[older] || ''; });
$('redis').querySelector('.tries').addEventListener('click', e => { // typed like a person would do it
  const b = e.target.closest('button'); if (!b) return; clearTimeout(typing); const text = demo = b.textContent; let i = calm ? text.length : 0;
  const next = () => { ask.value = text.slice(0, i); if (i++ < text.length) typing = setTimeout(next, 26); else typing = setTimeout(() => { demo = ''; run(text); ask.value = ''; }, 260); }; next();
});
function answer({ code, reply: text, error, logged, isError }, line) {
  const bad = code !== 200 || isError; reply.innerHTML = `<pre${bad ? ' class="bad"' : ''}>${safe(error || text || '')}</pre>${logged?.length ? `<p>Saved in the log as <code>${safe(logged.join(', '))}</code></p>` : ''}`;
  if (asked && visible) { asked = false; $('redis').scrollBy({ top: Math.max(0, reply.getBoundingClientRect().bottom - innerHeight + 12), behavior: calm ? 'auto' : 'smooth' }); } // the answer has to be on the screen
  if (/^\s*(get|lrange|ttl|dbsize|ping|zrange|xrange|exists|type|info)/i.test(line)) done = '';
}

// the log file: one command per line. the grey parts are the lengths that the protocol needs
let was = 0;
function file({ size, text }) {
  const lines = text.slice(text.search(/(^|\n)[*#]/)).trimStart().split(/\r\n(?=[*#])/).slice(-9), out = $('file').querySelector('pre');
  out.innerHTML = lines.map((l, i) => { const p = l.replace(/\r\n$/, '').split('\r\n'); return `<div${was && i >= lines.length - 1 && size > was ? ' class="fresh"' : ''}>${p[0][0] === '#' ? `<i>${safe(p[0])}</i>` : `<i>${safe(p[0])}</i> ` + p.slice(1).map((w, j) => j % 2 ? `<b>${safe(w)}</b>` : `<i>${safe(w)}</i>`).join(' ')}</div>`; }).join('');
  $('file').querySelector('.head').lastElementChild.textContent = `${many(size)} bytes`; was = size;
}

// the power cut: a square for every confirmed write
const cut = $('cut'), squares = $('writes').querySelector('canvas'), W = 28, H = 13; let sure = 0, state = 'idle', heal = 0, trials = 0;
function grid() {
  if (!visible) return; const step = squares.clientWidth / W, [g] = sheet(squares, H * step), lit = state === 'healed' ? Math.min(1, (performance.now() - heal) / 650) * (sure + W) : 0;
  for (let i = 0; i < W * H; i++) {
    const on = i < sure, torn = i === sure && (state === 'cut' || state === 'healed' && i > lit);
    g.fillStyle = torn ? tint('--hot') : on && (state === 'writing' || state === 'healed' && i < lit) ? tint('--accent') : on ? '#ffffff52' : '#ffffff17';
    g.beginPath(); g.roundRect(i % W * step, (i / W | 0) * step, step - 3, step - 3, 2.5); g.fill();
  }
  if (state === 'healed' && lit < sure + W && !calm) requestAnimationFrame(grid);
}
cut.querySelector('button').addEventListener('click', e => { if (!worker) return; e.target.disabled = true; sure = 0; state = 'writing'; cut.querySelector('p').textContent = 'Writing. The power can go out at any moment.'; grid(); worker.postMessage({ crash: true }); });
function healed({ sure: n, now, torn }) {
  sure = n; state = 'healed'; heal = calm ? 0 : performance.now(); if (now >= n) trials++; grid(); cut.querySelector('button').disabled = false;
  cut.querySelector('p').textContent = `${n} writes were confirmed before the power went out. ${torn ? `The log ended with ${torn} ${torn === 1 ? 'byte' : 'bytes'} of a half-written command, so the server removed them.` : now > n ? 'One more write was already complete in the log, so it was kept.' : 'The log had no half-written command.'} After the restart, ${now >= n ? 'every confirmed write is there' : `${n - now} are missing`}.${trials > 1 ? ` ${trials} power cuts, nothing lost.` : ''}`;
}

// the job queue
const lanes = $('lanes'), places = ['waiting', 'A', 'B', 'done'], jobs = Array.from({ length: 8 }, (_, i) => { const el = document.createElement('i'); el.textContent = i + 1; lanes.append(el); return { el, place: 'waiting', kind: '' }; }), line = $('queue').querySelector('p');
function lane() {
  if (!visible) return; for (const j of jobs) j.el.style.width = j.el.style.height = ''; const w = lanes.clientWidth, h = lanes.clientHeight / 4, full = jobs[0].el.offsetWidth, from = Math.min(w * .33, 150), step = Math.min(full + 9, (w - from - 10) / 8), s = Math.min(full, step - 4);
  if (s < full) for (const j of jobs) j.el.style.width = j.el.style.height = s + 'px';
  places.forEach((p, row) => jobs.filter(j => j.place === p).forEach((j, i) => { j.el.style.transform = `translate(${from + i * step}px,${row * h + (h - s) / 2}px)`; j.el.className = p === 'done' ? 'done' : j.kind; }));
}
$('queue').querySelector('button').addEventListener('click', e => { if (!worker) return; e.target.disabled = true; lanes.children[1].classList.remove('dead'); jobs.forEach(j => { j.place = 'waiting'; j.kind = ''; }); lane(); line.textContent = 'Both workers take one job at a time.'; worker.postMessage({ queue: true }); });
let dead = 0;
function job(m) {
  const j = jobs[m.job - 1];
  if (m.dead) { dead = m.job; j.kind = 'stuck'; lanes.children[1].classList.add('dead'); line.textContent = `Worker A crashed with job ${dead}. The job stays open, because nobody has confirmed it.`; }
  else { j.place = m.place; j.kind = m.place === 'waiting' ? '' : 'work'; if (m.again) line.textContent = `Job ${m.job} was open for more than 2 seconds, so worker B took it over.`; }
  lane();
}

function start() {
  if (worker) return; try { worker = new Worker('redis-worker.js'); } catch (e) { fail(); return; }
  worker.onerror = fail;
  worker.onmessage = ({ data }) => {
    if (data.part && !moments.length) hint.textContent = `Starting the database, ${Math.round(data.part * 100)}%`;
    if (data.failed) fail(data.failed);
    if (data.moments) { const follow = !moments.length || !past(); moments.push(...data.moments); version++; if (follow) goal = last(); draw(); file(data.file); }
    if (data.ran) { answer(data.ran, data.line); say(); }
    if (data.back) { if (data.back.code === 200) { done = `${data.key} is back, as one normal write. Everything else stayed as it is.`; reply.innerHTML = ''; to(last()); } else hint.textContent = data.back.error; }
    if ('wrote' in data) { sure = data.wrote; if (data.cut) { state = 'cut'; cut.querySelector('p').textContent = `The power is out after ${sure} confirmed writes. Starting again from the log.`; } grid(); }
    if (data.healed) healed(data.healed);
    if (data.job) job(data);
    if (data.jobs) { line.textContent = `Job ${dead} went to worker B after worker A crashed. All 8 jobs are done.`; $('queue').querySelector('button').disabled = false; }
  };
}
function fail(why) { if (!moments.length) hint.textContent = 'The database could not start. Reload the page to try again, or read the code on GitHub.'; else console.warn(why); }
function turn(page) {
  const now = page === 'redis'; if (now === visible) return; visible = now;
  if (visible) { $('redis').scrollTop = 0; start(); at = calm ? goal : 0; requestAnimationFrame(paint); grid(); lane(); }
  worker?.postMessage({ watch: visible });
}
new ResizeObserver(() => { grid(); lane(); }).observe($('redis').querySelector('.body'));
addEventListener('page', e => turn(e.detail)); turn(open);
})();
