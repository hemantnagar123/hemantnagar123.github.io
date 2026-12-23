// The shrine in real depth. Everything is made of triangles that are built here once, then lit by a red moon, the mouth and two lanterns.
// You drift towards it through the ribs of something huge. The water mirrors all of it.
// It runs in a worker, so building it never stops the page. Browsers that cannot do that run it in the page. shrine.js opens and closes it.
function shrine3d(cv, calm, pane, tell) {
const gl = cv.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
if (!gl) { tell({ failed: 'no WebGL2' }); return; }
const { sin, cos, PI, abs, max, min, pow, hypot, sign } = Math, TAU = PI * 2, clamp = (x, a = 0, b = 1) => max(a, min(b, x)), ease = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, mix = (a, b, t) => a + (b - a) * t;
let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;

// ---- building. every surface is a grid of points f(u, v), and its normals come from its neighbours
const vert = [], tri = []; let count = 0;
const BONE = 0, WOOD = 1, ROOF = 2, FLESH = 3, TOOTH = 4, EYE = 5, LAMP = 6, ROPE = 7, STONE = 8, THROAT = 9, HORN = 10, SKULL = 11, TREE = 12, TONGUE = 13;
function grid(nu, nv, mat, f, { move = 0, ao = 1, loc, like } = {}) {
  const e = .0015, first = count;
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = i / nu, v = j / nv, p = f(u, v), F = like || f, U = clamp(u, e, 1 - e), V = clamp(v, e * 4, 1 - e * 4), a = F(U + e, V), b = F(U - e, V), c = F(U, V + e), d = F(U, V - e), x = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], y = [c[0] - d[0], c[1] - d[1], c[2] - d[2]];
    let n = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]; const l = hypot(...n) || 1, q = loc ? loc(u, v) : [u, v, 0];
    vert.push(p[0], p[1], p[2], n[0] / l, n[1] / l, n[2] / l, q[0], q[1], q[2], mat, typeof move === 'function' ? move(u, v) : move, typeof ao === 'function' ? ao(u, v) : ao); count++;
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = first + j * (nu + 1) + i; tri.push(a, a + 1, a + nu + 1, a + 1, a + nu + 2, a + nu + 1); }
}
const curve = (p, t) => { const n = p.length - 1, k = min(n - 1, t * n | 0), f = t * n - k, g = i => p[clamp(i, 0, n)], [a, b, c, d] = [g(k - 1), g(k), g(k + 1), g(k + 2)]; return [0, 1, 2].map(i => .5 * (2 * b[i] + (c[i] - a[i]) * f + (2 * a[i] - 5 * b[i] + 4 * c[i] - d[i]) * f * f + (3 * b[i] - a[i] - 3 * c[i] + d[i]) * f * f * f)); };
function tube(p, r, mat, n = 28, m = 12, o = {}) { // a bent round thing: rib, horn, branch, rope
  const at = t => { const a = curve(p, clamp(t - .004)), b = curve(p, clamp(t + .004)), d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = hypot(...d) || 1; d.forEach((_, i) => { d[i] /= l; }); const up = abs(d[2]) > .8 ? [0, 1, 0] : [0, 0, 1], s = [up[1] * d[2] - up[2] * d[1], up[2] * d[0] - up[0] * d[2], up[0] * d[1] - up[1] * d[0]], k = hypot(...s) || 1; s.forEach((_, i) => { s[i] /= k; }); return [curve(p, t), s, [d[1] * s[2] - d[2] * s[1], d[2] * s[0] - d[0] * s[2], d[0] * s[1] - d[1] * s[0]]]; };
  const len = p.slice(1).reduce((a, q, i) => a + hypot(q[0] - p[i][0], q[1] - p[i][1], q[2] - p[i][2]), 0);
  grid(m, n, mat, (u, v) => { const [c, s, t] = at(v), a = u * TAU, R = r(v, a); return [0, 1, 2].map(i => c[i] + (s[i] * cos(a) * (o.flat || 1) + t[i] * sin(a)) * R); }, { ...o, loc: (u, v) => [u, v * len, v] });
}
const strand = (n, m) => { for (let j = 0; j <= n; j++) for (let i = 0; i <= m; i++) vert[(count - (n + 1) * (m + 1) + j * (m + 1) + i) * 12 + 10] = .8 * (1 - 2 * j / n) - .12 * sin(j / n * PI); }; // it is stretched when the jaws open
function box(x, y, z, w, h, d, mat, ao = 1) { // the middle, and half of each side
  const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], s = [w, h, d], c = [x, y, z];
  for (const [a, b, n, i, j, k] of [[X, Y, Z, 0, 1, 2], [Z, Y, X, 2, 1, 0], [X, Z, Y, 0, 2, 1]]) for (const g of [-1, 1]) grid(1, 1, mat, (u, v) => [0, 1, 2].map(q => c[q] + a[q] * (u * 2 - 1) * s[i] + b[q] * (v * 2 - 1) * s[j] + n[q] * g * s[k]), { ao, loc: (u, v) => [(u * 2 - 1) * s[i] + x + z, (v * 2 - 1) * s[j] + y, i === 2 ? 1 : 0] });
}
const ball = (u, v) => { const a = u * TAU, b = v * PI; return [sin(b) * cos(a), cos(b), sin(b) * sin(a)]; };
const egg = (c, r, mat, o = {}, nu = 18, nv = 12) => grid(nu, nv, mat, (u, v) => { const d = ball(u, v); return [0, 1, 2].map(i => c[i] + d[i] * r[i]); }, { loc: ball, ...o });
const both = f => { f(1); f(-1); };

// a roof that hangs through and turns up at its corners
function roof(y, W, D, H, lift, small) {
  for (const [side, len, dep] of [[0, W, D], [1, W, D], [2, D, W], [3, D, W]]) for (const under of [0, 1]) {
    const g = side % 2 ? -1 : 1, turn = side > 1, f = (u, v) => {
      const s = u * 2 - 1, c = pow(abs(s), 3.2) * pow(1 - v, 1.6), k = mix(1, small, v) * (1 + c * .13), a = s * len * k, b = dep * k * g, h = y + H * pow(v, 1.75) + lift * c - under * .17 * (1 - v * .5); return turn ? [b, h, a] : [a, h, b]; };
    grid(44, 14, under ? WOOD : ROOF, f, { ao: (u, v) => under ? .35 : .55 + .45 * (1 - v), loc: (u, v) => [(u * 2 - 1) * len, v * 8, 0] });
    if (!under) grid(44, 1, WOOD, (u, v) => { const p = f(u, 0); return [p[0], p[1] - v * .17, p[2]]; }, { loc: (u, v) => [(u * 2 - 1) * len, v, 0] });
  }
  both(s => { for (let i = -9; i <= 9; i++) { const x = i / 9 * W * .9, h = y - .2 + lift * pow(abs(i / 9 * .9), 3.2) * .8; box(x, h, s * (D - .75), .05, .06, .7, WOOD, .5); } });
  both(a => both(b => tube([[a * W * small, y + H + .05, b * D * small], [a * W * mix(1, small, .45), y + H * .27, b * D * mix(1, small, .45)], [a * W * 1.13, y + lift + .04, b * D * 1.13], [a * W * 1.24, y + lift * 1.55, b * D * 1.22]], v => .13 * (1 - v * .6), ROOF, 22, 8, { ao: .9 }))); // the ridges
}
// the building
box(0, .42, -.2, 5.5, .5, 3.9, STONE, .8); box(0, .98, -.2, 5.2, .08, 3.7, WOOD);
for (let i = 0; i < 6; i++) box(0, .78 - i * .17, 3.85 + i * .3, 2.1 + i * .06, .09, .17, STONE, .9);
box(0, 2.6, -1.6, 4.3, 1.7, 1.75, WOOD, .5);
both(s => { for (const [x, z] of [[2.62, 2.3], [4.5, 2.3], [4.5, -.5], [4.5, -3]]) { tube([[s * x, .95, z], [s * x, 4.2, z]], () => .2, WOOD, 4, 14); box(s * x, 1.12, z, .29, .12, .29, STONE); box(s * x, 3.98, z, .34, .1, .34, WOOD); } box(s * 3.55, 2.5, 1.55, .92, 1.5, .06, WOOD, .55); for (let i = 0; i < 6; i++) box(s * (2.85 + i * .29), 2.5, 1.66, .035, 1.5, .05, WOOD, .8); for (const y of [1.6, 2.5, 3.4]) box(s * 3.55, y, 1.68, .92, .035, .05, WOOD, .8); });
box(0, 3.98, 2.3, 4.9, .14, .15, WOOD); box(0, 4.22, 2.3, 5.2, .07, .2, WOOD);
roof(4.35, 6.2, 4.5, 1.75, 1.15, .42);
box(0, 6.75, 0, 2.55, 1.05, 1.75, WOOD, .6); both(s => { for (const x of [.0, .9, 1.75, 2.55]) if (x) tube([[s * x, 5.6, 1.86], [s * x, 7.8, 1.86]], () => .1, WOOD, 3, 10); }); box(0, 7.55, 1.86, 2.8, .1, .12, WOOD);
roof(7.8, 4.1, 3.1, 1.35, .95, .42);
box(0, 9.7, 0, 1.5, .75, 1.1, WOOD, .6); both(s => { for (const x of [.5, 1.5]) tube([[s * x, 9, 1.18], [s * x, 10.4, 1.18]], () => .08, WOOD, 3, 8); });
roof(10.35, 2.75, 2.25, 1.75, .85, .16);
// horns
const horn = (p, r) => both(s => tube(p.map(([x, y, z]) => [x * s, y, z]), v => r * pow(1 - v, .62) * (1 + .05 * sin(v * 90) * (1 - v)) + .008, HORN, 70, 14));
horn([[.7, 11.7, .3], [2.5, 11.75, .7], [3.55, 13.1, .9], [3.1, 14.9, .6], [1.7, 15.9, .2]], .34);
horn([[3.4, 8.7, 1.5], [5.4, 8.6, 1.9], [6.5, 10, 1.9], [6.1, 12, 1.5], [4.9, 13.2, 1]], .33);
horn([[5.4, 5.3, 2.9], [7.5, 5.1, 3.5], [8.9, 6.4, 3.6], [8.8, 8.5, 3], [7.7, 10.1, 2.3]], .36);
horn([[8.9, 6.4, 3.6], [9.9, 6.6, 4], [10.5, 7.7, 4.1]], .16); horn([[6.5, 10, 1.9], [7.5, 10.3, 2.1], [8, 11.3, 2]], .14);

// the mouth. "move" says how far a point goes when the jaws open
const MY = 2.45, lip = (a, k = 1) => [cos(a) * 2.02 * k, MY + sin(a) * 1.18 * k];
grid(72, 5, WOOD, (u, v) => { const a = u * TAU, [x, y] = lip(a), m = max(abs(cos(a)) / 2.5, abs(sin(a)) / 1.5); return [mix(x, cos(a) / m, v), mix(y, MY + sin(a) / m, v), 2.02]; }, { move: (u, v) => sin(u * TAU) * (1 - v) * .8, ao: (u, v) => .2 + v * .4, loc: (u, v) => [cos(u * TAU) * 2.4, sin(u * TAU) * 2, 0] });
grid(110, 14, FLESH, (u, v) => { const a = u * TAU, b = v * TAU, lump = 1 + .13 * sin(a * 9 + 1) + .1 * sin(a * 23 + b * 2) + .07 * sin(a * 41), r = .27 * lump, [x, y] = lip(a, 1 + cos(b) * r * .42); return [x, y, 2.2 + sin(b) * r]; }, { move: u => sin(u * TAU) * .8, loc: (u, v) => [u * 14, v * 2, 0] });
grid(40, 18, THROAT, (u, v) => { const a = u * TAU, r = sin(v * PI / 2); return [cos(a) * r * 2.1, MY + sin(a) * r * 1.25, 2.1 - cos(v * PI / 2) * 1.7]; }, { move: (u, v) => sin(u * TAU) * v * .8, loc: (u, v) => [u * 9, v, 0] });
const TEETH = [[.31, .74, 0], [.27, .7, 0], [.28, .86, 1], [.27, .64, 2], [.27, .6, 2], [.3, .54, 3], [.27, .48, 3]];
for (const jaw of [1, -1]) {
  const arch = a => [sin(a) * 1.72, 1.02 + cos(a) * 1.1], full = 1.32; let sum = 0; const total = TEETH.reduce((a, t) => a + t[0], 0);
  tube(Array.from({ length: 13 }, (_, i) => { const [x, z] = arch((i / 6 - 1) * full); return [x, MY + jaw * .82, z - .05]; }), (v, a) => .25 * (1 + .09 * sin(v * 88)), FLESH, 90, 12, { move: jaw * .8, ao: .75 });
  TEETH.forEach(([w, l, kind]) => { const a = (sum + w / 2) / total * full; sum += w; both(s => {
    const [x, z] = arch(a * s), turn = a * s * .95, long = l * (jaw > 0 ? 1 : .88) * (.95 + rnd() * .1), wide = w * 1.72 * (jaw > 0 ? .5 : .47), lean = (rnd() - .5) * .12, top = MY + jaw * .8;
    grid(16, 14, TOOTH, (u, v) => { const q = u * TAU, h = v, n = pow(abs(cos(q)), .72) * sign(cos(q)), m = pow(abs(sin(q)), .72) * sign(sin(q)), tip = kind === 1 ? pow(1 - pow(h, 2.2), .6) * .95 + .02 : pow(1 - pow(h, kind ? 5 : 9), .5) * (1 - .1 * (1 - h)), k = (.74 + .3 * sin(min(1, h * 1.25) * PI * .62)) * tip, dx = n * wide * k, dz = m * wide * (kind > 1 ? 1 : .62) * k * (1 - h * .25), y = top - jaw * long * h * 1.02 + (kind > 1 ? jaw * .05 * cos(q * 2) * h : 0);
      return [x + dx * cos(turn) + dz * sin(turn) + lean * h * .4, y, z + dz * cos(turn) - dx * sin(turn)]; }, { move: jaw * .8, ao: (u, v) => .35 + .65 * v, loc: (u, v) => [u, v, a * s] }); }); });
}
const wayOut = [[0, .16, .25], [0, .06, .85], [0, -.16, 1.45], [0, -.40, 2.05], [0, -.66, 2.55], [0, -.98, 3.0], [0, -1.22, 3.45], [0, -1.36, 3.9], [0, -1.60, 4.3]];
// it is broad at the root, has a groove in the middle and a round tip
const tongue = (u, v) => { const a = u * TAU, tip = pow(max(0, 1 - pow(v, 4.2)), .5), wide = (1.02 - .30 * v) * tip * (.82 + .18 * ease(0, .25, v)), c = cos(a), up = sin(a), thick = (.30 - .13 * v) * pow(tip, .7), groove = up > 0 ? .13 * Math.exp(-c * c * 26) * ease(1, .7, v) * tip : 0; return [c * wide, MY - .42 + up * thick * (up > 0 ? 1 : .55) - groove, .55 + v * 1.15]; };
const tongueOut = (u, v) => { const p = tongue(u, v), q = curve(wayOut, v), b = curve(wayOut, clamp(v + .012)), a = curve(wayOut, clamp(v - .012)), y = b[1] - a[1], z = b[2] - a[2], l = hypot(y, z), h = p[1] - MY + .42; return [p[0], MY + q[1] + h * z / l, q[2] - h * y / l]; };
grid(44, 90, TONGUE, tongue, { like: tongueOut, move: (u, v) => (tongueOut(u, v)[1] - tongue(u, v)[1]) / .9, ao: (u, v) => .12 + .88 * ease(.05, .5, v), loc: (u, v) => [cos(u * TAU), v, (tongueOut(u, v)[2] - tongue(u, v)[2]) / .9] });
for (const [x, z, r] of [[-1.05, 1.98, .016], [-.42, 2.16, .011], [.2, 2.2, .018], [.78, 2.1, .010], [1.22, 1.9, .015]]) tube([[x, MY + .12, z], [x + .02, MY, z + .03], [x - .02, MY - .12, z]], v => r * (.45 + 2.2 * pow(abs(v - .5) * 2, 3)), FLESH, 26, 6, { ao: 1 }), strand(26, 6);
for (const [x, y, w, h] of [[.95, 6.98, .62, .27], [2.05, 6.72, .4, .19], [.62, 6.3, .36, .15]]) both(s => grid(28, 18, EYE, (u, v) => { const a = u * TAU, r = sin(v * PI / 2); return [s * x + cos(a) * r * w, y + sin(a) * r * h + cos(a) * s * r * .13, 1.82 + cos(v * PI / 2) * .2]; }, { loc: (u, v) => { const r = sin(v * PI / 2); return [cos(u * TAU) * r, sin(u * TAU) * r, x]; } }));
// lanterns and the rope
const LAMPS = [[3.55, 3.05, 3.1], [-3.55, 3.05, 3.1]]; for (const [x, y, z] of LAMPS) { egg([x, y, z], [.27, .38, .27], LAMP); box(x, y + .4, z, .15, .04, .15, WOOD); box(x, y - .4, z, .13, .04, .13, WOOD); tube([[x, y + .4, z], [x, 4.6, z]], () => .018, WOOD, 2, 5); }
tube([[-4.5, 4.05, 2.62], [-2.7, 3.72, 2.72], [0, 4.02, 2.78], [2.7, 3.72, 2.72], [4.5, 4.05, 2.62]], v => .1 + .05 * sin(v * PI), ROPE, 90, 10);
for (const x of [-3.2, -1.3, 1.3, 3.2]) for (let k = 0; k < 4; k++) grid(1, 1, ROPE, (u, v) => [x + (k % 2 ? .1 : -.02) + u * .15, 3.72 - k * .17 - v * .19 + u * .04, 2.8 + (k % 2) * .03], { loc: () => [0, 0, 1] });
// the ribs. you come in through them
for (let i = 0; i < 9; i++) { const z = 5.6 + i * 2.75, k = (1 + .05 * sin(i * 1.9)) * mix(1, .5, pow(i / 8, .8)), q = mix(1, .74, i / 8), lean = .25 * sin(i * 2.3); both(s => tube([[s * 6.6 * k, -.9, z + .2], [s * 9.3 * k, 2.4 * q, z], [s * 9.7 * k, 6.2 * q, z - .3 + lean], [s * 7.2 * k, 9.7 * q, z - .7 + lean], [s * 2.9 * k, 11.5 * q, z - 1], [s * .3, 11.8 * q, z - 1]], (v, a) => (.34 - .1 * v + .05 * sin(v * 5 + i)) * (1 + .05 * sin(v * 31 + a * 2 + i)), BONE, 46, 12, { flat: .62, ao: v => 1 })); egg([0, 11.85 * q, z - 1], [.85, .34, .55], BONE); tube([[0, 12 * q, z - 1], [0, 13.1 * q, z - 1.35], [0, 13.6 * q, z - 1.9]], v => .3 * (1 - v) + .02, BONE, 10, 8); egg([0, 11.9 * q, z + .35], [.42, .36, .55], BONE, { ao: .6 }); }
// skulls, piled up against the building
function skull(x, y, z, r, a, b) {
  const ca = cos(a), sa = sin(a), cb = cos(b), sb = sin(b), dent = (d, px, py, s) => { const X = d[0] - px, Y = d[1] - py; return d[2] > 0 ? Math.exp(-(X * X + Y * Y) / s) : 0; };
  grid(18, 13, SKULL, (u, v) => { const d = ball(u, v), low = ease(.05, -.85, d[1]), face = max(0, d[2]); let k = 1 - .27 * (dent(d, .36, .02, .028) + dent(d, -.36, .02, .028)) - .13 * dent(d, 0, -.3, .012) + .05 * (dent(d, .55, -.25, .03) + dent(d, -.55, -.25, .03)) - .05 * dent(d, 0, -.62, .008); const X = d[0] * .77 * (1 - .34 * low) * k, Y = d[1] * (.86 + .1 * low * face) * k, Z = d[2] * (d[2] < 0 ? 1.04 * (1 - .35 * low) : .92) * k; const Y2 = Y * cb - Z * sb, Z2 = Y * sb + Z * cb; return [x + (X * ca + Z2 * sa) * r, y + Y2 * r, z + (Z2 * ca - X * sa) * r]; }, { loc: ball, ao: (u, v) => .55 + .45 * (1 - v) });
}
for (let i = 0; i < 250; i++) { const s = rnd() < .5 ? -1 : 1, x = 2.55 + pow(rnd(), .8) * 7, top = max(.1, 1.25 * (1 - pow(abs(x - 5) / 5.4, 2))), y = rnd() * top, z = 3.95 + (1 - y / 1.4) * 1.25 * rnd() + (x > 5.6 ? -rnd() * 3 : 0); skull(s * x, y + .02, z, .21 + rnd() * .13, (rnd() - .5) * 1.9, (rnd() - .35) * .9); }
for (let i = 0; i < 26; i++) { const s = i % 2 ? -1 : 1; skull(s * (1.6 + rnd() * 5), -.06 + rnd() * .1, 6 + rnd() * 13, .2 + rnd() * .1, (rnd() - .5) * 5, (rnd() - .5) * 1.6); }
// dead trees
function branch(p, d, len, r, deep) { const q = [p]; let c = p, e = d; for (let i = 0; i < 4; i++) { e = e.map((v, k) => v + (rnd() - .5) * .75 + (k === 1 ? .1 : 0)); const l = hypot(...e); e = e.map(v => v / l); c = c.map((v, k) => v + e[k] * len / 4); q.push(c); } tube(q, v => r * (1 - v * .55), TREE, 10, 7); if (deep) for (let i = 0; i < 3; i++) { const at = q[2 + (i % 3)]; branch(at, e.map((v, k) => v + (rnd() - .5) * 2.1 + (k === 1 ? .25 : 0)), len * .66, r * .52, deep - 1); } }
both(s => { branch([s * 7.4, 0, 1.6], [s * .15, 1, .1], 2.7, .22, 4); branch([s * 10.6, -.1, -1.5], [-s * .1, 1, .1], 3.4, .26, 4); });

// ---- light
const HEAD = '#version 300 es\nprecision highp float;precision highp sampler3D;';
const NOISE = `float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
uniform sampler3D NO;float n3(vec3 p){vec3 i=floor(p),f=fract(p);return texture(NO,(i+f*f*(3.-2.*f)+.5)/32.).r;}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);return texture(NO,(vec3(i+f*f*(3.-2.*f),7.)+.5)/32.).r;}`;
const SKY = `const vec3 MOON=normalize(vec3(0.,.33,-1.));
vec3 sky(vec3 d,float T,float A){float m=dot(d,MOON),ang=acos(clamp(m,-1.,1.));vec2 q=vec2(d.x/max(.2,-d.z+.4),d.y);float c=n2(q*vec2(3.,11.)+vec2(T*.02,0.))*.55+n2(q*vec2(7.,27.)-vec2(T*.03,3.))*.3+n2(q*vec2(17.,60.))*.15;
 float disc=smoothstep(.332,.326,ang);vec3 col=vec3(.115,.0030,.0030)*exp(-ang*3.1)*(.3+1.1*c);float crater=n2(d.xy*13.)*.6+n2(d.xy*31.)*.4;col=mix(col,vec3(.46,.016,.010)*(.10+1.05*crater*crater*1.5)*(1.-.55*smoothstep(.08,.33,ang)),disc);col+=vec3(.20,.006,.005)*exp(-abs(ang-.33)*22.);
 col*=1.-mix(.92,.62,disc)*smoothstep(.46,.68,c);return col*A;}
vec3 mist(vec3 d,float A){float m=max(dot(d,MOON),0.);return (vec3(.0030,.0010,.0015)+vec3(.050,.0020,.0018)*pow(m,9.)+vec3(.0085,.0006,.0008)*pow(m,2.))*A;}`;
const VS = `#version 300 es
layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec3 l;layout(location=3)in vec3 k;invariant gl_Position;uniform mat4 VP;uniform float T,O;out vec3 W,N,L;out float MM;out float A;
void main(){vec3 q=p;q.y+=k.y*O;int m=int(k.x+.5);if(m==3||m==4||m==13||m==9)q.y+=.02*sin(T*1.7)*k.y;if(m==13){q.z+=l.z*O;q.y+=.035*O*(sin(T*2.1-l.y*16.)+1.)*smoothstep(.0,.3,l.y);q.x+=.16*O*sin(T*1.1+l.y*5.)*l.y*l.y;}W=q;N=n;L=l;MM=k.x;A=k.z;gl_Position=VP*vec4(q,1.);}`;
const FS = HEAD + `in vec3 W,N,L;in float MM;in float A;out vec4 o;uniform vec3 E,Q;uniform vec2 G;uniform float T,O,F,Y,I,X;${NOISE}${SKY}
vec3 lampAt(vec3 p,vec3 n,vec3 v,vec3 at,vec3 c,vec3 base,float gloss,float pw){vec3 d=at-p;float q=dot(d,d);d/=sqrt(q);float nl=max(dot(n,d),0.),s=pow(max(dot(n,normalize(d+v)),0.),pw)*gloss;return c*(base*(nl*.85+.15)+s*nl)/(q+.35);}
void main(){int M=int(MM+.5);if(X>.5&&W.y<0.)discard;vec3 v=normalize(E-W),n=normalize(N);if(dot(n,v)<0.)n=-n;float far=length(E-W);
 float a=n3(W*2.3),b=n3(W*vec3(11.,9.,11.)),c=n3(W*31.);vec3 base,glow=vec3(0);float gloss=.12,pw=18.,bump=.25,rim=1.;vec3 s=W;
 if(M==0){float g=n3(vec3(L.x*9.,L.y*1.6,W.z));base=vec3(.44,.33,.27)*(.45+.4*a+.3*g);base*=mix(1.,.55,smoothstep(.45,.85,n3(W*vec3(9.,2.5,9.))));base*=.7+.3*smoothstep(.08,.0,abs(n2(vec2(L.x*13.,L.y*.9))-.5))*-1.+.3;gloss=.22;s=W*7.;bump=.5;}
 else if(M==1){float g=n2(vec2(L.x*1.2,L.y*26.));float grain=n2(vec2(L.x*23.,L.y*2.1));base=mix(vec3(.085,.022,.016),vec3(.20,.050,.030),grain*.7+a*.3)*(.7+.4*b);gloss=.16;s=vec3(W.x*17.,W.y*2.,W.z*17.);bump=.35;}
 else if(M==2){float t=abs(fract(L.x*3.1)-.5)*2.,row=fract(L.y*1.6);base=vec3(.052,.040,.046)*(.6+.7*a);vec3 side=normalize(cross(n,vec3(0,1,0))+1e-4);n=normalize(n+side*(fract(L.x*3.1)-.5)*1.1*step(.01,abs(L.x)));base*=.45+.75*sqrt(max(0.,1.-t*t*.8));base*=.6+.4*smoothstep(0.,.18,row);gloss=.5;pw=32.;s=W*9.;bump=.15;}
 else if(M==3){float vein=smoothstep(.05,.0,abs(n3(W*6.)-.5));base=mix(vec3(.34,.035,.038),vec3(.19,.010,.016),a)+vec3(.12,.0,.02)*vein;gloss=1.5;pw=55.;s=W*13.;bump=.55;}
 else if(M==4){float root=1.-L.y;base=mix(vec3(.86,.74,.56),vec3(.50,.29,.13),smoothstep(.35,1.,root)*.85+.22*a);base*=.72+.4*n2(vec2(L.x*40.,L.y*3.));base=mix(base,vec3(.10,.03,.015),smoothstep(.70,.80,b*.6+c*.4)*.7);base=mix(base,vec3(.25,.012,.010),smoothstep(.55,1.,root+.25*b)*.8);gloss=1.1;pw=60.;s=W*vec3(20.,3.,20.);bump=.18;}
 else if(M==5){float lid=Y*(1.-smoothstep(.965,1.,sin(T*.9+L.z*2.)*.5+.5)*.9),shape=sqrt(max(0.,1.-L.x*L.x))*lid;float in_=smoothstep(.0,.10,shape-abs(L.y));vec2 jerk=(vec2(h1(vec2(floor(T*1.7),L.z)),h1(vec2(floor(T*1.7),L.z+4.)))-.5)*.10;vec2 iris=(L.xy-G*vec2(.42,.20)-jerk)*vec2(2.1,.98);float r=length(iris*vec2(1.,.78)),fib=n2(vec2(atan(iris.y,iris.x)*9.,r*5.));
  vec3 ey=vec3(.23,.135,.095)*(.35+.65*smoothstep(1.,.1,abs(L.x)));float vein=smoothstep(.04,0.,abs(n2(L.xy*vec2(7.,13.)+L.z)-.5));ey=mix(ey,vec3(.24,.008,.005),vein*.75*smoothstep(.2,.8,abs(L.x)));float ir=smoothstep(.62,.56,r);ey=mix(ey,vec3(1.,.045+.09*fib,.012)*(1.35-1.5*r)*(.35+1.1*fib),ir);ey*=1.-smoothstep(.20,.16,r)*ir;ey*=1.-.85*smoothstep(.07,0.,abs(r-.60));ey+=vec3(1.,.75,.6)*smoothstep(.09,.04,length(iris-vec2(.17,.20)))*.8;ey*=1.-.75*smoothstep(.5,0.,shape-abs(L.y))*(1.-ir*.5);
  base=mix(vec3(.10,.018,.014),vec3(.02),in_);glow=ey*in_*1.05*Y;gloss=mix(.4,1.8,in_);pw=90.;s=W*14.;bump=.3*(1.-in_);}
 else if(M==6){float rib=.72+.28*abs(sin(L.y*26.));base=vec3(.25,.04,.02);glow=vec3(.95,.15,.030)*(.30+.70*max(dot(n,v),0.))*rib*(.8+.2*sin(T*9.+W.x)*n2(vec2(T*3.,W.x)))*I;}
 else if(M==7){float tw=.5+.5*sin((L.y*7.+L.x*TAU_));base=L.z>.99?vec3(.52,.42,.36):vec3(.34,.24,.15)*(.35+.8*tw);s=W*21.;}
 else if(M==8){base=vec3(.105,.080,.082)*(.45+.7*a)*(.7+.5*b);gloss=.45;pw=26.;s=W*6.;bump=.7;}
 else if(M==9){float w=1.-L.y;base=vec3(.16,.008,.008)*smoothstep(.0,.9,L.y);glow=vec3(1.,.055,.018)*pow(1.-w,1.3)*w*(1.1+.4*sin(T*2.1))*(O+.02)*.55*(.25+.75*pow(.5+.5*sin(L.y*44.+a*5.-T*1.2),2.));glow*=.55+.7*n3(vec3(W.xy*3.,T*.7));gloss=.9;s=W*6.;}
 else if(M==10){float ring=.5+.5*sin(L.y*21.+a*4.);base=mix(vec3(.050,.026,.026),vec3(.25,.12,.085),smoothstep(.25,1.,L.z)*.55+.15*ring);gloss=.55;pw=30.;s=vec3(W.xy*3.,L.y*17.);bump=.42;}
 else if(M==11){float ey=min(length(L.xy-vec2(.36,.02)),length(L.xy+vec2(.36,-.02)));float hole=smoothstep(.13,.22,ey)*smoothstep(.05,.10,length((L.xy-vec2(0.,-.3))*vec2(1.3,.8)));if(L.z<0.)hole=1.;float tooth=step(0.,L.z)*smoothstep(.09,.05,abs(L.y+.62))*step(abs(L.x),.42);base=vec3(.46,.34,.27)*(.4+.55*a+.2*b);base*=mix(.045,1.,hole);base*=1.-.75*tooth*smoothstep(.30,.42,abs(fract(L.x*9.)-.5));gloss=.2*hole;s=W*12.;bump=.4;}
 else if(M==12){base=vec3(.055,.028,.026)*(.6+.6*b);s=W*vec3(19.,5.,19.);bump=.6;}
 else{float bud=n3(vec3(L.x*34.,L.y*120.,3.));base=mix(vec3(.30,.040,.046),vec3(.15,.012,.018),smoothstep(.55,.0,abs(L.x))*.6+.4*a);base*=.72+.45*bud;base*=1.-.6*smoothstep(.16,.0,abs(L.x));gloss=.95;pw=36.;s=vec3(L.x*15.,L.y*60.,W.x*4.);bump=.16;}
 float n0=n3(s);n=normalize(n-bump*(vec3(n3(s+vec3(.35,0,0)),n3(s+vec3(0,.35,0)),n3(s+vec3(0,0,.35)))-n0)*1.6);
 float ao=A*mix(.45,1.,smoothstep(-.1,1.6,W.y));float back=max(dot(n,MOON),0.),edge=pow(1.-max(dot(n,v),0.),3.2);
 vec3 col=base*vec3(.040,.034,.046)*(.55+.45*n.y)*ao;                                       // almost no light from the night
 col+=base*vec3(1.25,.040,.030)*back*ao*1.5*I;                                               // the moon behind it
 col+=vec3(1.0,.036,.022)*edge*(.05+.95*smoothstep(-.1,.8,n.y-.35*n.z))*ao*.36*I*rim;       // and its line of light
 col+=base*vec3(.42,.20,.17)*max(dot(n,normalize(vec3(.35,.55,.85))),0.)*ao*.20*I;           // a weak light from your side
 col+=vec3(.42,.20,.17)*pow(max(dot(n,normalize(normalize(vec3(.35,.75,.75))+v)),0.),pw)*gloss*.16*I*ao;
 float fl=.86+.14*sin(T*11.)*sin(T*7.3);vec3 mouth=vec3(0.,2.45,2.35);
 col+=lampAt(W,n,v,mouth,vec3(2.6,.20,.075)*(O*(.85+.15*sin(T*2.1))+.03)*.95,base,gloss*.5,pw)*ao*(M==9?.2:1.);
 for(int i=0;i<2;i++)col+=lampAt(W,n,v,vec3(i==0?3.55:-3.55,3.05,3.1),vec3(1.7,.40,.11)*fl*.62*I,base,gloss*.4,pw)*ao;
 col+=lampAt(W,n,v,vec3(0.,6.8,3.1),vec3(1.3,.10,.04)*Y*.30,base,gloss*.3,pw)*ao;
 col+=base*F*vec3(1.5,.5,.42)*(.25+max(dot(n,normalize(vec3(-.5,.8,.35))),0.))*ao;col+=glow;
 float low=exp(-max(W.y,0.)*.95),mv=n3(vec3(W.xz*.35+vec2(T*.13,-T*.05),W.y*.8-T*.06));float f=1.-exp(-far*(.010+.050*low*mv)-max(0.,far-12.)*.012);
 col=mix(col,mist(-v,I)*(1.+.8*low*mv),clamp(f,0.,1.));o=vec4(col,1.);}`.replace('TAU_', '6.2832');
const FULL = '#version 300 es\nlayout(location=0)in vec2 a;out vec2 q;void main(){q=a;gl_Position=vec4(a,.99999,1.);}';
const FSKY = HEAD + `in vec2 q;out vec4 o;uniform vec3 R,U,D;uniform vec2 S;uniform float T,I,F;${NOISE}${SKY}void main(){vec3 d=normalize(D+R*q.x*S.x+U*q.y*S.y);vec3 c=sky(d,T,I);c+=vec3(.5,.06,.05)*F*exp(-abs(d.x)*2.);c=mix(c,mist(d,I)*1.25,exp(-max(d.y,0.)*13.));o=vec4(c,1.);}`;
const VWATER = '#version 300 es\nlayout(location=0)in vec2 a;uniform mat4 VP;out vec3 W;void main(){W=vec3(a.x*70.,0.,a.y*70.);gl_Position=VP*vec4(W,1.);}';
const FWATER = HEAD + `in vec3 W;out vec4 o;uniform sampler2D D;uniform vec3 E;uniform vec2 R;uniform vec4 H;uniform float T,I,O;${NOISE}${SKY}
float wave(vec2 p){float w=n2(p*1.1+vec2(T*.16,T*.07))*.6+n2(p*2.7-vec2(T*.12,-T*.2))*.28+n2(p*7.+T*.3)*.09;float r=length(p-H.xy);w+=sin(r*8.-H.z*9.)*exp(-abs(r-H.z*1.15)*1.5)*H.w*.55;float s=length(p-vec2(0.,5.6));w+=sin(s*6.5-T*2.6)*.05*exp(-s*.35);return w;}
void main(){vec3 v=E-W;float far=length(v);v/=far;float e=.03;float w=wave(W.xz);vec2 g=vec2(wave(W.xz+vec2(e,0.))-w,wave(W.xz+vec2(0.,e))-w)/e;g*=.085/(1.+far*.05);vec3 n=normalize(vec3(-g.x,1.,-g.y));
 vec2 u=gl_FragCoord.xy/R+vec2(g.x,abs(g.y)*-1.)*vec2(.42,.62);u=clamp(u,.002,.998);vec3 m=texture(D,u).rgb;float k=.03+.97*pow(1.-max(dot(n,v),0.),4.);
 vec3 c=mix(vec3(.0035,.0012,.0018),m,clamp(k*1.1+.22,0.,1.)*.95);c+=vec3(.9,.045,.03)*pow(max(dot(reflect(-v,n),MOON),0.),70.)*.35*I;
 float mv=n2(W.xz*.42+vec2(T*.11,-T*.05))*.6+n2(W.xz*1.1-vec2(T*.09,0.))*.4;float f=1.-exp(-far*.010-max(0.,far-6.)*.030*smoothstep(.35,.8,mv));c=mix(c,mist(vec3(-v.x,abs(v.y)*.3,-v.z),I)*1.5,clamp(f,0.,.9));o=vec4(c,1.);}`;
const VDOT = '#version 300 es\nlayout(location=0)in vec4 a;uniform mat4 VP;uniform float T,Z;out float k;void main(){float f=fract(a.w+T*(.018+.03*fract(a.w*7.)));vec3 p=vec3(a.x+sin(T*.5+a.w*40.)*.5,f*11.,a.z+cos(T*.4+a.w*30.)*.4);gl_Position=VP*vec4(p,1.);k=smoothstep(0.,.15,f)*smoothstep(1.,.6,f)*(.4+.6*fract(a.w*13.));gl_PointSize=clamp(Z*(.016+.03*fract(a.w*17.))/gl_Position.w,1.,Z*.012);}';
const FDOT = HEAD + 'in float k;out vec4 o;uniform float I;void main(){float d=length(gl_PointCoord-.5)*2.;o=vec4(vec3(1.,.13,.035)*k*I*.42*smoothstep(1.,.1,d),0.);}';
const FBLUR = HEAD + 'in vec2 q;out vec4 o;uniform sampler2D D;uniform vec2 S;uniform float C;void main(){vec2 u=q*.5+.5;vec3 c=texture(D,u).rgb*.227;for(int i=1;i<5;i++){float w=i==1?.1946:i==2?.1216:i==3?.0541:.0162;c+=(texture(D,u+S*float(i)*1.35).rgb+texture(D,u-S*float(i)*1.35).rgb)*w;}if(C>.5)c=max(c-.16,0.);o=vec4(c,1.);}';
const FEND = HEAD + `in vec2 q;out vec4 o;uniform sampler2D D,G1,G2;uniform float T,K,V,Z;uniform vec2 R;${NOISE}float li(vec3 c){return sqrt(dot(c,vec3(.5,.35,.15)));}
// steps along an edge become a soft line
vec3 soft(vec2 u){vec2 e=1./R;vec3 m=texture(D,u).rgb;float M=li(m),a=li(texture(D,u+e*vec2(-1,-1)).rgb),b=li(texture(D,u+e*vec2(1,-1)).rgb),c=li(texture(D,u+e*vec2(-1,1)).rgb),d=li(texture(D,u+e*vec2(1,1)).rgb);float lo=min(M,min(min(a,b),min(c,d))),hi=max(M,max(max(a,b),max(c,d)));if(hi-lo<max(.018,hi*.09))return m;
 vec2 w=vec2((c+d)-(a+b),(a+c)-(b+d));w=clamp(w/(min(abs(w.x),abs(w.y))+max((a+b+c+d)*.03,.004)),-8.,8.)*e;vec3 A=.5*(texture(D,u+w*(-1./6.)).rgb+texture(D,u+w/6.).rgb),B=A*.5+.25*(texture(D,u-w*.5).rgb+texture(D,u+w*.5).rgb);float l=li(B);return l<lo||l>hi?A:B;}
void main(){vec2 u=q*.5+.5,d=q*(.0012+.010*V)*dot(q,q);u=(u-.5)*(1.-Z)+.5;vec3 c=soft(u);c.r+=texture(D,u+d).r-texture(D,u).r;vec3 g=texture(G1,u).rgb*.40+texture(G2,u).rgb*.42;c+=g*.62;c*=1.-.62*smoothstep(.45,1.45,length(q*vec2(.92,1.)));c*=1.42;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=pow(clamp(c,0.,1.),vec3(1./2.2));c+=(h1(gl_FragCoord.xy+fract(T)*91.)-.5)*.035*(.35+c);c=mix(vec3(.008,0.,.002),c,K);o=vec4(c,1.);}`;

// ---- the graphics card
function program(v, f) { const p = gl.createProgram(); p.parts = [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].map(([t, s]) => { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h); return h; }); gl.linkProgram(p); return p; }
const raw = { solid: program(VS, FS), depth: program(VS, HEAD + 'out vec4 o;void main(){o=vec4(0);}'), sky: program(FULL, FSKY), water: program(VWATER, FWATER), dot: program(VDOT, FDOT), blur: program(FULL, FBLUR), end: program(FULL, FEND) }, P = {};
async function ready() { const x = gl.getExtension('KHR_parallel_shader_compile'); while (x && !Object.values(raw).every(p => gl.getProgramParameter(p, x.COMPLETION_STATUS_KHR))) await new Promise(r => setTimeout(r, 10));
  for (const [k, p] of Object.entries(raw)) { if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(k + ' ' + p.parts.map(h => gl.getShaderInfoLog(h)).join('') + gl.getProgramInfoLog(p)); const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); } P[k] = { p, u }; if (u.NO) { gl.useProgram(p); gl.uniform1i(u.NO, 7); } } }
const buffer = (d, t = gl.ARRAY_BUFFER) => { const b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, d, gl.STATIC_DRAW); return b; };
const solid = gl.createVertexArray(); gl.bindVertexArray(solid); buffer(new Float32Array(vert)); [[3, 0], [3, 12], [3, 24], [3, 36]].forEach(([n, o], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 48, o); }); buffer(new Uint32Array(tri), gl.ELEMENT_ARRAY_BUFFER); const many = tri.length; vert.length = tri.length = 0;
const flat = gl.createVertexArray(); gl.bindVertexArray(flat); buffer(new Float32Array([-1, -1, 3, -1, -1, 3])); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
const plane = gl.createVertexArray(); gl.bindVertexArray(plane); buffer(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1])); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
const DOTS = 420, dots = gl.createVertexArray(); gl.bindVertexArray(dots); buffer(Float32Array.from({ length: DOTS * 4 }, (_, i) => i % 4 === 0 ? (Math.random() - .5) * 20 : i % 4 === 2 ? Math.random() * 24 - 1 : Math.random())); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
const HALF = !!gl.getExtension('EXT_color_buffer_float'), FMT = HALF ? [gl.R11F_G11F_B10F, gl.UNSIGNED_INT_10F_11F_11F_REV, gl.RGB] : [gl.RGBA8, gl.UNSIGNED_BYTE, gl.RGBA];
const cloud = gl.createTexture(); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_3D, cloud); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage3D(gl.TEXTURE_3D, 0, gl.R16F, 32, 32, 32, 0, gl.RED, gl.FLOAT, Float32Array.from({ length: 32768 }, () => Math.random())); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_3D, k, v); gl.activeTexture(gl.TEXTURE0);
let vw, vh, rt = {}, scale = 1;
function target(w, h, depth) { const f = gl.createFramebuffer(), o = { f, w, h, all: [] }; gl.bindFramebuffer(gl.FRAMEBUFFER, f);
  o.t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, o.t); gl.texImage2D(gl.TEXTURE_2D, 0, FMT[0], w, h, 0, FMT[2], FMT[1], null); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, o.t, 0);
  if (depth) { const d = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d); o.all.push(d); } return o; }
function size() { vw = max(1, pane.w); vh = max(1, pane.h); const d = pane.d * scale, w = Math.round(vw * d), h = Math.round(vh * d); cv.width = w; cv.height = h;
  for (const o of Object.values(rt)) { gl.deleteFramebuffer(o.f); if (o.t) gl.deleteTexture(o.t); o.all.forEach(r => gl.deleteRenderbuffer(r)); }
  const q = (n, m) => max(2, Math.round(n / m)); rt = { draw: target(w, h, true), mirror: target(q(w, 2), q(h, 2), true), a: target(q(w, 4), q(h, 4)), b: target(q(w, 4), q(h, 4)), c: target(q(w, 12), q(h, 12)), d: target(q(w, 12), q(h, 12)) }; }

// ---- the way there
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = hypot(...a); return a.map(v => v / l); }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
let t = calm ? 13 : 0, last = 0, T = 0, inside = 0, taken = false, slow = 0, good = 0, back = 0; const frames = [], aim = [0, 0], look = [0, 0];
let going = false, said = '';
function frame(now) {
  const raw = now - last, dt = min(.12, raw / 1000 || .016); last = now; if (!calm) { t += dt; T += dt; } if (taken) inside = min(1, inside + dt / (calm ? .5 : 2.3));
  for (const i of [0, 1]) look[i] += (aim[i] - look[i]) * (1 - Math.exp(-dt * 2.6));
  const asp = vw / vh, tall = ease(1.25, .55, asp), way = ease(.6, 10.5, t), go = 1 - pow(1 - way, 1.5), dive = inside * inside * inside, breath = calm ? 0 : 1;
  const eye = [mix(sin(t * .33) * .35 * (1 - way), 0, dive) + look[0] * 1.5 * (1 - dive), mix(mix(.95, mix(1.3, 1.7, tall), go) + sin(T * .55) * .05 * breath - look[1] * .5, 2.42, ease(0, .55, inside)), mix(mix(33, mix(20.4, 27, tall), go), 1.7, dive)], at = [look[0] * .5 * (1 - dive), mix(mix(2.6, mix(6.1, 5.4, tall), ease(1.5, 9.5, t)), 2.42, ease(0, .5, inside)), 0];
  const fov = mix(.86, 1.02, tall) + .5 * dive, z = unit([eye[0] - at[0], eye[1] - at[1], eye[2] - at[2]]), x = unit(cross([sin(T * .4) * .008 * breath, 1, 0], z)), y = cross(z, x), f = 1 / Math.tan(fov / 2), n = .08, fr = 90;
  const view = [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1], proj = [f / asp, 0, 0, 0, 0, f, 0, 0, 0, 0, (fr + n) / (n - fr), -1, 0, 0, 2 * fr * n / (n - fr), 0], VP = mul(proj, view), flip = mul(VP, [1, 0, 0, 0, 0, -1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  const lit = ease(1.1, 6.5, t), eyes = ease(8.1, 8.7, t), jaw = ease(9.6, 11.6, t) * (.86 + .06 * sin(T * 1.3) * breath) + inside * .55, flash = calm ? 0 : Math.exp(-pow((t - 8.35) * 5, 2)) * .55 + Math.exp(-pow((t - 8.62) * 9, 2)) * .4, drip = max(0, t - .7), dark = 1 - ease(.72, .97, inside);
  const signs = { named: t > 9.2 && !taken, ask: t > 12 && !taken }, key = signs.named + ' ' + signs.ask; if (key !== said) { said = key; tell(signs); }
  const draw = (vp, w, h, mirror) => {
    gl.viewport(0, 0, w, h); gl.clear(gl.DEPTH_BUFFER_BIT); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); let u = P.solid.u; gl.useProgram(P.solid.p); gl.uniformMatrix4fv(u.VP, false, vp); gl.uniform3f(u.E, eye[0], mirror ? -eye[1] : eye[1], eye[2]); gl.uniform2f(u.G, look[0], -look[1]); gl.uniform1f(u.T, T); gl.uniform1f(u.O, jaw); gl.uniform1f(u.F, flash); gl.uniform1f(u.Y, eyes); gl.uniform1f(u.I, lit); gl.uniform1f(u.X, mirror ? 1 : 0); gl.bindVertexArray(solid); if (!mirror) { gl.useProgram(P.depth.p); const d = P.depth.u; gl.uniformMatrix4fv(d.VP, false, vp); gl.uniform1f(d.T, T); gl.uniform1f(d.O, jaw); gl.colorMask(false, false, false, false); gl.drawElements(gl.TRIANGLES, many, gl.UNSIGNED_INT, 0); gl.colorMask(true, true, true, true); gl.useProgram(P.solid.p); } gl.drawElements(gl.TRIANGLES, many, gl.UNSIGNED_INT, 0);
    u = P.sky.u; gl.useProgram(P.sky.p); gl.bindVertexArray(flat); const m = mirror ? -1 : 1; gl.uniform3f(u.R, ...x.map((v, i) => i === 1 ? v * m : v)); gl.uniform3f(u.U, ...y.map((v, i) => i === 1 ? v * m : v)); gl.uniform3f(u.D, ...z.map((v, i) => i === 1 ? -v * m : -v)); gl.uniform2f(u.S, asp / f, 1 / f); gl.uniform1f(u.T, T); gl.uniform1f(u.I, lit); gl.uniform1f(u.F, flash); gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  gl.bindFramebuffer(gl.FRAMEBUFFER, rt.mirror.f); draw(flip, rt.mirror.w, rt.mirror.h, true);
  const { w, h } = rt.draw; gl.bindFramebuffer(gl.FRAMEBUFFER, rt.draw.f); draw(VP, w, h, false);
  let u = P.water.u; gl.useProgram(P.water.p); gl.bindVertexArray(plane); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, rt.mirror.t); gl.uniform1i(u.D, 0); gl.uniformMatrix4fv(u.VP, false, VP); gl.uniform3f(u.E, ...eye); gl.uniform2f(u.R, w, h); gl.uniform4f(u.H, 0, 22, drip * 1.6, Math.exp(-drip * .55) * (drip > 0 ? 1 : 0)); gl.uniform1f(u.T, T); gl.uniform1f(u.I, max(lit, .22 * Math.exp(-pow(drip - .8, 2)))); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  u = P.dot.u; gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); gl.useProgram(P.dot.p); gl.bindVertexArray(dots); gl.uniformMatrix4fv(u.VP, false, VP); gl.uniform1f(u.T, T); gl.uniform1f(u.Z, h); gl.uniform1f(u.I, lit); gl.drawArrays(gl.POINTS, 0, DOTS); gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
  gl.bindVertexArray(flat); u = P.blur.u; gl.useProgram(P.blur.p); gl.uniform1i(u.D, 0); const blur = (from, to, dx, dy, cut) => { gl.bindFramebuffer(gl.FRAMEBUFFER, to.f); gl.viewport(0, 0, to.w, to.h); gl.bindTexture(gl.TEXTURE_2D, from.t); gl.uniform2f(u.S, dx / to.w, dy / to.h); gl.uniform1f(u.C, cut ? 1 : 0); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  blur(rt.draw, rt.b, 1, 0, true); blur(rt.b, rt.a, 0, 1); blur(rt.a, rt.d, 1, 0); blur(rt.d, rt.c, 0, 1);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height); u = P.end.u; gl.useProgram(P.end.p); [[rt.draw, u.D], [rt.a, u.G1], [rt.c, u.G2]].forEach(([o, k], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, o.t); gl.uniform1i(k, i); }); gl.activeTexture(gl.TEXTURE0); gl.uniform1f(u.T, T); gl.uniform1f(u.K, ease(0, .9, calm ? 1 : t) * dark); gl.uniform1f(u.V, inside + flash); gl.uniform1f(u.Z, flash * .012); gl.uniform2f(u.R, w, h); gl.drawArrays(gl.TRIANGLES, 0, 3);
  // only a computer that stays slow for several seconds gets a smaller picture. When it has time again, the full picture comes back
  if (raw < 400) { frames.push(raw); if (frames.length === 50) { const mid = frames.sort((a, b) => a - b)[25]; frames.length = 0; slow = mid > 36 ? slow + 1 : 0; if (slow > 2 && scale > .6) { scale = max(.6, scale * .85); slow = 0; size(); } good = mid < 20 && scale < 1 ? good + 1 : 0; if (good > 4 && back < 3) { scale = 1; good = 0; back++; size(); } } } else frames.length = 0;
  if (inside === 1) { going = false; tell({ through: true }); }
  if (going) requestAnimationFrame(frame);
}
// one picture is drawn at once, still black: the graphics card finishes its preparations before anybody looks
ready().then(() => { size(); gl.depthFunc(gl.LEQUAL); frame(0); t = calm ? 13 : 0; T = 0; frames.length = 0; gl.finish(); tell({ ready: true }); }).catch(e => tell({ failed: String(e) }));
return m => {
  if (m.start && !going) { going = true; requestAnimationFrame(n => { last = n; frame(n); }); }
  if (m.aim) { aim[0] = m.aim[0]; aim[1] = m.aim[1]; } if (m.enter) taken = true; if (m.stop) going = false;
  if (m.box) { pane = m.box; if (vw) size(); }
};
}
if (typeof document === 'undefined') { let to; onmessage = ({ data: m }) => { if (m.canvas) to = shrine3d(m.canvas, m.calm, m.box, x => postMessage(x)); else to?.(m); }; }
