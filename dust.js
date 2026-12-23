// The first seconds of the site: dust floats in the dark and gathers into the name. Then the black hole opens in it.
const Dust = (() => {
let t = 0, on = false, fast = 1, count = 0, from, to, luck, tone;
const soft = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
function start() {
  if (calm || fired || location.hash) return;
  const w = 512, h = Math.round(w * nameInk.height / nameInk.width), c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }); c.width = w; c.height = h; g.drawImage(nameInk, 0, 0, w, h);
  const p = g.getImageData(0, 0, w, h).data, lit = []; for (let i = 0; i < w * h; i++) if (p[i * 4 + 3] > 120) lit.push(i);
  if (!lit.length) return;
  const n = count = Field.many, r = Math.random; from = new Float32Array(n * 3); to = new Float32Array(n * 2); luck = new Float32Array(n); tone = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const k = lit[r() * lit.length | 0], x = ((k % w + r()) / w - .5) * asp, y = H[1] + (.5 - ((k / w | 0) + r()) / h) * TA, far = Math.min(1, Math.abs(x) / asp * 2.2);
    to[i * 2] = x; to[i * 2 + 1] = y; luck[i] = r(); tone[i] = r() > far ? 0 : x < 0 ? 1 : 1.5; // the name is blue on the left and red on the right
    from[i * 3] = (r() - .5) * asp * 1.15; from[i * 3 + 1] = (r() - .5) * 1.15; from[i * 3 + 2] = r() ** 5; // the last one: how close it is to you
  }
  on = true; intro = hole = 0;
  Field.play({ own: true, now: true, n, d: new Float32Array(n * 5), live: i => {
    const o = Field.o, a = i * 3, z = from[a + 2], e = soft(.75 + luck[i] * .55, 1.75 + luck[i] * .55, t), turn = luck[i] * 40 + t * (.35 + luck[i] * .4), bend = e * (1 - e) * .5;
    o[0] = from[a] + (to[i * 2] - from[a]) * e + Math.sin(turn) * (.02 * (1 - e) + bend * .3); o[1] = from[a + 1] + (to[i * 2 + 1] - from[a + 1]) * e + Math.cos(turn * 1.3) * (.02 * (1 - e) + bend * .24);
    o[2] = (1.5 + z * 9) * (1 - e) + 2.1 * e; o[3] = tone[i]; o[4] = ((.3 + luck[i] * .5) * (1 - z * .7) * (1 - e) + .95 * e) * Math.min(1, t * 1.6);
  } });
}
function step(dt) {
  if (!on) return; t += dt * fast;
  intro = soft(2.15, 2.8, t); hole = soft(2.45, 3.7, t); if (t > 2.35) Field.rest();
  if (t > 3.8) end();
}
function end() { if (!on) return; on = false; intro = hole = 1; Field.rest(); }
addEventListener('pointerdown', () => { fast = 3; }); addEventListener('keydown', () => { fast = 3; }); // nobody has to wait for it
return { start, step, end, get on() { return on; } };
})();
