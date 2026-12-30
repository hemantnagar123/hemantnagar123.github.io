// The First PR Finder page: you decide what happens to an issue, and the real rules give it a label on every day.
// bond.js draws it. The kanji mean: sealed, and set free.
(() => {
const page = $('finder'), box = $('claims'), log = $('talk'), range = $('today'), band = $('band-days'), marks = $('band-marks'), word = $('label'), why = $('reason'), words = $('phrases'), stage = $('bond'), seal = $('seal'), said = $('said'), left = $('left'), next = $('next'), own = $('own'), keys = [...page.querySelectorAll('.tries button')], DAYS = 50, light = Bond(stage.querySelector('canvas'));
let worker, visible = false, lines = [], days = [], sent = 0, moving = 0, was = '', seen = true, then = 0;
let target = 0, done = null, busy = true, example = false, over = false, timer = 0, going = false; // example: the page plays a story by itself. over: that story has ended
const says = { asks: 'Asks for it', gives: 'Says yes', 'gives up': 'Gives it up', invites: 'Invites someone', reopens: 'Frees it again', nothing: 'No claim', bot: 'A bot, not counted' };
const people = ['asha', 'ravi', 'noor', 'kenji', 'lena', 'omar'], asks = ['Hi! Can I work on this?', 'I’d love to take this one!', 'Can I work on this?'];
const tone = l => l === 'free' ? 'free' : l === 'taken' ? 'taken' : 'maybe', big = t => t[0].toUpperCase() + t.slice(1);
function ask() { worker?.postMessage({ id: ++sent, days: DAYS, lines: lines.map(l => ({ Who: l.who, Team: l.team, Day: l.day, Text: l.text })) }); }
function show() { // the label of the chosen day. What comes later has not happened yet
  const d = +range.value, now = days[d]; marks.style.setProperty('--at', d / (DAYS - 1)); $('day').textContent = `Day ${d}`;
  for (const li of log.children) li.classList.toggle('later', li.dataset.day > d);
  if (!now) return; const name = big(now[0]), text = big(now[1]);
  if (word.textContent !== name) word.textContent = name; if (why.textContent !== text) why.textContent = text;
  const t = tone(now[0]); box.dataset.tone = t; tell(d, t); range.setAttribute('aria-valuetext', `Day ${d}: ${name}. ${text}`); offer(); room();
}
function room() { // where the words stand, so that the light gets dim behind them
  if (!light) return; const c = stage.querySelector('canvas').getBoundingClientRect(); if (!c.width) return;
  [$('verdict'), said, $('day')].forEach((el, i) => { const r = el.getBoundingClientRect(), x = v => (v - c.left) / c.width * 2 - 1, y = v => 1 - (v - c.top) / c.height * 2; light.goal.text.set(r.width ? [x(r.left), y(r.bottom), x(r.right), y(r.top)] : [9, 9, 9, 9], i * 4); });
}
new ResizeObserver(room).observe(stage);
function tell(d, t) { // gives the day to the light, and marks the moment when the label changes
  let change = d + 1; while (change < DAYS && days[change][0] === days[d][0]) change++;
  left.textContent = t === 'free' ? '' : change < DAYS && tone(days[change][0]) === 'free' ? `Free again in ${change - d} ${change - d === 1 ? 'day' : 'days'}` : '';
  const last = lines.findLast(l => l.day <= d && l.text.trim()); said.innerHTML = ''; if (last) { const b = document.createElement('b'); b.textContent = last.who; said.append(b, ` “${last.text.trim()}”`); }
  if (light) {
    const g = light.goal; g.day = d; g.held = t === 'taken' ? 1 : t === 'maybe' ? .55 : 0; days.forEach((x, i) => { g.labels[i] = { free: 0, maybe: .5, taken: 1 }[tone(x[0])]; }); g.notes.fill(-1); lines.slice(-6).forEach((l, i) => { g.notes[i] = l.day; });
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
let drag = false; const pull = e => { halt(); range.value = Math.round(light ? light.day(e.clientX - stage.getBoundingClientRect().left) : 0); show(); };
let touch = null; // a finger may only want to scroll the page: the day changes after a tap, or when the finger moves sideways
stage.addEventListener('pointerdown', e => { if (e.button || !light) return; if (e.pointerType === 'touch') { touch = [e.clientX, e.clientY]; return; } drag = true; stage.setPointerCapture(e.pointerId); pull(e); });
stage.addEventListener('pointermove', e => { if (touch && Math.abs(e.clientX - touch[0]) > 8 && Math.abs(e.clientX - touch[0]) > Math.abs(e.clientY - touch[1])) { touch = null; drag = true; } if (drag) pull(e); });
stage.addEventListener('pointerup', e => { if (touch) pull(e); });
for (const n of ['pointerup', 'pointercancel']) stage.addEventListener(n, () => { drag = false; touch = null; });
function bands() { // one piece for every stretch of days with the same label
  let out = '', from = 0; const at = d => Math.max(0, Math.min(1, (d - .5) / (DAYS - 1))) * 100;
  for (let d = 1; d <= DAYS; d++) if (d === DAYS || days[d][0] !== days[from][0]) { out += `<i class="${tone(days[from][0])}" style="left:${at(from)}%;right:${100 - (d === DAYS ? 100 : at(d))}%"></i>`; from = d; }
  band.innerHTML = out;
}
function rows() { // what happened, and what it did to the issue
  const list = lines.map(l => ({ day: l.day, who: l.who, text: l.text }));
  for (let d = 1; d < DAYS; d++) if (days[d][0] !== days[d - 1][0] && !lines.some(l => l.day === d)) list.push({ day: d, text: `${/asked/.test(days[d - 1][1]) ? 14 : 30} days without any work. The claim runs out.` });
  log.replaceChildren(...list.sort((a, b) => a.day - b.day).map(l => {
    const li = document.createElement('li'), day = document.createElement('span'), text = document.createElement('p'), out = document.createElement('em'), now = days[l.day][0], before = days[l.day - 1]?.[0] ?? 'free';
    li.dataset.day = l.day; li.dataset.tone = tone(now); day.textContent = `Day ${l.day}`; out.textContent = now === before ? `Still ${now}` : big(now);
    if (l.who) { const b = document.createElement('b'); b.textContent = l.who; text.append(b, ` “${l.text}”`); } else text.textContent = l.text;
    li.append(day, text, out); return li;
  }));
  marks.innerHTML = lines.map(l => `<i style="left:${l.day / (DAYS - 1) * 100}%"></i>`).join('');
}
// who wants the issue on this day, and has the team said yes to them
function claims(d) {
  let from = d; while (from >= 0 && days[from] && tone(days[from][0]) !== 'free') from--; const who = []; let yes = false;
  for (const l of lines) if (l.day > from && l.day <= d) { if (l.says === 'asks' && !who.includes(l.who)) who.push(l.who); if (l.says === 'gives up') who.splice(who.indexOf(l.who) >>> 0, 1); if (l.says === 'gives') yes = true; }
  return { who, yes };
}
const steps = { // every button: how many days later it happens, when it makes sense, and the comment it writes
  ask: { gap: 2, fits: c => c.who.length < people.length, line: c => ({ who: people.find(n => !lines.some(l => l.who === n)) || people.find(n => !c.who.includes(n)), text: asks[c.who.length % 3] }) },
  look: { gap: 2, fits: () => true, line: c => ({ who: people.find(n => !lines.some(l => l.who === n)) || people.find(n => !c.who.includes(n)) || 'asha', text: 'Nice idea. I can take a look at this next week.' }) },
  yes: { gap: 3, fits: c => c.who.length && !c.yes, line: () => ({ who: 'maya, from the team', team: true, text: 'Sure, go ahead!' }) },
  up: { gap: 6, fits: c => c.who.length, line: c => ({ who: c.who[0], text: 'Sorry, I don’t have time for this any more.' }) },
  wait: { gap: 1, fits: () => true },
};
function can(key) { const d = +range.value; return !busy && (over && key !== 'wait' && steps[key].fits({ who: [] }) || d + steps[key].gap < DAYS && !!steps[key].fits(claims(d))); }
function offer() { // which buttons make sense now
  const d = +range.value, rest = Math.min(30, DAYS - 1 - d); for (const b of keys) { const k = b.dataset.do; if (k !== 'again') b.setAttribute('aria-disabled', !can(k)); if (k === 'wait' && !going) b.textContent = `Wait ${rest || 30} ${rest === 1 ? 'day' : 'days'}`; }
  const text = busy && !days.length ? 'The rules are loading' : example ? 'Here is an example' : over ? 'Your turn. What happens to a new issue?' : d + 2 >= DAYS ? 'That was day 50. Start again to try something else.' : 'What happens next?';
  if (next.textContent !== text) next.textContent = text;
}
function halt() { going = false; cancelAnimationFrame(moving); clearTimeout(timer); example = false; done = null; for (const b of keys) b.classList.remove('on'); }
function look() { if (stage.getBoundingClientRect().bottom > innerHeight) page.scrollBy({ top: page.querySelector('.tries').getBoundingClientRect().top - $('bar').offsetHeight - 8, behavior: calm ? 'auto' : 'smooth' }); } // on a phone, the light comes into view
function clear() { lines = []; days = []; range.value = 0; was = ''; over = false; seal.className = 'sign'; light?.reset(); }
function add(line, gap) { const day = +range.value + gap; lines = lines.filter(l => l.day <= range.value); lines.push({ team: false, ...line, day }); target = day; busy = true; ask(); }
function act(key) {
  if (key === 'wait') { over = false; play(Math.min(DAYS - 1, +range.value + 30)); return; }
  const s = steps[key]; add(s.line(claims(+range.value)), s.gap);
}
function play(to) { // the days go by, so that you see the label change
  cancelAnimationFrame(moving); going = true; const end = () => { going = false; const f = done; done = null; f?.(); offer(); }; if (calm) { range.value = to; show(); end(); return; }
  let d = +range.value, before = performance.now(); held = 0; const step = now => { const dt = Math.min(50, now - before); before = now; if (now > held) d = Math.min(to, d + dt / 115); if (Math.round(d) !== +range.value) { range.value = Math.round(d); show(); } if (!visible) return; if (d < to) moving = requestAnimationFrame(step); else end(); }; moving = requestAnimationFrame(step);
}
function story() { // the page presses its own buttons once, so that you see how it works
  const todo = ['ask', 'yes', 'wait']; example = true;
  const go = () => { for (const b of keys) b.classList.remove('on'); const k = todo.shift(); if (!k) { example = false; over = true; offer(); return; } timer = setTimeout(() => { keys.find(b => b.dataset.do === k).classList.add('on'); done = go; act(k); }, calm ? 0 : 1100); };
  offer(); go();
}
page.querySelector('.tries').addEventListener('click', e => {
  const b = e.target.closest('button'), k = b?.dataset.do; if (!b || b.getAttribute('aria-disabled') === 'true' || busy) return; halt(); look();
  if (k === 'again') { clear(); target = 0; busy = true; ask(); return; }
  if (over && k !== 'wait') { clear(); days = Array(DAYS).fill(['free', 'nobody has asked for it']); } act(k);
});
own.addEventListener('submit', e => {
  e.preventDefault(); const field = own.querySelector('input'), text = field.value.trim(), team = e.submitter?.value === 'team'; if (busy) return; if (!text) { field.focus(); return; }
  halt(); if (over || +range.value + 2 >= DAYS) clear(); add({ who: team ? 'you, for the team' : 'you', team, text }, 2); field.value = '';
});
range.addEventListener('input', () => { halt(); show(); });
function fail() { word.textContent = 'Not loaded'; why.textContent = 'The rules could not load. Reload the page to try again.'; next.textContent = 'The buttons need the rules to work'; }
function start() {
  if (worker) return; try { worker = new Worker('finder-worker.js'); } catch { fail(); return; } worker.onerror = fail;
  const list = [...words.children].map(li => li.querySelector('q').textContent);
  worker.onmessage = ({ data }) => {
    if (data.failed) { fail(); return; }
    if (data.id === 0) { [...words.children].forEach((li, i) => { li.querySelector('span').textContent = says[data.says[i]]; li.dataset.says = data.says[i]; }); return; }
    if (data.id !== sent) return; const first = !lines.length; days = data.days; lines.forEach((l, i) => { l.says = data.says[i]; }); busy = false; bands(); rows(); show();
    if (first) { if (fresh) { fresh = false; story(); } } else play(target);
  };
  worker.postMessage({ id: 0, days: 1, lines: list.map((Text, i) => ({ Who: 'p' + i, Team: false, Day: 0, Text })) });
}
let fresh = true;
function turn(to) {
  const was = visible; visible = to === 'finder'; if (visible === was) return; halt(); if (!visible) return;
  page.scrollTop = 0; start(); clear(); log.replaceChildren(); marks.innerHTML = ''; fresh = busy = true; offer(); ask(); requestAnimationFrame(paint);
}
addEventListener('page', e => turn(e.detail));
turn(open); // the page may already be open when this file loads
})();
