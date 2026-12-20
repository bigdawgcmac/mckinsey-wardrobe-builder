/* Wardrobe Builder: 2D layered avatar and garment illustrations, built as SVG strings.
   Coordinate space: 400 x 840, figure centred on x = 200. Left-side shapes are drawn once
   and mirrored for the right side. */
(function (global) {
  'use strict';

  const SKIN = '#f2c9a8', SKIN_SH = '#e0a886', SKIN_LINE = '#b98061';
  const HAIR = '#5b3a22', HAIR_D = '#3a2414', HAIR_L = '#80593a';
  const MIRROR = 'matrix(-1 0 0 1 400 0)';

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
  const edge = h => dark(h) ? shade(h, 0.32) : shade(h, -0.42);
  const detail = (h, k = 1) => dark(h) ? shade(h, 0.2 * k) : shade(h, -0.22 * k);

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
  // Left half from top-centre down to bottom-centre -> full symmetric closed outline.
  function sym(left, t) {
    return smooth(left.concat(mirror(left.slice(1, -1)).reverse()), true, t);
  }
  const both = s => s + `<g transform="${MIRROR}">${s}</g>`;
  const P = (d, fill, stroke, w = 1.3, extra = '') =>
    `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" ${extra}/>`;
  const L = (d, stroke, w = 1, extra = '') =>
    `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
  const C = (cx, cy, r, fill, stroke, w = 0.8) =>
    `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`;

  /* ---------- render context: pattern + clip defs ---------- */
  let seq = 0;
  function makeCtx() { return { defs: [], uid: 'w' + (seq++).toString(36) + '_', n: 0 }; }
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
      case 'stripe':
        w = 7; h = 7; inner += `<rect width="2.4" height="7" fill="${c}"/>`; break;
      case 'gingham':
        w = 8; h = 8; inner += `<rect width="4" height="8" fill="${c}" opacity=".45"/><rect width="8" height="4" fill="${c}" opacity=".45"/>`; break;
      case 'check': // windowpane
        w = 26; h = 26; inner += `<path d="M0 .6H26M.6 0V26" stroke="${c}" stroke-width="1.1"/>`; break;
      case 'glen':
        w = 16; h = 16; inner += `<rect width="8" height="8" fill="${c}" opacity=".32"/><rect x="8" y="8" width="8" height="8" fill="${c}" opacity=".32"/><path d="M0 4H16M0 12H16M4 0V16M12 0V16" stroke="${c}" stroke-width=".55" opacity=".55"/>`; break;
      case 'herringbone':
        w = 8; h = 5; inner += `<path d="M0 5L4 0L8 5" fill="none" stroke="${c}" stroke-width=".9" opacity=".6"/>`; break;
      case 'tweed':
        w = 7; h = 7; inner += `<rect x="1" y="1" width="1.4" height="1.4" fill="${c}" opacity=".7"/><rect x="4.5" y="3.5" width="1.3" height="1.3" fill="${shade(b, 0.25)}" opacity=".7"/><rect x="2.5" y="5.2" width="1.2" height="1.2" fill="${c}" opacity=".5"/>`; break;
      case 'cord':
        w = 3.4; h = 10; inner += `<rect width="1.1" height="10" fill="${detail(b, 0.8)}" opacity=".85"/>`; break;
      case 'quilt':
        w = 18; h = 18; inner += `<path d="M0 0L18 18M18 0L0 18" stroke="${detail(b, 1.4)}" stroke-width=".9"/>`; break;
      case 'heather':
        w = 4; h = 4; inner += `<rect width="1" height="1" fill="${shade(b, 0.18)}"/><rect x="2" y="2" width="1" height="1" fill="${shade(b, -0.12)}"/>`; break;
      case 'denim':
        w = 4; h = 4; inner += `<path d="M0 4L4 0" stroke="${shade(b, 0.16)}" stroke-width=".8" opacity=".6"/>`; break;
      case 'suede':
        w = 5; h = 5; inner += `<rect x="1" y="1" width="1" height="1" fill="${shade(b, 0.12)}"/><rect x="3" y="3" width="1" height="1" fill="${shade(b, -0.1)}"/>`; break;
      case 'wax':
        w = 30; h = 30; inner += `<path d="M3 4Q8 12 6 22M18 2Q22 10 21 20" fill="none" stroke="${shade(b, 0.22)}" stroke-width="1" opacity=".5"/>`; break;
      default: break;
    }
    ctx.defs.push(`<pattern id="${id}" patternUnits="userSpaceOnUse" width="${w}" height="${h}">${inner}</pattern>`);
    return `url(#${id})`;
  }

  /* ---------- body geometry ---------- */
  // Arm profile (left arm): [y, centre x, half width]
  const ARM = [[178, 121, 13], [205, 119, 17.5], [260, 119, 15.5], [300, 118, 14], [340, 117, 13.5], [380, 116, 13], [420, 115.5, 12.5], [458, 115.5, 11]];
  function armAt(y) {
    for (let i = 0; i < ARM.length - 1; i++) {
      const a = ARM[i], b = ARM[i + 1];
      if (y >= a[0] && y <= b[0]) { const t = (y - a[0]) / (b[0] - a[0]); return [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
    }
    const l = ARM[ARM.length - 1]; return [l[1], l[2]];
  }

  // Sleeve outline (left arm). e = how far the garment sits off the body.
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
    return L(d, st, 0.6, 'opacity=".5"');
  }

  // Torso outline (left half). neck = points from centre top to the neck side.
  function torsoL(e, hemY, neck, o = {}) {
    const sx = o.sx ?? 118, sy = o.sy ?? 175, waist = o.waist ?? 147, hip = o.hip ?? 146;
    return neck.concat([
      [152 - e * 0.3, 162 - e * 0.5], [sx - e, sy - e * 0.4, 1], [126 - e * 0.6, 205], [136 - e * 0.7, 236],
      [139 - e, 262], [waist - e, 330], [hip - e, hemY, 1], [200, hemY, 1]
    ]);
  }

  /* ---------- the person ---------- */
  function bodyBase() {
    const out = [];
    // arms (skin)
    const armOuter = ARM.slice(1).map(([y, c, w]) => [c - w, y]);
    const armInner = ARM.slice(1).reverse().map(([y, c, w]) => [c + w, y]);
    out.push(both(P(smooth([[124, 172]].concat(armOuter, armInner, [[140, 200]])), SKIN, SKIN_LINE, 1.1)));
    // torso skin (shows through open collars)
    out.push(P(sym([[200, 150], [183, 148], [152, 162], [118, 175, 1], [126, 205], [137, 236], [139, 262], [147, 330], [146, 410, 1], [200, 410, 1]]), SKIN, SKIN_LINE, 1.1));
    out.push(L('M186 176 Q200 184 214 176', SKIN_SH, 1.2, 'opacity=".6"'));
    // neck
    out.push(P('M182 106 L182 154 Q200 164 218 154 L218 106 Z', SKIN, SKIN_LINE, 1.1));
    out.push(`<path d="M183 118 Q200 146 217 118 L217 110 L183 110 Z" fill="${SKIN_SH}" opacity=".55"/>`);
    out.push('<g transform="translate(0 -10)">');
    // ears
    out.push(both(P('M167 94 Q156 91 156 103 Q157 116 168 118', SKIN, SKIN_LINE, 1.1) + L('M164 99 Q160 103 163 110', SKIN_LINE, 1, 'opacity=".6"')));
    // face
    out.push(P(sym([[200, 50], [183, 53], [170, 63], [164, 82], [165, 104], [169, 121], [178, 134], [190, 142], [200, 145]]), SKIN, SKIN_LINE, 1.2));
    // hair: short, brown, side part
    out.push(P('M163 106 C160 94 159 80 163 69 C168 55 182 45 200 44 C219 43 235 51 239 67 C241 80 240 94 237 106 L233.5 106 C233 96 232 88 229 82 C222 74 211 70.5 200 71.5 C190 72 180 75 173 80 C169 86 168 96 167 106 Z', HAIR, HAIR_D, 1.2));
    out.push(L('M182 48 Q178 58 175 70', HAIR_D, 1.6));
    out.push(L('M186 54 Q208 49 230 62 M190 63 Q212 58 233 72', HAIR_L, 1.4, 'opacity=".8"'));
    // brows, eyes, nose, mouth
    out.push(L('M176 89 Q184 85 193 88 M207 88 Q216 85 224 89', HAIR_D, 3.2));
    out.push(both(`<ellipse cx="185" cy="99" rx="5.4" ry="3.1" fill="#fff"/>` + C(185.6, 99, 2.6, '#5a4434', 'none', 0) + C(185.6, 99, 1.1, '#1d1611', 'none', 0) + L('M179.4 98.2 Q185 94.4 190.8 98', '#3e2b1f', 1.4)));
    out.push(L('M199 101 Q197 111 194.5 116 Q199 120.5 204.5 117', SKIN_LINE, 1.5));
    out.push(L('M190 129 Q200 134 210 129', '#b0665a', 2.1));
    out.push(L('M195 134 Q200 136 205 134', SKIN_SH, 1.2, 'opacity=".8"'));
    out.push('</g>');
    return out.join('');
  }
  function hands() {
    const h = P(smooth([[104, 455], [101, 470], [101, 487], [105, 500], [113, 508], [121, 505.5], [126, 496], [128, 477], [127, 455]]), SKIN, SKIN_LINE, 1.1)
      + L('M124 465 Q127.5 476 121 488', SKIN_LINE, 1, 'opacity=".7"') + L('M108 496 Q110 502 112 505 M114 497 Q116 503 118 505', SKIN_LINE, 0.8, 'opacity=".55"');
    return both(h);
  }

  /* ---------- shirts ---------- */
  function collarLeaf(kind) {
    if (kind === 'ocbd') return [[184, 130], [177, 150], [176, 188, 1], [199, 180, 1], [191, 149]];
    if (kind === 'polo') return [[185, 132], [177, 150], [173, 175, 1], [197, 169, 1], [190, 149]];
    return [[184, 130], [175, 148], [168, 179, 1], [199, 176, 1], [191, 148]];
  }
  function wovenShirt(col, ctx, kind) {
    const fill = paint(ctx, col), st = edge(col.hex), dt = detail(col.hex);
    let m = P(sym(torsoL(2, 404, [[200, 182, 1], [188, 154], [184, 147]])), fill, st);
    m += L('M196.5 182V402 M203.5 182V402', dt, 0.9);
    for (const y of [198, 234, 270, 306, 342]) m += C(200, y, 1.7, shade(col.hex, 0.35), dt);
    if (kind === 'ocbd') m += P('M214 236 H237 V261 Q225.5 265 214 261 Z', fill, dt, 1);
    m += both(P(smooth(sleevePts(2, 452)), fill, st) + cuffBand(2, 452, 13, fill, st));
    let top = both(P(smooth(collarLeaf(kind), true, 0.5), fill, st));
    if (kind === 'ocbd') top += both(C(179, 183, 1.5, shade(col.hex, 0.35), dt));
    return { main: m, top };
  }
  function knitPolo(col, ctx, long) {
    const fill = paint(ctx, col), st = edge(col.hex), dt = detail(col.hex);
    let m = P(sym(torsoL(2.5, 404, [[200, 166, 1], [189, 153], [184, 147]])), fill, st);
    m += P('M195 151 H205 V214 H195 Z', fill, dt, 1);
    m += C(200, 186, 1.8, shade(col.hex, 0.3), dt) + C(200, 203, 1.8, shade(col.hex, 0.3), dt);
    if (long) m += both(P(smooth(sleevePts(2.5, 452)), fill, st) + cuffBand(2.5, 452, 10, fill, st));
    else m += both(P(smooth(sleevePts(2.5, 286, { flare: 2 })), fill, st) + cuffBand(2.5, 286, 8, fill, st));
    const top = both(P(smooth(collarLeaf('polo'), true, 0.5), fill, st));
    return { main: m, top };
  }

  /* ---------- pants ---------- */
  const FIT = { slacks: 37, chinos: 37, cords: 39, 'perf-5pocket': 34, denim: 36 };
  function pants(col, ctx, kind) {
    const fill = paint(ctx, col), st = edge(col.hex), dt = detail(col.hex);
    const hw = FIT[kind] / 2, ac = 176;
    const left = [[200, 380, 1], [147, 380, 1], [143, 420], [145, 480], [151, 600], [ac - hw, 788, 1], [ac + hw, 788, 1], [194, 600], [198, 482], [200, 466, 1]];
    let m = P(sym(left), fill, st);
    m += L('M147 392 H253', dt, 1);
    // belt loops
    m += [160, 184, 216, 240].map(x => P(`M${x - 1.6} 379.5 H${x + 1.6} V394 H${x - 1.6} Z`, fill, dt, 0.8)).join('');
    // fly
    m += L('M203.5 392 V438 Q203.5 447 196 449', dt, 1);
    if (kind === 'perf-5pocket' || kind === 'denim') {
      const s = kind === 'denim' ? '#c99a4e' : dt;
      m += both(L('M172 392 Q170 414 147.5 419', s, 1.1));
      m += L('M226 393 Q227 404 238 404', s, 0.9);
      if (kind === 'denim') {
        m += both(L('M174 393 Q172 417 147.5 423', s, 0.9, 'stroke-dasharray="2 2"'));
        m += both(L('M150 430 L154 600 L159 786', s, 0.8, 'stroke-dasharray="2 2" opacity=".7"'));
      }
    } else {
      m += both(L('M153 394 L162 438', dt, 1.1));
    }
    if (kind === 'slacks') m += both(L(`M176 470 V786`, shade(col.hex, dark(col.hex) ? 0.14 : -0.12), 1, 'opacity=".9"'));
    m += both(L('M158 598 Q172 604 188 598', dt, 0.8, 'opacity=".45"'));
    m += both(L(`M${ac - hw + 3} 780 Q${ac} 774 ${ac + hw - 3} 780`, dt, 0.8, 'opacity=".5"'));
    return { main: m };
  }

  /* ---------- belt ---------- */
  function belt(col, ctx) {
    const st = edge(col.hex), metal = '#c9c1ae', ml = '#8c8475';
    let m = P('M147 381 H253 V391.5 H147 Z', paint(ctx, col), st, 1);
    m += L('M149 383 H251 M149 389.5 H251', shade(col.hex, 0.2), 0.6, 'stroke-dasharray="2 1.6" opacity=".7"');
    m += `<rect x="191.5" y="378.5" width="17" height="15.5" rx="2" fill="${metal}" stroke="${ml}" stroke-width="1"/>`;
    m += `<rect x="194.5" y="381.5" width="11" height="9.5" rx="1" fill="${col.hex}" stroke="${ml}" stroke-width=".8"/>`;
    m += L('M199 386.2 H207', ml, 1.3);
    return { main: m };
  }

  /* ---------- shoes ---------- */
  const SHOE = {
    dress: [[160, 772], [157, 794], [151, 808], [151, 817], [158, 822.5], [177, 823.5], [191, 820.5], [197, 811], [197, 793], [195, 772]],
    round: [[159, 772], [156, 794], [149, 808], [149, 818], [157, 824], [177, 825], [192, 822], [198.5, 812], [198, 793], [195, 772]],
    point: [[160, 772], [157, 794], [150, 810], [146, 821], [155, 825], [176, 825], [191, 821], [197, 810], [197, 793], [195, 772]]
  };
  function shoe(col, ctx, kind) {
    const fill = paint(ctx, col), st = edge(col.hex), dt = detail(col.hex);
    const shape = kind === 'western-boot' ? SHOE.point : (kind === 'leather-sneaker' || kind === 'dress-sneaker' || kind === 'chelsea') ? SHOE.round : SHOE.dress;
    const soleH = { oxford: 2.5, loafer: 2.5, chelsea: 4, 'dress-sneaker': 7, 'leather-sneaker': 8, 'western-boot': 3 }[kind];
    const soleCol = col.sole || '#2b1d14';
    const sole = shape.map(([x, y]) => [177 + (x - 177) * 1.035, y > 800 ? y + soleH : y + soleH * 0.4]);
    let s = P(smooth(sole), soleCol, edge(soleCol), 1);
    if (soleH >= 7) s += L(`M150 ${818 + soleH * 0.45} Q177 ${825 + soleH * 0.5} 199 ${815 + soleH * 0.45}`, edge(soleCol), 0.7, 'opacity=".55"');
    s += P(smooth(shape), fill, st, 1.2);
    const lace = col.lace || (dark(col.hex) ? shade(col.hex, -0.4) : shade(col.hex, -0.45));
    switch (kind) {
      case 'oxford':
        s += P('M171 784 H183 L182 799 H172 Z', shade(col.hex, -0.12), st, 0.8);
        s += L('M172 788 H182 M172 792 H182 M172.5 796 H181.5', dark(col.hex) ? '#5a5a5a' : lace, 1);
        s += L('M153.5 807 Q176 799 197 806', dt, 1);
        s += `<ellipse cx="164" cy="815" rx="5" ry="1.8" fill="#fff" opacity=".22"/>`;
        break;
      case 'loafer':
        s += P('M157.5 793 Q177 787 196.5 793 L196.5 799 Q177 793.5 157.5 799 Z', shade(col.hex, -0.1), st, 0.8);
        s += `<ellipse cx="177" cy="795.5" rx="5" ry="1.4" fill="${shade(col.hex, -0.5)}"/>`;
        s += L('M156.5 801 Q158 817 177 818.5 Q195 817 197 801', dt, 0.9, 'stroke-dasharray="1.6 1.4"');
        if (!col.pat) s += `<ellipse cx="164" cy="814" rx="4.5" ry="1.6" fill="#fff" opacity=".2"/>`;
        break;
      case 'chelsea':
        s += P('M156.5 774 H161 Q162 788 159 799 L154.5 797 Z', col.gore || shade(col.hex, -0.38), st, 0.7);
        s += P('M193.5 774 H197.5 L198.5 797 L195 798 Z', col.gore || shade(col.hex, -0.38), st, 0.7);
        s += L('M151.5 818.5 Q177 826 197 817.5', shade(col.hex, dark(col.hex) ? 0.3 : 0.25), 0.8, 'stroke-dasharray="1.6 1.4"');
        break;
      case 'dress-sneaker':
        s += P('M170 782 H184 L183.5 802 H170.5 Z', shade(col.hex, -0.08), st, 0.8);
        s += L('M171 786 H183 M171 790 H183 M171 794 H183 M171 798 H183', col.lace || (dark(col.hex) ? '#e8e2d4' : shade(col.hex, -0.4)), 1.1);
        s += L('M153 806 Q176 800 198 806', dt, 0.9);
        break;
      case 'leather-sneaker':
        s += P('M170 781 H184 L183.5 803 H170.5 Z', shade(col.hex, -0.06), st, 0.8);
        s += L('M171 785 H183 M171 789 H183 M171 793 H183 M171 797 H183 M171 801 H183', col.lace || shade(col.hex, -0.35), 1);
        s += L('M151 814 Q177 820 198 813', shade(col.hex, -0.3), 0.7, 'stroke-dasharray="1.4 1.4"');
        if (col.accent) s += P('M152 808 Q156 799 167 800 Q162 806 159 814 Z', col.accent, edge(col.accent), 0.7);
        break;
      case 'western-boot':
        s += L('M156 811 Q166 801 177 806 Q186 800 196 806', shade(col.hex, 0.3), 0.9);
        s += L('M150.5 818 Q170 825 196 817', shade(col.hex, 0.2), 0.7, 'stroke-dasharray="1.6 1.4"');
        s += `<ellipse cx="160" cy="816" rx="4.5" ry="1.6" fill="#fff" opacity=".2"/>`;
        break;
    }
    return { main: both(s) };
  }

  /* ---------- sweaters and layers ---------- */
  function standCollar(fill, st, dt, bottomY) {
    const leaf = [[179, 126, 1], [174, 145], [178, 160], [200, bottomY, 1], [192, 158], [188, 140], [188, 128, 1]];
    return both(P(smooth(leaf, true, 0.6), fill, st) + L(`M191 132 L193.5 158 L200 ${bottomY}`, dt, 0.8, 'opacity=".7"'));
  }
  function sweater(col, ctx, kind) {
    const fill = paint(ctx, col), st = edge(col.hex), dt = detail(col.hex);
    let m = '', top = '';
    if (kind === 'crewneck') {
      m += P(sym(torsoL(5, 406, [[200, 170, 1], [188, 164], [180, 152], [178, 146]])), fill, st);
      m += P('M175.5 144 Q200 182 224.5 144 L217.5 146.5 Q200 170 182.5 146.5 Z', fill, st, 1.1);
      m += L('M179 146 Q200 176 221 146', dt, 0.7, 'opacity=".55"');
    } else if (kind === 'vneck') {
      m += P(sym(torsoL(5, 406, [[200, 238, 1], [178, 146, 1]])), fill, st);
      m += P('M175.5 144 L200 241 L224.5 144 L218 146 L200 226 L182 146 Z', fill, st, 1.1);
      m += L('M179 145 L200 233 L221 145', dt, 0.7, 'opacity=".55"');
    } else if (kind === 'quarter-zip') {
      m += P(sym(torsoL(5, 406, [[200, 212, 1], [193, 172], [186, 152], [180, 145]])), fill, st);
      m += L('M200 212 V240', dt, 1.6);
      m += P('M197.5 238 H202.5 V247 H197.5 Z', shade(col.hex, dark(col.hex) ? 0.35 : -0.35), dt, 0.6);
      top = standCollar(fill, st, dt, 212);
    }
    m += P('M141 394 H259 V406 H141 Z', fill, st, 1);
    m += ribLines(141, 259, 394, 406, dt);
    m += both(P(smooth(sleevePts(4.5, 450)), fill, st) + cuffBand(4.5, 450, 10, fill, st));
    return { main: m, top, collarUnder: kind === 'quarter-zip' };
  }
  function vest(col, ctx) {
    const fill = paint(ctx, col), st = edge(col.hex), dt = detail(col.hex);
    const left = [[200, 200, 1], [192, 170], [186, 152], [180, 145], [154, 158], [131, 168, 1], [134, 196], [141, 238], [138, 262], [141, 330], [140, 408, 1], [200, 408, 1]];
    const d = sym(left);
    let m = P(d, fill, st);
    const cp = clipTo(ctx, d);
    let q = '';
    for (let y = 214; y < 408; y += 26) q += `M120 ${y} H280`;
    m += `<g clip-path="${cp}">${L(q, dt, 1)}</g>`;
    m += L('M200 200 V408', dt, 1.6);
    m += both(L('M145 300 L156 336', dt, 1));
    return { main: m, top: standCollar(fill, st, dt, 200), collarUnder: true };
  }

  /* ---------- tailoring ---------- */
  function jacket(col, ctx, kind) {
    const fill = paint(ctx, col), st = edge(col.hex), dt = detail(col.hex);
    const btn = kind === 'blazer' && col.brass ? '#b59a5b' : shade(col.hex, dark(col.hex) ? 0.18 : -0.45);
    const front = [[183, 140, 1], [152, 157], [112, 171, 1], [120, 200], [130, 232], [131, 262], [139, 338], [134, 420], [133, 482, 1], [182, 486, 1], [193, 468], [197, 420], [200.5, 338, 1]];
    let half = P(smooth(front), fill, st);
    // lapel and collar
    const lapel = [[182, 139, 1], [200.5, 336, 1], [186, 294], [169, 238], [158, 198], [150, 186, 1], [163, 183, 1], [170, 172, 1], [178, 152]];
    half += P(smooth(lapel, true, 0.8), fill, st, 1.2);
    half += L('M183 141 L200 334', shade(col.hex, dark(col.hex) ? 0.08 : -0.08), 2.2, 'opacity=".55"');
    if (kind === 'suit') {
      half += P('M145 424 L180 428 L180 438 L145 434 Z', fill, dt, 1);
    } else {
      half += P('M144 418 H181 V452 Q162.5 457 144 452 Z', fill, dt, 1);
      half += L('M144 424 H181', dt, 0.7, 'opacity=".6"');
    }
    let m = both(half);
    // breast pocket on the wearer's left
    m += kind === 'suit' ? P('M213 262 L237 257 L237 263 L213 268 Z', fill, dt, 1) : P('M212 252 H237 V274 Q224.5 277 212 274 Z', fill, dt, 1);
    m += C(201, 338, 3.4, btn, edge(btn), 0.8);
    m += both(P(smooth(sleevePts(8, 444, { sx: 120, sy: 174.2 })), fill, st) + [428, 434, 440].map(y => { const [a] = bandAt(y, 8); return C(n1(a + 6), y, 1.7, btn, edge(btn), 0.6); }).join(''));
    return { main: m };
  }

  /* ---------- outerwear (worn open) ---------- */
  const COATS = {
    topcoat: { hem: 612, e: 13, lapel: 'notch' },
    'car-coat': { hem: 532, e: 12, lapel: 'small' },
    quilted: { hem: 470, e: 11, collar: 'cord', pat: 'quilt', pockets: 'patch' },
    waxed: { hem: 486, e: 12, collar: 'cord', pat: 'wax', pockets: 'bellows' },
    trench: { hem: 630, e: 13, lapel: 'wide', belt: true },
    puffer: { hem: 452, e: 16, collar: 'stand', baffles: true }
  };
  function coat(col, ctx, kind) {
    const S = COATS[kind];
    const c2 = S.pat && !col.pat ? Object.assign({}, col, { pat: { type: S.pat } }) : col;
    const fill = paint(ctx, c2), st = edge(col.hex), dt = detail(col.hex);
    const e = S.e, hem = S.hem, fx = S.baffles ? 186 : 183;
    const front = [[189, 138, 1], [152, 154], [118 - e + 4, 168, 1], [122 - e * 0.5, 200], [131 - e * 0.4, 232], [139 - e, 262], [147 - e, 340], [142 - e - (hem - 420) * 0.03, hem, 1], [fx, hem, 1], [fx, 300], [187, 200]];
    const fd = smooth(front);
    let half = P(fd, fill, st);
    if (S.baffles) {
      const cp = clipTo(ctx, fd);
      let q = ''; for (let y = 196; y < hem; y += 26) q += `M90 ${y} Q140 ${y + 4} 200 ${y}`;
      half += `<g clip-path="${cp}">${L(q, dt, 1.1)}</g>`;
    }
    if (S.lapel) {
      const big = S.lapel === 'wide' ? 1.25 : S.lapel === 'small' ? 0.7 : 1;
      const px = 183 - 33 * big, py = 200;
      const lapel = [[188, 138, 1], [fx, 330 - (1 - big) * 120, 1], [fx - 12 * big, 262], [fx - 24 * big, 216], [px, py, 1], [px + 13, py - 4, 1], [172, 186, 1], [180, 160]];
      half += P(smooth(lapel, true, 0.8), fill, st, 1.2);
    }
    if (S.collar === 'cord') {
      const cord = { hex: '#6a4a2f', pat: { type: 'cord' } };
      half += P(smooth([[186, 128, 1], [168, 140], [150, 166, 1], [176, 184, 1], [187, 160], [189, 140, 1]], true, 0.7), paint(ctx, cord), edge(cord.hex), 1.1);
    }
    if (S.collar === 'stand') {
      half += P(smooth([[180, 118, 1], [172, 136], [174, 160], [fx, 176, 1], [fx, 130], [188, 120, 1]], true, 0.7), fill, st, 1.2);
    }
    if (S.pockets === 'patch') half += P('M142 412 H176 V448 H142 Z', fill, dt, 1) + P('M141 408 H177 V420 H141 Z', fill, dt, 1);
    if (S.pockets === 'bellows') half += P('M138 404 H178 V452 H138 Z', fill, dt, 1) + P('M137 398 H179 V414 Q158 418 137 414 Z', fill, dt, 1) + C(158, 410, 1.8, '#8a7b5f', '#5a4e3a');
    if (kind === 'topcoat' || kind === 'car-coat') half += P(`M139 ${hem - 150} L174 ${hem - 147} L174 ${hem - 138} L139 ${hem - 141} Z`, fill, dt, 1);
    if (kind === 'trench') {
      half += P('M128 352 H186 V366 H128 Z', fill, st, 1);
      half += P('M175 366 H184 V420 L179.5 426 L175 420 Z', fill, st, 1);
      half += P('M150 158 L122 168 L124 175 L152 165 Z', fill, st, 0.9) + C(146, 162.5, 1.6, shade(col.hex, -0.4), dt);
      half += C(170, 250, 2.4, shade(col.hex, -0.4), dt) + C(170, 300, 2.4, shade(col.hex, -0.4), dt) + C(170, 420, 2.4, shade(col.hex, -0.4), dt);
    }
    if (S.collar === 'cord' || kind === 'car-coat') {
      for (let y = 230; y < hem - 10; y += 46) half += C(fx - 4, y, 1.7, kind === 'car-coat' ? shade(col.hex, -0.45) : '#8a7b5f', dt, 0.6);
    }
    if (S.baffles) half += L(`M${fx - 2} 176 V${hem}`, dt, 1.2);
    let m = both(half);
    // sleeves
    const sp = smooth(sleevePts(e, 456, { sx: 118 - e + 4 + e, sy: 168 + e * 0.4, k: 0.15 }));
    let sl = P(sp, fill, st);
    if (S.baffles) {
      const cp = clipTo(ctx, sp);
      let q = ''; for (let y = 210; y < 456; y += 26) q += `M60 ${y} Q100 ${y + 4} 150 ${y}`;
      sl += `<g clip-path="${cp}">${L(q, dt, 1.1)}</g>`;
    }
    if (kind === 'quilted' || kind === 'waxed') sl += cuffBand(e, 456, 9, paint(ctx, { hex: '#6a4a2f', pat: { type: 'cord' } }), edge('#6a4a2f'), 0.15);
    if (kind === 'puffer') sl += cuffBand(e, 456, 7, col.hex, st, 0.15);
    if (kind === 'trench') sl += cuffBand(e, 430, 8, fill, st, 0.15);
    m += both(sl);
    return { main: m };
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

  // Colour resolution: garment-level pattern (e.g. corduroy wale) is applied to plain colours.
  function resolveCol(g, col) {
    if (g.pat && !col.pat) col = Object.assign({}, col, { pat: { type: g.pat } });
    if (g.sole && !col.sole) col = Object.assign({}, col, { sole: g.sole });
    return col;
  }

  /* outfit: { slot: { g: garmentDef, col: colourDef } } */
  function avatar(outfit, opts = {}) {
    const ctx = makeCtx(), parts = {};
    for (const slot of Object.keys(outfit)) {
      const it = outfit[slot];
      if (it && DRAW[it.g.art || it.g.id]) parts[slot] = DRAW[it.g.art || it.g.id](resolveCol(it.g, it.col), ctx);
    }
    const p = s => (parts[s] && parts[s].main) || '';
    const shirtTop = (parts.shirt && parts.shirt.top) || '';
    const under = parts.layer && parts.layer.collarUnder;
    const body = [
      bodyBase(), p('shirt'), p('shoes'), p('pants'), p('belt'),
      under ? shirtTop : '', p('layer'), under ? '' : shirtTop, (parts.layer && parts.layer.top) || '',
      p('jacket'), p('coat'), hands()
    ].join('');
    const vb = opts.viewBox || '0 22 400 814';
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" role="img" aria-label="Avatar wearing the current outfit"><defs>${ctx.defs.join('')}</defs>${body}</svg>`;
  }

  const CROP = {
    shoes: '138 779 124 54', pants: '112 372 176 422', shirt: '86 118 228 300', layer: '86 118 228 300',
    jacket: '78 118 244 376', belt: '138 366 124 40'
  };
  function thumb(g, col) {
    const ctx = makeCtx();
    const r = DRAW[g.art || g.id](resolveCol(g, col), ctx);
    let vb = CROP[g.cat];
    if (g.cat === 'coat') { const hem = COATS[g.id].hem; vb = `70 112 260 ${hem - 100}`; }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><defs>${ctx.defs.join('')}</defs>${r.main}${r.top || ''}</svg>`;
  }
  function swatch(col) {
    const ctx = makeCtx();
    const f = paint(ctx, col);
    const acc = col.accent ? `<path d="M0 20 L20 0 L20 20 Z" fill="${col.accent}"/>` : '';
    return `<svg viewBox="0 0 20 20" aria-hidden="true"><defs>${ctx.defs.join('')}</defs><rect width="20" height="20" fill="${f}"/>${acc}</svg>`;
  }

  global.WB_ART = { avatar, thumb, swatch, lum, shade };
})(window);
