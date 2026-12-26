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

// old addresses of the earlier site still land on the right part
const moved = { '#projects': 'works', '#services': 'brand', '#contact': 'ask', '#card-studio': 'apps' }[location.hash];
if (moved) document.getElementById(moved)?.scrollIntoView();
