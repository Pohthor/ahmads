// clean address: a link kept from before loses the name of its file
if (location.hostname === 'ahmads.art') { const p = location.pathname.replace(/index\.html$/, '').replace(/\.html$/, ''); if (p !== location.pathname) history.replaceState(history.state, '', p + location.search + location.hash); }
// the row of works opens under the mouse or the keyboard; on a phone it is simply swiped
const EN = document.documentElement.lang === 'en';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const row = $$('.shelf li:not(.slot)');
const open = (li) => row.forEach((o) => o.classList.toggle('open', o === li));
for (const li of row) { li.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && open(li)); li.addEventListener('focusin', () => open(li)); }

// from the print file to the finished box
for (const f of $$('.cmp')) $('input', f).addEventListener('input', (e) => f.style.setProperty('--x', e.target.value + '%'));

// one scene in four stages: dragged, or walked with the four names under it
for (const f of $$('.stg')) {
  const box = $('.stg-in', f), inp = $('input', f), names = $$('button', f), calm = matchMedia('(prefers-reduced-motion:reduce)').matches; let raf = 0, touched = false;
  const put = (x) => { const r = x % 1; f.style.setProperty('--x', x.toFixed(3)); f.style.setProperty('--p', r < .002 ? '-4px' : r * 100 + '%'); const on = Math.min(3, Math.floor(x + .5)); names.forEach((b, k) => b.classList.toggle('on', k === on)); inp.setAttribute('aria-valuetext', names[on].textContent); };
  const walk = (to, ms) => { cancelAnimationFrame(raf); const from = +inp.value, t0 = performance.now(); if (calm) { inp.value = to; put(to); return; } const step = (t) => { const q = Math.min(1, (t - t0) / ms), e = q < .5 ? 2 * q * q : 1 - (2 - 2 * q) ** 2 / 2, x = from + (to - from) * e; inp.value = x; put(q < 1 ? x : to); if (q < 1) raf = requestAnimationFrame(step); }; raf = requestAnimationFrame(step); };
  inp.addEventListener('input', () => { touched = true; cancelAnimationFrame(raf); put(+inp.value); });
  names.forEach((b, k) => b.addEventListener('click', () => { touched = true; walk(k, 500 + 450 * Math.abs(k - inp.value)); }));
  put(0); new IntersectionObserver((L, o) => { if (L.some((e) => e.isIntersecting)) { o.disconnect(); if (!touched) walk(1.5, 2200); } }, { threshold: .6 }).observe(box);
}

// the page of all works shows one kind at a time
const kinds = $$('.flt button');
if (kinds.length) {
  const pick = (k) => { kinds.forEach((b) => b.setAttribute('aria-pressed', b.dataset.f === k)); $$('.grid li').forEach((li) => { li.hidden = k && !li.dataset.t.split(' ').includes(k); }); };
  const go = (k) => document.startViewTransition && !matchMedia('(prefers-reduced-motion:reduce)').matches ? document.startViewTransition(() => pick(k)) : pick(k);
  kinds.forEach((b) => b.addEventListener('click', () => { go(b.dataset.f); history.replaceState(null, '', b.dataset.f ? '#' + b.dataset.f : location.pathname + location.search); }));
  const h = location.hash.slice(1); if (kinds.some((b) => b.dataset.f === h) && h) pick(h);
}

// the sentence becomes the message
const form = $('#msg');
if (form) {
  const text = () => { const d = new FormData(form); return EN ? `Hi Ahmad, I have ${d.get('p')} and I need ${d.get('n')} ${d.get('t')}.` : `مرحباً أحمد، عندي ${d.get('p')} وأحتاج إلى ${d.get('n')} خلال ${d.get('t')}.`; };
  form.addEventListener('submit', (e) => { e.preventDefault(); window.open('https://wa.me/966598642300?text=' + encodeURIComponent(text()), '_blank', 'noopener'); });
  const mail = $('#mail'), set = () => { mail.href = 'mailto:ahdsya4@gmail.com?subject=' + encodeURIComponent(EN ? 'New project' : 'مشروع جديد') + '&body=' + encodeURIComponent(text()); };
  form.addEventListener('change', set); set();
}

// discussion copy only: show or hide the places kept for new works
const b = $('#slots'); let on = true; try { on = sessionStorage.getItem('slots') !== '0'; } catch {}
const put = () => { document.body.classList.toggle('slots', on); b.textContent = on ? 'أخفِ الأماكن المحجوزة' : 'أظهر الأماكن المحجوزة'; };
b?.addEventListener('click', () => { on = !on; try { sessionStorage.setItem('slots', on ? '1' : '0'); } catch {} put(); });
if (b) put();

// discussion copy only: other ways to say the headline, tried in place
const h1 = $('.hero h1'), tries = $$('.heads button');
const say = (k) => { const q = tries[k]; if (!q) return; h1.textContent = q.dataset.h; h1.style.setProperty('--w', q.dataset.w); tries.forEach((x) => x.setAttribute('aria-pressed', x === q)); try { sessionStorage.setItem('head', k); } catch {} };
tries.forEach((q, k) => q.addEventListener('click', () => { say(k); scrollTo({ top: 0 }); }));
try { const k = +sessionStorage.getItem('head'); if (k) say(k); } catch {}

// the panel of sites closes when a link inside this page is followed
$('#sites')?.addEventListener('beforetoggle', (e) => e.newState === 'open' && $('#sites').style.setProperty('--under', $('.top').getBoundingClientRect().bottom + 'px'));
$('#sites')?.addEventListener('click', (e) => { if (e.target.closest('a')) $('#sites').hidePopover?.(); });

// the first picture of a film arrives when the film is near, in the size of the screen
const near = new IntersectionObserver((L) => L.forEach((e) => { if (e.isIntersecting) { e.target.poster = e.target.dataset.poster + (innerWidth * devicePixelRatio < 1100 ? '-m' : '') + '.webp'; near.unobserve(e.target); } }), { rootMargin: '700px' });
$$('video[data-poster]').forEach((v) => near.observe(v));

// a film waits behind one button; its controls come when it plays, and only one plays at a time
document.querySelectorAll('.mv').forEach((f) => { const v = f.querySelector('video'), p = f.querySelector('.pb'); v.controls = false; p.hidden = false; const go = () => { if (p.hidden) return; p.hidden = true; v.controls = true; v.play().catch(() => {}); v.focus({ preventScroll: true }); }; p.addEventListener('click', go); v.addEventListener('click', go); v.addEventListener('play', () => { p.hidden = true; v.controls = true; document.querySelectorAll('.mv video').forEach((o) => o !== v && o.pause()); }); });

// old addresses of the earlier site still land on the right part
const moved = { '#projects': 'works', '#contact': 'ask', '#card-studio': 'apps' }[location.hash];
if (moved) document.getElementById(moved)?.scrollIntoView();
