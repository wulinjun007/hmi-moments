/* Cobalt Horizon — interactive dot-field hero (vanilla canvas, no dependencies). */
(function () {
  'use strict';
  const canvas = document.getElementById('heroCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const rand = mulberry32(20261227);

  /* ---------- precomputed content ---------- */
  const stars = Array.from({ length: 180 }, () => ({
    x: 0.03 + rand() * 0.94,
    y: 0.04 + rand() * 0.56,
    s: 0.55 + rand() * 1.35,
    tw: rand() * TAU,
    sp: 0.35 + rand() * 0.9,
    cross: rand() > 0.84,
    warm: rand() > 0.82,
    depth: 0.3 + rand() * 0.7
  }));

  let W = 1, H = 1, DPR = 1;
  let geo = { cx: 0, cy: 0, R: 1, crest: 0, compact: false };
  let dots = [];
  let orbits = [];
  let running = false, raf = 0, startT = 0, inView = true;
  let visibleNow = true;
  const pointer = { x: 0.5, y: 0.46, tx: 0.5, ty: 0.46 };
  let pulse = { active: false, x: 0, y: 0, t0: 0 };
  let scrollP = 0;

  const glow = (() => {
    const s = 48, c = document.createElement('canvas');
    c.width = c.height = s;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.16, 'rgba(214,236,255,.95)');
    grad.addColorStop(0.4, 'rgba(110,168,255,.5)');
    grad.addColorStop(0.72, 'rgba(45,102,240,.14)');
    grad.addColorStop(1, 'rgba(37,99,235,0)');
    g.fillStyle = grad; g.fillRect(0, 0, s, s);
    return c;
  })();

  /* ---------- geometry ---------- */
  function layout() {
    const rect = canvas.getBoundingClientRect();
    W = Math.max(1, rect.width);
    H = Math.max(1, rect.height);
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    const compact = W < 700;
    const crest = H * (compact ? 0.645 : 0.585);
    const R = Math.max(W * (compact ? 0.74 : 0.63), H * (compact ? 0.52 : 0.65));
    geo = { cx: W * 0.5, cy: crest + R, R, crest, compact };
    buildDots();
    buildOrbits();
    draw(performance.now());
  }

  function buildDots() {
    dots = [];
    const { cx, cy, R, compact } = geo;
    const rings = compact ? 34 : 30;
    const step = R * (compact ? 0.025 : 0.019);
    for (let i = 0; i < rings; i++) {
      const rr = R - i * step * 1.12;
      if (rr < cy - H + 14) break;
      const aMax = Math.acos(clamp((cy - H + 16) / rr, -1, 1));
      const dth = Math.max(compact ? 0.05 : 0.012, (step * 0.98) / rr);
      const depth = i / (rings - 1);
      for (let th = -aMax; th <= aMax + 1e-6; th += dth) {
        const x = cx + rr * Math.sin(th);
        const y = cy - rr * Math.cos(th);
        if (x < -24 || x > W + 24 || y > H + 24) continue;
        const edge = Math.cos(clamp(th / Math.max(aMax, 0.001), -1, 1) * Math.PI * 0.5);
        const seed = rand();
        const size = (compact ? 0.56 : 0.62) + seed * 0.56;
        dots.push({
          x, y, s: size, depth, seed,
          base: (0.9 - depth * 0.6) * (0.42 + 0.58 * edge) * (0.74 + seed * 0.26),
          d: R - rr
        });
      }
    }
  }

  function buildOrbits() {
    const { cx, cy, R, crest, compact } = geo;
    orbits = [
      { ax: R * (compact ? 1.08 : 1.26), ay: R * (compact ? 0.19 : 0.18), rot: -0.12, cx, cy: crest + 4, speed: 0.085, phase: 0.45, alpha: 0.3, width: 1.1, sat: true, satSize: compact ? 22 : 28 },
      { ax: R * (compact ? 0.95 : 1.05), ay: R * 0.33, rot: 0.3, cx, cy: crest + 4, speed: -0.062, phase: 2.45, alpha: 0.15, width: 0.9, sat: compact, satSize: 20 },
      { ax: R * (compact ? 1.42 : 1.58), ay: R * 0.42, rot: -0.26, cx, cy: crest + 8, speed: 0.046, phase: 4.6, alpha: 0.1, width: 0.85, sat: true, satSize: compact ? 18 : 23 }
    ];
  }

  function orbitPoint(o, th) {
    const ex = o.ax * Math.cos(th), ey = o.ay * Math.sin(th);
    const c = Math.cos(o.rot), s = Math.sin(o.rot);
    return [o.cx + ex * c - ey * s, o.cy + ex * s + ey * c];
  }

  /* ---------- render ---------- */
  function draw(now) {
    if (!startT) startT = now;
    const t = (now - startT) / 1000;
    pointer.x += (pointer.tx - pointer.x) * 0.055;
    pointer.y += (pointer.ty - pointer.y) * 0.055;
    const px = pointer.x - 0.5, py = pointer.y - 0.5;
    const { cx, cy, R, crest } = geo;

    ctx.clearRect(0, 0, W, H);

    /* stars */
    for (const s of stars) {
      const a = (0.22 + 0.78 * Math.pow(Math.abs(Math.sin(t * s.sp + s.tw)), 1.5)) * (reduceQuery.matches ? 0.8 : 1);
      const x = s.x * W + px * 16 * s.depth;
      const y = s.y * H + py * 9 * s.depth;
      const rad = s.s;
      ctx.globalAlpha = a * (0.55 + s.depth * 0.45);
      ctx.fillStyle = s.warm ? '#ffe9d2' : '#dbe9ff';
      if (s.cross) {
        ctx.fillRect(x - rad * 2.4, y - 0.45, rad * 4.8, 0.9);
        ctx.fillRect(x - 0.45, y - rad * 2.4, 0.9, rad * 4.8);
        ctx.beginPath(); ctx.arc(x, y, rad * 0.72, 0, TAU); ctx.fill();
      } else {
        ctx.beginPath(); ctx.arc(x, y, rad, 0, TAU); ctx.fill();
      }
    }
    ctx.globalAlpha = 1;

    /* horizon atmosphere */
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const gx = cx + px * 22, gy = crest + 26 + py * 10;
    const glowGrad = ctx.createRadialGradient(gx, gy, 0, gx, gy, R * 1.08);
    glowGrad.addColorStop(0, 'rgba(86,146,255,.42)');
    glowGrad.addColorStop(0.24, 'rgba(45,106,246,.24)');
    glowGrad.addColorStop(0.52, 'rgba(29,78,216,.09)');
    glowGrad.addColorStop(1, 'rgba(7,11,24,0)');
    ctx.save();
    ctx.translate(gx, gy); ctx.scale(1.75, 0.56); ctx.translate(-gx, -gy);
    ctx.fillStyle = glowGrad;
    ctx.beginPath(); ctx.arc(gx, gy, R * 1.08, 0, TAU); ctx.fill();
    ctx.restore();
    ctx.restore();

    /* orbits */
    for (const o of orbits) {
      const ox = px * 12, oy = py * 5;
      ctx.save();
      ctx.translate(ox, oy);
      ctx.strokeStyle = `rgba(150,188,255,${o.alpha})`;
      ctx.lineWidth = o.width;
      ctx.beginPath();
      const steps = 90;
      for (let i = 0; i <= steps; i++) {
        const [x, y] = orbitPoint(o, (i / steps) * TAU);
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.closePath(); ctx.stroke();
      ctx.restore();
    }

    /* dome dot lattice */
    const ox = px * 16, oy = py * 7;
    const pulseAge = pulse.active ? (now - pulse.t0) / 1000 : 99;
    const pulseR = pulseAge * Math.min(W, H) * 1.15;
    const pulseA = Math.max(0, 1 - pulseAge / 1.15);
    for (const d of dots) {
      const k = 0.35 + d.depth * 0.65;
      let a = d.base * (0.84 + 0.16 * Math.sin(t * 0.75 + d.seed * 21));
      if (pulseA > 0) {
        const dx = d.x - pulse.x, dy = d.y - pulse.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const band = Math.abs(dist - pulseR);
        if (band < 84) a += pulseA * (1 - band / 84) * 0.7;
      }
      ctx.globalAlpha = clamp(a, 0, 1);
      ctx.fillStyle = d.depth < 0.18 ? '#eef6ff' : d.depth < 0.5 ? '#c2daff' : '#96b9ff';
      const size = d.s * 2;
      ctx.fillRect(d.x + ox * k, d.y + oy * k, size, size);
    }
    ctx.globalAlpha = 1;

    /* horizon crest line */
    const aMax = Math.acos(clamp((cy - H + 2) / R, -1, 1));
    const startA = -Math.PI / 2 - aMax, endA = -Math.PI / 2 + aMax;
    const lineGrad = ctx.createLinearGradient(cx - R, 0, cx + R, 0);
    lineGrad.addColorStop(0, 'rgba(90,140,255,0)');
    lineGrad.addColorStop(0.16, 'rgba(110,160,255,.5)');
    lineGrad.addColorStop(0.5, 'rgba(204,230,255,.95)');
    lineGrad.addColorStop(0.84, 'rgba(110,160,255,.5)');
    lineGrad.addColorStop(1, 'rgba(90,140,255,0)');
    ctx.save();
    ctx.translate(px * 18, py * 7);
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = lineGrad;
    ctx.lineCap = 'round';
    ctx.shadowColor = 'rgba(92,148,255,.9)';
    ctx.shadowBlur = 26;
    ctx.lineWidth = 7; ctx.globalAlpha = 0.34;
    ctx.beginPath(); ctx.arc(cx, cy, R, startA, endA); ctx.stroke();
    ctx.lineWidth = 1.6; ctx.globalAlpha = 0.95;
    ctx.beginPath(); ctx.arc(cx, cy, R, startA, endA); ctx.stroke();
    ctx.restore();

    /* orbit satellites */
    for (const o of orbits) {
      if (!o.sat) continue;
      const th = o.phase + t * o.speed;
      for (let j = 0; j < 10; j++) {
        const [tx, ty] = orbitPoint(o, th - Math.sign(o.speed) * j * 0.028);
        ctx.globalAlpha = (1 - j / 10) * 0.32;
        ctx.fillStyle = '#a7c8ff';
        ctx.beginPath(); ctx.arc(tx + ox, ty + oy, 1.9 - j * 0.14, 0, TAU); ctx.fill();
      }
      const [sx, sy] = orbitPoint(o, th);
      ctx.globalAlpha = 0.95;
      ctx.drawImage(glow, sx + ox - o.satSize / 2, sy + oy - o.satSize / 2, o.satSize, o.satSize);
      ctx.globalAlpha = 1;
    }

    /* click pulse ring */
    if (pulseA > 0) {
      ctx.save();
      ctx.strokeStyle = `rgba(160,200,255,${pulseA * 0.42})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(pulse.x, pulse.y, pulseR, 0, TAU); ctx.stroke();
      ctx.strokeStyle = `rgba(200,224,255,${pulseA * 0.22})`;
      ctx.beginPath(); ctx.arc(pulse.x, pulse.y, pulseR * 0.62, 0, TAU); ctx.stroke();
      ctx.restore();
    }
  }

  /* ---------- loop ---------- */
  function frame(now) {
    if (!running) return;
    draw(now);
    if (pulse.active && now - pulse.t0 > 1300) pulse.active = false;
    raf = requestAnimationFrame(frame);
  }
  function syncRunning() {
    const should = inView && visibleNow && !document.hidden && !reduceQuery.matches;
    if (should && !running) { running = true; startT = 0; raf = requestAnimationFrame(frame); }
    else if (!should && running) { running = false; cancelAnimationFrame(raf); }
    if (!should && reduceQuery.matches) draw(performance.now());
  }

  /* ---------- hero scroll parallax ---------- */
  const hero = document.querySelector('.hero');
  let scrollTick = false;
  function applyScroll() {
    scrollTick = false;
    if (!hero) return;
    const rect = hero.getBoundingClientRect();
    const span = Math.max(rect.height * 0.86, 1);
    const p = clamp(-rect.top / span, 0, 1.15);
    scrollP = p;
    if (reduceQuery.matches) {
      hero.style.removeProperty('--hero-shift');
      hero.style.removeProperty('--hero-opacity');
      return;
    }
    hero.style.setProperty('--hero-shift', (p * 78).toFixed(1) + 'px');
    hero.style.setProperty('--hero-opacity', Math.max(0.1, 1 - p * 1.16).toFixed(3));
  }
  function onScroll() {
    if (scrollTick) return;
    scrollTick = true;
    requestAnimationFrame(applyScroll);
  }

  /* ---------- events ---------- */
  function onResize() { layout(); syncRunning(); }
  window.addEventListener('resize', onResize, { passive: true });
  window.addEventListener('scroll', onScroll, { passive: true });
  document.addEventListener('visibilitychange', syncRunning);
  reduceQuery.addEventListener('change', () => { applyScroll(); syncRunning(); });

  if (hero) {
    hero.addEventListener('pointermove', (e) => {
      if (!finePointer.matches && e.pointerType !== 'mouse') return;
      const rect = hero.getBoundingClientRect();
      pointer.tx = clamp((e.clientX - rect.left) / rect.width, 0, 1);
      pointer.ty = clamp((e.clientY - rect.top) / rect.height, 0, 1);
    }, { passive: true });
    hero.addEventListener('pointerleave', () => { pointer.tx = 0.5; pointer.ty = 0.46; }, { passive: true });
    hero.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (e.target.closest('a, button, input, kbd')) return;
      const rect = hero.getBoundingClientRect();
      pulse = { active: true, x: e.clientX - rect.left, y: e.clientY - rect.top, t0: performance.now() };
    }, { passive: true });
  }

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      inView = entries.some((en) => en.isIntersecting);
      syncRunning();
    }, { rootMargin: '80px 0px', threshold: 0.01 });
    io.observe(hero || canvas);
  }
  if ('ResizeObserver' in window) new ResizeObserver(onResize).observe(canvas);

  /* ---------- boot ---------- */
  layout();
  applyScroll();
  syncRunning();
  if (reduceQuery.matches) draw(performance.now());
  document.documentElement.classList.add('hero-ready');
})();
