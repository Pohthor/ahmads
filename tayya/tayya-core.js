/* Tayya core: shapes a word, turns it into real paper strips, folds them in 3D and writes the cutting plan */
(function () {
  const D = window.TAYYA, T = {}; window.Tayya = T;
  T.t = D.t;
  const AR = c => (c >= 0x621 && c <= 0x6d5) && !(c >= 0x660 && c <= 0x66d);
  const isMark = n => D.g[n] && D.g[n].m;

  /* ---------- shaping: joining forms, lam-alef, marks, a little kerning ---------- */
  function shapeRun(chars, rtl) {
    let it = [];
    for (const ch of chars) { const n = D.cmap[ch.codePointAt(0)]; if (n && D.g[n]) it.push({ n, ch }); }
    if (rtl) {
      const base = it.filter(q => !isMark(q.n));
      base.forEach((q, i) => {
        const f = D.forms[q.n] || {}, pv = base[i - 1], nx = base[i + 1];
        const pj = pv && (pv.n === 'uni0640' || (D.forms[pv.n] || {}).i), nj = nx && (nx.n === 'uni0640' || (D.forms[nx.n] || {}).f);
        q.join = [!!(pj && (f.f || q.n === 'uni0640')), !!(nj && (f.i || q.n === 'uni0640'))];
      });
      for (let i = 0; i < base.length - 1; i++) {
        const l = D.lig[base[i + 1].n];
        if (base[i].n === 'uni0644' && l && base[i].join[1]) { base[i].g = base[i].join[0] ? l + '.fina' : l; base[i + 1].skip = 1; i++; }
      }
      base.forEach(q => { if (q.g || q.skip) return; const f = D.forms[q.n] || {}, [r, l] = q.join; q.g = r && l ? f.m || q.n : r ? f.f || q.n : l ? f.i || q.n : q.n; });
      it = it.filter(q => !q.skip); it.forEach(q => q.g = q.g || q.n);
    } else it.forEach(q => q.g = q.n);
    return it;
  }
  T.layout = function (text) {
    /* returns glyphs with x offsets, in visual order, left = 0 */
    const runs = []; let cur = '', kind = null;
    for (const ch of text) {
      const c = ch.codePointAt(0), k = AR(c) ? 'R' : /[A-Za-z0-9\u00c0-\u024f\u0660-\u0669]/.test(ch) ? 'L' : null;
      if (k && kind && k !== kind) { runs.push([kind, cur]); cur = ''; }
      if (k) kind = k; cur += ch;
    }
    runs.push([kind || 'R', cur]);
    const para = runs.some(r => r[0] === 'R') ? 'R' : 'L', out = []; let x = 0;
    const vis = para === 'R' ? runs.slice().reverse() : runs;
    for (const [k, s] of vis) {
      const it = shapeRun([...s], k === 'R'); const pos = []; let w = 0;
      if (k === 'R') {
        let prev = null, anchor = null;
        for (const q of it) {
          const g = D.g[q.g]; if (!g) continue;
          if (g.m) { if (anchor) { const lo = g.m[2], a = lo ? anchor.b : anchor.t, y = a[1] + (lo ? -D.up : D.up); pos.push({ q, x: anchor.x + a[0], y, mark: 1 }); if (lo) anchor.b = [a[0], y + g.m[1]]; else anchor.t = [a[0], y + g.m[1]]; } continue; }
          let kr = 0; const pn = prev && prev.g.replace('.fina', '');
          if (prev && D.kern.reh.includes(pn)) kr = D.kern.low.includes(q.g) ? D.kern.kl : D.kern.up.includes(q.g) ? D.kern.ku : 0;
          w += kr + g.a; anchor = { x: -w, t: g.t || [0, 0], b: g.b || [0, 0] }; pos.push({ q, x: -w, y: 0 }); prev = q;
        }
        pos.forEach(o => o.x += w);
      } else for (const q of it) { const g = D.g[q.g]; if (!g || g.m) continue; pos.push({ q, x: w, y: 0 }); w += g.a; }
      pos.forEach(o => out.push({ g: o.q.g, x: x + o.x, y: o.y, mark: o.mark })); x += w;
    }
    return { glyphs: out, width: x };
  };

  /* ---------- strips: letters that connect share one long strip ---------- */
  T.strips = function (lay) {
    const S = [], dots = [], extra = [];
    lay.glyphs.forEach((o, gi) => {
      const g = D.g[o.g]; if (!g) return;
      (g.s || []).forEach((s, k) => {
        const pts = []; for (let i = 0; i < s.p.length; i += 2) pts.push([s.p[i] + o.x, s.p[i + 1] + o.y]);
        const L = !o.mark && s.p.some((v, i) => i % 2 === 0 && v < 0) && pts[pts.length - 1][0] < o.x, R = !o.mark && pts[0][0] > o.x + g.a;
        S.push({ pts, th: s.h, u: s.u, v: s.v, c: s.c, e: s.e, L, R, bx: o.x, ax: o.x + g.a, k: gi * 20 + k, gi, mark: o.mark });
      });
      (g.d || []).forEach(d => dots.push([d[0] + o.x, d[1] + o.y, d[2], gi]));
      (g.x || []).forEach(e => { const p = []; for (let i = 0; i < e.length; i += 2) p.push([e[i] + o.x, e[i + 1] + o.y]); extra.push(p); });
    });
    for (let go = true; go;) {
      go = false;
      for (const a of S) {
        if (!a.L) continue; const b = S.find(q => q !== a && q.R && Math.abs(q.ax - a.bx) < 2); if (!b) { a.L = false; continue; }
        a.pts = a.pts.slice(0, -1).concat(b.pts.slice(1)); a.v = b.v; a.e = b.e; a.L = b.L; a.bx = b.bx; a.long = 1;
        S.splice(S.indexOf(b), 1); go = true; break;
      }
    }
    S.forEach(s => { s.pts = s.pts.filter((q, i, A) => { if (!i || i === A.length - 1) return true; const a = A[i - 1], b = A[i + 1]; return Math.abs((q[0] - a[0]) * (b[1] - q[1]) - (q[1] - a[1]) * (b[0] - q[0])) > 1; }); });
    return { S, dots, extra, width: lay.width };
  };

  /* ---------- geometry of one strip ---------- */
  const nm = (x, y) => { const l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
  const isect = (p, d, q, e) => { const n = d[0] * e[1] - d[1] * e[0], u = ((q[0] - p[0]) * e[1] - (q[1] - p[1]) * e[0]) / n; return [p[0] + d[0] * u, p[1] + d[1] * u]; };
  function facets(s) {
    const h = s.th / 2, P = s.pts, n = P.length, dir = [], F = [];
    for (let i = 0; i < n - 1; i++) dir.push(nm(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]));
    const cor = i => { const C = P[i], a = dir[i - 1], b = dir[i], cr = a[0] * b[1] - a[1] * b[0], th = Math.atan2(Math.abs(cr), a[0] * b[0] + a[1] * b[1]), m = nm(a[0] + b[0], a[1] + b[1]), u = h / Math.sin(th / 2); return { P1: [C[0] + u * m[0], C[1] + u * m[1]], P2: [C[0] - u * m[0], C[1] - u * m[1]], left: cr > 0, th }; };
    const tuck = (d, cap, nl) => { const dg = Math.abs(d[0]) > .12 && Math.abs(d[1]) > .12; return [(h - 7) / (dg ? Math.abs(d[1]) : 1), dg ? [1, 0] : cap || nl]; };
    for (let i = 0; i < n - 1; i++) {
      const d = dir[i], nl = [-d[1], d[0]], A = P[i], B = P[i + 1], eL = [A[0] + nl[0] * h, A[1] + nl[1] * h], eR = [A[0] - nl[0] * h, A[1] - nl[1] * h]; let st, en, k0 = null;
      if (!i) { let q = A, c = s.c || nl; if (s.u) { const t = tuck(d, s.c, nl); c = t[1]; q = [A[0] + d[0] * t[0], A[1] + d[1] * t[0]]; } st = [isect(eR, d, q, c), isect(eL, d, q, c)]; }
      else { const k = cor(i); st = k.left ? [k.P1, k.P2] : [k.P2, k.P1]; k0 = [k.P2, k.P1]; }
      if (i === n - 2) { let q = B, c = s.e || nl; if (s.v) { const t = tuck(d, s.e, nl); c = t[1]; q = [B[0] - d[0] * t[0], B[1] - d[1] * t[0]]; } en = [isect(eL, d, q, c), isect(eR, d, q, c)]; }
      else { const k = cor(i + 1); en = k.left ? [k.P1, k.P2] : [k.P2, k.P1]; }
      F.push({ poly: [...st, ...en], crease: k0, d, len: Math.hypot(B[0] - A[0], B[1] - A[1]), A, B });
    }
    return F;
  }
  const inside = (P, q, m) => { let s = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < .5) continue; const c = ((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0])) / l; if (Math.abs(c) <= m) continue; if (!s) s = Math.sign(c); else if (Math.sign(c) !== s) return false; } return true; };
  const box = P => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const q of P) { a = Math.min(a, q[0]); b = Math.min(b, q[1]); c = Math.max(c, q[0]); d = Math.max(d, q[1]); } return [a, b, c, d]; };

  /* a word ready to draw: facets with colour side, stacking order, strips and dots */
  T.build = function (text) {
    const lay = T.layout(text), W = T.strips(lay), all = [];
    W.S.forEach((s, si) => {
      s.F = facets(s); const n = s.F.length; let ref = 0, side = 0;
      const horiz = s.long ? s.F.findIndex(f => Math.abs(f.d[1]) < .1) : -1;
      if (horiz >= 0) ref = horiz; else if (s.v && !(s.u && n > 1)) { ref = n - 1; side = 1; } else if (s.u && n > 1) { ref = 0; side = 1; }
      else { let a = 0, b = 0; s.F.forEach((f, i) => i % 2 ? b += f.len : a += f.len); side = a >= b ? 0 : 1; }
      s.pr = s.u && s.v ? 0 : s.u || s.v ? 1 : 2;
      s.F.forEach((f, i) => { f.s = s; f.si = si; f.i = i; f.back = ((i - ref + side) % 2 + 2) % 2 === 1; f.box = box(f.poly); all.push(f); });
    });
    const above = (a, b) => {
      for (const [s, o, v] of [[b, a, true], [a, b, false]]) {
        if (s.i === 0 && s.s.u && inside(o.poly, s.s.pts[0], 1)) return v;
        if (s.i === s.s.F.length - 1 && s.s.v && inside(o.poly, s.s.pts[s.s.pts.length - 1], 1)) return v;
      }
      if (a.si === b.si) return a.i > b.i; if (a.s.pr !== b.s.pr) return a.s.pr > b.s.pr; return a.s.k < b.s.k;
    };
    const n = all.length, deg = new Array(n).fill(0), adj = all.map(() => []);
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const a = all[i].box, b = all[j].box; if (a[0] > b[2] + 2 || b[0] > a[2] + 2 || a[1] > b[3] + 2 || b[1] > a[3] + 2) continue;
      if (above(all[i], all[j])) { adj[j].push(i); deg[i]++; } else { adj[i].push(j); deg[j]++; }
    }
    const done = new Set(), ord = [];
    while (ord.length < n) { let k = -1; for (let i = 0; i < n; i++) if (!done.has(i) && (k < 0 || deg[i] < deg[k])) k = i; done.add(k); ord.push(k); adj[k].forEach(j => deg[j]--); }
    ord.forEach((k, z) => all[k].z = z);
    /* interlocked flaps: a layer that is drawn later but tucked under an earlier one */
    for (let i = 0; i < n; i++) for (const j of adj[i]) if (all[j].z < all[i].z) (all[i].under = all[i].under || []).push(all[j]);
    let bb = [1e9, 1e9, -1e9, -1e9]; const eat = b => bb = [Math.min(bb[0], b[0]), Math.min(bb[1], b[1]), Math.max(bb[2], b[2]), Math.max(bb[3], b[3])];
    all.forEach(f => eat(f.box)); W.dots.forEach(d => eat([d[0], d[1], d[0] + d[2], d[1] + d[2]])); W.extra.forEach(p => eat(box(p)));
    return { text, width: lay.width, strips: W.S, facets: ord.map(k => all[k]), dots: W.dots, extra: W.extra, box: bb };
  };

  /* ---------- 3D folding ---------- */
  function rot(p, a, b, ang) { /* rotate p about the axis a->b lying in the sheet */
    const u = nm(b[0] - a[0], b[1] - a[1]), x = p[0] - a[0], y = p[1] - a[1], z = p[2], c = Math.cos(ang), s = Math.sin(ang), k = (u[0] * x + u[1] * y) * (1 - c);
    return [a[0] + x * c + u[1] * z * s + u[0] * k, a[1] + y * c - u[0] * z * s + u[1] * k, z * c + (u[0] * y - u[1] * x) * s];
  }
  const ease = x => x <= 0 ? 0 : x >= 1 ? 1 : x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), back = x => { const c = 1.7; return x <= 0 ? 0 : x >= 1 ? 1 : 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
  T.ease = ease; T.clamp = clamp;
  T.mix = (a, b, k) => { const p = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)); const x = p(a), y = p(b); return 'rgb(' + x.map((v, i) => Math.round(v + (y[i] - v) * k)).join(',') + ')'; };
  /* progress 0..1: flat ribbons -> folded word */
  T.pose = function (w, pr) {
    const out = [], nS = w.strips.length;
    w.strips.forEach((s, si) => {
      const folds = s.F.length - 1, delay = .28 * (s.pts[0][0] < w.width ? 1 - clamp(s.pts[0][0] / (w.width || 1), 0, 1) : 0) * .9, p = clamp((pr - delay) / (1 - .28), 0, 1);
      const ang = s.F.map((f, i) => { if (!i) return 0; const a = (i - 1) / Math.max(1, folds) * .72, q = clamp((p - .06 - a) / (.94 - .72 + .12), 0, 1); return Math.PI * (1 - ease(q)); });
      s.F.forEach((f, i) => {
        let P = f.poly.map(q => [q[0], q[1], 0]);
        if (!folds) { const g = back(clamp((p - .45) / .4, 0, 1)), o = s.v ? f.B : s.u ? f.A : [(f.A[0] + f.B[0]) / 2, (f.A[1] + f.B[1]) / 2]; P = P.map(q => { const t = (q[0] - o[0]) * f.d[0] + (q[1] - o[1]) * f.d[1]; return [q[0] - f.d[0] * t * (1 - g), q[1] - f.d[1] * t * (1 - g), 0]; }); if (g < .01) return; }
        let lift = 0;
        for (let k = i; k > 0; k--) {
          const c = s.F[k].crease, mid = s.F[k].poly.reduce((a, q) => [a[0] + q[0] / s.F[k].poly.length, a[1] + q[1] / s.F[k].poly.length], [0, 0]);
          const side = (c[1][0] - c[0][0]) * (mid[1] - c[0][1]) - (c[1][1] - c[0][1]) * (mid[0] - c[0][0]), a = ang[k];
          if (a > 1e-4) P = P.map(q => rot(q, c[0], c[1], side > 0 ? a : -a));
        }
        out.push({ f, P, ang: ang[i], z: f.z });
      });
    });
    return out;
  };
  /* draw on a 2D canvas. o: {x,y,scale,tilt,turn,pal,shadow,progress,persp} ; (x,y) = where the baseline-left of the word goes */
  T.draw = function (ctx, w, o) {
    const pr = o.progress == null ? 1 : o.progress, S = o.scale, pal = o.pal, cx = w.width / 2, cy = 200, tl = (o.tilt || 0), tn = o.turn || 0, ct = Math.cos(tl), st = Math.sin(tl), cn = Math.cos(tn), sn = Math.sin(tn), dist = o.persp || 5200;
    const proj = q => { let x = q[0] - cx, y = q[1] - cy, z = q[2]; let x1 = x * cn + z * sn, z1 = -x * sn + z * cn; let y1 = y * ct - z1 * st, z2 = y * st + z1 * ct; const k = dist / (dist - z2); return [o.x + (cx + x1 * k) * S, o.y - (cy + y1 * k) * S, z2]; };
    const list = T.pose(w, pr);
    for (const it of list) {
      const Q = it.Q = it.P.map(proj), P = it.P; let a = 0; for (let i = 0; i < Q.length; i++) { const p = Q[i], q = Q[(i + 1) % Q.length]; a += p[0] * q[1] - q[0] * p[1]; }
      let a0 = 0; const R = it.f.poly; for (let i = 0; i < R.length; i++) { const p = R[i], q = R[(i + 1) % R.length]; a0 += p[0] * q[1] - q[0] * p[1]; }
      const flip = Math.sign(a) === Math.sign(a0); /* y axis is mirrored on screen */
      it.back = flip ? !it.f.back : it.f.back; it.h = P.reduce((s, q) => s + q[2], 0) / P.length;
      const e1 = [P[1][0] - P[0][0], P[1][1] - P[0][1], P[1][2] - P[0][2]], e2 = [P[2][0] - P[0][0], P[2][1] - P[0][1], P[2][2] - P[0][2]]; let N = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]]; const l = Math.hypot(...N) || 1; N = N.map(v => v / l); if (N[2] < 0) N = N.map(v => -v);
      it.lit = N[0] * -.34 + N[1] * .42 + N[2] * .84; it.depth = it.h + it.z * .6;
    }
    list.sort((a, b) => a.depth - b.depth);
    const sh = o.shadow == null ? 1 : o.shadow;
    ctx.save(); ctx.lineJoin = 'round';
    const path = Q => { ctx.beginPath(); Q.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.closePath(); };
    for (const it of list) {
      const c = it.back ? pal.back : pal.front, k = clamp((it.lit - .84), -1, .3), up = clamp(it.h / 420, 0, 1);
      ctx.fillStyle = k < 0 ? T.mix(c, '#0a0a18', Math.min(.55, -k * .8)) : T.mix(c, '#ffffff', k * .5);
      if (sh) { ctx.shadowColor = 'rgba(8,8,26,' + (.42 - .2 * up) * sh + ')'; ctx.shadowBlur = (T.t * .24 + up * 90) * S * (o.dpr || 1); ctx.shadowOffsetX = up * 60 * S * (o.dpr || 1); ctx.shadowOffsetY = (T.t * .03 + up * 90) * S * (o.dpr || 1); }
      const cov = it.f.under && it.h < 30 && Math.abs(it.lit - .84) < .05 ? it.f.under.map(u => list.find(q => q.f === u)).filter(q => q && q.h < 30) : null;
      if (cov && cov.length) { /* tucked end: paint around the covering strip, then let that strip shade it */
        const R = 1e5, outer = () => { ctx.beginPath(); ctx.rect(-R, -R, 2 * R, 2 * R); cov.forEach(c => { c.Q.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.closePath(); }); };
        ctx.save(); outer(); ctx.clip('evenodd'); path(it.Q); ctx.fill(); ctx.shadowColor = 'transparent'; path(it.Q); ctx.clip();
        if (sh) { ctx.shadowColor = 'rgba(8,8,26,' + .42 * sh + ')'; ctx.shadowBlur = T.t * .24 * S * (o.dpr || 1); ctx.shadowOffsetX = 0; ctx.shadowOffsetY = 0; cov.forEach(c => { path(c.Q); ctx.fillStyle = '#000'; ctx.fill(); }); }
        ctx.restore(); ctx.shadowColor = 'transparent';
      } else { path(it.Q); ctx.fill(); ctx.shadowColor = 'transparent'; }
      if (it.f.crease && it.Q.length === 4) { const a = it.Q[0], b = it.Q[1]; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.strokeStyle = 'rgba(255,255,255,.34)'; ctx.lineWidth = Math.max(.6, T.t * .035 * S); ctx.stroke(); }
    }
    const dp = back(clamp((pr - .72) / .24, 0, 1));
    if (dp > 0) {
      w.dots.forEach((d, i) => {
        const g = back(clamp((pr - .70 - .1 * (1 - d[0] / (w.width || 1))) / .18, 0, 1)); if (g <= 0) return;
        const z = d[2], X = d[0] + z / 2, Y = d[1] + z / 2, r = z / 2 * g, e = z * .42 * g, q = (x, y) => proj([X + x, Y + y, (1 - g) * 500]);
        ctx.fillStyle = pal.dot || pal.front; if (sh) { ctx.shadowColor = 'rgba(8,8,26,' + .32 * sh + ')'; ctx.shadowBlur = T.t * .14 * S * (o.dpr || 1); ctx.shadowOffsetY = T.t * .03 * S; ctx.shadowOffsetX = 0; }
        path([q(-r, -r), q(-r, r - e), q(-r + e, r), q(r, r), q(r, -r)]); ctx.fill();
        ctx.fillStyle = pal.ear || pal.back; ctx.shadowColor = sh ? 'rgba(8,8,26,.5)' : 'transparent'; ctx.shadowBlur = T.t * .1 * S * (o.dpr || 1); path([q(-r, r - e), q(-r + e, r), q(-r + e, r - e)]); ctx.fill(); ctx.shadowColor = 'transparent';
      });
      ctx.globalAlpha = clamp(dp, 0, 1); ctx.fillStyle = pal.dot || pal.front; w.extra.forEach(p => { path(p.map(q => proj([q[0], q[1], 0]))); ctx.fill(); }); ctx.globalAlpha = 1;
    }
    ctx.restore(); return list;
  };
  T.PAL = [
    { id: 0, en: 'Duplex', ar: 'دوبلكس', front: '#F2411F', back: '#B7B0A4', bg: '#ffffff' }, { id: 1, en: 'Blueprint', ar: 'مخطط', front: '#1D3FEE', back: '#8DA5FF', bg: '#ffffff' },
    { id: 2, en: 'Kraft', ar: 'كرافت', front: '#A66A34', back: '#D9B07C', dot: '#7A4720', ear: '#D9B07C', bg: '#ffffff' }, { id: 3, en: 'Night', ar: 'ليل', front: '#F4F1EA', back: '#F7B52C', dot: '#F7B52C', ear: '#F4F1EA', bg: '#16131F', dark: 1 },
    { id: 4, en: 'Mint', ar: 'نعناع', front: '#0B6B55', back: '#5FC9A0', bg: '#ffffff' }, { id: 5, en: 'Rose', ar: 'وردي', front: '#E22B6B', back: '#FF9ABB', bg: '#ffffff' }, { id: 6, en: 'Mono', ar: 'أحادي', front: '#17171C', back: '#8D8D96', bg: '#ffffff' }];

  /* ---------- cutting plan: every strip laid flat, creases at true angles ---------- */
  T.plan = function (w, mm) { /* mm = strip width */
    const k = mm / T.t, out = [];
    w.strips.forEach((s, i) => {
      const f = s.th / T.t, W = s.th * k; let u = 0; const cre = []; let par = 1;
      const ends = [s.c, s.e];
      for (let j = 0; j < s.F.length; j++) {
        let len = s.F[j].len; if (!j && s.u) len -= 0; u += len * k;
        if (j < s.F.length - 1) { const a = s.F[j].d, b = s.F[j + 1].d, cr = a[0] * b[1] - a[1] * b[0], th = Math.atan2(Math.abs(cr), a[0] * b[0] + a[1] * b[1]), sg = Math.sign(cr) * par; cre.push({ at: u, half: W / 2 / Math.tan(th / 2) * sg, turn: Math.round(th * 180 / Math.PI), type: par > 0 ? 'V' : 'M' }); par = -par; }
      }
      out.push({ id: i + 1, w: W, len: u, cre, mark: !!s.mark, gi: s.gi });
    });
    out.sort((a, b) => b.len - a.len); out.forEach((s, i) => s.id = i + 1);
    const dots = w.dots.map(d => d[2] * k); return { strips: out, dots, mm };
  };
})();
