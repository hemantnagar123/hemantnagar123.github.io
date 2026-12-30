// The black hole on a page: at the top of About and in the footer. The first pass is the one from the opening page,
// the second one adds stars and bends their light.
//   place(width, height)   says where it hangs and how big it is: { x, y, size }, in pixels
//   charge, grow, wave, flash   can be changed at any time. The footer uses them when a message falls in
const Hole = (() => {
const SKY = `#version 300 es
precision highp float;out vec4 o;uniform vec2 R,H;uniform float T,S,K,A,W,F;uniform sampler2D D;${NOISE}
void main(){vec2 q=(gl_FragCoord.xy-.5*R)/R.y,d=q-H;float far=length(d),wave=exp(-pow((far-W)*8.,2.))*step(.001,W);d-=d/(far+1e-4)*wave*.06;float e=.128*S;vec2 s=q-d*e*e/(dot(d,d)+e*e*.06);vec3 col=vec3(0);
 mat2 z2=mat2(.8,.6,-.6,.8);vec2 w=z2*s*1.7+3.;w+=.5*vec2(n2(w*1.3),n2(w.yx*1.3+7.));float haze=n2(w)*.5+n2(z2*w*2.1)*.3+n2(z2*z2*w*4.3+T*.02)*.2;haze=smoothstep(.3,.95,haze)*exp(-dot(d,d)*2.6);col+=vec3(.15,.075,.46)*haze*K;
 for(int i=0;i<2;i++){vec2 g=s*(i==0?46.:23.)+float(i)*7.3,id=floor(g),f=fract(g)-.5;float z=h(id);if(z>.87){vec2 of=(vec2(h(id+3.),h(id+9.))-.5)*.7;float tw=.6+.4*sin(T*1.7+z*90.);col+=vec3(.75,.78,1.)*tw*(z-.87)*6.*smoothstep(.085+.015*float(i),0.,length(f-of));}}
 vec2 hu=vec2(d.x/S/A,d.y/S)+.5;vec4 bh=vec4(0);if(hu.x>0.&&hu.x<1.&&hu.y>0.&&hu.y<1.){vec2 px=.75/vec2(textureSize(D,0));for(int i=0;i<4;i++)bh+=.25*texture(D,hu+px*vec2(i<2?-1.:1.,i%2==0?-1.:1.));}bh.rgb*=K*K;
 col=col*(1.-bh.a)+bh.rgb;vec3 glow=vec3(0);for(int i=0;i<24;i++){float r=sqrt((float(i)+.5)/24.),k=float(i)*2.39996;glow+=textureLod(D,clamp(hu+vec2(cos(k)/A,sin(k))*r*.24,0.,1.),4.+log2(float(textureSize(D,0).y)/460.)).rgb*(1.15-r);}vec2 hv=clamp(hu,0.,1.);
 col+=glow/24.*.95*smoothstep(.3,0.,length(hu-hv))*mix(.3,1.,smoothstep(.1,.16,length(d)/S))*K;
 col+=vec3(.6,.25,1.)*wave*1.1*exp(-W*1.3)+vec3(.68,.42,1.)*F*(exp(-far*far*5.)*1.6+.05/(far*far+.03));
 float y=gl_FragCoord.y/R.y;col*=smoothstep(0.,.24,y)*smoothstep(1.,.93,y);
 col=1.-exp(-col*1.25);vec3 bg=vec3(5.,5.,6.)/255.;col=bg+col*(1.-bg);col+=(h(gl_FragCoord.xy+fract(T))-.5)*.014;o=vec4(col,1.);}`;
const WIDE = 1.7, later = [];
// the programs are made while somebody reads the first screen, so that no page has to wait for them
if (!calm) addEventListener('load', () => { const go = async () => { if (Dust.on || document.hidden) { setTimeout(go, 400); return; } for (const f of later) await f().catch(() => {}); }; setTimeout(go, 1500); });
return (c, place) => {
const g = c.getContext('webgl2', { alpha: false, antialias: false }), lean = [0, 0];
const me = { charge: 0, grow: 1, wave: 0, flash: 0, aim: [0, 0], lean, each: null, x: 0, y: 0, size: 0 };
let sky, disc, small, box, size, time = 0, last = 0, start = 0, odd = 0, run = 0, shown = false, near = false, tried = false, H = [0, 0], S = 1;
let made, fine; const compile = () => made ??= (async () => { const list = [begin(V, FA, g), begin(V, SKY, g)]; await prepared(list, g); fine = !!(g.getExtension('EXT_color_buffer_float') || g.getExtension('EXT_color_buffer_half_float')); return list.map(p => finish(p, g)); })();
if (g) later.unshift(compile);
async function build() {
  const [first, last] = await compile(); disc = first; small = g.createTexture(); box = g.createFramebuffer();
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
  const tall = Math.min(620, Math.max(300, Math.round(me.size * .8))); size = [Math.round(tall * WIDE), tall]; g.bindTexture(g.TEXTURE_2D, small);
  g.texImage2D(g.TEXTURE_2D, 0, fine ? g.RGBA16F : g.RGBA8, ...size, 0, g.RGBA, fine ? g.HALF_FLOAT : g.UNSIGNED_BYTE, null);
  g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); for (const k of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D, k, g.CLAMP_TO_EDGE);
  g.bindFramebuffer(g.FRAMEBUFFER, box); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, small, 0); sky = last;
}
function fit() {
  const w = c.clientWidth, h = c.clientHeight; if (!w || !h) return; const d = Math.min(devicePixelRatio || 1, 1.5), cw = Math.round(w * d), ch = Math.round(h * d);
  if (c.width !== cw || c.height !== ch) { c.width = cw; c.height = ch; }
  Object.assign(me, place(w, h)); H = [(me.x - w / 2) / h, (h / 2 - me.y) / h]; S = me.size / h;
}
function draw(open) {
  const [w, h] = size; let u = disc.u;
  g.bindFramebuffer(g.FRAMEBUFFER, box); g.viewport(0, 0, w, h); g.useProgram(disc.p); g.uniform2f(u.R, w, h); g.uniform1f(u.T, time); g.uniform1f(u.C, me.charge); g.uniform1f(u.S, 1); g.drawArrays(g.TRIANGLES, 0, 3);
  g.bindTexture(g.TEXTURE_2D, small); g.generateMipmap(g.TEXTURE_2D);
  u = sky.u; g.bindFramebuffer(g.FRAMEBUFFER, null); g.viewport(0, 0, c.width, c.height); g.useProgram(sky.p); g.uniform2f(u.R, c.width, c.height); g.uniform2f(u.H, H[0] + lean[0] * .018, H[1] - lean[1] * .014);
  g.uniform1f(u.T, time); g.uniform1f(u.S, S * me.grow * (.35 + .65 * open)); g.uniform1f(u.K, open); g.uniform1f(u.A, WIDE); g.uniform1f(u.W, me.wave); g.uniform1f(u.F, me.flash); g.drawArrays(g.TRIANGLES, 0, 3);
}
function frame(now) {
  if (!shown || !near) { run = 0; return; } run = requestAnimationFrame(frame);
  if (++odd % 2 && !me.flash && !me.wave) return; // the disc turns slowly, so every second picture is enough
  const dt = Math.min(.08, (now - last) / 1000 || .03); last = now; time += dt * (1 + me.charge * 2.5); start = Math.min(1, start + dt / 1.7);
  for (const i of [0, 1]) lean[i] += (me.aim[i] - lean[i]) * (1 - Math.exp(-dt * 3)); me.each?.();
  draw(1 - (1 - start) ** 3);
}
function wake() {
  if (!g || !shown || !near) return;
  if (!tried) { tried = true; fit(); build().then(() => { fit(); wake(); }, console.error); return; } // only made when somebody sees it
  if (!sky) return; if (calm) { fit(); time = 4; draw(1); } else if (!run) { last = 0; run = requestAnimationFrame(frame); }
}
const eye = new IntersectionObserver(a => { near = a[a.length - 1].isIntersecting; wake(); }); eye.observe(c);
new ResizeObserver(() => { if (shown) { fit(); if (calm && sky) draw(1); } }).observe(c);
me.show = on => { shown = on; near = false; eye.unobserve(c); eye.observe(c); // it may stand somewhere else now, so it looks again
  if (!on) { start = 0; return; } fit(); if (sky && !calm) draw(0); wake(); };
return me;
};
})();
