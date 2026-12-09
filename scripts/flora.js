/* ============================================================
   flora.js — detailed PIXEL ART flowers and bouquet wrapping.
   Replaces the old character-grid look (scripts/ascii.js) while keeping
   the same interface: Grid / View / drawFlower / renderBouquet /
   exportBouquet / TYPES / PAPERS / RIBBONS / BOUQ.
   Every flower head is generated pixel by pixel: layered petals with
   scalloped edges, creases, light from the upper left, dark outline.
   ============================================================ */
(function (DNY) {
  'use strict';
  var px = DNY.px, P = DNY.P, clamp = px.clamp, lerp = px.lerp, ease = px.ease;
  var AS = DNY.Ascii = DNY.Ascii || {};

  /* ---------- Grid = a small pixel canvas ---------- */
  function Grid(cols, rows) {
    this.cols = cols; this.rows = rows;
    this.c = document.createElement('canvas'); this.c.width = cols; this.c.height = rows;
    this.g = this.c.getContext('2d'); this.g.imageSmoothingEnabled = false;
  }
  Grid.prototype.clear = function () { this.g.clearRect(0, 0, this.cols, this.rows); };
  Grid.prototype.put = function () {};

  /* ---------- View = integer-scaled, crisp ---------- */
  function View(canvas, cols, rows) {
    this.canvas = canvas; this.cols = cols; this.rows = rows; this.g = canvas.getContext('2d'); this.k = 1;
  }
  View.prototype.resize = function (cssW, cssH, dpr) {
    dpr = dpr || window.devicePixelRatio || 1;
    var k = Math.max(1, Math.floor(Math.min(cssW * dpr / this.cols, cssH * dpr / this.rows)));
    this.k = k; this.canvas.width = this.cols * k; this.canvas.height = this.rows * k;
    this.canvas.style.width = (this.canvas.width / dpr) + 'px'; this.canvas.style.height = (this.canvas.height / dpr) + 'px';
    this.canvas.style.imageRendering = 'pixelated';
  };
  View.prototype.draw = function (grid) {
    var g = this.g; g.imageSmoothingEnabled = false;
    g.clearRect(0, 0, this.canvas.width, this.canvas.height);
    g.drawImage(grid.c, 0, 0, grid.cols, grid.rows, 0, 0, this.canvas.width, this.canvas.height);
  };

  /* ---------- palettes ---------- */
  var OUT = '#2a1018';
  var TYPES = {
    peony: { label: 'Red peony', ry: 11, petals: 7, layers: 4, pal: ['#3d0f1b', '#6b1a2c', '#8f2438', '#ae2f45', '#c8435a', '#de6a7d', '#f2a3b0'], out: '#2a0a12', stamen: P.gold },
    carnW: { label: 'White carnation', ry: 9, petals: 15, layers: 3, pal: ['#8f8269', '#b9ad93', '#d6ccb4', '#ebe3cf', '#f8f2e4', '#ffffff'], out: '#6e6451', stamen: null },
    carnP: { label: 'Blush carnation', ry: 9, petals: 15, layers: 3, pal: ['#9d4a63', '#bf6a84', '#d98aa1', '#e8a5b8', '#f4c4d1', '#fde6ec'], out: '#6e2a3e', stamen: null }
  };
  var LEAF = ['#1f4636', '#2f6a4c', '#43895f', '#6cae82', '#9bd0a6'];
  var STEM = ['#264f3b', '#3f7d58', '#6cae82'];

  /* ---------- flower heads (cached sprites) ---------- */
  var cache = {}, cacheN = 0;
  function headSprite(type, seed, r, open) {
    r = Math.max(3, Math.round(r)); open = clamp(open, 0.2, 1);
    var lvl = Math.round(open * 8), key = type + seed + '_' + r + '_' + lvl;
    if (cache[key]) return cache[key];
    if (++cacheN > 400) { cache = {}; cacheN = 0; }
    var T = TYPES[type], size = r * 2 + 5, c = px.makeCanvas(size, size), g = c.g, rr = px.rng(seed * 13 + 7);
    var cx = size / 2, cy = size / 2 + 0.5, ph = [rr() * 6.28, rr() * 6.28, rr() * 6.28, rr() * 6.28], n = T.petals, pal = T.pal, pn = pal.length;
    var R0 = (r + 1) * (0.42 + 0.58 * lvl / 8), sq = type === 'peony' ? 0.9 : 0.86;
    function edge(a) {
      // petal scalloped outline; carnations get a fine frill, peonies broad ruffles
      if (type === 'peony') return 1 - 0.14 * Math.pow(Math.abs(Math.sin(a * n / 2 + ph[0])), 0.6) + 0.04 * Math.sin(a * 3 + ph[1]);
      return 1 - 0.1 * Math.pow(Math.abs(Math.sin(a * n / 2 + ph[0])), 0.45) + 0.03 * Math.sin(a * 5 + ph[1]);
    }
    var inside = {};
    var x, y;
    for (y = 0; y < size; y++) for (x = 0; x < size; x++) {
      var dx = (x + 0.5 - cx) / R0, dy = (y + 0.5 - cy) / (R0 * sq), d = Math.sqrt(dx * dx + dy * dy), a = Math.atan2(dy, dx);
      if (d <= edge(a)) inside[x + ',' + y] = [dx, dy, d / edge(a), a];
    }
    function isIn(x, y) { return !!inside[x + ',' + y]; }
    for (y = 0; y < size; y++) for (x = 0; x < size; x++) {
      var v = inside[x + ',' + y]; if (!v) continue;
      var t = v[2], a2 = v[3], idx;
      // concentric petal layers, each shifted so seams do not line up
      var layer = Math.min(T.layers - 1, Math.floor(t * T.layers * 0.999));
      var lt = (t * T.layers) - layer;                               // 0 inside .. 1 at the outer rim of this layer
      idx = Math.floor((layer + lt * 0.6) / T.layers * (pn - 1) * 0.92) + 1;
      idx = clamp(idx, 0, pn - 1);
      // creases between petals
      var cr = Math.abs(Math.sin(a2 * n / 2 + ph[layer % 4] + layer * 0.9));
      if (cr < 0.1 && t > 0.14) idx = Math.max(0, idx - 2);
      else if (cr < 0.2 && t > 0.14) idx = Math.max(0, idx - 1);
      // each layer's outer rim catches the light, its inner edge sits in shadow
      if (lt > 0.78) idx = Math.min(pn - 1, idx + 1); else if (lt < 0.16 && layer > 0) idx = Math.max(0, idx - 1);
      // light from the upper left, shade lower right
      var lit = -(v[0] * 0.7 + v[1] * 0.9);
      if (lit > 0.45) idx = Math.min(pn - 1, idx + 1); else if (lit < -0.55) idx = Math.max(0, idx - 1);
      // swirl in a peony's heart
      if (type === 'peony' && t < 0.34) { var sw = Math.sin(a2 * 3 + t * 14 + ph[2]); idx = sw > 0.2 ? 1 : 0; if (t < 0.1) idx = 0; }
      if (type !== 'peony' && t < 0.22) idx = Math.max(0, Math.min(idx, 1 + (Math.sin(a2 * 5 + ph[2]) > 0.3 ? 1 : 0)));
      // dither between bands for a hand painted look
      if (((x + y) & 1) && lt > 0.9 && idx < pn - 1) idx++;
      g.fillStyle = pal[idx]; g.fillRect(x, y, 1, 1);
    }
    // outline
    g.fillStyle = T.out;
    for (y = 0; y < size; y++) for (x = 0; x < size; x++) {
      if (isIn(x, y)) continue;
      if (isIn(x - 1, y) || isIn(x + 1, y) || isIn(x, y - 1) || isIn(x, y + 1)) g.fillRect(x, y, 1, 1);
    }
    // stamens / sparkle
    if (T.stamen && lvl > 3) { var sr = rr; for (var s = 0; s < 5; s++) { var ax = sr() * 6.28, ad = sr() * R0 * 0.16; g.fillStyle = s % 2 ? T.stamen : '#fff2b8'; g.fillRect(Math.round(cx + Math.cos(ax) * ad), Math.round(cy + Math.sin(ax) * ad * 0.9), 1, 1); } }
    if (lvl > 4) { g.fillStyle = 'rgba(255,255,255,.75)'; g.fillRect(Math.round(cx - R0 * 0.48), Math.round(cy - R0 * 0.52), 2, 1); g.fillRect(Math.round(cx - R0 * 0.55), Math.round(cy - R0 * 0.44), 1, 1); }
    return (cache[key] = c.c);
  }

  /* ---------- stems and leaves ---------- */
  function stemPts(bx, by, hx, hy, bend) {
    var pts = [], n = Math.max(8, Math.round(Math.abs(by - hy)));
    for (var i = 0; i <= n; i++) { var t = i / n; pts.push({ x: lerp(bx, hx, t) + Math.sin(t * Math.PI) * bend, y: lerp(by, hy, t) }); }
    return pts;
  }
  function drawStem(g, pts, frac, s) {
    var n = Math.floor(pts.length * clamp(frac, 0, 1)), w = Math.max(1, Math.round(s * 1.4));
    for (var i = 0; i < n; i++) {
      var p = pts[i], x = Math.round(p.x), y = Math.round(p.y);
      g.fillStyle = STEM[0]; g.fillRect(x - Math.floor(w / 2) - 1, y, w + 2, 1);
      g.fillStyle = STEM[1]; g.fillRect(x - Math.floor(w / 2), y, w, 1);
      g.fillStyle = STEM[2]; g.fillRect(x - Math.floor(w / 2), y, 1, 1);
    }
  }
  function drawLeaf(g, ox, oy, ang, len, wid, k) {
    if (k <= 0) return;
    var L = Math.max(3, Math.round(len * k)), ca = Math.cos(ang), sa = Math.sin(ang);
    for (var i = 0; i <= L; i++) {
      var t = i / L, w = Math.sin(Math.pow(t, 0.8) * Math.PI) * wid * k;
      var cx = ox + ca * i, cy = oy + sa * i;
      for (var j = -Math.ceil(w); j <= Math.ceil(w); j++) {
        if (Math.abs(j) > w) continue;
        var x = Math.round(cx - sa * j), y = Math.round(cy + ca * j), edge = Math.abs(Math.abs(j) - w) < 1;
        var side = j < 0 ? 0 : 1, col = edge ? LEAF[0] : (j === 0 ? LEAF[4] : (side ? LEAF[1] : LEAF[3]));
        if (!edge && j !== 0 && ((x + y) & 1) && Math.abs(j) < w * 0.5) col = side ? LEAF[2] : LEAF[4];
        g.fillStyle = col; g.fillRect(x, y, 1, 1);
      }
    }
  }

  /* ---------- one flower ---------- */
  // f: { type, seed, hx, hy, bx, by, bend, k }   (design coordinates; opts.s / opts.ox / opts.oy map them to pixels)
  function drawFlower(grid, f, gr, time, opts) {
    opts = opts || {};
    var g = grid.g, s = opts.s || 1, ox = opts.ox || 0, oy = opts.oy || 0, T = TYPES[f.type], seed = f.seed || 1, kk = f.k || 1;
    var sway = (opts.sway === undefined ? 1 : opts.sway) * clamp((gr - 0.9) / 0.1, 0, 1);
    var swx = Math.sin(time / 900 + seed * 1.7) * 1.4 * sway;
    var hx = (f.hx + swx) * s + ox, hy = f.hy * s + oy, bx = f.bx * s + ox, by = f.by * s + oy;
    var r = T.ry * kk * s, stemTop = hy + r * 0.62;
    var pts = stemPts(bx, by, hx, stemTop, ((f.bend || 0) + swx * 0.5) * s);
    drawStem(g, pts, gr / 0.30, s);
    var lk = clamp((gr - 0.25) / 0.25, 0, 1);
    if (lk > 0 && pts.length > 10) {
      var iA = Math.floor(pts.length * 0.38), iB = Math.floor(pts.length * 0.62), pa = pts[iA], pb = pts[iB];
      drawLeaf(g, pa.x + 1, pa.y, -0.55, 11 * kk * s, 3.0 * kk * s, ease(lk));
      drawLeaf(g, pb.x - 1, pb.y, Math.PI + 0.55, 10 * kk * s, 2.8 * kk * s, ease(clamp(lk * 1.1 - 0.1, 0, 1)));
    }
    var open = clamp((gr - 0.45) / 0.5, 0, 1);
    if (gr > 0.44) {
      var sp = headSprite(f.type, seed, r, 0.3 + open * 0.7);
      g.drawImage(sp, Math.round(hx - sp.width / 2), Math.round(hy - sp.height / 2));
    } else if (gr > 0.30) {
      var tp = pts[Math.min(pts.length - 1, Math.floor(pts.length * clamp(gr / 0.30, 0, 1)) - 1)];
      if (tp) { g.fillStyle = LEAF[3]; g.fillRect(Math.round(tp.x), Math.round(tp.y) - 1, 2, 2); g.fillStyle = LEAF[0]; g.fillRect(Math.round(tp.x), Math.round(tp.y) - 2, 2, 1); }
    }
  }

  /* ---------- paper and ribbon ---------- */
  var PAPERS = {
    cream: { name: 'Cream', main: '#F0E8D8', shade: '#CDBFA4', edge: '#FBF6EA', back: '#DCD1B9', line: '#8f8266' },
    kraft: { name: 'Kraft', main: '#C9A37A', shade: '#9C7B57', edge: '#E2C39C', back: '#B08A62', line: '#5e4630' },
    sage: { name: 'Sage', main: '#9DB9AA', shade: '#6D8E7C', edge: '#C3D8CB', back: '#82A190', line: '#3d5a4b' }
  };
  var RIBBONS = {
    burgundy: { name: 'Burgundy', main: '#713545', hi: '#9B4B61', dark: '#43202a' },
    gold: { name: 'Gold', main: '#E9C77D', hi: '#F6E3B0', dark: '#a8863c' },
    pink: { name: 'Dusty pink', main: '#E8A2B7', hi: '#F5CFDA', dark: '#b9647f' }
  };
  var BOUQ = { cols: 96, rows: 138 };                    // design space is 64 x 92 (aspect 0.696)
  var DW = 64, DH = 92;

  var SLOTS = {
    1: [[0, 30]],
    2: [[-10, 34], [10, 30]],
    3: [[-16, 38], [0, 24], [16, 38]],
    4: [[-20, 42], [-7, 26], [8, 28], [21, 44]],
    5: [[-22, 44], [-11, 28], [0, 20], [11, 30], [22, 46]],
    6: [[-24, 46], [-14, 30], [-4, 20], [6, 22], [15, 32], [24, 48]],
    7: [[-25, 48], [-16, 32], [-8, 22], [0, 16], [8, 24], [16, 34], [25, 50]]
  };
  function layoutBouquet(flowers) {
    var n = Math.min(7, flowers.length), out = [], tab = SLOTS[n] || [];
    for (var i = 0; i < n; i++) {
      var f = flowers[i], r = px.rng((f.seed || 1) * 31 + i);
      out.push({ type: f.type, seed: f.seed, hx: 32 + Math.round(tab[i][0] * 0.8), hy: tab[i][1], bx: 32 + Math.round(tab[i][0] / 7), by: 80, bend: (r() - 0.5) * 4 + tab[i][0] / 14 });
    }
    return out;
  }

  function hw(y, y0, y1, a, b) { return lerp(a, b, clamp((y - y0) / (y1 - y0), 0, 1)); }

  function paperBack(g, S, paper) {
    var pp = PAPERS[paper] || PAPERS.cream, cx = 32;
    for (var y = 42; y <= 68; y++) {
      var w = hw(y, 42, 68, 23, 15), x0 = Math.round(cx - w), x1 = Math.round(cx + w);
      for (var x = x0; x <= x1; x++) { var edge = x === x0 || x === x1; S(x, y, edge ? pp.line : (x > cx + 4 ? pp.shade : pp.back)); }
      S(x0 + 1, y, pp.edge); if (y % 5 === 0) S(x0 + 3, y, pp.main);
    }
    for (var x2 = cx - 23; x2 <= cx + 23; x2++) if ((x2 & 3) < 2 && Math.abs(x2 - cx) < 23) S(x2, 42, pp.edge);
  }

  function paperFront(g, S, paper, ribbon) {
    var pp = PAPERS[paper] || PAPERS.cream, rb = RIBBONS[ribbon] || RIBBONS.burgundy, cx = 32, top = 64, bot = 91, x, y;
    for (y = top; y <= bot; y++) {
      var w = hw(y, top, bot, 17, 2), x0 = Math.round(cx - w), x1 = Math.round(cx + w);
      for (x = x0; x <= x1; x++) {
        var edge = x === x0 || x === x1 || (y === top), c = pp.main, dx = x - cx, dy = y - top;
        if (dx > 2) c = pp.shade;
        if (Math.abs(dx - dy * 0.62) < 0.7 || Math.abs(dx + dy * 0.62) < 0.7) c = (dx < 0 ? pp.shade : pp.line);
        else if (dx < -4 && dx > -w + 3 && ((x * 3 + y * 5) % 11 === 0)) c = pp.edge;
        if (kraftSpeck(paper, x, y)) c = pp.shade;
        if (edge) c = x === x0 ? pp.edge : pp.line;
        S(x, y, c);
      }
    }
    // scalloped front rim
    for (x = cx - 17; x <= cx + 17; x++) { S(x, top - 1, (x & 3) < 2 ? pp.edge : pp.line); S(x, top, pp.edge); }
    // ribbon band
    var ry = top + 9, wr = hw(ry, top, bot, 17, 2);
    for (x = Math.round(cx - wr); x <= Math.round(cx + wr); x++) { S(x, ry - 1, rb.dark); S(x, ry, rb.main); S(x, ry + 1, (x & 1) ? rb.main : rb.hi); S(x, ry + 2, rb.main); S(x, ry + 3, rb.dark); }
    // bow: two loops, knot and tails
    function loop(lx, dir) {
      for (var j = -5; j <= 5; j++) for (var i = 0; i <= 10; i++) {
        var u = i / 10, hh = Math.sin(u * Math.PI) * 5.2 * (1 - Math.abs(j) / 7);
        if (Math.abs(j) <= hh) {
          var xx = lx + dir * i, yy = ry + 1 + j, ed = Math.abs(j) > hh - 1 || i === 0;
          S(xx, yy, ed ? rb.dark : (j < -1 ? rb.hi : rb.main));
        }
      }
    }
    loop(cx - 1, -1); loop(cx + 1, 1);
    for (var kx = -2; kx <= 2; kx++) for (var ky = -2; ky <= 3; ky++) S(cx + kx, ry + 1 + ky, (kx === -2 || kx === 2 || ky === -2 || ky === 3) ? rb.dark : (kx < 0 ? rb.hi : rb.main));
    for (var t = 0; t < 9; t++) { S(cx - 2 - (t >> 1), ry + 5 + t, rb.dark); S(cx - 1 - (t >> 1), ry + 5 + t, rb.main); S(cx - (t >> 1), ry + 5 + t, rb.hi); S(cx + 1 + (t >> 1), ry + 5 + t, rb.hi); S(cx + 2 + (t >> 1), ry + 5 + t, rb.main); S(cx + 3 + (t >> 1), ry + 5 + t, rb.dark); }
  }
  function kraftSpeck(paper, x, y) { return paper === 'kraft' && ((x * 7 + y * 13) % 17 === 0); }

  function renderBouquet(grid, cfg, time, opts) {
    opts = opts || {};
    grid.clear();
    var g = grid.g, s = Math.min(grid.cols / DW, grid.rows / DH), ox = (grid.cols - DW * s) / 2, oy = (grid.rows - DH * s) / 2;
    // paper layers are painted in design pixels, then stretched with nearest neighbour onto the grid
    function layer(fn) {
      var c = px.makeCanvas(DW, DH), cg = c.g;
      fn(cg, function (x, y, col) { if (x >= 0 && y >= 0 && x < DW && y < DH) { cg.fillStyle = col; cg.fillRect(Math.round(x), Math.round(y), 1, 1); } });
      g.drawImage(c.c, 0, 0, DW, DH, Math.round(ox), Math.round(oy), Math.round(DW * s), Math.round(DH * s));
    }
    var flowers = cfg.flowers || [], slots = opts.slots || layoutBouquet(flowers), growth = opts.growth || [];
    layer(function (cg, S) { paperBack(cg, S, cfg.paper); });
    // greenery sprays behind the flowers
    if (flowers.length) {
      var sprays = [[-0.95, 24], [0.95, 24], [-0.45, 28], [0.5, 28], [-1.35, 18], [1.35, 18]];
      sprays.forEach(function (sp) { drawLeaf(g, ox + (32 + Math.sin(sp[0]) * 8) * s, oy + 66 * s, -Math.PI / 2 + sp[0], sp[1] * s, 4.4 * s, 1); });
    }
    var order = slots.map(function (_, i) { return i; }).sort(function (a, b) { return slots[a].hy - slots[b].hy; });
    order.forEach(function (i) {
      var gr = growth[i] === undefined ? 1 : growth[i];
      drawFlower(grid, slots[i], gr, time, { sway: opts.sway, s: s, ox: ox, oy: oy });
    });
    layer(function (cg, S) { paperFront(cg, S, cfg.paper, cfg.ribbon); });
    if (opts.selected !== undefined && opts.selected >= 0 && slots[opts.selected]) {
      var sl = slots[opts.selected], rad = (TYPES[sl.type].ry + 3) * s, cx = sl.hx * s + ox, cy = sl.hy * s + oy;
      var pulse = (Math.floor(time / 300) % 2) ? P.gold : P.goldPale;
      g.fillStyle = pulse;
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) {
        var x = Math.round(cx + q[0] * rad), y = Math.round(cy + q[1] * rad);
        g.fillRect(x - (q[0] > 0 ? 3 : 0), y, 4, 1); g.fillRect(x, y - (q[1] > 0 ? 3 : 0), 1, 4);
      });
    }
    // report slots in GRID pixel coordinates for hit testing
    return slots.map(function (sl) { return { type: sl.type, hx: sl.hx * s + ox, hy: sl.hy * s + oy, r: (TYPES[sl.type].ry + 3) * s }; });
  }

  /* ---------- export as a picture ---------- */
  function exportBouquet(cfg, caption) {
    var grid = new Grid(BOUQ.cols, BOUQ.rows);
    renderBouquet(grid, cfg, 1000, { sway: 0 });
    var k = 6, pad = 14, W = (BOUQ.cols + pad * 2) * k, H = (BOUQ.rows + pad * 2 + 16) * k;
    var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    var g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
    var bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#0f1b2b'); bg.addColorStop(1, '#223a52'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.fillStyle = P.slate; g.fillRect(12, 12, W - 24, 12); g.fillRect(12, H - 24, W - 24, 12); g.fillRect(12, 12, 12, H - 24); g.fillRect(W - 24, 12, 12, H - 24);
    g.fillStyle = P.gold; g.fillRect(28, 28, W - 56, 4); g.fillRect(28, H - 32, W - 56, 4); g.fillRect(28, 28, 4, H - 56); g.fillRect(W - 32, 28, 4, H - 56);
    g.drawImage(grid.c, 0, 0, grid.cols, grid.rows, pad * k, pad * k, grid.cols * k, grid.rows * k);
    var tiny = document.createElement('canvas'); tiny.width = 140; tiny.height = 9; var tg = tiny.getContext('2d');
    px.text(tg, caption || 'DECEMBER IN NEW YORK', 70, 1, P.gold, 1, { align: 'center' });
    g.drawImage(tiny, W / 2 - 280, H - 16 * k - 40, 560, 36);
    return cv.toDataURL('image/png');
  }

  /* small public helpers used by the florist scene for buckets and vases */
  function drawStandalone(grid, f, gr, time, opts) { drawFlower(grid, f, gr, time, opts); }

  AS.Grid = Grid; AS.View = View; AS.TYPES = TYPES; AS.PAPERS = PAPERS; AS.RIBBONS = RIBBONS; AS.BOUQ = BOUQ;
  AS.drawFlower = drawFlower; AS.layoutBouquet = layoutBouquet; AS.renderBouquet = renderBouquet; AS.SLOTS = SLOTS;
  AS.exportBouquet = exportBouquet; AS.drawLeaf = drawLeaf; AS.headSprite = headSprite; AS.drawStandalone = drawStandalone; AS.pixel = true;
})(window.DNY = window.DNY || {});
