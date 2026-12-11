/* ============================================================
   scenes/street.js — 42nd Street, a bright winter afternoon.
   Brick buildings, dithered trees, a cast-iron lamp, parked cars and a
   crosswalk, drawn in the style of classic side-scrolling pixel art.
   ============================================================ */
(function (DNY) {
  'use strict';
  var px = DNY.px, P = DNY.P, R = px.R, PX = px.PX, UI = DNY.UI, Save = DNY.Save, FX = DNY.FX, clamp = px.clamp;

  DNY.data.text = DNY.data.text || {};
  DNY.data.text.street = {
    dinerSign: 'DINER', hotelSign: 'HOTEL', openSign: 'OPEN', flowersSign: 'FLOWERS', streetSign: 'BROADWAY', newsMasthead: 'THE NEW YORK DAILY',
    labelDiner: 'THE DINER', labelNews: 'NEWSPAPER STAND', labelPhone: 'TELEPHONE BOOTH', labelFlowers: 'FLOWER SHOP', labelCat: 'PET THE CAT',
    catText: 'The little cat leans into your hand, purrs softly, and stretches out in the winter sun.',
    catMore: 'GIVE ONE MORE PAT', catEnd: 'A small warm moment on a very cold New York day.', goLabel: 'GO'
  };
  var T = function () { return DNY.data.text.street; };

  var L, cars, nextCar, glints, steam, birds, nextBird, cloudsOff = 0, treeFrames = [], layers = {}, lit = [], snow, dynC = null, dyn = null, stars = [];

  var INK = '#1b1418';
  function rng(seed) { return px.rng(seed); }

  /* ---------- geometry ---------- */
  function geo(W, H) {
    var g = { W: W, H: H, portrait: W < H * 0.95 };
    g.walk = Math.round(H * (g.portrait ? 0.72 : 0.7));          // the buildings stand on this line
    g.curb = g.walk + Math.max(20, Math.round(H * 0.1));           // pavement ends, road begins
    g.px = g.walk + Math.round((g.curb - g.walk) * 0.78);          // props stand here
    g.b1 = { x: -2, w: Math.round(W * 0.35) + 2 };
    g.b2 = { x: g.b1.x + g.b1.w, w: Math.round(W * 0.27) };
    g.b3 = { x: g.b2.x + g.b2.w, w: W - (g.b2.x + g.b2.w) + 2 };
    g.b1.top = Math.round(H * 0.17); g.b2.top = Math.round(H * 0.29); g.b3.top = Math.round(H * 0.23);
    g.lamp = { x: Math.round(g.b2.x + 3), h: Math.round(H * 0.4) };
    g.news = { x: Math.round(g.b2.x + g.b2.w * 0.12), y: g.px - 34, w: 36, h: 34 };
    g.phone = { x: Math.round(g.b2.x + g.b2.w * 0.62), y: g.px - 46, w: 20, h: 46 };
    g.cat = { x: Math.round(g.b1.x + g.b1.w * 0.72), y: g.px - 1 };
    g.sign = { x: g.b3.x + Math.round(g.b3.w * 0.5) - 27, y: g.walk - 104, w: 54, h: 32 };
    if (g.portrait) { g.news.x = Math.round(g.b2.x + 2); g.phone.x = Math.round(g.b2.x + g.b2.w - 22); }
    return g;
  }

  /* ---------- pixel helpers ---------- */
  function bricks(g, x, y, w, h, c1, c2, mortar, seed) {
    var r = rng(seed); R(g, x, y, w, h, mortar);
    for (var yy = 0; yy < h; yy += 4) {
      var off = ((yy / 4) & 1) * 4;
      for (var xx = -off; xx < w; xx += 8) {
        var bx = Math.max(0, xx), bw = Math.min(7, xx + 7 - bx); if (bw <= 0) continue;
        R(g, x + bx, y + yy, bw, Math.min(3, h - yy), r() < 0.5 ? c1 : (r() < 0.5 ? c2 : px.mix(c1, c2, 0.5)));
        if (r() < 0.12) R(g, x + bx, y + yy, bw, 1, px.mix(c1, '#ffffff', 0.18));
      }
    }
  }
  function glass(g, x, y, w, h, t, seed) {
    var r = rng(seed * 3 + 1), on = r() < 0.6;
    R(g, x - 1, y - 1, w + 2, h + 2, '#8a8798'); R(g, x, y, w, h, INK);
    if (on) {
      px.ditherGradient(g, x + 1, y + 1, w - 2, h - 2, '#ffe6a8', '#f2a850', 4); lit.push([x - 1, y - 1, w + 2, h + 2]);
      if (r() < 0.45) { var fx = x + 2 + Math.floor(r() * (w - 6)); R(g, fx, y + h - 9, 3, 3, '#2b1d22'); R(g, fx - 1, y + h - 6, 5, 6, '#2b1d22'); }   // someone at home
      else if (r() < 0.5) { R(g, x + 1, y + 1, 3, h - 2, 'rgba(194,59,59,.7)'); R(g, x + w - 4, y + 1, 3, h - 2, 'rgba(194,59,59,.7)'); }
      R(g, x + (w >> 1), y + 1, 1, h - 2, '#6b4430'); R(g, x + 1, y + (h >> 1), w - 2, 1, '#6b4430');
    } else {
      px.ditherGradient(g, x + 1, y + 1, w - 2, h - 2, '#17254a', '#33497a', 4);
      R(g, x + (w >> 1), y + 1, 1, h - 2, '#8a8798'); R(g, x + 1, y + (h >> 1), w - 2, 1, '#8a8798');
      for (var d = 0; d < h - 3; d++) R(g, x + 2 + Math.floor(d * 0.6), y + 1 + d, 1, 1, 'rgba(255,255,255,.28)');
    }
    R(g, x - 2, y + h + 1, w + 4, 2, '#cfc4a8'); R(g, x - 2, y + h + 3, w + 4, 1, 'rgba(0,0,0,.35)');
  }
  function slate(g, x, y, w, h, c1, c2) {
    for (var yy = 0; yy < h; yy += 3) for (var xx = ((yy / 3) & 1) * 3; xx < w; xx += 6) { R(g, x + xx, y + yy, 5, 2, (xx + yy) % 5 ? c1 : c2); R(g, x + xx, y + yy + 2, 5, 1, 'rgba(0,0,0,.35)'); }
    R(g, x, y, w, 1, 'rgba(255,255,255,.18)');
  }
  function tiles(g, x, y, w, h, c1, c2) {
    for (var yy = 0; yy < h; yy += 3) for (var xx = ((yy / 3) & 1) * 2; xx < w; xx += 4) { R(g, x + xx, y + yy, 3, 2, (xx + yy) % 7 ? c1 : c2); R(g, x + xx, y + yy + 2, 3, 1, 'rgba(0,0,0,.3)'); }
  }
  function ac(g, x, y) { R(g, x - 1, y - 1, 15, 11, INK); R(g, x, y, 13, 9, '#c9c5b6'); R(g, x, y, 13, 1, '#fff'); px.circle(g, x + 6, y + 4, 3, '#6d7480'); px.circle(g, x + 6, y + 4, 1, '#aab'); R(g, x, y + 8, 13, 1, '#8c887a'); }
  function awning(g, x, y, w, h, c1, c2) {
    R(g, x - 1, y - 1, w + 2, h + 2, INK);
    for (var i = 0; i < w; i += 6) { R(g, x + i, y, 3, h, c1); R(g, x + i + 3, y, 3, h, c2); }
    R(g, x, y, w, 1, 'rgba(255,255,255,.35)');
    for (i = 0; i < w; i += 6) { R(g, x + i, y + h, 3, 2, c1); R(g, x + i + 3, y + h, 3, 1, c2); R(g, x + i, y + h + 2, 3, 1, INK); }
  }

  function foliage(g, cx, top, rx, ry, seed, dark, mid, light) {
    var r = rng(seed);
    px.ellipse(g, cx, top + ry, rx, ry, dark);
    for (var i = 0; i < 9; i++) px.ellipse(g, cx + Math.round((r() - 0.5) * rx * 1.4), top + ry + Math.round((r() - 0.5) * ry * 1.3), Math.round(rx * (0.35 + r() * 0.25)), Math.round(ry * (0.3 + r() * 0.25)), mid);
    for (i = 0; i < Math.round(rx * ry * 0.55); i++) {
      var a = r() * 6.283, d = Math.sqrt(r()), x = Math.round(cx + Math.cos(a) * rx * d), y = Math.round(top + ry + Math.sin(a) * ry * d);
      var lit = (x - cx) * 0.3 + (cx - x) * 0 + (top + ry - y) * 0.6 > -2 ? r() < 0.55 : r() < 0.2;
      R(g, x, y, 2, 1, lit ? light : (r() < 0.5 ? dark : mid));
    }
    // dithered edge (the leafy outline of the reference)
    for (i = 0; i < Math.round(rx * 2); i++) { var aa = r() * 6.283; PX(g, Math.round(cx + Math.cos(aa) * (rx + 1)), Math.round(top + ry + Math.sin(aa) * (ry + 1)), r() < 0.5 ? dark : mid); }
  }
  function treeCanvas(h, rx, ry, seed) {
    var c = px.makeCanvas(rx * 2 + 8, h), g = c.g, cx = rx + 4;
    R(g, cx - 2, ry * 1.4, 4, h - ry * 1.4, '#5a3b26'); R(g, cx - 2, ry * 1.4, 1, h - ry * 1.4, '#7a5237'); R(g, cx + 1, ry * 1.4, 1, h - ry * 1.4, '#3b2618');
    R(g, cx - 5, h - 3, 10, 3, '#4a3022');
    px.line(g, cx, Math.round(ry * 1.5), cx - 8, Math.round(ry * 1.1), '#5a3b26'); px.line(g, cx, Math.round(ry * 1.6), cx + 8, Math.round(ry * 1.2), '#5a3b26');
    foliage(g, cx, 0, rx, ry, seed, '#1f5a2e', '#2f7d3a', '#78b957');
    return c.c;
  }

  function car(g, x, y, col, dark, dir, t, moving) {
    x = Math.round(x); y = Math.round(y);
    g.save(); g.globalAlpha = 0.3; px.ellipse(g, x + 17, y + 1, 19, 2, '#000'); g.restore();
    var f = dir > 0;
    R(g, x, y - 9, 35, 8, INK); R(g, x + 1, y - 8, 33, 6, col); R(g, x + 1, y - 8, 33, 1, px.mix(col, '#fff', 0.35)); R(g, x + 1, y - 3, 33, 2, dark);
    R(g, x + 7, y - 15, 21, 7, INK); R(g, x + 8, y - 14, 19, 6, col);
    R(g, x + 9, y - 13, 7, 4, '#a8d2ec'); R(g, x + 18, y - 13, 7, 4, '#a8d2ec'); R(g, x + 9, y - 13, 7, 1, '#e5f4fb'); R(g, x + 18, y - 13, 7, 1, '#e5f4fb');
    R(g, x + 16, y - 13, 2, 5, col);
    R(g, f ? x + 32 : x, y - 7, 3, 2, '#fff1b0'); R(g, f ? x : x + 32, y - 6, 3, 2, '#c23b52');
    R(g, x + 15, y - 6, 4, 1, dark);                                                // door handle
    [x + 6, x + 25].forEach(function (wx) { px.circle(g, wx + 2, y - 1, 4, INK); px.circle(g, wx + 2, y - 1, 2, '#9aa3ad'); PX(g, wx + 2, y - 1, INK); });
    if (moving) g.save(), g.globalAlpha = 0.18, R(g, f ? x - 8 : x + 35, y - 5, 8, 1, '#fff'), g.restore();
  }

  function lamp(g, x, y, h) {
    R(g, x - 3, y - 3, 8, 3, '#2a2f38'); R(g, x - 2, y - 5, 6, 2, '#3b4250'); R(g, x, y - h, 3, h - 5, '#2a2f38'); R(g, x, y - h, 1, h - 5, '#4a5262');
    R(g, x - 1, y - h + 12, 5, 2, '#3b4250'); R(g, x - 1, y - h + 30, 5, 2, '#3b4250');
    R(g, x - 3, y - h - 3, 9, 3, '#2a2f38'); R(g, x - 2, y - h - 11, 7, 8, INK); R(g, x - 1, y - h - 10, 5, 6, '#fff0b8'); R(g, x - 1, y - h - 10, 5, 1, '#fff'); R(g, x, y - h - 14, 3, 3, '#2a2f38');
  }

  /* ---------- static layers ---------- */
  function buildSky(W, H) {
    var c = px.makeCanvas(W, H), g = c.g, g0 = L.g, hor = g0.walk - 8, r = rng(9);
    px.ditherGradient(g, 0, 0, W, hor, '#040920', '#2a3d78', 12);
    stars = [];
    for (var i = 0; i < Math.round(W * hor / 420); i++) { var sx = Math.floor(r() * W), sy = Math.floor(r() * hor * 0.8); PX(g, sx, sy, r() < 0.2 ? '#fff6d8' : '#9fb4e0'); if (r() < 0.12) stars.push([sx, sy]); }
    // moon with a soft halo
    var mx = Math.round(W * 0.8), my = Math.round(hor * 0.2);
    g.save(); for (i = 0; i < 6; i++) { g.globalAlpha = 0.05; px.circle(g, mx, my, 12 + i * 4, '#cfe0ff'); } g.restore();
    px.circle(g, mx, my, 10, '#f4ecd0'); px.circle(g, mx - 3, my - 2, 2, '#d8cfae'); px.circle(g, mx + 3, my + 3, 3, '#e0d8b8');
    // hazy skyline with lit windows
    var x = -4;
    while (x < W) { var bw = 12 + Math.floor(r() * 16), bh = 24 + Math.floor(r() * 50); R(g, x, hor - bh, bw, bh, '#0d1838'); R(g, x, hor - bh, bw, 1, '#26376a'); R(g, x + bw - 2, hor - bh, 2, bh, '#080f26');
      if (r() < 0.3) { R(g, x + (bw >> 1), hor - bh - 8, 1, 8, '#0d1838'); PX(g, x + (bw >> 1), hor - bh - 9, '#ff5a73'); }
      for (var wy = hor - bh + 4; wy < hor - 3; wy += 4) for (var wx = x + 2; wx < x + bw - 3; wx += 3) if (r() < 0.38) PX(g, wx, wy, r() < 0.7 ? '#f2c883' : '#ffe6a8'); x += bw; }
    R(g, 0, hor - 2, W, 10, '#0a1230');
    layers.sky = c.c;
  }

  function buildTown(W, H) {
    var c = px.makeCanvas(W, H), g = c.g, g0 = L.g, walk = g0.walk, r;
    /* ---------- B1: the diner, red brick under a dark slate roof ---------- */
    var b = g0.b1, top = b.top, bh = walk - top;
    bricks(g, b.x, top, b.w, bh, '#b4452c', '#9a3a26', '#6d2a1c', 11);
    R(g, b.x + b.w - 3, top, 3, bh, '#7a2e1f'); R(g, b.x + b.w - 3, top, 1, bh, '#c9654a');                   // sunlit edge / shade
    var roofH = 22; slate(g, b.x, top - roofH + 4, b.w, roofH, '#3b4658', '#2f3947'); R(g, b.x - 2, top + 2, b.w + 4, 3, '#5d6878'); R(g, b.x - 2, top + 5, b.w + 4, 1, INK);
    R(g, b.x + 8, top - roofH - 6, 8, 12, '#8f3a28'); R(g, b.x + 7, top - roofH - 8, 10, 3, '#5d6878'); R(g, b.x + 11, top - roofH - 10, 2, 2, '#3b4658');         // chimney
    var cols = Math.max(2, Math.floor((b.w - 14) / 18)), gx = Math.floor((b.w - cols * 18 + 4) / 2) + b.x + 2;
    for (var row = 0; row < Math.max(1, Math.floor((walk - 62 - top - 8) / 24)); row++) for (var cc = 0; cc < cols; cc++) glass(g, gx + cc * 18, top + 12 + row * 24, 12, 16, 0, 20 + row * 7 + cc);
    ac(g, b.x + b.w - 22, top + 12);
    R(g, b.x + 3, top + 6, 2, bh - 6, '#4a4f58'); R(g, b.x + 3, top + 6, 1, bh - 6, '#6d7480');                   // drainpipe
    // diner shopfront
    var fy = walk - 44, fw = b.w - 8;
    R(g, b.x + 2, fy - 12, b.w - 4, 12, '#1d3b30'); R(g, b.x + 2, fy - 12, b.w - 4, 1, '#3d7a5e'); R(g, b.x + 2, fy - 1, b.w - 4, 1, INK);
    R(g, b.x + 6, fy + 2, fw - 22, 30, INK); px.ditherGradient(g, b.x + 7, fy + 3, fw - 24, 28, '#ffe0a0', '#f0b46a', 4);
    for (var s = 0; s < 4; s++) { var sx = b.x + 12 + s * Math.max(9, Math.floor((fw - 40) / 4)); R(g, sx, fy + 20, 4, 3, '#8f2a3b'); R(g, sx + 1, fy + 23, 2, 6, '#3a1c27'); }
    R(g, b.x + 7, fy + 17, fw - 24, 2, '#6b4430'); R(g, b.x + 7, fy + 6, 10, 8, '#f6e3b0'); R(g, b.x + 9, fy + 8, 6, 1, '#b3263e'); R(g, b.x + 9, fy + 10, 6, 1, '#b3263e');       // counter + menu board
    awning(g, b.x + 3, fy - 4, fw - 18, 6, '#2f7a5c', '#f0e8d8');
    var dx = b.x + b.w - 20; R(g, dx - 1, walk - 33, 15, 33, INK); R(g, dx, walk - 32, 13, 32, '#3a1c27'); R(g, dx + 2, walk - 30, 9, 16, '#a8d2ec'); R(g, dx + 2, walk - 30, 9, 2, '#e5f4fb'); R(g, dx + 10, walk - 14, 2, 2, P.gold); px.circle(g, dx + 6, walk - 22, 3, '#2f6650'); PX(g, dx + 6, walk - 25, P.red);
    lit.push([b.x + 6, fy + 2, fw - 22, 30], [dx + 1, walk - 31, 11, 18]); g0.dinerRect = { x: b.x + 4, y: fy - 14, w: b.w - 6, h: walk - fy + 14 };
    g0.dinerSign = { x: b.x + 4, y: fy - 11, w: b.w - 8 };

    /* ---------- B2: the hotel, orange brick under a red tile roof ---------- */
    b = g0.b2; top = b.top; bh = walk - top;
    bricks(g, b.x, top, b.w, bh, '#d9733a', '#c4622e', '#8e4422', 23);
    R(g, b.x, top, 2, bh, '#8e4422'); R(g, b.x + b.w - 2, top, 2, bh, '#ec9a62');
    tiles(g, b.x - 2, top - 18, b.w + 4, 20, '#b8352b', '#9a2a22'); R(g, b.x - 3, top + 1, b.w + 6, 3, '#e9e1cd'); R(g, b.x - 3, top + 4, b.w + 6, 1, INK);
    R(g, b.x + b.w - 14, top - 30, 8, 14, '#9a4a34'); R(g, b.x + b.w - 15, top - 32, 10, 3, '#e9e1cd');
    var c2 = Math.max(1, Math.floor((b.w - 10) / 17)), g2 = b.x + Math.floor((b.w - c2 * 17 + 5) / 2);
    for (row = 0; row < Math.max(1, Math.floor((walk - 56 - top - 6) / 24)); row++) for (cc = 0; cc < c2; cc++) { glass(g, g2 + cc * 17, top + 10 + row * 24, 11, 15, 0, 60 + row * 5 + cc); R(g, g2 + cc * 17 - 2, top + 27 + row * 24, 15, 2, '#3b4250'); }
    // hotel entrance
    var ex = b.x + Math.round(b.w / 2) - 14; R(g, ex - 3, walk - 40, 34, 40, '#e9e1cd'); R(g, ex - 1, walk - 38, 30, 38, INK); px.ditherGradient(g, ex, walk - 37, 28, 37, '#fff0b8', '#e0a64a', 4);
    for (var v = 0; v < 4; v++) R(g, ex + 4 + v * 6, walk - 34, 1, 32, INK); R(g, ex + 13, walk - 34, 2, 32, '#7a5a2a');
    R(g, ex - 5, walk - 46, 38, 6, '#1d3b66'); R(g, ex - 5, walk - 46, 38, 1, '#6fa0d0'); R(g, ex - 5, walk - 41, 38, 1, INK);
    lit.push([ex, walk - 37, 28, 37]); g0.hotelSign = { x: ex - 5, y: walk - 46, w: 38 };

    /* ---------- B3: the flower shop, buttery brick, awning ---------- */
    b = g0.b3; top = b.top; bh = walk - top;
    bricks(g, b.x, top, b.w, bh, '#e0b074', '#cf9c5e', '#9a7040', 37);
    R(g, b.x, top, b.w, 6, '#e9e1cd'); R(g, b.x, top + 6, b.w, 1, INK); R(g, b.x, top - 4, b.w, 4, '#b89a6a'); R(g, b.x, top - 4, b.w, 1, '#e9e1cd');
    for (var pl = 0; pl < b.w - 10; pl += 12) { R(g, b.x + 6 + pl, top - 9, 6, 5, '#7a4a2e'); foliage(g, b.x + 9 + pl, top - 16, 5, 4, 50 + pl, '#1f5a2e', '#2f7d3a', '#78b957'); }          // roof garden
    var c3 = Math.max(2, Math.floor((b.w - 12) / 20)), g3 = b.x + Math.floor((b.w - c3 * 20 + 6) / 2);
    for (row = 0; row < Math.max(1, Math.floor((walk - 72 - top - 8) / 26)); row++) for (cc = 0; cc < c3; cc++) { glass(g, g3 + cc * 20, top + 14 + row * 26, 13, 17, 0, 90 + row * 9 + cc); R(g, g3 + cc * 20 - 2, top + 33 + row * 26, 17, 4, '#7a4a2e'); for (var fl = 0; fl < 5; fl++) R(g, g3 + cc * 20 - 1 + fl * 3, top + 30 + row * 26, 2, 3, [P.red, P.pink, P.cream, P.gold, P.pink][fl]); }
    var sy = walk - 44; awning(g, b.x + 4, sy - 8, b.w - 8, 10, '#c23b3b', '#f6e8d6');
    R(g, b.x + 6, sy + 6, b.w - 34, 38, INK); px.ditherGradient(g, b.x + 7, sy + 7, b.w - 36, 36, '#fff0c8', '#f0c88a', 4);
    var fr = rng(77); for (var shelf = 0; shelf < 2; shelf++) { var yy = sy + 20 + shelf * 14; R(g, b.x + 7, yy, b.w - 36, 2, '#6b4430'); for (var bk = 0; bk < Math.floor((b.w - 40) / 8); bk++) { var bx = b.x + 10 + bk * 8; R(g, bx, yy - 4, 6, 4, '#7a4a2e'); for (var f2 = 0; f2 < 3; f2++) { R(g, bx + f2 * 2, yy - 8 - (f2 & 1), 2, 4, [P.red, P.pink, P.cream, '#c53f54'][Math.floor(fr() * 4)]); R(g, bx + f2 * 2, yy - 5, 1, 2, '#35574A'); } } }
    var dx2 = b.x + b.w - 24; R(g, dx2 - 1, walk - 35, 17, 35, INK); R(g, dx2, walk - 34, 15, 34, '#35574A'); R(g, dx2 + 2, walk - 32, 11, 17, '#a8d2ec'); R(g, dx2 + 2, walk - 32, 11, 2, '#e5f4fb'); R(g, dx2 + 11, walk - 15, 2, 2, P.gold);
    lit.push([b.x + 6, sy + 6, b.w - 36 + 2, 38], [dx2 + 2, walk - 32, 11, 17]); g0.shopRect = { x: b.x + 4, y: sy - 8, w: b.w - 8, h: walk - sy + 8 };
    // wall posters + a mailbox on the brick wall between shops
    R(g, g0.b3.x + 3, walk - 70, 9, 12, '#e9e1cd'); R(g, g0.b3.x + 4, walk - 68, 7, 1, '#b3263e'); R(g, g0.b3.x + 4, walk - 65, 5, 1, INK);

    /* ---------- pavement, kerb, road ---------- */
    var curb = g0.curb, hh = H - curb;
    R(g, 0, walk, W, curb - walk, '#a9afb8');
    for (var x = 0; x < W; x += 16) R(g, x, walk, 1, curb - walk, '#8e949e');
    for (var y = walk + 7; y < curb; y += 7) R(g, 0, y, W, 1, '#8e949e');
    R(g, 0, walk, W, 1, '#6d7480'); R(g, 0, walk + 1, W, 1, '#c8ced6');
    R(g, 0, curb - 3, W, 3, '#d2d6dc'); R(g, 0, curb, W, 1, '#5a606a'); R(g, 0, curb - 3, W, 1, '#fff');
    R(g, 0, curb + 1, W, hh, '#4e535d'); R(g, 0, curb + 1, W, 3, '#3f444d');
    r = rng(5); for (var n = 0; n < 160; n++) PX(g, Math.floor(r() * W), curb + 4 + Math.floor(r() * (hh - 4)), r() < 0.5 ? '#585e69' : '#444952');
    // crosswalks (like the reference) + a dashed lane line
    var zx = [Math.round(W * 0.12), Math.round(W * 0.78)];
    zx.forEach(function (x0) { for (var k = 0; k < 6; k++) { R(g, x0 + k * 7, curb + 4, 4, hh - 8, '#e9e6dc'); R(g, x0 + k * 7, curb + 4, 4, 1, '#fff'); } });
    for (x = 0; x < W; x += 24) if (Math.abs(x - zx[0] - 20) > 28 && Math.abs(x - zx[1] - 20) > 28) R(g, x, curb + Math.round(hh * 0.5), 12, 1, '#d8c36a');
    // building shadows on the pavement, tree shadows
    g.save(); g.globalAlpha = 0.16; R(g, 0, walk + 2, W, 5, '#1a2230'); g.restore();
    // ---- night grade: tint the whole street, then re-stamp every lit window from the daylight copy ----
    var raw = px.makeCanvas(W, H); raw.g.drawImage(c.c, 0, 0);
    g.save(); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = 0.58; g.fillStyle = '#16225e'; g.fillRect(0, 0, W, H); g.globalAlpha = 0.3; g.fillStyle = '#02041a'; g.fillRect(0, 0, W, H); g.restore();
    lit.forEach(function (q) { g.drawImage(raw.c, q[0], q[1], q[2], q[3], q[0], q[1], q[2], q[3]); });
    // pools of warm light from the shop windows on the pavement
    g.save(); g.globalCompositeOperation = 'lighter';
    [g0.dinerRect, g0.shopRect].forEach(function (rr) { for (var k = 0; k < 4; k++) { g.globalAlpha = 0.05; px.ellipse(g, rr.x + rr.w * 0.5, g0.px - 2, rr.w * 0.5 - k * 6, 8 - k, '#ffb866'); } });
    g.globalAlpha = 0.06; for (var k2 = 0; k2 < 4; k2++) px.ellipse(g, g0.b2.x + g0.b2.w * 0.5, g0.px - 2, 26 - k2 * 5, 8 - k2, '#ffd98a');
    g.restore();
    layers.town = c.c;
  }

  function buildTrees() {
    var g0 = L.g, H = g0.H, th = Math.round(H * 0.4), rx = Math.round(th * 0.27), ry = Math.round(th * 0.27);
    treeFrames = [treeCanvas(th, rx, ry, 3), treeCanvas(th, rx, ry, 4)];
    treeFrames.th = th; treeFrames.rx = rx;
  }

  function build(W, H) {
    L = { g: geo(W, H) }; layers = {}; lit = []; dynC = px.makeCanvas(W, H); dyn = dynC.g; snow = new FX.Snow({ W: W, H: H, ground: L.g.curb, density: DNY.Game.reduce ? 0.3 : 0.55, wind: 4 });
    buildSky(W, H); buildTown(W, H); buildTrees();
    steam = new FX.Steam(Math.round(L.g.b2.x + L.g.b2.w - 10), L.g.b2.top - 32, { rate: 3, width: 2, rise: 14, drift: 3, color: '#f0f4f8' });
  }

  /* ---------- live props ---------- */
  function drawClouds(g, t) {
    var W = L.g.W, hor = L.g.walk - 8;
    [[0, 0.12, 1.1, 5], [60, 0.28, 0.8, 3.4], [150, 0.2, 1.3, 4.2], [240, 0.36, 0.9, 6]].forEach(function (c, i) {
      var x = (((c[0] + t * c[3]) % (W + 120)) + W + 120) % (W + 120) - 60, y = Math.round(hor * c[1]), s = c[2];
      var w = Math.round(46 * s), h = Math.round(10 * s);
      g.save(); g.globalAlpha = 0.55;
      px.ellipse(g, x + w * 0.5, y + h, w * 0.5, h * 0.55, '#2b3c70'); px.ellipse(g, x + w * 0.3, y + h * 0.6, w * 0.22, h * 0.6, '#34487f'); px.ellipse(g, x + w * 0.62, y + h * 0.4, w * 0.26, h * 0.75, '#3a5088');
      R(g, x + w * 0.1, y + h * 1.4, w * 0.8, 2, '#1c2a55'); g.restore();
    });
  }

  function drawTree(g, cx, base, t, flip, seed) {
    var f = treeFrames[(Math.floor(t * 1.4 + seed) & 1)], th = treeFrames.th;
    var sway = Math.round(Math.sin(t * 1.3 + seed) * 0.6);
    g.drawImage(f, Math.round(cx - f.width / 2 + sway), Math.round(base - th));
    g.save(); g.globalAlpha = 0.22; px.ellipse(g, cx + 6, base, f.width * 0.4, 3, '#101820'); g.restore();
  }

  function drawProps(g, t, hover) {
    var g0 = L.g, n = g0.news, p = g0.phone, base = g0.px;
    // newspaper stand
    var x = n.x, y = n.y, w = n.w, h = n.h;
    g.save(); g.globalAlpha = 0.28; R(g, x + 2, y + h, w, 2, '#101820'); g.restore();
    R(g, x, y + 12, w, h - 12, '#6B4430'); R(g, x, y + 12, w, 2, '#92613F'); R(g, x + 1, y + h - 2, w - 2, 2, '#43291C'); R(g, x + 2, y + 14, w - 4, h - 18, '#1f2d3d');
    var cols = [P.cream, P.pink, P.gold, P.sage, '#c9bfa6'];
    for (var i = 0; i < 5; i++) { var mx = x + 3 + i * 6; R(g, mx, y + 15, 5, 14, cols[i]); R(g, mx, y + 15, 5, 1, '#fff'); R(g, mx + 1, y + 18, 3, 1, INK); R(g, mx + 1, y + 21, 3, 1, 'rgba(10,16,24,.5)'); R(g, mx + 1, y + 24, 2, 1, 'rgba(10,16,24,.5)'); }
    R(g, x + 2, y + 27, 14, 6, '#E8E1CF'); R(g, x + 3, y + 28, 12, 1, P.slate3); R(g, x + 3, y + 30, 8, 1, P.slate3);
    for (i = 0; i < w; i += 4) R(g, x + i, y + 4, 4, 8, (i / 4) & 1 ? '#b3263e' : P.cream);
    R(g, x - 1, y + 3, w + 2, 2, INK); R(g, x - 1, y + 12, w + 2, 1, INK); for (i = 0; i < w; i += 4) R(g, x + i + 1, y + 13, 2, 1, (i / 4) & 1 ? '#b3263e' : P.cream);
    if (hover === 'news') { g.save(); g.globalAlpha = 0.14; R(g, x - 2, y, w + 4, h, P.gold); g.restore(); }
    // red phone booth
    x = p.x; y = p.y; w = p.w; h = p.h;
    g.save(); g.globalAlpha = 0.28; R(g, x + 2, y + h, w, 2, '#101820'); g.restore();
    R(g, x - 1, y - 1, w + 2, h + 2, INK); R(g, x, y, w, h, '#c4283c'); R(g, x, y, w, 3, '#e04258'); R(g, x + 1, y + 3, w - 2, 3, '#8f1a2b');
    px.text(g, 'TEL', x + w / 2, y + 7, P.cream, 1, { align: 'center' }); // tiny sign
    for (var gy = 0; gy < 3; gy++) for (var gx = 0; gx < 2; gx++) { R(g, x + 3 + gx * 8, y + 14 + gy * 10, 7, 8, '#a8d2ec'); R(g, x + 3 + gx * 8, y + 14 + gy * 10, 7, 1, '#e5f4fb'); R(g, x + 3 + gx * 8, y + 14 + gy * 10, 1, 8, '#6fa0c4'); }
    R(g, x + 1, y + 12, w - 2, 1, '#8f1a2b'); R(g, x + 1, y + h - 8, w - 2, 1, '#8f1a2b'); R(g, x + (w >> 1) - 1, y + 13, 2, h - 21, '#8f1a2b');
    R(g, x + 1, y + h - 7, w - 2, 7, '#8f1a2b');
    if (hover === 'phone') { g.save(); g.globalAlpha = 0.14; R(g, x - 2, y, w + 4, h, P.gold); g.restore(); }
    if (scene.ring > 0) { var f = Math.floor(t * 12) & 1; R(g, x - 3 - f, y + 18, 1, 3, P.gold); R(g, x + w + 2 + f, y + 18, 1, 3, P.gold); R(g, x - 5 - f, y + 21, 1, 2, P.goldPale); R(g, x + w + 4 + f, y + 21, 1, 2, P.goldPale); }
    // fire hydrant + mailbox
    var hx = g0.b1.x + Math.round(g0.b1.w * 0.42); R(g, hx, base - 10, 6, 10, '#c4283c'); R(g, hx - 1, base - 6, 8, 2, '#c4283c'); R(g, hx + 1, base - 12, 4, 2, '#e04258'); R(g, hx, base - 10, 1, 10, '#e04258'); R(g, hx + 5, base - 10, 1, 10, '#8f1a2b');
    var mxx = g0.b3.x + 6; R(g, mxx, base - 17, 12, 12, INK); R(g, mxx + 1, base - 16, 10, 10, '#2c5a8c'); R(g, mxx + 1, base - 16, 10, 2, '#4a86bf'); R(g, mxx + 3, base - 12, 6, 1, INK); R(g, mxx + 5, base - 5, 2, 5, '#3b4250');
    // flower pots outside the shop
    for (i = 0; i < 3; i++) { var px2 = g0.b3.x + 22 + i * 10; R(g, px2, base - 7, 7, 7, '#9a4a34'); R(g, px2, base - 7, 7, 1, '#c4704f'); for (var k = 0; k < 3; k++) { R(g, px2 + k * 2, base - 11 - (k & 1), 2, 4, [P.pink, P.red, P.cream][(i + k) % 3]); } R(g, px2 + 3, base - 9, 1, 3, '#35574A'); }
  }

  function drawSigns(g, t) {
    var g0 = L.g, tt = T();
    // painted diner board, hotel plaque
    var d = g0.dinerSign; px.text(g, tt.dinerSign, d.x + d.w / 2, d.y + 1, '#f6e3b0', 1, { align: 'center' });
    var h = g0.hotelSign; px.text(g, tt.hotelSign, h.x + h.w / 2, h.y + 1, '#f6e3b0', 1, { align: 'center' });
    // OPEN placard on the diner window
    var ox = g0.dinerRect.x + g0.dinerRect.w - 38, oy = g0.walk - 28; R(g, ox - 1, oy - 1, 19, 9, INK); R(g, ox, oy, 17, 7, '#b3263e'); px.text(g, tt.openSign, ox + 8, oy + 1, P.cream, 1, { align: 'center' });
    // FLOWERS blade sign hanging on a bracket
    var s = g0.sign, sw = Math.round(Math.sin(t * 1.4) * 0.6);
    R(g, g0.b3.x + 2, s.y - 4, s.x - g0.b3.x + s.w / 2, 2, '#2a2f38'); R(g, s.x + s.w / 2 - 1, s.y - 2, 1, 4, '#2a2f38');
    R(g, s.x - 1 + sw, s.y + 1, s.w + 2, s.h + 2, INK); R(g, s.x + sw, s.y + 2, s.w, s.h, '#fff6e0'); R(g, s.x + 1 + sw, s.y + 3, s.w - 2, 1, '#c23b3b');
    var fx = s.x + sw + (s.w >> 1), fy = s.y + 12; px.circle(g, fx, fy, 6, '#9E2A3E'); px.circle(g, fx, fy, 4, '#C53F54'); px.circle(g, fx, fy, 2, '#DB6073'); PX(g, fx, fy, P.gold);
    R(g, fx, fy + 6, 1, 4, '#35574A'); R(g, fx + 1, fy + 8, 3, 1, '#35574A');
    px.text(g, tt.flowersSign, fx, s.y + s.h - 6, '#7a2e3e', 1, { align: 'center' });
    // street sign on the lamp post
    var l = g0.lamp; R(g, l.x - 20, g0.px - l.h + 4, 41, 11, INK); R(g, l.x - 19, g0.px - l.h + 5, 39, 9, '#1f6a4e'); R(g, l.x - 19, g0.px - l.h + 5, 39, 1, '#3d9a74');
    px.text(g, tt.streetSign, l.x + 1, g0.px - l.h + 7, P.cream, 1, { align: 'center' });
  }

  function drawCat(g, t) {
    var c = L.g.cat, x = c.x, y = c.y, blink = (t % 4.2) < 0.18, tail = Math.sin(t * 1.6), ear = (t % 6.5) < 0.2;
    var col = '#d6a76a', dark = '#a8763e', shade = '#7a5228';
    g.save(); g.globalAlpha = 0.3; R(g, x - 3, y + 1, 19, 2, '#101820'); g.restore();
    R(g, x, y - 7, 12, 8, col); R(g, x + 1, y - 8, 10, 1, col); R(g, x, y - 1, 12, 2, dark); R(g, x + 3, y - 6, 1, 3, shade); R(g, x + 7, y - 7, 1, 4, shade);
    R(g, x - 3, y - 11, 8, 7, col); R(g, x - 3, y - 6, 8, 1, dark);
    R(g, x - 3, y - 13, 2, 2, col); R(g, x + 3, y - 13 + (ear ? 1 : 0), 2, 2, col); PX(g, x - 3, y - 13, '#e8a2b7'); PX(g, x + 4, y - 13, '#e8a2b7');
    if (blink) { R(g, x - 2, y - 8, 2, 1, INK); R(g, x + 2, y - 8, 2, 1, INK); } else { R(g, x - 2, y - 9, 2, 2, '#7fc08a'); PX(g, x - 2, y - 9, INK); R(g, x + 2, y - 9, 2, 2, '#7fc08a'); PX(g, x + 3, y - 9, INK); }
    PX(g, x, y - 6, '#e8a2b7');
    var tx = x + 12, ty = y - 2 + Math.round(tail * 1.2); R(g, tx, ty, 3, 2, col); R(g, tx + 3, ty - 1 + Math.round(tail), 2, 2, dark);
  }

  function spawnCar() {
    var W = L.g.W, dir = Math.random() < 0.5 ? 1 : -1, lane = dir > 0 ? 1 : 0;
    for (var i = 0; i < cars.length; i++) if (cars[i].lane === lane && Math.abs(cars[i].x - (dir > 0 ? -40 : W + 40)) < 100) return;
    var pal = [['#d9a21e', '#a67a12'], ['#2c5a8c', '#1d3f66'], ['#c4283c', '#8f1a2b'], ['#e9e6dc', '#aaa79c']][Math.floor(Math.random() * 4)];
    cars.push({ x: dir > 0 ? -40 : W + 40, dir: dir, lane: lane, v: dir * (38 + Math.random() * 20), col: pal[0], dark: pal[1] });
  }

  /* ---------- scene ---------- */
  var scene = {
    id: 'street', audio: 'street', ring: 0,

    enter: function (G, opts) {
      cars = []; nextCar = 0.5; birds = []; nextBird = 2; scene.ring = 0; glints = new FX.Glints();
      if (!Save.isUnlocked('street')) Save.unlock('street');
      G.after(5, ringLoop);
    },
    exit: function () { scene.ring = 0; },
    layout: function (G, W, H) { build(W, H); },

    hotspots: function (G, W, H) {
      if (!L || !L.g) return [];
      var g0 = L.g, s = g0.sign, n = g0.news, p = g0.phone, sh = g0.shopRect, dn = g0.dinerRect, tt = T();
      return [
        { id: 'diner', label: tt.labelDiner, aria: 'The diner, look through the window', hint: !Save.flag('street_diner'), done: Save.flag('street_diner'), x: dn.x, y: dn.y + 8, w: dn.w - 22, h: dn.h - 8, onActivate: function () { openDiner(G); } },
        { id: 'news', label: tt.labelNews, aria: 'Newspaper stand', hint: !Save.flag('street_news'), done: Save.flag('street_news'), x: n.x, y: n.y, w: n.w, h: n.h, onActivate: function (h) { openNews(G, h); } },
        { id: 'phone', label: tt.labelPhone, aria: 'Telephone booth', hint: !Save.flag('street_phone'), done: Save.flag('street_phone'), x: p.x, y: p.y, w: p.w, h: p.h, onActivate: function () { openPhone(G); } },
        { id: 'flowers', label: tt.labelFlowers, aria: 'Flower shop sign', hint: !Save.flag('street_sign'), done: Save.flag('street_sign'), x: s.x - 2, y: s.y, w: s.w + 4, h: s.h + 4, pad: 4, onActivate: function () { openSign(G); } },
        { id: 'street-cat', label: tt.labelCat, aria: 'Pet the little cat on the sidewalk', hint: true, x: g0.cat.x - 7, y: g0.cat.y - 18, w: 31, h: 25, pad: 4, onActivate: function () { petStreetCat(G); } }
      ];
    },

    update: function (dt, t, G) {
      glints.update(dt); steam.update(dt, t); snow.update(dt, t);
      nextCar -= dt; if (nextCar <= 0) { spawnCar(); nextCar = 3.5 + Math.random() * 5; }
      for (var i = cars.length - 1; i >= 0; i--) { cars[i].x += cars[i].v * dt; if (cars[i].x < -60 || cars[i].x > L.g.W + 60) cars.splice(i, 1); }
      nextBird -= dt; if (nextBird <= 0) { birds.push({ x: -8, y: 12 + Math.random() * L.g.H * 0.18, v: 24 + Math.random() * 16, ph: Math.random() * 6 }); nextBird = 6 + Math.random() * 8; }
      for (i = birds.length - 1; i >= 0; i--) { birds[i].x += birds[i].v * dt; if (birds[i].x > L.g.W + 10) birds.splice(i, 1); }
      if (scene.ring > 0) scene.ring -= dt;
    },

    draw: function (g, t, dt, G) {
      var W = G.W, H = G.H, g0 = L.g, hov = DNY.Interact.hover && DNY.Interact.hover.id;
      g.drawImage(layers.sky, 0, 0);
      stars.forEach(function (q, i) { if (Math.sin(t * 2 + i * 1.7) > 0.3) { PX(g, q[0] - 1, q[1], '#fff6d8'); PX(g, q[0] + 1, q[1], '#fff6d8'); PX(g, q[0], q[1] - 1, '#fff6d8'); PX(g, q[0], q[1] + 1, '#fff6d8'); } });
      drawClouds(g, t);
      g.drawImage(layers.town, 0, 0);
      steam.draw(g);
      drawSigns(g, t);
      // everything that moves or stands in front is drawn on its own layer, then given the same night grade
      dyn.clearRect(0, 0, W, H);
      drawTree(dyn, Math.round(treeFrames.rx * 0.55), g0.px + 3, t, false, 2);
      drawProps(dyn, t, hov);
      drawCat(dyn, t);
      var cy = g0.curb + 14;
      car(dyn, Math.round(W * 0.34), cy + 2, '#2c5a8c', '#1d3f66', 1, t, false);
      car(dyn, Math.round(W * 0.62), cy + 2, '#c4283c', '#8f1a2b', -1, t, false);
      cars.forEach(function (c) { var y = c.lane === 0 ? g0.curb + 30 : g0.curb + 40; if (y > H - 2) y = H - 2; car(dyn, c.x, y, c.col, c.dark, c.dir, t, true); });
      drawTree(dyn, W - Math.round(treeFrames.rx * 0.55), g0.px + 3, t, true, 3);
      dyn.save(); dyn.globalCompositeOperation = 'source-atop'; dyn.globalAlpha = 0.55; dyn.fillStyle = '#16225e'; dyn.fillRect(0, 0, W, H); dyn.globalAlpha = 0.28; dyn.fillStyle = '#02041a'; dyn.fillRect(0, 0, W, H); dyn.restore();
      g.drawImage(dynC.c, 0, 0);
      // ---- light: lamp heads, cones, booth glass, headlights, tail lights ----
      var p = g0.phone, lamps = [g0.lamp.x];
      lamps.forEach(function (lx, i) {
        lamp(g, lx, g0.px, g0.lamp.h);
        g.save(); g.globalCompositeOperation = 'lighter';
        for (var k = 0; k < 7; k++) { g.globalAlpha = 0.045; px.ellipse(g, lx + 1, g0.px - g0.lamp.h - 6 + k * 5, 10 + k * 5, 8 + k * 4, '#ffd98a'); }
        for (k = 0; k < 4; k++) { g.globalAlpha = 0.07; px.ellipse(g, lx + 1, g0.px - 1, 30 - k * 6, 5 - k, '#ffd98a'); }
        g.restore();
      });
      g.save(); g.globalAlpha = 0.55; R(g, p.x + 3, p.y + 14, 14, 30, '#ffe2a0'); g.restore();
      for (var gy2 = 0; gy2 < 3; gy2++) for (var gx2 = 0; gx2 < 2; gx2++) R(g, p.x + 3 + gx2 * 8, p.y + 14 + gy2 * 10, 7, 1, '#fff6d8');
      g.save(); g.globalCompositeOperation = 'lighter';
      cars.concat([{ x: W * 0.34, dir: 1, lane: -1 }, { x: W * 0.62, dir: -1, lane: -1 }]).forEach(function (c) {
        var y = c.lane < 0 ? cy + 2 : (c.lane === 0 ? g0.curb + 30 : g0.curb + 40); if (y > H - 2) y = H - 2;
        var hx = c.dir > 0 ? c.x + 35 : c.x, len = c.lane < 0 ? 14 : 34;
        for (var k = 0; k < len; k += 2) { g.globalAlpha = 0.13 * (1 - k / len); R(g, c.dir > 0 ? hx + k : hx - k - 2, y - 8 - (k >> 3), 2, 5 + (k >> 2), '#fff1b0'); }
        g.globalAlpha = 0.5; px.ellipse(g, c.dir > 0 ? c.x + 1 : c.x + 34, y - 6, 2, 1, '#c23b52');
      });
      g.restore();
      // slick wet-look reflection of the lamps on the road
      g.save(); g.globalAlpha = 0.07; lamps.forEach(function (lx) { R(g, lx - 3, g0.curb + 6, 8, H - g0.curb - 10, '#ffd98a'); }); g.restore();
      snow.draw(g, 0.9);
      glints.draw(g);
    }
  };

  function petStreetCat(G) {
    Save.state.flags.street_cat_petted = true; Save.save();
    UI.modal({ label: 'A friendly little cat', dark: false, build: function (api) {
      var c = UI.el('div', 'note-card center', api.frame);
      c.appendChild(px.pxIcon('heart', 7));
      var p = UI.el('p', 'hand', c); p.textContent = 'The little cat leans into your hand, purrs softly, and and stretches out in the winter sun.';
      api.foot().appendChild(UI.btn({ icon: 'heart', label: 'GIVE ONE MORE PAT', cls: 'pxbtn primary', scale: 3, onClick: function () { api.close(true); UI.note({ label: 'A tiny friend', icon: 'heart', iconScale: 6, text: 'A small warm moment on a very cold New York night.' }); } }));
    }});
    DNY.Audio.sfx('pop');
  }

  function onMove(e) { ptr.x = e.clientX / window.innerWidth; }

  function ringLoop() {
    var G = DNY.Game;
    if (G.curId !== 'street' || Save.flag('street_phone')) return;
    if (!UI.stack.length) { scene.ring = 3.2; DNY.Audio.sfx('ring'); }
    G.after(14, ringLoop);
  }

  /* ---------- interactions ---------- */
  function openNews(G, h) {
    DNY.Audio.pushEvent('event.news');
    Save.flag('street_news', true);
    DNY.Audio.sfx('paper');
    UI.modal({
      label: 'A folded newspaper clipping', dark: true,
      build: function (api) {
        var c = UI.el('div', 'center', api.frame);
        // masthead drawn as a pixel banner
        var cv = document.createElement('canvas'); cv.width = 120; cv.height = 14; cv.className = 'sprite-canvas'; cv.style.width = 'min(80vw, 480px)';
        var g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
        R(g, 0, 0, 120, 14, P.cream); R(g, 0, 0, 120, 1, P.ink); R(g, 0, 13, 120, 1, P.ink); R(g, 0, 11, 120, 1, P.ink);
        px.text(g, T().newsMasthead, 60, 3, P.ink, 1, { align: 'center' });
        px.sparkle(g, 8, 6, 2, P.burgundy); px.sparkle(g, 112, 6, 2, P.burgundy);
        c.appendChild(cv);
        c.appendChild(UI.memoryCard('newspaper'));
      },
      onClose: function () { DNY.Audio.popEvent('event.news'); G.refreshSceneHotspots(); }
    });
  }

  function openDiner(G) {
    DNY.Audio.pushEvent('event.diner');
    Save.flag('street_diner', true);
    var J = DNY.data.jokes;
    DNY.Audio.sfx('chime');
    UI.modal({
      label: 'The diner window', dark: true,
      build: function (api) {
        var c = UI.el('div', 'center', api.frame);
        var cup = px.sprite([
          '....s..s....', '...s..s.....', '............',
          'wwwwwwwwww..', 'wccccccccww.', 'wcbbbbbbcw.w', 'wcbbbbbbcw.w', 'wcccccccw.w.', '.wccccccw.w.', '..wwwwww.w..', '.wwwwwwwww..'
        ], { s: '#9fb1c2', w: '#F0E8D8', c: '#E8E0CC', b: '#4a2a1e' });
        var cv = px.makeCanvas(cup.width, cup.height); cv.g.drawImage(cup, 0, 0);
        cv.c.className = 'sprite-canvas'; cv.c.style.width = (cup.width * 6) + 'px'; cv.c.style.imageRendering = 'pixelated';
        c.appendChild(cv.c);
        var wrap = UI.el('div', null, c); wrap.style.background = 'var(--cream)'; wrap.style.padding = '14px 16px'; wrap.style.color = '#2a1c21'; wrap.style.maxWidth = '34ch'; wrap.style.boxShadow = '0 0 0 3px #0a1018';
        wrap.appendChild(UI.editableText(J.diner, 'hand'));
        var f = api.foot();
        f.appendChild(UI.btn({ icon: 'photo', label: 'PHOTOBOOTH', aria: 'Step into the photobooth', cls: 'pxbtn gold', scale: 3, onClick: function () { api.close(true); DNY.Booth.open({ onClose: function () { G.refreshSceneHotspots(); } }); } }));
      },
      onClose: function () { DNY.Audio.popEvent('event.diner'); G.refreshSceneHotspots(); }
    });
  }

  function openPhone(G) {
    DNY.Audio.pushEvent('event.phone');
    Save.flag('street_phone', true); scene.ring = 0;
    var J = DNY.data.jokes, voice = J.phoneBoothVoiceNote, audio = null;
    DNY.Audio.sfx('pickup');
    UI.modal({
      label: 'The telephone', dark: true,
      build: function (api) {
        var c = UI.el('div', 'center', api.frame);
        c.appendChild(px.pxIcon('hand', 6));
        var wrap = UI.el('div', null, c); wrap.style.background = 'var(--cream)'; wrap.style.padding = '14px 16px'; wrap.style.color = '#2a1c21'; wrap.style.maxWidth = '34ch'; wrap.style.boxShadow = '0 0 0 3px #0a1018';
        wrap.appendChild(UI.editableText(J.phoneBooth, 'hand'));
        if (voice) {
          var row = UI.el('div', 'menu-row', c); row.style.justifyContent = 'center';
          var state = 'idle';
          var pb = UI.btn({ icon: 'play', aria: 'Play the voice note', cls: 'pxbtn gold', scale: 3, onClick: function (e, b) {
            if (!audio) { audio = new Audio(voice); audio.onended = function () { b.innerHTML = ''; b.appendChild(px.pxIcon('play', 3)); }; audio.onerror = function () { b.innerHTML = ''; b.appendChild(px.pxIcon('question', 3)); b.setAttribute('aria-label', 'Voice note file not found'); }; }
            if (audio.paused) { var p = audio.play(); if (p && p.catch) p.catch(function () {}); b.innerHTML = ''; b.appendChild(px.pxIcon('pause', 3)); }
            else { audio.pause(); b.innerHTML = ''; b.appendChild(px.pxIcon('play', 3)); }
          } });
          row.appendChild(pb);
        }
      },
      onClose: function () { DNY.Audio.popEvent('event.phone'); if (audio) audio.pause(); G.refreshSceneHotspots(); }
    });
  }

  function openSign(G) {
    DNY.Audio.pushEvent('event.sign');
    var went = false, firstTime = !Save.isUnlocked('florist');
    Save.flag('street_sign', true); Save.unlock('florist');
    var clue = DNY.data.birthday.clues.flowerSign;
    DNY.Audio.sfx('chime');
    UI.modal({
      label: 'A clue', dark: false,
      build: function (api) {
        var c = UI.el('div', 'note-card center', api.frame);
        c.appendChild(px.pxIcon('bouquet', 8));
        var body = UI.el('div', null, c); body.style.textAlign = 'center'; body.style.maxWidth = '30ch';
        body.appendChild(UI.editableText(clue.join('\n'), 'hand'));
        var f = api.foot();
        f.appendChild(UI.btn({ icon: 'shop', label: 'GO', aria: 'Go to the flower shop', cls: 'pxbtn primary big', scale: 4, textScale: 3, onClick: function () { went = true; api.close(true); goFlorist(G); } }));
      },
      onClose: function () { DNY.Audio.popEvent('event.sign'); G.refreshSceneHotspots(); if (!went && firstTime) setTimeout(function () { DNY.Nav.reveal('florist'); }, 150); }
    });
  }

  function goFlorist(G) {
    Save.unlock('florist'); Save.save(true);
    G.goto('florist', { dur: 1.2 });
  }

  DNY.Game.register(scene);
})(window.DNY = window.DNY || {});
