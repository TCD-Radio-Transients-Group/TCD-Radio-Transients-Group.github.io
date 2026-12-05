// Pulsar model: a rotating neutron star (spin axis vertical), dipole field lines,
// two radio beams about the magnetic axis, and the pulse trace an observer records.
// Modelled on PSR B0329+54 (P = 0.714519 s). Geometry is illustrative.
(() => {
  const root = document.querySelector('[data-pulsar]');
  if (!root) return;
  const model = root.querySelector('.plate__model');
  const trace = root.querySelector('.plate__trace');
  const slider = root.querySelector('#los');
  const out = root.querySelector('#los-out');
  const rtBtn = root.querySelector('[data-realtime]');
  const speedOut = root.querySelector('[data-speed-out]');

  const P = 0.714519;                 // spin period, seconds
  const ALPHA = 45 * Math.PI / 180;   // magnetic inclination
  const RHO = 13 * Math.PI / 180;     // beam half-angle
  const SIGMA = RHO / 2.2;            // pulse width in angle
  const WINDOW = 3;                   // seconds of pulsar time on the trace

  const css = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  let C = {};
  const readColours = () => {
    C = { ink: css('--color-ink'), ink2: css('--color-ink-2'), muted: css('--color-muted'), rule: css('--color-rule'), rule2: css('--color-rule-2'), accent: css('--color-accent'), accentText: css('--color-accent-text'), sheet: css('--color-sheet') };
  };

  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const state = { t: 0.18, speed: 0.5, held: reduce.matches, seen: true, hover: false, zeta: +slider.value * Math.PI / 180, last: null };

  // vectors
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
  const scale = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]); return [a[0] / l, a[1] / l, a[2] / l]; };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

  const magAxis = (t) => { const ph = 2 * Math.PI * t / P; return [Math.sin(ALPHA) * Math.cos(ph), Math.sin(ALPHA) * Math.sin(ph), Math.cos(ALPHA)]; };
  const view = () => [Math.sin(state.zeta), 0, Math.cos(state.zeta)];

  // deterministic noise so the trace does not shimmer
  const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const intensity = (t) => {
    const v = view();
    const m = magAxis(t);
    const a1 = Math.acos(Math.max(-1, Math.min(1, dot(m, v))));
    const a2 = Math.PI - a1;
    const rot = Math.floor(t / P);
    const amp = 0.55 + 0.45 * hash(rot);           // pulse-to-pulse variation
    const s = amp * (Math.exp(-(a1 * a1) / (2 * SIGMA * SIGMA)) + 0.6 * Math.exp(-(a2 * a2) / (2 * SIGMA * SIGMA)));
    const n = (hash(Math.floor(t * 400)) - 0.5) * 0.07;
    return s + n;
  };

  // canvas setup
  const fit = (cv) => {
    const r = cv.getBoundingClientRect();
    const d = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.max(1, Math.round(r.width * d));
    cv.height = Math.max(1, Math.round(r.height * d));
    const ctx = cv.getContext('2d');
    ctx.setTransform(d, 0, 0, d, 0, 0);
    return { ctx, w: r.width, h: r.height };
  };
  let M, T;
  const resize = () => { readColours(); M = fit(model); T = fit(trace); draw(); };

  // convex hull (monotone chain) for beam silhouettes
  const hull = (pts) => {
    pts = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const c = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const lo = [], up = [];
    for (const p of pts) { while (lo.length >= 2 && c(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
    for (let i = pts.length - 1; i >= 0; i--) { const p = pts[i]; while (up.length >= 2 && c(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
    return lo.slice(0, -1).concat(up.slice(0, -1));
  };

  const drawModel = () => {
    const { ctx, w, h } = M;
    ctx.clearRect(0, 0, w, h);
    const v = view();
    const up = Math.abs(state.zeta) < 1e-3 ? [-1, 0, 0] : norm(add([0, 0, 1], v, -v[2]));
    const right = cross(up, v);
    const s = Math.min(h / 2 / 3.9, w / 2 / 4.2);
    const cx = w / 2, cy = h / 2;
    const P2 = (p) => [cx + dot(p, right) * s, cy - dot(p, up) * s, dot(p, v)];
    const hidden = (p) => { const q = P2(p); const dx = (q[0] - cx) / s, dy = (q[1] - cy) / s; return q[2] < 0 && dx * dx + dy * dy < 1; };

    const m = magAxis(state.t);
    const e1 = norm(cross(m, [0, 0, 1]));
    const e2 = cross(m, e1);
    const ph = 2 * Math.PI * state.t / P;

    // beam glow when it crosses the line of sight
    const glow = (dir) => { const a = Math.acos(Math.max(-1, Math.min(1, dot(dir, v)))); return Math.exp(-(a * a) / (2 * (RHO * 1.2) ** 2)); };

    const beam = (dir) => {
      const b1 = norm(cross(dir, Math.abs(dir[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]));
      const b2 = cross(dir, b1);
      const L = 3.7, r = L * Math.tan(RHO);
      const ring = [];
      for (let i = 0; i < 40; i++) { const a = i / 40 * 2 * Math.PI; ring.push(P2(add(scale(dir, L), add(scale(b1, Math.cos(a) * r), scale(b2, Math.sin(a) * r))))); }
      const apex = P2([0, 0, 0]);
      const poly = hull(ring.concat([apex]).map((q) => [q[0], q[1]]));
      const g = glow(dir);
      ctx.save();
      ctx.beginPath(); poly.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.closePath();
      ctx.fillStyle = C.accent; ctx.globalAlpha = 0.28 + 0.5 * g; ctx.fill();
      ctx.globalAlpha = 0.9; ctx.strokeStyle = C.accentText; ctx.lineWidth = 1.25 + g; ctx.stroke();
      ctx.beginPath(); ring.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.closePath();
      ctx.globalAlpha = 0.6; ctx.lineWidth = 1; ctx.stroke();
      ctx.restore();
    };

    // spin axis, dashed
    const axisTop = P2([0, 0, 3.6]), axisBot = P2([0, 0, -3.6]);
    ctx.save(); ctx.setLineDash([6, 5]); ctx.strokeStyle = C.rule2; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(axisBot[0], axisBot[1]); ctx.lineTo(axisTop[0], axisTop[1]); ctx.stroke(); ctx.restore();

    // beams facing away go behind the star
    const beams = [m, scale(m, -1)].sort((a, b) => dot(a, v) - dot(b, v));
    if (dot(beams[0], v) < 0) beam(beams[0]);

    // field lines: dipole r = L sin^2(theta) in four planes about the magnetic axis
    const lines = [];
    for (const L of [1.9, 2.7, 3.5]) {
      const th0 = Math.asin(Math.sqrt(1 / L));
      for (let k = 0; k < 6; k++) {
        const psi = k / 6 * 2 * Math.PI;
        const dirp = add(scale(e1, Math.cos(psi)), scale(e2, Math.sin(psi)));
        const pts = [];
        for (let i = 0; i <= 64; i++) {
          const th = th0 + (Math.PI - 2 * th0) * i / 64;
          const r = L * Math.sin(th) ** 2;
          pts.push(scale(add(scale(m, Math.cos(th)), dirp, Math.sin(th)), r));
        }
        lines.push(pts);
      }
    }

    // star body
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, s, 0, 2 * Math.PI);
    ctx.fillStyle = C.sheet; ctx.fill();
    ctx.restore();

    // hidden graticule, dashed (technical drawing convention)
    const graticule = (front) => {
      ctx.save();
      ctx.strokeStyle = front ? C.ink : C.rule;
      ctx.lineWidth = front ? 1 : 1;
      if (!front) ctx.setLineDash([3, 4]);
      const seg = (a, b) => { const qa = P2(a), qb = P2(b); if ((qa[2] + qb[2] >= 0) !== front) return; ctx.moveTo(qa[0], qa[1]); ctx.lineTo(qb[0], qb[1]); };
      ctx.beginPath();
      for (let lon = 0; lon < 12; lon++) {
        const L0 = lon / 12 * 2 * Math.PI + ph;
        let prev = null;
        for (let i = 0; i <= 36; i++) {
          const th = i / 36 * Math.PI;
          const p = [Math.sin(th) * Math.cos(L0), Math.sin(th) * Math.sin(L0), Math.cos(th)];
          if (prev) seg(prev, p); prev = p;
        }
      }
      for (const lat of [-60, -30, 0, 30, 60]) {
        const z = Math.sin(lat * Math.PI / 180), rr = Math.cos(lat * Math.PI / 180);
        let prev = null;
        for (let i = 0; i <= 72; i++) {
          const a = i / 72 * 2 * Math.PI;
          const p = [rr * Math.cos(a), rr * Math.sin(a), z];
          if (prev) seg(prev, p); prev = p;
        }
      }
      ctx.stroke(); ctx.restore();
    };
    graticule(false);
    graticule(true);

    // outline
    ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, s, 0, 2 * Math.PI); ctx.strokeStyle = C.ink; ctx.lineWidth = 1.75; ctx.stroke(); ctx.restore();

    // field lines, occluded where behind the star
    ctx.save(); ctx.strokeStyle = C.ink2; ctx.lineWidth = 1;
    for (const pts of lines) {
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1], b = pts[i];
        const mid = scale(add(a, b), 0.5);
        if (hidden(mid)) continue;
        const qa = P2(a), qb = P2(b);
        ctx.globalAlpha = mid[0] * v[0] + mid[1] * v[1] + mid[2] * v[2] >= 0 ? 0.75 : 0.3;
        ctx.beginPath(); ctx.moveTo(qa[0], qa[1]); ctx.lineTo(qb[0], qb[1]); ctx.stroke();
      }
    }
    ctx.restore();

    // magnetic poles
    for (const pole of [m, scale(m, -1)]) {
      if (dot(pole, v) < 0) continue;
      const q = P2(pole);
      ctx.save(); ctx.beginPath(); ctx.arc(q[0], q[1], 3.5, 0, 2 * Math.PI); ctx.fillStyle = C.accentText; ctx.fill(); ctx.restore();
    }

    if (dot(beams[1], v) >= 0) beam(beams[1]);
    if (dot(beams[0], v) >= 0) beam(beams[0]);
  };

  const drawTrace = () => {
    const { ctx, w, h } = T;
    ctx.clearRect(0, 0, w, h);
    const padB = 18, top = 10, base = h - padB;
    // second ticks
    ctx.save();
    ctx.strokeStyle = C.rule; ctx.lineWidth = 1;
    ctx.fillStyle = C.muted; ctx.font = `12px ${css('--font-outlier')}`; ctx.textBaseline = 'alphabetic';
    for (let k = 0; k <= WINDOW; k++) {
      const x = w - (k / WINDOW) * w;
      ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x, base); ctx.stroke();
      const label = k === 0 ? 'now' : `${k} s ago`;
      ctx.textAlign = k === 0 ? 'right' : k === WINDOW ? 'left' : 'center';
      ctx.fillText(label, k === 0 ? w - 2 : k === WINDOW ? 2 : x, h - 3);
    }
    ctx.restore();
    // series
    ctx.save();
    ctx.strokeStyle = C.accentText; ctx.lineWidth = 2; ctx.lineJoin = 'round';
    ctx.beginPath();
    const n = Math.max(200, Math.round(w * 1.5));
    for (let i = 0; i <= n; i++) {
      const x = i / n * w;
      const t = state.t - WINDOW + (i / n) * WINDOW;
      const y = base - 4 - Math.max(-0.05, intensity(t)) * (base - top - 8);
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    ctx.stroke(); ctx.restore();
  };

  function draw() { if (M && T) { drawModel(); drawTrace(); } }

  const running = () => state.seen && !state.hover && !state.held;
  const frame = (now) => {
    if (state.last != null) state.t += Math.min(0.05, (now - state.last) / 1000) * state.speed;
    state.last = now;
    draw();
    if (running()) requestAnimationFrame(frame); else state.last = null;
  };
  const sync = () => {
    if (running() && state.last == null) requestAnimationFrame(frame);
  };

  slider.addEventListener('input', () => {
    state.zeta = +slider.value * Math.PI / 180;
    out.textContent = `${slider.value}°`;
    draw();
  });
  rtBtn.addEventListener('click', () => {
    const real = rtBtn.getAttribute('aria-pressed') !== 'true';
    rtBtn.setAttribute('aria-pressed', String(real));
    state.speed = real ? 1 : 0.5;
    speedOut.textContent = real ? 'real time' : 'half speed';
  });
  model.addEventListener('pointerenter', () => { state.hover = true; sync(); });
  model.addEventListener('pointerleave', () => { state.hover = false; sync(); });
  reduce.addEventListener('change', (e) => { state.held = e.matches; sync(); });
  new IntersectionObserver(([e]) => { state.seen = e.isIntersecting; sync(); }).observe(root);
  new ResizeObserver(resize).observe(model);

  out.textContent = `${slider.value}°`;
  resize();
  sync();
})();
