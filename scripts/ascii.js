/* ============================================================
   ascii.js — character-grid renderer + flower engine
   Everything drawn here is made of individual coloured characters:
   a Grid stores (character, colour) per cell; a View paints it.
   Flowers are generated from geometry (petal rings, ruffled edges,
   stems that grow, leaves that unfurl, heads that unfold, a gentle sway).
   No flower images are used anywhere.
   ============================================================ */
(function (DNY) {
  'use strict';
  var px = DNY.px, P = DNY.P;
  var clamp = px.clamp, lerp = px.lerp, ease = px.ease;

  /* ---------- Grid ---------- */
  function Grid(cols, rows) {
    this.cols = cols; this.rows = rows;
    this.ch = new Array(cols * rows);
    this.col = new Array(cols * rows);
    this.clear();
  }
  Grid.prototype.clear = function () {
    for (var i = 0; i < this.ch.length; i++) { this.ch[i] = null; this.col[i] = null; }
  };
  Grid.prototype.put = function (x, y, ch, col) {
    x = Math.round(x); y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.cols || y >= this.rows) return;
    var i = y * this.cols + x;
    this.ch[i] = ch; this.col[i] = col;
  };
  Grid.prototype.get = function (x, y) {
    if (x < 0 || y < 0 || x >= this.cols || y >= this.rows) return null;
    return this.ch[y * this.cols + x];
  };
  Grid.prototype.erase = function (x, y) { this.put(x, y, null, null); };

  /* ---------- View (paints a Grid to a <canvas>) ---------- */
  var FONT_STACK = 'Menlo, "SF Mono", Consolas, "Courier New", Courier, monospace';

  function View(canvas, cols, rows) {
    this.canvas = canvas; this.cols = cols; this.rows = rows;
    this.g = canvas.getContext('2d');
    this.atlas = {};
    this.cwPx = 8; this.chPx = 16;
  }
  // cssW/cssH: the box the canvas should fill (CSS pixels)
  View.prototype.resize = function (cssW, cssH, dpr) {
    dpr = dpr || window.devicePixelRatio || 1;
    var cw = Math.max(4, Math.floor(cssW * dpr / this.cols));
    var chh = Math.max(8, Math.floor(cssH * dpr / this.rows));
    // keep the 1:2 monospace aspect
    var cell = Math.min(cw, Math.floor(chh / 2));
    this.cwPx = cell; this.chPx = cell * 2;
    this.canvas.width = this.cols * this.cwPx;
    this.canvas.height = this.rows * this.chPx;
    this.canvas.style.width = (this.canvas.width / dpr) + 'px';
    this.canvas.style.height = (this.canvas.height / dpr) + 'px';
    this.atlas = {};
  };
  View.prototype.glyph = function (ch, col) {
    var key = ch + col, a = this.atlas[key];
    if (a) return a;
    var c = document.createElement('canvas');
    c.width = this.cwPx; c.height = this.chPx;
    var g = c.getContext('2d');
    // a soft tint of the character's own colour fills the cell so petals read as solid, dense shapes
    g.globalAlpha = 0.34; g.fillStyle = col; g.fillRect(0, 0, this.cwPx, this.chPx); g.globalAlpha = 1;
    g.fillStyle = col;
    g.font = 'bold ' + Math.round(this.chPx * 0.86) + 'px ' + FONT_STACK;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(ch, this.cwPx / 2, this.chPx * 0.54);
    this.atlas[key] = c;
    return c;
  };
  View.prototype.draw = function (grid) {
    var g = this.g, cw = this.cwPx, chh = this.chPx;
    g.clearRect(0, 0, this.canvas.width, this.canvas.height);
    for (var y = 0; y < grid.rows; y++) {
      for (var x = 0; x < grid.cols; x++) {
        var i = y * grid.cols + x, ch = grid.ch[i];
        if (!ch || ch === ' ') continue;
        g.drawImage(this.glyph(ch, grid.col[i]), x * cw, y * chh);
      }
    }
  };

  /* ---------- Flower geometry ---------- */
  var STEM_A = '#3F6B50', STEM_B = '#5F8E70', LEAF_D = '#2F5144', LEAF_M = '#4F7E65', LEAF_L = '#7FA88D';

  // Each type is described by ring palettes. ring 0 = centre ... 1 = rim.
  var TYPES = {
    peony: {
      label: 'Red peony', ry: 4.9, rx: 2.0, edge: 'soft',
      rings: [
        { to: 0.16, col: '#2E0912', chars: '@#8' },
        { to: 0.36, col: '#5E1827', chars: '%&8@' },
        { to: 0.58, col: '#8A2336', chars: '0Oo@' },
        { to: 0.78, col: '#A92C40', chars: 'OoC(' },
        { to: 0.92, col: '#C53F54', chars: 'cogO' },
        { to: 1.01, col: '#DB6073', chars: 'cuo(' }
      ],
      line: '#4A1220', hi: '#E88A97', stamen: P.gold, petals: 6.0
    },
    carnW: {
      label: 'White carnation', ry: 3.9, rx: 2.0, edge: 'frill',
      rings: [
        { to: 0.20, col: '#BDB097', chars: '@%#' },
        { to: 0.45, col: '#D8CDB5', chars: '&8wm' },
        { to: 0.70, col: '#E8DFC9', chars: 'wmWv' },
        { to: 0.88, col: '#F0E8D8', chars: 'vwVm' },
        { to: 1.01, col: '#FBF6EA', chars: 'vwm^' }
      ],
      line: '#A89B80', hi: '#FFFFFF', stamen: null, petals: 13
    },
    carnP: {
      label: 'Blush carnation', ry: 3.9, rx: 2.0, edge: 'frill',
      rings: [
        { to: 0.20, col: '#B9647F', chars: '@%#' },
        { to: 0.45, col: '#D4809A', chars: '&8wm' },
        { to: 0.70, col: '#E8A2B7', chars: 'wmWv' },
        { to: 0.88, col: '#EFB8C7', chars: 'vwVm' },
        { to: 1.01, col: '#F7D4DE', chars: 'vwm^' }
      ],
      line: '#B9647F', hi: '#FFE9EF', stamen: null, petals: 13
    }
  };

  var headCache = {};
  // Builds (and caches) the list of cells for a head at a given openness.
  function headCells(type, seed, openLevel, k0) {
    k0 = k0 || 1;
    var key = type + '|' + seed + '|' + openLevel + '|' + k0;
    if (headCache[key]) return headCache[key];
    var T = TYPES[type], cells = [], open = openLevel / 20;
    var r = px.rng(seed * 7919 + 13);
    var phase = r() * 6.28, phase2 = r() * 6.28;

    if (open < 0.34) {
      // closed bud: small teardrop with sepals
      var bh = Math.max(1, Math.round((1 + open * 12) * k0 * 0.8)), bw = Math.round(bh * 1.4) + 1;
      for (var by = -bh; by <= 1; by++) {
        var span = by <= 0 ? Math.round(bw * Math.sqrt(1 - (by * by) / (bh * bh + 0.01))) : Math.max(0, bw - 1);
        for (var bx = -span; bx <= span; bx++) {
          var ring = T.rings[Math.min(T.rings.length - 1, 2 + (Math.abs(bx) > span - 1 ? 1 : 0))];
          var chb = bx === -span ? '(' : (bx === span ? ')' : (by === -bh ? '^' : ring.chars[(bx + by + 8) % ring.chars.length]));
          cells.push([bx, by, chb, ring.col]);
        }
      }
      for (var sx = -2; sx <= 2; sx++) cells.push([sx, 2, Math.abs(sx) === 2 ? (sx < 0 ? '\\' : '/') : 'V', LEAF_M]);
      headCache[key] = cells;
      return cells;
    }

    var k = (open - 0.34) / 0.66;                       // 0..1 unfolding
    var rx = T.ry * T.rx * k0 * (0.45 + 0.55 * ease(k)), ry = T.ry * k0 * (0.45 + 0.55 * ease(k));
    var lim = 0.55 + 0.45 * ease(k);                    // petals reach outward as it opens
    var xr = Math.ceil(rx + 2), yr = Math.ceil(ry + 2);
    for (var y = -yr; y <= yr; y++) {
      for (var x = -xr; x <= xr; x++) {
        var nx = x / rx, ny = y / ry, d = Math.sqrt(nx * nx + ny * ny);
        var a = Math.atan2(ny, nx);
        var edge;
        if (T.edge === 'frill') edge = 1 + 0.12 * Math.sin(a * T.petals + phase) + 0.05 * Math.sin(a * 5 + phase2);
        else edge = 1 + 0.07 * Math.sin(a * 5 + phase) + 0.03 * Math.sin(a * 9 + phase2);
        var rr = d / edge;
        if (rr > lim) continue;
        var rel = rr / lim;
        var ring = T.rings[T.rings.length - 1];
        for (var q = 0; q < T.rings.length; q++) { if (rel <= T.rings[q].to) { ring = T.rings[q]; break; } }
        // petal separation lines & ruffles
        var wave = Math.sin(a * T.petals + rel * 8 + phase);
        var ch, col = ring.col;
        var ci = (Math.abs(x * 3 + y * 5 + seed)) % ring.chars.length;
        ch = ring.chars[ci];
        if (wave > 0.82 && rel > 0.2) {
          col = T.line;
          ch = Math.abs(nx) > Math.abs(ny) * 1.6 ? '-' : (nx * ny > 0 ? '\\' : '/');
        } else if (rel > 0.88) {
          // rim: directional petal edge characters
          if (T.edge === 'frill') ch = ((x + y + seed) & 1) ? 'v' : 'w';
          else if (Math.abs(nx) > Math.abs(ny)) ch = nx < 0 ? '(' : ')';
          else ch = ny < 0 ? 'n' : 'u';
        }
        // light from the upper left
        var shade = (-nx * 0.35 - ny * 0.65);
        if (shade > 0.45 && wave <= 0.82) col = T.hi;
        if (rel < 0.1 && T.stamen && ((x * 7 + y * 3 + seed) % 3 === 0)) { col = T.stamen; ch = '*'; }
        cells.push([x, y, ch, col]);
      }
    }
    // calyx / sepals below the head
    var by2 = Math.round(ry * lim) + 1;
    cells.push([-1, by2, '\\', LEAF_M]); cells.push([0, by2, 'V', LEAF_D]); cells.push([1, by2, '/', LEAF_M]);
    headCache[key] = cells;
    return cells;
  }

  function headRadius(type) { return TYPES[type].ry; }

  /* stem as a quadratic curve from base (bx,by) up to the head anchor (hx,hy) */
  function stemPoints(bx, by, hx, hy, bend) {
    var cx = (bx + hx) / 2 + bend, cy = (by + hy) / 2 + 2;
    var n = Math.max(10, Math.round(Math.abs(by - hy) * 2.4)), pts = [], lx = null, ly = null;
    for (var i = 0; i <= n; i++) {
      var t = i / n, u = 1 - t;
      var x = u * u * bx + 2 * u * t * cx + t * t * hx;
      var y = u * u * by + 2 * u * t * cy + t * t * hy;
      var rx = Math.round(x), ry = Math.round(y);
      if (rx === lx && ry === ly) continue;
      pts.push({ x: rx, y: ry, t: t, fx: x, fy: y });
      lx = rx; ly = ry;
    }
    return pts;
  }

  function drawStem(grid, pts, frac, seed) {
    var upto = Math.floor(pts.length * clamp(frac, 0, 1));
    for (var i = 0; i < upto; i++) {
      var p = pts[i], q = pts[i + 1] || pts[i], dx = q.x - p.x;
      var ch = dx === 0 ? '|' : (dx > 0 ? '/' : '\\');
      // we walk from base to head: moving right while going up => '/'
      grid.put(p.x, p.y, ch, ((i + seed) % 5 === 0) ? STEM_B : STEM_A);
    }
  }

  // leaf in "visual" coordinates (1 unit = one row; x counts double)
  function drawLeaf(grid, ox, oy, ang, len, wid, k, col1, col2) {
    if (k <= 0.02) return;
    var L = len * k, W = wid * k;
    var ca = Math.cos(ang), sa = Math.sin(ang);
    var span = Math.ceil(L * 2 + 2);
    for (var y = -Math.ceil(L) - 1; y <= Math.ceil(L) + 1; y++) {
      for (var x = -span; x <= span; x++) {
        var vx = x / 2, vy = y;
        var u = vx * ca + vy * sa, v = -vx * sa + vy * ca;
        if (u < 0 || u > L) continue;
        var half = (W / 2) * Math.sin(Math.PI * u / L) + 0.15;
        if (Math.abs(v) > half) continue;
        var vein = Math.abs(v) < 0.28;
        var ch;
        if (vein) {
          var deg = ((ang * 180 / Math.PI) % 180 + 180) % 180;
          ch = deg < 22 || deg > 158 ? '-' : (deg < 68 ? '\\' : (deg < 112 ? '|' : '/'));
          grid.put(ox + x, oy + y, ch, col2);
        } else {
          ch = (v > 0) ? '"' : ';';
          if (Math.abs(v) > half * 0.7) ch = ':';
          grid.put(ox + x, oy + y, ch, (u / L > 0.55) ? col1 : LEAF_D);
        }
      }
    }
  }

  /* ---------- Single flower: staged growth ----------
     g is overall growth 0..1:
       0.00-0.30 stem grows    0.25-0.50 leaves emerge
       0.45-0.70 head forms    0.65-0.95 petals unfold    >0.95 sway
     opts.sway: cells of horizontal drift at the head (time driven)         */
  function drawFlower(grid, f, g, time, opts) {
    opts = opts || {};
    var seed = f.seed || 1, T = TYPES[f.type], sz = f.size || 1;
    var sway = (opts.sway === undefined ? 1 : opts.sway) * clamp((g - 0.9) / 0.1, 0, 1);
    var swx = Math.sin(time / 900 + seed * 1.7) * 1.15 * sway;
    var hx = f.hx + Math.round(swx), hy = f.hy;
    var bend = f.bend || 0;
    var kk = f.k || 1;
    var stemTop = hy + Math.round(T.ry * kk * 0.72) + 1;
    var pts = stemPoints(f.bx, f.by, hx, stemTop, bend + swx * 0.6);

    drawStem(grid, pts, g / 0.30, seed);

    // leaves along the stem
    var lk = clamp((g - 0.25) / 0.25, 0, 1);
    if (lk > 0 && pts.length > 10) {
      var iA = Math.floor(pts.length * 0.32), iB = Math.floor(pts.length * 0.55);
      var pa = pts[iA], pb = pts[iB];
      drawLeaf(grid, pa.x + 1, pa.y, -0.7, 5.5 * kk, 2.0 * kk, ease(lk), LEAF_M, LEAF_L);
      drawLeaf(grid, pb.x - 1, pb.y, Math.PI + 0.7, 5.0 * kk, 1.9 * kk, ease(clamp(lk * 1.1 - 0.1, 0, 1)), LEAF_M, LEAF_L);
    }

    // head
    var open = clamp((g - 0.45) / 0.5, 0, 1);
    if (g > 0.44) {
      var lvl = Math.round(open * 20);
      if (g > 0.44 && lvl < 1) lvl = 1;
      var cells = headCells(f.type, seed, lvl, kk);
      for (var i = 0; i < cells.length; i++) {
        var c = cells[i];
        grid.put(hx + c[0], hy + c[1], c[2], c[3]);
      }
    } else if (g > 0.30) {
      // tiny tip shoot at the end of the stem
      var tp = pts[Math.min(pts.length - 1, Math.floor(pts.length * clamp(g / 0.30, 0, 1)) - 1)];
      if (tp) grid.put(tp.x, tp.y - 1, '.', LEAF_L);
    }
  }

  /* ---------- Bouquet ---------- */
  var PAPERS = {
    cream: { name: 'Cream', main: '#F0E8D8', shade: '#CDBFA4', edge: '#FBF6EA', back: '#DCD1B9' },
    kraft: { name: 'Kraft', main: '#C9A37A', shade: '#9C7B57', edge: '#E2C39C', back: '#B08A62' },
    sage:  { name: 'Sage',  main: '#9DB9AA', shade: '#6D8E7C', edge: '#C3D8CB', back: '#82A190' }
  };
  var RIBBONS = {
    burgundy: { name: 'Burgundy', main: '#713545', hi: '#9B4B61' },
    gold:     { name: 'Gold',     main: '#E9C77D', hi: '#F6E3B0' },
    pink:     { name: 'Dusty pink', main: '#E8A2B7', hi: '#F5CFDA' }
  };

  var BOUQ = { cols: 64, rows: 46 };

  // Dome-shaped slots (dx from centre, head row). Flowers fill them left to right,
  // so swapping two neighbours in the array rearranges the bouquet.
  var SLOTS = {
    1: [[0, 15]],
    2: [[-9, 17], [9, 15]],
    3: [[-14, 19], [0, 12], [14, 19]],
    4: [[-19, 21], [-6, 13], [8, 14], [20, 22]],
    5: [[-22, 22], [-11, 14], [0, 10], [11, 15], [22, 23]],
    6: [[-24, 23], [-14, 15], [-4, 10], [6, 11], [15, 16], [24, 24]],
    7: [[-25, 24], [-16, 16], [-8, 11], [0, 8], [8, 12], [16, 17], [25, 25]]
  };
  function layoutBouquet(flowers) {
    var n = Math.min(7, flowers.length), out = [], tab = SLOTS[n] || [];
    for (var i = 0; i < n; i++) {
      var f = flowers[i], r = px.rng((f.seed || 1) * 31 + i);
      out.push({ type: f.type, seed: f.seed, hx: 32 + tab[i][0], hy: tab[i][1], bx: 32 + Math.round(tab[i][0] / 6), by: 39, bend: (r() - 0.5) * 3 + tab[i][0] / 24 });
    }
    return out;
  }

  function paperHalfWidth(y, top, bottom, wTop, wBot) {
    var t = clamp((y - top) / (bottom - top), 0, 1);
    return lerp(wTop, wBot, t);
  }

  // back paper flares up behind the flowers
  function drawPaperBack(grid, paper) {
    var pp = PAPERS[paper] || PAPERS.cream, cx = 32;
    for (var y = 20; y <= 33; y++) {
      var hw = paperHalfWidth(y, 20, 33, 22, 14);
      var x0 = Math.round(cx - hw), x1 = Math.round(cx + hw);
      grid.put(x0, y, '/', pp.edge); grid.put(x1, y, '\\', pp.edge);
      grid.put(x0 + 1, y, ':', pp.back); grid.put(x1 - 1, y, ':', pp.back);
      if (y > 21) { grid.put(x0 + 2, y, '.', pp.back); grid.put(x1 - 2, y, '.', pp.back); }
    }
  }

  function drawPaperFront(grid, paper, ribbon) {
    var pp = PAPERS[paper] || PAPERS.cream, rb = RIBBONS[ribbon] || RIBBONS.burgundy, cx = 32;
    var top = 32, bottom = 45, y, x;
    // scalloped rim
    for (x = cx - 15; x <= cx + 15; x++) {
      var hw0 = 15;
      if (Math.abs(x - cx) <= hw0) grid.put(x, top, ((x & 1) ? '^' : 'v'), pp.edge);
    }
    for (y = top + 1; y <= bottom; y++) {
      var hw = paperHalfWidth(y, top, bottom, 15, 2);
      var x0 = Math.round(cx - hw), x1 = Math.round(cx + hw);
      grid.put(x0, y, '/', pp.edge); grid.put(x1, y, '\\', pp.edge);
      for (x = x0 + 1; x < x1; x++) {
        var fold = Math.abs((x - cx) - (y - top) * 0.55) < 0.6 || Math.abs((x - cx) + (y - top) * 0.55) < 0.6;
        var ch, col;
        if (fold) { ch = (x - cx) < 0 ? '\\' : '/'; col = pp.shade; }
        else if (((x * 3 + y * 5) % 7) === 0) { ch = '.'; col = pp.edge; }
        else { ch = ((x + y) & 1) ? ':' : ' '; col = ((x - cx) > 0) ? pp.shade : pp.main; if (ch === ' ') { ch = '.'; col = pp.main; } }
        grid.put(x, y, ch, col);
      }
    }
    // ribbon band across the paper
    var ry = top + 4, hwr = paperHalfWidth(ry, top, bottom, 15, 2);
    for (x = Math.round(cx - hwr); x <= Math.round(cx + hwr); x++) {
      grid.put(x, ry, '=', rb.main);
      grid.put(x, ry + 1, '=', (x & 1) ? rb.main : rb.hi);
    }
    // bow
    var bow = [
      '   .-~~-.   .-~~-.   ',
      '  (  @@@\\ /@@@  )  ',
      '   `-~~-<#>-~~-\'   ',
      '        / | \\        ',
      '       /  |  \\       '
    ];
    var b0x = cx - 10, b0y = ry - 1;
    for (var j = 0; j < bow.length; j++) {
      for (var i = 0; i < bow[j].length; i++) {
        var chh = bow[j][i];
        if (chh === ' ') continue;
        var cc = (chh === '#' || chh === '<' || chh === '>') ? rb.hi : ((chh === '@') ? rb.main : rb.main);
        grid.put(b0x + i, b0y + j, chh, cc);
      }
    }
  }

  function renderBouquet(grid, cfg, time, opts) {
    opts = opts || {};
    grid.clear();
    var flowers = cfg.flowers || [], slots = opts.slots || layoutBouquet(flowers);
    var growth = opts.growth || [];
    drawPaperBack(grid, cfg.paper);
    // greenery behind the flowers
    var gk = opts.greenery === undefined ? 1 : opts.greenery;
    if (flowers.length) {
      var sprays = [[-0.95, 11], [0.95, 11], [-0.45, 13], [0.5, 13], [-1.35, 8], [1.35, 8]];
      for (var s = 0; s < sprays.length; s++) {
        var ang = sprays[s][0];
        drawLeaf(grid, 32 + Math.round(Math.sin(ang) * 6), 31, -Math.PI / 2 + ang, sprays[s][1], 3.2, ease(gk), LEAF_M, LEAF_L);
      }
    }
    // draw higher heads first so lower ones overlap them
    var order = slots.map(function (_, i) { return i; }).sort(function (a, b) { return slots[a].hy - slots[b].hy; });
    for (var o = 0; o < order.length; o++) {
      var i = order[o];
      var g = growth[i] === undefined ? 1 : growth[i];
      drawFlower(grid, slots[i], g, time, { sway: opts.sway });
    }
    drawPaperFront(grid, cfg.paper, cfg.ribbon);
    if (opts.selected !== undefined && opts.selected >= 0 && slots[opts.selected]) {
      var sl = slots[opts.selected], rr = Math.ceil(headRadius(sl.type) * 2.0) + 2, ryy = Math.ceil(headRadius(sl.type)) + 2;
      var pulse = (Math.floor(time / 300) % 2) ? P.gold : P.goldPale;
      var corners = [[-1, -1, '+'], [1, -1, '+'], [-1, 1, '+'], [1, 1, '+']];
      for (var c = 0; c < 4; c++) grid.put(sl.hx + corners[c][0] * rr, sl.hy + corners[c][1] * ryy, corners[c][2], pulse);
    }
    return slots;
  }

  /* Export the bouquet as a PNG data URL (big, crisp, on the night-blue background) */
  function exportBouquet(cfg, caption) {
    var grid = new Grid(BOUQ.cols, BOUQ.rows);
    renderBouquet(grid, cfg, 1000, { sway: 0 });
    var pad = 3, cw = 16, chh = 32;
    var W = (BOUQ.cols + pad * 2) * cw, H = (BOUQ.rows + pad * 2 + 4) * chh;
    var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    var g = cv.getContext('2d');
    g.fillStyle = P.midnight; g.fillRect(0, 0, W, H);
    // pixel frame
    g.fillStyle = P.slate; g.fillRect(12, 12, W - 24, 12); g.fillRect(12, H - 24, W - 24, 12); g.fillRect(12, 12, 12, H - 24); g.fillRect(W - 24, 12, 12, H - 24);
    g.fillStyle = P.gold; g.fillRect(28, 28, W - 56, 4); g.fillRect(28, H - 32, W - 56, 4); g.fillRect(28, 28, 4, H - 56); g.fillRect(W - 32, 28, 4, H - 56);
    var vcv = document.createElement('canvas'); vcv.width = BOUQ.cols * cw; vcv.height = BOUQ.rows * chh;
    var v = new View(vcv, BOUQ.cols, BOUQ.rows); v.cwPx = cw; v.chPx = chh;
    v.draw(grid);
    g.drawImage(vcv, pad * cw, pad * chh);
    g.imageSmoothingEnabled = false;
    var tiny = document.createElement('canvas'); tiny.width = 130; tiny.height = 7;
    var tg = tiny.getContext('2d'); px.text(tg, caption || 'DECEMBER IN NEW YORK', 65, 1, P.gold, 1, { align: 'center' });
    g.drawImage(tiny, W / 2 - 260, H - chh * 4.3, 520, 28);
    return cv.toDataURL('image/png');
  }

  DNY.Ascii = {
    Grid: Grid, View: View, TYPES: TYPES, PAPERS: PAPERS, RIBBONS: RIBBONS, BOUQ: BOUQ,
    drawFlower: drawFlower, headCells: headCells, layoutBouquet: layoutBouquet,
    renderBouquet: renderBouquet, SLOTS: SLOTS, exportBouquet: exportBouquet, drawLeaf: drawLeaf, FONT_STACK: FONT_STACK
  };
})(window.DNY = window.DNY || {});
