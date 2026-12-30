const $=i=>document.getElementById(i),B=document.body.classList,calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const cv=$('gl'),gl=cv.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance'});
const V='#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
const NOISE=`float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}`;
// first pass: follow each ray of light around the black hole. J moves the picture by less than a pixel, so that a few pictures together have smooth edges
const FA=`#version 300 es
precision highp float;out vec4 o;uniform vec2 R,J;uniform float T,C,S;${NOISE}
mat2 ro(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
void main(){vec2 q=(gl_FragCoord.xy+J-.5*R)/R.y*S;q=ro(-.2)*q;
 vec3 p=vec3(0.,2.15,-20.),f=normalize(-p),r=normalize(cross(vec3(0,1,0),f)),u=cross(f,r);vec3 v=normalize(f+q.x*r+q.y*u);
 p+=v*7.;vec3 col=vec3(0);float tr=1.,hole=0.,near=99.;int hits=0; vec3 L=cross(p,v);float h2=dot(L,L),b=sqrt(h2),soft=fwidth(b);if(b>10.6){o=vec4(0);return;} // empty sky, nothing to follow
 for(int i=0;i<96;i++){float d=length(p);near=min(near,d);if(d<1.){hole=1.;break;}if(d>14.&&dot(p,v)>0.)break;
  float dt=clamp((d-.8)*.13,.035,.75);v+=-1.5*h2*p/pow(d,5.)*dt;vec3 w=p+v*dt;
  if(p.y*w.y<0.&&++hits<3){vec3 c=mix(p,w,p.y/(p.y-w.y));float s=length(c.xz);
   if(s>2.&&s<9.6){float ring=n2(vec2(s*5.5,3.))*.6+n2(vec2(s*17.,9.))*.4,sw=n2(ro(T*.55-s*.55)*c.xz*1.1)*.6+n2(ro(T*.8-s*.8)*c.xz*2.7)*.4;
    float k=smoothstep(2.,2.7,s)*pow(smoothstep(9.6,2.4,s),1.5)*(.25+1.1*ring)*(.35+1.2*sw);if(hits>1)k*=smoothstep(1.5,2.3,near);
    vec3 tg=normalize(vec3(-c.z,0.,c.x));float D=1./(1.+.62/sqrt(s)*1.25*dot(tg,normalize(v)));
    vec3 e=mix(vec3(1.,.13,.36),vec3(.27,.36,1.),smoothstep(.72,1.3,D));e=mix(e,vec3(.62,.3,1.),.38);e=mix(e,vec3(.95,.93,1.),smoothstep(4.4,2.3,s)*.75);
    col+=tr*e*k*pow(D,2.6)*(2.5+C*3.);tr*=1.-clamp(k*.85,0.,.92);}}
  p=w;}
 hole=smoothstep(2.598+soft,2.598-soft,b); // light that comes closer than this never gets out, so the edge is an exact circle
 col+=vec3(.75,.55,1.)*exp(-max(near-1.5,0.)*3.2)*.42*(1.-hole);
 o=vec4(col,1.-tr*(1.-hole));}`;
// second pass, full size: name, stars, the cursor's gravity, the blast
const FB=`#version 300 es
precision highp float;out vec4 o;uniform vec2 R,M,H,X;uniform float T,C,B,S,A,P,Z,I;uniform sampler2D D,N;${NOISE}
vec2 lens(vec2 q,vec2 c,float e){vec2 d=q-c;return q-d*e*e/(dot(d,d)+e*e*.06);}
float ink(vec2 t){return t.x<0.||t.x>1.||t.y<0.||t.y>1.?0.:textureLod(N,t,0.).r;}
float name(vec2 q){vec2 t=vec2(q.x/(R.x/R.y)+.5,(q.y-H.y)/A+.5),x=clamp(dFdx(t),-.01,.01),y=clamp(dFdy(t),-.01,.01); // four looks inside every pixel, for smooth letters
 return .25*(ink(t+x*.2+y*.6)+ink(t-x*.2-y*.6)+ink(t+x*.6-y*.2)+ink(t-x*.6+y*.2));}
void main(){vec2 q=(gl_FragCoord.xy-.5*R)/R.y,m=M;float asp=R.x/R.y;
 vec2 bd=q-X;float br=length(bd),ang=atan(bd.y,bd.x);float edge=B*(1.+.05*n2(vec2(ang*4.,T*3.))*step(.001,B));
 float wave=exp(-pow((br-P)*9.,2.))*step(.001,P);vec2 qq=q-bd/(br+1e-4)*wave*.07;
 float e=.055+.12*C*C+.02*C;vec2 a=lens(qq,m,e);float md=length(q-m);
 if(br<edge){ // inside the domain
  vec2 c=a;float an=atan(c.y,c.x),rr=length(c);float st=n2(vec2(an*46.,rr*1.3-T*.35))*n2(vec2(an*17.+7.,rr*.8-T*.2));
  vec3 k=mix(vec3(.925,.91,1.),vec3(.80,.76,1.),smoothstep(.2,1.15,rr));k-=vec3(.36,.34,.10)*pow(st,1.6)*smoothstep(.12,.9,rr);
  k=mix(k,vec3(.98,.97,1.),exp(-md*md*60.)*.7);k=mix(k,vec3(.55,.2,1.),exp(-(edge-br)*16.)*step(.001,2.9-B));
  if(Z>0.){ // the cursor swallows the light and leaves the void
   // the void is black. nothing moves behind the text
   float cut=(1.-Z*Z)*2.2;vec3 v=vec3(5.,5.,6.)/255.;
   k=mix(v,k,smoothstep(0.,-.02,md-cut));k+=vec3(.42,.72,1.)*exp(-abs(md-cut)*14.)*step(Z,.999)*step(.0,cut-.02);}
  o=vec4(k,1.);return;}
 float RE=.128*S;vec3 col=vec3(0);vec2 s0=lens(a,H,RE);
 float neb=n2(s0*2.3+4.)*n2(s0*4.7+T*.02)*1.2;col+=vec3(.10,.06,.34)*neb+vec3(.022,.014,.075);
 for(int i=0;i<2;i++){vec2 g=s0*(i==0?46.:23.)+float(i)*7.3,id=floor(g),f=fract(g)-.5;float z=h(id);if(z>.86){vec2 of=(vec2(h(id+3.),h(id+9.))-.5)*.7;float tw=.6+.4*sin(T*1.7+z*90.);col+=vec3(.75,.78,1.)*tw*(z-.86)*7.*smoothstep(.09+.05*float(i),0.,length(f-of));}}
 // the name, bent by both; blue and red split slightly near the hole
 vec3 t=vec3(name(lens(a,H,RE*.955)),name(s0),name(lens(a,H,RE*1.05)));
 float x=q.x-H.x,near=exp(-dot(a-H,a-H)*4.2);float lit=exp(-dot(a-H,a-H)*11.),far=smoothstep(.95,.25,abs(x));vec3 tint=mix(vec3(.26,.34,1.),vec3(1.,.16,.46),smoothstep(-.4,.4,x));tint=mix(vec3(.30,.17,.85),tint,near)*(.55+.75*far);tint+=mix(vec3(.75,.82,1.),vec3(1.,.72,.86),smoothstep(-.2,.2,x))*lit*2.2;tint*=.86+.5*(q.y-H.y);
 col*=I;col=mix(col,tint,t*.97*I);
 vec2 hu=((a-H)/S*R.y+.5*R)/R;vec4 bh=vec4(0);if(hu.x>0.&&hu.x<1.&&hu.y>0.&&hu.y<1.)bh=texture(D,hu);
 col=col*(1.-bh.a*I)+bh.rgb*I;
 vec2 hv=clamp(hu,0.,1.);float fall=smoothstep(.25,0.,length(hu-hv)),lo=log2(float(textureSize(D,0).y)/400.);col+=(textureLod(D,hv,3.+lo).rgb*.16+textureLod(D,hv,4.5+lo).rgb*.22+textureLod(D,hv,6.+lo).rgb*.26)*fall*I;
 // the cursor: Blue. while holding, Red circles it and both become Purple
 col*=1.-.72*smoothstep(0.,.8,C)*smoothstep(0.,.35,md+.1);
 float w=T*7.+C*C*16.,orb=.21*(1.-C*C)*smoothstep(0.,.16,C);vec2 of=vec2(cos(w),sin(w))*orb;vec2 b1=m-of*.75*step(.001,C),r1=m+of;
 float db=length(q-b1),dr=length(q-r1),mg=smoothstep(.72,1.,C);
 vec3 blue=vec3(.22,.38,1.),red=vec3(1.,.12,.3),pur=vec3(.6,.25,1.);
 col+=mix(blue,pur,mg)*(.00042+.0062*C)/(db*db+.0006+.0016*C);
 col+=mix(red,pur,mg)*.0072*smoothstep(0.,.3,C)/(dr*dr+.0021);
 col+=vec3(1.)*1.6*(smoothstep(.042,.012,db)+smoothstep(.042,.012,dr))*smoothstep(.02,.3,C);
 col+=pur*mg*.075/(md*md+.004)+vec3(1.)*mg*smoothstep(.10,.03,md)*2.;
 col+=pur*1.8*exp(-max(0.,br-edge)*9.)*step(.001,B)+vec3(1.)*exp(-max(0.,br-edge)*42.)*step(.001,B);
 col*=1.-.42*smoothstep(.45,1.15,length(q/vec2(asp*.8,1.)));
 col=1.-exp(-col*1.25);col+=(h(gl_FragCoord.xy+fract(T))-.5)*.018;o=vec4(col,1.);}`;
const VL='#version 300 es\nin vec3 a;out float s;uniform float K;void main(){s=a.z;gl_Position=vec4(a.x/K*2.,a.y*2.,0.,1.);}';
const FL='#version 300 es\nprecision highp float;in float s;out vec4 o;uniform vec3 Q;void main(){o=vec4(Q*s,s);}';
let prog={},tex,texName,fbo,vao,vb,lb,lv,fmt;
// the graphics card prepares the pictures by itself. begin() only sends them off, so the page never freezes
function begin(v,f,g=gl){const p=g.createProgram();p.parts=[[g.VERTEX_SHADER,v],[g.FRAGMENT_SHADER,f]].map(([t,s])=>{const h=g.createShader(t);g.shaderSource(h,s);g.compileShader(h);g.attachShader(p,h);return h});g.bindAttribLocation(p,0,'a');g.linkProgram(p);return p}
async function prepared(list,g=gl){const e=g.getExtension('KHR_parallel_shader_compile');while(e&&!g.isContextLost()&&!list.every(p=>g.getProgramParameter(p,e.COMPLETION_STATUS_KHR)))await new Promise(r=>setTimeout(r,8))}
function finish(p,g=gl){if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error(p.parts.map(h=>g.getShaderInfoLog(h)).join('')||g.getProgramInfoLog(p));const u={};for(let i=0;i<g.getProgramParameter(p,g.ACTIVE_UNIFORMS);i++){const n=g.getActiveUniform(p,i).name;u[n]=g.getUniformLocation(p,n)}return{p,u}}
const make=(v,f,g=gl)=>finish(begin(v,f,g),g),early=gl?[begin(V,FA),begin(V,FB),begin(VL,FL)]:[];
if(location.hash.length>1)$('hero').style.visibility='hidden'; // somebody opened a page directly, so the opening stays out of sight
let intro=1,hole=1,nameInk; // these go from 0 to 1 while the dust gathers and the black hole opens
let vw,vh,asp,scale=1,S=1,H=[0,0],TA=.6,aw,ah,fresh=1,turn=0;
function size(){still=0;vw=innerWidth;vh=innerHeight;asp=vw/vh;const d=Math.min(devicePixelRatio||1,1.5)*scale;cv.width=Math.round(vw*d);cv.height=Math.round(vh*d);
 S=Math.min(1.14,.17+asp*.72);H=[0,asp<.9?.10:.035];ah=Math.round(Math.min(matchMedia('(pointer:coarse)').matches?520:680,Math.round(vh*d*Math.min(1,S)))*(scale<1?.7*scale:1));aw=Math.round(ah*asp);fresh=1; // as sharp as the screen
 gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,fmt[0],aw,ah,0,gl.RGBA,fmt[1],null);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE)}
function drawName(){ // the name goes into a picture, so that the shader can bend it
 const c=document.createElement('canvas'),x=c.getContext('2d'),W=2048;c.width=W;x.font='1000px "League Gothic",Impact,sans-serif';const l=x.measureText('HEM').width,g=x.measureText('ANT').width,fs=1000*W*(.475-.02)/Math.max(l,g),max=asp<.9?1.9:.86;
 const cap=.735*fs;let sy=1;TA=(cap*1.12/W)*asp;if(TA>max){sy=max/TA;TA=max}if(asp<.9){sy=1.75;TA*=sy}
 c.height=Math.round(cap*1.12);x.font=fs+'px "League Gothic",Impact,sans-serif';x.fillStyle='#fff';x.textBaseline='alphabetic';const y=c.height*.5+cap*.5;x.textAlign='right';x.fillText('HEM',W*.48,y);x.textAlign='left';x.fillText('ANT',W*.52,y); // the hole sits in the gap
 nameInk=c;
 gl.bindTexture(gl.TEXTURE_2D,texName);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE)}
// dust that falls towards the hole and the cursor
const ND=900,dust=new Float32Array(ND*5),seg=new Float32Array(ND*6);
function seed(i,any){const a=Math.random()*6.283,r=any?.2+Math.random()*1.1:.85+Math.random()*.4,k=i*5;dust[k]=H[0]+Math.cos(a)*r;dust[k+1]=H[1]+Math.sin(a)*r*.75;const v=.17/Math.sqrt(r+.1);dust[k+2]=-Math.sin(a)*v;dust[k+3]=Math.cos(a)*v*.75;dust[k+4]=.15+Math.random()*.85}
function move(dt){const me=mouse.seen?.012+.16*charge:0;for(let i=0;i<ND;i++){const k=i*5;let x=dust[k],y=dust[k+1],vx=dust[k+2],vy=dust[k+3];let dx=H[0]-x,dy=H[1]-y,r2=dx*dx+dy*dy+.004,g=.021/(r2*Math.sqrt(r2));vx+=dx*g*dt;vy+=dy*g*dt;if(r2<.012*S*S){seed(i);continue}
  dx=mq[0]-x;dy=mq[1]-y;r2=dx*dx+dy*dy+.0025;g=me/(r2+.02);vx+=dx*g*dt*3;vy+=dy*g*dt*3;if(push>0){const q=push*.5/(r2*6+.12);vx-=dx*q;vy-=dy*q}
  const sp=Math.hypot(vx,vy);if(sp>1.6){vx*=1.6/sp;vy*=1.6/sp}x+=vx*dt;y+=vy*dt;if(Math.abs(x)>asp*.75+.3||Math.abs(y)>1){seed(i);continue}
  dust[k]=x;dust[k+1]=y;dust[k+2]=vx;dust[k+3]=vy;const j=i*6,l=.035+.03*charge;seg[j]=x;seg[j+1]=y;seg[j+2]=dust[k+4]*.75;seg[j+3]=x-vx*l;seg[j+4]=y-vy*l;seg[j+5]=0}push=0}
// pointer
const mouse={x:0,y:0,seen:false},pos={x:0,y:0,vx:0,vy:0},mq=[9,9];let hold=0,charge=0,push=0,blast=0,goalB=0,wave=0,shot=[0,0],auto=false,fired=false;
const FULL=3.1,toQ=(x,y)=>[(x-vw/2)/vh,(vh/2-y)/vh],core=$('core');
addEventListener('pointermove',e=>{if(!mouse.seen){pos.x=e.clientX;pos.y=e.clientY;mouse.seen=true;core.style.opacity=1}mouse.x=e.clientX;mouse.y=e.clientY;core.classList.toggle('on',!!e.target.closest?.('a,button'))});
addEventListener('pointerdown',e=>{if(e.button||fired||e.target.closest('a'))return;mouse.x=e.clientX;mouse.y=e.clientY;if(!mouse.seen){pos.x=mouse.x;pos.y=mouse.y;mouse.seen=true}hold=1;B.add('held')});
function release(){if(!hold||auto)return;hold=0;B.remove('held');if(charge>.08&&!fired){push=charge;wave=.001;shot=toQ(pos.x,pos.y)}} // let go early: only Red, it pushes
addEventListener('pointerup',release);addEventListener('pointercancel',release);addEventListener('contextmenu',e=>{if(hold)e.preventDefault()});
function fire(quiet){if(gl)Dust.end();const key=auto||calm||!gl;hold=0;auto=false;fired=true;shot=toQ(pos.x,pos.y);goalB=FULL;wave=.001;push=1;B.remove('held','leaving');B.add('fired');if(!gl)B.add('void');$('domain').scrollTop=0;if(calm||!gl)blast=FULL;lit=!quiet&&!calm;if(quiet)return;history.pushState(null,'','#projects');open='';leave();List.again();if(key)$('leave').focus({preventScroll:true});if(calm||!gl)lit=false;else say()} // the words need the white light behind them
// one line lands on the empty void, then the cursor swallows it. a click skips it
let late=[];function say(){const q=$('quote');late.forEach(clearTimeout);q.className='';q.innerHTML='<span class="row">Relax.</span><span class="late">You’re in my domain.</span>';B.add('saying');void q.offsetWidth;q.classList.add('play');
 late=[setTimeout(()=>{push=.6;wave=.001;shot=toQ(pos.x,pos.y)},calm?1e6:1740),setTimeout(hush,calm?2600:3300)]}
function hush(){if(!B.contains('saying'))return;late.forEach(clearTimeout);const q=$('quote');q.style.transformOrigin=`${pos.x}px ${pos.y}px`;if(!calm)q.classList.add('gone');late=[setTimeout(()=>{B.remove('saying');q.className=''},calm?0:480)];lit=false}
addEventListener('pointerdown',()=>{if(B.contains('saying')&&blast>2)hush()});
addEventListener('keydown',e=>{if(!B.contains('saying')||e.key!=='Enter'&&e.key!==' ')return;e.preventDefault();e.stopPropagation();if(!e.repeat&&blast>2)hush()},true);
function back(){if(!fired)return;late.forEach(clearTimeout);if(lit)B.add('leaving');B.remove('saying');fired=false;goalB=0;shot=toQ(pos.x,pos.y);document.title='Hemant Nagar';if(calm||!gl){blast=0;B.remove('fired');leave()}}
$('enter').onclick=e=>{if(e.detail===0||e.pointerType==='touch'||calm){if(calm||!gl){fire();return}if(!mouse.seen){mouse.x=pos.x=vw*.5;mouse.y=pos.y=vh*.5;mouse.seen=true}auto=true;hold=1;B.add('held')}};
// the address decides what is open: nothing = black hole, #projects = list, #atlas = that project
const pages=[...projects.filter(p=>p.page).map(p=>p.page),'about'];let open='';
// a computer can take the graphics away, for example after it slept. When they are back, the page loads again and draws everything new
cv.addEventListener('webglcontextlost',e=>e.preventDefault());
cv.addEventListener('webglcontextrestored',()=>{try{if(Date.now()-(sessionStorage.again||0)<2e4)return;sessionStorage.again=Date.now()}catch{return}
 const writing=[...document.querySelectorAll('form :is(input:not([type=hidden],[type=checkbox]),textarea)')].some(f=>f.value.trim());if(writing)addEventListener('page',()=>location.reload(),{once:true});else location.reload()});
// shows the open page and hides the others
function place(){B.toggle('reading',!!open);for(const p of pages)$(p).hidden=p!==open;
 document.title=open==='about'?'About Hemant Nagar':open?$(open+'-name').textContent+' by Hemant Nagar':'Hemant Nagar';for(const a of document.querySelectorAll('#bar nav a'))a.toggleAttribute('data-here',a.hash==='#'+(open==='about'?open:'projects')&&(!open||open==='about'));}
function leave(){place();if(!fired){B.remove('leaving');if(!gl)B.remove('void');$('enter').focus({preventScroll:true})}dispatchEvent(new CustomEvent('page',{detail:''}))}
let lower=false; // the list shows its background part
function route(){const [to,part]=location.hash.slice(1).split('/'),was=open,up=lower&&fired&&!open&&to==='projects'&&!part;lower=to==='projects'&&!!part;open=pages.includes(to)?to:'';if(open&&open===was){Rail.go(part);return}
 if(!open&&to!=='projects'){back();return}const near=fired&&!was; // the page stays visible until the blast has closed over it
 if(!fired){if(!mouse.seen){mouse.x=pos.x=vw*.5;mouse.y=pos.y=vh*.5}fire(true)}else if(was!==open&&!calm){push=.5;wave=.001;shot=toQ(pos.x,pos.y)}
 if(B.contains('saying')){late.forEach(clearTimeout);B.remove('saying');$('quote').className='';lit=false}
 $('domain').style.transformOrigin=`${pos.x}px ${pos.y}px`;place();if(open){$(open).scrollTop=0;Field.rest()}else List.again();dispatchEvent(new CustomEvent('page',{detail:open}));if(part)document.fonts.ready.then(()=>setTimeout(()=>(open?Rail:List).go(part),near?0:60));else if(up)List.up()}
addEventListener('hashchange',route);addEventListener('popstate',()=>{if(!location.hash)route()});
function home(){history.pushState(null,'',location.pathname);route()}
// a link in the bar to the address that is already open: go there again
$('bar').addEventListener('click',e=>{const a=e.target.closest('nav a');if(!a||a.id==='write'||!fired||a.hash!==location.hash||a.hash==='#projects')return;e.preventDefault();(open?Rail:List).go(a.hash.split('/')[1])});
$('leave').onclick=e=>{e.preventDefault();home()};addEventListener('keydown',e=>{if(e.key!=='Escape'||e.defaultPrevented||!fired)return;if(open)location.hash='projects';else home()});
let lit=false,dark=0,dusk=false,deep=false,other=1;
// lit: the white light of the blast is still there. dark goes from 0 to 1 when the cursor swallows it
let last=0,T=0,slow=0,still=0,settled=false; // settled: the page covers the picture with the same colour
function frame(now){const dt=Math.min(.05,(now-last)/1000||.016),raw=now-last;last=now;T+=calm?0:dt;
 pos.vx=(mouse.x-pos.x)*(1-Math.exp(-dt*22));pos.vy=(mouse.y-pos.y)*(1-Math.exp(-dt*22));pos.x+=pos.vx;pos.y+=pos.vy;
 const sp=Math.min(1.3,Math.hypot(pos.vx,pos.vy)/26);core.style.transform=`translate(${pos.x}px,${pos.y}px) rotate(${Math.atan2(pos.vy,pos.vx)}rad) scale(${1+sp},${1/(1+sp*.7)}) scale(${1-charge*.9})`;
 charge=hold?Math.min(1,charge+dt/1.35):Math.max(0,charge-dt*(fired?9:3.2));if(hold&&charge===1)fire();
 blast+=(goalB-blast)*(1-Math.exp(-dt*(goalB?2.9:4.6)));if(goalB&&blast>FULL-.06)blast=FULL;if(!goalB&&blast<.02){if(blast&&!fired){B.remove('fired');leave()}blast=0}
 if(wave){wave+=dt*1.7;if(wave>2.6)wave=0}
 if(mouse.seen){const q=toQ(pos.x,pos.y);mq[0]=q[0];mq[1]=q[1]}
 const shake=charge*charge*7;cv.style.transform=shake>.1&&!calm?`translate(${(Math.random()-.5)*shake}px,${(Math.random()-.5)*shake}px) scale(1.012)`:'';
 $('inside').style.clipPath=blast<FULL&&B.contains('fired')?`circle(${Math.max(0,blast*vh)}px at ${shot[0]*vh+vw/2}px ${vh/2-shot[1]*vh}px)`:'';
 dark=!fired&&!blast?0:lit?0:calm||blast<FULL&&!dark?1:Math.min(1,dark+dt*1.5);
 // the opening is heavy and may need a smaller picture. the inside is light and gets its own size
 if(deep!==(blast===FULL)){deep=!deep;[scale,other]=[other,scale];slow=0;if(scale!==other)size()}
 if(dusk!==dark>.4){dusk=!dusk;B.toggle('void',dusk)}
 if(fired&&!open&&!lit&&dark>.85)List.step(dt);if(Dust.on){if(fired)Dust.end();else Dust.step(Math.min(raw/1000||0,.12))}if(Dust.on||B.contains('fired')&&dark>.85)Field.step(dt);
 // a page has a plain background. while nothing moves on it, the picture stays as it is
 still=open&&blast===FULL&&dark>=1&&!wave&&!Field.busy?still+1:0;if(settled!==still>3){settled=!settled;B.toggle('settled',settled)}if(still>3){requestAnimationFrame(frame);return}
 move(dt);
 Speed.add(raw);
 if(blast<FULL-.01){gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);gl.viewport(0,0,aw,ah);gl.bindVertexArray(vao);gl.useProgram(prog.a.p);let u=prog.a.u;
  // every picture is mixed with the ones before it, each moved a little
  const mix=fresh||fmt[0]!==gl.RGBA16F?1:charge?.4:.2;fresh=0;turn=turn%8+1;gl.uniform2f(u.J,...mix===1?[0,0]:[2,3].map(b=>{let f=1,r=0,i=turn;while(i){f/=b;r+=f*(i%b);i=i/b|0}return r-.5}));
  if(mix<1){gl.enable(gl.BLEND);gl.blendColor(0,0,0,mix);gl.blendFunc(gl.CONSTANT_ALPHA,gl.ONE_MINUS_CONSTANT_ALPHA)}else gl.disable(gl.BLEND);gl.uniform2f(u.R,aw,ah);gl.uniform1f(u.T,T);gl.uniform1f(u.C,charge);gl.uniform1f(u.S,1);gl.drawArrays(gl.TRIANGLES,0,3);gl.disable(gl.BLEND);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);gl.generateMipmap(gl.TEXTURE_2D)}
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,cv.width,cv.height);gl.disable(gl.BLEND);gl.bindVertexArray(vao);gl.useProgram(prog.b.p);const u=prog.b.u;
 gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,texName);gl.uniform1i(u.D,0);gl.uniform1i(u.N,1);gl.activeTexture(gl.TEXTURE0);
 gl.uniform2f(u.R,cv.width,cv.height);gl.uniform2f(u.M,...mq);gl.uniform2f(u.H,...H);gl.uniform2f(u.X,...shot);gl.uniform1f(u.T,T);gl.uniform1f(u.C,charge);gl.uniform1f(u.B,blast);gl.uniform1f(u.P,wave);gl.uniform1f(u.S,S*Math.max(.02,hole));gl.uniform1f(u.I,intro);gl.uniform1f(u.A,TA);gl.uniform1f(u.Z,dark);gl.drawArrays(gl.TRIANGLES,0,3);
 if(Dust.on||blast>.02&&dark>.85)Field.draw();if(blast<.02||blast===FULL&&!dark){gl.enable(gl.BLEND);gl.blendFunc(blast?gl.ONE:gl.ONE,blast?gl.ONE_MINUS_SRC_ALPHA:gl.ONE);gl.useProgram(prog.l.p);gl.uniform1f(prog.l.u.K,asp);gl.uniform3f(prog.l.u.Q,...(blast?[.25,.12,.7]:[.55*hole,.5*hole,hole]));gl.bindVertexArray(lv);gl.bindBuffer(gl.ARRAY_BUFFER,lb);gl.bufferSubData(gl.ARRAY_BUFFER,0,seg);gl.drawArrays(gl.LINES,0,ND*2)}
 // now and then, wait for the graphics chip and see how long it needed. slow ones get a smaller picture
 
 requestAnimationFrame(frame)}
// the picture always has its full quality. Only a computer that stays under 28 pictures a second for about five seconds gets a smaller one.
// It looks at the middle value, so a short stop while a page opens changes nothing
const Speed={list:[],add(ms){if(document.hidden||Dust.on||ms>400){this.list.length=0;return}this.list.push(ms);if(this.list.length<50)return;const mid=this.list.sort((a,b)=>a-b)[25];this.list=[];slow=mid>36?slow+1:0;if(slow>2&&scale>.6){scale=Math.max(.6,scale*.85);slow=0;size()}}};
function boot(){const [a,b,l]=early.map(p=>finish(p));prog={a,b,l};fmt=gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float')?[gl.RGBA16F,gl.HALF_FLOAT]:[gl.RGBA8,gl.UNSIGNED_BYTE];
 tex=gl.createTexture();texName=gl.createTexture();size();drawName();fbo=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);
 vao=gl.createVertexArray();gl.bindVertexArray(vao);vb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
 lv=gl.createVertexArray();gl.bindVertexArray(lv);lb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,lb);gl.bufferData(gl.ARRAY_BUFFER,seg.byteLength,gl.DYNAMIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);
 for(let i=0;i<ND;i++)seed(i,true);if(matchMedia('(pointer:fine)').matches)B.add('live');addEventListener('resize',()=>{size();drawName();List.measure()});List.measure();requestAnimationFrame(frame);route();Dust.start()}
// the fonts come from Google. if they are slow, the site starts without them after 2.5 seconds and draws the name again later
addEventListener('DOMContentLoaded',async()=>{const sheet=$('fonts'),styled=sheet.media==='all'?Promise.resolve():new Promise(r=>{sheet.addEventListener('load',()=>setTimeout(r));sheet.addEventListener('error',r)});
 const font=styled.then(()=>document.fonts.load('100px "League Gothic"'));let late=false;font.then(f=>{if(late&&f.length&&texName)drawName()});
 await Promise.all([Promise.race([font,new Promise(r=>setTimeout(()=>{late=true;r()},2500))]),gl&&prepared(early)]);
 try{if(!gl)throw Error('no WebGL');boot()}catch(e){console.error(e);B.add('plain');vw=innerWidth;vh=innerHeight;$('enter').textContent='Enter';$('enter').onclick=()=>fire()}route();$('hero').style.visibility=''});
