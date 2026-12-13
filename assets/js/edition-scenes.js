/* LiveCeylon — living backdrop.
   The fixed layer behind every page is built from the page's own content:
     1. The photograph in view (or under the pointer) becomes a soft, colour-graded
        atmosphere that cross-fades as you scroll from story to story.
     2. A palette is read from that photograph and tints a category effect:
        science motes and constellations, circuit traces, an on-air spectrum,
        flowing pigment, fireflies and ripples, or stage spotlights.
     3. Those effects follow the content: they lean toward, aim at, or radiate from
        the item you are looking at, and react to scroll speed and the pointer.
   Everything is decorative (aria-hidden), pauses when the tab is hidden, adapts to
   slow devices, and settles to a still image under prefers-reduced-motion. */
(() => {
  'use strict';
  const doc = document, body = doc.body;
  if (!body || body.querySelector(':scope > .edition-scene')) return;

  const reduceMQ = matchMedia('(prefers-reduced-motion: reduce)');
  const coarse = matchMedia('(pointer: coarse)').matches;
  const inPages = /\/pages\//.test(location.pathname);
  const root = inPages ? '../' : '';
  const R = Math.random, TAU = Math.PI * 2;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = (dt, rate) => 1 - Math.exp(-dt * rate);
  const el = (tag, cls) => { const n = doc.createElement(tag); if (cls) n.className = cls; return n; };
  const theme = () => body.dataset.theme || body.dataset.edition || 'network';

  /* ---------- DOM ---------- */
  const host = el('div', 'edition-scene scn');
  host.setAttribute('aria-hidden', 'true');
  const photoWrap = el('div', 'scn-photos');
  const layers = [el('canvas', 'scn-photo'), el('canvas', 'scn-photo')];
  photoWrap.append(...layers);
  const fxCanvas = el('canvas', 'scn-fx');
  host.append(photoWrap, el('div', 'scn-veil'), fxCanvas);
  body.prepend(host);
  body.classList.add('has-page-scene');
  const fg = fxCanvas.getContext('2d');
  if (!fg) { host.remove(); return; }

  /* ---------- colour helpers ---------- */
  function parseColor(s, fb) {
    s = (s || '').trim();
    let m = s.match(/^#([0-9a-f]{3}|[0-9a-f]{6})/i);
    if (m) { let h = m[1]; if (h.length === 3) h = h.replace(/./g, c => c + c); const n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
    m = s.match(/rgba?\(\s*(\d+)[ ,]+(\d+)[ ,]+(\d+)/);
    return m ? [+m[1], +m[2], +m[3]] : fb;
  }
  function rgb2hsv(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
    let h = 0;
    if (d) { h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; if (h < 0) h += 360; }
    return [h, mx ? d / mx : 0, mx];
  }
  function hsv2rgb(h, s, v) {
    h = ((h % 360) + 360) % 360;
    const c = v * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = v - c;
    const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
    return [(r + m) * 255, (g + m) * 255, (b + m) * 255];
  }
  const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  const vivid = (c, smin = .5, vmin = .8) => { const [h, s, v] = rgb2hsv(c[0], c[1], c[2]); return hsv2rgb(h, clamp(s * 1.15, smin, 1), clamp(v * 1.1, vmin, 1)); };
  const C = (c, a) => 'rgba(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ',' + (a <= 0 ? 0 : a >= 1 ? 1 : Math.round(a * 1000) / 1000) + ')';
  const rgbStr = c => 'rgb(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ')';

  /* ---------- shared state ---------- */
  const S = {
    W: innerWidth, H: innerHeight, dpr: 1, t: 0, dt: .016, q: coarse ? .6 : (navigator.hardwareConcurrency || 8) <= 4 ? .7 : 1,
    sc: 0, sv: 0, nx: .5, ny: .5, mx: -999, my: -999, lx: 0, ly: 0, inside: false, energy: 0, hover: 0,
    fx: innerWidth / 2, fy: innerHeight * .45, fr: 0, fxT: innerWidth / 2, fyT: innerHeight * .45, frT: 0,
    pulse: 0, pings: [], light: false, rq: 1
  };
  const pal = { c1: [80, 200, 255], c2: [140, 140, 255], hi: [255, 255, 255], deep: [10, 12, 18], warm: [255, 220, 110] };
  const tgt = { c1: pal.c1.slice(), c2: pal.c2.slice(), hi: pal.hi.slice(), deep: pal.deep.slice() };

  function themeColors() {
    const cs = getComputedStyle(body);
    return {
      a: parseColor(cs.getPropertyValue('--sm-accent'), [80, 200, 255]),
      b: parseColor(cs.getPropertyValue('--sm-second'), [140, 140, 255]),
      bg: parseColor(cs.getPropertyValue('--sm-bg'), [8, 10, 14])
    };
  }

  /* ---------- photograph → atmosphere + palette ---------- */
  const probe = el('canvas'); probe.width = 24; probe.height = 14;
  const pg = probe.getContext('2d', { willReadFrequently: true });
  const stage = el('canvas');   // 4x working size for the cover crop
  const stage2 = el('canvas');  // 2x

  function drawCover(g, img, W, H) {
    const iw = img.naturalWidth || img.width || 300, ih = img.naturalHeight || img.height || 150;
    const s = Math.max(W / iw, H / ih), dw = iw * s, dh = ih * s;
    g.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh);
  }

  function analyse(img) {
    if (!pg) return null;
    try {
      pg.clearRect(0, 0, 24, 14); drawCover(pg, img, 24, 14);
      const d = pg.getImageData(0, 0, 24, 14).data, n = 24 * 14;
      const bins = Array.from({ length: 12 }, () => ({ w: 0, r: 0, g: 0, b: 0 }));
      const lights = []; let ar = 0, ag = 0, ab = 0;
      for (let i = 0; i < n; i++) {
        const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2];
        ar += r; ag += g; ab += b;
        const [h, s, v] = rgb2hsv(r, g, b);
        lights.push([v, r, g, b]);
        if (v > .14 && s > .18) { const w = s * Math.pow(v, .8), k = (h / 30 | 0) % 12, bn = bins[k]; bn.w += w; bn.r += r * w; bn.g += g * w; bn.b += b * w; }
      }
      const order = bins.map((b, i) => [b.w, i]).sort((a, b) => b[0] - a[0]);
      const col = bn => [bn.r / bn.w, bn.g / bn.w, bn.b / bn.w];
      const top = order[0], main = top[0] > .8 ? col(bins[top[1]]) : null;
      let alt = null;
      if (main) for (const [w, i] of order.slice(1)) {
        const dist = Math.min((i - top[1] + 12) % 12, (top[1] - i + 12) % 12);
        if (dist >= 2 && w > top[0] * .3) { alt = col(bins[i]); break; }
      }
      lights.sort((a, b) => b[0] - a[0]);
      const k = Math.max(3, n * .12 | 0); let hr = 0, hg = 0, hb = 0;
      for (let i = 0; i < k; i++) { hr += lights[i][1]; hg += lights[i][2]; hb += lights[i][3]; }
      return { main, alt, hi: [hr / k, hg / k, hb / k], avg: [ar / n, ag / n, ab / n] };
    } catch (e) { return null; } // cross-origin photograph: pixels cannot be read
  }

  function setTarget(info) {
    const t = themeColors(); S.light = theme() === 'network';
    let c1 = info && info.main ? mix(info.main, t.a, .28) : t.a;
    let c2 = info && info.alt ? mix(info.alt, t.b, .28) : info && info.main ? mix(info.main, t.b, .6) : t.b;
    let hi = info ? mix(info.hi, [255, 255, 255], .5) : [255, 255, 255];
    if (!S.light) { c1 = vivid(c1); c2 = vivid(c2, .45, .76); }
    tgt.c1 = c1; tgt.c2 = c2; tgt.hi = hi;
    tgt.deep = info ? info.avg.map(v => v * .38) : t.bg;
  }

  const TONE_MEAN = 36, TONE_KNEE = 66;   // target mean / soft ceiling of the backdrop photograph (0-255)
  let cvW = 60, cvH = 34;
  function layout() {
    const ar = innerWidth / Math.max(1, innerHeight);
    cvH = 34; cvW = Math.round(clamp(cvH * ar, 22, 90));
    layers.forEach(c => { c.width = cvW; c.height = cvH; });
  }
  function boxBlur(d, w, h) {
    const o = new Uint8ClampedArray(d.length);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let r = 0, g = 0, b = 0, n = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
        const i = (yy * w + xx) * 4; r += d[i]; g += d[i + 1]; b += d[i + 2]; n++;
      }
      const j = (y * w + x) * 4; o[j] = r / n; o[j + 1] = g / n; o[j + 2] = b / n; o[j + 3] = 255;
    }
    d.set(o);
  }
  function paintLayer(cv, img) {
    const g = cv.getContext('2d', { willReadFrequently: true });
    try {
      stage.width = cvW * 4; stage.height = cvH * 4;
      const sg = stage.getContext('2d'); sg.imageSmoothingQuality = 'high'; sg.clearRect(0, 0, stage.width, stage.height);
      drawCover(sg, img, stage.width, stage.height);
      stage2.width = cvW * 2; stage2.height = cvH * 2;
      const s2 = stage2.getContext('2d'); s2.imageSmoothingQuality = 'high'; s2.clearRect(0, 0, stage2.width, stage2.height);
      s2.drawImage(stage, 0, 0, stage2.width, stage2.height);
      g.imageSmoothingQuality = 'high'; g.clearRect(0, 0, cvW, cvH);
      g.drawImage(stage2, 0, 0, cvW, cvH);
    } catch (e) { return false; }
    let graded = false;
    try {   // richer colour, tone-mapped (skipped when the browser will not let us read a cross-origin photograph)
      const id = g.getImageData(0, 0, cvW, cvH), d = id.data;
      let sum = 0;
      for (let i = 0; i < d.length; i += 4) {
        const l = .3 * d[i] + .59 * d[i + 1] + .11 * d[i + 2];
        for (let c = 0; c < 3; c++) d[i + c] = clamp(l + (d[i + c] - l) * 1.5, 0, 255);   // richer colour
        sum += .3 * d[i] + .59 * d[i + 1] + .11 * d[i + 2];
      }
      if (S.light) {
        // Light pages: a pale wash that keeps the photograph's hue (never a grey one).
        for (let i = 0; i < d.length; i += 4) for (let c = 0; c < 3; c++) d[i + c] = 255 - (255 - d[i + c]) * .62;
      } else {
        // Dark pages: tone-map to a fixed, dark luminance range. Any photograph (bright uniforms, a white page) gives the
        // same deep atmosphere with its own hue, so text laid directly on the page always has contrast.
        const k = clamp(TONE_MEAN / Math.max(1, sum / (d.length / 4)), .3, 1.5);
        for (let i = 0; i < d.length; i += 4) for (let c = 0; c < 3; c++) {
          let v = d[i + c] * k; if (v > TONE_KNEE) v = TONE_KNEE + (v - TONE_KNEE) * .25; d[i + c] = v;
        }
      }
      boxBlur(d, cvW, cvH); boxBlur(d, cvW, cvH);
      g.putImageData(id, 0, 0); graded = true;
    } catch (e) { /* tainted: keep the plain scaled copy */ }
    return graded ? 2 : 1;
  }
  let front = -1;
  const isArt = i => /^data:image\/svg/.test(i.src);   // generated placeholder, not a photograph
  function showPhoto(img) {
    const next = front === 0 ? 1 : 0;
    const r = paintLayer(layers[next], img); if (!r) return;
    layers[next].style.setProperty('--scn-k', r === 1 ? (S.light ? '1' : '.4') : isArt(img) ? '.7' : '1');   // r 1: pixels unreadable, so dim instead of tone-mapping
    layers[next].classList.add('on');
    if (front >= 0) layers[front].classList.remove('on');
    front = next;
  }

  /* ---------- sprites for cheap glows ---------- */
  const sprites = {}; let spriteKey = '';
  function buildSprites() {
    pal.warm = mix(pal.c2, [255, 222, 110], .6);
    for (const k of ['c1', 'c2', 'hi', 'warm']) {
      const cv = sprites[k] || (sprites[k] = el('canvas')); cv.width = cv.height = 64;
      const g = cv.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, C(pal[k], 1)); gr.addColorStop(.35, C(pal[k], .42)); gr.addColorStop(1, C(pal[k], 0));
      g.clearRect(0, 0, 64, 64); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    }
  }
  function spr(g, k, x, y, r, a) { if (a <= .004 || r < .5) return; g.globalAlpha = a > 1 ? 1 : a; g.drawImage(sprites[k], x - r, y - r, r * 2, r * 2); }
  const wrap = (v, m, pad) => { const s = m + pad * 2; return ((v + pad) % s + s) % s - pad; };
  const NZ = Float32Array.from({ length: 4096 }, () => R());
  function vnoise(x, y) {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const h = (a, b) => NZ[((b & 63) << 6) | (a & 63)];
    return lerp(lerp(h(xi, yi), h(xi + 1, yi), u), lerp(h(xi, yi + 1), h(xi + 1, yi + 1), u), v);
  }
  function drawPings(g, square) {
    for (const p of S.pings) {
      const k = p.age / p.life, r = 30 + 520 * (1 - Math.pow(1 - k, 3));
      g.strokeStyle = C(pal.hi, (1 - k) * (1 - k) * .5); g.lineWidth = 2 * (1 - k) + .6;
      g.beginPath(); if (square) g.rect(p.x - r, p.y - r, r * 2, r * 2); else g.arc(p.x, p.y, r, 0, TAU); g.stroke();
    }
  }

  /* ---------- category effects ---------- */
  const FX = {};

  /* Science — drifting specimens and constellations that gather around the story in view */
  FX.science = () => {
    let motes = [], bokeh = [];
    return {
      res: .6,
      seed() {
        const n = Math.round(clamp(S.W * S.H / 15000, 26, 90) * S.q);
        motes = Array.from({ length: n }, () => ({ x: R() * S.W, y: R() * S.H, z: .25 + R() * .75, a: R() * TAU, sp: 6 + R() * 14, ph: R() * TAU, r: .9 + R() * 1.9, sx: 0, sy: 0 }));
        bokeh = Array.from({ length: 6 + Math.round(8 * S.q) }, () => ({ x: R() * S.W, y: R() * S.H, z: .1 + R() * .5, r: 40 + R() * 120, ph: R() * TAU, k: R() < .55 ? 'c1' : 'c2' }));
      },
      draw(g) {
        const { W, H, t, dt } = S;
        g.globalCompositeOperation = 'lighter';
        for (const b of bokeh) {
          const x = wrap(b.x + (S.nx - .5) * -60 * b.z + Math.sin(t * .05 + b.ph) * 30, W, b.r), y = wrap(b.y - S.sc * b.z * .3, H, b.r);
          spr(g, b.k, x, y, b.r * (1 + .06 * Math.sin(t * .4 + b.ph)), .1 * (1 + S.pulse * .9 + S.energy * .4));
        }
        for (const m of motes) {
          m.a += (R() - .5) * dt * 2.6;
          let vx = Math.cos(m.a) * m.sp, vy = Math.sin(m.a) * m.sp;
          const fdx = S.fx - m.sx, fdy = S.fy - m.sy, fd = Math.hypot(fdx, fdy);
          if (S.fr > 0 && fd < S.fr * 1.6 + 200 && fd > 1) { const pull = 10 + S.energy * 14; vx += fdx / fd * pull; vy += fdy / fd * pull; }
          m.x = (m.x + vx * dt * m.z + S.W) % S.W; m.y = (m.y + vy * dt * m.z + S.H) % S.H;
          m.sx = wrap(m.x + (S.nx - .5) * -30 * m.z, W, 20); m.sy = wrap(m.y - S.sc * m.z * .22, H, 20);
        }
        const lim = 130 * (.85 + S.energy * .5);
        g.lineWidth = 1.5;
        for (let i = 0; i < motes.length; i++) {
          const a = motes[i];
          for (let j = i + 1; j < motes.length; j++) {
            const b = motes[j], d = Math.hypot(a.sx - b.sx, a.sy - b.sy);
            if (d < lim) { g.strokeStyle = C(pal.c1, .24 * (1 - d / lim)); g.beginPath(); g.moveTo(a.sx, a.sy); g.lineTo(b.sx, b.sy); g.stroke(); }
          }
          if (S.inside) { const d = Math.hypot(a.sx - S.mx, a.sy - S.my); if (d < 190) { g.strokeStyle = C(pal.c2, .4 * (1 - d / 190)); g.beginPath(); g.moveTo(a.sx, a.sy); g.lineTo(S.mx, S.my); g.stroke(); } }
          if (S.fr > 0) { const d = Math.hypot(a.sx - S.fx, a.sy - S.fy); if (d < S.fr * 1.3 + 140) { g.strokeStyle = C(pal.hi, .13 * (1 - d / (S.fr * 1.3 + 140))); g.beginPath(); g.moveTo(a.sx, a.sy); g.lineTo(S.fx, S.fy); g.stroke(); } }
          const tw = .35 + .65 * (.5 + .5 * Math.sin(t * 1.3 + a.ph));
          spr(g, 'c1', a.sx, a.sy, a.r * 12, .14 * tw); spr(g, 'hi', a.sx, a.sy, a.r * 4.5, .55 * tw);
        }
        g.globalAlpha = 1; drawPings(g, false);
      }
    };
  };

  /* Technology — circuit traces; packets race along them and light up near the pointer and the focused story */
  FX.technology = () => {
    const GRID = 46; let traces = [], packets = [];
    const at = (tr, s) => {
      s = clamp(s, 0, tr.L); const c = tr.cum; let i = 1; while (i < c.length - 1 && c[i] < s) i++;
      const k = (s - c[i - 1]) / (c[i] - c[i - 1] || 1);
      return [lerp(tr.pts[i - 1][0], tr.pts[i][0], k), lerp(tr.pts[i - 1][1], tr.pts[i][1], k)];
    };
    const partial = (g, tr, s0, s1) => {
      s0 = Math.max(0, s0); s1 = Math.min(tr.L, s1); if (s1 <= s0) return false;
      const a = at(tr, s0); g.moveTo(a[0], a[1]);
      for (let i = 1; i < tr.pts.length; i++) { if (tr.cum[i] <= s0) continue; if (tr.cum[i - 1] >= s1) break; if (tr.cum[i] < s1) g.lineTo(tr.pts[i][0], tr.pts[i][1]); }
      const b = at(tr, s1); g.lineTo(b[0], b[1]); return true;
    };
    const packet = p => { p = p || {}; p.tr = traces[R() * traces.length | 0]; p.s = -R() * p.tr.L * .35; p.v = 110 + R() * 190; p.len = 50 + R() * 110; p.k = R() < .3 ? 'c2' : 'c1'; return p; };
    return {
      seed() {
        traces = [];
        const cols = Math.ceil(S.W / GRID) + 1, rows = Math.ceil(S.H / GRID) + 1, n = Math.round(clamp(S.W * S.H / 52000, 10, 30) * S.q);
        for (let i = 0; i < n; i++) {
          let x = (R() * cols | 0) * GRID, y = (R() * rows | 0) * GRID, dir = R() * 4 | 0; const pts = [[x, y]];
          for (let s = 0, steps = 6 + (R() * 9 | 0); s < steps; s++) {
            const len = (1 + (R() * 4 | 0)) * GRID; x += [1, 0, -1, 0][dir] * len; y += [0, 1, 0, -1][dir] * len; pts.push([x, y]);
            dir = (dir + (R() < .5 ? 1 : 3)) % 4;
            if (x < -GRID * 2 || x > S.W + GRID * 2 || y < -GRID * 2 || y > S.H + GRID * 2) break;
          }
          let L = 0; const cum = [0];
          for (let k = 1; k < pts.length; k++) { L += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]); cum.push(L); }
          if (L > GRID) traces.push({ pts, cum, L });
        }
        packets = traces.length ? Array.from({ length: Math.max(4, Math.round(traces.length * .9)) }, () => packet()) : [];
      },
      draw(g) {
        const { W, H, dt } = S;
        g.save(); g.translate((S.nx - .5) * -18, (S.ny - .5) * -14);
        g.lineJoin = 'round'; g.lineCap = 'round'; g.lineWidth = 1;
        const scanY = S.pulse > 0 ? (1 - S.pulse) * (H + 180) - 90 : -9999, fr = S.fr * 1.5 + 120;
        for (const tr of traces) {
          for (let i = 1; i < tr.pts.length; i++) {
            const a = tr.pts[i - 1], b = tr.pts[i], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; let al = .08;
            if (S.inside) { const d = Math.hypot(mx - S.mx, my - S.my); if (d < 240) al += .3 * (1 - d / 240); }
            if (S.fr > 0) { const d = Math.hypot(mx - S.fx, my - S.fy); if (d < fr) al += .17 * (1 - d / fr); }
            const ds = Math.abs(my - scanY); if (ds < 90) al += .45 * (1 - ds / 90);
            g.strokeStyle = C(pal.c1, al); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
          }
          g.fillStyle = C(pal.c1, .22);
          for (const p of tr.pts) g.fillRect(p[0] - 1.5, p[1] - 1.5, 3, 3);
        }
        g.globalCompositeOperation = 'lighter';
        const boost = 1 + S.energy * .8 + Math.min(1.5, S.sv * 3);
        for (const p of packets) {
          p.s += p.v * dt * boost;
          if (p.s - p.len > p.tr.L) { packet(p); continue; }
          g.beginPath(); if (partial(g, p.tr, p.s - p.len, p.s)) { g.strokeStyle = C(pal[p.k], .55); g.lineWidth = 2; g.stroke(); }
          g.beginPath(); if (partial(g, p.tr, p.s - p.len * .25, p.s)) { g.strokeStyle = C(pal.hi, .8); g.lineWidth = 2.2; g.stroke(); }
          if (p.s > 0 && p.s < p.tr.L) { const h = at(p.tr, p.s); spr(g, p.k, h[0], h[1], 15, .7); }
        }
        g.globalAlpha = 1; drawPings(g, true); g.restore();
      }
    };
  };

  /* Media — an on-air level meter; the loudest bars sit under whichever story is in focus */
  FX.media = () => {
    let peaks = [];
    return {
      res: .5,
      seed() { peaks = new Array(Math.max(24, Math.round(S.W / (coarse ? 24 : 16)))).fill(0); },
      draw(g) {
        const { W, H, t, dt } = S, n = peaks.length, bw = W / n;
        g.globalCompositeOperation = 'lighter';
        spr(g, 'c1', W * (.2 + .12 * Math.sin(t * .07)), H * (.25 + .1 * Math.cos(t * .09)), H * .85, .17);
        spr(g, 'c2', W * (.82 + .08 * Math.cos(t * .06)), H * (.7 + .1 * Math.sin(t * .08)), H * .8, .14);
        if (S.inside) spr(g, 'hi', S.lx, S.ly, 270, .05 + .07 * S.energy);
        if (S.fr > 0) {   // anamorphic streak through the focused story
          const gr = g.createLinearGradient(S.fx - W * .5, 0, S.fx + W * .5, 0);
          gr.addColorStop(0, C(pal.hi, 0)); gr.addColorStop(.5, C(pal.hi, .3 + .25 * S.pulse)); gr.addColorStop(1, C(pal.hi, 0));
          g.globalAlpha = 1; g.fillStyle = gr; g.fillRect(S.fx - W * .5, S.fy - 1, W, 2);
        }
        g.globalAlpha = 1;
        const amp = .07 + .1 * S.energy + .12 * S.pulse + .06 * Math.min(1.5, S.sv * 4), spread = S.fr * .8 + 110;
        for (let i = 0; i < n; i++) {
          const x = i * bw + bw * .5;
          const wob = (.5 + .5 * Math.sin(i * .37 + t * 2.3)) * (.5 + .5 * Math.sin(i * .11 - t * 1.4 + 1.7));
          const bump = Math.exp(-Math.pow((x - S.fx) / spread, 2)) * (S.energy * .8 + S.pulse * 1.2 + .35);
          const h = H * amp * (.18 + .82 * wob) + H * .11 * bump;
          peaks[i] = Math.max(h, peaks[i] - dt * H * .07);
          g.fillStyle = C(i % 7 === 0 ? pal.hi : pal.c1, .2); g.fillRect(x - bw * .3, H - h, bw * .6, h);
          g.fillStyle = C(pal.hi, .5); g.fillRect(x - bw * .3, H - peaks[i] - 4, bw * .6, 2);
        }
        drawPings(g, false);
      }
    };
  };

  /* Arts — pigment flowing through an invisible field; the pointer stirs it and each new story bleeds in */
  FX.arts = () => {
    let ps = [], fade = 0;
    const spawn = (p, atFocus) => {
      p = p || {};
      if (atFocus && S.fr > 0) { p.x = S.fx + (R() - .5) * S.fr * 1.8; p.y = S.fy + (R() - .5) * S.fr * 1.2; } else { p.x = R() * S.W; p.y = R() * S.H; }
      p.px = p.x; p.py = p.y; p.life = 3 + R() * 6; p.age = 0; p.k = R() * 3 | 0; p.w = .8 + R() * 2.6; p.sp = .6 + R() * .8; return p;
    };
    return {
      persist: true,
      seed() { ps = Array.from({ length: Math.round(clamp(S.W * S.H / 9000, 50, 170) * S.q) }, () => spawn(null)); },
      onShift() { for (let i = 0, n = Math.min(70, ps.length * .45 | 0); i < n; i++) spawn(ps[R() * ps.length | 0], true); },
      warm(g) { for (let i = 0; i < 260; i++) { S.t += .033; S.dt = .033; this.draw(g); } },
      draw(g) {
        const { W, H, t, dt } = S;
        g.globalCompositeOperation = 'destination-out';
        g.fillStyle = 'rgba(0,0,0,' + (1 - Math.exp(-dt * 2.4)).toFixed(3) + ')'; g.fillRect(0, 0, W, H);
        fade += dt; if (fade > 1.4) { fade = 0; g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(0, 0, W, H); }
        g.globalCompositeOperation = 'source-over'; g.lineCap = 'round';
        for (const p of ps) {
          p.age += dt; if (p.age > p.life) { spawn(p); continue; }
          const n = vnoise(p.x * .0022 + t * .05, p.y * .0022 + S.sc * .0001 - t * .03);
          let a = n * TAU * 2.2;
          if (S.inside) {
            const dx = p.x - S.mx, dy = p.y - S.my, d = Math.hypot(dx, dy);
            if (d < 300) { const w = (1 - d / 300) * .7, tg = Math.atan2(dy, dx) + 1.2; a = Math.atan2(Math.sin(a) * (1 - w) + Math.sin(tg) * w, Math.cos(a) * (1 - w) + Math.cos(tg) * w); }
          }
          const v = (34 + 60 * n + 140 * Math.min(1.5, S.sv)) * p.sp * (1 + S.energy * .5);
          p.px = p.x; p.py = p.y; p.x += Math.cos(a) * v * dt; p.y += Math.sin(a) * v * dt;
          if (p.x < -20 || p.x > W + 20 || p.y < -20 || p.y > H + 20) { spawn(p); continue; }
          const life = Math.sin(Math.PI * p.age / p.life);
          g.strokeStyle = C(p.k === 0 ? pal.c1 : p.k === 1 ? pal.c2 : pal.hi, .5 * life); g.lineWidth = p.w * (.6 + life);
          g.beginPath(); g.moveTo(p.px, p.py); g.lineTo(p.x, p.y); g.stroke();
        }
      }
    };
  };

  /* Community — canopy light, fireflies, and ripples that spread out from the story in focus */
  FX.community = () => {
    let flies = [], ripples = [], next = 0, lpx = 0, lpy = 0, lt = 0;
    const ripple = (x, y, big) => { if (ripples.length < 14) ripples.push({ x, y, age: 0, life: big ? 3.2 : 2.4, max: big ? 340 : 90 + R() * 110 }); };
    return {
      res: .6,
      seed() { flies = Array.from({ length: Math.round(clamp(S.W * S.H / 26000, 12, 48) * S.q) }, () => ({ x: R() * S.W, y: R() * S.H, a: R() * TAU, sp: 8 + R() * 16, ph: R() * TAU, r: 7 + R() * 8, z: .3 + R() * .7 })); },
      onShift() { ripple(S.fxT, S.fyT, true); },
      draw(g) {
        const { W, H, t, dt } = S;
        g.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 4; i++) {
          const x = W * (.1 + .25 * i) + Math.sin(t * .07 + i * 1.9) * 60 + (S.nx - .5) * -40, w = 70 + i * 26;
          g.save(); g.translate(x, -40); g.rotate(-.36);
          const gr = g.createLinearGradient(0, 0, 0, H * 1.5);
          gr.addColorStop(0, C(pal.hi, .075 * (1 + .4 * Math.sin(t * .4 + i)))); gr.addColorStop(.7, C(pal.c2, .028)); gr.addColorStop(1, C(pal.c2, 0));
          g.fillStyle = gr; g.fillRect(-w / 2, 0, w, H * 1.6); g.restore();
        }
        next -= dt; if (next <= 0) { next = 1.6 + R() * 2.2; ripple(R() * W, H * (.38 + R() * .6), false); }
        if (S.inside && S.energy > .15 && t - lt > .28 && Math.hypot(S.mx - lpx, S.my - lpy) > 70) { ripple(S.mx, S.my, false); lpx = S.mx; lpy = S.my; lt = t; }
        for (let i = ripples.length - 1; i >= 0; i--) {
          const r = ripples[i]; r.age += dt; if (r.age > r.life) { ripples.splice(i, 1); continue; }
          const k = r.age / r.life;
          for (let j = 0; j < 3; j++) {
            const kk = k - j * .1; if (kk <= 0) continue;
            const e = 1 - Math.pow(1 - kk, 2.2);
            g.strokeStyle = C(j ? pal.c1 : pal.hi, (1 - kk) * (1 - kk) * .3 * (1 - j * .25)); g.lineWidth = 1.6 - j * .35;
            g.beginPath(); g.ellipse(r.x, r.y, r.max * e, r.max * e * .36, 0, 0, TAU); g.stroke();
          }
        }
        for (const f of flies) {
          f.a += (R() - .5) * dt * 3.2;
          f.x = (f.x + Math.cos(f.a) * f.sp * dt * f.z + W) % W; f.y = (f.y + Math.sin(f.a) * f.sp * dt * f.z - 3 * dt * f.z + H) % H;
          const sx = f.x + (S.nx - .5) * -50 * f.z, sy = wrap(f.y - S.sc * f.z * .2, H, 20), gl = Math.pow(.5 + .5 * Math.sin(t * 1.3 + f.ph), 3);
          spr(g, 'warm', sx, sy, f.r * (1 + gl), .12 + .5 * gl);
        }
        g.globalAlpha = 1;
      }
    };
  };

  /* Entertainment — stage spotlights that swing onto the show you are looking at, pulsing with the beat */
  FX.entertainment = () => {
    let beams = [], crowd = [];
    return {
      res: .5,
      seed() {
        const n = S.W < 700 ? 3 : 5;
        beams = Array.from({ length: n }, (_, i) => ({ ox: S.W * (.14 + .72 * i / (n - 1 || 1)), ph: R() * TAU, sp: .25 + R() * .25, k: ['c1', 'c2', 'hi', 'c2', 'c1'][i % 5], w: .075 + R() * .03, a: 0, init: false }));
        crowd = Array.from({ length: 12 }, () => ({ x: R() * S.W, y: S.H * (.72 + R() * .3), r: 30 + R() * 60, ph: R() * TAU, k: R() < .5 ? 'c1' : 'c2' }));
      },
      draw(g) {
        const { W, H, t } = S;
        g.globalCompositeOperation = 'lighter';
        const beat = Math.pow(.5 + .5 * Math.sin(t * TAU * 1.9), 5), lit = clamp(.6 + .2 * beat + .4 * S.pulse + .3 * S.energy, 0, 1.15);
        for (const b of beams) {
          const ox = b.ox + Math.sin(t * .2 + b.ph) * 30, oy = -30, aim = Math.atan2(S.fx - ox, S.fy - oy), follow = S.fr > 0 ? .62 + .3 * S.energy : 0;
          const goal = aim * follow + Math.sin(t * b.sp + b.ph) * .28 * (1 - follow * .85);
          b.a = b.init ? lerp(b.a, goal, .06) : goal; b.init = true;
          const L = H * 1.6, ex = ox + Math.sin(b.a) * L, ey = oy + Math.cos(b.a) * L, w = b.w * (1 + .25 * S.pulse);
          for (const [mul, al] of [[1, .2], [.38, .3]]) {
            const gr = g.createLinearGradient(ox, oy, ex, ey), ww = w * mul;
            gr.addColorStop(0, C(pal[b.k], al * .3 * lit)); gr.addColorStop(.2, C(pal[b.k], al * lit)); gr.addColorStop(.58, C(pal[b.k], al * .3 * lit)); gr.addColorStop(1, C(pal[b.k], 0));   // fixtures sit off-screen: fade in from the top so the header stays calm
            g.fillStyle = gr; g.beginPath(); g.moveTo(ox, oy);
            g.lineTo(ox + Math.sin(b.a - ww) * L, oy + Math.cos(b.a - ww) * L); g.lineTo(ox + Math.sin(b.a + ww) * L, oy + Math.cos(b.a + ww) * L); g.closePath(); g.fill();
          }
        }
        spr(g, 'hi', S.fx, S.fy, Math.max(160, S.fr * 1.2), .1 * lit);
        for (const c of crowd) spr(g, c.k, c.x + Math.sin(t * .3 + c.ph) * 10, c.y, c.r * (1 + .15 * beat), .07 + .03 * Math.sin(t * 1.1 + c.ph) + .04 * beat);
        g.globalAlpha = 1; drawPings(g, false);
      }
    };
  };

  /* Network (light pages) — quiet currents and colour pools drawn from the content in view */
  FX.light = () => ({
    res: .6,
    seed() {},
    draw(g) {
      const { W, H, t } = S;
      g.globalCompositeOperation = 'source-over';
      for (let i = 0; i < 9; i++) {
        const k = i / 8, y0 = H * (.12 + k * .7) + Math.sin(t * .15 + i) * 20 - S.sc * .04;
        g.beginPath(); g.moveTo(-40, y0);
        g.bezierCurveTo(W * .28, y0 + Math.sin(t * .22 + i * .7) * H * .22, W * .66, y0 + Math.cos(t * .18 + i * .5) * H * .2, W + 40, y0 + (k - .5) * H * .2 + Math.sin(t * .12 + i) * 30);
        g.strokeStyle = C(i % 2 ? pal.c2 : pal.c1, .17); g.lineWidth = 1.1; g.stroke();
      }
      spr(g, 'c1', S.fx, S.fy, Math.max(280, S.fr * 2.2), .14 + .05 * S.pulse);
      spr(g, 'c2', W * .86 + Math.sin(t * .1) * 60, H * .2, 340, .1);
      g.globalAlpha = 1;
    }
  });

  /* ---------- the loop ---------- */
  let eff = null, effName = '', raf = 0, last = 0, slow = 0, lastKey = '', failed = false;

  function sizeFx() {
    S.W = innerWidth; S.H = innerHeight; S.dpr = Math.min(devicePixelRatio || 1, coarse ? 1 : 1.25) * ((eff && eff.res) || 1) * S.rq;
    fxCanvas.width = Math.round(S.W * S.dpr); fxCanvas.height = Math.round(S.H * S.dpr);
    fg.setTransform(S.dpr, 0, 0, S.dpr, 0, 0);
  }
  function setEffect() {
    const t = theme(), name = FX[t] ? t : 'light';
    S.light = name === 'light';
    if (name === effName && eff) return;
    effName = name; eff = FX[name](); sizeFx(); eff.seed();
  }
  function step(dt) {
    S.dt = dt; S.t += dt;
    const k = ease(dt, 2.2);
    for (const key of ['c1', 'c2', 'hi']) for (let i = 0; i < 3; i++) pal[key][i] += (tgt[key][i] - pal[key][i]) * k;
    for (let i = 0; i < 3; i++) pal.deep[i] += (tgt.deep[i] - pal.deep[i]) * k;
    const key = [pal.c1, pal.c2, pal.hi].map(c => c.map(Math.round).join('.')).join('|');
    if (key !== lastKey) { lastKey = key; buildSprites(); }
    const sy = scrollY; S.sv += ((Math.abs(sy - S.sc) / Math.max(dt, .001) / S.H) - S.sv) * ease(dt, 6); S.sc = sy;
    S.energy = clamp(Math.max(S.energy * Math.exp(-dt * .9), S.hover * .45), 0, 1);
    S.nx += ((S.inside ? S.mx / S.W : .5) - S.nx) * ease(dt, 3); S.ny += ((S.inside ? S.my / S.H : .5) - S.ny) * ease(dt, 3);
    S.lx += (S.mx - S.lx) * ease(dt, 4); S.ly += (S.my - S.ly) * ease(dt, 4);
    const f = ease(dt, 4);
    S.fx += (S.fxT - S.fx) * f; S.fy += (S.fyT - S.fy) * f; S.fr += (S.frT - S.fr) * f;
    S.pulse = Math.max(0, S.pulse - dt / 1.4);
    for (let i = S.pings.length - 1; i >= 0; i--) { S.pings[i].age += dt; if (S.pings[i].age > S.pings[i].life) S.pings.splice(i, 1); }
    if (!eff.persist) fg.clearRect(0, 0, S.W, S.H);
    fg.globalAlpha = 1; fg.globalCompositeOperation = 'source-over';
    eff.draw(fg);
    fg.globalAlpha = 1; fg.globalCompositeOperation = 'source-over';
    photoWrap.style.transform = 'translate3d(0,' + (-(S.sc / Math.max(1, doc.documentElement.scrollHeight - S.H) - .5) * S.H * .06).toFixed(1) + 'px,0)';
  }
  function frame(now) {
    raf = 0;
    if (doc.hidden || reduceMQ.matches || failed) return;
    const dt = clamp((now - last) / 1000, .001, .05); last = now;
    try { step(dt); } catch (e) { failed = true; console.warn('LiveCeylon backdrop effect stopped:', e); return; }
    if (dt > .034) slow++; else slow = Math.max(0, slow - 1);
    if (slow > 50) {   // sustained slow frames: shrink the effect canvas first (the biggest cost), then thin out particles
      slow = 0;
      if (S.rq > .5) { S.rq = Math.max(.5, S.rq * .8); sizeFx(); eff.seed(); }
      else if (S.q > .4) { S.q = Math.max(.4, S.q * .75); eff.seed(); }
    }
    raf = requestAnimationFrame(frame);
  }
  function start() {
    if (raf || doc.hidden || reduceMQ.matches || failed) return;
    last = performance.now(); raf = requestAnimationFrame(frame);
  }
  function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; }
  function renderStatic() {   // reduced motion: a single considered frame, redrawn only when the content changes
    for (const key of ['c1', 'c2', 'hi', 'deep']) for (let i = 0; i < 3; i++) pal[key][i] = tgt[key][i];
    buildSprites(); lastKey = '';
    S.fx = S.fxT; S.fy = S.fyT; S.fr = S.frT; S.pings.length = 0; S.pulse = 0; S.energy = 0; S.sv = 0;
    fg.clearRect(0, 0, S.W, S.H);
    try { if (eff.warm) eff.warm(fg); else eff.draw(fg); } catch (e) { /* decorative only */ }
    fg.globalAlpha = 1; fg.globalCompositeOperation = 'source-over';
  }

  /* ---------- reading the page: which photograph is "the content" right now ---------- */
  const SKIP = '.modal-backdrop,.day-popup-backdrop,.creator-detail-backdrop,.proposal-detail-backdrop,#live-root,#live-login,.lm-menu,.site-header,.edition-header,footer,.footer';
  const TILE = '.story-tile,.catalog-event-card,.sm-tile,.sm-news-card,.org-card,.press-lead,.press-brief,.competition-catalog-card';
  let imgs = [], curImg = null, hoverImg = null, pending = false, fallbackTried = false;
  const ready = i => i.complete && (i.naturalWidth > 0 || isArt(i));
  const refresh = () => { imgs = [...doc.querySelectorAll('main img,.content img,.layout img,.detail img')].filter(i => !i.closest(SKIP)); };

  function score(img) {
    const r = img.getBoundingClientRect(), vw = innerWidth, vh = innerHeight;
    if (r.width < 140 || r.height < 80) return -1;
    const x0 = Math.max(r.left, 0), x1 = Math.min(r.right, vw), y0 = Math.max(r.top, 0), y1 = Math.min(r.bottom, vh);
    if (x1 <= x0 || y1 <= y0) return -1;
    const vis = (x1 - x0) * (y1 - y0), frac = vis / (r.width * r.height);
    const d = Math.hypot(((x0 + x1) / 2 - vw * .5) / vw, ((y0 + y1) / 2 - vh * .45) / vh);
    return (frac * .6 + Math.min(1, vis / (vw * vh * .35)) * .4) * (1 - d * 1.1) * (isArt(img) ? .45 : 1);
  }
  function aimAt(img) {
    if (!img || !img.isConnected) return;
    const r = img.getBoundingClientRect(), vw = innerWidth, vh = innerHeight;
    const x0 = clamp(r.left, 0, vw), x1 = clamp(r.right, 0, vw), y0 = clamp(r.top, 0, vh), y1 = clamp(r.bottom, 0, vh);
    if (x1 - x0 < 20 || y1 - y0 < 20) { S.frT = 0; return; }
    S.fxT = (x0 + x1) / 2; S.fyT = (y0 + y1) / 2; S.frT = Math.min(x1 - x0, y1 - y0) / 2;
  }
  /* A photograph hosted elsewhere cannot be read by script. Ask for it again with CORS (many image hosts allow it);
     if that works we get the same palette and tone-mapping as a local photograph, otherwise the dimmed copy stays. */
  const corsCache = new Map();
  const isRemote = src => /^https?:/i.test(src) && new URL(src, location.href).origin !== location.origin;
  function readable(src) {
    if (!corsCache.has(src)) corsCache.set(src, new Promise(res => { const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => res(im); im.onerror = () => res(null); im.src = src; }));
    return corsCache.get(src);
  }
  let curPaint = null;   // the best readable copy of the current photograph
  function upgrade(img) {
    const src = img.currentSrc || img.src; if (!isRemote(src)) return;
    readable(src).then(im => {
      if (!im || curImg !== img || front < 0) return;
      if (paintLayer(layers[front], im) === 2) {
        curPaint = im; layers[front].style.setProperty('--scn-k', '1');
        setTarget(analyse(im)); publishVars(); if (reduceMQ.matches) renderStatic();
      }
    });
  }
  function publishVars() { body.style.setProperty('--scn-c1', rgbStr(tgt.c1)); body.style.setProperty('--scn-c2', rgbStr(tgt.c2)); body.style.setProperty('--scn-deep', rgbStr(tgt.deep)); }
  function adopt(img) {
    const first = !curImg;
    curImg = img; curPaint = null;
    setTarget(analyse(img)); showPhoto(img); aimAt(img); upgrade(img);
    if (first) { S.fx = S.fxT; S.fy = S.fyT; S.fr = S.frT; for (const key of ['c1', 'c2', 'hi', 'deep']) for (let i = 0; i < 3; i++) pal[key][i] = tgt[key][i]; }
    else if (!reduceMQ.matches) { S.pulse = 1; S.pings.push({ x: S.fxT, y: S.fyT, age: 0, life: 1.7 }); if (eff.onShift) eff.onShift(); }
    publishVars();
    if (reduceMQ.matches) renderStatic();
  }
  function choose() {
    pending = false;
    if (!eff) return;
    const pool = hoverImg && hoverImg.isConnected ? [hoverImg] : imgs;
    let best = null, bs = 0;
    for (const i of pool) { if (!ready(i)) continue; const s = pool === imgs ? score(i) : 1; if (s > bs) { bs = s; best = i; } }
    if (best && pool === imgs && curImg && curImg !== best && curImg.isConnected && ready(curImg) && score(curImg) >= bs * .82) best = curImg;   // hysteresis: no flicker between neighbours
    if (!best) { if (curImg && curImg.isConnected) aimAt(curImg); else loadFallback(); return; }
    if (best !== curImg) adopt(best); else aimAt(best);
  }
  function loadFallback() {   // pages with no photographs (e.g. calendar) fall back to the category scene
    if (fallbackTried || curImg) return; fallbackTried = true;
    const t = theme(); if (!/^[a-z0-9-]+$/.test(t) || t === 'network') return;
    const im = new Image(); im.onload = () => { if (!curImg) adopt(im); }; im.src = root + 'assets/images/scene-' + t + '.webp';
  }
  const sched = () => { if (!pending) { pending = true; requestAnimationFrame(choose); } };

  /* ---------- wiring ---------- */
  let hoverT = 0;
  doc.addEventListener('pointerover', e => {
    if (e.pointerType === 'touch') return;
    const box = e.target.closest && e.target.closest(TILE), img = box && !box.closest(SKIP) ? box.querySelector('img') : null;
    clearTimeout(hoverT);
    if (!img) { hoverT = setTimeout(() => { hoverImg = null; S.hover = 0; sched(); }, 240); return; }
    hoverT = setTimeout(() => { if (ready(img)) { hoverImg = img; S.hover = 1; sched(); } }, 110);
  }, { passive: true });
  doc.addEventListener('pointerleave', () => { clearTimeout(hoverT); hoverImg = null; S.hover = 0; S.inside = false; sched(); });
  addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return;
    S.mx = e.clientX; S.my = e.clientY; S.inside = true;
    S.energy = Math.min(1, S.energy + Math.hypot(e.movementX || 0, e.movementY || 0) / 220);
  }, { passive: true });
  addEventListener('pointerdown', e => { if (!reduceMQ.matches) S.pings.push({ x: e.clientX, y: e.clientY, age: 0, life: 1.2 }); S.energy = 1; }, { passive: true });
  addEventListener('scroll', sched, { passive: true, capture: true });   // capture: horizontal shelves scroll too
  doc.addEventListener('load', e => { if (e.target && e.target.tagName === 'IMG') sched(); }, true);
  let mutT = 0;
  new MutationObserver(() => { clearTimeout(mutT); mutT = setTimeout(() => { refresh(); sched(); }, 180); }).observe(body, { childList: true, subtree: true });
  let rzT = 0;
  addEventListener('resize', () => { clearTimeout(rzT); rzT = setTimeout(() => { layout(); sizeFx(); if (curImg) paintLayer(layers[front < 0 ? 0 : front], curPaint || curImg); if (eff) eff.seed(); refresh(); sched(); if (reduceMQ.matches) renderStatic(); }, 160); });
  new MutationObserver(() => { effName = ''; setEffect(); if (curImg) { setTarget(analyse(curPaint || curImg)); if (reduceMQ.matches) renderStatic(); } else sched(); }).observe(body, { attributes: true, attributeFilter: ['data-theme'] });
  doc.addEventListener('visibilitychange', () => { doc.hidden ? stop() : start(); });
  reduceMQ.addEventListener('change', () => { host.classList.toggle('scn-still', reduceMQ.matches); if (reduceMQ.matches) { stop(); renderStatic(); } else start(); });
  addEventListener('pageshow', () => { refresh(); sched(); start(); });

  function boot() {
    try {
      host.classList.toggle('scn-still', reduceMQ.matches);
      layout(); sizeFx(); setTarget(null); for (const key of ['c1', 'c2', 'hi', 'deep']) for (let i = 0; i < 3; i++) pal[key][i] = tgt[key][i];
      buildSprites(); setEffect(); refresh(); choose();
      setTimeout(() => { refresh(); choose(); if (!curImg) loadFallback(); }, 900);
      reduceMQ.matches ? renderStatic() : start();
    } catch (e) { console.warn('LiveCeylon backdrop unavailable:', e); host.remove(); body.classList.remove('has-page-scene'); }
  }
  addEventListener('load', () => { refresh(); sched(); });
  boot();
})();
