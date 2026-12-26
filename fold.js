// the folding engine of the typeface arrives only when its section is near
const me = document.querySelector('script[data-from]'), box = document.getElementById('own'), cv = document.getElementById('oc'), inp = document.getElementById('ow'), still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const load = (s) => new Promise((ok, no) => { const e = document.createElement('script'); e.src = me.dataset.from + s; e.onload = ok; e.onerror = no; document.head.append(e); });
let T, w, p = 0, raf = 0, last = 0, seen = false;
const draw = () => { const r = Math.min(devicePixelRatio || 1, 2), W = cv.width = cv.clientWidth * r, H = cv.height = cv.clientHeight * r, b = w.box, s = Math.min(W * .84 / Math.max(b[2] - b[0], 1300), H * .8 / Math.max(b[3] - b[1], 1100)); T.draw(cv.getContext('2d'), w, { progress: p, tilt: (1 - T.ease(p)) * .7, pal: { front: '#ffffff', back: '#17171c' }, scale: s, x: W / 2 - (b[0] + b[2]) / 2 * s, y: H / 2 + (b[1] + b[3]) / 2 * s, shadow: 1.1 }); };
const step = (t) => { p = Math.min(1, p + Math.min(48, t - (last || t)) / 2600); last = t; draw(); raf = p < 1 ? requestAnimationFrame(step) : 0; };
const fold = () => { const n = T.build(inp.value.trim() || me.dataset.word); if (!n.facets.length) return; w = n; cancelAnimationFrame(raf); last = 0; p = still ? 1 : 0; still ? draw() : raf = requestAnimationFrame(step); };
box.querySelector('form').addEventListener('submit', (e) => { e.preventDefault(); if (T) { fold(); inp.blur(); } });
new IntersectionObserver(async (L, io) => { if (seen || !L.some((e) => e.isIntersecting)) return; seen = true; io.disconnect(); await load('tayya-data.js'); await load('tayya-core.js'); T = window.Tayya; new IntersectionObserver((M, o) => { if (M.some((e) => e.isIntersecting)) { o.disconnect(); fold(); } }, { threshold: .35 }).observe(cv); }, { rootMargin: '900px' }).observe(box);
let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => w && draw(), 120); });
