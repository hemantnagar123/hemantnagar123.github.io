// The About page: the black hole the portrait looks at, and the glowing year next to the timeline.
(() => {
const page = $('about'), meet = page.querySelector('.meet'), c = meet.querySelector('canvas'), me = meet.querySelector('img');
let shown = false;

// the black hole hangs where the eyes in the portrait are looking
const hole = Hole(c, (w, h) => {
  const phone = w <= 1000;
  return { x: phone ? w * .83 : Math.min(w * .81, me.offsetLeft + me.offsetWidth * 1.36), y: me.offsetTop + me.offsetHeight * (phone ? .37 : .43), size: h * (phone ? .74 : .98) };
});
hole.each = () => { me.style.translate = `${-hole.lean[0] * 5}px 0`; };
if (matchMedia('(pointer:fine)').matches && !calm) meet.addEventListener('pointermove', e => { hole.aim = [e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1]; });

// the year, in glowing glass tubes. every digit is one bent wire, and the unlit wires stand behind it
const wire = ['M5 0C9 0 10 4 10 9S9 18 5 18 0 14 0 9 1 0 5 0Z', 'M5 0V18', 'M.4 4.6C.6 1.6 2.6 0 5 0S9.6 1.8 9.6 4.8C9.6 9 1 12.6 .2 18H10', 'M.6 0H9.4L4.4 7C7.8 7 10 9.2 10 12.4S7.8 18 4.8 18 .4 16.6 0 14', 'M7.6 18V0L0 12.6H10',
  'M9 0H1.6L.8 8C2 6.8 3.4 6.4 5 6.4 8 6.4 10 8.8 10 12.2S8 18 4.8 18 .4 16.4 0 14.2', 'M8 0C3.6 3 0 7.4 0 12.4 0 15.8 2.2 18 5 18S10 15.8 10 12.4 8 7 5 7 .6 9 .2 11.4', 'M0 0H10C6.4 5.4 4.2 11 3.8 18', 'M5 0C7.6 0 9.2 1.8 9.2 4.2S7.6 8.4 5 8.4 .8 6.6 .8 4.2 2.4 0 5 0ZM5 8.4C8 8.4 10 10.4 10 13.2S8 18 5 18 0 16 0 13.2 2 8.4 5 8.4Z', 'M2 18C6.4 15 10 10.6 10 5.6 10 2.2 7.8 0 5 0S0 2.2 0 5.6 2 11 5 11 9.4 9 9.8 6.6'].map(d => new Path2D(d));
const lamp = page.querySelector('.tubes'), items = [...page.querySelectorAll('.years li')];
let year = '', digits = ['2', '0', '2', '4'], power = [1, 1, 1, 1], ticking = 0;
function tube(p, x, w, h, n, on) {
  const r = w * .46, top = h * .07, foot = h * .86, cx = x + w / 2, glass = new Path2D(); glass.moveTo(cx - r, foot); glass.lineTo(cx - r, top + r); glass.arc(cx, top + r, r, Math.PI, 0); glass.lineTo(cx + r, foot); glass.closePath();
  p.save(); let f = p.createLinearGradient(cx - r, 0, cx + r, 0); f.addColorStop(0, '#1b1512'); f.addColorStop(.5, '#0b0808'); f.addColorStop(1, '#17110f'); p.fillStyle = f; p.fill(glass); p.clip(glass);
  f = p.createRadialGradient(cx, h * .5, 0, cx, h * .5, h * .46); f.addColorStop(0, `rgba(255,92,20,${.34 * on})`); f.addColorStop(1, 'rgba(255,70,10,0)'); p.fillStyle = f; p.fillRect(x, 0, w, h);
  p.strokeStyle = 'rgba(255,190,150,.05)'; p.lineWidth = 1; const s = w * .085; p.beginPath(); for (let j = 0; j * s * .87 < h; j++) for (let i = 0; i * s < w + s; i++) { const a = x + i * s + (j % 2) * s / 2, b = j * s * .87; p.moveTo(a + s * .42, b); p.arc(a, b, s * .42, 0, 7); } p.stroke();
  const k = w * .054; p.translate(cx - 5 * k, h * .485 - 9 * k); p.scale(k, k); p.lineCap = p.lineJoin = 'round';
  p.lineWidth = .3; p.strokeStyle = 'rgba(170,140,125,.13)'; wire.forEach((d, i) => { if (i % 3 === 0 && i !== +n) p.stroke(d); });
  p.globalAlpha = on; p.globalCompositeOperation = 'lighter'; for (const [size, blur, tone] of [[1.5, 34, 'rgba(255,72,8,.5)'], [1.05, 14, 'rgba(255,106,24,.85)'], [.6, 4, '#ffb36b'], [.26, 0, '#fff0d8']]) { p.lineWidth = size; p.shadowBlur = blur * (w / 100) * tube.d; p.shadowColor = '#ff5a12'; p.strokeStyle = tone; p.stroke(wire[n]); } p.restore();
  p.save(); p.clip(glass); f = p.createLinearGradient(cx - r, 0, cx + r, 0); f.addColorStop(0, 'rgba(255,255,255,.16)'); f.addColorStop(.09, 'rgba(255,255,255,.02)'); f.addColorStop(.17, 'rgba(255,255,255,.1)'); f.addColorStop(.24, 'rgba(255,255,255,0)'); f.addColorStop(.9, 'rgba(255,255,255,0)'); f.addColorStop(1, 'rgba(255,255,255,.12)'); p.fillStyle = f; p.fillRect(x, 0, w, h); p.restore();
  p.strokeStyle = 'rgba(255,255,255,.13)'; p.lineWidth = 1; p.stroke(glass); p.fillStyle = '#1a1a1e'; p.beginPath(); p.roundRect(cx - r - 3, foot - 1, r * 2 + 6, h * .09, 5); p.fill(); p.fillStyle = `rgba(255,110,40,${.35 * on})`; p.fillRect(cx - r, foot - 1, r * 2, 1.5);
}
function light() { if (lamp.parentElement.clientWidth < 60) return; const h = lamp.parentElement.clientHeight, [p, w] = sheet(lamp, h); tube.d = Math.min(devicePixelRatio || 1, 2); p.clearRect(0, 0, w, h); const one = Math.min((w - 26) / 4, h * .56), from = (w - one * 4) / 2; for (let i = 0; i < 4; i++) tube(p, from + i * one, one, h, digits[i], power[i]); }
function turn(to) { // the tubes run through wrong digits and settle from left to right
  if (to === year) return; const first = !year; year = to; if (first || calm) { digits = [...to]; light(); return; }
  const from = performance.now(); clearInterval(ticking);
  ticking = setInterval(() => { const t = performance.now() - from; digits = [...to].map((d, i) => t > 260 + i * 150 ? d : '' + Math.floor(Math.random() * 10)); power = digits.map((_, i) => t > 420 + i * 150 ? 1 : .45 + Math.random() * .55); if (t > 1000) { clearInterval(ticking); digits = [...to]; power = [1, 1, 1, 1]; } light(); }, 55);
}
function look() { let now = items[0]; for (const li of items) if (li.getBoundingClientRect().top < innerHeight * .46) now = li; turn(now.dataset.year); }
page.addEventListener('scroll', look, { passive: true });
new ResizeObserver(() => { if (shown) light(); }).observe(lamp.parentElement);
// the pictures further down get ready while the portrait is still on the screen, so scrolling stays smooth
function ready() { for (const i of page.querySelectorAll('.chalk img, .team img')) { i.loading = 'eager'; i.decode().catch(() => {}); } }
// Feynman's line is written the first time it comes into view
const chalk = page.querySelector('.chalk');
if (!calm) { chalk.classList.add('wait'); const eye = new IntersectionObserver(([e]) => { if (e.isIntersecting) { eye.disconnect(); Promise.allSettled([...chalk.querySelectorAll('img')].map(i => i.decode())).then(() => chalk.classList.replace('wait', 'write')); } }, { threshold: .7 }); eye.observe(chalk.firstElementChild); }

addEventListener('page', e => { shown = e.detail === 'about'; page.classList.toggle('met', shown); hole.show(shown); if (shown) { look(); light(); setTimeout(ready, 1800); } });
})();
