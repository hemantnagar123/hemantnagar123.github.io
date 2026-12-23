// The cursor is a small black hole: its dark core is always exactly where the pointer is, and only its ring of light trails behind.
// Over something you can press, the ring turns to face you and the button is pulled a little towards it. A press sends out a wave.
// Touch screens, text fields and people who prefer less motion get the normal cursor.
(() => {
if (calm || !matchMedia('(pointer:fine)').matches) return;
const box = document.createElement('div'); box.id = 'cursor'; box.ariaHidden = 'true'; box.innerHTML = '<i class="disc back"></i><b></b><i class="disc front"></i>'; document.body.append(box);
const core = box.querySelector('b'), discs = [...box.querySelectorAll('.disc')], WRITE = 'textarea,input:not([type=range],[type=checkbox]),#term,#tty', PRESS = 'a,button,summary,label,input[type=range],[role=button]';
const HEAVY = '#who a,.links a,.send :is(a,button),.switch summary,.toc summary,.tries button,.try button,#lists button,#ask button,#now,.code button,#shrine>.leave,#shrine .ask button'; // real buttons feel the pull, words in a text do not
let x = 0, y = 0, rx = 0, ry = 0, vx = 0, vy = 0, run = 0, last = 0, held = null;
function drop() { if (held) { held.style.translate = ''; held.classList.remove('pulled'); held = null; } }
function over(target) {
  const t = target?.closest ? target : null, typing = !!t?.closest(WRITE); box.classList.toggle('off', typing); box.classList.toggle('on', !typing && !!t?.closest(PRESS));
  const b = t?.closest(HEAVY); if (b !== held) { drop(); if (b && !b.disabled) { held = b; b.classList.add('pulled'); } }
}
function pull() {
  if (!held?.isConnected) { held = null; return; } const r = held.getBoundingClientRect(), [tx, ty] = (held.style.translate || '0px 0px').split(' ').map(parseFloat), w = r.width / 2, h = r.height / 2, dx = x - (r.left - tx + w), dy = y - (r.top - (ty || 0) + h);
  held.style.translate = `${Math.max(-5, Math.min(5, dx / w * 5)).toFixed(1)}px ${Math.max(-3, Math.min(3, dy / h * 3)).toFixed(1)}px`;
  held.style.setProperty('--x', x - r.left + 'px'); held.style.setProperty('--y', y - r.top + 'px');
}
function step(now) {
  const dt = Math.min(.04, (now - last) / 1000 || .016); last = now; const k = 1 - Math.exp(-dt * 20), ox = rx, oy = ry; rx += (x - rx) * k; ry += (y - ry) * k; vx = rx - ox; vy = ry - oy;
  const fast = Math.min(.5, Math.hypot(vx, vy) / 50), turn = Math.atan2(vy, vx); // it is pulled long when it moves fast
  for (const d of discs) d.style.transform = `translate(${rx}px,${ry}px) rotate(${turn}rad) scale(${1 + fast},${1 - fast * .5}) rotate(${-turn}rad)`;
  run = Math.abs(x - rx) + Math.abs(y - ry) > .1 ? requestAnimationFrame(step) : 0;
}
addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse') return; x = e.clientX; y = e.clientY; if (!B.contains('orbit')) { B.add('orbit'); rx = x; ry = y; }
  core.style.transform = `translate(${x}px,${y}px)`; over(e.target); pull(); if (!run) { last = performance.now(); run = requestAnimationFrame(step); }
}, { passive: true });
addEventListener('scroll', () => { if (B.contains('orbit')) over(document.elementFromPoint(x, y)); }, { capture: true, passive: true });
document.documentElement.addEventListener('pointerleave', () => { B.remove('orbit'); drop(); });
addEventListener('page', () => { drop(); box.classList.remove('on', 'off'); });
addEventListener('pointerdown', e => {
  if (e.pointerType !== 'mouse' || e.button || !B.contains('void')) return; box.classList.add('down'); if (!box.classList.contains('on')) return;
  const w = document.createElement('u'); w.style.left = x + 'px'; w.style.top = y + 'px'; box.append(w); w.addEventListener('animationend', () => w.remove());
});
for (const t of ['pointerup', 'pointercancel', 'blur']) addEventListener(t, () => box.classList.remove('down'));
})();
