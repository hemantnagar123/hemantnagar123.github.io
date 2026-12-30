// The Shell page. The real shell runs in shell-worker.js. Here is its terminal, and a picture of what it does:
// the line is cut into pieces while you type, and the pieces become processes that are connected by pipes.
(() => {
const MONO = '"Cascadia Mono",Consolas,monospace', TEXT = '"Schibsted Grotesk",sans-serif', LATE = 480; // the same time as in shell-os.js
const safe = t => t.replace(/[&<>]/g, c => '&#' + c.charCodeAt() + ';'), many = n => n.toLocaleString('en'), plural = (n, w) => `${many(n)} ${w}${n === 1 ? '' : 's'}`;
const lerp = (a, b, t) => a + (b - a) * t, soft = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
let visible = false;

// a terminal: it understands only what the shell sends
function Screen(box) {
  const rows = []; let lines = [[]], row = 0, col = 0, cols = 80, high = 10;
  const line = n => { while (lines.length <= n) lines.push([]); return lines[n]; };
  const draw = n => {
    while (rows.length < lines.length) rows.push(box.appendChild(document.createElement('div'))); while (rows.length > lines.length) rows.pop().remove();
    const l = lines[n]; if (!l) return; const all = l.join(''), at = n === row ? col : -1, prompt = all.match(/^[~/][^$]* \$ /)?.[0].length || 0;
    const part = (a, b) => { const p = Math.min(Math.max(prompt, a), b), t = l.slice(a, p).join(''); return (t && `<i>${safe(t)}</i>`) + safe(l.slice(p, b).join('')); };
    rows[n].innerHTML = at < 0 ? part(0, l.length) || ' ' : `${part(0, Math.min(at, l.length))}<b>${safe(l[at] || ' ')}</b>${part(Math.min(at + 1, l.length), l.length)}`;
  };
  return {
    size(c, r) { cols = c; high = r; },
    write(text) {
      const dirty = new Set([row]), t = [...text];
      for (let i = 0; i < t.length; i++) {
        const c = t[i];
        if (c === '\r') col = 0; else if (c === '\n') line(++row); else if (c === '\b') col = Math.max(0, col - 1); else if (c === '\x07') continue;
        else if (c === '\x1b') {
          let n = ''; for (i += 2; t[i] >= '0' && t[i] <= '9'; i++) n += t[i];
          if (t[i] === 'A') row = Math.max(0, row - (n || 1)); if (t[i] === 'C') col += +(n || 1); if (t[i] === 'H') { row = Math.max(0, lines.length - high); col = 0; }
          if (t[i] === 'J') { if (n === '2') { lines = [[]]; row = col = 0; } else { line(row).length = Math.min(lines[row].length, col); lines.length = row + 1; } }
        } else if (/\p{Mn}/u.test(c) && col) line(row)[col - 1] += c;
        else { if (col === cols) { line(++row); col = 0; } const l = line(row); while (l.length < col) l.push(' '); l[col++] = c; }
        dirty.add(row);
      }
      if (lines.length > 300) { const cut = lines.length - 300; lines.splice(0, cut); row -= cut; lines.forEach((_, n) => dirty.add(n)); }
      dirty.forEach(draw); box.parentNode.scrollTop = box.parentNode.scrollHeight;
    },
  };
}

// the picture above the terminal
const shown = s => s === '1>' ? '>' : s === '1>>' ? '>>' : s;
function Flow(canvas) {
  let pieces = [], cuts = [], stages = [], pipes = [], running = false, began = -1e4, until = 0, w = 0, h = 0, g, slices = [], next = 0, late = false;
  const wake = ms => { until = Math.max(until, performance.now() + ms); late = true; }; // one more frame comes after the time is over, also if the page was hidden
  const short = (t, max) => { if (g.measureText(t).width <= max) return t; while (t && g.measureText(t + '…').width > max) t = t.slice(0, -1); return t.trimEnd() + '…'; };
  function place() { // one row of pieces, as big as fits. if the line is long, there are more rows
    if (!g) return; // nothing was drawn yet, the first picture does this again
    let s = w < 620 ? 19 : 27, wide; for (; ; s--) { g.font = `600 ${s}px ${MONO}`; wide = pieces.map(p => g.measureText(p.text).width + s * 1.3); if (s <= 14 || wide.reduce((a, b) => a + b + s * .3, 0) < w - s) break; }
    const rows = [[]]; let x = s * .4; pieces.forEach((p, i) => { if (x + wide[i] > w - s * .4 && rows.at(-1).length) { rows.push([]); x = s * .4; } p.tx = x; p.tw = Math.min(wide[i], w - s); p.row = rows.length - 1; rows.at(-1).push(p); x += wide[i] + s * .3; });
    const th = s * 1.95, step = th * 1.16, y = (h - rows.length * step) / 2; pieces.forEach(p => { p.ty = y + p.row * step; p.th = th; p.s = s; if (p.x === undefined) { p.x = p.tx - s * .5; p.w = p.tw * .6; p.y = p.ty; p.a = 0; } });
  }
  function slab(p, dx = 0, dy = 0) { // the sides are slanted, like after a cut with a blade
    const k = p.th * .17, x = p.x + dx, y = p.y + dy; g.beginPath(); g.moveTo(x + k, y); g.lineTo(x + p.w + k, y); g.lineTo(x + p.w - k, y + p.th); g.lineTo(x - k, y + p.th); g.closePath();
    g.fillStyle = p.symbol ? '#e8453c33' : '#ffffff16'; g.fill(); g.font = `600 ${p.s}px ${MONO}`; g.fillStyle = p.symbol ? '#ff6a60' : p.first ? '#f5f5f3' : '#c4c4c8'; g.textBaseline = 'middle'; g.fillText(short(p.text, p.w), x + p.s * .65, y + p.th * .53);
  }
  function slash(x1, y1, x2, y2, t) { // t from 0 to 1: the blade goes through, then the light fades
    const a = soft(t * 3), b = soft(t * 3 - 1.2), fade = 1 - soft(t * 1.6 - .6); if (fade <= 0) return;
    for (const [wide, color] of [[7, `rgba(232,69,60,${.22 * fade})`], [1.6, `rgba(255,255,255,${fade})`]]) { g.strokeStyle = color; g.lineWidth = wide; g.beginPath(); g.moveTo(lerp(x1, x2, b), lerp(y1, y2, b)); g.lineTo(lerp(x1, x2, a), lerp(y1, y2, a)); g.stroke(); }
  }
  const state = s => s.idle ? 'not started yet' : s.failed ? 'did not start' : s.builtin ? 'runs inside the shell' : !s.pid ? 'starting' : s.status === undefined ? s.say || `process ${s.pid}` : s.status === 0 ? `process ${s.pid}, done` : s.status === 2 ? 'stopped by Ctrl+C' : s.status === 13 ? 'stopped, nobody reads it' : s.status < 128 ? 'stopped' : `done, with code ${s.status >> 8}`;
  function box(s, x, y, bw, bh, a) {
    const live = !s.builtin && s.pid && s.status === undefined; g.globalAlpha = a;
    g.beginPath(); g.roundRect(x, y, bw, bh, 12); g.fillStyle = '#101014'; g.fill(); g.lineWidth = 1.2; g.strokeStyle = s.failed ? '#e8453c' : live ? s.say?.startsWith('waiting') ? '#ffffff70' : '#3b9dff' : '#ffffff2e'; g.stroke();
    if (bh < 46) { // many programs on a phone: one line for each
      const t = s.failed ? 'did not start' : s.builtin ? 'inside the shell' : s.status === undefined ? 'running' : 'done'; g.textBaseline = 'middle'; g.font = `400 13.5px ${TEXT}`; const room = g.measureText(t).width; g.fillStyle = s.failed ? '#ff8278' : '#98989e'; g.fillText(t, x + bw - 12 - room, y + bh / 2 + 1); g.font = `600 13.5px ${MONO}`; g.fillStyle = '#f5f5f3'; g.fillText(short(s.title, bw - room - 36), x + 12, y + bh / 2 + 1); g.globalAlpha = 1; return;
    }
    g.textBaseline = 'middle'; g.font = `600 15.5px ${MONO}`; g.fillStyle = '#f5f5f3'; g.fillText(short(s.title, bw - 28), x + 14, y + bh / 2 - 11);
    g.font = `400 14.5px ${TEXT}`; g.fillStyle = s.failed ? '#ff8278' : live ? '#c4c4c8' : '#98989e'; const t = state(s), tight = g.measureText(t).width > bw - 28 && s.pid && !s.failed; g.fillText(short(tight ? s.status === undefined ? 'running' : 'done' : t, bw - 28), x + 14, y + bh / 2 + 13); g.globalAlpha = 1;
  }
  function tube(p, i, x1, y1, x2, y2, a, now, flat) {
    const mid = (y1 + y2) / 2, done = stages[i].status !== undefined || (stages[i].builtin && p.lines), stuck = done && !p.closed && now - p.last > 700; g.globalAlpha = a; g.lineWidth = 1.2; g.strokeStyle = stuck ? '#e8453c' : p.closed ? '#ffffff1f' : '#ffffff52';
    g.beginPath(); if (flat) for (const d of [-13, 13]) { g.moveTo(x1, mid + d); g.lineTo(x2, mid + d); } else for (const d of [-60, 60]) { g.moveTo(x1 + d, y1); g.lineTo(x1 + d, y2); } g.stroke();
    g.save(); g.beginPath(); if (flat) g.rect(x1, mid - 13, x2 - x1, 26); else g.rect(x1 - 60, y1, 120, y2 - y1); g.clip(); g.font = `400 13.5px ${MONO}`; g.fillStyle = '#7cc0ff'; g.textBaseline = 'middle';
    p.moving = p.moving.filter(m => now - m.at < LATE); if (!calm) for (const m of p.moving) { const t = (now - m.at) / LATE, tw = g.measureText(m.text).width; if (flat) g.fillText(m.text, lerp(x1 - tw, x2, t), mid + 1); else g.fillText(m.text, x1 - tw / 2, lerp(y1 - 10, y2 + 10, t)); }
    g.restore(); g.font = `400 13.5px ${TEXT}`; g.fillStyle = stuck ? '#ff8278' : '#98989e'; const t = stuck ? 'still open' : p.lines ? plural(p.lines, 'line') : ''; if (t && (flat || y2 - y1 > 17)) flat ? g.fillText(t, (x1 + x2 - g.measureText(t).width) / 2, mid + 29) : g.fillText(t, x1 + 72, mid); g.globalAlpha = 1;
  }
  return {
    idle(...names) { stages = names.map(title => ({ title, idle: true })); pipes = [{ lines: 0, moving: [], last: 0 }]; running = true; wake(500); }, // before the first run
    typed(d) {
      if (running && !d.line) return; if (running) { running = false; pieces = []; cuts = []; }
      const old = pieces, first = new Set([0]); d.pieces.forEach((p, i) => { if (p.symbol && p.text === '|') first.add(i + 1); });
      pieces = d.pieces.map((p, i) => ({ ...(old[i]?.symbol === p.symbol ? old[i] : {}), text: shown(p.text) || '""', symbol: p.symbol, first: first.has(i) }));
      if (pieces.length > old.length) for (let i = Math.max(1, old.length); i < pieces.length; i++) cuts.push({ i, at: performance.now() });
      place(); wake(1200);
    },
    starts(d) {
      if (!d.stages.length) return; const now = performance.now(); if (!pieces.length || running) { running = false; pieces = d.pieces.map(p => ({ text: shown(p.text) || '""', symbol: p.symbol })); place(); pieces.forEach(p => { p.x = p.tx; p.y = p.ty; p.w = p.tw; p.a = 1; }); }
      stages = d.stages.map(s => ({ ...s, title: s.words.join(' ') || 'no command', name: s.words[0], to: s.files.length ? s.files.map(f => shown(f.text)).join(' ') : '' })); pipes = []; next = 0; running = true; began = now; cuts = []; wake(1500);
      slices = pieces.map(() => { const t = (Math.random() - .5) * 1.1 + 1.9; return [Math.cos(t), Math.sin(t), .8 + Math.random() * .7]; });
    },
    event(n) {
      const now = performance.now(), of = id => pipes.find(p => p.id === id), who = id => stages.find(s => s.pid === id); wake(1400);
      if (n.pipe && running) pipes.push({ id: n.pipe, lines: 0, moving: [], last: now });
      if (n.into) { const p = of(n.into); if (p) { p.lines += n.lines; p.last = now; const t = n.text.trim().replace(/\s+/g, ' '); if (p.moving.length < 12) p.moving.push({ at: now, text: n.lines > 1 ? plural(n.lines, 'line') : t.length > 13 ? t.slice(0, 12) + '…' : t }); } }
      if (n.closed) { const p = of(n.closed); if (p) p.closed = true; }
      if (n.spawn) { for (; next < stages.length; next++) if (!stages[next].builtin) { if (stages[next].name.split('/').pop() === n.name) { stages[next++].pid = n.spawn; break; } stages[next].failed = true; } }
      if (n.say) { const s = who(n.say); if (s) s.say = n.what; }
      if (n.exit) { const s = who(n.exit); if (s) { s.status = n.status; for (const p of pipes) p.last = now; } }
      if (n.raw && running) for (const s of stages) if (!s.builtin && !s.pid) s.failed = true;
    },
    get stages() { return stages; }, get pipes() { return pipes; }, get running() { return running; },
    draw(now) {
      if (now > until) { if (!late && canvas.clientWidth === w) return; late = false; } if (canvas.clientWidth !== w || !g) { const room = getComputedStyle(canvas.parentNode); h = canvas.parentNode.clientHeight - parseFloat(room.paddingTop) - parseFloat(room.paddingBottom); [g, w] = sheet(canvas, h); pieces.forEach(p => { p.x = undefined; }); place(); } g.clearRect(0, 0, w, h);
      const t = calm ? 9 : (now - began) / 1000;
      if (!running || t < .5) { // the line
        for (const p of pieces) { const k = calm ? 1 : .24; p.x += (p.tx - p.x) * k; p.y += (p.ty - p.y) * k; p.w += (p.tw - p.w) * k; p.a = Math.min(1, p.a + .14); }
        pieces.forEach((p, i) => {
          if (!running) { g.globalAlpha = p.a; slab(p); return; }
          const [nx, ny, far] = slices[i] || [0, 1, 1], d = soft(t / .42) * 26 * far, cx = p.x + p.w / 2, cy = p.y + p.th / 2; g.globalAlpha = 1 - soft((t - .16) / .3);
          for (const side of [1, -1]) { g.save(); g.translate(nx * d * side, ny * d * side + t * t * 50); g.beginPath(); const L = 900, tx = -ny, ty = nx; g.moveTo(cx + tx * L, cy + ty * L); g.lineTo(cx - tx * L, cy - ty * L); g.lineTo(cx - tx * L + nx * L * side, cy - ty * L + ny * L * side); g.lineTo(cx + tx * L + nx * L * side, cy + ty * L + ny * L * side); g.closePath(); g.clip(); slab(p); g.restore(); }
          g.globalAlpha = 1; slash(cx - ny * p.w * .9 - nx * 9, cy + nx * p.w * .9, cx + ny * p.w * .9 + nx * 9, cy - nx * p.w * .9, (t - i * .02) / .4);
        });
        g.globalAlpha = 1; if (!calm) { cuts = cuts.filter(c => now - c.at < 480 && pieces[c.i]); for (const c of cuts) { const p = pieces[c.i], x = p.tx - p.s * .15, k = p.th * .17; slash(x + k * 3.4, p.ty - p.th * .85, x - k * 3.4, p.ty + p.th * 1.85, (now - c.at) / 480); } }
      }
      if (running && t > .2) { // the processes
        const a = soft((t - .2) / .3), n = stages.length, flat = w >= 740;
        if (flat) {
          const end = 128, bw = Math.min(250, Math.max(90, (w - end - (n - 1) * 118) / n)), gap = n > 1 ? Math.min(210, (w - end - n * bw - 2) / (n - 1)) : 0, bh = 72, y = (h - bh) / 2;
          stages.forEach((s, i) => { const x = 1 + i * (bw + gap); if (pipes[i] && i < n - 1) tube(pipes[i], i, x + bw, y, x + bw + gap, y + bh, a, now, true); box(s, x, y, bw, bh, a); if (s.to && i < n - 1) { g.font = `400 14px ${MONO}`; g.fillStyle = '#ff6a60'; g.fillText(short(s.to, bw), x + 14, y + bh + 17); } });
          const x = 1 + (n - 1) * (bw + gap) + bw, last = stages.at(-1), out = last.to || 'to the screen'; g.globalAlpha = a; g.strokeStyle = '#ffffff40'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, h / 2); g.lineTo(x + 24, h / 2); g.stroke(); g.font = last.to ? `400 14.5px ${MONO}` : `400 14.5px ${TEXT}`; g.fillStyle = last.to ? '#ff6a60' : '#98989e'; g.fillText(short(out, w - x - 32), x + 32, h / 2 + 1); g.globalAlpha = 1;
        } else {
          const bh = Math.min(58, (h - (n - 1) * (n > 4 ? 12 : 24)) / n), gap = n > 1 ? Math.min(52, (h - n * bh - 2) / (n - 1)) : 0, y0 = (h - n * bh - (n - 1) * gap) / 2;
          stages.forEach((s, i) => { const y = y0 + i * (bh + gap); if (pipes[i] && i < n - 1) tube(pipes[i], i, 76, y + bh, 76, y + bh + gap, a, now, false); box({ ...s, title: s.title + (s.to ? ' ' + s.to : '') }, 1, y, w - 2, bh, a); });
        }
      }
      if (pipes.some(p => p.moving.length) || (running && t < 1)) wake(200);
    },
  };
}

// starts one small computer with a shell on it
function Computer(heard, more = () => {}) {
  const w = new Worker('shell-worker.js'); w.onerror = () => heard({ failed: true });
  w.onmessage = ({ data }) => { if (data.failed) heard({ failed: true }); else if (data.news) data.news.forEach(heard); else more(data); };
  return w;
}

// the terminal that you type in
const term = $('tty'), keys = $('type'), tip = $('cue'), mode = $('mode'), flow = Flow($('cutting').firstElementChild), screen = Screen($('lines')), KEEP = '\u200b';
let worker, before = KEEP, typing = 0, used = false, raw = false, cols = 0, last = null, told = '', empty = true, lettered = false, turned = 0;
const say = t => { if (t !== told) tip.textContent = told = t; };
const quoted = d => d.pieces.some(p => !p.symbol && /[|&<>]/.test(p.text));
function news(n) {
  if (n.failed) { say('The shell could not start. Reload the page to try again, or read the code on GitHub.'); return; }
  if (n.out !== undefined) { screen.write(n.out); return; }
  if (n.cols) { screen.size(n.cols, n.rows); return; }
  if (n.shrine) { Shrine.open(); return; }
  if (n.typed) { empty = !n.typed.line; if (/^\s*shr/.test(n.typed.line)) Shrine.prepare(); flow.typed(n.typed); if (n.typed.line) say(n.typed.error ? `Not finished yet: ${n.typed.error}.` : quoted(n.typed) ? 'The symbol in quotes is only text, so nothing is cut there.' : /\$\w|\$\{/.test(n.typed.line) ? 'The variable was replaced with its value.' : n.typed.stages.length > 1 ? `Each | is a cut. This line starts ${n.typed.stages.length} commands.` : 'The line is cut into words and symbols while you type.'); return; }
  if (n.starts) { last = n.starts; flow.starts(last); if (last.error) say(`The shell says: ${last.error}.`); return; }
  if (n.ended) { screen.write('\r\n'); say('You closed the shell, so a new one started.'); return; }
  flow.event(n);
  if ('raw' in n) { raw = n.raw; mode.textContent = raw ? 'the shell reads every key' : 'a program is running'; if (raw && last) done(); greet(); }
}
function done() {
  const d = last, programs = flow.stages.filter(s => s.pid), pipes = flow.pipes.length; last = null; if (d.error || !d.stages.length) return;
  if (d.background) say('It runs in the background. The shell is ready for the next command.');
  else if (flow.stages.some(s => s.failed)) say('The shell looked in every folder of PATH and did not find that program.');
  else if (programs.some(s => s.status === 2)) say('Ctrl+C stopped the program, but not the shell.');
  else if (programs.some(s => s.status === 13)) say('The first program had to stop, because nobody read its output any more.');
  else if (programs.length && d.stages.some(s => s.builtin)) say(`The shell runs ${d.stages.find(s => s.builtin).words[0]} itself and starts ${programs.length === 1 ? 'one program' : programs.length + ' programs'} for the rest.`);
  else if (programs.length > 1) say(`${programs.length} programs ran at the same time, connected by ${plural(pipes, 'pipe')}.`);
  else if (!programs.length) say(`${d.stages.at(-1).words[0] || 'This'} needed no new program. The shell did it itself.`); else say('One program ran, and the shell waited for it.');
}
// the first command runs by itself, as soon as the shell is there. On a slow connection that takes a while
let opened = 0, greeting = 0;
function greet() {
  if (greeting || !raw || !visible || used) return;
  greeting = setTimeout(() => { greeting = 0; if (raw && visible && !used) { used = true; type('sort drinks.txt | uniq -c | sort -rn\r'); } }, Math.max(300, opened + 1100 - performance.now()));
}
const send = k => worker?.postMessage({ keys: k }), clear = () => { keys.value = before = KEEP; };
function measure() {
  if (!visible || !lettered) return; const probe = document.createElement('span'); probe.textContent = '0'.repeat(50); probe.style.cssText = 'position:absolute;visibility:hidden'; $('lines').append(probe); const cell = probe.offsetWidth / 50, high = probe.offsetHeight; probe.remove();
  const c = Math.max(20, Math.floor($('lines').clientWidth / cell) - 1), r = Math.max(4, Math.floor(term.clientHeight / high)); if (c === cols) return; const less = c < cols; cols = c; worker.postMessage({ size: [c, r] });
  if (less) { clearTimeout(turned); turned = setTimeout(() => { if (raw && empty) send('\r'); }, 400); } // the window got smaller: a new prompt with the new width
}
keys.addEventListener('input', () => { const v = keys.value; let i = 0; while (i < v.length && v[i] === before[i]) i++; stop(); send('\x7f'.repeat(before.length - i) + v.slice(i).replaceAll(KEEP, '').replace(/\n/g, '\r')); before = v; if (!v) clear(); });
const special = { ArrowUp: '\x1b[A', ArrowDown: '\x1b[B', ArrowRight: '\x1b[C', ArrowLeft: '\x1b[D', Home: '\x1b[H', End: '\x1b[F', Delete: '\x1b[3~', Enter: '\r', Tab: '\t' }, control = { c: '\x03', d: '\x04', u: '\x15', l: '\x0c', a: '\x01', e: '\x05' };
keys.addEventListener('keydown', e => {
  if (e.isComposing) return; if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); keys.blur(); return; } // then Tab moves on in the page
  const k = e.ctrlKey && !e.altKey && !e.shiftKey ? control[e.key] : e.ctrlKey || e.metaKey || e.altKey || e.shiftKey && e.key === 'Tab' ? '' : special[e.key];
  if (!k || (k === '\x03' && getSelection().toString())) return; e.preventDefault(); stop(); clear(); send(k);
});
term.addEventListener('click', () => { if (!getSelection().toString()) keys.focus({ preventScroll: true }); });
let demo = false; const stop = () => { used = true; clearTimeout(typing); if (demo) { demo = false; send('\x1b[F\x15'); } }; // your first key clears a line that types itself
function type(text) { // letter by letter, like a person
  clearTimeout(typing); if (!raw) send('\x03'); send('\x1b[F\x15'); const todo = calm ? [text] : [...text]; let i = 0; demo = true;
  const go = () => { send(todo[i++]); demo = i < todo.length; if (demo) typing = setTimeout(go, todo[i] === '\r' ? 650 : todo[i] === '\t' || todo[i - 1] === '\t' ? 550 : /[|"]/.test(todo[i]) ? 130 : 48); }; typing = setTimeout(go, 60);
}
$('shell').querySelector('.cursed').addEventListener('pointerenter', () => Shrine.prepare());
$('shell').querySelector('.tries').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; stop(); type(b.dataset.keys.replace('\\t', '\t') + '\r'); if (matchMedia('(pointer:fine)').matches) keys.focus({ preventScroll: true }); });

// the other pictures use a second computer, so that they never disturb the terminal
let lab, mood = '', wait = null; const leak = Flow($('leak').firstElementChild), leakTell = $('stuck').querySelector('p'), leakButton = $('stuck').querySelector('button');
const jobs = $('jobs'), jobTell = $('three').querySelector('p'), jobButton = $('three').querySelector('button'); let bars = [], ticks = [], from = 0, ended = 0, printed = '';
const rnd = $('random'), rndButton = $('throw').querySelector('button'), rndTell = $('throw').querySelector('p'); let tried = 0, refused = 0, crashed = 0;
const until = f => new Promise(r => { wait = [f, r]; });
function labNews(n) {
  if (n.failed) { for (const p of [leakTell, jobTell, rndTell]) p.textContent = 'This part could not start. Reload the page to try again.'; return; }
  if (mood === 'leak') { if (n.starts) leak.starts(n.starts); else if (!n.typed) leak.event(n); }
  if (mood === 'jobs') {
    if (n.starts) { ticks.push([performance.now() - from, n.starts.line]); if (n.starts.background) bars.push({ line: n.starts.line, from: performance.now() - from }); }
    if (n.spawn && bars.length) bars.at(-1).pid = n.spawn; if (n.exit) { const b = bars.find(x => x.pid === n.exit); if (b) b.to = performance.now() - from; }
    if (n.out && !/^[\r%]|^\x1b/.test(n.out)) printed += n.out;
  }
  if (wait?.[0](n)) { const r = wait[1]; wait = null; r(); }
}
function labStart() { if (!lab) { lab = Computer(labNews, more); lab.postMessage({ size: [90, 10] }); } return lab; }
const act = async (button, job) => { if (mood) return; for (const b of [leakButton, jobButton]) b.disabled = true; try { await job(); } finally { for (const b of [leakButton, jobButton]) b.disabled = false; mood = ''; } };
const ready = n => n.raw === true, nap = ms => new Promise(r => setTimeout(r, ms));
let stuck = false; leak.idle('cat drinks.txt', 'sort');
leakButton.addEventListener('click', () => {
  if (stuck) { stuck = false; lab.postMessage({ leak: false }); return; }
  act(leakButton, async () => {
    mood = 'leak'; labStart(); leakTell.textContent = 'cat sends its lines. sort collects them all, because the last line could be the first one after sorting.';
    let all = until(n => n.exit); lab.postMessage({ leak: true }); lab.postMessage({ keys: 'cat drinks.txt | sort\r' }); await all; await nap(900);
    leakTell.textContent = 'cat is done and sort has every line. But the shell still holds one copy of the pipe’s write end, so sort waits for more.'; leakButton.textContent = 'Close it'; leakButton.disabled = false; stuck = true;
    all = until(ready); await all; leakButton.textContent = 'Keep one end open'; leakTell.textContent = 'Now the last copy is closed. sort sees the end of its input, writes the result and stops.';
  });
});
jobButton.addEventListener('click', () => act(jobButton, async () => {
  mood = 'jobs'; labStart(); bars = []; ticks = []; printed = ''; ended = 0; from = performance.now(); jobTell.textContent = 'Three programs run at the same time, and the shell still takes commands.';
  for (const l of ['sleep 3 &', 'sleep 1 &', 'sleep 2 &', 'pwd', 'jobs']) { const p = until(ready); lab.postMessage({ keys: l + '\r' }); await p; if (!from || !ticks.length) from = performance.now(); await nap(330); }
  while (bars.some(b => b.to === undefined)) await nap(50); printed = ''; const p = until(ready); lab.postMessage({ keys: '\r' }); await p; ended = performance.now() - from;
  jobTell.textContent = 'All three are done. The shell says so before the next prompt, so it never writes into the line you are typing.';
}));
function drawJobs(now) {
  const w = jobs.clientWidth, high = 46, [g] = sheet(jobs, high * 4 + 8), left = w < 460 ? 92 : 112, t = !from ? 0 : ended || now - from, all = 4300, x = ms => left + Math.min(1, ms / all) * (w - left - 2);
  g.textBaseline = 'middle'; const rows = bars.length ? bars : ['sleep 3 &', 'sleep 1 &', 'sleep 2 &'].map(line => ({ line }));
  g.font = `400 14.5px ${TEXT}`; g.fillStyle = '#98989e'; g.fillText('The shell', 0, high / 2); g.strokeStyle = '#ffffff2e'; g.beginPath(); g.moveTo(left, high / 2); g.lineTo(w, high / 2); g.stroke();
  for (const [at] of ticks) { g.fillStyle = '#f5f5f3'; g.beginPath(); g.arc(x(at) + 4, high / 2, 4, 0, 7); g.fill(); }
  rows.forEach((b, i) => { const y = high * (i + 1.5); g.font = `400 14px ${MONO}`; g.fillStyle = '#c4c4c8'; g.fillText(b.line, 0, y); g.fillStyle = '#ffffff10'; g.beginPath(); g.roundRect(left, y - 12, w - left, 24, 6); g.fill(); if (b.from === undefined) return; const a = x(b.from), z = x(b.to ?? t); g.fillStyle = b.to ? tint('--accent') : '#6d6d75'; g.beginPath(); g.roundRect(a, y - 12, Math.max(6, z - a), 24, 6); g.fill(); if (b.to) { g.font = `500 14px ${TEXT}`; g.fillStyle = '#050506'; if (z - a > 52) g.fillText('done', z - 42, y + 1); } });
}
const W = 28, H = 14; // 392 squares of 1,000 lines, for the 390,194 lines of the long run
function drawRandom() { const step = rnd.clientWidth / W, [g] = sheet(rnd, H * step); for (let i = 0; i < 390; i++) { g.fillStyle = i < tried / 1000 ? tint('--accent') : '#ffffff24'; g.beginPath(); g.roundRect(i % W * step, (i / W | 0) * step, step - 3, step - 3, 2.5); g.fill(); } }
function more(d) {
  if (d.cut) { $('rules').innerHTML = d.cut.map(c => `<li><code>${safe(c.line)}</code><p>${c.pieces.map(p => `<span${p.symbol ? ' class="cut"' : ''}>${safe(p.text)}</span>`).join('')}</p></li>`).join(''); return; }
  if (!d.tried) return; tried += d.tried; refused += d.refused; crashed += d.crashed; drawRandom(); $('example').textContent = d.example.replace(/[\x00-\x1f\x7f]/g, '�') || ' ';
  if (d.last) { rndButton.disabled = false; rndTell.textContent = `Your browser tried ${many(tried)} lines. The parser refused ${many(refused)} of them with a message, and ${crashed ? many(crashed) + ' crashed it' : 'none crashed it'}.`; }
}
rndButton.addEventListener('click', () => { labStart(); rndButton.disabled = true; if (tried >= 390000) tried = refused = crashed = 0; rndTell.textContent = 'Trying random letters, quotes and symbols.'; lab.postMessage({ random: 100000 }); });

// one key and its bytes
const press = $('press'), hex = t => [...new TextEncoder().encode(t)].map(b => b.toString(16).toUpperCase().padStart(2, '0'));
const meaning = { ArrowUp: ['Up arrow', 'The shell shows the command before this one.'], ArrowDown: ['Down arrow', 'The shell shows the next command.'], ArrowLeft: ['Left arrow', 'The shell moves the cursor.'], ArrowRight: ['Right arrow', 'The shell moves the cursor.'], Home: ['Home', 'The cursor goes to the start of the line.'], End: ['End', 'The cursor goes to the end of the line.'], Delete: ['Delete', 'The shell removes the letter under the cursor and draws the line again.'], Enter: ['Enter', 'The shell runs the line.'], Tab: ['Tab', 'The shell looks for names that fit.'], Backspace: ['Backspace', 'The shell removes the letter before the cursor and draws the line again.', '\x7f'], Escape: ['Esc', 'Arrow keys start with this byte too, so the shell looks at the next one.', '\x1b'] };
const held = { c: 'The shell throws the line away.', d: 'On an empty line, the shell ends.', u: 'The shell deletes everything before the cursor.', a: 'The cursor goes to the start of the line.', e: 'The cursor goes to the end of the line.' };
function key(name, what, bytes) { $('bytes').querySelector('.big').innerHTML = hex(bytes).map(b => `<b>${b}</b>`).join(''); $('bytes').querySelector('.what').textContent = `${name}. ${what}`; }
const letter = c => key(c === ' ' ? 'Space' : c, new TextEncoder().encode(c).length > 1 ? 'Several bytes, but one letter. The shell waits for all of them.' : 'The shell adds it to the line.', c);
press.addEventListener('keydown', e => { const m = meaning[e.key]; if (e.ctrlKey && held[e.key]) { e.preventDefault(); key('Ctrl+' + e.key.toUpperCase(), held[e.key], control[e.key]); } else if (m && !e.shiftKey) { if (e.key !== 'Tab') e.preventDefault(); if (e.key === 'Escape') e.stopPropagation(); key(m[0], m[1], m[2] || special[e.key]); } });
press.addEventListener('input', () => { const c = [...press.value].at(-1); if (c) letter(c); press.value = ''; });

let frames = 0;
function paint(now) {
  if (!visible) return; requestAnimationFrame(paint); if (Shrine.on) return; flow.draw(now); leak.draw(now); if (mood === 'jobs' || !frames++) drawJobs(now);
}
function show() { if (visible) { measure(); drawRandom(); drawJobs(performance.now()); } }
function turn(page) {
  const now = page === 'shell'; if (now === visible) return; visible = now; if (!now) { clearTimeout(typing); return; }
  $('shell').scrollTop = 0; frames = 0; requestAnimationFrame(paint);
  if (!worker) { worker = Computer(news); clear(); labStart().postMessage({ cut: ['echo $USER|rev', 'echo "$USER|rev"', "echo '$USER|rev'"] }); opened = performance.now(); }
  greet();
  show();
}
new ResizeObserver(show).observe($('shell').querySelector('.body')); Promise.race([document.fonts.load('16px "Cascadia Mono"').catch(() => {}), nap(2000)]).then(() => { lettered = true; show(); }); // the width of a letter is only known with the right font
addEventListener('page', e => turn(e.detail)); turn(open);
})();
