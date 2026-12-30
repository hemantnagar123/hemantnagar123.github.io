// The left side of a project page: other projects, the year, and the parts of this page. It is made from projects.js
// and from the sections in the page, so a new page only needs <section id="page-part" data-nav="Name">.
// also used by the pages: a colour of the site, and a canvas with sharp points. it returns the pen and the width
const tint = v => getComputedStyle(document.documentElement).getPropertyValue(v);
function sheet(c, h) { const d = Math.min(devicePixelRatio || 1, 2), w = c.clientWidth, g = c.getContext('2d'); c.style.height = h + 'px'; c.width = Math.round(w * d); c.height = Math.round(h * d); g.scale(d, d); return [g, w]; }
const Rail = (() => {
const paged = projects.filter(p => p.page), narrow = matchMedia('(max-width:1000px)'), all = {};
[...paged, { page: 'about' }].forEach((p, i) => {
  const page = $(p.page), rail = page.querySelector('.rail'), parts = [...page.querySelectorAll('[data-nav]')], link = (a, text) => `<a href="#${a}">${text}</a>`;
  const project = !!p.name; // the About page only gets its list of parts
  rail.innerHTML = (project ? `<details class="switch"><summary>Switch project</summary><ul>${paged.map(q => `<li>${q === p ? `<span aria-current="page">${q.name}</span>` : link(q.page, q.name)}</li>`).join('')}</ul></details>
    <p class="year"><span>Year</span>${p.year}</p>` : '') + `
    <details class="toc"><summary>On this page</summary><ol>${parts.map(s => `<li>${link(s.id.replace('-', '/'), s.dataset.nav)}</li>`).join('')}</ol></details>`;
  if (p.kanji) page.querySelector('h2').insertAdjacentHTML('afterend', `<p class="sign" lang="ja" aria-hidden="true"><small>領域展開</small>${p.kanji}</p>`);
  const pick = rail.querySelector('.switch'), toc = rail.querySelector('.toc'), marks = [...toc.querySelectorAll('a')], many = paged.length;
  const next = paged[(i + 1) % many], back = paged[(i + many - 1) % many], card = (q, what) => `<a href="#${q.page}"><span>${what}</span><b>${q.name}</b></a>`;
  if (project) page.querySelector('.body').insertAdjacentHTML('beforeend', `<nav class="onward" aria-label="Other projects">${many > 2 ? card(back, 'Previous project') : ''}${card(next, 'Next project')}</nav>`);
  let now = -1;
  const mark = () => {
    let k = 0; parts.forEach((s, j) => { if (s.getBoundingClientRect().top < innerHeight * .4) k = j; });
    if (page.scrollTop > 40 && page.scrollTop + page.clientHeight > page.scrollHeight - 60) k = parts.length - 1;
    if (k !== now) { now = k; marks.forEach((a, j) => j === k ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); }
  };
  page.addEventListener('scroll', mark, { passive: true }); addEventListener('page', e => { if (pick) pick.open = false; if (narrow.matches) toc.open = false; if (e.detail === p.page) mark(); });
  const fit = () => { toc.open = !narrow.matches; }; narrow.addEventListener('change', fit); fit();
  rail.addEventListener('keydown', e => { if (e.key === 'Escape' && pick?.open) { e.preventDefault(); pick.open = false; pick.firstElementChild.focus(); } });
  rail.addEventListener('click', e => { if (e.target.closest('a')) { if (pick) pick.open = false; if (narrow.matches) toc.open = false; if (e.target.closest('.toc') && e.target.getAttribute('href') === location.hash) go(location.hash.split('/')[1]); } });
  page.addEventListener('pointerdown', e => { if (pick && !pick.contains(e.target)) pick.open = false; if (narrow.matches && !toc.contains(e.target)) toc.open = false; });
  all[p.page] = page;
});
function go(part) { // moves to one part of the open page
  const page = all[open]; if (!page) return; const to = part && $(`${open}-${part}`);
  page.scrollTo({ top: to ? Math.max(0, to.offsetTop - (to === page.querySelector('[data-nav]') && open !== 'about' ? 1e4 : $('bar').offsetHeight + 8)) : 0, behavior: calm ? 'auto' : 'smooth' });
}
return { go };
})();
// a finger that starts on a slider may only want to scroll the page. the slider waits until the finger moves sideways or lets go
(() => {
let held = null; const pass = () => { const { el, value } = held; held = null; if (el.value !== value) el.dispatchEvent(new Event('input', { bubbles: true })); };
addEventListener('pointerdown', e => { held = e.pointerType === 'touch' && e.target.type === 'range' ? { el: e.target, value: e.target.value, x: e.clientX, y: e.clientY } : null; }, true);
addEventListener('pointermove', e => { if (held && Math.abs(e.clientX - held.x) > 8 && Math.abs(e.clientX - held.x) > Math.abs(e.clientY - held.y)) pass(); }, true);
addEventListener('pointerup', () => { if (held) setTimeout(() => { if (held) pass(); }); }, true);
addEventListener('pointercancel', () => { if (held) { held.el.value = held.value; held = null; } }, true);
addEventListener('input', e => { if (held && e.target === held.el) e.stopImmediatePropagation(); }, true);
})();
// turning the phone changes the height of everything. you stay at the text you were reading
(() => {
let spot = null, wide = innerWidth, turning = 0, wait = 0; const root = () => $(open || 'domain');
const mark = () => {
  if (!fired || turning) return; const r = root(), y = $('bar').offsetHeight + 30, el = document.elementsFromPoint(innerWidth / 2, y).find(e => r.contains(e) && e !== r && !e.closest('.rail, canvas') && e.offsetHeight < innerHeight * 1.5) || null;
  const b = el?.getBoundingClientRect(); spot = r.scrollTop < 60 || !el ? null : { r, el, part: (y - b.top) / b.height };
};
for (const r of [$('domain'), ...document.querySelectorAll('.page')]) r.addEventListener('scroll', () => { clearTimeout(wait); wait = setTimeout(mark, 140); }, { passive: true });
const stay = () => { if (!spot || spot.r !== root()) return; const b = spot.el.getBoundingClientRect(); spot.r.scrollTop += b.top + b.height * spot.part - $('bar').offsetHeight - 30; };
addEventListener('page', () => { spot = null; });
addEventListener('resize', () => { if (innerWidth === wide) return; wide = innerWidth; if (!spot) return; clearTimeout(turning); requestAnimationFrame(stay); turning = setTimeout(() => { stay(); turning = 0; }, 260); });
})();
