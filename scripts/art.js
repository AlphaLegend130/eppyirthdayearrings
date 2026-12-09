/* ============================================================
   art.js — shared procedural pixel-art pieces
   buildings, skylines, windows, neon, taxis, lamps, awnings,
   string lights, wooden panelling. Everything is drawn from code
   with a seeded random so layouts are stable between frames/resizes.
   ============================================================ */
(function (DNY) {
  'use strict';
  var px = DNY.px, P = DNY.P, R = px.R, PX = px.PX, rng = px.rng, mix = px.mix;

  var A = {};

  /* ---------- a lit window grid ---------- */
  A.windows = function (g, x, y, w, h, o) {
    o = o || {};
    var r = rng(o.seed || 1), cw = o.cw || 6, ch = o.ch || 7, ww = o.ww || 3, wh = o.wh || 4;
    var lit = o.lit === undefined ? 0.4 : o.lit;
    var onCols = o.on || [P.gold, P.goldPale, '#F2B66B', P.pink, '#F7E6B8'];
    var off = o.off || P.slate2;
    var padX = Math.floor((w - Math.floor(w / cw) * cw) / 2) + Math.floor((cw - ww) / 2);
    for (var yy = y + (o.top || 4); yy + wh <= y + h - (o.bottom || 2); yy += ch) {
      for (var xx = x + padX; xx + ww <= x + w - 2; xx += cw) {
        var on = r() < lit;
        if (on) {
          var col = onCols[Math.floor(r() * onCols.length)];
          R(g, xx, yy, ww, wh, col);
          if (r() < 0.25) R(g, xx, yy + wh - 1, ww, 1, mix(col, '#000000', 0.25)); // a sill shadow / curtain
        } else {
          R(g, xx, yy, ww, wh, off);
          if (r() < 0.3) PX(g, xx, yy, o.glint || P.slate3);
        }
      }
    }
  };

  /* ---------- a single building ---------- */
  // o: body, edge, shade, seed, lit, roof, fireEscape, brick, cornice, setback
  A.building = function (g, x, baseY, w, h, o) {
    o = o || {};
    var top = baseY - h, body = o.body || P.slate2, edge = o.edge || P.slate3, shade = o.shade || P.ink;
    var r = rng((o.seed || 1) * 977);
    R(g, x, top, w, h, body);
    // brick / texture banding
    if (o.brick) {
      g.save(); g.globalAlpha = 0.18; g.fillStyle = P.ink;
      for (var by = top + 2; by < baseY; by += 4) g.fillRect(x, by, w, 1);
      g.restore();
    }
    // lit left edge, shadowed right edge
    R(g, x, top, 1, h, edge); R(g, x + w - 2, top, 2, h, shade);
    // setback tier on top
    if (o.setback) {
      var sw = Math.floor(w * 0.6), sx = x + Math.floor((w - sw) / 2), sh = o.setback;
      R(g, sx, top - sh, sw, sh, body); R(g, sx, top - sh, 1, sh, edge); R(g, sx + sw - 2, top - sh, 2, sh, shade);
      A.windows(g, sx, top - sh, sw, sh, { seed: (o.seed || 1) + 5, lit: o.lit, on: o.on, off: o.off });
      top -= sh;
    }
    // roof detail
    var roof = o.roof || ['flat', 'tank', 'antenna', 'cornice'][Math.floor(r() * 4)];
    if (roof === 'cornice' || o.cornice) { R(g, x - 1, top - 2, w + 2, 2, edge); R(g, x - 1, top, w + 2, 1, shade); }
    if (roof === 'tank') {
      var tx = x + 3 + Math.floor(r() * Math.max(1, w - 14));
      R(g, tx, top - 8, 9, 7, P.woodDark); R(g, tx, top - 8, 9, 1, P.wood); R(g, tx + 1, top - 1, 1, 3, shade); R(g, tx + 7, top - 1, 1, 3, shade);
      R(g, tx + 3, top - 10, 3, 2, P.woodDark);
    }
    if (roof === 'antenna') {
      var ax = x + Math.floor(w / 2);
      R(g, ax, top - 14, 1, 14, shade); R(g, ax - 2, top - 10, 5, 1, shade); R(g, ax - 1, top - 6, 3, 1, shade);
      if (o.blink !== false) A.blinkers = A.blinkers || [], A.blinkers.push([ax, top - 15]);
    }
    if (roof === 'spire') {
      var sx2 = x + Math.floor(w / 2) - 1;
      R(g, sx2 - 3, top - 4, 7, 4, edge); R(g, sx2 - 1, top - 9, 3, 5, edge); R(g, sx2, top - 16, 1, 7, shade);
    }
    // windows
    A.windows(g, x, top, w, baseY - top - (o.groundBand || 0), { seed: (o.seed || 1), lit: o.lit, on: o.on, off: o.off, top: 4, bottom: o.windowBottom === undefined ? 3 : o.windowBottom });
    // fire escape
    if (o.fireEscape) {
      var fx = x + Math.floor(w * 0.55), fw = 11, step = 14;
      for (var fy = top + 12; fy < baseY - 16; fy += step) {
        R(g, fx, fy, fw, 1, shade); R(g, fx, fy - 2, 1, 2, shade); R(g, fx + fw - 1, fy - 2, 1, 2, shade);
        for (var k = 0; k < fw; k += 3) PX(g, fx + k, fy + 1, shade);
        line(g, fx + 1, fy + 1, fx + fw - 3, fy + step - 1, shade);
      }
    }
    return top;
  };
  function line(g, x0, y0, x1, y1, c) { px.line(g, x0, y0, x1, y1, c); }

  /* ---------- skyline strip (far layers) ---------- */
  A.skyline = function (g, W, baseY, o) {
    o = o || {};
    var r = rng(o.seed || 7), x = o.x0 === undefined ? -4 : o.x0;
    while (x < W + 4) {
      var w = Math.round((o.minW || 14) + r() * (o.varW || 18));
      var h = Math.round((o.minH || 30) + r() * (o.varH || 50));
      A.building(g, x, baseY, w, h, {
        body: o.body, edge: o.edge, shade: o.shade, seed: Math.floor(r() * 9999), lit: o.lit === undefined ? 0.18 : o.lit,
        on: o.on, off: o.off, roof: r() < 0.35 ? 'spire' : (r() < 0.5 ? 'antenna' : 'flat'), blink: o.blink, setback: r() < 0.3 ? 8 + Math.floor(r() * 8) : 0
      });
      x += w - (o.overlap === undefined ? 1 : o.overlap);
    }
  };

  /* ---------- neon sign (returns an object so scenes can flicker it) ---------- */
  A.neonBox = function (g, x, y, w, h, col, txt, on, tScale) {
    var c = on ? col : px.mix(col, P.ink, 0.72);
    R(g, x - 1, y - 1, w + 2, h + 2, P.ink);
    R(g, x, y, w, h, P.navy);
    // tube border
    R(g, x + 1, y + 1, w - 2, 1, c); R(g, x + 1, y + h - 2, w - 2, 1, c); R(g, x + 1, y + 1, 1, h - 2, c); R(g, x + w - 2, y + 1, 1, h - 2, c);
    if (txt) px.text(g, txt, x + Math.floor(w / 2), y + Math.floor((h - 5 * (tScale || 1)) / 2), on ? '#FFF6E0' : c, tScale || 1, { align: 'center' });
    if (on) { g.save(); g.globalAlpha = 0.16; R(g, x - 3, y - 3, w + 6, h + 6, col); g.restore(); }
  };

  A.awning = function (g, x, y, w, h, c1, c2) {
    var stripe = 5;
    for (var i = 0; i < w; i += stripe) R(g, x + i, y, Math.min(stripe, w - i), h, ((i / stripe) & 1) ? c2 : c1);
    // scalloped bottom
    for (var j = 0; j < w; j += stripe) {
      var c = ((j / stripe) & 1) ? c2 : c1;
      R(g, x + j + 1, y + h, Math.min(stripe, w - j) - 2, 1, c);
    }
    R(g, x, y, w, 1, px.mix(c1, '#FFFFFF', 0.25));
    g.save(); g.globalAlpha = 0.3; R(g, x, y + h + 1, w, 2, P.ink); g.restore();
  };

  /* ---------- taxi (side view, facing right) ---------- */
  A.taxi = function (g, x, y, dir, t, o) {
    o = o || {};
    // x,y = left-bottom corner. size 34 x 14
    var body = P.taxi, dark = P.taxiDark, lit = !!o.lights;
    var f = dir >= 0;
    function X(dx, w) { return f ? x + dx : x + 34 - dx - w; }
    // wheels + shadow
    R(g, x + 2, y + 1, 31, 1, 'rgba(0,0,0,0.35)');
    // lower body
    R(g, X(1, 32), y - 6, 32, 5, body);
    R(g, X(1, 32), y - 2, 32, 1, dark);
    // cabin
    R(g, X(8, 17), y - 11, 17, 5, body);
    R(g, X(9, 6), y - 10, 6, 4, '#2A4157'); R(g, X(16, 7), y - 10, 7, 4, '#2A4157');
    PX(g, X(9, 1), y - 10, '#4E7391');
    // taxi light
    R(g, X(14, 5), y - 13, 5, 2, P.cream);
    // wheels
    R(g, X(5, 6), y - 3, 6, 4, P.ink); R(g, X(22, 6), y - 3, 6, 4, P.ink);
    R(g, X(7, 2), y - 1, 2, 2, '#555E66'); R(g, X(24, 2), y - 1, 2, 2, '#555E66');
    // checker stripe
    for (var i = 0; i < 32; i += 3) PX(g, X(1 + i, 1), y - 4, (i / 3) & 1 ? P.ink : body);
    // headlight / taillight
    var hx = f ? x + 32 : x + 1, tx = f ? x + 1 : x + 32;
    R(g, hx, y - 5, 2, 2, lit ? '#FFF4C8' : '#C9C09A');
    R(g, tx, y - 5, 2, 2, '#C9344B');
    if (lit) {
      g.save(); g.globalAlpha = 0.16;
      var bx = f ? hx + 2 : hx - 26;
      R(g, bx, y - 5, 26, 3, '#FFF1B0'); R(g, bx + (f ? 6 : 0), y - 7, 20, 7, '#FFF1B0');
      g.globalAlpha = 0.28; R(g, f ? tx - 4 : tx + 2, y - 5, 4, 2, '#FF5A73');
      g.restore();
    }
  };

  /* ---------- lamp post ---------- */
  A.lamp = function (g, x, baseY, h, on) {
    R(g, x, baseY - h, 2, h, P.ink); R(g, x - 1, baseY - 3, 4, 3, P.ink); R(g, x - 3, baseY - h - 1, 6, 2, P.ink);
    R(g, x - 3, baseY - h + 1, 6, 3, on ? '#FFE7A5' : P.slate3);
    if (on) DNY.FX.glow(g, x, baseY - h + 3, 14, '#FFD98A', 0.1);
  };

  /* ---------- string of lights between two points (catenary) ---------- */
  A.stringLights = function (g, x0, y0, x1, y1, sag, t, cols, seed) {
    cols = cols || [P.pink, P.gold, P.sage, P.cream];
    var n = Math.max(6, Math.round(Math.abs(x1 - x0) / 7)), r = rng(seed || 3);
    var lx = x0, ly = y0;
    for (var i = 1; i <= n; i++) {
      var k = i / n, x = x0 + (x1 - x0) * k, y = y0 + (y1 - y0) * k + Math.sin(k * Math.PI) * sag;
      px.line(g, lx, ly, x, y, '#2A3340');
      lx = x; ly = y;
      if (i < n) {
        var on = ((Math.floor(t * 2.2 + i * 0.7) + i) % 3) !== 0;
        var c = cols[(i + Math.floor(r() * 3)) % cols.length];
        R(g, x, y + 1, 1, 1, P.ink);
        R(g, x - 0, y + 2, 2, 2, on ? c : px.mix(c, P.ink, 0.6));
        if (on) { g.save(); g.globalAlpha = 0.2; R(g, x - 1, y + 1, 4, 4, c); g.restore(); }
      }
    }
  };

  /* ---------- wreath ---------- */
  A.wreath = function (g, cx, cy, r, t) {
    var rr = rng(cx * 13 + cy);
    for (var a = 0; a < 6.28; a += 0.22) {
      var x = Math.round(cx + Math.cos(a) * r), y = Math.round(cy + Math.sin(a) * r);
      R(g, x, y, 2, 2, ((x + y) & 1) ? '#35574A' : '#4F7E65');
    }
    for (a = 0.3; a < 6.28; a += 1.3) PX(g, Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r), P.red);
    R(g, cx - 2, cy + r - 1, 5, 2, P.burgundy); PX(g, cx, cy + r + 1, P.burgundy);
  };

  /* ---------- wood panelling ---------- */
  A.wood = function (g, x, y, w, h, o) {
    o = o || {};
    var base = o.base || P.wood, dark = o.dark || P.woodDark, light = o.light || P.woodLight, pw = o.plank || 9, r = rng(o.seed || 2);
    R(g, x, y, w, h, base);
    for (var i = 0; i < w; i += pw) {
      R(g, x + i, y, 1, h, dark);
      var gy = y + Math.floor(r() * h);
      PX(g, x + i + 3, gy, dark); PX(g, x + i + 4, gy + 1, dark);
      R(g, x + i + 1, y, 1, h, light);
    }
  };

  A.horizontalPlanks = function (g, x, y, w, h, o) {
    o = o || {};
    var base = o.base || P.wood, dark = o.dark || P.woodDark, light = o.light || P.woodLight, ph = o.plank || 6, r = rng(o.seed || 9);
    R(g, x, y, w, h, base);
    for (var j = 0; j < h; j += ph) {
      R(g, x, y + j, w, 1, dark);
      if (j + 1 < h) R(g, x, y + j + 1, w, 1, light);
      var ox = Math.floor(r() * w);
      R(g, x + ox, y + j + 2, 1, ph - 2, dark);
    }
  };

  /* ---------- pendant lamp ---------- */
  A.pendant = function (g, x, topY, len, size, on, col) {
    col = col || '#FFD98A';
    R(g, x, topY, 1, len, P.ink);
    R(g, x - size, topY + len, size * 2 + 1, 1, P.ink);
    R(g, x - size + 1, topY + len + 1, size * 2 - 1, 2, on ? col : P.slate3);
    R(g, x - size + 2, topY + len + 3, size * 2 - 3, 1, on ? '#FFF6D8' : P.slate3);
    if (on) {
      g.save(); g.globalAlpha = 0.09; R(g, x - size * 3, topY + len + 3, size * 6 + 1, size * 4, col); g.globalAlpha = 0.07; R(g, x - size * 2, topY + len + 3, size * 4 + 1, size * 6, col); g.restore();
    }
  };

  /* ---------- rain-streaked window (for the interiors) ---------- */
  A.rainWindow = function (g, x, y, w, h, t, o) {
    o = o || {};
    R(g, x - 2, y - 2, w + 4, h + 4, P.ink);
    ditherGradientSafe(g, x, y, w, h, '#0F1826', '#243C55');
    // distant city bokeh
    var r = rng((o.seed || 5) * 31), cols = ['#F2B66B', P.pink, '#FFF1B0', '#E87A8E', P.sage];
    for (var i = 0; i < Math.floor(w / 4); i++) {
      var bx = x + 2 + Math.floor(r() * (w - 4)), by = y + Math.floor(h * 0.45 + r() * h * 0.5);
      var c = cols[Math.floor(r() * cols.length)];
      g.save(); g.globalAlpha = 0.5 + 0.2 * Math.sin(t * 1.3 + i); R(g, bx, by, 2, 2, c); g.globalAlpha = 0.18; R(g, bx - 1, by - 1, 4, 4, c); g.restore();
    }
    // drops running down the glass
    var n = Math.floor(w / 5);
    for (var d = 0; d < n; d++) {
      var dx = x + 2 + Math.floor(rng(d * 91 + (o.seed || 5))() * (w - 4));
      var sp = 7 + (d % 4) * 3, dy = y + ((t * sp + d * 17) % (h + 6)) - 3;
      g.save(); g.globalAlpha = 0.5;
      if (dy > y && dy < y + h - 2) { R(g, dx, dy, 1, 2, '#BFD3E2'); R(g, dx, dy - 4, 1, 1, 'rgba(191,211,226,0.4)'); }
      g.restore();
    }
    // mullion
    R(g, x + Math.floor(w / 2), y, 1, h, P.woodDark);
    R(g, x, y + Math.floor(h / 2), w, 1, P.woodDark);
    R(g, x - 2, y + h + 2, w + 4, 2, P.woodLight);
  };
  function ditherGradientSafe(g, x, y, w, h, a, b) { px.ditherGradient(g, x, y, w, h, a, b, 5); }

  /* ---------- tiny glyph helpers ---------- */
  A.glyphRow = function (g, str, x, y, col, alpha) {
    g.save(); g.globalAlpha = alpha === undefined ? 1 : alpha; px.text(g, str, x, y, col, 1); g.restore();
  };

  /* ---------- ASCII stars (twinkle) drawn in the pixel font ---------- */
  A.stars = function (g, W, H, t, seed, count) {
    var r = rng(seed || 4), chars = ['.', '+', '*', '.', '.', "'"];
    for (var i = 0; i < (count || 30); i++) {
      var x = Math.floor(r() * W), y = Math.floor(r() * H), ch = chars[Math.floor(r() * chars.length)], ph = r() * 6;
      var tw = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * (0.9 + r()) + ph));
      g.save(); g.globalAlpha = tw; px.text(g, ch, x, y, (ch === '*' || ch === '+') ? P.goldPale : P.cream, 1); g.restore();
    }
  };

  DNY.Art = A;
})(window.DNY = window.DNY || {});
