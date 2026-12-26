// The page is a plain page until its very end. There the last screen stays where it is, and whoever goes on scrolling turns it on its
// right edge, like the last page of an Arabic book: the games are behind it (world/). Scrolling only sets it ajar; walking in is the visitor's choice.
// It also works on a device that asks for less motion (many Windows laptops do): nothing here moves by itself, only under the visitor's own hand.
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement, leaf = $('#leaf'), page = $('#page'), way = $('#way'), world = $('#world'), push = $('#push'), back = $('#back');
const parts = [$('.top', page), $('#last'), push]; // the last screen is made of these three; only they are turned, the rest stays a plain page
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wait = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---------- how far is it open ---------- the opening is measured in pixels on the left, the turn in degrees; the vanishing point sits on the hinge */
let W = 0, H, END, WAY, NEAR, FAR, WIDE, OPEN, left = 0; // left: an Arabic page inside a frame carries its scrollbar on the left
const EDGE = 10; // what is left of the page when the door is fully open
const gapOf = (a, p) => { const t = (a * Math.PI) / 180; return W * (1 - (Math.cos(t) * p) / (p + W * Math.sin(t))); };
const angle = (px, p) => { let a = 0, b = 89.9; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; gapOf(m, p) < px ? (a = m) : (b = m); } return a; };
const turn = (a, x = 0, p = NEAR) => `translateX(${x}px) perspective(${p}px) rotateY(${-a}deg)`;
function measure() {
  if (state !== 'shut') return;
  W = root.clientWidth; H = innerHeight; NEAR = Math.max(760, W * 1.5); FAR = W * (W > 760 ? 3.4 : 5);
  WIDE = W > 760 ? clamp(W * 0.36, 280, 640) : W * 0.5; OPEN = angle(W - EDGE, NEAR);
  WAY = Math.round(H * (W > 760 ? 0.9 : 0.7)); END = leaf.offsetHeight - H;
  left = root.getBoundingClientRect().left; world.style.left = -left + 'px'; world.style.width = innerWidth + 'px'; // as wide as it will be once the scrollbar is gone, so that it does not move
  way.style.height = WAY + 'px'; leaf.style.top = -END + 'px';
  parts[1].style.setProperty('--cut', Math.max(0, END - parts[1].offsetTop + parts[0].offsetHeight - 2) + 'px'); // on a low window it runs up under the bar
  lay();
}

/* ---------- the last screen follows the scroll ---------- */
let state = 'shut', a = 0, v = 0, goal = 0, raf = 0, last = 0, drag = null, soon = false;
const along = () => clamp((scrollY - END) / WAY, 0, 1);
const lens = (p) => FAR + (NEAR * 1.35 - FAR) * p; // far away while the lines should stay level, closer as it opens
const now = () => { const p = along(), q = lens(p); return p ? [clamp(angle(WIDE * p ** 1.2, q) + a, 0, 80), q] : [0, q]; };
function lay() {
  if (state !== 'shut' || !W) return;
  if (scrollY > END - H * 1.2) wake();
  const [n, q] = now(), on = n > 0.02;
  if (on || root.classList.contains('ajar')) {
    const tops = on && parts.map((e) => [W - e.offsetLeft, H / 2 - e.offsetTop + END]);
    parts.forEach((e, i) => { e.style.transformOrigin = on ? `${tops[i][0]}px ${tops[i][1]}px` : ''; e.style.transform = on ? turn(n, 0, q) : ''; });
    world.style.setProperty('--gap', (on ? gapOf(n, q) + left : 0).toFixed(1) + 'px');
    root.classList.toggle('ajar', on); root.classList.toggle('half', along() > 0.3);
  }
  if (!soon && along() > 0.45 && ready) { soon = true; post('soon'); }
}
const step = (t) => { // the hand on the door: a small push on top of the scroll
  const d = Math.min(0.032, (t - last) / 1000 || 0.016); last = t;
  if (drag) { a += (goal - a) * Math.min(1, d * 26); v = 0; } else { v += ((goal - a) * 90 - v * 15) * d; a += v * d; }
  const done = !drag && Math.abs(goal - a) < 0.01 && Math.abs(v) < 0.05;
  if (done) { a = goal; v = 0; }
  lay(); raf = done ? 0 : requestAnimationFrame(step);
};
const to = (g) => { goal = g; if (state === 'shut' && !raf) { last = performance.now(); raf = requestAnimationFrame(step); } };
let tick = 0;
addEventListener('scroll', () => { if (state === 'shut' && W && !raf && !tick) tick = requestAnimationFrame(() => { tick = 0; lay(); }); }, { passive: true });
addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse' || state !== 'shut' || drag) return; const [n, q] = now(), x = e.clientX - root.getBoundingClientRect().left, on = n > 2 && x < gapOf(n, q) + 40; if ((goal > 0) !== on) to(on ? 5 : 0); }, { passive: true });
root.addEventListener('pointerleave', () => goal && !drag && to(0));

/* ---------- the games ---------- */
let frame = null, ready = false;
const post = (door) => frame?.contentWindow?.postMessage({ door, edge: back.offsetWidth || (W > 760 ? 84 : 62) }, '*');
function wake() {
  if (frame) return;
  for (const i of $$('img[data-src],source[data-srcset]', world)) { if (i.dataset.srcset) i.srcset = i.dataset.srcset; else i.src = i.dataset.src; }
  frame = document.createElement('iframe');
  frame.src = push.getAttribute('href'); frame.title = root.lang === 'en' ? 'The games' : 'الألعاب'; frame.tabIndex = -1; frame.allow = 'autoplay; fullscreen';
  $('.stage', world).append(frame);
  setTimeout(() => { if (!ready) world.classList.add('late'); }, 9000); // they did not come: offer them as a page of their own
}
addEventListener('message', (e) => {
  if (!frame || e.source !== frame.contentWindow) return;
  const m = e.data || {};
  if (m.door === 'ready') { ready = true; world.classList.remove('late'); world.classList.add('here'); post(state === 'open' ? 'open' : 'edge'); }
  if (m.door === 'busy') root.classList.toggle('busy', !!m.on);
  if (m.door === 'close') shut();
});

/* ---------- open and shut ---------- */
let from = 0, bar = 0, called = null;
const swing = (el, frames, duration, easing = 'cubic-bezier(.45,.02,.16,1)') => { const x = el.animate(frames, { duration, easing, fill: 'both' }); return x.finished.catch(() => {}).then(() => x); };
const shade = $('.shade', leaf), stage = $('.stage', world);
async function open(quick) {
  if (state !== 'shut') return; if (!W) measure();
  const [n, q] = now(); from = Math.min(scrollY, END); called = document.activeElement; state = 'moving'; cancelAnimationFrame(raf); raf = 0; drag = null; a = goal = v = 0;
  wake(); $('#sites')?.hidePopover?.();
  world.style.left = 0; bar = innerWidth - W; // the scrollbar goes, and the hinge ends on the window's edge
  leaf.style.width = W + 'px'; leaf.style.top = '0';
  root.classList.add('in', 'ajar'); world.classList.add('left');
  parts.forEach((e) => { e.style.transform = e.style.transformOrigin = ''; });
  leaf.style.transform = turn(n, left, q); page.scrollTop = from; page.inert = true;
  try { if (location.hash !== '#games') history.pushState(null, '', '#games'); } catch { /* some frames keep their address */ }
  swing(shade, [{ opacity: 0 }, { opacity: 1 }], 1300); if (n < 4) swing(stage, [{ transform: 'scale(1.09)' }, { transform: 'none' }], 1700);
  const x = await swing(leaf, [{ transform: turn(n, left, q) }, { transform: turn(OPEN, bar) }], quick ? 700 : 1500 - n * 8);
  leaf.style.transform = turn(OPEN, bar); x.cancel();
  state = 'open'; root.classList.add('opened'); frame.tabIndex = 0;
  if (ready) post('open'); back.focus({ preventScroll: true });
}
async function shut(quiet) { // back to the page itself, flat, at the place it was left; from the end that is the last screen
  if (state !== 'open') return;
  state = 'moving'; post('away'); root.classList.remove('opened', 'busy'); frame.tabIndex = -1;
  swing(shade, [{ opacity: 1 }, { opacity: 0 }], 1000);
  const x = await swing(leaf, [{ transform: turn(OPEN, bar) }, { transform: turn(0, left) }], 1150, 'cubic-bezier(.4,.05,.3,1)');
  leaf.style.transform = leaf.style.width = ''; x.cancel(); page.inert = false; root.classList.remove('in', 'ajar', 'half'); world.classList.remove('left');
  leaf.style.top = -END + 'px'; scrollTo({ top: from, behavior: 'instant' }); state = 'shut'; measure();
  if (!quiet) { try { if (location.hash === '#games') history.replaceState(null, '', location.pathname + location.search); } catch { /* the same */ } }
  (called && called !== document.body && called !== push && page.contains(called) ? called : $('.kick')).focus({ preventScroll: true });
}

/* ---------- hands ---------- */
let moved = false;
for (const el of [push, $('.slit', world)]) {
  el.addEventListener('pointerdown', (e) => { if (state !== 'shut' || e.button || !W) return; moved = false; const [n, q] = now(); drag = { x: e.clientX, g: gapOf(n, q), n: n - a, q }; el.setPointerCapture(e.pointerId); });
  el.addEventListener('pointermove', (e) => { if (!drag) return; const d = e.clientX - drag.x; if (!moved && Math.abs(d) < 6) return; moved = true; to(angle(clamp(drag.g + d, 0, W * 0.86), drag.q) - drag.n); });
  el.addEventListener('pointerup', (e) => { if (!drag) return; const d = e.clientX - drag.x; drag = null; if (moved) { if (d > Math.min(110, W * 0.18)) open(); else to(0); } });
  el.addEventListener('pointercancel', () => { drag = null; to(0); });
  el.addEventListener('click', (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); if (moved) { moved = false; return; } open(); });
  el.addEventListener('dragstart', (e) => e.preventDefault());
}
for (const l of $$('[data-door]')) { l.addEventListener('click', (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); open(); }); l.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && wake()); }
back.addEventListener('click', () => shut()); leaf.addEventListener('click', () => state === 'open' && shut());
addEventListener('keydown', (e) => { if (e.key === 'Escape' && state === 'open') { if (ready) post('esc'); else shut(); } });
addEventListener('popstate', () => { if (location.hash !== '#games') shut(true); else open(true); });
addEventListener('resize', () => { if (state === 'open') { W = innerWidth; world.style.width = W + 'px'; H = innerHeight; NEAR = Math.max(760, W * 1.5); OPEN = angle(W - EDGE, NEAR); bar = 0; leaf.style.width = W + 'px'; leaf.style.transform = turn(OPEN); post('edge'); } else measure(); });

/* ---------- once the page is laid out and quiet ---------- */
const begin = async () => {
  await new Promise((r) => (window.requestIdleCallback ? requestIdleCallback(r, { timeout: 1200 }) : setTimeout(r, 200)));
  root.classList.add('set'); measure(); new ResizeObserver(() => measure()).observe(page); // pictures arrive and headlines change: the end moves
  if (location.hash === '#games') { await wait(250); open(true); }
};
document.readyState === 'complete' ? begin() : addEventListener('load', begin, { once: true });
