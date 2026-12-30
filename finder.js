// The First PR Finder page: a comment thread, and the label that the real rules give the issue on every day.
// bond.js draws it. The kanji mean: sealed, and set free.
(() => {
const page = $('finder'), box = $('claims'), talk = $('talk'), range = $('today'), band = $('band-days'), marks = $('band-marks'), word = $('label'), why = $('reason'), more = $('add'), words = $('phrases'), stage = $('bond'), seal = $('seal'), said = $('said'), left = $('left'), DAYS = 50, light = Bond(stage.querySelector('canvas'));
let worker, visible = false, lines = [], days = [], sent = 0, moving = 0, ran = false, was = '', seen = true, then = 0;
const says = { asks: 'Asks for it', gives: 'Says yes', 'gives up': 'Gives it up', invites: 'Invites someone', reopens: 'Frees it again', nothing: 'No claim', bot: 'A bot, not counted' };
const threads = {
  yes: [['asha', 0, 2, 'Hi! Can I work on this?'], ['maya', 1, 5, 'Sure, go ahead!']],
  up: [['asha', 0, 2, 'Hi! Can I work on this?'], ['maya', 1, 5, 'Sure, go ahead!'], ['asha', 0, 16, 'Sorry, I don’t have time for this any more.']],
  two: [['asha', 0, 2, 'Can I work on this?'], ['ravi', 0, 3, 'I’d love to take this one!'], ['maya', 1, 6, 'Go ahead!']],
  look: [['asha', 0, 2, 'Nice idea. I can take a look at this next week.']],
}, ends = { yes: 38, up: 22, two: 40, look: 14 }; // where the days stop when a thread plays by itself
let end = 38;
const tone = l => l === 'free' ? 'free' : l === 'taken' ? 'taken' : 'maybe';
function ask() { worker?.postMessage({ id: ++sent, days: DAYS, lines: lines.map(l => ({ Who: l.who, Team: l.team, Day: l.day, Text: l.text })) }); }
function show() { // the label of the chosen day. Later comments have not been written yet
  const d = +range.value, now = days[d]; marks.style.setProperty('--at', d / (DAYS - 1));
  [...talk.children].forEach((li, i) => li.classList.toggle('later', lines[i].day > d)); $('day').textContent = `Day ${d}`;
  if (!now) return; const name = now[0][0].toUpperCase() + now[0].slice(1), text = now[1][0].toUpperCase() + now[1].slice(1);
  if (word.textContent !== name) word.textContent = name; if (why.textContent !== text) why.textContent = text;
  const t = tone(now[0]); box.dataset.tone = t; tell(d, t); range.setAttribute('aria-valuetext', `Day ${d}: ${name}. ${text}`);
}
function tell(d, t) { // gives the day to the light, and marks the moment when the label changes
  let change = d + 1; while (change < DAYS && days[change][0] === days[d][0]) change++;
  left.textContent = t === 'free' ? '' : change < DAYS && tone(days[change][0]) === 'free' ? `Free again in ${change - d} ${change - d === 1 ? 'day' : 'days'}` : '';
  const last = lines.findLast(l => l.day <= d && l.text.trim()); said.innerHTML = ''; if (last) { const b = document.createElement('b'); b.textContent = last.who; said.append(b, ` “${last.text.trim()}”`); }
  if (light) {
    const g = light.goal; g.day = d; g.held = t === 'taken' ? 1 : t === 'maybe' ? .55 : 0; days.forEach((x, i) => { g.labels[i] = { free: 0, maybe: .5, taken: 1 }[tone(x[0])]; }); g.notes.fill(-1); lines.forEach((l, i) => { if (i < 6) g.notes[i] = l.day; });
    let b = d; while (b >= 0 && tone(days[b][0]) === 'free') b--; let a = b; while (a > 0 && tone(days[a - 1][0]) !== 'free') a--; g.part = b < 0 ? [99, 0] : [a, b]; // the claim of today, or the last one before it
  }
  if (was && was !== t) {
    light?.hit(t === 'maybe' ? .55 : 1); held = performance.now() + (t === 'maybe' ? 260 : 620); // the days stop for a moment
    if (t !== 'maybe') { seal.textContent = t === 'taken' ? '封印' : '解放'; seal.className = 'sign'; void seal.offsetWidth; seal.classList.add('on', t); }
  }
  was = t; if (calm) paint();
}
let held = 0;
function paint(time) { // only while the light can be seen
  if (calm || !visible) { if (visible) light?.draw(0, true); return; } requestAnimationFrame(paint); if (!seen || !light) return; const dt = Math.min(.05, (time - then) / 1000 || .016); then = time; light.draw(dt);
}
new IntersectionObserver(e => { seen = e[0].isIntersecting; }).observe(stage);
let drag = false; const pull = e => { cancelAnimationFrame(moving); range.value = Math.round(light ? light.day(e.clientX - stage.getBoundingClientRect().left) : 0); show(); };
stage.addEventListener('pointerdown', e => { if (e.button || !light) return; drag = true; stage.setPointerCapture(e.pointerId); pull(e); }); stage.addEventListener('pointermove', e => { if (drag) pull(e); });
for (const n of ['pointerup', 'pointercancel']) stage.addEventListener(n, () => { drag = false; });
function bands() { // one piece for every stretch of days with the same label
  let out = '', from = 0; const at = d => Math.max(0, Math.min(1, (d - .5) / (DAYS - 1))) * 100;
  for (let d = 1; d <= DAYS; d++) if (d === DAYS || days[d][0] !== days[from][0]) { out += `<i class="${tone(days[from][0])}" style="left:${at(from)}%;right:${100 - (d === DAYS ? 100 : at(d))}%"></i>`; from = d; }
  band.innerHTML = out;
}
function draw() { // the comments
  talk.replaceChildren(...lines.map((l, i) => {
    const li = document.createElement('li'), top = document.createElement('p'), who = document.createElement('b'), role = document.createElement('button'), day = document.createElement('span'), mean = document.createElement('em'), text = document.createElement('textarea'), out = document.createElement('button');
    who.textContent = l.who; day.textContent = `Day ${l.day}`; role.type = out.type = 'button'; role.className = 'role'; out.className = 'out'; out.textContent = 'Delete'; out.setAttribute('aria-label', `Delete the comment by ${l.who}`);
    const name = () => { role.textContent = l.team ? 'Maintainer' : 'Contributor'; role.setAttribute('aria-label', `${l.who} is a ${role.textContent.toLowerCase()}. Change it`); }; name();
    role.addEventListener('click', () => { l.team = !l.team; name(); ask(); });
    out.addEventListener('click', () => { lines.splice(i, 1); draw(); ask(); (talk.children[Math.min(i, lines.length - 1)]?.querySelector('textarea') || more).focus({ preventScroll: true }); });
    text.value = l.text; text.rows = 1; text.maxLength = 400; text.spellcheck = false; text.setAttribute('aria-label', `Comment by ${l.who} on day ${l.day}`); text.addEventListener('input', () => { l.text = text.value; tall(text); ask(); });
    top.append(who, role, day, mean, out); li.append(top, text); return li;
  }));
  for (const t of talk.querySelectorAll('textarea')) tall(t);
  marks.innerHTML = lines.map(l => `<i style="left:${l.day / (DAYS - 1) * 100}%"></i>`).join(''); more.disabled = lines.length > 5; show();
}
function tall(t) { t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; }
function play(to) { // the days go by once, so that you see the label change
  cancelAnimationFrame(moving); if (calm) { range.value = to; show(); return; }
  let d = +range.value, before = performance.now(); held = 0; const step = now => { const dt = Math.min(50, now - before); before = now; if (now > held) d = Math.min(to, d + dt / 115); if (Math.round(d) !== +range.value) { range.value = Math.round(d); show(); } if (d < to && visible) moving = requestAnimationFrame(step); }; moving = requestAnimationFrame(step);
}
function load(key) {
  lines = threads[key].map(([who, team, day, text]) => ({ who, team: !!team, day, text })); for (const b of page.querySelectorAll('.tries button')) b.setAttribute('aria-pressed', b.dataset.thread === key);
  cancelAnimationFrame(moving); range.value = 0; was = ''; ran = false; end = ends[key]; days = []; light?.reset(); draw(); ask();
}
page.querySelector('.tries').addEventListener('click', e => { const b = e.target.closest('button'); if (b) load(b.dataset.thread); });
range.addEventListener('input', () => { cancelAnimationFrame(moving); show(); });
more.addEventListener('click', () => {
  cancelAnimationFrame(moving); const day = +range.value, l = { who: ['ravi', 'noor', 'kenji', 'lena', 'omar', 'asha'].find(n => !lines.some(x => x.who === n)), team: false, day, text: '' }, at = lines.findIndex(x => x.day > day), i = at < 0 ? lines.length : at;
  lines.splice(i, 0, l); draw(); ask(); const t = talk.children[i].querySelector('textarea'); t.placeholder = 'Write a comment'; t.focus({ preventScroll: true });
});
function fail() { word.textContent = 'Not loaded'; why.textContent = 'The checker could not load. Reload the page to try again.'; }
function start() {
  if (worker) return; try { worker = new Worker('finder-worker.js'); } catch { fail(); return; } worker.onerror = fail;
  const list = [...words.children].map(li => li.querySelector('q').textContent);
  worker.onmessage = ({ data }) => {
    if (data.failed) { fail(); return; }
    if (data.id === 0) { [...words.children].forEach((li, i) => { li.querySelector('span').textContent = says[data.says[i]]; li.dataset.says = data.says[i]; }); return; }
    if (data.id !== sent) return; days = data.days; [...talk.children].forEach((li, i) => { const m = lines[i].text.trim() ? data.says[i] : ''; li.querySelector('em').textContent = says[m] || ''; li.dataset.says = m; });
    bands(); show(); if (!ran) { ran = true; play(end); }
  };
  worker.postMessage({ id: 0, days: 1, lines: list.map((Text, i) => ({ Who: 'p' + i, Team: false, Day: 0, Text })) });
}
let wide = 0; new ResizeObserver(() => { if (visible && talk.clientWidth !== wide) { wide = talk.clientWidth; for (const t of talk.querySelectorAll('textarea')) tall(t); } }).observe(talk);
function turn(to) { const was = visible; visible = to === 'finder'; if (visible === was) return; if (visible) { page.scrollTop = 0; start(); load('yes'); requestAnimationFrame(paint); } }
addEventListener('page', e => turn(e.detail));
turn(open); // the page may already be open when this file loads
})();
