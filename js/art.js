/* Wardrobe Builder: layered avatar and garment illustrations, built as SVG strings.
   Avatar space: 400 wide, figure centred on x = 200. Left-side shapes are drawn once and mirrored.
   Shoes are drawn in side profile (toe left, heel at x = 200, ground at y = 0) and foreshortened
   onto the avatar's feet. Each garment returns { back, main, top }:
   back = pieces behind the neck (collar backs), main = the garment, top = collars that sit over layers. */
(function (global) {
  'use strict';

  const SKIN = '#f3c9a6', SKIN_SH = '#dfa17d', SKIN_LINE = '#a5643f', SKIN_DK = '#9a5a3a';
  const HAIR_D = '#3a2414', HAIR_L = '#8f6643';
  const SOCK = '#272b35';
  const MIRROR = 'matrix(-1 0 0 1 400 0)';
  const NS = 'vector-effect="non-scaling-stroke"';

  /* ---------- colour helpers ---------- */
  function rgb(h) {
    h = h.replace('#', '');
    if (h.length === 3) h = h.split('').map(c => c + c).join('');
    const n = parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function hex(a) {
    return '#' + a.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  }
  function shade(h, amt) {
    const [r, g, b] = rgb(h);
    if (amt < 0) { const k = 1 + amt; return hex([r * k, g * k, b * k]); }
    return hex([r + (255 - r) * amt, g + (255 - g) * amt, b + (255 - b) * amt]);
  }
  function lum(h) {
    const c = rgb(h).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }
  const dark = h => lum(h) < 0.035;
  const edge = h => dark(h) ? shade(h, 0.3) : shade(h, -0.42);
  const detail = (h, k = 1) => dark(h) ? shade(h, 0.2 * k) : shade(h, -0.24 * k);

  /* ---------- path helpers ---------- */
  const n1 = v => Math.round(v * 10) / 10;
  // Catmull-Rom spline through points; a third element of 1 marks a sharp corner.
  function smooth(pts, closed = true, t = 1) {
    const n = pts.length;
    const get = i => closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))];
    let d = `M${n1(pts[0][0])} ${n1(pts[0][1])}`;
    const segs = closed ? n : n - 1;
    for (let i = 0; i < segs; i++) {
      const p0 = get(i - 1), p1 = get(i), p2 = get(i + 1), p3 = get(i + 2);
      const k1 = p1[2] ? 0 : t / 6, k2 = p2[2] ? 0 : t / 6;
      const c1 = [p1[0] + (p2[0] - p0[0]) * k1, p1[1] + (p2[1] - p0[1]) * k1];
      const c2 = [p2[0] - (p3[0] - p1[0]) * k2, p2[1] - (p3[1] - p1[1]) * k2];
      d += ` C${n1(c1[0])} ${n1(c1[1])} ${n1(c2[0])} ${n1(c2[1])} ${n1(p2[0])} ${n1(p2[1])}`;
    }
    return d + (closed ? ' Z' : '');
  }
  const mirror = pts => pts.map(p => [400 - p[0], p[1], p[2]]);
  function sym(left, t) { return smooth(left.concat(mirror(left.slice(1, -1)).reverse()), true, t); }
  const both = s => s + `<g transform="${MIRROR}">${s}</g>`;
  const P = (d, fill, stroke, w = 1.9, extra = '') =>
    `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" ${extra}/>`;
  const L = (d, stroke, w = 1, extra = '') =>
    `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
  const C = (cx, cy, r, fill, stroke, w = 0.8, extra = '') =>
    `<circle cx="${n1(cx)}" cy="${n1(cy)}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" ${extra}/>`;
  const F = (d, op = 0.2, w = 1.1) => L(d, '#000', w, `opacity="${op}"`);   // fold shadow
  const HL = (d, op = 0.22, w = 1) => L(d, '#fff', w, `opacity="${op}"`);  // highlight

  /* ---------- render context: defs, gradients, patterns ---------- */
  let seq = 0;
  function makeCtx(thumb = false) { return { defs: [], uid: 'w' + (seq++).toString(36) + '_', n: 0, thumb }; }
  function G(ctx) {
    if (ctx.G) return ctx.G;
    const u = ctx.uid, out = {};
    const lin = (id, x2, y2, stops) => {
      ctx.defs.push(`<linearGradient id="${u}${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</linearGradient>`);
      out[id] = `url(#${u}${id})`;
    };
    lin('cyl', 1, 0, [[0, '#000', 0.3], [0.22, '#000', 0.05], [0.5, '#fff', 0.1], [0.78, '#000', 0.05], [1, '#000', 0.32]]);
    lin('tor', 1, 0, [[0, '#000', 0.26], [0.16, '#000', 0.03], [0.5, '#fff', 0.07], [0.84, '#000', 0.03], [1, '#000', 0.28]]);
    lin('vert', 0, 1, [[0, '#fff', 0.08], [0.55, '#000', 0], [1, '#000', 0.16]]);
    lin('skin', 1, 0, [[0, SKIN_DK, 0.34], [0.25, SKIN_DK, 0.05], [0.5, '#fff', 0.1], [0.75, SKIN_DK, 0.05], [1, SKIN_DK, 0.36]]);
    lin('face', 1, 0, [[0, SKIN_DK, 0.3], [0.2, SKIN_DK, 0.04], [0.5, '#fff', 0.06], [0.8, SKIN_DK, 0.04], [1, SKIN_DK, 0.32]]);
    lin('hair', 0, 1, [[0, '#7a5233', 1], [0.5, '#5b3a21', 1], [1, '#3f2716', 1]]);
    lin('shoe', 0, 1, [[0, '#fff', 0.2], [0.45, '#fff', 0], [1, '#000', 0.28]]);
    ctx.G = out;
    return out;
  }
  const ov = (ctx, d, k = 'cyl', op = 1, extra = '') => `<path d="${d}" fill="${G(ctx)[k]}" opacity="${op}" ${extra}/>`;
  function clipTo(ctx, d) {
    const id = ctx.uid + 'c' + (ctx.n++);
    ctx.defs.push(`<clipPath id="${id}"><path d="${d}"/></clipPath>`);
    return `url(#${id})`;
  }
  function paint(ctx, col) {
    if (!col.pat) return col.hex;
    const id = ctx.uid + 'p' + (ctx.n++);
    const b = col.hex, c = col.pat.c2 || detail(b, 1.2);
    let w = 8, h = 8, inner = `<rect width="40" height="40" fill="${b}"/>`;
    switch (col.pat.type) {
      case 'stripe': w = 7; h = 7; inner += `<rect width="2.4" height="7" fill="${c}"/>`; break;
      case 'gingham': inner += `<rect width="4" height="8" fill="${c}" opacity=".45"/><rect width="8" height="4" fill="${c}" opacity=".45"/>`; break;
      case 'check': w = 26; h = 26; inner += `<path d="M0 .6H26M.6 0V26" stroke="${c}" stroke-width="1.1"/>`; break;
      case 'glen': w = 16; h = 16; inner += `<rect width="8" height="8" fill="${c}" opacity=".32"/><rect x="8" y="8" width="8" height="8" fill="${c}" opacity=".32"/><path d="M0 4H16M0 12H16M4 0V16M12 0V16" stroke="${c}" stroke-width=".55" opacity=".55"/>`; break;
      case 'herringbone': w = 8; h = 5; inner += `<path d="M0 5L4 0L8 5" fill="none" stroke="${c}" stroke-width=".9" opacity=".6"/>`; break;
      case 'tweed': w = 7; h = 7; inner += `<rect x="1" y="1" width="1.4" height="1.4" fill="${c}" opacity=".7"/><rect x="4.5" y="3.5" width="1.3" height="1.3" fill="${shade(b, 0.25)}" opacity=".7"/><rect x="2.5" y="5.2" width="1.2" height="1.2" fill="${c}" opacity=".5"/>`; break;
      case 'cord': w = 3.4; h = 10; inner += `<rect width="1.1" height="10" fill="${detail(b, 0.8)}" opacity=".85"/><rect x="2" width=".6" height="10" fill="${shade(b, 0.15)}" opacity=".6"/>`; break;
      case 'quilt': w = 18; h = 18; inner += `<path d="M0 0L18 18M18 0L0 18" stroke="${detail(b, 1.4)}" stroke-width=".9"/><path d="M0 2L16 18M2 0L18 16M16 0L0 16M18 2L2 18" stroke="${shade(b, 0.14)}" stroke-width=".6" opacity=".6"/>`; break;
      case 'heather': w = 4; h = 4; inner += `<rect width="1" height="1" fill="${shade(b, 0.18)}"/><rect x="2" y="2" width="1" height="1" fill="${shade(b, -0.12)}"/>`; break;
      case 'denim': w = 4; h = 4; inner += `<path d="M0 4L4 0" stroke="${shade(b, 0.16)}" stroke-width=".8" opacity=".6"/>`; break;
      case 'suede': w = 5; h = 5; inner += `<rect x="1" y="1" width="1" height="1" fill="${shade(b, 0.12)}"/><rect x="3" y="3" width="1" height="1" fill="${shade(b, -0.1)}"/>`; break;
      case 'wax': w = 30; h = 30; inner += `<path d="M3 4Q8 12 6 22M18 2Q22 10 21 20" fill="none" stroke="${shade(b, 0.22)}" stroke-width="1" opacity=".5"/>`; break;
      case 'knit': w = 4; h = 4; inner += `<path d="M0 0L2 3L4 0" fill="none" stroke="${shade(b, dark(b) ? 0.1 : -0.08)}" stroke-width=".5" opacity=".7"/>`; break;
      case 'tartan': w = 24; h = 24; inner = `<rect width="24" height="24" fill="#2c4a38"/><rect y="9" width="24" height="6" fill="#1f2b45" opacity=".85"/><rect x="9" width="6" height="24" fill="#1f2b45" opacity=".6"/><path d="M0 12H24M12 0V24" stroke="#a3302c" stroke-width="1"/><path d="M0 3H24M3 0V24" stroke="#d8c27a" stroke-width=".5" opacity=".7"/>`; break;
      default: break;
    }
    ctx.defs.push(`<pattern id="${id}" patternUnits="userSpaceOnUse" width="${w}" height="${h}">${inner}</pattern>`);
    return `url(#${id})`;
  }

  /* ---------- body geometry ---------- */
  // Arm profile (left arm): [y, centre x, half width]
  const ARM = [[178, 121, 13], [205, 119, 17.5], [260, 117, 15.5], [300, 114.5, 14.2], [340, 112, 13.8], [380, 110, 13.2], [420, 108.5, 12.6], [458, 108, 11.4]];
  function armAt(y) {
    for (let i = 0; i < ARM.length - 1; i++) {
      const a = ARM[i], b = ARM[i + 1];
      if (y >= a[0] && y <= b[0]) { const t = (y - a[0]) / (b[0] - a[0]); return [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
    }
    const l = ARM[ARM.length - 1]; return [l[1], l[2]];
  }
  function sleevePts(e, endY, o = {}) {
    const sx = o.sx ?? 118, sy = o.sy ?? 175, k = o.k ?? 0.35, flare = o.flare || 0;
    const rows = ARM.filter(a => a[0] > 200 && a[0] < endY - 6);
    const [ce, we] = armAt(endY);
    const outer = [[sx - e, sy - e * 0.4, 1]].concat(rows.map(([y, c, w]) => [c - w - e, y]), [[ce - we - e - flare, endY, 1]]);
    const inner = [[ce + we + e * k + flare, endY, 1]]
      .concat(rows.slice().reverse().filter(a => a[0] >= 250).map(([y, c, w]) => [c + w + e * k, y]),
        [[136 - e * 0.3, 236, 1], [126 - e * 0.6, 206]]);
    return outer.concat(inner);
  }
  function bandAt(y, e, k = 0.35) { const [c, w] = armAt(y); return [c - w - e, c + w + e * k]; }
  function cuffBand(e, endY, h, fill, st, k) {
    const [a1, b1] = bandAt(endY - h, e, k), [a2, b2] = bandAt(endY, e, k);
    return P(`M${n1(a1)} ${endY - h} L${n1(b1)} ${endY - h} L${n1(b2)} ${endY} L${n1(a2)} ${endY} Z`, fill, st, 1);
  }
  function ribLines(x1, x2, y1, y2, st, step = 4) {
    let d = '';
    for (let x = x1 + step / 2; x < x2; x += step) d += `M${n1(x)} ${y1 + 1}V${y2 - 1}`;
    return L(d, st, 0.6, 'opacity=".45"');
  }
  // Sleeve with cylinder shading and elbow / cuff folds
  function sleeve(ctx, fill, st, e, endY, o = {}) {
    const d = smooth(sleevePts(e, endY, o));
    const k = o.k ?? 0.35;
    let s = P(d, fill, st) + ov(ctx, d, 'cyl');
    if (endY > 360) {
      const [c, w] = armAt(338), inn = c + w + e * k, out = c - w - e;
      s += F(`M${n1(inn - 1)} 328 Q${n1(inn - 7)} 333 ${n1(inn - 12)} 330 M${n1(inn - 1)} 341 Q${n1(inn - 9)} 347 ${n1(inn - 15)} 342 M${n1(out + 1)} 334 Q${n1(out + 6)} 338 ${n1(out + 10)} 335`, 0.24);
      s += F(`M${n1(inn - 2)} 258 Q${n1(inn - 7)} 292 ${n1(inn - 4)} 322`, 0.1);
      const [c2, w2] = armAt(endY - 18);
      s += F(`M${n1(c2 - w2 - e + 3)} ${endY - 20} Q${n1(c2)} ${endY - 14} ${n1(c2 + w2 + e * k - 3)} ${endY - 21}`, 0.14);
    }
    return s;
  }
  function torsoL(e, hemY, neck, o = {}) {
    const sx = o.sx ?? 118, sy = o.sy ?? 175, waist = o.waist ?? 147, hip = o.hip ?? 146;
    return neck.concat([
      [152 - e * 0.3, 162 - e * 0.5], [sx - e, sy - e * 0.4, 1], [126 - e * 0.6, 205], [136 - e * 0.7, 236],
      [139 - e, 262], [waist - e, 330], [hip - e, hemY, 1], [200, hemY, 1]
    ]);
  }
  const torsoShade = (ctx, d) => ov(ctx, d, 'tor') + ov(ctx, d, 'vert', 0.7);
  // collar back that wraps behind the neck (drawn before the body)
  function backBand(ctx, fill, st, x1, top, bottom) {
    const d = `M${x1} ${bottom} Q${x1} ${top + 6} ${x1 + 6} ${top} L${400 - x1 - 6} ${top} Q${400 - x1} ${top + 6} ${400 - x1} ${bottom} Z`;
    return P(d, fill, st, 1.1) + `<path d="${d}" fill="#000" opacity=".16"/>`;
  }

  /* ---------- the person ---------- */
  function bodyBase(ctx) {
    const out = [];
    // arms
    const armOuter = ARM.slice(1).map(([y, c, w]) => [c - w, y]);
    const armInner = ARM.slice(1).reverse().map(([y, c, w]) => [c + w, y]);
    const ad = smooth([[124, 172]].concat(armOuter, armInner, [[140, 200]]));
    out.push(both(P(ad, SKIN, SKIN_LINE, 1.8) + ov(ctx, ad, 'skin')));
    // torso skin (seen through open collars)
    out.push(P(sym([[200, 150], [183, 148], [152, 162], [118, 175, 1], [126, 205], [137, 236], [139, 262], [147, 330], [146, 410, 1], [200, 410, 1]]), SKIN, SKIN_LINE, 1.6));
    out.push(L('M186 178 Q200 186 214 178', SKIN_SH, 1.4, 'opacity=".6"'));
    // neck: short and sturdy, shadow under the chin
    const nd = 'M178 118 L178 158 Q200 170 222 158 L222 118 Z';
    out.push(P(nd, SKIN, SKIN_LINE, 1.8) + ov(ctx, nd, 'skin'));
    out.push(`<path d="M178 136 Q200 166 222 136 L222 154 Q200 170 178 154 Z" fill="${SKIN_DK}" opacity=".22"/>`);
    return out.join('');
  }
  function socks() {
    return both(P('M161 780 H193 L192.5 822 H162 Z', SOCK, shade(SOCK, 0.25), 1));
  }
  // Big friendly cartoon head: drawn last so the chin sits over the collar
  function head(ctx) {
    const g = G(ctx), out = [];
    // ears
    out.push(both(P('M150 90 Q136.5 84 135 100 Q134.5 116 149.5 122', SKIN, SKIN_LINE, 2)
      + L('M146 94.5 Q139.5 100 141.5 109.5 Q143.5 113 146.5 110', SKIN_LINE, 1.3, 'opacity=".6"')));
    // face
    const fd = sym([[200, 37], [176, 40], [158, 51], [149, 69], [147, 91], [148, 109], [153, 124], [163, 136], [180, 145.5], [200, 149]]);
    out.push(P(fd, SKIN, SKIN_LINE, 2.1) + ov(ctx, fd, 'face', 0.75));
    out.push(`<path d="M153 82 Q160 71 180 67 Q200 64 222 67 Q240 71 247 82 Q240 77 222 73.5 Q200 70.5 180 73.5 Q161 77 153 86 Z" fill="${SKIN_SH}" opacity=".5"/>`);
    out.push(both(`<ellipse cx="165" cy="119" rx="9.5" ry="5.5" fill="#f2937f" opacity=".26"/>`));
    // hair: short sides, volume on top swept to his left, side part
    out.push(P('M148 108 C142 92 141 74 146 60 C151 44 164 31 182 24 C199 17 220 17 236 24 C250 30 259 44 259 61 C259 76 257 92 252 108 L247.5 108 C247.5 98 246.5 90 243.5 84 C240.5 78.5 235.5 74.5 230 71.5 C226 75 220 77 213 77 C216 73 217 70 216.5 66.5 C208 69.5 199 70.5 189.5 68.5 C192 66 193 63.5 192.5 60.5 C182 64 172 69 165 76 C160 81 157 88 156 95 C155 99 154.5 104 154 108 Z', g.hair, HAIR_D, 2));
    out.push(`<path d="M176 37 C193 27 215 25 235 31 C216 30.5 196 34 182 42 Z" fill="${HAIR_L}" opacity=".75"/>`);
    out.push(`<path d="M199 48 C214 42.5 233 43.5 247 52 C232 49 216 50 203 55 Z" fill="${HAIR_L}" opacity=".55"/>`);
    out.push(L('M179 31 Q172 43 167 56', HAIR_D, 1.4, 'opacity=".7"'));
    out.push(L('M195 40 Q220 33.5 245 44 M189 53 Q214 46 249 58 M172 60 Q180 52 192 48', HAIR_D, 1.3, 'opacity=".45"'));
    out.push(both(`<path d="M148.5 106 L154.3 106 L154.8 116 L150.2 115 Z" fill="${HAIR_D}" opacity=".8"/>`));
    // brows
    out.push(both(`<path d="M159.5 84 Q170 72 188.5 76.5 Q190.8 79.2 188.8 81.2 Q172 77.8 162 87.2 Q158.6 86.6 159.5 84 Z" fill="${HAIR_D}"/>`));
    // eyes: large almond whites, big irises, bold lash line, catch-lights
    const eyeD = 'M162 99.5 Q174 86 189 97.5 Q177 110 162 99.5 Z';
    const cp = clipTo(ctx, eyeD);
    out.push(both(P(eyeD, '#fff', '#fff', 0.1)
      + `<g clip-path="${cp}">${C(176, 98.4, 6.6, '#7b5330', '#4a2f1c', 1)}${C(176, 98.4, 3.2, '#1b120c', 'none', 0)}<path d="M160 90 Q175 86 190 90 L190 93 Q175 90 160 94 Z" fill="#000" opacity=".08"/></g>`
      + C(178.8, 95.8, 1.9, '#fff', 'none', 0) + C(173.4, 101, 0.9, '#fff', 'none', 0, 'opacity=".85"')
      + L('M160.5 99 Q174 84.6 190 96.6', '#24160d', 2.8) + L('M189.5 96.6 L193 94.6', '#24160d', 2)
      + L('M165 103 Q176 107.5 186.5 102', SKIN_LINE, 1.1, 'opacity=".5"')
      + L('M164 88.5 Q175 81.5 187 86', SKIN_SH, 1.1, 'opacity=".5"')));
    // nose
    out.push(L('M205 101 Q207.8 111 208.2 117', SKIN_SH, 1.8, 'opacity=".8"'));
    out.push(L('M192 118.5 Q195.5 124.5 200 124.5 Q204.5 124.5 208 118.5', SKIN_LINE, 1.8));
    out.push(`<ellipse cx="200" cy="121.5" rx="6.5" ry="2.2" fill="${SKIN_DK}" opacity=".14"/>`);
    // smile with teeth
    const md = 'M186 130 Q200 128 214 130 Q211.5 141.5 200 142 Q188.5 141.5 186 130 Z';
    const cpm = clipTo(ctx, md);
    out.push(P(md, '#6e2622', '#5a2520', 1.5));
    out.push(`<g clip-path="${cpm}"><path d="M182 128 Q200 126 218 128 L218 134.5 Q200 137 182 134.5 Z" fill="#fff"/><ellipse cx="200" cy="143" rx="8.5" ry="3.8" fill="#c4545a"/></g>`);
    out.push(L('M183 128.6 Q185.5 130 186.5 132.4 M217 128.6 Q214.5 130 213.5 132.4', SKIN_LINE, 1.4));
    out.push(L('M192 146.6 Q200 148.6 208 146.6', SKIN_SH, 1.2, 'opacity=".55"'));
    return out.join('');
  }
  function hands(ctx) {
    const [wc] = armAt(455);
    const hd = 'M-12 -2 C-14 10 -15 22 -14 32 C-13.5 40 -11 47 -7 51 C-4 54 0 55 4 54 C8 53 11 49 12.5 43 C14 36 15 26 14.5 16 C14 8 13 2 12 -2 Z';
    const th = 'M8.5 7 C14.5 11 17 21 15.5 30 C14.6 34.5 11.2 35.5 9.6 32.4 C8.4 25 7.8 16 8.5 7 Z';
    const h = P(hd, SKIN, SKIN_LINE, 1.8) + ov(ctx, hd, 'skin')
      + L('M-7.5 37 Q-6.5 45 -5.5 51.5 M-1.8 39 Q-1.2 47 -0.8 54.4 M3.8 39 Q4.3 46.5 4.4 53.6', SKIN_LINE, 1.1, 'opacity=".6"')
      + P(th, SKIN, SKIN_LINE, 1.4) + ov(ctx, th, 'skin', 0.5);
    return both(`<g transform="translate(${n1(wc)} 453) scale(1.12)">${h}</g>`);
  }

  /* ---------- shirts ---------- */
  function collarLeaf(kind) {
    if (kind === 'ocbd') return [[184, 137], [176, 153], [174, 186, 1], [199, 178, 1], [191, 152]];
    if (kind === 'polo') return [[185, 139], [176, 153], [171, 174, 1], [197, 168, 1], [190, 152]];
    return [[184, 137], [173, 151], [163, 175, 1], [199, 173, 1], [191, 151]];
  }
  const COLLAR_SHADOW = { ocbd: 'M175.5 189 L199 181', polo: 'M172.5 177 L197 171', dress: 'M164.5 178 L199 176' };
  function collarTop(ctx, col, fill, st, kind) {
    const leaf = smooth(collarLeaf(kind), true, 0.5);
    return both(F(COLLAR_SHADOW[kind], 0.22, 2.2) + P(leaf, fill, st) + ov(ctx, leaf, 'vert', 0.8)
      + (kind === 'ocbd' ? C(177, 181, 1.5, shade(col.hex, 0.3), detail(col.hex)) : ''));
  }
  function wovenShirt(col, ctx, kind) {
    const fill = paint(ctx, col), st = edge(col.hex), dt = detail(col.hex);
    let left = torsoL(2, 404, [[200, 182, 1], [188, 154], [184, 147]]);
    const hemB = ctx.thumb ? 440 : 404;
    if (ctx.thumb) left = left.slice(0, -2).concat([[144, 418, 1], [168, 433], [200, 440, 1]]);
    const d = sym(left);
    let m = P(d, fill, st) + torsoShade(ctx, d);
    m += P(`M196 182 H204 V${hemB - 2} H196 Z`, fill, dt, 0.8) + F(`M204.6 186 V${hemB - 4}`, 0.12, 1.4);
    for (const y of [198, 234, 270, 306, 342, 378]) m += C(200, y, 1.8, shade(col.hex, 0.3), dt, 0.7);
    if (kind === 'ocbd') m += P('M213 236 H237 V260 Q225 264 213 260 Z', fill, dt, 1) + F('M214 262.5 Q225 266.5 236 262.5', 0.15);
    m += both(F('M137 244 Q150 252 162 254', 0.16) + F('M141 300 Q150 309 158 311', 0.1));
    if (!ctx.thumb) m += both(F('M158 368 Q161 379 157 391 M171 371 Q174 381 170 392', 0.16));
    m += both(sleeve(ctx, fill, st, 2, 452) + cuffBand(2, 452, 13, fill, st) + C(bandAt(446, 2)[1] - 4, 446, 1.3, shade(col.hex, 0.3), dt, 0.6));
    return { main: m, top: collarTop(ctx, col, fill, st, kind), back: backBand(ctx, fill, st, 176, 128, 152) };
  }
  function knitPolo(col, ctx, long) {
    const c2 = col.pat ? col : Object.assign({}, col, { pat: { type: 'knit' } });
    const fill = paint(ctx, c2), st = edge(col.hex), dt = detail(col.hex);
    const d = sym(torsoL(2.5, 404, [[200, 166, 1], [189, 153], [184, 147]]));
    let m = P(d, fill, st) + torsoShade(ctx, d);
    m += P('M195 151 H205 V214 H195 Z', fill, dt, 1) + F('M195 215 H205', 0.2);
    m += C(200, 186, 1.8, shade(col.hex, 0.3), dt) + C(200, 203, 1.8, shade(col.hex, 0.3), dt);
    m += both(F('M137 244 Q150 252 162 254', 0.16));
    if (!ctx.thumb) m += both(F('M158 370 Q161 380 157 391 M171 372 Q174 382 170 392', 0.16));
    if (long) m += both(sleeve(ctx, fill, st, 2.5, 452) + cuffBand(2.5, 452, 10, fill, st) + ribLines(...bandAt(447, 2.5), 442, 452, dt, 3));
    else m += both(sleeve(ctx, fill, st, 2.5, 286, { flare: 2 }) + cuffBand(2.5, 286, 8, fill, st) + F('M108 252 Q114 260 112 270', 0.14));
    return { main: m, top: collarTop(ctx, col, fill, st, 'polo'), back: backBand(ctx, fill, st, 177, 130, 152) };
  }

  /* ---------- pants ---------- */
  // Legs are drawn full length and compressed below the waistband for cartoon proportions
  const LEG_K = 0.82, LEGS = `matrix(1 0 0 ${LEG_K} 0 ${380 * (1 - LEG_K)})`, GROUND = 380 + (830 - 380) * LEG_K;
  const FIT = { slacks: 37, chinos: 37, cords: 39, 'perf-5pocket': 34, denim: 36 };
  const HEM = 798;
  function pants(col, ctx, kind) {
    const fill = paint(ctx, col), st = edge(col.hex), dt = detail(col.hex);
    const hw = FIT[kind] / 2, ac = 176, H = HEM;
    const d = sym([[200, 380, 1], [147, 380, 1], [143, 420], [145, 480], [151, 600], [ac - hw, H, 1], [ac + hw, H, 1], [194, 600], [198, 482], [200, 466, 1]]);
    let m = P(d, fill, st);
    const leg = smooth([[147, 384, 1], [143, 420], [145, 480], [151, 600], [ac - hw, H, 1], [ac + hw, H, 1], [194, 600], [198, 482], [201, 462], [200, 384, 1]]);
    m += both(ov(ctx, leg, 'cyl', 0.9));
    m += P('M147 380 H253 V392 H147 Z', fill, st, 1) + ov(ctx, 'M147 380 H253 V392 H147 Z', 'vert', 0.8);
    m += [160, 184, 216, 240].map(x => P(`M${x - 1.7} 379.5 H${x + 1.7} V395 H${x - 1.7} Z`, fill, dt, 0.8)).join('');
    m += L('M203.5 392 V438 Q203.5 447 196 449', dt, 1) + F('M200.5 392 V446', 0.18, 1.2);
    if (kind === 'perf-5pocket' || kind === 'denim') {
      const s = kind === 'denim' ? '#c99a4e' : dt;
      m += both(L('M172 392 Q170 414 147.5 419', s, 1.1) + F('M171 394 Q169 413 148 417.5', 0.15, 1.6));
      m += P('M224 393 Q225 404 238 404 L238 393 Z', fill, s, 0.9);
      if (kind === 'denim') {
        m += both(L('M174 393 Q172 417 147.5 423', s, 0.9, 'stroke-dasharray="2 2"'));
        m += both(L('M150 430 L154 600 L159 794', s, 0.8, 'stroke-dasharray="2 2" opacity=".7"'));
        m += both(C(171.5, 394.5, 1.3, '#b88a45', '#7a5a2a', 0.6) + C(148.5, 418, 1.3, '#b88a45', '#7a5a2a', 0.6));
        m += C(200, 386, 2.4, '#b9b3a6', '#7a7468', 0.8);
      }
    } else {
      m += both(L('M153 394 L162 438', dt, 1.1) + F('M155 396 L163 436', 0.12, 1.8));
      if (kind === 'slacks') m += P('M198 380 H207 V392 H198 Z', fill, dt, 0.8) + C(203, 386, 1.3, shade(col.hex, -0.3), dt, 0.5);
    }
    if (kind === 'slacks') m += both(HL(`M176 470 V${H - 2}`, dark(col.hex) ? 0.18 : 0.35, 1.2) + F(`M177.3 470 V${H - 2}`, 0.12, 0.8));
    // folds: crotch whiskers, knee, break over the shoe
    m += both(F('M197 470 Q190 462 182 459 M196 481 Q188 475 179 473', 0.14));
    m += both(F('M158 596 Q172 601 188 595', 0.1));
    m += both(F(`M${ac - hw + 2} ${H - 12} Q${ac} ${H - 5} ${ac + hw - 2} ${H - 13}`, 0.2) + F(`M${ac - hw + 4} ${H - 26} Q${ac - 4} ${H - 21} ${ac + hw - 9} ${H - 28}`, 0.1));
    return { main: m };
  }

  /* ---------- belt ---------- */
  function belt(col, ctx) {
    const st = edge(col.hex), metal = '#cbc3b0', ml = '#857d6e';
    const d = 'M147 381 H253 V391.5 H147 Z';
    let m = P(d, paint(ctx, col), st, 1) + ov(ctx, d, 'shoe', 1);
    m += L('M149 383 H251 M149 389.5 H251', shade(col.hex, 0.25), 0.6, 'stroke-dasharray="2 1.6" opacity=".7"');
    m += `<rect x="191.5" y="378.5" width="17" height="15.5" rx="2" fill="${metal}" stroke="${ml}" stroke-width="1"/>`;
    m += `<rect x="194.5" y="381.5" width="11" height="9.5" rx="1" fill="${col.hex}" stroke="${ml}" stroke-width=".8"/>`;
    m += L('M199 386.2 H207', ml, 1.3) + HL('M193 380.5 H206', 0.6, 0.8);
    return { main: m };
  }

  /* ---------- shoes (side profile) ---------- */
  const PW = (d, f, s, w = 1.1, extra = '') => P(d, f, s, w, NS + ' ' + extra);
  const PL = (d, s, w = 0.8, extra = '') => L(d, s, w, NS + ' ' + extra);
  function dressSole(soleC, heelH) {
    const se = edge(soleC);
    let s = PW(smooth([[3, -9, 1], [1, -6], [6, -2], [20, -1], [100, -1], [147, -10, 1], [150, -heelH + 1, 1], [100, -6], [20, -6]]), soleC, se, 1);
    s += PW(`M148 -${heelH} H200 L198.5 0 H153 Z`, shade(soleC, 0.18), se, 1);
    for (let y = heelH - 6; y > 3; y -= 6) s += PL(`M151 -${y} H199`, se, 0.6, 'opacity=".55"');
    s += `<path d="M153 -2.6 H198.6 L198.5 0 H153 Z" fill="#141010"/>`;
    return s;
  }
  function eyelets(x0, y0, x1, y1, n, fill, lace) {
    let s = '';
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1), x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t;
      if (i < n - 1) { const t2 = (i + 1) / (n - 1); s += PL(`M${n1(x)} ${n1(y - 1.5)} L${n1(x0 + (x1 - x0) * t2)} ${n1(y0 + (y1 - y0) * t2 - 2.5)}`, lace, 1.6); }
      s += C(x, y, 1, fill, 'none', 0);
    }
    return s;
  }
  function shoeProfile(col, ctx, kind) {
    const fill = paint(ctx, col), st = edge(col.hex), dt = detail(col.hex);
    const soleC = col.sole || '#2b1d14';
    const lace = col.lace || (dark(col.hex) ? '#4a4a4e' : shade(col.hex, -0.45));
    const eye = dark(col.hex) ? '#777' : shade(col.hex, -0.55);
    const shine = (x, y, rx, ry, a) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#fff" opacity=".24" transform="rotate(${a} ${x} ${y})"/>`;
    let s = '', up;
    switch (kind) {
      case 'oxford': {
        s += dressSole(soleC, 17);
        up = smooth([[3, -9, 1], [0, -20], [6, -33], [30, -46], [62, -56], [88, -65], [104, -72, 1], [140, -69], [176, -68], [193, -72, 1], [201, -52], [199, -17, 1], [150, -17], [100, -6], [20, -6]]);
        s += PW('M110 -72 Q114 -81 125 -80 L122 -72 Z', shade(col.hex, -0.1), st, 0.8);
        s += PW(up, fill, st, 1.2) + ov(ctx, up, 'shoe');
        s += PL('M28 -45 Q18 -27 21 -7', dt, 1) + PL('M31 -44.5 Q21.5 -27 24 -7', shade(col.hex, 0.22), 0.7, 'stroke-dasharray="1.5 1.5"');
        s += PL('M97 -67 Q106 -48 122 -34 Q136 -24 147 -17', dt, 0.9);
        s += PL('M187 -71 Q185 -44 189 -17', dt, 0.8);
        s += PL('M95 -67 L121 -76', dt, 1);
        s += eyelets(98, -67, 117, -74, 5, eye, lace);
        s += shine(46, -44, 17, 3.6, -16) + shine(150, -60, 14, 2.6, -2);
        s += PL('M10 -8.5 L147 -18.5', shade(soleC, 0.35), 0.6, 'stroke-dasharray="1.6 1.6" opacity=".7"');
        break;
      }
      case 'loafer': {
        s += dressSole(soleC, 16);
        s += PW('M108 -61 Q140 -60 170 -57 Q186 -61 195 -63 L195 -65 Q170 -63.5 140 -64 Q120 -64 108 -61 Z', shade(col.hex, -0.55), st, 0.6);
        up = smooth([[3, -9, 1], [0, -19], [6, -31], [30, -42], [60, -50], [86, -57], [104, -61, 1], [128, -56], [158, -54], [184, -59], [195, -63, 1], [201, -48], [199, -17, 1], [150, -17], [100, -6], [20, -6]]);
        s += PW(up, fill, st, 1.2) + ov(ctx, up, 'shoe');
        s += PL('M14 -31 Q50 -44 97 -56', dt, 1.1) + PL('M15 -28 Q51 -41 97 -53', shade(col.hex, 0.25), 0.7, 'stroke-dasharray="1.4 1.4"');
        const strap = 'M92 -58 L117 -57 L124 -30 L99 -28 Z';
        s += PW(strap, fill, st, 0.9) + ov(ctx, strap, 'shoe') + F('M99 -27 L124 -29', 0.25, 1.5);
        s += `<path d="M100 -52.5 Q106.5 -56 113 -52.5 Q106.5 -49.5 100 -52.5 Z" fill="${shade(col.hex, -0.6)}"/>`;
        s += PL('M126 -30 Q150 -24 168 -17', dt, 0.8) + PL('M186 -60 Q184 -36 188 -17', dt, 0.8);
        if (!col.pat) s += shine(44, -39, 16, 3.2, -14) + shine(150, -47, 12, 2.2, -3);
        break;
      }
      case 'chelsea': {
        s += dressSole(soleC, 20);
        s += L('M182 -132 L182.5 -149 Q189 -155 195 -149 L194 -132', shade(col.hex, -0.2), 3.2, NS);
        up = smooth([[3, -9, 1], [0, -20], [6, -33], [30, -46], [60, -57], [84, -68], [98, -88], [104, -110], [108, -132, 1], [186, -135, 1], [191, -112], [195, -82], [201, -48], [199, -20, 1], [150, -20], [100, -6], [20, -6]]);
        s += PW(up, fill, st, 1.2) + ov(ctx, up, 'shoe');
        const gore = col.gore || (dark(col.hex) ? '#101012' : shade(col.hex, -0.5));
        s += PW('M132 -133.5 L168 -134.5 L155.5 -68 L148.5 -68 Z', gore, st, 0.8);
        let rib = ''; for (let i = 1; i < 6; i++) rib += `M${n1(132 + i * 6)} -133.5 L${n1(148.5 + i * 1.2)} -70 `;
        s += PL(rib, shade(gore, 0.25), 0.6, 'opacity=".8"');
        s += PL('M100 -84 Q120 -80 132 -74', dt, 0.8) + PL('M182 -104 Q178 -62 188 -20', dt, 0.8);
        if (!col.pat) s += shine(44, -43, 16, 3.2, -16) + shine(116, -112, 3, 14, 4);
        s += PL('M10 -8.5 L147 -21.5', shade(soleC, 0.35), 0.6, 'stroke-dasharray="1.6 1.6" opacity=".7"');
        break;
      }
      case 'dress-sneaker': {
        const sd = smooth([[6, -12, 1], [1, -8], [4, -2], [14, 0, 1], [195, 0, 1], [200, -3], [201, -12, 1]]);
        s += PW(sd, soleC, edge(soleC), 1) + PL('M4 -7 L200 -7', shade(soleC, -0.22), 0.7) + PL('M7 -1.6 H195', shade(soleC, -0.18), 1.6);
        s += PW('M114 -70 Q119 -82 131 -80 L128 -68 Z', shade(col.hex, -0.08), st, 0.8);
        up = smooth([[6, -12, 1], [0, -21], [8, -34], [36, -45], [72, -55], [100, -64], [116, -71, 1], [150, -66], [176, -65], [192, -70, 1], [200, -55], [201, -12, 1]]);
        s += PW(up, fill, st, 1.2) + ov(ctx, up, 'shoe', 0.8);
        s += PL('M35 -45 Q24 -30 26 -12', dt, 0.9);
        s += PL('M97 -56 Q110 -36 122 -12', dt, 0.8);
        const hc = 'M168 -12 Q166 -42 176 -63 L192 -69 L200 -55 L201 -12 Z';
        s += PW(hc, fill, st, 0.8) + ov(ctx, hc, 'shoe');
        s += PL('M95 -62 L123 -73', dt, 1) + eyelets(98, -63, 120, -71.5, 6, eye, col.lace || (dark(col.hex) ? '#e8e2d4' : shade(col.hex, -0.4)));
        for (let i = 0; i < 6; i++) s += C(30 + i * 5, -31 - i * 1.8, 0.6, dt, 'none', 0, 'opacity=".7"');
        break;
      }
      case 'leather-sneaker': {
        const sd = smooth([[8, -22, 1], [1, -14], [3, -3], [14, 0, 1], [194, 0, 1], [200, -4], [201, -22, 1]]);
        s += PW(sd, soleC, edge(soleC), 1) + PL('M5 -13 L199 -13', shade(soleC, -0.38), 0.7, 'stroke-dasharray="1.6 1.4"') + PL('M6 -3 H196', shade(soleC, -0.15), 1.4);
        s += PW('M114 -77 Q118 -90 131 -89 L129 -75 Z', shade(col.hex, -0.06), st, 0.8);
        up = smooth([[8, -22, 1], [1, -31], [10, -44], [40, -54], [76, -63], [102, -71], [116, -78, 1], [152, -72], [178, -71], [192, -76, 1], [200, -60], [201, -22, 1]]);
        s += PW(up, fill, st, 1.2) + ov(ctx, up, 'shoe', 0.7);
        s += PL('M39 -54 Q27 -37 29 -22', dt, 0.9) + PL('M42 -53.5 Q30.5 -37 32 -22', shade(col.hex, -0.3), 0.6, 'stroke-dasharray="1.3 1.3"');
        s += PL('M166 -22 Q164 -50 176 -70', dt, 0.8);
        if (col.accent) s += PW('M80 -61 L102 -30 L138 -65 L129 -66 L102.5 -39 L90 -62.5 Z', col.accent, edge(col.accent), 0.8);
        s += PW('M183 -75 L195 -75.5 L200 -61 L200 -44 L186 -46 Z', col.accent || shade(col.hex, -0.08), st, 0.8);
        s += PL('M96 -69 L125 -80', dt, 1) + eyelets(99, -69.5, 122, -78.5, 7, eye, col.lace || shade(col.hex, -0.3));
        break;
      }
      case 'western-boot': {
        const sc = shade(soleC, 0.2), se = edge(soleC);
        s += PW('M156 -27 H199 L193 0 H165 Z', sc, se, 1);
        for (let y = 21; y > 3; y -= 6) s += PL(`M${n1(158 + (27 - y) * 0.3)} -${y} H${n1(198.5 - (27 - y) * 0.2)}`, se, 0.6, 'opacity=".55"');
        s += `<path d="M165.5 -2.6 H193.4 L193 0 H165 Z" fill="#141010"/>`;
        s += PW(smooth([[2, -9, 1], [-6, -11, 1], [-3, -7], [6, -4], [30, -2], [90, -3], [130, -12], [156, -24, 1], [156, -27, 1], [130, -16], [90, -7], [30, -6]]), soleC, se, 1);
        s += PW('M141 -139 L139.5 -161 Q146 -165 152 -161 L150.5 -140 Z', shade(col.hex, -0.15), st, 0.9);
        up = smooth([[2, -9, 1], [-6, -11, 1], [3, -21], [30, -31], [64, -44], [90, -62], [100, -92], [99, -152, 1], [124, -146], [146, -140], [170, -146], [196, -154, 1], [197, -120], [200, -82], [204, -48], [199, -27, 1], [156, -27], [110, -10], [30, -6]]);
        s += PW(up, fill, st, 1.2) + ov(ctx, up, 'shoe');
        const sc2 = shade(col.hex, 0.4);
        s += PL('M95 -74 Q150 -79 203 -66', dt, 0.9);
        s += PL('M176 -66 Q170 -42 178 -27', dt, 0.8);
        s += PL('M9 -22 Q24 -31 41 -27 Q30 -20 15 -18', sc2, 0.8);
        let st2 = '';
        for (let i = 0; i < 3; i++) st2 += `M${112 + i * 5} ${-142 + i * 2} Q${152 + i * 3} ${-130 + i * 4} ${132 + i * 4} ${-104 + i * 3} Q${122 + i * 4} ${-92} ${152 + i * 6} ${-84} `;
        s += PL(st2, sc2, 0.7, 'opacity=".9"');
        s += shine(38, -30, 15, 3, -16) + shine(108, -118, 3, 16, 2);
        break;
      }
      default: break;
    }
    return s;
  }
  const PROFILE_BOX = { oxford: '-10 -90 222 102', loafer: '-10 -80 222 92', chelsea: '-10 -162 222 174', 'dress-sneaker': '-10 -90 222 102', 'leather-sneaker': '-10 -98 222 110', 'western-boot': '-16 -172 228 184' };
  function shoe(col, ctx, kind) {
    const prof = shoeProfile(col, ctx, kind);
    const ground = GROUND;
    const shadow = `<ellipse cx="166" cy="${ground + 7}" rx="38" ry="4.5" fill="#000" opacity=".1"/>`;
    return { main: both(shadow + `<g transform="translate(194 ${ground}) skewY(-8) scale(.36 .55) translate(-200 0)">${prof}</g>`), prof };
  }

  /* ---------- sweaters and layers ---------- */
  function standCollar(ctx, fill, st, dt, bottomY) {
    const leaf = smooth([[179, 131, 1], [174, 148], [178, 162], [200, bottomY, 1], [192, 160], [188, 144], [188, 133, 1]], true, 0.6);
    return both(F(`M176 152 Q182 170 200 ${bottomY + 2}`, 0.2, 2.2) + P(leaf, fill, st) + ov(ctx, leaf, 'vert', 0.8) + L(`M191 136 L193.5 160 L200 ${bottomY}`, dt, 0.8, 'opacity=".7"'));
  }
  function sweater(col, ctx, kind) {
    const c2 = col.pat ? col : Object.assign({}, col, { pat: { type: 'knit' } });
    const fill = paint(ctx, c2), st = edge(col.hex), dt = detail(col.hex);
    let m = '', top = '', back = '', d;
    if (kind === 'crewneck') {
      d = sym(torsoL(5, 406, [[200, 170, 1], [188, 164], [180, 152], [178, 146]]));
      m += P(d, fill, st) + torsoShade(ctx, d);
      m += P('M175.5 144 Q200 182 224.5 144 L217.5 146.5 Q200 170 182.5 146.5 Z', fill, st, 1.1);
      m += L('M179 146 Q200 176 221 146', dt, 0.7, 'opacity=".55"') + F('M184 149 Q200 168 216 149', 0.2, 1.4);
    } else if (kind === 'vneck') {
      d = sym(torsoL(5, 406, [[200, 238, 1], [178, 146, 1]]));
      m += P(d, fill, st) + torsoShade(ctx, d);
      m += P('M175.5 144 L200 241 L224.5 144 L218 146 L200 226 L182 146 Z', fill, st, 1.1);
      m += L('M179 145 L200 233 L221 145', dt, 0.7, 'opacity=".55"');
    } else {
      d = sym(torsoL(5, 406, [[200, 212, 1], [193, 172], [186, 152], [180, 145]]));
      m += P(d, fill, st) + torsoShade(ctx, d);
      m += L('M200 212 V240', shade(col.hex, dark(col.hex) ? 0.3 : -0.35), 1.8);
      m += P('M197.5 238 H202.5 V248 H197.5 Z', '#b8b8b8', '#6a6a6a', 0.6);
      top = standCollar(ctx, fill, st, dt, 212);
      back = backBand(ctx, fill, st, 178, 126, 150);
    }
    m += both(F('M137 246 Q150 254 162 256', 0.16) + F('M150 376 Q156 386 152 394 M168 379 Q172 388 169 394', 0.16));
    m += P('M141 394 H259 V406 H141 Z', fill, st, 1) + ribLines(141, 259, 394, 406, dt) + ov(ctx, 'M141 394 H259 V406 H141 Z', 'tor');
    m += both(sleeve(ctx, fill, st, 4.5, 450) + cuffBand(4.5, 450, 10, fill, st) + ribLines(...bandAt(445, 4.5), 440, 450, dt, 3));
    return { main: m, top, back, collarUnder: kind === 'quarter-zip' };
  }
  function vest(col, ctx) {
    const fill = paint(ctx, col), st = edge(col.hex), dt = detail(col.hex);
    const left = [[200, 200, 1], [192, 170], [186, 152], [180, 145], [154, 158], [131, 168, 1], [134, 196], [141, 238], [138, 262], [141, 330], [140, 408, 1], [200, 408, 1]];
    const d = sym(left);
    let m = P(d, fill, st) + torsoShade(ctx, d);
    const cp = clipTo(ctx, d);
    let q = '', h = '';
    for (let y = 214; y < 408; y += 26) { q += `M120 ${y} Q160 ${y + 3} 200 ${y} Q240 ${y + 3} 280 ${y}`; h += `M120 ${y + 6} Q160 ${y + 9} 200 ${y + 6} Q240 ${y + 9} 280 ${y + 6}`; }
    m += `<g clip-path="${cp}">${L(q, dt, 1.1)}${L(h, '#fff', 2.5, 'opacity=".1"')}</g>`;
    m += L('M200 200 V408', shade(col.hex, dark(col.hex) ? 0.3 : -0.35), 1.6);
    m += both(L('M145 300 L156 336', dt, 1.2) + F('M146 302 L157 338', 0.15, 2));
    return { main: m, top: standCollar(ctx, fill, st, dt, 200), back: backBand(ctx, fill, st, 178, 126, 150), collarUnder: true };
  }

  /* ---------- tailoring ---------- */
  function jacket(col, ctx, kind) {
    const fill = paint(ctx, col), st = edge(col.hex), dt = detail(col.hex);
    const btn = shade(col.hex, dark(col.hex) ? 0.15 : -0.5);
    const front = smooth([[183, 140, 1], [152, 157], [112, 171, 1], [120, 200], [130, 232], [131, 262], [139, 338], [134, 420], [133, 482, 1], [182, 486, 1], [193, 468], [197, 420], [200.5, 338, 1]]);
    let half = P(front, fill, st) + ov(ctx, front, 'tor') + ov(ctx, front, 'vert', 0.6);
    half += F('M162 268 Q166 330 161 414', 0.12) + F('M136 240 Q150 250 158 262', 0.14);
    half += F('M199 340 Q190 330 180 326 M199 337 Q192 346 184 354', 0.18);
    const lapel = smooth([[182, 139, 1], [200.5, 336, 1], [186, 294], [169, 238], [158, 198], [150, 186, 1], [163, 183, 1], [170, 172, 1], [178, 152]], true, 0.8);
    half += F('M151 189 Q158 204 170 242 Q182 284 196 330', 0.28, 2.4);
    half += P(lapel, fill, st, 1.2) + ov(ctx, lapel, 'vert', 0.9) + HL('M158 200 Q168 240 186 296', 0.16, 1.4);
    half += L('M183 141 L200 334', shade(col.hex, dark(col.hex) ? 0.08 : -0.1), 2.2, 'opacity=".55"');
    if (kind === 'suit') {
      half += P('M145 424 L180 428 L180 438 L145 434 Z', fill, dt, 1) + F('M146 436 L180 440', 0.2, 1.4);
    } else {
      half += P('M144 418 H181 V452 Q162.5 457 144 452 Z', fill, dt, 1) + F('M145 454 Q162.5 459 180 454', 0.18, 1.4);
      half += P('M143.5 418 H181.5 V427 H143.5 Z', fill, dt, 0.9);
    }
    let m = both(half);
    m += kind === 'suit' ? P('M213 262 L237 257 L237 263 L213 268 Z', fill, dt, 1) : P('M212 252 H237 V274 Q224.5 277 212 274 Z', fill, dt, 1);
    m += C(201, 338, 3.4, btn, edge(btn), 0.8) + C(200.4, 337.3, 1, '#fff', 'none', 0, 'opacity=".3"');
    m += both(sleeve(ctx, fill, st, 8, 444, { sx: 120, sy: 174.2 }) + [424, 430, 436, 442].map(y => { const [a] = bandAt(y, 8); return C(a + 6, y, 1.6, btn, edge(btn), 0.6); }).join(''));
    return { main: m, back: backBand(ctx, fill, st, 171, 132, 156) };
  }

  /* ---------- outerwear (worn open) ---------- */
  const COATS = {
    topcoat: { hem: 612, e: 13, lapel: 'notch' },
    'car-coat': { hem: 532, e: 12, lapel: 'small' },
    quilted: { hem: 470, e: 11, collar: 'cord', pat: 'quilt', pockets: 'patch', lining: 'tartan' },
    waxed: { hem: 486, e: 12, collar: 'cord', pat: 'wax', pockets: 'bellows', lining: 'tartan' },
    trench: { hem: 630, e: 13, lapel: 'wide', belt: true },
    puffer: { hem: 452, e: 16, collar: 'stand', baffles: true }
  };
  const CORD = { hex: '#6a4a2f', pat: { type: 'cord' } };
  function coat(col, ctx, kind) {
    const S = COATS[kind];
    const c2 = S.pat && !col.pat ? Object.assign({}, col, { pat: { type: S.pat } }) : col;
    const fill = paint(ctx, c2), st = edge(col.hex), dt = detail(col.hex);
    const e = S.e, hem = S.hem, fx = S.baffles ? 186 : 183;
    const fd = smooth([[189, 138, 1], [152, 154], [118 - e + 4, 168, 1], [122 - e * 0.5, 200], [131 - e * 0.4, 232], [139 - e, 262], [147 - e, 340], [142 - e - (hem - 420) * 0.03, hem, 1], [fx, hem, 1], [fx, 300], [187, 200]]);
    let half = P(`M${fx} 300 L${fx + 3} 302 L${fx + 3} ${hem} L${fx} ${hem} Z`, S.lining ? paint(ctx, { hex: '#2c4a38', pat: { type: 'tartan' } }) : shade(col.hex, -0.3), st, 0.6);
    half += P(fd, fill, st) + ov(ctx, fd, 'tor') + ov(ctx, fd, 'vert', 0.7);
    half += F(`M150 ${hem - 4} Q156 ${hem - 60} 152 ${hem - 120}`, 0.1, 1.4) + F('M132 240 Q146 252 156 262', 0.14);
    if (S.baffles) {
      const cp = clipTo(ctx, fd);
      let q = '', h = '';
      for (let y = 196; y < hem; y += 26) { q += `M90 ${y} Q140 ${y + 4} 200 ${y}`; h += `M90 ${y + 8} Q140 ${y + 12} 200 ${y + 8}`; }
      half += `<g clip-path="${cp}">${L(q, dt, 1.2)}${L(h, '#fff', 4, 'opacity=".09"')}</g>`;
    }
    if (S.lapel) {
      const big = S.lapel === 'wide' ? 1.25 : S.lapel === 'small' ? 0.7 : 1;
      const px = 183 - 33 * big, py = 200;
      const lp = smooth([[188, 138, 1], [fx, 330 - (1 - big) * 120, 1], [fx - 12 * big, 262], [fx - 24 * big, 216], [px, py, 1], [px + 13, py - 4, 1], [172, 186, 1], [180, 160]], true, 0.8);
      half += F(`M${px + 1} ${py + 3} Q${fx - 20 * big} 240 ${fx - 2} ${330 - (1 - big) * 120}`, 0.25, 2.4);
      half += P(lp, fill, st, 1.2) + ov(ctx, lp, 'vert', 0.9);
    }
    if (S.collar === 'cord') {
      const cd = smooth([[186, 134, 1], [168, 145], [150, 168, 1], [176, 186, 1], [187, 162], [189, 145, 1]], true, 0.7);
      half += F('M152 169 L177 187', 0.25, 2.2) + P(cd, paint(ctx, CORD), edge(CORD.hex), 1.1) + ov(ctx, cd, 'vert', 0.8);
    }
    if (S.collar === 'stand') {
      const cd = smooth([[180, 124, 1], [172, 140], [174, 162], [fx, 178, 1], [fx, 134], [188, 126, 1]], true, 0.7);
      half += P(cd, fill, st, 1.2) + ov(ctx, cd, 'tor', 0.8);
    }
    if (S.pockets === 'patch') half += P('M142 412 H176 V448 H142 Z', fill, dt, 1) + P('M141 408 H177 V420 H141 Z', fill, dt, 1) + F('M142 421 H176', 0.2, 1.4);
    if (S.pockets === 'bellows') half += P('M138 404 H178 V452 H138 Z', fill, dt, 1) + P('M137 398 H179 V414 Q158 418 137 414 Z', fill, dt, 1) + F('M138 416 Q158 420 178 416', 0.22, 1.6) + C(158, 410, 1.8, '#8a7b5f', '#5a4e3a');
    if (S.pat === 'wax') half += HL('M150 200 Q156 260 150 330 M164 214 Q168 280 163 360', 0.14, 3);
    if (kind === 'topcoat' || kind === 'car-coat') half += P(`M139 ${hem - 150} L174 ${hem - 147} L174 ${hem - 138} L139 ${hem - 141} Z`, fill, dt, 1) + F(`M140 ${hem - 138} L174 ${hem - 135}`, 0.2, 1.4);
    if (kind === 'trench') {
      half += P('M128 352 H186 V366 H128 Z', fill, st, 1) + F('M129 368 H185', 0.2, 1.6);
      half += P('M175 366 H184 V420 L179.5 426 L175 420 Z', fill, st, 1);
      half += P('M150 158 L122 168 L124 175 L152 165 Z', fill, st, 0.9) + C(146, 162.5, 1.6, shade(col.hex, -0.4), dt);
      half += [250, 300, 420].map(y => C(170, y, 2.4, shade(col.hex, -0.4), dt)).join('');
    }
    if (S.collar === 'cord' || kind === 'car-coat') {
      for (let y = 230; y < hem - 10; y += 46) half += C(fx - 4, y, 1.7, kind === 'car-coat' ? shade(col.hex, -0.45) : '#8a7b5f', dt, 0.6);
    }
    if (S.baffles) half += L(`M${fx - 2} 176 V${hem}`, dt, 1.2);
    let m = both(half);
    const sp = smooth(sleevePts(e, 456, { sx: 122, sy: 168 + e * 0.4, k: 0.15 }));
    let sl = sleeve(ctx, fill, st, e, 456, { sx: 122, sy: 168 + e * 0.4, k: 0.15 });
    if (S.baffles) {
      const cp = clipTo(ctx, sp);
      let q = ''; for (let y = 210; y < 456; y += 26) q += `M60 ${y} Q100 ${y + 4} 150 ${y}`;
      sl += `<g clip-path="${cp}">${L(q, dt, 1.1)}</g>`;
    }
    if (S.collar === 'cord') sl += cuffBand(e, 456, 9, paint(ctx, CORD), edge(CORD.hex), 0.15);
    if (kind === 'puffer') sl += cuffBand(e, 456, 7, col.hex, st, 0.15);
    if (kind === 'trench') sl += cuffBand(e, 430, 8, fill, st, 0.15);
    m += both(sl);
    let back;
    if (S.collar === 'cord') back = backBand(ctx, paint(ctx, CORD), edge(CORD.hex), 170, 124, 152);
    else if (S.collar === 'stand') back = backBand(ctx, fill, st, 174, 116, 152);
    else back = backBand(ctx, fill, st, 168, 130, 158);
    return { main: m, back, lining: S.lining };
  }

  /* ---------- registry ---------- */
  const DRAW = {
    'dress-shirt': (c, x) => wovenShirt(c, x, 'dress'),
    ocbd: (c, x) => wovenShirt(c, x, 'ocbd'),
    'ls-polo': (c, x) => knitPolo(c, x, true),
    polo: (c, x) => knitPolo(c, x, false),
    slacks: (c, x) => pants(c, x, 'slacks'),
    chinos: (c, x) => pants(c, x, 'chinos'),
    cords: (c, x) => pants(c, x, 'cords'),
    'perf-5pocket': (c, x) => pants(c, x, 'perf-5pocket'),
    denim: (c, x) => pants(c, x, 'denim'),
    belt: belt,
    oxford: (c, x) => shoe(c, x, 'oxford'),
    loafer: (c, x) => shoe(c, x, 'loafer'),
    chelsea: (c, x) => shoe(c, x, 'chelsea'),
    'dress-sneaker': (c, x) => shoe(c, x, 'dress-sneaker'),
    'leather-sneaker': (c, x) => shoe(c, x, 'leather-sneaker'),
    'western-boot': (c, x) => shoe(c, x, 'western-boot'),
    crewneck: (c, x) => sweater(c, x, 'crewneck'),
    vneck: (c, x) => sweater(c, x, 'vneck'),
    'quarter-zip': (c, x) => sweater(c, x, 'quarter-zip'),
    vest: vest,
    suit: (c, x) => jacket(c, x, 'suit'),
    blazer: (c, x) => jacket(c, x, 'blazer'),
    'sport-coat': (c, x) => jacket(c, x, 'sport-coat'),
    topcoat: (c, x) => coat(c, x, 'topcoat'),
    'car-coat': (c, x) => coat(c, x, 'car-coat'),
    quilted: (c, x) => coat(c, x, 'quilted'),
    waxed: (c, x) => coat(c, x, 'waxed'),
    trench: (c, x) => coat(c, x, 'trench'),
    puffer: (c, x) => coat(c, x, 'puffer')
  };
  function resolveCol(g, col) {
    if (g.pat && !col.pat) col = Object.assign({}, col, { pat: { type: g.pat } });
    if (g.sole && !col.sole) col = Object.assign({}, col, { sole: g.sole });
    return col;
  }

  /* outfit: { slot: { g: garmentDef, col: colourDef } } */
  function avatar(outfit, opts = {}) {
    const ctx = makeCtx(false), parts = {};
    for (const slot of Object.keys(outfit)) {
      const it = outfit[slot];
      if (it && DRAW[it.g.art || it.g.id]) parts[slot] = DRAW[it.g.art || it.g.id](resolveCol(it.g, it.col), ctx);
    }
    const p = (s, k = 'main') => (parts[s] && parts[s][k]) || '';
    const under = parts.layer && parts.layer.collarUnder;
    const body = [
      p('coat', 'back'), p('jacket', 'back'), p('layer', 'back'), p('shirt', 'back'),
      bodyBase(ctx), p('shirt'), `<g transform="${LEGS}">${socks()}</g>`, p('shoes'), `<g transform="${LEGS}">${p('pants')}</g>`, p('belt'),
      under ? p('shirt', 'top') : '', p('layer'), under ? '' : p('shirt', 'top'), p('layer', 'top'),
      p('jacket'), p('coat'), hands(ctx), `<g transform="translate(200 146) scale(1.12) translate(-200 -146)">${head(ctx)}</g>`
    ].join('');
    const vb = opts.viewBox || '0 -4 400 780';
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" role="img" aria-label="Avatar wearing the current outfit"><defs>${ctx.defs.join('')}</defs>${body}</svg>`;
  }

  const CROP = { pants: '112 372 176 432', shirt: '84 112 232 334', layer: '84 112 232 300', jacket: '76 116 248 376', belt: '138 366 124 40' };
  function thumb(g, col) {
    const ctx = makeCtx(true);
    const c = resolveCol(g, col);
    if (g.cat === 'shoes') {
      const prof = shoeProfile(c, ctx, g.art || g.id);
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${PROFILE_BOX[g.id]}" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><defs>${ctx.defs.join('')}</defs><ellipse cx="100" cy="1" rx="104" ry="4" fill="#000" opacity=".08"/>${prof}</svg>`;
    }
    const r = DRAW[g.art || g.id](c, ctx);
    let vb = CROP[g.cat], lining = '';
    if (['shirt', 'layer', 'jacket', 'coat'].includes(g.cat)) {
      const open = g.cat === 'coat' ? COATS[g.id].hem : g.cat === 'jacket' ? 482 : 300;
      const lf = r.lining ? paint(ctx, { hex: '#2c4a38', pat: { type: 'tartan' } }) : shade(col.hex, -0.5);
      lining = `<path d="${sym([[200, 118], [180, 122], [172, 150], [178, open, 1], [200, open, 1]])}" fill="${lf}"/>`;
      lining += `<path d="M176 150 Q200 166 224 150 L224 160 Q200 176 176 160 Z" fill="#000" opacity=".18"/>`;
    }
    if (g.cat === 'coat') vb = `68 104 264 ${COATS[g.id].hem - 92}`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><defs>${ctx.defs.join('')}</defs>${r.back || ''}${lining}${r.main}${r.top || ''}</svg>`;
  }
  function swatch(col) {
    const ctx = makeCtx();
    const f = paint(ctx, col);
    const acc = col.accent ? `<path d="M0 20 L20 0 L20 20 Z" fill="${col.accent}"/>` : '';
    return `<svg viewBox="0 0 20 20" aria-hidden="true"><defs>${ctx.defs.join('')}</defs><rect width="20" height="20" fill="${f}"/>${acc}</svg>`;
  }

  global.WB_ART = { avatar, thumb, swatch, lum, shade };
})(window);
