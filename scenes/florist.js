/* ============================================================
   scenes/florist.js — the flower shop and the bouquet builder.
   Everything alive in here is detailed pixel art (scripts/flora.js):
   the buckets, the vases on the shelf and the bouquet she builds.
   ============================================================ */
(function (DNY) {
  'use strict';
  var px = DNY.px, P = DNY.P, R = px.R, PX = px.PX, UI = DNY.UI, Save = DNY.Save, A = DNY.Art, FX = DNY.FX, AS = DNY.Ascii, Inv = DNY.Inventory;

  var MAX = 7, MIN = 3, GROW = 3.2;
  var L, back, bq, sel, ui, steam, glints, lastAscii = 0, finished = false, nudge = 0;

  var TYPE_ORDER = ['peony', 'carnW', 'carnP'];
  var TYPE_NAME = { peony: 'Red peony', carnW: 'White carnation', carnP: 'Blush pink carnation' };
  var TYPE_TAG = { peony: 'PEONY', carnW: 'WHITE', carnP: 'BLUSH' };

  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function rnd() { return 1 + Math.floor(Math.random() * 9000); }

  function loadState(G) {
    var saved = Save.state.bouquet, draft = Save.state.flags.draft;
    var src = saved || draft;
    bq = { flowers: [], paper: 'cream', ribbon: 'burgundy' };
    if (src && src.flowers) {
      bq.flowers = src.flowers.map(function (f) { return { type: f.type, seed: f.seed || rnd(), born: -99 }; });
      bq.paper = src.paper || 'cream'; bq.ribbon = src.ribbon || 'burgundy';
    }
    sel = bq.flowers.length ? bq.flowers.length - 1 : -1;
    finished = !!saved;
  }
  function persistDraft() {
    Save.state.flags.draft = { flowers: bq.flowers.map(function (f) { return { type: f.type, seed: f.seed }; }), paper: bq.paper, ribbon: bq.ribbon };
    Save.save();
  }
  function cfg() { return { flowers: bq.flowers, paper: bq.paper, ribbon: bq.ribbon }; }

  /* ---------- geometry ---------- */
  function geo(W, H) {
    var g = { W: W, H: H, portrait: W < H };
    if (!g.portrait) {
      var cw = Math.min(W, 340), ox = Math.round((W - cw) / 2);
      g.ox = ox; g.cw = cw;
      var gap = 4, lw = Math.round(cw * 0.40), mw = Math.round(cw * 0.31), rw = cw - lw - mw - gap * 4;
      g.shelf = { x: ox + gap, y: 12, w: lw - 4, h: 62 };
      g.buckets = []; var bw = Math.floor((lw - gap * 2) / 3);
      for (var i = 0; i < 3; i++) g.buckets.push({ x: ox + gap + i * (bw + 2), y: H - 82, w: bw, h: 72 });
      var mh = Math.min(H - 70, Math.round(mw / 0.696)); mh = Math.max(70, mh); mw = Math.round(mh * 0.696);
      g.bouq = { x: ox + lw + gap * 2 + Math.round((cw * 0.31 - mw) / 2), y: H - 8 - mh, w: mw, h: mh };
      g.window = { x: ox + cw - rw - 2, y: 10, w: rw, h: 58 };
      // tool column
      var tx = ox + lw + cw * 0.31 + gap * 3, tw = rw, th = 16, ty = 76, rh0 = Math.max(18, Math.min(25, Math.floor((H - ty - 8) / 4)));
      g.tools = { x: tx, y: ty, w: tw, h: th, cols: 3, rows: 4, rowH: rh0 };
    } else {
      g.ox = 0; g.cw = W;
      var rowH = 24, tH = rowH * 2, top = 92, bh = Math.max(46, Math.min(72, Math.round(H * 0.17)));
      var avail = H - top - tH - 16 - bh, mh2 = Math.max(80, Math.min(avail, 172, Math.round((W - 24) / 0.696)));
      var mw2 = Math.round(mh2 * 0.696), slack = Math.max(0, avail - mh2), gp = Math.min(14, Math.round(slack / 2));
      g.shelf = { x: 6, y: 36, w: Math.round(W * 0.54), h: 32 };
      g.window = { x: Math.round(W * 0.64), y: 38, w: Math.round(W * 0.32), h: 40 };
      g.bouq = { x: Math.round((W - mw2) / 2), y: top + gp, w: mw2, h: mh2 };
      var by = g.bouq.y + g.bouq.h + 4, bw2 = Math.floor((W - 12) / 3);
      g.buckets = [];
      for (var j = 0; j < 3; j++) g.buckets.push({ x: 4 + j * (bw2 + 2), y: by, w: bw2, h: bh });
      g.tools = { x: 6, y: H - tH - 6, w: W - 12, h: 16, cols: 6, rows: 2, rowH: rowH };
    }
    return g;
  }

  /* ---------- background (pixel art): a cosy corner flower shop ---------- */
  function build(W, H) {
    L = geo(W, H);
    var c = px.makeCanvas(W, H), g = c.g, i, x, y, r = px.rng(14);
    var wallH = L.portrait ? 88 : Math.round(H * 0.7), INK = '#1b1418';
    // wallpaper: warm cream with a tiny sprig pattern, deep green painted dado below
    R(g, 0, 0, W, wallH, '#e9dcc0');
    for (y = 4; y < wallH; y += 10) for (x = ((y / 10) & 1) * 6 + 2; x < W; x += 12) { PX(g, x, y, '#c9b68e'); PX(g, x - 1, y + 1, '#9bb08c'); PX(g, x + 1, y + 1, '#9bb08c'); PX(g, x, y + 1, '#c76a7c'); }
    g.save(); g.globalAlpha = 0.35; px.ditherGradient(g, 0, 0, W, 26, '#4a2f22', '#e9dcc0', 6); g.restore();
    var wain = Math.round(wallH * 0.62);
    R(g, 0, wain, W, wallH - wain, '#2f5a48'); R(g, 0, wain, W, 3, '#d8c79a'); R(g, 0, wain + 3, W, 1, '#8c7a4c'); R(g, 0, wain + 4, W, 1, INK);
    for (x = 4; x < W; x += 24) { R(g, x, wain + 8, 18, wallH - wain - 12, '#244a3a'); R(g, x, wain + 8, 18, 1, '#4b8068'); R(g, x, wain + 8, 1, wallH - wain - 12, '#4b8068'); R(g, x + 17, wain + 8, 1, wallH - wain - 12, '#17372b'); R(g, x, wallH - 5, 18, 1, '#17372b'); }
    R(g, 0, wallH - 4, W, 4, '#d8c79a'); R(g, 0, wallH - 4, W, 1, '#f1e6c4');
    // floor: black and cream checker
    var fy = wallH;
    R(g, 0, fy, W, H - fy, '#2a2228');
    for (y = fy; y < H; y += 9) for (x = (((y - fy) / 9) & 1) * 9 - 9; x < W; x += 18) { R(g, x, y, 9, 9, '#e4d9c0'); R(g, x, y, 9, 1, '#f6efdc'); R(g, x + 8, y, 1, 9, '#bfb394'); R(g, x, y + 8, 9, 1, '#bfb394'); }
    g.save(); g.globalAlpha = 0.45; px.ditherGradient(g, 0, fy, W, 14, '#1a1218', '#1a1218', 4); g.restore();
    if (L.portrait) { g.save(); g.globalAlpha = 0.66; R(g, 0, fy, W, H - fy, '#1a1218'); g.restore(); }
    // ceiling beam
    R(g, 0, 0, W, 5, '#4a2f22'); R(g, 0, 5, W, 1, INK); R(g, 0, 0, W, 1, '#6b4430');

    // ---- shelves with live vases on top, jars and plants beneath ----
    var sh = L.shelf, plank = sh.y + sh.h;
    R(g, sh.x - 3, plank, sh.w + 6, 5, '#6b4430'); R(g, sh.x - 3, plank, sh.w + 6, 1, '#b08358'); R(g, sh.x - 3, plank + 5, sh.w + 6, 1, INK); R(g, sh.x - 3, plank + 6, sh.w + 6, 2, 'rgba(0,0,0,.25)');
    for (i = 0; i < 2; i++) { var bx = sh.x + 5 + i * (sh.w - 20); R(g, bx, plank + 5, 3, 8, '#43291C'); R(g, bx + 1, plank + 5, 1, 8, '#6b4430'); R(g, bx - 2, plank + 11, 7, 2, '#43291C'); }
    // second plank with jars, a trailing plant and a candle
    var p2 = plank + 22;
    if (p2 < wallH - 6 && !L.portrait && H >= 190) {
      R(g, sh.x - 3, p2, sh.w + 6, 4, '#6b4430'); R(g, sh.x - 3, p2, sh.w + 6, 1, '#b08358'); R(g, sh.x - 3, p2 + 4, sh.w + 6, 1, INK);
      var jx = sh.x + 6; [['#c76a7c', 9], ['#e8d9a8', 12], ['#7ea5b5', 8]].forEach(function (j, k) { var xx = jx + k * 14; R(g, xx, p2 - j[1], 9, j[1], INK); R(g, xx + 1, p2 - j[1] + 1, 7, j[1] - 1, j[0]); R(g, xx + 1, p2 - j[1] + 1, 2, j[1] - 2, 'rgba(255,255,255,.4)'); R(g, xx + 2, p2 - j[1] - 2, 5, 2, '#b08358'); });
      var px3 = sh.x + sh.w - 30; R(g, px3, p2 - 9, 12, 9, '#a85a3c'); R(g, px3, p2 - 9, 12, 1, '#d58a62'); R(g, px3 + 1, p2 - 2, 10, 2, '#7a3f28');
      for (i = 0; i < 9; i++) { var lx = px3 + 6 + Math.round((r() - 0.5) * 14), ly = p2 - 10 - Math.round(r() * 8); px.line(g, px3 + 6, p2 - 9, lx, ly, '#2f6a4c'); R(g, lx - 1, ly - 1, 3, 2, i % 2 ? '#43895f' : '#6cae82'); }
      for (i = 0; i < 8; i++) { R(g, px3 + 1 + i, p2, 1, 6 + (i * 5) % 11, i % 2 ? '#2f6a4c' : '#43895f'); R(g, px3 + (i & 1), p2 + 6 + (i * 5) % 11, 2, 2, '#9bd0a6'); }
      var cx2 = sh.x + sh.w - 8; R(g, cx2, p2 - 8, 4, 8, '#f6efdc'); R(g, cx2, p2 - 8, 1, 8, '#fff'); R(g, cx2 + 1, p2 - 11, 2, 3, '#f2b66b'); PX(g, cx2 + 1, p2 - 12, '#fff2b8');
    }
    L.vases = [];
    [0.2, 0.5, 0.8].forEach(function (f) {
      var cx = Math.round(sh.x + sh.w * f);
      R(g, cx - 7, plank - 15, 14, 15, INK); R(g, cx - 6, plank - 14, 12, 13, '#7ea5b5'); R(g, cx - 6, plank - 14, 12, 1, '#d4e8f0'); R(g, cx - 5, plank - 13, 2, 11, '#d4e8f0');
      R(g, cx + 3, plank - 13, 2, 11, '#4f7c92'); R(g, cx - 5, plank - 6, 10, 5, '#4a7a90'); R(g, cx - 8, plank - 16, 16, 3, '#a8cddc'); R(g, cx - 8, plank - 16, 16, 1, '#e4f2f8');
      L.vases.push({ x: cx, y: plank - 14 });
    });

    // ---- chalkboard sign ----
    var chw = 52, chh = 22, chx = L.portrait ? Math.round(W * 0.58) : sh.x + sh.w + 8, chy = 33;
    if (!L.portrait && chx + chw < L.window.x - 6) {
      R(g, chx - 3, chy - 3, chw + 6, chh + 6, '#6b4430'); R(g, chx - 3, chy - 3, chw + 6, 1, '#b08358'); R(g, chx - 3, chy + chh + 2, chw + 6, 1, INK);
      R(g, chx, chy, chw, chh, '#1c2a28'); for (i = 0; i < 40; i++) PX(g, chx + 1 + Math.floor(r() * (chw - 2)), chy + 1 + Math.floor(r() * (chh - 2)), 'rgba(255,255,255,.07)');
      R(g, chx - 1, chy - 6, 1, 4, INK); R(g, chx + chw, chy - 6, 1, 4, INK);
      px.text(g, 'FRESH', chx + chw / 2, chy + 3, '#f6efdc', 1, { align: 'center' }); px.text(g, 'FLOWERS', chx + chw / 2, chy + 10, '#f2b66b', 1, { align: 'center' });
      R(g, chx + 6, chy + 17, chw - 12, 1, '#c76a7c'); PX(g, chx + chw / 2, chy + 16, '#f2a3b0');
    }
    // hanging dried bunch
    var hx = L.portrait ? Math.round(W * 0.5) : chx + chw + 8;
    if (hx < L.window.x - 8 || L.portrait) {
      R(g, hx, 6, 1, 8, INK);
      for (i = 0; i < 7; i++) { R(g, hx - 3 + i, 14 + (i & 1), 1, 6 + (i % 3), i % 2 ? '#8a6a3a' : '#c8a35a'); PX(g, hx - 3 + i, 14 + (i & 1) + 6 + (i % 3), i % 3 ? '#c76a7c' : '#e9c77d'); }
      R(g, hx - 4, 13, 9, 2, '#713545'); R(g, hx - 4, 13, 9, 1, '#9B4B61');
    }
    // ---- counter under the bouquet ----
    var b = L.bouq, bw = Math.min(W - 10, b.w + 46), bx2 = b.x + Math.round(b.w / 2) - Math.round(bw / 2), cyy = b.y + b.h - 7;
    if (!L.portrait) {
      R(g, bx2, cyy, bw, H - cyy, '#5a3a28'); R(g, bx2, cyy, bw, 3, '#a87a4c'); R(g, bx2, cyy, bw, 1, '#d5a874'); R(g, bx2, cyy + 3, bw, 1, INK);
      for (x = bx2 + 4; x < bx2 + bw - 4; x += 14) { R(g, x, cyy + 6, 10, H - cyy - 8, '#4a2f20'); R(g, x, cyy + 6, 10, 1, '#7a5036'); }
      // paper roll + ribbon spools on the counter ends
      R(g, bx2 + 3, cyy - 8, 14, 8, INK); R(g, bx2 + 4, cyy - 7, 12, 6, '#f0e8d8'); R(g, bx2 + 4, cyy - 7, 12, 1, '#fff'); R(g, bx2 + 4, cyy - 3, 12, 1, '#cdbfa4'); R(g, bx2 + 5, cyy - 6, 1, 4, '#cdbfa4');
      var sx = bx2 + bw - 20; [['#713545', 0], ['#e9c77d', 7]].forEach(function (sp) { R(g, sx + sp[1], cyy - 7, 6, 7, INK); R(g, sx + sp[1] + 1, cyy - 6, 4, 5, sp[0]); R(g, sx + sp[1] + 1, cyy - 6, 4, 1, 'rgba(255,255,255,.4)'); });
    }
    // ---- brass-edged plate behind the tool buttons ----
    var tl = L.tools;
    if (tl) { var rr = tl.rows * tl.rowH; R(g, tl.x - 5, tl.y - 5, tl.w + 10, rr + 8, INK); R(g, tl.x - 4, tl.y - 4, tl.w + 8, rr + 6, '#d6a75f'); R(g, tl.x - 3, tl.y - 3, tl.w + 6, rr + 4, '#3e2a20'); R(g, tl.x - 3, tl.y - 3, tl.w + 6, 1, '#6b4430'); for (i = 0; i < tl.rows && !L.portrait; i++) { var ly2 = tl.y + i * tl.rowH; px.text(g, ['PAPER', 'RIBBON', 'ARRANGE', 'FINISH'][i] || '', tl.x + 1, ly2 + 1, '#e9c77d', 1); } }
    L.back = c.c; back = c.c;
    steam = new FX.Steam(sh.x + sh.w - 3, plank - 12, { rate: 4, width: 2, rise: 8, drift: 2, color: '#E8DFC9' });
  }

  /* ---------- helpers for DOM placement ---------- */
  function place(el, r) {
    var G = DNY.Game, W = G.W, H = G.H;
    el.style.left = (r.x / W * 100) + '%'; el.style.top = (r.y / H * 100) + '%';
    el.style.width = (r.w / W * 100) + '%'; el.style.height = (r.h / H * 100) + '%';
  }
  function cssBox(r) { var G = DNY.Game, k = G.S / G.dpr; return { w: r.w * k, h: r.h * k }; }

  function swatchPaper(kind) {
    var cv = px.makeCanvas(13, 11), g = cv.g, pp = AS.PAPERS[kind];
    for (var y = 0; y < 10; y++) { var hw = 6 - Math.floor(y * 0.45); R(g, 6 - hw, y, hw * 2 + 1, 1, y & 1 ? pp.main : pp.shade); PX(g, 6 - hw, y, P.ink); PX(g, 6 + hw, y, P.ink); }
    R(g, 3, 0, 7, 1, pp.edge);
    if (kind === 'kraft') for (var i = 0; i < 6; i++) PX(g, 3 + i, 2 + i, P.ink);
    if (kind === 'sage') { PX(g, 4, 3, P.cream); PX(g, 8, 3, P.cream); PX(g, 6, 5, P.cream); PX(g, 5, 7, P.cream); PX(g, 7, 7, P.cream); }
    if (kind === 'cream') { R(g, 5, 2, 3, 1, P.creamDeep); R(g, 5, 5, 3, 1, P.creamDeep); }
    return cv.c;
  }
  function swatchRibbon(kind) {
    var cv = px.makeCanvas(13, 11), g = cv.g, rb = AS.RIBBONS[kind];
    R(g, 1, 2, 4, 5, rb.main); R(g, 8, 2, 4, 5, rb.main); R(g, 5, 3, 3, 3, rb.hi);
    R(g, 5, 6, 1, 4, rb.main); R(g, 7, 6, 1, 4, rb.main);
    PX(g, 0, 4, P.ink); PX(g, 12, 4, P.ink); R(g, 1, 1, 4, 1, P.ink); R(g, 8, 1, 4, 1, P.ink); R(g, 1, 7, 4, 1, P.ink); R(g, 8, 7, 4, 1, P.ink);
    if (kind === 'gold') { PX(g, 3, 4, '#fff'); PX(g, 10, 4, '#fff'); }
    if (kind === 'pink') { PX(g, 2, 3, P.cream); PX(g, 3, 5, P.cream); PX(g, 9, 3, P.cream); PX(g, 10, 5, P.cream); }
    if (kind === 'burgundy') { R(g, 2, 4, 2, 1, '#9B4B61'); R(g, 9, 4, 2, 1, '#9B4B61'); }
    return cv.c;
  }
  function iconBtn(parent, opts) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'pxbtn' + (opts.cls ? ' ' + opts.cls : '');
    b.style.position = 'absolute'; b.style.margin = '0'; b.style.minWidth = '0'; b.style.minHeight = '0'; b.style.padding = '0';
    if (opts.canvas) { var c = document.createElement('canvas'); c.width = opts.canvas.width; c.height = opts.canvas.height; c.getContext('2d').drawImage(opts.canvas, 0, 0); c.className = 'pxicon'; c.style.width = (c.width * (opts.scale || 3)) + 'px'; c.style.height = (c.height * (opts.scale || 3)) + 'px'; b.appendChild(c); }
    else if (opts.icon) b.appendChild(px.pxIcon(opts.icon, opts.scale || 3));
    b.setAttribute('aria-label', opts.aria);
    if (opts.pressed !== undefined) b.setAttribute('aria-pressed', opts.pressed ? 'true' : 'false');
    b.addEventListener('click', function (e) { DNY.Audio.unlock(); if (DNY.Game.busy || UI.stack.length) return; DNY.Audio.sfx('click'); opts.onClick(e, b); });
    parent.appendChild(b);
    return b;
  }

  /* ---------- the builder UI (DOM overlay) ---------- */
  function buildUI(G) {
    var root = document.createElement('div');
    root.id = 'floristUI'; root.style.cssText = 'position:absolute;inset:0;pointer-events:none;';
    document.getElementById('overlay').appendChild(root);
    ui = { root: root, buckets: [], paperBtns: {}, ribbonBtns: {} };
    var kids = [];

    // bouquet canvas
    var bc = document.createElement('canvas'); bc.className = 'flower-ui'; bc.style.pointerEvents = 'auto'; bc.tabIndex = 0;
    bc.setAttribute('role', 'application'); bc.setAttribute('aria-label', 'Your bouquet. Left and right arrows choose a flower, shift with arrows moves it, Delete removes it.');
    bc.style.touchAction = 'none'; bc.style.position = 'absolute'; bc.style.outlineOffset = '4px';
    root.appendChild(bc);
    ui.bc = bc; ui.bgrid = new AS.Grid(16, 16); ui.bview = new AS.View(bc, 16, 16);
    bc.addEventListener('pointerdown', function (e) { DNY.Audio.unlock(); pickFlower(e); });
    bc.addEventListener('keydown', function (e) { bouquetKey(e); });

    // shelf canvas (decorative vases)
    var sc = document.createElement('canvas'); sc.style.position = 'absolute'; sc.style.pointerEvents = 'none'; sc.setAttribute('aria-hidden', 'true');
    root.appendChild(sc); ui.sc = sc; ui.sgrid = new AS.Grid(16, 16); ui.sview = new AS.View(sc, 16, 16);

    // buckets
    TYPE_ORDER.forEach(function (type, i) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'hotspot bucket';
      b.style.cssText = 'position:absolute;pointer-events:auto;background:transparent;border:0;padding:0;cursor:pointer;touch-action:manipulation;';
      b.setAttribute('aria-label', 'Add a ' + TYPE_NAME[type].toLowerCase() + ' to the bouquet');
      var c = document.createElement('canvas'); c.style.cssText = 'position:absolute;left:50%;bottom:0;transform:translateX(-50%);pointer-events:none;';
      b.appendChild(c);
      b.addEventListener('click', function () { DNY.Audio.unlock(); if (G.busy || UI.stack.length) return; addFlower(G, type); });
      root.appendChild(b);
      ui.buckets.push({ btn: b, cv: c, view: new AS.View(c, 16, 16), grid: new AS.Grid(16, 16), type: type, i: i, hover: 0 });
      b.addEventListener('pointerenter', function (e) { if (e.pointerType !== 'touch') ui.buckets[i].hover = 1; });
      b.addEventListener('pointerleave', function () { ui.buckets[i].hover = 0; });
    });

    // tools
    var tools = document.createElement('div'); tools.style.cssText = 'position:absolute;pointer-events:none;'; root.appendChild(tools); ui.tools = tools;
    ui.toolBtns = [];
    function T(key, o) { var b = iconBtn(tools, o); b.dataset.key = key; ui.toolBtns.push(b); return b; }
    ['cream', 'kraft', 'sage'].forEach(function (k) { ui.paperBtns[k] = T('paper-' + k, { canvas: swatchPaper(k), scale: 3, aria: AS.PAPERS[k].name + ' wrapping paper', pressed: bq.paper === k, cls: 'swatch', onClick: function () { setPaper(k); } }); });
    ['burgundy', 'gold', 'pink'].forEach(function (k) { ui.ribbonBtns[k] = T('ribbon-' + k, { canvas: swatchRibbon(k), scale: 3, aria: AS.RIBBONS[k].name + ' ribbon', pressed: bq.ribbon === k, cls: 'swatch', onClick: function () { setRibbon(k); } }); });
    T('left', { icon: 'left', aria: 'Move the selected flower left', onClick: function () { moveSel(-1); } });
    T('right', { icon: 'right', aria: 'Move the selected flower right', onClick: function () { moveSel(1); } });
    T('shuffle', { icon: 'replay', aria: 'Shuffle the arrangement', onClick: function () { shuffle(G); } });
    T('trash', { icon: 'trash', aria: 'Remove the selected flower', onClick: function () { removeSel(); } });
    T('preview', { icon: 'eye', aria: 'Preview the bouquet', onClick: function () { openPreview(G, false); } });
    T('finish', { icon: 'check', aria: 'Finish the bouquet', cls: 'primary', onClick: function () { tryFinish(G); } });

    var ov = G.addOverlay({ el: root, resize: function () { layoutUI(G); } });
    refreshToolStates();
    layoutUI(G);
  }

  function sizeGrid(canvas, cur, w, h) {
    w = Math.max(8, Math.round(w)); h = Math.max(8, Math.round(h));
    if (cur && cur.grid.cols === w && cur.grid.rows === h) return cur;
    return { grid: new AS.Grid(w, h), view: new AS.View(canvas, w, h) };
  }
  function layoutUI(G) {
    if (!ui || !L) return;
    var dpr = G.dpr;
    // every canvas is exactly as many pixels as the scene it sits in, so flowers share the game's pixel size
    function fit(cv, rect, cur) {
      place(cv, rect); var bb = cssBox(rect), o = sizeGrid(cv, cur, rect.w, rect.h);
      o.view.resize(bb.w, bb.h, dpr);
      cv.style.left = 'calc(' + (rect.x / G.W * 100) + '% + ' + ((bb.w - parseFloat(cv.style.width)) / 2) + 'px)';
      cv.style.top = 'calc(' + (rect.y / G.H * 100) + '% + ' + ((bb.h - parseFloat(cv.style.height)) / 2) + 'px)';
      cv.style.width = parseFloat(cv.style.width) + 'px'; cv.style.height = parseFloat(cv.style.height) + 'px';
      return o;
    }
    var o = fit(ui.bc, L.bouq, { grid: ui.bgrid, view: ui.bview }); ui.bgrid = o.grid; ui.bview = o.view;
    o = fit(ui.sc, L.shelf, { grid: ui.sgrid, view: ui.sview }); ui.sgrid = o.grid; ui.sview = o.view;
    ui.buckets.forEach(function (b, i) {
      var r = L.buckets[i]; place(b.btn, r);
      var bs = cssBox(r), c = sizeGrid(b.cv, { grid: b.grid, view: b.view }, r.w, r.h);
      b.grid = c.grid; b.view = c.view; b.view.resize(bs.w, bs.h, dpr);
      b.cv.style.left = '50%'; b.cv.style.bottom = '0';
    });
    // tools: one labelled row per group
    var t = L.tools, n = ui.toolBtns.length, cols = t.cols, rowsN = Math.ceil(n / cols), rh = t.rowH, lab = L.portrait ? 0 : 9;
    place(ui.tools, { x: t.x, y: t.y, w: t.w, h: rh * rowsN });
    ui.toolBtns.forEach(function (b, i) {
      var cx = (i % cols), ry = Math.floor(i / cols), TH = G.H;
      b.style.left = (cx / cols * 100) + '%'; b.style.width = (100 / cols) + '%';
      b.style.top = ((ry * rh + lab) / (rh * rowsN) * 100) + '%'; b.style.height = ((rh - lab) / (rh * rowsN) * 100) + '%';
      b.style.pointerEvents = 'auto'; b.style.boxSizing = 'border-box';
    });
    L.toolRect = { x: t.x, y: t.y, w: t.w, h: rh * rowsN };
    G.refreshSceneHotspots();
  }

  function refreshToolStates() {
    if (!ui) return;
    Object.keys(ui.paperBtns).forEach(function (k) { var on = bq.paper === k; ui.paperBtns[k].setAttribute('aria-pressed', on); ui.paperBtns[k].classList.toggle('on', on); });
    Object.keys(ui.ribbonBtns).forEach(function (k) { var on = bq.ribbon === k; ui.ribbonBtns[k].setAttribute('aria-pressed', on); ui.ribbonBtns[k].classList.toggle('on', on); });
    var has = sel >= 0 && bq.flowers[sel];
    ui.toolBtns.forEach(function (b) {
      var key = b.dataset.key;
      if (key === 'left') b.disabled = !has || sel <= 0;
      if (key === 'right') b.disabled = !has || sel >= bq.flowers.length - 1;
      if (key === 'trash') b.disabled = !has;
      if (key === 'shuffle') b.disabled = bq.flowers.length < 2;
      if (key === 'preview') b.disabled = !bq.flowers.length;
    });
  }

  /* ---------- bouquet actions ---------- */
  function addFlower(G, type) {
    if (bq.flowers.length >= MAX) { DNY.Audio.sfx('nope'); ui.bc.classList.remove('nudge'); void ui.bc.offsetWidth; ui.bc.classList.add('nudge'); return; }
    bq.flowers.push({ type: type, seed: rnd(), born: G.time });
    sel = bq.flowers.length - 1; finished = false;
    DNY.Audio.sfx('pop');
    var b = L.buckets[TYPE_ORDER.indexOf(type)];
    glints.burst(b.x + b.w / 2, b.y + 8, 7, type === 'peony' ? P.pink : P.cream, 0.7);
    persistDraft(); refreshToolStates();
    UI.announce(TYPE_NAME[type] + ' added. ' + bq.flowers.length + ' of ' + MAX + ' flowers.');
  }
  function removeSel() {
    if (sel < 0 || !bq.flowers[sel]) return;
    bq.flowers.splice(sel, 1); sel = Math.min(sel, bq.flowers.length - 1);
    DNY.Audio.sfx('close'); persistDraft(); refreshToolStates();
  }
  function moveSel(d) {
    var j = sel + d; if (sel < 0 || j < 0 || j >= bq.flowers.length) return;
    var t = bq.flowers[sel]; bq.flowers[sel] = bq.flowers[j]; bq.flowers[j] = t; sel = j;
    DNY.Audio.sfx('paper'); persistDraft(); refreshToolStates();
  }
  function shuffle(G) {
    for (var i = bq.flowers.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = bq.flowers[i]; bq.flowers[i] = bq.flowers[j]; bq.flowers[j] = t; }
    bq.flowers.forEach(function (f) { f.seed = rnd(); });
    DNY.Audio.sfx('shake'); persistDraft(); refreshToolStates();
  }
  function setPaper(k) { bq.paper = k; DNY.Audio.sfx('paper'); persistDraft(); refreshToolStates(); }
  function setRibbon(k) { bq.ribbon = k; DNY.Audio.sfx('sparkle'); persistDraft(); refreshToolStates(); }

  function pickFlower(e) {
    var r = ui.bc.getBoundingClientRect();
    var col = (e.clientX - r.left) / r.width * ui.bgrid.cols, row = (e.clientY - r.top) / r.height * ui.bgrid.rows;
    var slots = ui.slots || [], best = -1, bd = 1e9;
    slots.forEach(function (s, i) {
      var dx = col - s.hx, dy = row - s.hy, d = dx * dx + dy * dy, rad = s.r * 1.15;
      if (d < rad * rad && d < bd) { bd = d; best = i; }
    });
    if (best >= 0) { sel = best; DNY.Audio.sfx('hover'); refreshToolStates(); }
  }
  function bouquetKey(e) {
    var n = bq.flowers.length; if (!n) return;
    if (e.key === 'ArrowLeft') { if (e.shiftKey) moveSel(-1); else { sel = (sel - 1 + n) % n; refreshToolStates(); } e.preventDefault(); e.stopPropagation(); }
    else if (e.key === 'ArrowRight') { if (e.shiftKey) moveSel(1); else { sel = (sel + 1) % n; refreshToolStates(); } e.preventDefault(); e.stopPropagation(); }
    else if (e.key === 'Delete' || e.key === 'Backspace') { removeSel(); e.preventDefault(); }
  }

  /* ---------- preview + finish ---------- */
  function openPreview(G, finishMode) {
    var raf = 0;
    return UI.modal({
      label: 'Bouquet preview', dark: true,
      build: function (api) {
        var c = UI.el('div', 'center', api.frame);
        var cv = UI.el('canvas', null, c); cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'A preview of your bouquet');
        var vw = Math.min(window.innerWidth * 0.82, (window.innerHeight - 230) * 0.7, 480);
        var view = new AS.View(cv, AS.BOUQ.cols, AS.BOUQ.rows); view.resize(vw, vw / 0.7, G.dpr);
        var grid = new AS.Grid(AS.BOUQ.cols, AS.BOUQ.rows), t0 = performance.now(), last = 0;
        (function loop(now) {
          if (api.closed) return;
          if (now - last > 70 || G.reduce) { AS.renderBouquet(grid, cfg(), now - t0, { sway: G.reduce ? 0 : 1 }); view.draw(grid); last = now; }
          raf = requestAnimationFrame(loop);
        })(performance.now());
        var f = api.foot();
        f.appendChild(UI.btn({ icon: 'pencil', aria: 'Keep arranging', cls: 'pxbtn', scale: 3, onClick: function () { api.close(true); } }));
        f.appendChild(UI.btn({ icon: 'check', label: 'DONE', aria: 'Finish the bouquet', cls: 'pxbtn primary', scale: 3, onClick: function () { api.close(true); tryFinish(G); } }));
      },
      onClose: function () { cancelAnimationFrame(raf); }
    });
  }

  function tryFinish(G) {
    if (bq.flowers.length < MIN) {
      DNY.Audio.sfx('nope'); nudge = 1.2;
      ui.bc.classList.remove('nudge'); void ui.bc.offsetWidth; ui.bc.classList.add('nudge');
      UI.announce('Add at least ' + MIN + ' flowers first.');
      return;
    }
    finish(G);
  }

  function finish(G) {
    var data = { flowers: bq.flowers.map(function (f) { return { type: f.type, seed: f.seed }; }), paper: bq.paper, ribbon: bq.ribbon };
    var first = !Save.hasItem('bouquet');
    Save.state.bouquet = data; delete Save.state.flags.draft; finished = true; Save.save(true);
    DNY.Audio.sfx('chime');
    var r = ui.bc.getBoundingClientRect(), from = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    glints.burst(L.bouq.x + L.bouq.w / 2, L.bouq.y + L.bouq.h * 0.4, 30, P.pink, 1.4);
    glints.burst(L.bouq.x + L.bouq.w / 2, L.bouq.y + L.bouq.h * 0.4, 20, P.gold, 1.2);
    Inv.collect('bouquet', data, from, function () {
      Inv.render();
      afterFinish(G, first);
    });
  }

  function afterFinish(G, first) {
    var clue = DNY.data.birthday.clues.toSushi, went = false;
    UI.modal({
      label: 'A clue', dark: false,
      build: function (api) {
        var c = UI.el('div', 'note-card center', api.frame);
        c.appendChild(px.pxIcon('bouquet', 8));
        var body = UI.el('div', null, c); body.style.textAlign = 'center'; body.style.maxWidth = '30ch';
        body.appendChild(UI.editableText(clue.join('\n'), 'hand'));
        var f = api.foot();
        f.appendChild(UI.btn({ icon: 'save', aria: 'Save the bouquet as a picture', cls: 'pxbtn gold', scale: 3, onClick: function () { Inv.exportBouquet(); } }));
        f.appendChild(UI.btn({ icon: 'right', label: 'GO', aria: 'Walk to the sushi bar', cls: 'pxbtn primary big', scale: 4, textScale: 3, onClick: function () { went = true; api.close(true); Save.unlock('sushi'); Save.save(true); G.goto('sushi'); } }));
      },
      onClose: function () { if (!went) { var had = Save.isUnlocked('sushi'); Save.unlock('sushi'); if (!had) setTimeout(function () { DNY.Nav.reveal('sushi'); }, 150); } }
    });
  }

  /* ---------- pixel drawing for buckets / shelf ---------- */
  function drawBucket(b, time) {
    var gr = b.grid, g = gr.g, type = b.type, w = gr.cols, h = gr.rows, INK = '#1b1418';
    gr.clear();
    var bh = Math.min(30, Math.round(h * 0.42)), rim = h - bh, cx = Math.round(w / 2), bw = w - 4;
    var offs = [[-0.26, 0.5, 0.66], [0.26, 0.62, 0.7], [0, 0.3, 0.8]];
    offs.forEach(function (o, i) {
      var f = { type: type, seed: 11 + b.i * 7 + i * 3, hx: cx + o[0] * w, hy: Math.max(8, h * o[1] * 0.5 + 2), bx: cx + o[0] * w * 0.3, by: rim + 3, bend: o[0] * 8, k: o[2] };
      AS.drawFlower(gr, f, 1, time + i * 700, { sway: 1, s: 1, ox: 0, oy: 0 });
    });
    // galvanised bucket: tapering body, hoops, rim, handle and a paper tag
    var x0 = 2, x1 = w - 3, y;
    for (y = rim; y < h; y++) {
      var inset = Math.floor((y - rim) / 6), a0 = x0 + inset, a1 = x1 - inset;
      g.fillStyle = INK; g.fillRect(a0 - 1, y, 1, 1); g.fillRect(a1 + 1, y, 1, 1);
      for (var x = a0; x <= a1; x++) { var t = (x - a0) / Math.max(1, a1 - a0); g.fillStyle = t < 0.18 ? '#d9e2e8' : t < 0.5 ? '#aebcc6' : t < 0.82 ? '#8a9aa6' : '#5f6e7a'; g.fillRect(x, y, 1, 1); }
    }
    g.fillStyle = INK; g.fillRect(x0 - 1, rim - 1, x1 - x0 + 3, 1); g.fillRect(x0 + Math.floor(bh / 6), h - 1, x1 - x0 - 2 * Math.floor(bh / 6) + 1, 1);
    g.fillStyle = '#e9f0f4'; g.fillRect(x0, rim, x1 - x0 + 1, 2); g.fillStyle = '#6f7f8a'; g.fillRect(x0, rim + 2, x1 - x0 + 1, 1);
    [rim + Math.round(bh * 0.45), rim + Math.round(bh * 0.82)].forEach(function (hy2) { var ins = Math.floor((hy2 - rim) / 6); g.fillStyle = '#5a6874'; g.fillRect(x0 + ins, hy2, x1 - x0 - ins * 2 + 1, 1); g.fillStyle = '#d9e2e8'; g.fillRect(x0 + ins, hy2 - 1, x1 - x0 - ins * 2 + 1, 1); });
    // paper tag
    var tag = TYPE_TAG[type], tw = px.textWidth(tag, 1) + 6, tx = Math.round(cx - tw / 2), ty = rim + 5;
    g.fillStyle = INK; g.fillRect(tx - 1, ty - 1, tw + 2, 11); g.fillStyle = b.hover ? '#fff2b8' : '#f0e8d8'; g.fillRect(tx, ty, tw, 9); g.fillStyle = '#d8c79a'; g.fillRect(tx, ty + 8, tw, 1);
    g.fillStyle = INK; g.fillRect(cx, ty - 3, 1, 3);
    px.text(g, tag, cx, ty + 2, '#2a1a10', 1, { align: 'center' });
    if (b.hover) { g.fillStyle = P.gold; g.fillRect(x0 - 1, h - 1, 3, 1); g.fillRect(x1 - 1, h - 1, 3, 1); g.fillRect(x0 - 1, 0, 3, 1); g.fillRect(x1 - 1, 0, 3, 1); }
    b.view.draw(gr);
  }

  function drawShelf(time) {
    var gr = ui.sgrid; gr.clear();
    var sh = L.shelf, types = ['carnP', 'peony', 'carnW'];
    L.vases.forEach(function (v, i) {
      var vx = v.x - sh.x, vy = v.y - sh.y;
      var f = { type: types[i], seed: 31 + i * 5, hx: vx + (i - 1) * 3, hy: Math.max(8, vy - 20 - (i === 1 ? 2 : 0)), bx: vx, by: vy + 3, bend: (i - 1) * 2, k: 0.55 };
      AS.drawFlower(gr, f, 1, time + i * 900, { sway: 1, s: 1 });
    });
    ui.sview.draw(gr);
  }

  /* ---------- scene ---------- */
  var scene = {
    id: 'florist', audio: 'florist',

    enter: function (G, opts) {
      glints = new FX.Glints(); steam = null; ui = null; lastAscii = 0; nudge = 0;
      loadState(G);
    },
    exit: function () { ui = null; },

    layout: function (G, W, H) {
      build(W, H);
      if (!ui) buildUI(G); else layoutUI(G);
    },

    hotspots: function (G, W, H) {
      // the only canvas-level hotspots: a window to look out of is NOT clickable (nothing would happen),
      // so everything interactive lives in the DOM builder above.
      return [];
    },

    update: function (dt, t, G) {
      if (!ui) return;
      glints.update(dt); if (steam) steam.update(dt, t);
      var now = performance.now();
      if (now - lastAscii > (G.reduce ? 200 : 66)) {
        lastAscii = now;
        var time = t * 1000, growth = bq.flowers.map(function (f) { return px.clamp((G.time - f.born) / GROW, 0, 1); });
        ui.slots = AS.renderBouquet(ui.bgrid, cfg(), time, { growth: growth, sway: G.reduce ? 0 : 1, selected: sel });
        ui.bview.draw(ui.bgrid);
        ui.buckets.forEach(function (b) { drawBucket(b, G.reduce ? 0 : time); });
        drawShelf(G.reduce ? 0 : time);
      }
    },

    draw: function (g, t, dt, G) {
      var W = G.W, H = G.H;
      g.drawImage(back, 0, 0);
      // string lights along the ceiling
      A.stringLights(g, 0, 2, W, 2, 5, t, [P.gold, P.pink, P.cream, P.sage], 6);
      // pendant lamps
      var swing = Math.round(Math.sin(t * 1.1) * 1);
      [0.22, 0.66].forEach(function (f, i) { A.pendant(g, Math.round(W * f) + swing * (i ? -1 : 1), 8, 10 + i * 3, 5, true, '#FFD98A'); });
      // window with rain
      var w = L.window; A.rainWindow(g, w.x, w.y, w.w, w.h, t, { seed: 6 });
      // warm wash
      g.save(); g.globalAlpha = 0.05; R(g, 0, 0, W, H, '#FFB866'); g.restore();
      // counter stand under the bouquet
      var b = L.bouq, cx = b.x + Math.round(b.w / 2), sy = b.y + b.h;
      R(g, cx - 22, sy - 3, 44, 2, '#2a1a10'); R(g, cx - 20, sy - 5, 40, 3, '#6B4430'); R(g, cx - 20, sy - 5, 40, 1, '#92613F');
      // empty-state hint: bouncing arrow toward the buckets
      if (!bq.flowers.length) {
        var bb = L.buckets[1], bob = Math.floor(t * 2) & 1;
        g.drawImage(px.icon('arrow-down', 1, { k: P.ink, c: P.gold, d: P.goldDeep }), bb.x + bb.w / 2 - 7, bb.y - 14 + bob);
      }
      // count pips: seven little blooms, filled as flowers are added (min marked by a ring)
      var msgTxt = (function () { var n0 = bq.flowers.length; return n0 === 0 ? 'TAP A BUCKET TO ADD FLOWERS' : (n0 < MIN ? (MIN - n0) + ' MORE FLOWER' + (MIN - n0 > 1 ? 'S' : '') + ' TO FINISH' : 'TAP THE TICK WHEN DONE'); })();
      var pcx = b.x + Math.round(b.w / 2); if (!L.portrait) pcx = Math.min(pcx, W - 94 - Math.ceil(px.textWidth(msgTxt, 1) / 2));
      var px0 = pcx - 3 * 6 - 2, py0 = L.portrait ? b.y - 6 : 6;
      for (var i = 0; i < MAX; i++) {
        var x = px0 + i * 6, on = i < bq.flowers.length;
        R(g, x, py0, 5, 5, P.ink);
        if (on) { px.PX(g, x + 2, py0 + 2, P.gold); R(g, x + 1, py0 + 1, 3, 3, bq.flowers[i].type === 'peony' ? '#C53F54' : (bq.flowers[i].type === 'carnW' ? P.cream : P.pink)); px.PX(g, x + 2, py0 + 2, P.gold); }
        else { R(g, x + 1, py0 + 1, 3, 3, '#1b2a3b'); if (i === MIN - 1) R(g, x + 2, py0 + 2, 1, 1, P.gold); }
      }
      // plain-words prompt under the pips: what to do next
      var n = bq.flowers.length, msg, warn = nudge > 0;
      if (nudge > 0) nudge -= dt;
      if (n === 0) msg = 'TAP A BUCKET TO ADD FLOWERS';
      else if (n < MIN) msg = (MIN - n) + ' MORE FLOWER' + (MIN - n > 1 ? 'S' : '') + ' TO FINISH';
      else msg = 'TAP THE TICK WHEN DONE';
      var ty0 = L.portrait ? py0 - 9 : py0 + 9, mw = px.textWidth(msg, 1), mx = pcx - Math.round(mw / 2);
      R(g, mx - 3, ty0 - 2, mw + 6, 9, 'rgba(10,16,24,0.72)');
      px.text(g, msg, mx, ty0, warn && Math.floor(t * 10) % 2 ? P.pink : P.goldPale, 1);
      glints.draw(g);
      g.drawImage(FX.vignette(W, H, 0.7), 0, 0);
    }
  };

  DNY.Game.register(scene);
})(window.DNY = window.DNY || {});
