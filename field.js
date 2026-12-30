// Thousands of points of light. The black hole takes them in and lets them out again as a picture of the next project.
const Field = (() => {
const N = innerWidth < 800 ? 8000 : 16000, TAU = 6.2832;
const px = new Float32Array(N), py = new Float32Array(N), vx = new Float32Array(N), vy = new Float32Array(N), luck = new Float32Array(N), buf = new Float32Array(N * 5), o = new Float32Array(5);
for (let i = 0; i < N; i++) { const a = Math.random() * TAU, r = .5 + Math.random(); px[i] = Math.cos(a) * r; py[i] = Math.sin(a) * r; luck[i] = Math.random(); }
let shape = null, wanted = '', since = 9, cx = 0, cy = 0, sc = .4, goal = [0, 0, .4], level = 0, want = 1, clock = 0, prog, vao, vbo;

const VS = `#version 300 es
in vec4 a;in float b;uniform float K,U,B;uniform vec2 X;out float l,t;void main(){l=a.w*(1.-smoothstep(B-.1,B,distance(a.xy,X)));t=b;gl_Position=vec4(a.x/K*2.,a.y*2.,0.,1.);gl_PointSize=max(1.,a.z*U);}`;
const FS = `#version 300 es
precision highp float;in float l,t;out vec4 o;void main(){float d=length(gl_PointCoord-.5)*2.;float k=smoothstep(1.,.15,d);
vec3 c=mix(vec3(1.),vec3(.56,.80,1.),smoothstep(0.,.5,t));c=mix(c,vec3(.13,.50,1.),smoothstep(.5,1.,t));c=mix(c,vec3(1.,.16,.12),smoothstep(1.,1.5,t));o=vec4(c*k*l,0.);}`;

// a picture is a list of points: x, y, z, colour (0 white, 0.5 pale blue, 1 blue, 1.5 red), light
const points = list => { const d = new Float32Array(list.length * 5); list.forEach((p, i) => d.set(p, i * 5)); return { d, n: list.length }; };
const ball = r => { const a = Math.random() * TAU, z = Math.random() * 2 - 1, s = Math.sqrt(1 - z * z) * r; return [Math.cos(a) * s, Math.sin(a) * s, z * r]; };
// a file that does not arrive is asked for again, three times
async function load(u, kind) {
  for (let wait = 400; ; wait *= 3) try { const r = await fetch(u); if (!r.ok) throw Error(u); return await r[kind](); } catch (e) { if (wait > 4000) throw e; await new Promise(r => setTimeout(r, wait)); }
}
const json = u => load(u, 'json');
function ink(w, h, draw, many = 9000) { // draws something and picks points from the bright parts
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); draw(g);
  const p = g.getImageData(0, 0, w, h).data, lit = [], list = [];
  for (let i = 0; i < w * h; i++) { const v = Math.max(p[i * 4], p[i * 4 + 1], p[i * 4 + 2]) * p[i * 4 + 3] / 65025; if (v > .25) lit.push(i); }
  for (let k = 0; k < many && lit.length; k++) {
    const i = lit[Math.random() * lit.length | 0], r = p[i * 4], b = p[i * 4 + 2];
    list.push([((i % w) + Math.random()) / w * 2 - 1, (h / 2 - (i / w | 0) - Math.random()) / w * 2, (Math.random() - .5) * .16, b < 20 ? r / 100 : r - b > 40 ? 1.5 : .2 + Math.max(0, b - r) / 300, .55]);
  }
  return points(list);
}
const letter = name => ink(500, 500, g => { g.fillStyle = '#fff'; g.font = '800 430px Anybody,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(name[0], 250, 270); });
const makers = {
  // every knot is a page of the index, every line joins two pages about the same thing
  atlas: async () => {
    const pages = await json('atlas/map.json'), list = [], z = pages.map(() => (Math.random() - .5) * .9);
    pages.forEach((p, i) => { const many = 10 + p.l.length * 2; for (let k = 0; k < many; k++) { const [a, b, c] = ball(.012 + p.l.length * .0012); list.push([p.x + a, p.y + b, z[i] + c, i % 3 ? .55 : .1, 1]); } });
    while (list.length < 15000) { const i = Math.random() * pages.length | 0, l = pages[i].l, j = l[Math.random() * l.length | 0]; if (j === undefined) continue; const t = Math.random(); list.push([pages[i].x + (pages[j].x - pages[i].x) * t, pages[i].y + (pages[j].y - pages[i].y) * t, z[i] + (z[j] - z[i]) * t, .85, .26]); }
    return points(list);
  },
  // a project and its branches. The red ones are taken and stop. The bright one is yours: it comes back into the main line
  branch: () => {
    const list = [], ways = [], ease = k => k * k * (3 - 2 * k), base = -.12;
    const way = (from, to, y, back, z, tone, light, knots) => ways.push({ from, to, y, back, z, tone, light, knots });
    way(-1, 1, 0, 0, 0, .5, .5, [-.9, -.68, -.42, -.12, .2, .46, .72, .94]); way(-.68, .72, .52, .3, .22, 1, .95, [-.3, -.04, .22]);
    way(-.42, .5, -.34, 0, -.25, 1.5, .4, [-.08, .2, .5]); way(-.12, .86, -.6, 0, -.42, 1.5, .34, [.3, .58, .86]); way(-.9, -.1, .26, 0, -.3, 1.5, .34, [-.56, -.32, -.1]);
    const bend = .3, high = (w, x) => w.y * ease(Math.min(1, (x - w.from) / bend)) * (w.back ? ease(Math.min(1, (w.to - x) / w.back)) : 1), deep = (w, x) => w.z * (w.y ? high(w, x) / w.y : 0);
    ways.forEach((w, i) => {
      for (let k = i === 1 ? 3600 : i ? 1100 : 2600; k; k--) { const x = w.from + Math.random() * (w.to - w.from), [a, b, c] = ball(i === 1 ? .012 : .008); list.push([x + a, base + high(w, x) + b, deep(w, x) + c, w.tone, w.light]); }
      for (const x of w.knots) for (let k = i === 1 ? 620 : 300; k; k--) { const [a, b, c] = ball(i === 1 ? .046 : .034); list.push([x + a, base + high(w, x) + b, deep(w, x) + c, i === 1 ? .1 : w.tone, i > 1 ? .55 : .9]); }
    });
    for (let i = list.length - 1; i; i--) { const j = Math.random() * (i + 1) | 0; [list[i], list[j]] = [list[j], list[i]]; } // a phone only shows the first half of them
    const mine = list.map((p, i) => i).filter(i => list[i][3] === 1 || list[i][3] === .1), s = points(list), on = new Uint8Array(s.n); for (const i of mine) on[i] = 1;
    s.live = j => { if (!on[j]) return; const h = -.8 + clock * .42 % 2.3, k = Math.exp(-(((o[0] - h) * 6) ** 2)); o[4] *= .62 + k * 1.5; };
    return s;
  },
  // the log of a database: one block for every command. Rewinding takes the newest ones out again
  redis: () => {
    const list = [], blocks = 150;
    for (let i = 0; i < 15000; i++) { const b = Math.random() * blocks | 0, f = (b + .08 + Math.random() * .7) / blocks, a = 1.6 - f * TAU * 4.2, r = .2 + f * .8 + (Math.random() - .5) * .085; list.push([Math.cos(a) * r, Math.sin(a) * r, (f - .5) * .9, b % 7 === 0 ? 0 : b % 3 ? .55 : .95, .42 + (b % 7 === 0) * .5]); }
    const s = points(list), d = s.d, age = new Float32Array(s.n); for (let i = 0; i < s.n; i++) age[i] = d[i * 5 + 2] / .9 + .5;
    s.live = j => { const c = clock % 9, head = c < 6 ? .42 + c / 6 * .6 : c < 7.6 ? 1.02 - (c - 6) / 1.6 * .6 : .42, late = age[j] - head;
      if (late > 0) { const k = 1 + Math.min(.5, late) * .5; o[0] *= k; o[1] *= k; o[3] = 1.5; o[4] *= .3; } else if (late > -.02) { o[3] = 0; o[4] = 1.4; } };
    return s;
  },
  // two programs and a pipe
  shell: async () => {
    await Promise.race([document.fonts.load('600 100px "Cascadia Mono"', 'ls|$'), new Promise(r => setTimeout(r, 1500))]);
    const s = ink(1000, 420, g => { g.font = '600 178px "Cascadia Mono",Consolas,monospace'; g.textBaseline = 'middle'; const w = g.measureText('0').width; let x = 8; for (const [t, tone] of [['$ ', 100], ['ls ', 5], ['| ', 140], ['wc', 50]]) { g.fillStyle = `rgb(${tone},255,0)`; g.fillText(t, x, 210); x += w * t.length; } g.fillStyle = 'rgb(200,255,0)'; g.fillRect(x + 10, 132, w * .82, 150); }, 13000);
    s.live = () => { if (o[3] > 1.9) { o[3] = .1; o[4] *= clock % 1.1 < .62 ? 1 : .06; } };
    return s;
  },
  // two real recordings: the speaker above, our model below
  voices: async () => {
    const v = await voices('money'), s = points([]), last = 14.7; s.n = v.n; s.d = new Float32Array(v.n * 5);
    for (let i = 0; i < v.n; i++) { const en = v.lang[i]; s.d.set([v.t[i] / last * 2 - 1, en ? -.05 - v.f[i] * .62 : .05 + v.f[i] * .62, (Math.random() - .5) * .2, en ? 1 : 1.5, .22 + v.e[i] * .75], i * 5); }
    s.live = () => { const h = (clock * .16 % 1.25) * 2 - 1.1, k = Math.exp(-(((o[0] - h) * 7) ** 2)); o[4] *= .75 + k * 1.6; };
    return s;
  },
  // the outlines of six cells that lie on top of each other, from a real test picture. They come apart when you look from the side
  cells: async () => {
    const cells = await json('cells.json'), list = [], tone = [.28, .5, .78, .4, 1, 1.2, 1.5, 0];
    cells.forEach((c, k) => c.forEach(([x, y]) => { for (let j = 0; j < 2; j++) list.push([(x + (Math.random() - .5) * .012) * .88, (y + (Math.random() - .5) * .012) * .88, k === 7 ? 0 : (k - 3) * .19, tone[k], k === 7 ? .9 : .6]); }));
    const s = points(list); s.live = () => { o[2] *= .55 + .45 * Math.sin(clock * .6); }; return s;
  },
};
const heard = {};
function voices(key) { // the sound of one recording: moment, pitch, loudness, language
  return heard[key] ??= load(`translation/${key}.bin`, 'arrayBuffer').then(b => {
    const r = new Uint16Array(b), n = r.length / 3, v = { n, t: new Float32Array(n), f: new Float32Array(n), e: new Float32Array(n), lang: new Uint8Array(n) };
    for (let i = 0; i < n; i++) { v.t[i] = r[i * 3] / 2000; v.f[i] = r[i * 3 + 1] / 65535; v.e[i] = r[i * 3 + 2] / 65535; v.lang[i] = r[i * 3 + 2] & 1; }
    return v;
  }).catch(e => { delete heard[key]; throw e; });
}
const ready = {};
function picture(p) {
  const key = p.picture || p.name;
  return ready[key] ??= (async () => {
    if (makers[p.picture]) return makers[p.picture]();
    if (!p.picture) return letter(p.name);
    const im = new Image(); im.src = p.picture; await im.decode(); const h = Math.round(700 * im.height / im.width); return ink(700, h, g => g.drawImage(im, 0, 0, 700, h), 14000);
  })().catch(() => { delete ready[key]; return letter(p.name); }); // the first letter stands in, and the next visit tries again
}
function show(p) { const key = wanted = p.picture || p.name; want = 1; if (since > .3) since = 0; picture(p).then(s => { if (wanted === key) shape = s; }); }
function play(s) { wanted = 'own'; want = 1; shape = s; since = .3; }       // a page brings its own points
function rest() { wanted = 'rest'; want = 0; }                              // the light goes out

function step(dt) {
  dt = Math.min(dt, .033); clock += calm ? 0 : dt; since += calm ? 9 : dt; level += (want - level) * (1 - Math.exp(-dt * 5));
  if (!shape || (level < .004 && !want)) return;
  const ease = 1 - Math.exp(-dt * 6); cx += (goal[0] - cx) * ease; cy += (goal[1] - cy) * ease; sc += (goal[2] - sc) * ease;
  const { d, n, live, own, now } = shape, m = mouse.seen && !own ? 1 : 0;
  const yaw = own ? 0 : .42 * Math.sin(clock * .33) + (m ? (mq[0] - cx) * .55 : 0), tip = own ? 0 : m ? (mq[1] - cy) * -.4 : 0, c = Math.cos(yaw), s = Math.sin(yaw), ct = Math.cos(tip), st = Math.sin(tip);
  for (let i = 0; i < N; i++) {
    let tx, ty, size = 2.4, light, tone = 1;
    if (!now && since < .26 + luck[i] * .3) { const a = i * 2.4 + clock * 9, r = .012 + .05 * luck[(i * 7) % N]; tx = cx + Math.cos(a) * r; ty = cy + Math.sin(a) * r; light = .22; }
    else {
      const j = i % n, k = j * 5; o[0] = d[k]; o[1] = d[k + 1]; o[2] = d[k + 2]; o[3] = d[k + 3]; o[4] = d[k + 4]; if (live) live(j, i);
      light = o[4]; tone = o[3];
      if (own) { tx = o[0]; ty = o[1]; size = o[2]; }
      else { const X = o[0] * c + o[2] * s, z = o[2] * c - o[0] * s, Y = o[1] * ct - z * st, Z = z * ct + o[1] * st, q = 1 / (1 + Z * .3); tx = cx + X * q * sc; ty = cy + Y * q * sc; size = 2.5 * q * q; light *= .55 + .45 * q; }
      if (i >= n) light *= .6;
    }
    if (calm || now || (own && since > 1.1)) { px[i] = tx; py[i] = ty; vx[i] = vy[i] = 0; }
    else {
      let ax = (tx - px[i]) * 62 - vx[i] * 11, ay = (ty - py[i]) * 62 - vy[i] * 11;
      if (m) { const dx = px[i] - mq[0], dy = py[i] - mq[1], r = dx * dx + dy * dy; if (r < .02) { const f = (1 - r / .02) * .055 / (r + .0035); ax += (dx - dy * 1.4) * f; ay += (dy + dx * 1.4) * f; } } // the cursor stirs the light
      vx[i] += ax * dt; vy[i] += ay * dt; px[i] += vx[i] * dt; py[i] += vy[i] * dt;
    }
    const b = i * 5; buf[b] = px[i]; buf[b + 1] = py[i]; buf[b + 2] = size; buf[b + 3] = light * level; buf[b + 4] = tone;
  }
}
function draw(z) {
  if (!shape || level < .004) return;
  if (!prog) {
    prog = make(VS, FS); gl.bindAttribLocation(prog.p, 1, 'b'); gl.linkProgram(prog.p); prog.u = { K: gl.getUniformLocation(prog.p, 'K'), U: gl.getUniformLocation(prog.p, 'U'), B: gl.getUniformLocation(prog.p, 'B'), X: gl.getUniformLocation(prog.p, 'X'), a: gl.getAttribLocation(prog.p, 'a'), b: gl.getAttribLocation(prog.p, 'b') };
    vao = gl.createVertexArray(); gl.bindVertexArray(vao); vbo = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bufferData(gl.ARRAY_BUFFER, buf.byteLength, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(prog.u.a); gl.vertexAttribPointer(prog.u.a, 4, gl.FLOAT, false, 20, 0); gl.enableVertexAttribArray(prog.u.b); gl.vertexAttribPointer(prog.u.b, 1, gl.FLOAT, false, 20, 16);
  }
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(prog.p); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bufferSubData(gl.ARRAY_BUFFER, 0, buf);
  gl.uniform1f(prog.u.K, asp); gl.uniform1f(prog.u.U, cv.height / 720); gl.uniform2f(prog.u.X, ...shot); gl.uniform1f(prog.u.B, Dust.on || blast === FULL ? 99 : blast); // the light is only inside the dark circle, also while it opens and closes
  gl.drawArrays(gl.POINTS, 0, N);
}
return { many: N, glow: v => { if (wanted !== 'rest') want = Math.max(0, Math.min(1, v)); }, show, play, rest, step, draw, voices, picture, o, at: (x, y, s) => { goal = [x, y, s]; }, get busy() { return want > 0 || level > .004; }, get spot() { return [cx, cy, level]; } };
})();
