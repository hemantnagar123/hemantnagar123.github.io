// The projects, one below the other. The picture of light next to them always shows the project you are reading.
const List = (() => {
const box = $('domain'), work = $('work'), more = $('background'), index = $('index'), phone = () => innerWidth < 800;
const away = u => /^http/.test(u) ? ' target="_blank" rel="noopener"' : '', home = p => p.page ? '#' + p.page : p.link;
work.innerHTML = projects.map(p => `<article><h2><a class="t" href="${home(p)}"${away(home(p))}>${p.name}</a></h2><p class="lead">${p.text}</p>
  ${p.facts ? `<dl>${p.facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>` : ''}
  <p class="links"><a href="${home(p)}"${away(home(p))}>${p.open || `Open ${p.name}`}</a>${p.site ? `<a href="${p.site}"${away(p.site)}>Open the website</a>` : ''}${p.code ? `<a href="${p.code}"${away(p.code)}>Code on GitHub</a>` : ''}</p></article>`).join('');
index.innerHTML = projects.map(p => `<button type="button">${p.name}</button>`).join('');
const parts = [...work.children], names = parts.map(a => a.querySelector('.t')), tabs = [...index.children];
let now = -1, resting = false, entered = 0, wheeled = 0, before = 0;

function measure() {
  for (const a of names) { // short names get wide letters, long names get narrow ones
    const w = v => { a.style.fontVariationSettings = `"wdth" ${v},"wght" 760`; return a.offsetWidth; }; a.style.fontSize = ''; const room = a.closest('article').clientWidth, s = w(50), l = w(150);
    a.style.fontVariationSettings = `"wdth" ${Math.max(50, Math.min(128, 50 + (room - s) / (l - s) * 100)).toFixed(1)},"wght" 760`; if (s > room) a.style.fontSize = room / s + 'em';
  }
  look(); follow();
}
document.fonts.ready.then(measure); for (const f of ['760 90px Anybody', '400 18px "Schibsted Grotesk"']) document.fonts.load(f).then(measure, () => {});

// which project is in the middle of the screen
function look() {
  if (!fired || open) return; const mid = innerHeight * (phone() ? .62 : .5), rest = more.getBoundingClientRect().top < innerHeight * .72;
  let i = parts.findIndex(a => a.getBoundingClientRect().bottom > mid); if (i < 0) i = parts.length - 1;
  if (rest !== resting) { resting = rest; index.classList.toggle('off', rest); if (rest) Field.rest(); else now = -1; }
  const here = more.getBoundingClientRect().top < innerHeight * .4 ? '#projects/background' : '#projects'; for (const a of document.querySelectorAll('#bar nav a')) a.toggleAttribute('data-here', a.hash === here);
  if (i !== now && !rest) { now = i; Field.show(projects[i]); tabs.forEach((t, k) => k === i ? t.setAttribute('aria-current', 'true') : t.removeAttribute('aria-current')); }
}
// on a phone the picture stands above its text and scrolls with it
function follow() {
  if (!phone()) { Field.at(asp * .235, .0, Math.min(.36, asp * .185)); return; }
  if (now < 0 || resting) return; const y = parts[now].getBoundingClientRect().top + innerHeight * .24; Field.at(0, .5 - y / innerHeight, Math.min(.18, asp * .42)); Field.glow(1 - Math.abs(y / innerHeight - .24) * 1.7);
}
box.addEventListener('scroll', look, { passive: true });
const scroll = to => box.scrollTo({ top: to, behavior: calm ? 'auto' : 'smooth' });
tabs.forEach((t, i) => t.addEventListener('click', () => scroll(parts[i].offsetTop + (parts[i].offsetHeight - innerHeight) / 2)));
for (const a of document.querySelectorAll('#bar a[href="#projects"]')) a.addEventListener('click', () => { before = 0; if (open) box.scrollTop = 0; else scroll(0); });

// scrolling down on the first screen opens the projects. the rest of that same swing of the wheel is not used twice
addEventListener('wheel', e => {
  const t = performance.now(), same = t - wheeled < 160; wheeled = t;
  if (!fired) { e.preventDefault(); if (e.deltaY > 4 && !hold && t - entered > 400) { entered = t; location.hash = 'projects'; } }
  else if (blast < FULL - .1 || same && t - entered < 2200) e.preventDefault(); else entered = 0; // the opening is still running, or the wheel has not stopped since
}, { passive: false });
let finger = null; addEventListener('pointerdown', e => { finger = !fired && e.pointerType === 'touch' ? e.clientY : null; });
addEventListener('pointermove', e => { if (finger === null || fired || finger - e.clientY < 56) return; finger = null; release(); location.hash = 'projects'; });

// the page does not scroll by itself, only the open part does. so the keys go there
addEventListener('keydown', e => {
  if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.target !== document.body && !(e.target.closest?.('#bar') && e.key !== ' ')) return; const h = innerHeight * .85, by = { ArrowDown: 110, ArrowUp: -110, PageDown: h, PageUp: -h, ' ': e.shiftKey ? -h : h, Home: -1e7, End: 1e7 }[e.key]; if (!by) return;
  if (!fired) { if (by > 0) { e.preventDefault(); location.hash = 'projects'; } return; }
  e.preventDefault(); $(open || 'domain').scrollBy({ top: by, behavior: calm || Math.abs(by) < 200 && e.repeat ? 'auto' : 'smooth' });
});
// the address #projects/background goes straight to that part
function go(part) { const to = part && $(part); if (!to || !box.contains(to)) return; if (!resting) before = box.scrollTop; scroll(to.offsetTop - $('bar').offsetHeight); }
return { step: follow, measure, go, up: () => scroll(before), // back from the background to the project that was open before
   again: () => { now = -1; resting = false; index.classList.remove('off'); look(); follow(); } };
})();
