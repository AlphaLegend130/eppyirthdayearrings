/* ============================================================
   scenes/christmas.js — Christmas Avenue: the tree, the rink, the stalls,
   a snow globe, and three hidden presents
   ============================================================ */
(function (DNY) {
  'use strict';
  var px = DNY.px, P = DNY.P, R = px.R, PX = px.PX, UI = DNY.UI, Save = DNY.Save, A = DNY.Art, FX = DNY.FX, Inv = DNY.Inventory;

  var L, far, near, st, snow, glints, skaters, bulbs, steamA, steamB;

  /* ---------- geometry ---------- */
  function geo(W, H) {
    var g = { W: W, H: H, portrait: W < H };
    g.ground = H - (g.portrait ? 54 : 36);
    g.cx = Math.round(W / 2);
    g.treeH = g.portrait ? Math.min(118, Math.round(H * 0.46)) : Math.min(124, Math.round(H * 0.66));
    g.treeBase = g.ground - 4;
    g.treeTop = g.treeBase - g.treeH;
    g.treeW = g.portrait ? 78 : 92;
    g.rink = { cx: g.cx, cy: g.ground + (g.portrait ? 16 : 13), rx: Math.round(Math.min(W * 0.32, 84)), ry: g.portrait ? 12 : 11 };
    g.shopW = Math.round(W * (g.portrait ? 0.3 : 0.25));
    g.shopL = { x: -4, w: g.shopW + 4 };
    g.shopR = { x: W - g.shopW, w: g.shopW + 4 };
    g.stallL = { x: g.portrait ? 4 : Math.round(W * 0.07), y: g.ground + (g.portrait ? 8 : 2), w: 48, h: 38 };
    g.stallR = { x: g.portrait ? W - 52 : Math.round(W * 0.93) - 48, y: g.ground + (g.portrait ? 8 : 2), w: 48, h: 38 };
    g.globe = { x: g.stallL.x + 28, y: g.stallL.y + 11, w: 14, h: 16 };
    g.p1 = { x: g.cx + 12, y: g.treeBase - 10, w: 16, h: 14 };
    g.p2 = { x: g.shopR.x + Math.round(g.shopR.w * 0.5) - 8, y: g.ground - 22, w: 16, h: 16 };
    g.p3 = { x: Math.max(8, g.stallR.x - 23), y: g.stallR.y + 3, w: 16, h: 14 };
    return g;
  }

  /* ---------- far layer: sky + skyline ---------- */
  function buildFar(W, H) {
    var c = px.makeCanvas(W, H), g = c.g, g0 = L.g;
    px.ditherGradient(g, 0, 0, W, g0.ground, '#0A111B', '#2b4259', 10);
    for (var i = 0; i < 4; i++) { g.save(); g.globalAlpha = 0.05; px.ellipse(g, W / 2, g0.ground - 10, W * 0.5 - i * 22, 40 - i * 7, '#E8A2B7'); g.restore(); }
    A.blinkers = [];
    A.skyline(g, W, g0.ground - 2, { seed: 44, body: '#1b2b3d', edge: '#27405a', shade: '#101a26', lit: 0.16, minH: 56, varH: 70, minW: 18, varW: 20, overlap: 3, on: ['#7a8da0', '#c8a96a', '#8aa1b4'], off: '#16222f', glint: '#1d2d40' });
    far = c.c;
  }

  /* ---------- shop buildings (static parts) ---------- */
  function shopFront(g, s, flip, label, seed) {
    var top = L.g.ground, hgt = L.g.portrait ? 120 : 108;
    A.building(g, s.x, top, s.w, hgt, { body: flip ? '#3d2a35' : '#2f3a2f', edge: flip ? '#5e4150' : '#4b5d4b', shade: '#0e1410', seed: seed, lit: 0.5, brick: true, roof: 'cornice', on: [P.gold, P.goldPale, '#F2B66B'], off: '#1a1f1a', windowBottom: 34 });
    // ground floor window
    var wx = s.x + 6, ww = s.w - 12, wy = top - 32;
    R(g, wx - 1, wy - 1, ww + 2, 31, P.ink);
    px.ditherGradient(g, wx, wy, ww, 29, '#FFE9B0', '#E9A863', 4);
    R(g, wx, wy + 25, ww, 4, '#43291C');
    // awning
    A.awning(g, s.x + 2, top - 38, s.w - 4, 6, flip ? P.burgundy : '#35574A', P.cream);
    // sign
    R(g, s.x + Math.round(s.w / 2) - 14, top - 50, 28, 9, P.ink); R(g, s.x + Math.round(s.w / 2) - 13, top - 49, 26, 7, '#1a1410');
    px.text(g, label, s.x + Math.round(s.w / 2), top - 48, P.gold, 1, { align: 'center' });
    return { wx: wx, wy: wy, ww: ww };
  }

  function buildNear(W, H) {
    var c = px.makeCanvas(W, H), g = c.g, g0 = L.g, i, x, y;
    // ground (plaza stone) with snow
    R(g, 0, g0.ground, W, H - g0.ground, '#24344a');
    for (y = g0.ground + 6; y < H; y += 8) R(g, 0, y, W, 1, '#1d2b3d');
    for (x = 0; x < W; x += 14) R(g, x, g0.ground, 1, H - g0.ground, '#1d2b3d');
    R(g, 0, g0.ground, W, 2, '#4a6783');
    var rr = px.rng(5);
    for (i = 0; i < 70; i++) { PX(g, Math.floor(rr() * W), g0.ground + 2 + Math.floor(rr() * (H - g0.ground - 2)), 'rgba(240,232,216,0.5)'); }
    // shops either side
    L.winL = shopFront(g, g0.shopL, false, 'TOYS', 3);
    L.winR = shopFront(g, g0.shopR, true, 'GIFTS', 6);
    // Fifth Ave street lamps flanking the rink
    near = c.c;
  }

  function build(W, H) {
    L = { g: geo(W, H) };
    buildFar(W, H); buildNear(W, H);
    // tree bulbs (precomputed): each has an on-threshold by height so the lights run bottom-to-top in a spiral
    bulbs = [];
    var g0 = L.g, r = px.rng(12), n = 78, cols = [P.gold, P.pink, P.cream, '#E5546C', P.sage, '#F6E3B0'];
    for (var i = 0; i < n; i++) {
      var f = i / n, ty = g0.treeBase - 6 - f * (g0.treeH - 14), half = (1 - f) * (g0.treeW / 2 - 4) + 3;
      var a = f * 30 + (r() * 0.6);
      bulbs.push({ x: Math.round(g0.cx + Math.sin(a) * half * 0.92), y: Math.round(ty + Math.cos(a) * 2), f: f, col: cols[Math.floor(r() * cols.length)], ph: r() * 6 });
    }
    snow = new FX.Snow({ W: W, H: H, ground: g0.ground + 18, density: (Save.flag('xmas_globe') ? 1.5 : 0.95) * (DNY.Game.reduce ? 0.45 : 1), wind: 5 });
    skaters = [
      { a: 0.4, v: 0.55, rx: 0.75, col: P.pink, sc: P.cream },
      { a: 2.6, v: -0.42, rx: 0.55, col: P.sage, sc: P.gold },
      { a: 4.4, v: 0.7, rx: 0.9, col: P.cream, sc: P.burgundy },
      { a: 5.5, v: -0.6, rx: 0.4, col: P.gold, sc: P.pink }
    ];
    steamA = new FX.Steam(g0.stallL.x + 16, g0.stallL.y + 8, { rate: 3, width: 3, rise: 9, drift: 2, color: '#E8DFC9' });
    steamB = new FX.Steam(g0.stallR.x + 20, g0.stallR.y + 8, { rate: 3, width: 3, rise: 9, drift: 2, color: '#E8DFC9' });
  }

  /* ---------- the tree ---------- */
  function drawTree(g, t, lightK, glowK) {
    var g0 = L.g, cx = g0.cx, base = g0.treeBase, top = g0.treeTop, H = g0.treeH, W = g0.treeW;
    // trunk + tub
    R(g, cx - 4, base - 4, 8, 6, '#43291C'); R(g, cx - 10, base + 1, 20, 6, '#713545'); R(g, cx - 10, base + 1, 20, 1, '#9B4B61'); R(g, cx - 10, base + 6, 20, 1, '#3d1824');
    for (var k = -8; k < 10; k += 4) R(g, cx + k, base + 2, 1, 4, '#8a4358');
    // tiers
    var tiers = 7, i, y, hw;
    for (i = tiers - 1; i >= 0; i--) {
      var f0 = i / tiers, f1 = (i + 1) / tiers;
      var y0 = base - 4 - f1 * (H - 8) + 4, y1 = base - 4 - f0 * (H - 8) + 4;
      var wBottom = (1 - f0 * 0.82) * (W / 2), wTop = (1 - f1 * 0.82) * (W / 2) * 0.55;
      for (y = Math.round(y0); y <= y1; y++) {
        var u = (y - y0) / Math.max(1, (y1 - y0));
        hw = Math.round(px.lerp(wTop, wBottom, u));
        // scalloped lower edge
        var scal = (y > y1 - 2) ? Math.round(Math.sin((cx - hw) * 0.9) * 1.5) : 0;
        R(g, cx - hw, y, hw * 2 + 1, 1, ((y + i) & 1) ? '#244a3a' : '#1c3b2e');
        R(g, cx - hw, y, 2, 1, '#3d7a5e'); R(g, cx + hw - 1, y, 2, 1, '#143026');
        if (u > 0.4 && ((y * 7 + i * 3) % 5) === 0) { R(g, cx - hw + 2 + ((y * 3) % Math.max(1, hw)), y, 3, 1, '#2f6650'); }
      }
      // snow dusting on branch tips
      for (var s = -wBottom; s <= wBottom; s += 6) { if (((s * 3 + i * 5) | 0) % 3 === 0) R(g, cx + Math.round(s), Math.round(y1), 3, 1, 'rgba(240,232,216,0.8)'); }
    }
    // garland swags
    for (i = 0; i < 5; i++) {
      var gy = base - 12 - i * (H / 6.4), gw = (1 - (gy - top) * -1 / H) ;
      var half = Math.round(((base - gy) / H) * -1 * W / 2 + W / 2 * 0.92 * (1 - (base - gy) / H) + 4);
      for (var gx = -half; gx <= half; gx++) {
        var sag = Math.round(Math.sin((gx + half) / (2 * half) * Math.PI) * 4);
        R(g, cx + gx, gy + sag, 1, 2, ((gx >> 1) & 1) ? P.gold : P.goldDeep);
      }
    }
    // ornaments
    var orn = px.rng(77), oc = ['#B3263E', P.pink, P.gold, P.cream, '#E5546C'];
    for (i = 0; i < 20; i++) {
      var of = 0.06 + orn() * 0.85, oy = base - 8 - of * (H - 16), oh = (1 - of * 0.8) * (W / 2) * 0.8;
      var ox = cx + Math.round((orn() * 2 - 1) * oh), col = oc[Math.floor(orn() * oc.length)];
      px.circle(g, ox, Math.round(oy), 2, col); PX(g, ox - 1, Math.round(oy) - 1, '#fff');
    }
    // bulbs
    var tw = G_reduce() ? 0 : 1;
    for (i = 0; i < bulbs.length; i++) {
      var b = bulbs[i], on = lightK > b.f;
      if (on) {
        var tws = tw ? (0.65 + 0.35 * Math.sin(t * 3 + b.ph)) : 1;
        g.save(); g.globalAlpha = 0.28 * tws; R(g, b.x - 2, b.y - 2, 5, 5, b.col); g.restore();
        R(g, b.x - 1, b.y - 1, 2, 2, b.col); PX(g, b.x - 1, b.y - 1, '#ffffff');
      } else {
        R(g, b.x - 1, b.y - 1, 2, 2, px.mix(b.col, '#0a1018', 0.7));
      }
    }
    // star
    var sx = cx, sy = top - 2, starOn = lightK > 0.97, pulse = starOn ? (Math.floor(t * 4) & 1) : 0;
    var sc = starOn ? P.goldPale : '#6b6240';
    R(g, sx - 1, sy - 5, 3, 11, sc); R(g, sx - 5, sy - 1, 11, 3, sc); R(g, sx - 3, sy - 3, 7, 7, starOn ? P.gold : '#59502f');
    PX(g, sx, sy, '#fff');
    if (starOn) { for (i = 0; i < 4; i++) { var ang = i * Math.PI / 2 + Math.PI / 4; R(g, sx + Math.round(Math.cos(ang) * (8 + pulse * 2)), sy + Math.round(Math.sin(ang) * (8 + pulse * 2)), 1, 1, P.goldPale); } R(g, sx - 9 - pulse * 2, sy, 3, 1, P.goldPale); R(g, sx + 7 + pulse * 2, sy, 3, 1, P.goldPale); }
    // glow
    if (glowK > 0) {
      var ga = 0.1 * glowK + 0.015 * Math.sin(t * 2) * glowK;
      g.save(); g.globalAlpha = ga; px.ellipse(g, cx, base - H * 0.5, W * 0.85, H * 0.62, '#FFD98A'); g.globalAlpha = ga * 0.7; px.ellipse(g, cx, base - H * 0.5, W * 0.55, H * 0.46, '#FFE9B0'); g.restore();
    }
  }
  function G_reduce() { return DNY.Game.reduce; }

  /* ---------- rink + skaters ---------- */
  function drawRink(g, t, lightK) {
    var k = L.g.rink;
    px.ellipse(g, k.cx, k.cy + 2, k.rx + 3, k.ry + 2, '#10181f');
    px.ellipse(g, k.cx, k.cy, k.rx + 2, k.ry + 1, '#43291C');           // wooden boards
    px.ellipse(g, k.cx, k.cy, k.rx, k.ry, '#9fc0d4');                     // ice
    px.ellipse(g, k.cx, k.cy + 1, k.rx - 2, k.ry - 2, '#7aa3bc');
    // scratches
    var r = px.rng(3);
    for (var i = 0; i < 14; i++) { var a = r() * 6.28, rr = r() * 0.8; var x = k.cx + Math.cos(a) * k.rx * rr, y = k.cy + Math.sin(a) * k.ry * rr; R(g, x, y, 3 + Math.floor(r() * 6), 1, 'rgba(255,255,255,0.35)'); }
    // reflections of the tree lights
    if (lightK > 0) for (var j = 0; j < bulbs.length; j += 3) {
      var b = bulbs[j]; if (lightK <= b.f) continue;
      var d = (b.f) * 18; g.save(); g.globalAlpha = 0.2; R(g, b.x, k.cy - 4 + d * 0.15, 1, 2 + Math.round(b.f * 3), b.col); g.restore();
    }
    // skaters (clipped by drawing order only; they stay inside the ellipse)
    skaters.forEach(function (s) {
      var a = s.a, x = k.cx + Math.cos(a) * (k.rx - 10) * s.rx, y = k.cy + Math.sin(a) * (k.ry - 4) * s.rx;
      var dir = s.v > 0 ? 1 : -1, strideN = Math.floor(t * 4 + s.a) & 1;
      var behind = Math.sin(a) < 0;
      // trail
      g.save(); g.globalAlpha = 0.35; for (var q = 1; q < 6; q++) { var a2 = a - s.v * 0.06 * q; R(g, k.cx + Math.cos(a2) * (k.rx - 10) * s.rx, k.cy + Math.sin(a2) * (k.ry - 4) * s.rx + 1, 1, 1, '#fff'); } g.restore();
      R(g, x - 1, y - 8, 4, 5, s.col);                                  // coat
      R(g, x, y - 11, 3, 3, '#E8C9A3'); R(g, x, y - 12, 3, 1, '#43291C'); // head + hair
      R(g, x - 1, y - 9, 5, 1, s.sc);                                   // scarf
      R(g, x - 1 + strideN, y - 3, 1, 3, '#27394c'); R(g, x + 2 - strideN, y - 3, 1, 3, '#27394c');
      R(g, x - 2, y, 3, 1, '#c9d5de'); R(g, x + 2, y, 3, 1, '#c9d5de');
    });
  }

  /* ---------- stalls ---------- */
  function drawStall(g, s, kind, t, hot) {
    var x = s.x, y = s.y, w = s.w, h = s.h;
    g.save(); g.globalAlpha = 0.35; R(g, x + 2, y + h, w, 3, P.ink); g.restore();
    R(g, x + 2, y + 10, 2, h - 10, '#43291C'); R(g, x + w - 4, y + 10, 2, h - 10, '#43291C');
    R(g, x + 3, y + 18, w - 6, h - 18, '#6B4430'); R(g, x + 3, y + 18, w - 6, 2, '#92613F'); R(g, x + 3, y + h - 3, w - 6, 3, '#43291C');
    R(g, x + 4, y + 11, w - 8, 7, '#2a1a10');                           // dark back
    // wares
    if (kind === 'ornaments') {
      for (var i = 0; i < 6; i++) { var ox = x + 7 + i * 6; R(g, ox, y + 11, 1, 3 + (i % 2) * 2, P.ink); px.circle(g, ox, y + 15 + (i % 2) * 2, 2, [P.pink, P.gold, '#B3263E', P.cream, P.sage, P.pink][i]); PX(g, ox - 1, y + 14 + (i % 2) * 2, '#fff'); }
    } else {
      for (var j = 0; j < 4; j++) { R(g, x + 8 + j * 9, y + 13, 5, 5, ['#F0E8D8', P.pink, P.sage, P.gold][j]); R(g, x + 9 + j * 9, y + 11, 3, 2, '#43291C'); }
    }
    // striped awning
    for (var k = 0; k < w; k += 4) R(g, x + k, y + 2, 4, 8, (k / 4) & 1 ? P.burgundy : P.cream);
    R(g, x - 1, y + 1, w + 2, 2, P.ink); R(g, x - 1, y + 10, w + 2, 1, P.ink);
    for (k = 0; k < w; k += 4) R(g, x + k + 1, y + 11, 2, 1, (k / 4) & 1 ? P.burgundy : P.cream);
    R(g, x + w / 2 - 1, y - 3, 2, 5, '#43291C');
    // lamp bulbs on the awning edge
    for (k = 3; k < w; k += 8) { var on = ((Math.floor(t * 2) + k) % 3) !== 0; R(g, x + k, y + 12, 2, 2, on ? P.goldPale : '#6a5a3a'); }
    g.save(); g.globalAlpha = 0.1; px.ellipse(g, x + w / 2, y + 22, 34, 16, '#FFD98A'); g.restore();
    if (hot) { g.save(); g.globalAlpha = 0.12; R(g, x, y, w, h, P.gold); g.restore(); }
  }

  function drawGlobeOnStall(g, t, hot) {
    var gb = L.g.globe, x = gb.x, y = gb.y;
    // base
    R(g, x + 1, y + 11, 12, 5, '#713545'); R(g, x + 1, y + 11, 12, 1, '#9B4B61'); R(g, x + 2, y + 15, 10, 1, '#3d1824');
    // dome
    px.circle(g, x + 7, y + 6, 6, 'rgba(200,225,240,0.45)'); px.circle(g, x + 7, y + 6, 5, 'rgba(120,160,190,0.35)');
    PX(g, x + 4, y + 3, '#fff'); PX(g, x + 5, y + 2, '#fff');
    // tiny scene + snow
    R(g, x + 4, y + 8, 7, 2, '#F0E8D8'); R(g, x + 6, y + 6, 3, 2, '#F0E8D8'); PX(g, x + 7, y + 5, P.gold);
    for (var i = 0; i < 5; i++) { var fx = x + 3 + ((i * 5 + Math.floor(t * 8 + i * 3)) % 9), fy = y + 2 + ((i * 3 + Math.floor(t * 6)) % 7); PX(g, fx, fy, '#fff'); }
    if (hot || Math.floor(t * 1.5) % 4 === 0) { g.save(); g.globalAlpha = 0.6; PX(g, x + 11, y + 1, P.goldPale); PX(g, x + 11, y, P.goldPale); PX(g, x + 11, y + 2, P.goldPale); PX(g, x + 10, y + 1, P.goldPale); PX(g, x + 12, y + 1, P.goldPale); g.restore(); }
  }

  /* ---------- shop window animations ---------- */
  function drawWindows(g, t, lit) {
    var w = L.winL, i;
    // left window: toy train circling a tiny tree
    R(g, w.wx + 6, w.wy + 24, w.ww - 12, 1, '#2a1a10');
    var trk = w.ww - 14, tx = w.wx + 7 + Math.floor((t * 14) % trk);
    R(g, tx, w.wy + 20, 6, 4, '#B3263E'); R(g, tx + 1, w.wy + 18, 3, 2, '#B3263E'); R(g, tx + 6, w.wy + 21, 4, 3, P.gold); R(g, tx + 10, w.wy + 21, 4, 3, P.sage); PX(g, tx + 1, w.wy + 24, P.ink); PX(g, tx + 5, w.wy + 24, P.ink); PX(g, tx + 8, w.wy + 24, P.ink);
    var tc = w.wx + Math.round(w.ww / 2) + 4;
    for (i = 0; i < 4; i++) R(g, tc - 2 - i, w.wy + 8 + i * 4, 5 + i * 2, 4, i & 1 ? '#244a3a' : '#2f6650');
    PX(g, tc, w.wy + 6, P.gold); R(g, tc - 1, w.wy + 7, 3, 1, P.gold);
    // paper snowflake mobile
    for (i = 0; i < 3; i++) { var fx = w.wx + 6 + i * 11, fy = w.wy + 3 + Math.round(Math.sin(t * 1.5 + i) * 1.5); R(g, fx, w.wy, 1, fy - w.wy, 'rgba(10,16,24,0.6)'); px.sparkle(g, fx, fy + 1, 2, P.cream); }
    // right window: wreath, gift stack, twinkling garland
    var v = L.winR;
    A.wreath(g, v.wx + 12, v.wy + 12, 6, t);
    A.stringLights(g, v.wx + 2, v.wy + 4, v.wx + v.ww - 2, v.wy + 4, 3, t, [P.pink, P.gold, P.cream], 2);
    R(g, v.wx + v.ww - 22, v.wy + 15, 8, 8, P.sage); R(g, v.wx + v.ww - 19, v.wy + 15, 2, 8, P.cream);
    R(g, v.wx + v.ww - 14, v.wy + 18, 9, 5, '#B3263E'); R(g, v.wx + v.ww - 10, v.wy + 18, 2, 5, P.gold);
    // warm window glow spilling onto the snow
    g.save(); g.globalAlpha = 0.07; R(g, w.wx - 4, L.g.ground, w.ww + 8, 10, '#FFD98A'); R(g, v.wx - 4, L.g.ground, v.ww + 8, 10, '#FFD98A'); g.restore();
  }

  function drawLamp(g, x, t) {
    var y = L.g.ground + (L.g.portrait ? 22 : 18);
    R(g, x, y - 34, 2, 34, '#0c141d'); R(g, x - 1, y - 2, 4, 2, '#0c141d');
    R(g, x - 3, y - 38, 8, 5, '#FFE7A5'); R(g, x - 3, y - 39, 8, 1, P.ink); R(g, x - 2, y - 33, 6, 1, P.ink);
    g.save(); g.globalAlpha = 0.09; px.ellipse(g, x + 1, y - 35, 16, 12, '#FFD98A'); g.restore();
  }

  /* ---------- presents ---------- */
  var PRESENT_SPRITE = ['present1', 'present2', 'present3'];
  function drawPresent(g, id, r, t, visible) {
    if (!visible) return;
    var icon = px.icon(PRESENT_SPRITE[+id[1] - 1], 1);
    g.drawImage(icon, r.x + 1, r.y + 2 + (Math.floor(t * 1.2) & 1 ? 0 : 0));
  }

  /* ---------- scene ---------- */
  var scene = {
    id: 'christmas', audio: 'christmas',

    enter: function (G, opts) {
      glints = new FX.Glints();
      var lit = Save.flag('xmas_lit');
      st = { lightK: lit ? 1.01 : 0, lighting: false, lt: 0, dim: lit ? 0 : 0.34, globeHover: 0, finale: 0, finaleOn: false, clueOpen: false };
      if (Inv.count(['p1', 'p2', 'p3']) === 3 && !Save.flag('xmas_end')) G.after(1.0, function () { startFinale(G); });
    },
    exit: function () {},

    layout: function (G, W, H) { build(W, H); },

    hotspots: function (G, W, H) {
      if (!L) return [];
      var g0 = L.g, out = [];
      var found = function (id) { return Save.hasItem(id); };
      out.push({ id: 'tree', label: 'CHRISTMAS TREE', aria: st.lightK > 1 ? 'The Christmas tree, lit' : 'The Christmas tree, tap to light it', hint: !Save.flag('xmas_lit'), done: Save.flag('xmas_lit'), x: g0.cx - Math.round(g0.treeW / 2), y: g0.treeTop - 6, w: g0.treeW, h: g0.treeH + 10, onActivate: function () { lightTree(G); } });
      out.push({ id: 'globe', label: 'SNOW GLOBE', aria: 'Snow globe on the market stall', hint: !Save.flag('xmas_globe'), done: Save.flag('xmas_globe'), x: g0.globe.x - 2, y: g0.globe.y - 2, w: g0.globe.w + 4, h: g0.globe.h + 4, pad: 4, onActivate: function () { openGlobe(G); } });
      if (!found('p1') && Save.flag('xmas_lit')) out.push({ id: 'p1', label: 'PRESENT', aria: 'A present under the tree', hint: true, x: g0.p1.x, y: g0.p1.y, w: g0.p1.w, h: g0.p1.h, pad: 5, onActivate: function (h) { openPresent(G, 'p1', g0.p1); } });
      if (!found('p2')) out.push({ id: 'p2', label: 'PRESENT', aria: 'A present in the shop window', hint: true, x: g0.p2.x, y: g0.p2.y, w: g0.p2.w, h: g0.p2.h, pad: 5, onActivate: function () { openPresent(G, 'p2', g0.p2); } });
      if (!found('p3')) out.push({ id: 'p3', label: 'PRESENT', aria: 'A present behind the market stall', hint: true, x: g0.p3.x, y: g0.p3.y, w: g0.p3.w, h: g0.p3.h, pad: 5, onActivate: function () { openPresent(G, 'p3', g0.p3); } });
      return out;
    },

    update: function (dt, t, G) {
      snow.update(dt, t); glints.update(dt); steamA.update(dt, t); steamB.update(dt, t);
      skaters.forEach(function (s) { s.a += s.v * dt * (G.reduce ? 0.5 : 1) * 0.5; });
      if (st.finaleOn) {
        st.finale += dt;
        if (Math.random() < 0.6) glints.burst(L.g.cx + (Math.random() - 0.5) * L.g.treeW, L.g.treeTop + Math.random() * L.g.treeH, 1, Math.random() < 0.5 ? P.goldPale : P.pink, 0.6);
        if (st.finale > 3.4 && !st.clueOpen) { st.clueOpen = true; allFound(G); }
      }
      if (st.lighting) {
        st.lt += dt; var k = px.clamp(st.lt / 5.2, 0, 1);
        st.lightK = k * 1.02; st.dim = 0.34 * (1 - px.ease(k));
        // sparkle travels with the lights
        var b = bulbs[Math.min(bulbs.length - 1, Math.floor(k * bulbs.length))];
        if (b && Math.random() < 0.8) glints.burst(b.x, b.y, 1, b.col, 0.5);
        if (st.lt > 5.2) { st.lighting = false; st.lightK = 1.01; st.dim = 0; G.refreshSceneHotspots(); DNY.Audio.sfx('bell'); glints.burst(L.g.cx, L.g.treeTop - 2, 26, P.goldPale, 1.4); }
      }
    },

    draw: function (g, t, dt, G) {
      var W = G.W, H = G.H, g0 = L.g;
      g.drawImage(far, 0, 0);
      A.stars(g, W, g0.ground * 0.55, t, 8, Math.round(W / 9));
      g.drawImage(near, 0, 0);
      drawWindows(g, t, true);
      var lk = px.clamp(st.lightK, 0, 1), glowK = px.clamp(st.lightK * 1.2, 0, 1);
      // tree behind rink
      drawTree(g, t, st.lightK, glowK);
      // string lights over the plaza come on with the tree
      var sl = g0.treeTop + 6;
      var prevAlpha = g.globalAlpha; g.globalAlpha = 0.35 + 0.65 * lk;
      A.stringLights(g, g0.shopL.x + g0.shopL.w - 6, g0.ground - 62, g0.cx - 6, sl - 4, 8, lk > 0.5 ? t : 0, [P.gold, P.pink, P.cream], 5);
      A.stringLights(g, g0.cx + 6, sl - 4, g0.shopR.x + 6, g0.ground - 62, 8, lk > 0.5 ? t : 0, [P.cream, P.pink, P.gold], 8);
      g.globalAlpha = prevAlpha;
      // lamps
      drawLamp(g, Math.round(g0.cx - g0.rink.rx - 4), t); drawLamp(g, Math.round(g0.cx + g0.rink.rx + 3), t);
      drawRink(g, t, lk);
      // presents that are still hidden
      var hov = DNY.Interact.hover;
      ['p1', 'p2', 'p3'].forEach(function (id) {
        if (Save.hasItem(id)) return;
        if (id === 'p1' && !Save.flag('xmas_lit')) return;
        drawPresent(g, id, g0[id], t, true);
      });
      drawStall(g, g0.stallL, 'ornaments', t, hov && hov.id === 'globe');
      drawStall(g, g0.stallR, 'mugs', t, false);
      drawGlobeOnStall(g, t, hov && hov.id === 'globe');
      // Keep the third present in front of the stall so it cannot be occluded
      if (!Save.hasItem('p3')) drawPresent(g, 'p3', g0.p3, t, true);
      // hot drink steam
      steamA.draw(g); steamB.draw(g);
      // a gold shimmer on the star + snow
      glints.draw(g);
      snow.draw(g, 0.95);
      if (st.finaleOn) { var fk = px.clamp(st.finale / 2.2, 0, 1); FX.glow(g, g0.cx, g0.treeTop + 2, 30 + fk * 70 + Math.sin(t * 6) * 3, '#FFE9A8', 0.25 * fk); FX.glow(g, g0.cx, g0.treeTop + g0.treeH * 0.5, 40 + fk * 80, '#FFD58A', 0.12 * fk); px.sparkle(g, g0.cx, g0.treeTop - 2, 3 + (Math.floor(t * 6) & 1), P.goldPale); }
      // dim until the tree is lit
      if (st.dim > 0.005) { g.save(); g.globalAlpha = st.dim; R(g, 0, 0, W, H, '#050a12'); g.restore(); }
      // warmth after lighting
      if (lk > 0) { g.save(); g.globalAlpha = 0.045 * lk; R(g, 0, 0, W, H, '#FFB866'); g.restore(); }
      g.drawImage(FX.vignette(W, H, 0.8), 0, 0);
    }
  };

  /* ---------- interactions ---------- */
  function lightTree(G) {
    if (st.lighting) return;
    if (Save.flag('xmas_lit')) { glints.burst(L.g.cx, L.g.treeTop + 20, 14, P.goldPale, 1); DNY.Audio.sfx('sparkle'); return; }
    st.lighting = true; st.lt = 0; Save.flag('xmas_lit', true);
    DNY.Audio.sfx('lights');
    G.after(1.6, function () { DNY.Audio.sfx('sparkle'); });
    G.refreshSceneHotspots();
    UI.announce('The tree lights come on, one by one.');
  }

  function openPresent(G, id, r) {
    if (Save.hasItem(id)) return;
    var from = G.toScreen(r.x + r.w / 2, r.y + r.h / 2);
    glints.burst(r.x + r.w / 2, r.y + r.h / 2, 16, P.goldPale, 1);
    Save.state.presents[id] = true;
    Inv.collect(id, {}, from, function () {
      G.refreshSceneHotspots();
      showGift(id, function () {
        var n = Inv.count(['p1', 'p2', 'p3']);
        if (n === 3) startFinale(G);
      });
    });
  }

  function showGift(id, onClose) {
    var d = Inv.presentDef(id), J = DNY.data.jokes;
    if (d.type === 'photo') return UI.showMemory(d.memory || 'present-photo', { onClose: onClose });
    if (d.type === 'joke') return UI.note({ label: 'Inside joke', icon: 'joke', iconScale: 7, text: J[d.joke] || d.text || '[EDIT: inside joke missing in data/jokes.js]', onClose: onClose });
    return UI.note({ label: 'A note', icon: 'note', iconScale: 7, text: d.text, onClose: onClose });
  }

  function startFinale(G) {
    if (st.finaleOn || Save.flag('xmas_end')) return;
    if (!Save.flag('xmas_lit')) { Save.flag('xmas_lit', true); st.lightK = 1.01; st.dim = 0; }
    st.finaleOn = true; st.finale = 0; DNY.Audio.sfx('lights'); G.after(0.8, function () { DNY.Audio.sfx('bell'); });
    UI.announce('The tree glows brighter than ever.');
  }

  function allFound(G) {
    var clue = DNY.data.birthday.clues.toRooftop, went = false;
    DNY.Audio.sfx('chime');
    UI.modal({
      label: 'A clue', dark: false,
      build: function (api) {
        var c = UI.el('div', 'note-card center', api.frame);
        c.appendChild(px.pxIcon('present1', 6));
        var body = UI.el('div', null, c); body.style.textAlign = 'center'; body.style.maxWidth = '30ch';
        body.appendChild(UI.editableText(clue.join('\n'), 'hand'));
        var f = api.foot();
        f.appendChild(UI.btn({ icon: 'right', label: 'GO', aria: 'Go up to the rooftop', cls: 'pxbtn primary big', scale: 4, textScale: 3, onClick: function () { went = true; api.close(true); Save.flag('xmas_end', true); Save.unlock('rooftop'); Save.save(true); G.goto('rooftop'); } }));
      },
      onClose: function () { if (!went) { Save.flag('xmas_end', true); st.finaleOn = false; var had = Save.isUnlocked('rooftop'); Save.unlock('rooftop'); Save.save(true); if (!had) setTimeout(function () { DNY.Nav.reveal('rooftop'); }, 150); } }
    });
  }

  /* ---------- the snow globe ---------- */
  function openGlobe(G) {
    var raf = 0, flakes = [], energy = 0, shaken = Save.flag('xmas_globe'), last = null, hintT = 0, sparkT = 0;
    var CW = 120, CH = 130, cx = 60, cy = 56, rad = 44;
    var cv, g, firstShake = false;
    UI.modal({
      label: 'Snow globe', dark: true,
      build: function (api) {
        var c = UI.el('div', 'center globe-wrap', api.frame);
        cv = UI.el('canvas', null, c); cv.width = CW; cv.height = CH; g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
        cv.tabIndex = 0; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'A snow globe. Drag across it, or press the shake button, to swirl the snow.');
        cv.style.width = 'min(70vw, 340px, 46vh)';
        for (var i = 0; i < 120; i++) flakes.push({ x: cx + (Math.random() - 0.5) * 60, y: cy + 30 - Math.random() * 6, vx: 0, vy: 0, s: Math.random() < 0.2 ? 2 : 1 });
        var shake = function (amt) { energy = Math.min(14, energy + amt); DNY.Audio.sfx('shake'); };
        cv.addEventListener('pointerdown', function (e) { cv.setPointerCapture && cv.setPointerCapture(e.pointerId); last = { x: e.clientX, y: e.clientY }; });
        cv.addEventListener('pointermove', function (e) {
          if (!last) return; var d = Math.abs(e.clientX - last.x) + Math.abs(e.clientY - last.y); last = { x: e.clientX, y: e.clientY };
          if (d > 0) { energy = Math.min(14, energy + d * 0.06); if (Math.random() < 0.08) DNY.Audio.sfx('shake'); }
        });
        var up = function () { last = null; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
        cv.addEventListener('keydown', function (e) { if (e.key === ' ' || e.key === 'Enter') { shake(7); e.preventDefault(); } });
        var f = api.foot();
        f.appendChild(UI.btn({ icon: 'replay', aria: 'Shake the snow globe', cls: 'pxbtn primary big', scale: 4, onClick: function () { shake(8); } }));
        var step = function (now) {
          if (api.closed) return;
          draw(now / 1000);
          raf = requestAnimationFrame(step);
        };
        raf = requestAnimationFrame(step);
      },
      onClose: function () { cancelAnimationFrame(raf); G.refreshSceneHotspots(); }
    });

    function draw(t) {
      var dt = 1 / 60;
      // physics
      energy *= 0.985;
      for (var i = 0; i < flakes.length; i++) {
        var f = flakes[i];
        f.vx += (Math.random() - 0.5) * energy * 0.08 + Math.sin(t * 2 + i) * energy * 0.004;
        f.vy += (Math.random() - 0.5) * energy * 0.08 - energy * 0.012;
        f.vy += 0.018; f.vx *= 0.97; f.vy *= 0.975;
        f.x += f.vx; f.y += f.vy;
        var dx = f.x - cx, dy = f.y - cy, d = Math.sqrt(dx * dx + dy * dy);
        if (d > rad - 3) { f.x = cx + dx / d * (rad - 3); f.y = cy + dy / d * (rad - 3); f.vx *= -0.3; f.vy *= -0.3; }
        var floor = cy + 30 - Math.max(0, 6 - Math.abs(f.x - cx) * 0.1);
        if (f.y > floor) { f.y = floor; f.vy = 0; f.vx *= 0.5; }
      }
      if (energy > 4 && !shaken) { shaken = true; firstShake = true; Save.flag('xmas_globe', true); snow.density = 1.5; reseedSnow(G); UI.announce('The snow outside is falling harder now.'); }
      if (firstShake) sparkT = Math.min(1, sparkT + dt * 0.5);
      // draw
      g.clearRect(0, 0, CW, CH);
      // wooden base
      R(g, cx - 34, 100, 68, 20, '#713545'); R(g, cx - 34, 100, 68, 2, '#9B4B61'); R(g, cx - 34, 118, 68, 2, '#3d1824');
      R(g, cx - 28, 106, 56, 8, '#43161f'); for (var b = 0; b < 56; b += 7) { R(g, cx - 28 + b, 108, 3, 4, P.gold); }
      R(g, cx - 38, 118, 76, 5, '#43291C'); R(g, cx - 38, 118, 76, 1, '#92613F');
      // glass interior (night sky)
      for (var y = -rad; y <= rad; y++) {
        var w = Math.round(Math.sqrt(rad * rad - y * y));
        var u = (y + rad) / (rad * 2), col = px.mix('#0d1b2c', '#2d4966', u);
        R(g, cx - w, cy + y, w * 2 + 1, 1, col);
      }
      // stars + tiny skyline
      for (var s = 0; s < 14; s++) { var sx = cx - 30 + (s * 37) % 60, sy = cy - 36 + (s * 23) % 28; if (Math.hypot(sx - cx, sy - cy) < rad - 4) PX(g, sx, sy, (Math.floor(t * 2 + s) % 3) ? P.cream : P.goldPale); }
      var sk = [[-26, 14], [-20, 22], [-13, 16], [14, 20], [20, 14], [26, 22]];
      sk.forEach(function (b) { R(g, cx + b[0] - 3, cy + 30 - b[1], 6, b[1], '#10202f'); for (var q = 0; q < 3; q++) if ((q + b[0]) % 2) PX(g, cx + b[0], cy + 30 - b[1] + 3 + q * 4, P.gold); });
      // snowy rooftop
      for (var x = -rad; x <= rad; x++) { var hh = Math.round(6 - Math.abs(x) * 0.12); if (Math.hypot(x, 30) < rad - 1) R(g, cx + x, cy + 30 - hh, 1, hh + 6, '#F0E8D8'); }
      // table, two chairs, string lights
      R(g, cx - 8, cy + 18, 16, 2, '#92613F'); R(g, cx - 7, cy + 20, 2, 7, '#6B4430'); R(g, cx + 5, cy + 20, 2, 7, '#6B4430');
      R(g, cx - 14, cy + 20, 4, 3, '#43291C'); R(g, cx - 14, cy + 23, 1, 4, '#43291C'); R(g, cx + 10, cy + 20, 4, 3, '#43291C'); R(g, cx + 13, cy + 23, 1, 4, '#43291C');
      px.line(g, cx - 28, cy + 8, cx, cy + 12, '#2A3340'); px.line(g, cx, cy + 12, cx + 28, cy + 8, '#2A3340');
      for (var l = 0; l < 7; l++) { var lx = cx - 26 + l * 8.7, ly = cy + 8 + Math.round(Math.sin(l / 6 * Math.PI) * 4); R(g, lx, ly, 2, 2, ((Math.floor(t * 2) + l) % 3) ? P.gold : '#6a5a3a'); }
      // a tiny gold star appears after the first shake
      if (shaken) { var pul = Math.floor(t * 3) & 1; px.sparkle(g, cx, cy - 22, 2 + pul, P.goldPale); PX(g, cx, cy - 22, '#fff'); }
      // a candle on the table
      R(g, cx - 1, cy + 14, 2, 4, P.cream); PX(g, cx, cy + 13, (Math.floor(t * 8) & 1) ? P.gold : '#F2B66B');
      // snow
      for (var k = 0; k < flakes.length; k++) { var fl = flakes[k]; R(g, fl.x, fl.y, fl.s, fl.s, '#fff'); }
      // glass rim, highlight
      for (var a = 0; a < 6.283; a += 0.02) { var gx = cx + Math.cos(a) * rad, gy = cy + Math.sin(a) * rad; PX(g, gx, gy, 'rgba(200,225,240,0.65)'); }
      for (var h = 0; h < 14; h++) PX(g, cx - 26 + h * 0.4, cy - 30 + h, 'rgba(255,255,255,0.45)'); PX(g, cx - 24, cy - 32, '#fff');
      // hint: a hand with arrows until shaken
      if (!shaken) { var off = Math.round(Math.sin(t * 5) * 10); g.drawImage(px.icon('hand', 1), cx - 7 + off, 84); g.drawImage(px.icon('left', 1), cx - 38, 92); g.drawImage(px.icon('right', 1), cx + 24, 92); }
    }
  }

  function reseedSnow(G) {
    // heavier snowfall outside after the globe was shaken
    snow = new FX.Snow({ W: L.g.W, H: L.g.H, ground: L.g.ground + 18, density: G.reduce ? 0.7 : 1.6, wind: 6 });
    DNY.Audio.sfx('sparkle');
  }

  DNY.Game.register(scene);
})(window.DNY = window.DNY || {});
