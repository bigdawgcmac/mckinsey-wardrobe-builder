/* Wardrobe Builder app: closet, outfit state, random outfits, saved outfits, shop picks. */
(function () {
  'use strict';
  const { COLORS, GARMENTS, CATS, REQUIRED, CODES, BELT_FOR, ACCENTS, BLACK_SHOE_PANTS } = window.WB;
  const RECS = window.WB_RECS || {};
  const ART = window.WB_ART;
  const BY = Object.fromEntries(GARMENTS.map(g => [g.id, g]));
  const CAT = Object.fromEntries(CATS.map(c => [c.key, c]));
  const SLOTS = ['coat', 'jacket', 'layer', 'shirt', 'pants', 'belt', 'shoes'];
  const STORE = 'wardrobe-builder.v1';

  const DEFAULT = {
    outfit: {
      coat: null, jacket: null, layer: { id: 'quarter-zip', c: 'navy' }, shirt: { id: 'ocbd', c: 'light-blue' },
      pants: { id: 'chinos', c: 'khaki' }, belt: { id: 'belt', c: 'dark-brown' }, shoes: { id: 'loafer', c: 'dark-brown' }
    },
    locks: {}, owned: [], wish: [], saved: [], sel: {}, autoBelt: true,
    tab: 'closet', cat: 'shoes', filter: 'all', code: 'any', ownedOnly: false, withCoat: false
  };

  const clone = o => JSON.parse(JSON.stringify(o));
  let S = load();

  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(STORE));
      if (s && s.outfit) return Object.assign(clone(DEFAULT), s);
    } catch (e) { /* fall through to defaults */ }
    return clone(DEFAULT);
  }
  function persist() {
    try { localStorage.setItem(STORE, JSON.stringify(S)); } catch (e) { /* storage unavailable */ }
  }

  /* ---------- helpers ---------- */
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const k = (id, c) => id + ':' + c;
  const isOwned = (id, c) => S.owned.includes(k(id, c));
  const isWanted = (id, c) => S.wish.includes(k(id, c));
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const lumOf = c => ART.lum(COLORS[c].hex);
  const money = n => '$' + Math.round(n).toLocaleString('en-US');
  const itemName = it => `${BY[it.id].name}, ${COLORS[it.c].name.toLowerCase()}`;

  function toggle(list, key) {
    const i = list.indexOf(key);
    if (i >= 0) list.splice(i, 1); else list.push(key);
  }
  function resolve(outfit) {
    const o = {};
    for (const s of SLOTS) if (outfit[s] && BY[outfit[s].id] && COLORS[outfit[s].c]) o[s] = { g: BY[outfit[s].id], col: COLORS[outfit[s].c] };
    return o;
  }
  function selColor(g) {
    const cur = S.outfit[g.cat];
    let c = S.sel[g.id];
    if (!c && cur && cur.id === g.id) c = cur.c;
    if (!c && S.filter === 'own') c = g.colors.find(x => isOwned(g.id, x));
    if (!c && S.filter === 'wish') c = g.colors.find(x => isWanted(g.id, x));
    return c && g.colors.includes(c) ? c : g.colors[0];
  }

  let msgTimer;
  function flash(text) {
    const m = $('#msg');
    m.textContent = text;
    clearTimeout(msgTimer);
    msgTimer = setTimeout(() => { m.textContent = ''; }, 4200);
  }

  /* ---------- outfit changes ---------- */
  function matchBelt() {
    if (S.autoBelt && S.outfit.belt && S.outfit.shoes) S.outfit.belt = { id: 'belt', c: BELT_FOR[S.outfit.shoes.c] || 'brown' };
  }
  function wear(g, c) {
    const cur = S.outfit[g.cat];
    if (cur && cur.id === g.id && cur.c === c) {
      if (REQUIRED.includes(g.cat)) return;
      S.outfit[g.cat] = null;
      flash(`Took off the ${g.name.toLowerCase()}.`);
    } else {
      S.outfit[g.cat] = { id: g.id, c };
      if (g.id === 'suit') {
        S.outfit.pants = { id: 'slacks', c };
        flash('Added the matching suit trousers.');
      }
      if (g.cat === 'belt') S.autoBelt = false;
      if (g.cat === 'shoes') matchBelt();
    }
    persist(); renderAll();
  }

  /* ---------- random outfit ---------- */
  const NONE_P = {
    layer: { client: 0.55, biz: 0.35, smart: 0.35, golf: 0.3 },
    jacket: { client: 0, biz: 0.55, smart: 0.75, golf: 1 }
  };
  function pickSlot(slot, code) {
    let noneP = null;
    if (slot === 'layer' || slot === 'jacket') noneP = NONE_P[slot][code];
    if (slot === 'coat') noneP = S.withCoat ? 0 : 1;
    if (noneP !== null && Math.random() < noneP) return null;
    const opts = [];
    for (const g of GARMENTS) {
      if (g.cat !== slot || !g.codes.includes(code)) continue;
      for (const c of g.colors) if (!S.ownedOnly || isOwned(g.id, c)) opts.push({ id: g.id, c });
    }
    if (!opts.length) {
      const mustHave = REQUIRED.includes(slot) || (slot === 'jacket' && code === 'client') || (slot === 'coat' && S.withCoat);
      return mustHave ? undefined : null;
    }
    const id = pick([...new Set(opts.map(o => o.id))]); // pick the garment type first, then a colour
    return pick(opts.filter(o => o.id === id));
  }
  const isBlackShoe = c => ['black', 'ds-black', 'sneaker-black'].includes(c);
  function valid(o, code) {
    const { shoes, pants, shirt, layer, jacket, coat } = o;
    if (!shoes || !pants || !shirt) return false;
    const suit = jacket && jacket.id === 'suit';
    if (suit && !(pants.id === 'slacks' && pants.c === jacket.c)) return false;
    if (jacket && !suit && pants.c === jacket.c) return false;
    if (code === 'client' && !S.locks.pants && pants.id !== 'slacks') return false;
    if (code === 'client' && jacket && jacket.id === 'blazer' && !['navy', 'charcoal'].includes(jacket.c)) return false;
    if (layer && (layer.c === shirt.c || layer.c === pants.c)) return false;
    if (layer && jacket && layer.c === jacket.c) return false;
    if (layer && layer.id === 'vest' && jacket) return false;
    if (shirt.id === 'polo' && layer && (layer.id === 'crewneck' || layer.id === 'vneck')) return false;
    if (shirt.id === 'polo' && jacket && jacket.id !== 'blazer') return false;
    if (layer && lumOf(shirt.c) < 0.05 && lumOf(layer.c) < 0.05) return false;
    if (coat) {
      if (jacket && coat.c === jacket.c) return false;
      if (coat.c === pants.c) return false;
      if (!jacket && layer && coat.c === layer.c) return false;
      if (coat.id === 'puffer' && jacket) return false;
      if (coat.id === 'waxed' && suit) return false;
    }
    if (isBlackShoe(shoes.c) && !BLACK_SHOE_PANTS.includes(pants.c)) return false;
    if (!isBlackShoe(shoes.c) && ['black', 'black-denim'].includes(pants.c) && !shoes.id.includes('sneaker')) return false;
    if (isBlackShoe(shoes.c) && !shoes.id.includes('sneaker') && !['slacks', 'denim'].includes(pants.id)) return false;
    if (shoes.id === 'western-boot' && pants.id === 'slacks') return false;
    const worn = [pants, shirt, layer, jacket, coat].filter(Boolean).map(x => x.c);
    const acc = worn.filter(c => ACCENTS.includes(c));
    if (acc.length > 2 || new Set(acc).size !== acc.length) return false;
    if (worn.filter(c => ['olive', 'forest', 'sage', 'olive-tweed'].includes(c)).length > 1) return false;
    return true;
  }
  function randomOutfit() {
    for (let attempt = 0; attempt < 2500; attempt++) {
      const code = S.code === 'any' ? pick(['client', 'biz', 'biz', 'smart', 'smart', 'golf']) : S.code;
      const o = {};
      let fail = false;
      for (const slot of SLOTS) {
        if (slot === 'belt') continue;
        if (S.locks[slot]) { o[slot] = S.outfit[slot]; continue; }
        const v = pickSlot(slot, code);
        if (v === undefined) { fail = true; break; }
        o[slot] = v;
      }
      if (fail) continue;
      if (o.jacket && o.jacket.id === 'suit' && !S.locks.pants) o.pants = { id: 'slacks', c: o.jacket.c };
      o.belt = S.locks.belt ? S.outfit.belt : (o.shoes ? { id: 'belt', c: BELT_FOR[o.shoes.c] || 'brown' } : null);
      if (valid(o, code)) return { o, code };
    }
    return null;
  }
  function doRandom() {
    const r = randomOutfit();
    if (!r) {
      flash(S.ownedOnly
        ? 'Not enough pieces marked "Own" for that dress code. Mark more items you own, or untick "Only items I own".'
        : 'No outfit fits those locks and that dress code. Unlock a piece or pick another dress code.');
      return;
    }
    S.outfit = r.o;
    if (!S.locks.belt) S.autoBelt = true;
    persist(); renderAll();
    flash(`${CODES[r.code]} idea. Lock what you like and shuffle again.`);
  }

  /* ---------- views ---------- */
  function recsList(gid, open) {
    const recs = RECS[gid] || [];
    if (!recs.length) return '';
    const rows = recs.map(r => `
      <li>
        <span class="tier">${esc(r.tier)}</span>
        <span class="prod"><a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer"><b>${esc(r.brand)}</b> ${esc(r.product)}</a>${r.urlType === 'search' ? ' <span class="srch">(search)</span>' : ''}
          ${r.note ? `<span class="note">${esc(r.note)}</span>` : ''}</span>
        <span class="price">~${money(r.price)}</span>
      </li>`).join('');
    return `<details class="shop"${open ? ' open' : ''}><summary>Where to buy: value, mid and premium picks</summary><ol class="recs">${rows}</ol></details>`;
  }

  function closetView() {
    const cats = CATS.map(c => `<button class="chip${S.cat === c.key ? ' on' : ''}" data-act="cat" data-cat="${c.key}">${c.label}</button>`).join('');
    const filters = [['all', 'All'], ['own', 'I own'], ['wish', 'Wishlist']]
      .map(([v, l]) => `<button class="chip small${S.filter === v ? ' on' : ''}" data-act="filter" data-f="${v}">${l}</button>`).join('');
    let list = GARMENTS.filter(g => g.cat === S.cat);
    if (S.filter === 'own') list = list.filter(g => g.colors.some(c => isOwned(g.id, c)));
    if (S.filter === 'wish') list = list.filter(g => g.colors.some(c => isWanted(g.id, c)));
    const cards = list.map(card).join('') || `<p class="empty">${S.filter === 'own' ? 'Nothing marked "Own" here yet. Switch to All and tap Own on the pieces you have.' : 'Nothing on your wishlist here yet. Tap Want on a piece to add it.'}</p>`;
    return `<div class="chips" role="group" aria-label="Category">${cats}</div>
      <div class="chips filters" role="group" aria-label="Filter"><span class="flabel">Show</span>${filters}</div>
      <div class="grid">${cards}</div>`;
  }

  function card(g) {
    const c = selColor(g), col = COLORS[c];
    const cur = S.outfit[g.cat];
    const wearingThis = cur && cur.id === g.id && cur.c === c;
    const wearingType = cur && cur.id === g.id;
    const own = isOwned(g.id, c), want = isWanted(g.id, c);
    const sw = g.colors.map(cid => `<button class="sw${cid === c ? ' on' : ''}${isOwned(g.id, cid) ? ' own' : ''}${isWanted(g.id, cid) ? ' want' : ''}" data-act="color" data-g="${g.id}" data-c="${cid}" title="${esc(COLORS[cid].name)}" aria-label="${esc(COLORS[cid].name)}">${ART.swatch(COLORS[cid])}</button>`).join('');
    const wearLabel = wearingThis ? (REQUIRED.includes(g.cat) ? 'Wearing' : 'Take off') : 'Wear';
    return `<article class="card${wearingType ? ' worn' : ''}" data-g="${g.id}">
      <button class="thumb" data-act="wear" data-g="${g.id}" aria-label="Wear ${esc(g.name)}">${ART.thumb(g, col)}</button>
      <div class="cbody">
        <h3>${esc(g.name)}${wearingType ? ' <span class="wtag">Wearing</span>' : ''}</h3>
        <p class="blurb">${esc(g.blurb)}</p>
        <div class="sws">${sw}</div>
        <p class="cname">${esc(col.name)}${own ? ' <span class="tag own">Own</span>' : ''}${want ? ' <span class="tag want">Wishlist</span>' : ''}</p>
        <div class="acts">
          <button class="btn sm${wearingThis ? '' : ' primary'}" data-act="wear" data-g="${g.id}"${wearingThis && REQUIRED.includes(g.cat) ? ' disabled' : ''}>${wearLabel}</button>
          <button class="tog${own ? ' on' : ''}" data-act="own" data-g="${g.id}" aria-pressed="${own}">Own</button>
          <button class="tog${want ? ' on' : ''}" data-act="wish" data-g="${g.id}" aria-pressed="${want}">Want</button>
        </div>
        ${recsList(g.id, false)}
      </div>
    </article>`;
  }

  function shopView() {
    const rows = SLOTS.filter(s => S.outfit[s]).map(s => {
      const it = S.outfit[s], own = isOwned(it.id, it.c), want = isWanted(it.id, it.c);
      const status = own ? '<span class="tag own">Own</span>' : want ? '<span class="tag want">Wishlist</span>' : '<span class="tag">Not marked</span>';
      return `<section class="shoprow">
        <h3><span class="slot">${CAT[s].slot}</span> ${esc(itemName(it))} ${status}</h3>
        ${own ? '<p class="muted">You own this piece.</p>' : recsList(it.id, true)}
      </section>`;
    }).join('');
    return `<p class="lede">Picks for every piece in the current outfit. Pieces you own are collapsed.</p>${rows}`;
  }

  function savedView() {
    if (!S.saved.length) return '<p class="empty">No saved outfits yet. Build one, name it under "Save this outfit" and it will show up here.</p>';
    return `<div class="saved">${S.saved.map((sv, i) => {
      const items = SLOTS.filter(s => sv.outfit[s] && BY[sv.outfit[s].id]).map(s => esc(itemName(sv.outfit[s]))).join('; ');
      const date = new Date(sv.ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
      return `<article class="sv">
        <button class="svthumb" data-act="load" data-i="${i}" aria-label="Wear ${esc(sv.name)}">${ART.avatar(resolve(sv.outfit))}</button>
        <div><h3>${esc(sv.name)}</h3><p class="muted">Saved ${date}</p><p class="items">${items}</p>
        <div class="acts"><button class="btn sm primary" data-act="load" data-i="${i}">Wear</button><button class="btn sm" data-act="del" data-i="${i}">Delete</button></div></div>
      </article>`;
    }).join('')}</div>`;
  }

  function wearingList() {
    return SLOTS.map(s => {
      const it = S.outfit[s], label = CAT[s].slot;
      const lock = `<button class="lock${S.locks[s] ? ' on' : ''}" data-act="lock" data-slot="${s}" aria-pressed="${!!S.locks[s]}" title="Keep this piece when shuffling">${S.locks[s] ? 'Locked' : 'Lock'}</button>`;
      if (!it) return `<li class="none">${lock}<span class="slot">${label}</span><span class="what muted">None</span><span></span></li>`;
      const own = isOwned(it.id, it.c);
      const extra = s === 'belt' && S.autoBelt ? ' <span class="muted">(matches shoes)</span>' : '';
      const rm = REQUIRED.includes(s) ? '<span></span>' : `<button class="x" data-act="remove" data-slot="${s}" aria-label="Remove ${label}">&times;</button>`;
      return `<li>${lock}<span class="slot">${label}</span><button class="what" data-act="goto" data-slot="${s}">${esc(itemName(it))}${own ? ' <span class="tag own">Own</span>' : ''}${extra}</button>${rm}</li>`;
    }).join('');
  }

  function renderAll() {
    $('#avatar').innerHTML = ART.avatar(resolve(S.outfit));
    $('#wearing').innerHTML = wearingList();
    $('#code').value = S.code;
    $('#ownedOnly').checked = S.ownedOnly;
    $('#withCoat').checked = S.withCoat;
    document.querySelectorAll('.tab').forEach(t => {
      const on = t.dataset.tab === S.tab;
      t.classList.toggle('on', on); t.setAttribute('aria-selected', on);
    });
    $('#savedCount').textContent = S.saved.length ? `(${S.saved.length})` : '';
    const ownCount = S.owned.length;
    $('#ownCount').textContent = ownCount ? `${ownCount} piece${ownCount === 1 ? '' : 's'} marked as owned` : '';
    const v = $('#view');
    const openShops = [...v.querySelectorAll('details.shop[open]')].map(d => d.closest('[data-g]') && d.closest('[data-g]').dataset.g);
    v.innerHTML = S.tab === 'closet' ? closetView() : S.tab === 'shop' ? shopView() : savedView();
    if (S.tab === 'closet') openShops.forEach(g => { const d = v.querySelector(`.card[data-g="${g}"] details.shop`); if (d) d.open = true; });
  }

  /* ---------- share links ---------- */
  function encodeOutfit(o) {
    return SLOTS.filter(s => o[s]).map(s => `${s}=${o[s].id}.${o[s].c}`).join('&');
  }
  function decodeOutfit(h) {
    const o = { coat: null, jacket: null, layer: null, belt: null };
    for (const part of h.split('&')) {
      const [s, v] = part.split('=');
      if (!SLOTS.includes(s) || !v) continue;
      const dot = v.indexOf('.');
      const id = v.slice(0, dot), c = v.slice(dot + 1);
      if (BY[id] && BY[id].cat === s && BY[id].colors.includes(c)) o[s] = { id, c };
    }
    return REQUIRED.every(s => o[s]) ? o : null;
  }

  /* ---------- events ---------- */
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    const act = b.dataset.act, g = BY[b.dataset.g];
    switch (act) {
      case 'cat': S.cat = b.dataset.cat; break;
      case 'filter': S.filter = b.dataset.f; S.sel = {}; break;
      case 'color': {
        S.sel[g.id] = b.dataset.c;
        const cur = S.outfit[g.cat];
        if (cur && cur.id === g.id) { S.outfit[g.cat] = { id: g.id, c: b.dataset.c }; if (g.id === 'suit') S.outfit.pants = { id: 'slacks', c: b.dataset.c }; if (g.cat === 'shoes') matchBelt(); }
        break;
      }
      case 'wear': wear(g, selColor(g)); return;
      case 'own': { const c = selColor(g); toggle(S.owned, k(g.id, c)); if (isOwned(g.id, c)) S.wish = S.wish.filter(x => x !== k(g.id, c)); break; }
      case 'wish': { const c = selColor(g); toggle(S.wish, k(g.id, c)); if (isWanted(g.id, c)) S.owned = S.owned.filter(x => x !== k(g.id, c)); break; }
      case 'lock': S.locks[b.dataset.slot] = !S.locks[b.dataset.slot]; break;
      case 'remove': S.outfit[b.dataset.slot] = null; S.locks[b.dataset.slot] = false; break;
      case 'goto': S.tab = 'closet'; S.cat = b.dataset.slot; S.filter = 'all'; S.sel[S.outfit[b.dataset.slot].id] = S.outfit[b.dataset.slot].c; break;
      case 'tab': S.tab = b.dataset.tab; break;
      case 'load': {
        const sv = S.saved[+b.dataset.i];
        S.outfit = Object.assign({ coat: null, jacket: null, layer: null, belt: null }, clone(sv.outfit));
        S.autoBelt = false;
        flash(`Wearing "${sv.name}".`);
        break;
      }
      case 'del': {
        const sv = S.saved[+b.dataset.i];
        if (!confirm(`Delete "${sv.name}"?`)) return;
        S.saved.splice(+b.dataset.i, 1);
        break;
      }
      default: return;
    }
    persist(); renderAll();
  });

  $('#randomBtn').addEventListener('click', doRandom);
  $('#code').addEventListener('change', e => { S.code = e.target.value; persist(); });
  $('#ownedOnly').addEventListener('change', e => { S.ownedOnly = e.target.checked; persist(); });
  $('#withCoat').addEventListener('change', e => { S.withCoat = e.target.checked; persist(); });
  $('#saveForm').addEventListener('submit', e => {
    e.preventDefault();
    const name = $('#saveName').value.trim() || `Outfit ${S.saved.length + 1}`;
    S.saved.unshift({ name, outfit: clone(S.outfit), ts: new Date().toISOString() });
    $('#saveName').value = '';
    persist(); renderAll();
    flash(`Saved "${name}". Find it under Saved outfits.`);
  });
  $('#shareBtn').addEventListener('click', async () => {
    const url = location.href.split('#')[0] + '#' + encodeOutfit(S.outfit);
    history.replaceState(null, '', url);
    try { await navigator.clipboard.writeText(url); flash('Link copied. Opening it shows this outfit.'); }
    catch (err) { flash('Link is in the address bar; copy it from there.'); }
  });
  $('#exportBtn').addEventListener('click', () => {
    const data = { app: 'wardrobe-builder', version: 1, owned: S.owned, wish: S.wish, saved: S.saved };
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' }));
    a.download = 'wardrobe-backup.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
  $('#importFile').addEventListener('change', async e => {
    const f = e.target.files[0];
    if (!f) return;
    try {
      const d = JSON.parse(await f.text());
      if (!Array.isArray(d.owned) || !Array.isArray(d.saved)) throw new Error('bad file');
      S.owned = d.owned.filter(x => typeof x === 'string');
      S.wish = (d.wish || []).filter(x => typeof x === 'string');
      S.saved = d.saved.filter(x => x && x.outfit && x.name);
      persist(); renderAll();
      flash(`Imported ${S.owned.length} owned pieces and ${S.saved.length} saved outfits.`);
    } catch (err) { flash('That file is not a wardrobe backup.'); }
    e.target.value = '';
  });
  $('#resetBtn').addEventListener('click', () => {
    if (!confirm('Clear your closet, wishlist and saved outfits on this device?')) return;
    S = clone(DEFAULT); persist(); renderAll(); flash('Reset to a fresh closet.');
  });

  // init
  $('#code').innerHTML = Object.entries(CODES).map(([v, l]) => `<option value="${v}">${l}</option>`).join('');
  if (location.hash.length > 1) {
    const o = decodeOutfit(decodeURIComponent(location.hash.slice(1)));
    if (o) { S.outfit = o; S.autoBelt = false; }
  }
  renderAll();
})();
