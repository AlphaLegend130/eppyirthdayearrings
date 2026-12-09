/* ============================================================
   cinematic.js — widescreen cutscenes between places.
   Letterbox bars, parallax, a little walking silhouette, title cards.
   G.goto() asks Cine.route(from, to); if a cutscene exists it plays,
   then the destination fades in. Tap anywhere to skip.
   ============================================================ */
(function (DNY) {
  'use strict';
  var px = DNY.px, P = DNY.P, R = px.R, PX = px.PX, clamp = px.clamp, lerp = px.lerp, ease = px.ease;

  var Cine = DNY.Cine = { cur: null };

  var TITLES = { subway: ['THE STATION', 'WHERE IT BEGINS'], street: ['42ND STREET', 'RAIN AND NEON'], florist: ['THE FLOWER DISTRICT', 'SOMETHING IN BLOOM'],
    sushi: ['KOTO SUSHI', 'SOMETHING WARM'], christmas: ['FIFTH AVENUE', 'LIT UP LIKE A HELD BREATH'], rooftop: ['THE ROOFTOP', 'ABOVE IT ALL'] };

  var ROUTES = { 'opening>subway': 'dawn', 'subway>street': 'ride', 'street>florist': 'walkRain', 'florist>sushi': 'walkLantern', 'sushi>christmas': 'taxi', 'christmas>rooftop': 'rise' };
  Cine.route = function (from, to) { if (!from || from === to) return null; if (to === 'opening') return null; return ROUTES[from + '>' + to] || 'travel'; };

  /* ---------- cached art ---------- */
  var cache = {};
  function skyline(seed, w, h, body, win, dens, minH, varH) {
    var key = [seed, w, h, body, win].join('|'); if (cache[key]) return cache[key];
    var c = px.makeCanvas(w, h), g = c.g, r = px.rng(seed), x = 0;
    while (x < w) {
      var bw = 10 + Math.floor(r() * 18), bh = minH + Math.floor(r() * varH);
      R(g, x, h - bh, bw, bh, body); R(g, x, h - bh, bw, 1, px.mix(body, '#9fb4c8', 0.18));
      if (r() < 0.25) R(g, x + Math.floor(bw / 2), h - bh - 5, 1, 5, body);
      for (var yy = h - bh + 3; yy < h - 2; yy += 4) for (var xx = x + 2; xx < x + bw - 2; xx += 3) if (r() < dens) PX(g, xx, yy, r() < 0.5 ? win : P.goldPale);
      x += bw + (r() < 0.3 ? 1 : 0);
    }
    cache[key] = c.c; return c.c;
  }
  function tiled(g, img, off, y, W) { var w = img.width, o = ((off % w) + w) % w; for (var x = -o; x < W; x += w) g.drawImage(img, Math.round(x), y); }
  function sky(g, W, h, a, b, steps) { px.ditherGradient(g, 0, 0, W, h, a, b, steps || 9); }
  function stars(g, W, h, t, n) { var r = px.rng(9); for (var i = 0; i < n; i++) { var x = Math.floor(r() * W), y = Math.floor(r() * h * 0.7); if ((Math.floor(t * 2 + i) % 5) !== 0) PX(g, x, y, i % 4 ? P.cream : P.goldPale); } }

  // the little walker. x,y = feet. step: walk phase
  function girl(g, x, y, step, o) {
    o = o || {}; x = Math.round(x); y = Math.round(y);
    var f = Math.floor(step) & 1, bob = f ? 0 : -1, sc = o.coat || '#B9647F';
    g.save(); g.globalAlpha = 0.3; R(g, x - 5, y, 10, 1, P.ink); g.restore();
    R(g, x - 2 + (f ? 1 : 0), y - 5, 2, 5, '#1d2b3a'); R(g, x + (f ? -1 : 1), y - 5, 2, 5, '#2a3a4e');
    R(g, x - 3, y - 14 + bob, 7, 10, sc); R(g, x - 3, y - 14 + bob, 7, 1, px.mix(sc, '#ffffff', 0.25)); R(g, x - 3, y - 6 + bob, 7, 1, px.mix(sc, '#000000', 0.3));
    R(g, x - 3, y - 15 + bob, 7, 2, P.cream); R(g, x + 3, y - 14 + bob, 2, 5, P.cream);
    R(g, x - 2, y - 19 + bob, 5, 4, '#E8C9A3'); R(g, x - 3, y - 20 + bob, 6, 3, '#2a1c21'); R(g, x - 3, y - 18 + bob, 2, 4, '#2a1c21');
    PX(g, x + 2, y - 16 + bob, P.gold);                       // her earring
    if (o.bouquet) { R(g, x + 4, y - 11 + bob, 3, 5, P.cream); R(g, x + 3, y - 14 + bob, 5, 3, P.pink); PX(g, x + 5, y - 15 + bob, P.red); }
    if (o.umbrella) { px.ellipse(g, x + 1, y - 27, 11, 5, '#2a1c21'); R(g, x - 10, y - 25, 22, 1, '#2a1c21'); R(g, x + 1, y - 26, 1, 12, '#2a1c21'); PX(g, x - 6, y - 27, '#5a4650'); PX(g, x + 5, y - 28, '#5a4650'); }
  }
  function titleCard(g, W, H, a, big, small, y) {
    if (a <= 0) return; var sc = W >= 360 ? 2 : 1; g.save(); g.globalAlpha = clamp(a, 0, 1);
    px.text(g, big, W / 2, y, P.cream, sc + 1, { align: 'center', shadow: 'rgba(0,0,0,.6)' });
    R(g, W / 2 - 18, y + (sc + 1) * 7, 36, 1, P.gold);
    px.text(g, small, W / 2, y + (sc + 1) * 7 + 5, P.gold, sc, { align: 'center', shadow: 'rgba(0,0,0,.6)' }); g.restore();
  }
  function caption(g, W, vh, a, str) { if (a <= 0) return; g.save(); g.globalAlpha = clamp(a, 0, 1); px.text(g, str, W / 2, vh - 14, P.cream, W >= 360 ? 2 : 1, { align: 'center', shadow: 'rgba(0,0,0,.7)' }); g.restore(); }
  function grain(g, W, H, t) { var r = px.rng(Math.floor(t * 12)); g.save(); g.globalAlpha = 0.07; for (var i = 0; i < 40; i++) PX(g, Math.floor(r() * W), Math.floor(r() * H), '#fff'); g.restore(); }

  /* ---------- the cutscenes: f(g, t, W, h, S) draws inside a W x h view ---------- */
  var SCENES = {};

  SCENES.dawn = { dur: 7.5, setup: function (S, W, h) { S.snow = new DNY.FX.Snow({ W: W, H: h, density: 0.9, wind: 4 }); }, draw: function (g, t, W, h, S) {
    var k = ease(t / 6.2);
    sky(g, W, h, '#05080f', '#1c2d44', 10); stars(g, W, h * 0.6, t, 40);
    // moon
    px.circle(g, Math.round(W * 0.78), Math.round(h * 0.2 + k * 6), 9, '#e9efe8'); px.circle(g, Math.round(W * 0.78) + 3, Math.round(h * 0.2 + k * 6) - 2, 8, '#cfd9d6');
    var far = skyline(3, 480, 70, '#101c2b', '#3a5370', 0.12, 20, 40), near = skyline(7, 480, 90, '#0a121c', '#7a8da0', 0.22, 30, 50);
    var drop = (1 - k) * 70;
    tiled(g, far, t * 2, Math.round(h * 0.55 + k * 8 - drop * 0.4), W); tiled(g, near, t * 4, Math.round(h * 0.7 + k * 4 - drop * 0.8), W);
    // station roof + warm window slides into frame
    var ry = Math.round(h * 0.86 - drop * 1.1); R(g, 0, ry, W, h, '#0a1018'); R(g, 0, ry, W, 2, '#27394c');
    for (var i = 0; i < 6; i++) { var lx = 20 + i * Math.round(W / 6); R(g, lx, ry + 6, 14, 6, '#f2d9a0'); g.save(); g.globalAlpha = 0.12; R(g, lx - 4, ry + 12, 22, 30, '#f2d9a0'); g.restore(); }
    for (var bd = 0; bd < 5; bd++) { var bx2 = ((t * 22 + bd * 37) % (W + 40)) - 20, by2 = Math.round(h * 0.22 + bd * 5 + Math.sin(t * 3 + bd) * 2), fl = Math.floor(t * 6 + bd) & 1; PX(g, bx2, by2 + (fl ? 0 : 1), '#cfd9d6'); PX(g, bx2 + 1, by2 + 1, '#cfd9d6'); PX(g, bx2 + 2, by2 + (fl ? 0 : 1), '#cfd9d6'); }
    S.snow.update(1 / 60, t); S.snow.draw(g, 0.9);
    titleCard(g, W, h, ease((t - 1.6) / 1.2) * (1 - ease((t - 6.2) / 1)), 'NEW YORK', DNY.data.birthday.dateLine, Math.round(h * 0.2));
  } };

  SCENES.ride = { dur: 8.5, setup: function (S, W, h) { S.snow = new DNY.FX.Snow({ W: W, H: h, density: 0.5, wind: -30 }); S.off = 0; }, draw: function (g, t, W, h, S) {
    var sp = lerp(70, 8, ease((t - 5) / 3)); S.off += sp / 60;
    sky(g, W, h, '#0a1422', '#34506a', 8);
    var far = skyline(4, 520, 60, '#1a2b3e', '#c8a96a', 0.2, 16, 36), near = skyline(8, 520, 80, '#0d1622', '#e9c77d', 0.3, 24, 44);
    // trees + snow fields early on, skyline later
    var city = ease((t - 1.5) / 4);
    g.save(); g.globalAlpha = 0.35 + 0.65 * city; tiled(g, far, S.off * 0.35, Math.round(h * 0.28), W); tiled(g, near, S.off * 0.8, Math.round(h * 0.22), W); g.restore();
    R(g, 0, Math.round(h * 0.68), W, h, '#cfd9d6'); R(g, 0, Math.round(h * 0.68), W, 2, '#9fb0b8');
    for (var i = 0; i < 14; i++) { var tx = (((i * 53) - S.off * 1.6) % (W + 40) + W + 40) % (W + 40) - 20, ty = Math.round(h * 0.68); R(g, tx, ty - 8, 2, 8, '#2a2f2f'); px.ellipse(g, tx + 1, ty - 11, 5, 5, '#1c3b2e'); R(g, tx - 3, ty - 14, 5, 1, '#f0f5f4'); }
    S.snow.update(1 / 60, t); S.snow.draw(g, 0.8);
    // interior: window frames, wall, seats, straps
    var wx = [Math.round(W * 0.04), Math.round(W * 0.37), Math.round(W * 0.70)], ww = Math.round(W * 0.26), wy = Math.round(h * 0.1), wh = Math.round(h * 0.6);
    g.save();
    // wall = full overlay minus window holes (draw four rects around each)
    var wall = '#3b2c22'; R(g, 0, 0, W, wy, wall); R(g, 0, wy + wh, W, h - wy - wh, wall);
    R(g, 0, wy, wx[0], wh, wall); R(g, wx[0] + ww, wy, wx[1] - wx[0] - ww, wh, wall); R(g, wx[1] + ww, wy, wx[2] - wx[1] - ww, wh, wall); R(g, wx[2] + ww, wy, W - wx[2] - ww, wh, wall);
    g.restore();
    wx.forEach(function (x) { R(g, x - 2, wy - 2, ww + 4, 2, '#6a5a3a'); R(g, x - 2, wy + wh, ww + 4, 3, '#6a5a3a'); R(g, x - 2, wy, 2, wh, '#6a5a3a'); R(g, x + ww, wy, 2, wh, '#6a5a3a'); g.save(); g.globalAlpha = 0.1; R(g, x + 3, wy + 3, 5, wh - 6, '#fff'); g.restore(); });
    for (var y = wy + wh + 4; y < h; y += 5) R(g, 0, y, W, 1, 'rgba(0,0,0,0.18)');
    // route map strip above the windows + two small adverts between them
    R(g, Math.round(W * 0.08), 4, Math.round(W * 0.84), 5, '#1c2f45'); for (var st2 = 0; st2 < 9; st2++) { var sx3 = Math.round(W * 0.1) + st2 * Math.round(W * 0.8 / 8); PX(g, sx3, 6, st2 === 5 ? P.gold : P.cream); if (st2) R(g, sx3 - Math.round(W * 0.1), 6, Math.round(W * 0.1) - 1, 1, '#4a6078'); }
    [Math.round(W * 0.31), Math.round(W * 0.64)].forEach(function (ax, ai) { R(g, ax - 1, wy + 8, 6, 14, P.ink); R(g, ax, wy + 9, 4, 12, ai ? P.pink : P.sage); R(g, ax + 1, wy + 11, 2, 1, P.ink); R(g, ax + 1, wy + 14, 2, 1, P.ink); });
    // ceiling light strip
    R(g, 0, 0, W, 3, '#f6e3b0'); g.save(); g.globalAlpha = 0.12; R(g, 0, 3, W, h * 0.5, '#f6e3b0'); g.restore();
    // seat + her silhouette looking out of the middle window
    var sx = Math.round(W * 0.42), sy = Math.round(h * 0.72);
    R(g, 0, sy, W, h - sy, '#7a2e3e'); R(g, 0, sy, W, 2, '#a64a5e'); for (var q = 0; q < W; q += 22) R(g, q, sy + 2, 1, h - sy, '#5e1f2e');
    R(g, sx - 9, sy - 28, 18, 26, '#2a1c21'); px.circle(g, sx, sy - 26, 6, '#2a1c21'); R(g, sx - 9, sy - 18, 18, 4, P.pink); PX(g, sx + 5, sy - 25, P.gold);
    // swaying straps
    for (var s = 0; s < 8; s++) { var bx = 20 + s * Math.round(W / 8), sw = Math.round(Math.sin(t * 2.4 + s) * (sp > 20 ? 2 : 0.6)); R(g, bx, 3, 1, 8, '#c9d5de'); px.circle(g, bx + sw, 15, 3, '#c9d5de'); px.circle(g, bx + sw, 15, 1, wall); }
    caption(g, W, h, ease((t - 5.4) / 0.8) * (1 - ease((t - 7.6) / 0.6)), 'NEXT STOP: 42ND STREET');
    // dim as train slows into the tunnel mouth
    g.save(); g.globalAlpha = ease((t - 7.3) / 1.1) * 0.9; R(g, 0, 0, W, h, '#0a1018'); g.restore();
  } };

  function walkScene(o) {
    return { dur: 8, setup: function (S, W, h) { S.rain = o.rain ? new DNY.FX.Rain({ W: W, H: h, ground: Math.round(h * 0.78), groundH: Math.round(h * 0.2), wind: -12, density: 0.8 }) : null; S.snow = o.snow ? new DNY.FX.Snow({ W: W, H: h, density: 0.6 }) : null; S.x = 0; S.st = 0; }, draw: function (g, t, W, h, S) {
      var sp = 26 * (1 - ease((t - 6.4) / 1.6) * 0.95); S.x += sp / 60; S.st += sp / 60 * 0.45;
      sky(g, W, h * 0.7, o.sky[0], o.sky[1], 8);
      tiled(g, skyline(11, 520, 70, o.far, o.win, 0.18, 24, 36), S.x * 0.15, Math.round(h * 0.3), W);
      // storefront strip scrolling
      var gy = Math.round(h * 0.78), shopH = Math.round(h * 0.52);
      var strip = cache['strip' + o.name]; if (!strip) {
        var c = px.makeCanvas(640, shopH), sg = c.g, r = px.rng(o.seed), x = 0;
        while (x < 640) {
          var bw = 46 + Math.floor(r() * 34), col = o.bodies[Math.floor(r() * o.bodies.length)];
          R(sg, x, 0, bw, shopH, col); R(sg, x, 0, 1, shopH, 'rgba(0,0,0,.35)'); R(sg, x, 0, bw, 3, 'rgba(255,255,255,.08)');
          for (var wx2 = x + 6; wx2 < x + bw - 12; wx2 += 14) for (var wy2 = 6; wy2 < shopH * 0.45; wy2 += 11) R(sg, wx2, wy2, 7, 6, o.day ? (r() < 0.5 ? '#8fb8d8' : '#6fa0c8') : (r() < 0.55 ? P.goldPale : '#1a2a3a')); if (o.day) R(sg, wx2, wy2, 7, 1, '#d6ecf7');
          var ay = Math.floor(shopH * 0.58); R(sg, x + 3, ay, bw - 6, 14, o.awn[Math.floor(r() * o.awn.length)]);
          for (var a2 = x + 3; a2 < x + bw - 3; a2 += 4) R(sg, a2, ay + 14, 2, 2, o.awn[0]);
          R(sg, x + 5, ay + 17, bw - 10, shopH - ay - 17, '#f2c883'); for (var m = x + 6; m < x + bw - 6; m += 6) R(sg, m, ay + 20, 1, shopH - ay - 20, 'rgba(120,60,20,.25)');
          // brick texture, window frames and sills, shop door, neon sign and gold lettering
          for (var bk = 0; bk < bw * 3; bk++) R(sg, x + 1 + Math.floor(r() * (bw - 2)), 2 + Math.floor(r() * (ay - 6)), 2, 1, r() < 0.5 ? 'rgba(0,0,0,.2)' : 'rgba(255,255,255,.06)');
          for (var wf = x + 6; wf < x + bw - 12; wf += 14) { R(sg, wf - 1, 5, 9, 1, 'rgba(230,220,200,.35)'); R(sg, wf - 2, 6 + 6 * 2 + Math.floor(shopH * 0.45) - 22, 11, 1, 'rgba(0,0,0,.4)'); }
          var dxs = x + Math.floor(bw * 0.55), nb = r() < 0.5;
          R(sg, dxs, ay + 20, 9, shopH - ay - 20, '#2a1c22'); R(sg, dxs + 1, ay + 21, 7, shopH - ay - 28, '#f9d8a0'); R(sg, dxs + 6, ay + 30, 1, 2, '#c8a96a');
          if (nb) { R(sg, x + 8, ay + 3, 14, 7, '#0a1018'); R(sg, x + 9, ay + 4, 12, 5, r() < 0.5 ? '#ff5a73' : '#5ad2ff'); R(sg, x + 11, ay + 6, 8, 1, '#fff'); }
          else { R(sg, x + 8, ay + 3, bw - 18, 7, 'rgba(0,0,0,.25)'); for (var lt = 0; lt < bw - 20; lt += 4) R(sg, x + 9 + lt, ay + 5, 2, 3, '#e9d18a'); }
          if (r() < 0.4) { var fe = x + 6; for (var fy2 = 8; fy2 < ay - 8; fy2 += 14) { R(sg, fe, fy2 + 9, bw - 12, 1, '#0a1018'); R(sg, fe, fy2 + 7, 1, 2, '#0a1018'); R(sg, fe + bw - 13, fy2 + 7, 1, 2, '#0a1018'); } }
          if (o.lanterns && r() < 0.8) { var lx = x + Math.floor(bw / 2); R(sg, lx, ay - 14, 1, 6, '#0a1018'); R(sg, lx - 3, ay - 9, 7, 8, '#b3263e'); R(sg, lx - 3, ay - 9, 7, 1, '#6a1220'); }
          x += bw;
        }
        strip = cache['strip' + o.name] = c.c;
      }
      tiled(g, strip, S.x * 0.6, gy - shopH, W);
      // glow spilling on the pavement
      R(g, 0, gy, W, h - gy, o.ground); R(g, 0, gy, W, 2, o.curb);
      if (!o.day) { g.save(); g.globalAlpha = 0.18; for (var j = 0; j < 8; j++) R(g, ((j * 71 - S.x * 0.6) % (W + 70) + W + 70) % (W + 70) - 30, gy + 3, 34, h - gy, '#f2c883'); g.restore(); }
      if (o.wet) {
        // wet asphalt: shimmering reflections of the shop lights, puddles and ripples
        g.save(); for (var pj = 0; pj < 9; pj++) { var pxx = ((pj * 83 - S.x * 0.6) % (W + 90) + W + 90) % (W + 90) - 40, pyy = gy + 6 + (pj * 13) % Math.max(8, h - gy - 12);
          g.globalAlpha = 0.16 + 0.05 * Math.sin(t * 2 + pj); px.ellipse(g, pxx, pyy, 20 + (pj % 3) * 8, 2, pj % 2 ? '#f2c883' : '#9fc7e0');
          g.globalAlpha = 0.5; var rp = (t * 1.6 + pj * 0.37) % 1; px.ellipse(g, pxx + 6, pyy, 2 + rp * 6, 0.5 + rp * 1.2, '#cfe3f0'); }
        for (var sh = 0; sh < 14; sh++) { g.globalAlpha = 0.08; R(g, ((sh * 47 - S.x * 0.8) % (W + 50) + W + 50) % (W + 50) - 20, gy + 2 + (sh * 7) % Math.max(6, h - gy - 4), 26, 1, '#fff'); }
        g.restore(); }
      // parked cars and passers-by drift past in the mid ground
      for (var pc = 0; pc < 4; pc++) { var cx3 = ((pc * 170 - S.x * 0.9) % (W + 170) + W + 170) % (W + 170) - 60, cy3 = gy + 2, cc = ['#8f2a3b', '#2c5a8c', '#c9c3b0', '#3f7a5a'][pc];
        R(g, cx3, cy3 - 8, 30, 8, cc); R(g, cx3 + 6, cy3 - 13, 17, 6, cc); R(g, cx3 + 8, cy3 - 12, 6, 4, '#9fc7e0'); R(g, cx3 + 15, cy3 - 12, 6, 4, '#9fc7e0'); R(g, cx3 + 3, cy3 - 2, 6, 3, '#0a1018'); R(g, cx3 + 21, cy3 - 2, 6, 3, '#0a1018'); R(g, cx3, cy3 - 8, 30, 1, 'rgba(255,255,255,.3)'); }
      for (var pp = 0; pp < 4; pp++) { var px3 = ((pp * 113 + S.x * 0.7) % (W + 80) + W + 80) % (W + 80) - 30, py3 = gy + Math.round((h - gy) * 0.2), pcol = ['#8D354A', '#2c5a8c', '#3f7a5a', '#6a5a3a'][pp], fs = Math.floor(S.st * 1.3 + pp) & 1;
        R(g, px3, py3 - 11, 5, 8, pcol); R(g, px3 + 1, py3 - 15, 3, 4, '#E8C9A3'); R(g, px3 + (fs ? 0 : 2), py3 - 3, 2, 3, '#14181f'); R(g, px3 + (fs ? 3 : 1), py3 - 3, 2, 3, '#14181f'); }
      // lamp posts (foreground, faster)
      var lw = 150; for (var lp = -1; lp < Math.ceil(W / lw) + 1; lp++) { var lxp = Math.round(lp * lw - (S.x * 1.0) % lw + 30); R(g, lxp, gy - 56, 2, 58, '#0c141d'); R(g, lxp - 3, gy - 60, 8, 4, '#ffe7a5'); if (!o.day) { g.save(); g.globalAlpha = 0.12; px.ellipse(g, lxp + 1, gy - 56, 18, 12, '#ffd98a'); g.restore(); } }
      if (o.steam) { for (var sp2 = 0; sp2 < 6; sp2++) { var yy = gy - ((t * 14 + sp2 * 9) % 50), a = 1 - ((t * 14 + sp2 * 9) % 50) / 50; g.save(); g.globalAlpha = a * 0.5; px.text(g, 'O', Math.round(W * 0.78 + Math.sin(t + sp2) * 4), yy, '#dfe6ea', 1); g.restore(); } R(g, Math.round(W * 0.78) - 5, gy - 2, 12, 3, '#0a1018'); }
      girl(g, W * 0.42, gy + Math.round((h - gy) * 0.45), S.st, { umbrella: o.umbrella, bouquet: o.bouquet, coat: o.coat });
      if (S.rain) { S.rain.update(1 / 60); S.rain.draw(g); }
      if (S.snow) { S.snow.update(1 / 60, t); S.snow.draw(g, 0.9); }
      g.save(); g.globalAlpha = o.tint[1]; R(g, 0, 0, W, h, o.tint[0]); g.restore();
      titleCard(g, W, h, ease((t - 0.5) / 1) * (1 - ease((t - 4.2) / 0.8)), o.title[0], o.title[1], Math.round(h * 0.12));
    } };
  }
  SCENES.walkRain = walkScene({ name: 'rain', seed: 21, rain: true, umbrella: true, wet: true, sky: ['#070d18', '#1f3148'], far: '#14202e', win: '#c8a96a', bodies: ['#3a2b32', '#2d3a34', '#33394a', '#40302a'], awn: ['#35574a', '#713545', '#c8a96a'], ground: '#0e1620', curb: '#27394c', tint: ['#0a1824', 0.12], title: ['42ND STREET', 'FOLLOW THE GREEN AWNING'], coat: '#B9647F' });
  SCENES.walkLantern = walkScene({ name: 'lant', seed: 33, snow: true, lanterns: true, steam: true, bouquet: true, sky: ['#0a0f1a', '#2b2438'], far: '#171a28', win: '#c8a96a', bodies: ['#33242a', '#2a2a36', '#3a2c26', '#26303a'], awn: ['#b3263e', '#1d3b66', '#713545'], ground: '#141a24', curb: '#3a2c3a', tint: ['#1a0f1a', 0.1], title: ['SOMETHING WARM', 'LOOK FOR THE PAPER LANTERNS'], coat: '#B9647F' });

  SCENES.taxi = { dur: 8.8, setup: function (S, W, h) {
    S.snow = new DNY.FX.Snow({ W: W, H: h, density: 0.65, wind: -22 });
    S.off = 0; S.light = 0;
  }, draw: function (g, t, W, h, S) {
    var slow = ease((t - 5.8) / 2.4), speed = lerp(34, 5, slow);
    S.off += speed / 60; S.light += 1 / 60;
    // View through the back-seat windows: buildings and lights pass outside.
    sky(g, W, h, '#07101C', '#263B51', 9);
    var far = skyline(17, 520, 75, '#172536', '#C9A96C', 0.17, 20, 38);
    var near = skyline(22, 520, 92, '#111D2B', '#E9C77D', 0.25, 25, 48);
    tiled(g, far, S.off * 0.32, Math.round(h * 0.22), W);
    tiled(g, near, S.off * 0.78, Math.round(h * 0.32), W);

    // Fifth Avenue storefronts, awnings and warm holiday windows.
    var shopY = Math.round(h * 0.47), shopH = Math.round(h * 0.22), shift = (S.off * 1.25) % 160;
    R(g, 0, shopY, W, shopH, '#293342');
    for (var bx = -160; bx < W + 160; bx += 160) {
      var xx = Math.round(bx - shift);
      R(g, xx, shopY + 2, 148, shopH - 2, '#3B2B34');
      R(g, xx + 4, shopY + 5, 140, 5, (Math.floor(bx / 160) & 1) ? '#6A3540' : '#31544B');
      for (var wx = 0; wx < 5; wx++) {
        var px0 = xx + 8 + wx * 27;
        R(g, px0, shopY + 14, 20, shopH - 20, '#D8A76B');
        R(g, px0 + 2, shopY + 16, 16, shopH - 24, '#F2D49A');
        R(g, px0 + 8, shopY + 16, 1, shopH - 24, '#8B6249');
      }
      for (var bulb = 0; bulb < 12; bulb++) PX(g, xx + 8 + bulb * 11, shopY + 3, [P.goldPale, P.pink, P.cream][bulb % 3]);
    }

    // Fifth Avenue itself: a grand spire in the distance, bare trees, lamp posts with wreaths and a passing bus.
    var baseY = Math.round(h * 0.68), vx = Math.round(W * 0.52);
    var spireK = ease((t - 0.6) / 5.5), spH = Math.round(lerp(h * 0.18, h * 0.42, spireK));
    R(g, vx - 9, baseY - spH, 18, spH, '#1a2b3f'); R(g, vx - 6, baseY - spH - 10, 12, 10, '#203650'); R(g, vx - 3, baseY - spH - 20, 6, 10, '#27405e'); R(g, vx, baseY - spH - 30, 1, 10, '#cfd8e0');
    for (var sw = 0; sw < spH - 4; sw += 5) for (var sx2 = -7; sx2 < 8; sx2 += 4) if (((sw + sx2 + 40) % 3) !== 0) PX(g, vx + sx2, baseY - spH + 3 + sw, P.goldPale);
    var lampShift = (S.off * 1.6) % 110;
    for (var lp = -1; lp < Math.ceil(W / 110) + 1; lp++) {
      var lxx = Math.round(lp * 110 - lampShift + 40), ly = baseY - Math.round(h * 0.2);
      R(g, lxx, ly, 2, Math.round(h * 0.2), '#0c141d'); R(g, lxx - 3, ly - 3, 8, 3, '#0c141d'); R(g, lxx - 2, ly, 6, 2, '#ffe7a5');
      g.save(); g.globalAlpha = 0.14; px.ellipse(g, lxx + 1, ly + 3, 14, 10, '#ffd98a'); g.restore();
      px.circle(g, lxx + 1, ly + 12, 3, '#244D3C'); PX(g, lxx + 1, ly + 9, P.red);          // little wreath on the post
    }
    // bare winter trees along the kerb
    for (var bt = 0; bt < 7; bt++) {
      var bxx = ((bt * 97 - S.off * 1.1) % (W + 80) + W + 80) % (W + 80) - 30, byy = baseY;
      R(g, bxx, byy - 16, 2, 16, '#241a1c'); R(g, bxx - 4, byy - 16, 1, 6, '#241a1c'); R(g, bxx + 5, byy - 17, 1, 7, '#241a1c'); R(g, bxx - 5, byy - 22, 1, 6, '#241a1c'); R(g, bxx + 6, byy - 23, 1, 6, '#241a1c');
      R(g, bxx - 5, byy - 23, 12, 1, '#e8eef2'); PX(g, bxx - 2, byy - 12, '#e8eef2'); PX(g, bxx + 3, byy - 13, '#e8eef2');
    }
    // pedestrians on the pavement
    for (var pd = 0; pd < 5; pd++) {
      var pxx = ((pd * 131 + S.off * 0.4) % (W + 60) + W + 60) % (W + 60) - 20, pyy = baseY - 1, pc = ['#8D354A', '#2c5a8c', '#3f7a5a', '#6a5a3a', '#2a1c21'][pd];
      R(g, pxx, pyy - 11, 5, 9, pc); R(g, pxx + 1, pyy - 15, 3, 4, '#E8C9A3'); R(g, pxx, pyy - 2, 2, 2, '#14181f'); R(g, pxx + 3, pyy - 2, 2, 2, '#14181f'); R(g, pxx, pyy - 11, 5, 1, '#e8eef2');
      if (pd % 2) { px.ellipse(g, pxx + 2, pyy - 19, 6, 3, '#2a1c21'); R(g, pxx + 2, pyy - 17, 1, 6, '#2a1c21'); }
    }
    // an oncoming yellow cab and a city bus pass in the far lane
    var cabX = ((S.off * 3.1) % (W + 140)) - 70; cabX = W - cabX;
    R(g, cabX, baseY + 4, 26, 7, '#E6B52C'); R(g, cabX + 5, baseY, 14, 5, '#E6B52C'); R(g, cabX + 6, baseY + 1, 5, 3, '#9fc7e0'); R(g, cabX + 12, baseY + 1, 5, 3, '#9fc7e0'); R(g, cabX + 9, baseY - 2, 6, 2, P.cream);
    R(g, cabX + 3, baseY + 10, 5, 2, '#0a1018'); R(g, cabX + 18, baseY + 10, 5, 2, '#0a1018'); R(g, cabX, baseY + 8, 2, 2, '#ffe7a5');
    var busX = (((S.off * 1.9) + 200) % (W + 220)) - 100;
    R(g, busX, baseY - 6, 52, 15, '#2c5a8c'); R(g, busX, baseY - 6, 52, 2, '#6fa0d0'); for (var bw2 = 0; bw2 < 6; bw2++) R(g, busX + 3 + bw2 * 8, baseY - 3, 6, 5, '#f2d9a0'); R(g, busX + 4, baseY + 9, 6, 3, '#0a1018'); R(g, busX + 40, baseY + 9, 6, 3, '#0a1018');

    // Wet road reflections move steadily, then settle on arrival.
    var roadY = Math.round(h * 0.69);
    R(g, 0, roadY, W, h-roadY, '#0C1722');
    for (var r = 0; r < 12; r++) {
      var rx = ((r*43 - S.off*1.7) % (W+60) + W+60) % (W+60) - 30;
      var ry = roadY + 5 + (r%4)*5;
      g.save(); g.globalAlpha = 0.12 + 0.05*Math.sin(t*2+r); R(g, rx, ry, 12+(r%3)*8, 1, r%2 ? P.gold : P.pink); g.restore();
    }
    // No extra taxi is drawn outside; the view is framed from inside the cab.
    S.snow.update(1 / 60, t); S.snow.draw(g, 0.9);

    // The yellow taxi cabin frames the moving view, like the train's carriage shot.
    R(g, 0, 0, W, Math.round(h*.09), '#D9AD4F');
    R(g, 0, 0, W, 3, '#F1D17D');
    R(g, 0, Math.round(h*.09), W, 3, '#332A28');
    var div1=Math.round(W*.34), div2=Math.round(W*.69);
    [div1,div2].forEach(function(dx){ R(g,dx-3,Math.round(h*.08),6,Math.round(h*.61),'#A77D39'); R(g,dx-1,Math.round(h*.1),2,Math.round(h*.58),'#F0C86A'); });
    R(g, 0, Math.round(h*.08), 4, Math.round(h*.62), '#A77D39');
    R(g, W-4, Math.round(h*.08), 4, Math.round(h*.62), '#A77D39');
    R(g, 0, Math.round(h*.69), W, 3, '#5A3A32');
    // Driver's headrest and head, and a rear-view mirror with a little star charm.
    var drx = Math.round(W * 0.2), dry = Math.round(h * 0.45);
    R(g, drx - 12, dry, 26, Math.round(h * 0.4), '#241a1c'); R(g, drx - 10, dry + 2, 22, 4, '#3a2c2e'); px.circle(g, drx + 1, dry - 6, 6, '#1c1417'); R(g, drx - 4, dry - 1, 10, 3, '#8D354A');
    R(g, Math.round(W * 0.73), dry + 4, 22, Math.round(h * 0.36), '#241a1c'); R(g, Math.round(W * 0.73) + 2, dry + 6, 18, 4, '#3a2c2e');
    R(g, Math.round(W * 0.5) - 1, Math.round(h * 0.1), 2, 5, '#0a1018'); R(g, Math.round(W * 0.5) - 8, Math.round(h * 0.13), 16, 6, '#0a1018'); R(g, Math.round(W * 0.5) - 7, Math.round(h * 0.13) + 1, 14, 4, '#4a6078');
    var sw3 = Math.round(Math.sin(t * 3) * 1); R(g, Math.round(W * 0.5) + 10 + sw3, Math.round(h * 0.13), 1, 7, '#c8a96a'); px.sparkle(g, Math.round(W * 0.5) + 10 + sw3, Math.round(h * 0.13) + 9, 1, P.gold);
    // frost + melting flakes on the glass
    g.save(); g.globalAlpha = 0.16; for (var fr = 0; fr < 30; fr++) PX(g, (fr * 37) % W, Math.round(h * 0.1) + (fr * 11) % Math.round(h * 0.58), '#fff'); g.restore();
    // Back-seat upholstery and a small illuminated TAXI meter plaque.
    var seatY=Math.round(h*.77);
    R(g, 0, seatY, W, h-seatY, '#6B2938'); R(g, 0, seatY, W, 3, '#9A4A59');
    for (var stx=18; stx<W; stx+=34) R(g, stx, seatY+5, 1, h-seatY-6, '#51202D');
    R(g, Math.round(W*.5)-20, 5, 40, 13, '#27313B'); R(g, Math.round(W*.5)-18, 7, 36, 9, '#F0C65F');
    px.text(g, 'TAXI', W/2, 9, '#322A24', 1, { align:'center' });
    titleCard(g, W, h, ease((t-.6)/.9) * (1-ease((t-4.7)/.7)), 'FIFTH AVENUE', 'A RIDE THROUGH THE SNOW', Math.round(h*.15));
    caption(g, W, h, ease((t-6.4)/.6), 'WE HAVE ARRIVED');
  } };

  SCENES.rise = { dur: 8, setup: function (S, W, h) { S.snow = new DNY.FX.Snow({ W: W, H: h, density: 0.8, wind: 6 }); }, draw: function (g, t, W, h, S) {
    var k = ease(t / 7), cam = k * 520;                    // world y offset (camera climbs)
    sky(g, W, h, '#05080f', '#162338', 8); stars(g, W, h, t, 50);
    // far skyline sinks away
    tiled(g, skyline(14, 520, 90, '#0e1826', '#8aa1b4', 0.2, 30, 50), 0, Math.round(h * 0.7 + cam * 0.35), W);
    // the building face: brick + windows, scrolling down as we climb
    var bx = Math.round(W * 0.2), bw = Math.round(W * 0.6), top0 = Math.round(h * 0.15) - 520 + 0;   // roof at world y = -520+h*0.15 + cam
    var roofY = Math.round(h * 0.45 - 520 + cam);
    R(g, bx, roofY, bw, h * 3, '#3d2a35');
    for (var y = roofY + 4; y < h + 4; y += 4) { R(g, bx, y, bw, 1, '#2a1b24'); for (var x = bx + ((y / 4) & 1) * 4; x < bx + bw; x += 8) R(g, x, y, 1, 4, '#2a1b24'); }
    R(g, bx - 3, roofY - 3, bw + 6, 4, '#5e4150'); R(g, bx - 3, roofY + 1, bw + 6, 1, P.ink);
    var r = px.rng(2);
    for (var row = 0; row < 30; row++) for (var col = 0; col < 4; col++) {
      var wx = bx + 8 + col * Math.round((bw - 16) / 4), wy = roofY + 16 + row * 34, ww = Math.round((bw - 16) / 4) - 8;
      if (wy < -20 || wy > h) continue;
      var lit = r() < 0.65; R(g, wx - 1, wy - 1, ww + 2, 24, P.ink); R(g, wx, wy, ww, 22, lit ? '#e9a863' : '#16222f'); if (lit) { R(g, wx, wy, ww, 3, '#ffe9b0'); var kind = (row * 4 + col) % 5; if (kind === 0) { R(g, wx + 4, wy + 10, 5, 12, '#2a1c21'); px.circle(g, wx + 6, wy + 8, 3, '#2a1c21'); } else if (kind === 1) { R(g, wx + 3, wy + 15, 8, 7, '#2a1c21'); R(g, wx + 4, wy + 11, 2, 4, '#2a1c21'); R(g, wx + 9, wy + 11, 2, 4, '#2a1c21'); } else if (kind === 2) { R(g, wx + ww - 8, wy + 6, 6, 16, '#2a5a3a'); PX(g, wx + ww - 6, wy + 8, P.red); PX(g, wx + ww - 5, wy + 12, P.gold); } else if (kind === 3) { A_tree(g, wx + 3, wy + 8); } }
      R(g, wx - 2, wy + 23, ww + 4, 2, '#5e4150');
      if (col === 1 && row % 3 === 0) { for (var fe = 0; fe < 3; fe++) R(g, wx + ww + 2 - fe, wy + 26 + fe * 2, 2 + fe * 3, 1, '#0a1018'); }
    }
    // roof edge snow + string lights reveal at the end
    R(g, bx - 3, roofY - 5, bw + 6, 2, '#f0f5f4');
    if (roofY > 10) { for (var l = 0; l < 14; l++) { var lx = bx + l * Math.round(bw / 13), ly = roofY - 12 + Math.round(Math.sin(l / 13 * Math.PI) * 5); PX(g, lx, ly, [P.gold, P.pink, P.cream][l % 3]); g.save(); g.globalAlpha = 0.25; px.circle(g, lx, ly, 3, P.gold); g.restore(); } }
    S.snow.update(1 / 60, t); S.snow.draw(g, 0.95);
    caption(g, W, h, ease((t - 5.5) / 0.8) * (1 - ease((t - 7.4) / 0.5)), 'ONE MORE FLOOR');
  } };
  function A_tree(g, x, y) { R(g, x + 3, y + 10, 2, 4, '#43291C'); for (var i = 0; i < 4; i++) R(g, x + 3 - i, y + 3 + i * 2, 2 + i * 2, 2, '#2f6650'); PX(g, x + 4, y + 2, P.gold); }

  SCENES.travel = { dur: 3.6, setup: function (S, W, h) { S.snow = new DNY.FX.Snow({ W: W, H: h, density: 0.6 }); }, draw: function (g, t, W, h, S) {
    sky(g, W, h, '#070b13', '#22364d', 9); stars(g, W, h * 0.6, t, 30);
    tiled(g, skyline(5, 520, 80, '#101c2b', '#3a5370', 0.15, 24, 40), t * 12, Math.round(h * 0.45), W); tiled(g, skyline(9, 520, 96, '#0a121c', '#c8a96a', 0.25, 30, 50), t * 26, Math.round(h * 0.6), W);
    R(g, 0, Math.round(h * 0.9), W, h, '#0a1018'); S.snow.update(1 / 60, t); S.snow.draw(g, 0.9);
    var tt = TITLES[Cine.cur.dest] || ['NEW YORK', 'DECEMBER'];
    titleCard(g, W, h, ease((t - 0.3) / 0.7) * (1 - ease((t - 2.9) / 0.6)), tt[0], tt[1], Math.round(h * 0.3));
  } };

  /* ---------- the cutscene host scene ---------- */
  var st = null;
  var scene = {
    id: 'cine', cine: true, hud: false, audio: 'opening',
    enter: function (G) { var d = SCENES[Cine.cur.name]; st = { t: 0, S: {}, done: false, skipT: 0 }; st.d = d; st.W = 0; DNY.Audio.sfx('whoosh'); },
    layout: function (G, W, H, portrait) {
      var vh = H; st.vh = vh; st.bar = 0; st.W = W;
      st.cv = px.makeCanvas(W, vh); st.S = {}; st.d.setup(st.S, W, vh);
    },
    hotspots: function (G, W, H) { return [{ id: 'skip', label: '', aria: 'Skip this scene', x: 0, y: 0, w: W, h: H, pad: 0, onActivate: function () { if (st.t > 0.6) st.t = Math.max(st.t, st.d.dur - 0.9); } }]; },
    update: function (dt, t, G) {
      st.t += dt;
      if (!st.done && st.t >= st.d.dur) { st.done = true; var dest = Cine.cur.dest, o = Cine.cur.opts || {}; G.busy = false; G.goto(dest, { noCine: true, dur: 1.0, color: o.color }); }
    },
    draw: function (g, t, dt, G) {
      var W = G.W, H = G.H, vg = st.cv.g, d = st.d;
      vg.save(); vg.clearRect(0, 0, W, st.vh); d.draw(vg, st.t, W, st.vh, st.S); grain(vg, W, st.vh, st.t); vg.restore();
      R(g, 0, 0, W, H, '#000');
      var open = ease(st.t / 0.9), shift = Math.round((1 - open) * st.vh * 0.12);
      g.save(); g.beginPath(); g.rect(0, shift, W, st.vh - shift * 2); g.clip(); g.drawImage(st.cv.c, 0, 0); g.restore();
      // fade in/out inside the frame
      var a = Math.max(1 - ease(st.t / 0.7), ease((st.t - (d.dur - 0.8)) / 0.8)); if (a > 0) { g.save(); g.globalAlpha = a; R(g, 0, 0, W, st.vh, '#000'); g.restore(); }
      if (st.t > 1 && st.t < d.dur - 1) { g.save(); g.globalAlpha = 0.45; px.text(g, 'TAP TO SKIP', W - 6, H - 8, P.cream, 1, { align: 'right' }); g.restore(); }
    }
  };
  DNY.Game.register(scene);

  Cine.play = function (name, dest, opts) {
    var G = DNY.Game; Cine.cur = { name: name, dest: dest, opts: opts };
    DNY.Save.state.scene = dest; DNY.Save.save();
    G.goto('cine', { noCine: true, dur: 0.7 });
  };
})(window.DNY = window.DNY || {});
