// The light on the First PR Finder page. An issue is a branch that grows with the days. A claim puts it in chains,
// and when the claim runs out, they break and the way back into the main line is open. All points move on the graphics card.
function Bond(canvas) {
const gl = canvas.getContext('webgl2', { antialias: false, powerPreference: 'high-performance' }); if (!gl) return null;
const VS = `#version 300 es
precision highp float;in vec4 a;in vec3 r;uniform float T,A,D,K,F,C,S,H,I,Q;uniform vec2 G,M;uniform float L[50];uniform float N[6];uniform vec4 V[3];out vec4 c;
const float Y=-.56;
float lab(float d){float e=clamp(d,0.,49.);int i=int(e);return mix(L[i],L[min(i+1,49)],smoothstep(.35,.65,fract(e)));}
float X(float d){return mix(-.84,.7,d/49.)*A;}
vec3 P(float d){float k=smoothstep(0.,8.,d);return vec3(X(d),Y+k*(.72+.05*sin(d*.3+T*.7)+.025*sin(d*.71-T*1.1)),k*.2*sin(d*.2-T*.35));}
vec3 hash(float n){return fract(sin(vec3(n,n+7.3,n+19.1))*vec3(43758.5,22578.1,19642.3))*2.-1.;}
vec3 ball(vec3 q){float z=q.x*2.-1.,b=q.y*6.2832;return vec3(sqrt(1.-z*z)*vec2(cos(b),sin(b)),z)*pow(q.z,.4);}
const vec3 BLUE=vec3(.13,.5,1.),PALE=vec3(.62,.83,1.),RED=vec3(1.,.13,.07),HOT=vec3(1.,.62,.38);
void main(){float kind=a.x,u=a.y,v=a.z,w=a.w,size=2.2,light=0.;vec3 p=vec3(0.),col=PALE;
if(kind<.5){ // the main line of the project
 float s=floor(v*4.),x=(fract(u+T*.016*(.6+r.x))*2.-1.)*A*1.3;p=vec3(x,Y+.022*sin(x*2.4+T*.5+s*1.7),.07*cos(x*1.9-T*.4+s*1.7))+(r-.5)*.022;light=.6+.4*step(.9,r.z);col=mix(PALE,vec3(1.),r.y*.6);size=2.1;
}else if(kind<1.5){ // the branch: past days bright, the days to come only a hint
 float d=fract(u+T*.012)*49.,h=lab(d),b=v*6.2832+d*.55+T*(.9-h*.6),q=mix(.05,.017,h)*sqrt(w)*(1.+.35*sin(d*1.3-T*3.)*(1.-h));p=P(d)+vec3(0.,cos(b),sin(b))*q;
 float on=smoothstep(D+.15,D-.15,d);light=mix(.11,mix(1.,.85,h),on);col=mix(mix(BLUE,PALE,r.x),mix(RED,HOT,r.x*r.x*.8),smoothstep(.05,.4,h));size=mix(1.7,2.5,on);
}else if(kind<2.5){ // the chains, one link next to the other. Two wind around the branch, four hold its end
 float n,id,on,L1,W1,heat=1.,fit=clamp(A/2.2,.5,1.); // smaller links on a narrow screen
 vec3 o,tan1,n1,out1;
 if(v<.42){float t=step(.21,v),d,g,R=(.15+.012*sin(T*2.+u*30.))*sqrt(fit),h;n=floor(u*58.);d=(n+t*.5)/58.*49.;h=lab(d);g=d*1.02+t*3.1416+T*.3;n1=vec3(0.,cos(g),sin(g));out1=n1;tan1=normalize(vec3(1.54*A/49.,-R*1.02*sin(g),R*1.02*cos(g)));o=P(d)+n1*R;L1=.088*fit;W1=.036*fit;id=n+t*131.;
  on=step(G.x-.4,d)*step(d,min(G.y+.4,D+.2))*mix(1.-t,1.,smoothstep(.55,.9,h))*mix(.45,.85,h);
 }else{float t=floor((v-.42)/.145001);n=floor(u*22.);vec3 q=P(D),f=t<.5?vec3(A*1.12,1.18,.35):t<1.5?vec3(A*1.15,-.5,-.3):t<2.5?vec3(q.x+mix(.85,-.35,clamp(D/22.,0.,1.))*A,1.5,-.45):vec3(q.x+.12*A,-1.35,.5),w1=q-f;float k=(n+.5)/22.,len=length(w1),pull1=sin(k*3.1416);
  tan1=w1/len;n1=normalize(cross(tan1,vec3(.3,.1,1.)));out1=n1;o=f+w1*k+n1*pull1*(.012*sin(T*31.+k*9.+t*2.)*(.35+Q*3.)+.02*sin(T*1.3+t));L1=len/22.*.62;W1=min(L1*.42,.03);id=n+300.+t*57.;
  on=smoothstep(k-.02,k+.02,1.-K*1.05+step(.5,F))*mix(step(.5,t)*step(t,1.5)*.7,1.,smoothstep(.6,.95,C))*max(step(.1,C),step(.001,K)*step(K,.999)*step(G.x,D))*.8;heat=.75+.5*k;}
 vec3 b1=cross(tan1,n1),e=mod(n,2.)<.5?n1:b1,f1=mod(n,2.)<.5?b1:n1;float q1=w*6.2832,j=r.x*6.2832;vec3 rim=tan1*cos(q1)*L1+e*sin(q1)*W1,ring=rim+(normalize(rim)*cos(j)+f1*sin(j))*W1*.3;
 vec3 z=hash(id);float k1=K*K*(3.-2.*K)*step(.5,1.-step(K,0.)),y=k1*(7.+z.x*9.);ring=vec3(ring.x*cos(y)-ring.y*sin(y),ring.x*sin(y)+ring.y*cos(y),ring.z);
 p=o+out1*k1*.12+ring+vec3(z.x*.55+.12,z.y*.5+.34,z.z*.75)*k1*1.25-vec3(0.,k1*k1*.85,0.);
 float lit=.5+.5*dot(normalize(normalize(rim)*cos(j)+f1*sin(j)),normalize(vec3(-.35,.8,-.55)));lit*=lit;
 light=on*(.16+lit*1.05)*pow(1.-K,.8)*heat;col=mix(RED,HOT,clamp(lit*.9+k1*.4,0.,1.));size=2.15+k1*1.2;
}else if(kind<3.5){ // sparks from the chained part
 float d=u*49.,h=lab(d),l=fract(v+T*(.22+.34*r.x));p=P(d)+vec3(sin(T*1.7+u*90.)*.05*l+l*.05,.02+l*(.2+.4*r.y),(r.z-.5)*.3*l);
 light=step(G.x,d)*step(d,min(G.y,D))*smoothstep(.55,1.,h)*(1.-l)*(1.-l)*(1.-K);col=mix(HOT,RED,l);size=2.6*(1.-l*.6);
}else if(kind<4.5){ // where the branch is today
 float b=step(.985,w);vec3 q=ball(r);p=P(D)+q*mix(.045,.0,b)*(1.+.25*sin(T*3.+u*6.))*(1.+Q*1.4);light=mix(.55,.05,b);size=mix(2.6,95.,b);col=mix(mix(BLUE,vec3(1.),.65-length(q)*.4),mix(RED,vec3(1.,.9,.8),.75-length(q)*.5),C);col=mix(col,mix(BLUE,RED,step(.1,C)),b);
}else if(kind<5.5){ // the shock when the label changes
 float g=u*6.2832,x=1.-exp(-H*2.6),s=v<.6?1.:.35+.65*w;vec2 q=vec2(cos(g),sin(g));p=P(D)+vec3(q*x*(1.15*s+.05*r.x),(r.y-.5)*.5*x);light=I*exp(-H*3.)*(v<.6?1.4:1.5);col=mix(mix(BLUE,PALE,r.z),mix(RED,HOT,r.z),C);size=2.4+2.*(1.-x);
}else if(kind<6.5){ // free: the way into the main line is open
 float k=fract(u+T*.2),m=k*k*(3.-2.*k),b=v*6.2832+k*9.-T*2.;vec3 o=P(D),e=vec3(o.x+.36*A,Y,0.);p=vec3(mix(o.x,e.x,k),mix(o.y,e.y,m)+sin(k*3.1416)*.1,mix(o.z,0.,k))+vec3(0.,cos(b),sin(b))*.034*sqrt(w)*sin(k*3.1416);light=F*(.4+.8*sin(k*3.1416))*(.5+.5*r.x);col=mix(BLUE,PALE,r.y);size=2.5;
}else if(kind<7.5){ // one ring for every comment
 float d=N[int(u*5.99)],g=v*6.2832,on=smoothstep(-.1,.5,D-d)*step(-.5,d);p=P(max(d,0.))+vec3(cos(g)*.012,cos(g+.0)*.0,0.)+vec3(cos(g)*.03,sin(g)*.075,cos(g)*.03)*(1.+.5*(1.-on));p+=(r-.5)*.008;light=on*.9;col=vec3(1.);size=2.2;
}else{p=vec3((fract(u+T*.003*r.x)*2.-1.)*A*1.2,v*2.-1.,w-.5);light=.05+.14*r.y*(.6+.4*sin(T+u*40.));size=1.5;}
 float cy=cos(M.x),sy=sin(M.x),cx=cos(M.y),sx=sin(M.y);p=vec3(p.x*cy+p.z*sy,p.y,p.z*cy-p.x*sy);p=vec3(p.x,p.y*cx-p.z*sx,p.z*cx+p.y*sx);float q=1./(1.+p.z*.38);
 vec2 e=vec2(p.x/A,p.y)*q;light*=(.5+.5*min(q,1.4))*smoothstep(1.02,.86,abs(e.x));for(int i=0;i<3;i++){vec2 o=max(max(V[i].xy-e,e-V[i].zw),0.)*vec2(A,1.);light*=mix(.05,1.,smoothstep(0.,.1,length(o)));} // the text stays readable
 gl_Position=light<.004?vec4(2.,2.,2.,1.):vec4(e,0.,1.);gl_PointSize=max(1.,size*q*S);c=vec4(col,light);}`;
const FS = `#version 300 es
precision mediump float;in vec4 c;out vec4 o;void main(){float d=length(gl_PointCoord-.5)*2.;o=vec4(c.rgb*c.a*smoothstep(1.,.1,d),1.);}`;
const part = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; }, prog = gl.createProgram();
gl.attachShader(prog, part(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, part(gl.FRAGMENT_SHADER, FS)); gl.bindAttribLocation(prog, 0, 'a'); gl.bindAttribLocation(prog, 1, 'r'); gl.linkProgram(prog);
if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.error(gl.getProgramInfoLog(prog) || 'bond'); return null; }
const small = innerWidth < 800, many = [5200, 13000, 52000, 4200, 1800, 2600, 3200, 1300, 520].map(n => small ? n * .55 | 0 : n), all = many.reduce((a, b) => a + b), data = new Float32Array(all * 7);
{ let i = 0; many.forEach((n, kind) => { for (let k = 0; k < n; k++, i += 7) { data[i] = kind; for (let j = 1; j < 7; j++) data[i + j] = Math.random(); } }); }
const vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 28, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 28, 16);
const at = Object.fromEntries('T A D K F C S H I Q G M L N V'.split(' ').map(n => [n, gl.getUniformLocation(prog, n)]));
const now = { T: 3, D: 0, K: 1, F: 0, C: 0, H: 9, I: 0, yaw: 0, tip: 0 }, goal = { day: 0, held: 0, labels: new Float32Array(50), part: [99, 0], notes: new Float32Array(6).fill(-1), text: new Float32Array(12).fill(9) };
let w = 0, h = 0;
function size() { const d = Math.min(devicePixelRatio || 1, small ? 2 : 1.5), a = Math.round(canvas.clientWidth * d), b = Math.round(canvas.clientHeight * d); if (a !== w || b !== h) { canvas.width = w = a; canvas.height = h = b; } }
function draw(dt, still) {
  size(); if (!w || !h) return; const go = (v, to, speed) => still ? to : v + (to - v) * (1 - Math.exp(-dt * speed)), n = now;
  if (!still) { n.T += dt; n.H += dt; } else n.H = 9;
  n.D = go(n.D, goal.day, 11); const free = goal.held ? 0 : 1; n.K = still ? free : free > n.K ? Math.min(1, n.K + dt / 1.5) : Math.max(0, n.K - dt / .55); // they come together faster than they fall apart
  n.F = go(n.F, free, free ? 2.6 : 9); n.C = go(n.C, goal.held, 12);
  const mx = still || !mouse.seen ? 0 : pos.x / innerWidth - .5, my = still || !mouse.seen ? 0 : pos.y / innerHeight - .5; n.yaw = go(n.yaw, -.1 + mx * .34, 4); n.tip = go(n.tip, .1 + my * -.26, 4);
  const jolt = n.I * Math.exp(-n.H * 7) * .022;
  gl.viewport(0, 0, w, h); gl.clearColor(5 / 255, 5 / 255, 6 / 255, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.ONE, gl.ZERO, gl.ONE); gl.useProgram(prog); gl.bindVertexArray(vao);
  for (const [k, v] of Object.entries({ T: n.T, A: w / h, D: n.D, K: n.K, F: n.F, C: n.C, S: h / 560, H: n.H, I: n.I, Q: n.I * Math.exp(-n.H * 4) })) gl.uniform1f(at[k], v);
  gl.uniform2f(at.G, ...goal.part); gl.uniform2f(at.M, n.yaw + jolt * Math.sin(n.H * 71), n.tip + jolt * Math.cos(n.H * 83)); gl.uniform1fv(at.L, goal.labels); gl.uniform1fv(at.N, goal.notes); gl.uniform4fv(at.V, goal.text); gl.drawArrays(gl.POINTS, 0, all);
}
return { goal, draw, hit(power) { now.H = 0; now.I = power; }, reset() { now.D = 0; now.K = 1; now.F = now.C = 0; now.H = 9; }, day: x => ((x / canvas.clientWidth * 2 - 1) + .84) / 1.54 * 49 };
}
