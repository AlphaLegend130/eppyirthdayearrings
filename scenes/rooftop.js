/* ============================================================
   scenes/rooftop.js — the finale
   Camera drifts to the table. Everything she collected comes back.
   The envelope opens the letter; the letter opens the reveal.
   ============================================================ */
(function (DNY) {
  'use strict';
  var px = DNY.px, P = DNY.P, R = px.R, PX = px.PX, UI = DNY.UI, Save = DNY.Save, A = DNY.Art, FX = DNY.FX, AS = DNY.Ascii, Inv = DNY.Inventory;

  var L, far, mid, fore, st, snow, glints, steam, thumbs = {}, bq = null;
  var ui = null, lastAscii = 0;

  /* ---------- geometry ---------- */
  function geo(W, H) {
    var g = { W: W, H: H, portrait: W < H };
    g.tableY = g.portrait ? Math.round(H * 0.7) : Math.round(H * 0.7);
    g.tableL = g.portrait ? 8 : 14;
    g.tableR = g.portrait ? W - 8 : W - 14;
    g.horizon = Math.round(H * (g.portrait ? 0.5 : 0.56));
    g.camDrop = Math.round(H * 0.5);                      // how far below the final frame the table starts
    return g;
  }

  /* ---------- static layers ---------- */
  function buildFar(W, H) {
    var ww = W + 40, c = px.makeCanvas(ww, H), g = c.g, g0 = L.g;
    px.ditherGradient(g, 0, 0, ww, g0.horizon + 10, '#070c14', '#1b2c40', 9);
    // warm horizon band (city glow through the snow)
    for (var i = 0; i < 5; i++) { g.save(); g.globalAlpha = 0.07; px.ellipse(g, ww / 2, g0.horizon + 6, ww * 0.6 - i * 24, 34 - i * 6, i < 2 ? '#E8A2B7' : '#E9C77D'); g.restore(); }
    R(g, 0, g0.horizon + 8, ww, H, '#0a1018');
    // thin crescent moon behind the snow clouds
    px.circle(g, Math.round(ww * 0.78), 28, 8, '#d8d2c0'); px.circle(g, Math.round(ww * 0.78) + 3, 26, 8, '#0b121c');
    g.save(); g.globalAlpha = 0.08; px.circle(g, Math.round(ww * 0.78), 28, 20, '#d8d2c0'); g.restore();
    A.blinkers = [];
    A.skyline(g, ww, g0.horizon + 12, { seed: 61, body: '#16263a', edge: '#21384f', shade: '#0e1824', lit: 0.2, minH: 40, varH: 70, minW: 14, varW: 18, overlap: 3, on: ['#8aa1b4', '#c8a96a', '#6b8196'], off: '#111d2b', glint: '#18283a' });
    L.blinkers = A.blinkers.slice();
    far = c.c;
  }

  function buildMid(W, H) {
    var ww = W + 80, c = px.makeCanvas(ww, H), g = c.g, g0 = L.g, base = g0.horizon + 34;
    var r = px.rng(19), x = -4;
    // dense near towers with plenty of warm windows
    while (x < ww) {
      var w = 18 + Math.floor(r() * 22), h = 36 + Math.floor(r() * 62);
      A.building(g, x, base, w, h, { body: '#1c2f45', edge: '#2d4a66', shade: '#0b131d', seed: Math.floor(r() * 9999), lit: 0.46, on: [P.gold, '#F2B66B', P.goldPale, P.pink], off: '#13202f', roof: r() < 0.25 ? 'antenna' : (r() < 0.4 ? 'cornice' : 'flat'), blink: false, setback: r() < 0.3 ? 10 : 0, windowBottom: 2 });
      x += w - 2;
    }
    // solid city mass below the skyline so no gap ever shows behind the parapet
    var rr2 = px.rng(77); R(g, 0, base, ww, H - base, '#0b131d');
    for (var wy = base + 4; wy < H - 4; wy += 6) for (var wx = 2; wx < ww - 2; wx += 5) if (rr2() < 0.16) R(g, wx, wy, 2, 2, rr2() < 0.5 ? '#c8a96a' : '#5d4a5c');
    // the tall art-deco tower, lit gold at the crown
    var tx = Math.round(ww * 0.62), tw = 26, th = 120;
    R(g, tx - 1, base - th, tw + 2, th + 2, P.ink);
    A.building(g, tx, base, tw, th - 36, { body: '#1f3550', edge: '#35577a', shade: '#0b131d', seed: 4, lit: 0.55, roof: 'cornice', on: [P.gold, P.goldPale, '#F2B66B'], off: '#14233a' });
    var top = base - th + 36;
    R(g, tx + 4, top - 18, tw - 8, 18, '#26405e'); R(g, tx + 4, top - 18, 1, 18, '#3d6a9a');
    R(g, tx + 8, top - 32, tw - 16, 14, '#2b4a6c'); R(g, tx + 8, top - 32, 1, 14, '#4a7aa8');
    R(g, tx + 10, top - 42, tw - 20, 10, '#e8c77d'); R(g, tx + 10, top - 42, tw - 20, 1, '#fff2c8');
    R(g, tx + Math.floor(tw / 2) - 1, top - 60, 2, 18, '#cfd8e0');
    g.save(); g.globalAlpha = 0.045; for (var gl = 0; gl < 5; gl++) px.ellipse(g, tx + tw / 2, top - 38, 8 + gl * 3, 10 + gl * 4, '#E9C77D'); g.restore();
    for (var s = 0; s < 4; s++) R(g, tx + 6 + s * 4, top - 16 + s % 2, 2, 10, s % 2 ? P.goldPale : P.gold);
    L.spire = { x: tx + Math.floor(tw / 2), y: top - 60 };
    mid = c.c;
  }

  function buildFore(W, H) {
    var c = px.makeCanvas(W, H + 80), g = c.g, g0 = L.g, i, x, y;
    // roof floor
    A.horizontalPlanks(g, 0, g0.tableY - 18, W, H + 80 - g0.tableY + 18, { base: '#2c2330', dark: '#1a141f', light: '#3d3142', plank: 8, seed: 21 });
    // back parapet with snow cap
    var py = g0.tableY - 52;
    R(g, 0, py, W, 36, '#3b2731'); for (y = py; y < py + 36; y += 4) { R(g, 0, y, W, 1, '#2b1b24'); for (x = ((y - py) / 4 & 1) * 6; x < W; x += 12) R(g, x, y, 1, 4, '#2b1b24'); }
    R(g, 0, py - 3, W, 4, '#d8d2c0'); R(g, 0, py - 4, W, 1, '#fff'); R(g, 0, py + 1, W, 2, '#b9b3a0');
    for (x = 0; x < W; x += 9) R(g, x, py - 6 - ((x * 7) % 3), 5, 3, '#fff');
    // chimney + vent on the left
    R(g, 6, py - 24, 16, 24, '#4a2f3a'); R(g, 4, py - 28, 20, 5, '#5d3d49'); R(g, 4, py - 29, 20, 1, '#d8d2c0');
    // patio heater glow post on the right
    var hx = W - 14;
    R(g, hx, py - 2, 3, 40, '#2a2a30'); R(g, hx - 5, py - 14, 13, 12, '#b9a67a'); R(g, hx - 4, py - 13, 11, 3, '#f2b66b'); R(g, hx - 6, py - 15, 15, 2, '#d8cfae');
    L.heater = { x: hx + 1, y: py - 8 };
    // wooden floor foreground snow patches
    var rr = px.rng(9);
    for (i = 0; i < 30; i++) { var sx = Math.floor(rr() * W), sy = g0.tableY + Math.floor(rr() * (H + 60 - g0.tableY)); R(g, sx, sy, 3 + Math.floor(rr() * 5), 1, 'rgba(240,232,216,0.5)'); }
    fore = c.c;
  }

  function build(W, H) {
    L = { g: geo(W, H) };
    buildFar(W, H); buildMid(W, H); buildFore(W, H);
    snow = new FX.Snow({ W: W, H: H, ground: L.g.tableY + 20, density: DNY.Game.reduce ? 0.5 : 1.15, wind: 5 });
    steam = new FX.Steam(Math.round(W * 0.2), L.g.horizon + 4, { rate: 3, width: 2, rise: 10, drift: 4, color: '#9fb1c2' });
  }

  /* ---------- table items ---------- */
  function itemSlots(g0) {
    var W = g0.W, ty = g0.tableY, p = g0.portrait, cx = Math.round(W / 2);
    var s = {};
    if (!p) {
      var tl = g0.tableL, f = Math.min(1, (g0.tableR - tl) / 267), X = function (r) { return tl + Math.round(r * f); };
      s.bouquet = { x: X(0), y: ty - 126, w: 80, h: 124 };
      s.ticket = { x: X(72), y: ty - 14, w: 32, h: 16 };
      s.fortune = { x: X(106), y: ty - 12, w: 20, h: 12 };
      s.envelope = { x: Math.round((g0.tableL + g0.tableR) / 2) - 18, y: ty - 36, w: 46, h: 30 };
      s.receipt = { x: X(178), y: ty - 26, w: 28, h: 22 };
      s.p1 = { x: X(210), y: ty - 26, w: 28, h: 22 }; s.p2 = { x: X(238), y: ty - 26, w: 28, h: 22 }; s.p3 = { x: X(224), y: ty - 46, w: 28, h: 22 };
    } else {
      s.bouquet = { x: 2, y: ty - 132, w: 74, h: 120 };
      s.p1 = { x: 68, y: ty - 34, w: 28, h: 22 }; s.p2 = { x: 94, y: ty - 34, w: 28, h: 22 }; s.p3 = { x: 81, y: ty - 54, w: 28, h: 22 };
      s.envelope = { x: W - 52, y: ty - 44, w: 46, h: 30 };
      s.ticket = { x: 10, y: ty - 18, w: 32, h: 16 };
      s.receipt = { x: 48, y: ty - 26, w: 28, h: 22 };
      s.fortune = { x: 88, y: ty - 12, w: 20, h: 12 };
    }
    return s;
  }
  var ITEM_ORDER = ['ticket', 'bouquet', 'receipt', 'p1', 'p2', 'p3', 'fortune'];
  var ITEM_NAME = { ticket: 'SUBWAY TICKET', bouquet: 'YOUR BOUQUET', receipt: 'SUSHI RECEIPT', p1: 'FIRST PRESENT', p2: 'SECOND PRESENT', p3: 'THIRD PRESENT', fortune: 'FORTUNE' };

  function memoryThumb(id) {
    if (thumbs[id]) return thumbs[id];
    var m = UI.getMemory(id), t = { img: null, ok: false };
    thumbs[id] = t;
    var first = UI.memoryImages(m)[0]; if (!first) return t;
    var im = new Image(); im.onload = function () { t.img = im; t.ok = true; }; im.onerror = function () { t.ok = false; }; im.src = (DNY.Content && DNY.Content.src) ? DNY.Content.src(first) : first;
    return t;
  }
  function discoveredMemories() {
    var ids = (Save.state.memories || []).slice();
    ((DNY.data && DNY.data.memories) || []).forEach(function (m) { if (m.scene === 'rooftop' && ids.indexOf(m.id) < 0) ids.push(m.id); });
    return ids.slice(0, 5);
  }

  /* ---------- drawing helpers ---------- */
  function drawScaledIcon(g, name, x, y, k) {
    var ic = px.icon(name, 1); g.drawImage(ic, 0, 0, ic.width, ic.height, Math.round(x), Math.round(y), ic.width * k, ic.height * k);
  }

  function drawTableTop(g, oy, t) {
    var g0 = L.g, ty = g0.tableY + oy, x0 = g0.tableL, x1 = g0.tableR;
    // tablecloth: cream with a burgundy band, hanging in folds
    g.save(); g.globalAlpha = 0.35; px.ellipse(g, (x0 + x1) / 2, ty + 38, (x1 - x0) / 2 + 6, 8, P.ink); g.restore();
    if (g0.portrait) { R(g, x0, ty - 20, x1 - x0, 20, '#D3C8AC'); R(g, x0, ty - 20, x1 - x0, 1, '#FBF6EA'); for (var q = x0 + 5; q < x1; q += 11) R(g, q, ty - 18, 1, 16, '#C4B896'); }
    R(g, x0, ty, x1 - x0, 30, '#E7DFCB'); R(g, x0, ty, x1 - x0, 2, '#FBF6EA'); R(g, x0, ty + 2, x1 - x0, 1, '#CDBFA4');
    for (var x = x0 + 3; x < x1; x += 7) R(g, x, ty + 4, 1, 26 - (x % 3), '#CDBFA4');
    R(g, x0, ty + 24, x1 - x0, 4, P.burgundy); R(g, x0, ty + 24, x1 - x0, 1, '#9B4B61');
    for (x = x0; x < x1; x += 6) R(g, x, ty + 28, 4, 2 + ((x >> 1) & 1), '#E7DFCB');
    // table legs under the cloth edge
    R(g, x0 + 6, ty + 30, 3, 8, '#43291C'); R(g, x1 - 9, ty + 30, 3, 8, '#43291C');
    // candles (two tall + flame)
    var ev = itemSlots(g0).envelope, cxs = [ev.x - 10, ev.x + ev.w + 6];
    cxs.forEach(function (cx, i) {
      R(g, cx, ty - 12, 4, 12, '#F0E8D8'); R(g, cx, ty - 12, 1, 12, '#fff'); R(g, cx + 3, ty - 12, 1, 12, '#CDBFA4');
      R(g, cx - 1, ty - 1, 6, 2, '#b9a67a');
      var f = Math.floor(t * 9 + i) % 3;
      R(g, cx + 1, ty - 16, 2, 4 - (f === 2 ? 1 : 0), '#F2B66B'); PX(g, cx + 1 + (f === 1 ? 1 : 0), ty - 18, P.goldPale); PX(g, cx + 1, ty - 15, '#fff');
      g.save(); g.globalAlpha = 0.14; px.circle(g, cx + 2, ty - 14, 14, '#FFD98A'); g.restore();
    });
  }

  function drawItem(g, id, s, oy, t, a, hot) {
    if (a <= 0) return;
    g.save(); g.globalAlpha = a;
    var y = s.y + oy - (a < 1 ? (1 - a) * 8 : 0);
    if (id === 'ticket') { g.save(); drawScaledIcon(g, 'ticket', s.x, y, 2); g.restore(); }
    else if (id === 'receipt') drawScaledIcon(g, 'receipt', s.x + 3, y - 4, 2);
    else if (id === 'p1' || id === 'p2' || id === 'p3') drawScaledIcon(g, 'present' + id[1], s.x, y, 2);
    else if (id === 'fortune') { R(g, s.x, y + 2, 20, 4, '#fff'); R(g, s.x + 2, y + 3, 14, 1, P.burgundy); R(g, s.x - 2, y + 4, 6, 6, '#E3A957'); R(g, s.x + 14, y + 4, 6, 6, '#E3A957'); }
    else if (id === 'envelope') drawEnvelopeSmall(g, s.x, y, s.w, s.h, t, hot);
    if (hot && id !== 'envelope') { g.globalAlpha = a * 0.18; R(g, s.x - 2, y - 4, s.w + 4, s.h + 8, P.gold); }
    g.restore();
  }

  function drawEnvelopeSmall(g, x, y, w, h, t, hot) {
    var bob = Math.round(Math.sin(t * 2) * 1);
    y += bob;
    g.save(); g.globalAlpha = 0.2 + (hot ? 0.1 : 0); g.save(); g.globalAlpha = 0.25; px.ellipse(g, x + w / 2, y + h / 2, w * 0.9, h * 1.1, '#FFD98A'); g.restore();
    g.restore();
    R(g, x - 1, y - 1, w + 2, h + 2, P.ink); R(g, x, y, w, h, '#F0E8D8');
    for (var i = 0; i < w / 2; i++) { var yy = Math.round(i / (w / 2) * h * 0.55); R(g, x + i, y + yy, 1, 1, P.creamDeep); R(g, x + w - 1 - i, y + yy, 1, 1, P.creamDeep); }
    for (i = 0; i < w; i++) { var fy = Math.round(Math.abs(i - w / 2) / (w / 2) * h * 0.5); R(g, x + i, y + h - 1 - fy, 1, 1, P.creamDeep); }
    px.circle(g, x + w / 2, y + Math.round(h * 0.52), 4, P.ink); px.circle(g, x + w / 2, y + Math.round(h * 0.52), 3, P.burgundy); px.sparkle(g, x + w / 2, y + Math.round(h * 0.52), 1, '#c47a8f');
    if (Math.floor(t * 1.6) % 3 === 0) px.sparkle(g, x + w - 4, y + 3, 2, P.goldPale);
  }

  function drawPolaroids(g, oy, t, a) {
    var mems = discoveredMemories(), g0 = L.g;
    if (!mems.length || a <= 0) return;
    var y0 = g0.tableY - 78 + oy, n = mems.length, span = g0.W - 40;
    mems.forEach(function (id, i) {
      var x = 20 + Math.round((i + 0.5) / n * span), sw = Math.sin(t * 0.8 + i) * 1.2;
      var th = memoryThumb(id);
      g.save(); g.globalAlpha = a;
      R(g, x - 1, y0 - 12, 1, 12, '#2A3340'); R(g, x - 2, y0 - 3, 4, 3, '#b9a67a');
      var px0 = Math.round(x - 8 + sw);
      R(g, px0 - 1, y0 - 1, 18, 21, P.ink); R(g, px0, y0, 16, 19, '#F6F0E2');
      R(g, px0 + 1, y0 + 1, 14, 14, '#1b2a38');
      if (th.ok && th.img) { g.imageSmoothingEnabled = true; g.drawImage(th.img, px0 + 1, y0 + 1, 14, 14); g.imageSmoothingEnabled = false; }
      else { R(g, px0 + 1, y0 + 1, 14, 14, '#243a50'); px.circle(g, px0 + 5, y0 + 5, 2, P.gold); R(g, px0 + 2, y0 + 12, 12, 2, '#3b5570'); R(g, px0 + 4, y0 + 9, 4, 4, '#3b5570'); R(g, px0 + 9, y0 + 8, 4, 5, '#2f4760'); }
      g.restore();
    });
  }

  function polaroidRects() {
    var g0 = L.g, mems = discoveredMemories(), span = g0.W - 40, y0 = g0.tableY - 78, out = [];
    mems.forEach(function (id, i) { var x = 20 + Math.round((i + 0.5) / mems.length * span); out.push({ id: id, x: x - 9, y: y0 - 2, w: 18, h: 22 }); });
    return out;
  }

  /* ---------- final reveal ---------- */
  var REVEAL = { hb: 0.8, name: 4.4, age: 8.0, lines: 12.2, end: 17 };
  var CALL = { ring: 3.0, pickup: 0.85, dialogue: 4.7, end: 9.2 };

  function fitScale(str, maxW, want) { var s = want; while (s > 1 && px.textWidth(str, s) > maxW) s--; return s; }

  function drawReveal(g, W, H, t) {
    var B = DNY.data.birthday, rt = st.rt, cx = Math.round(W / 2);
    // Keep each line in its own vertical band. The old fixed offsets caused
    // the recipient and age to collide on short landscape canvases.
    var s1 = fitScale(B.reveal.title, W * 0.86, W >= 300 ? 2 : 1);
    var title = B.reveal.title;
    // HAPPY BIRTHDAY — letters appear one by one
    var y = Math.round(H * 0.13);
    var n = Math.min(title.length, Math.max(0, Math.floor((rt - REVEAL.hb) / 0.12)));
    var tw = px.textWidth(title, s1), x0 = cx - Math.round(tw / 2);
    if (n > 0) {
      px.text(g, title.slice(0, n), x0, y, P.gold, s1, { shadow: 'rgba(0,0,0,0.6)' });
      var lw = Math.round(tw * px.clamp((rt - REVEAL.hb - 0.2) / 2, 0, 1));
      R(g, x0, y + 6 * s1 + 3, lw, 1, P.goldDeep); R(g, x0, y + 6 * s1 + 5, Math.round(lw * 0.5), 1, P.goldDeep);
      if (rt - REVEAL.hb < title.length * 0.12 && Math.floor(t * 8) % 2 === 0) px.sparkle(g, x0 + px.textWidth(title.slice(0, n), s1) + 2, y + 2, 1, P.goldPale);
    }
    // EARRINGS
    if (rt > REVEAL.name) {
      var nm = B.recipient, s2 = fitScale(nm, W * 0.84, W >= 300 ? 3 : 2), k = px.clamp((rt - REVEAL.name) / 1.6, 0, 1);
      var y2 = Math.round(H * 0.32);
      g.save(); g.globalAlpha = px.ease(k);
      var nw = px.textWidth(nm, s2); px.text(g, nm, cx - Math.round(nw / 2), y2 - Math.round((1 - k) * 6), P.pink, s2, { shadow: 'rgba(0,0,0,0.6)' });
      // flanking pixel stars
      var wob = Math.floor(t * 2) & 1;
      px.sparkle(g, cx - Math.round(nw / 2) - 10, y2 + 3 * s2, 3 + wob, P.goldPale); px.sparkle(g, cx + Math.round(nw / 2) + 10, y2 + 3 * s2, 3 + (1 - wob), P.goldPale);
      g.restore();
    }
    // 18 — big, gradient-filled, with a single candle over the 1
    if (rt > REVEAL.age) {
      var age = String(B.age), s3 = Math.max(4, Math.min(7, Math.floor(Math.min(W, H) * 0.035))), k3 = px.clamp((rt - REVEAL.age) / 1.8, 0, 1);
      var aw = px.textWidth(age, s3), ah = 5 * s3, ay = Math.round(H * 0.52) - Math.round((1 - px.ease(k3)) * 6);
      var off = px.makeCanvas(aw, ah), og = off.g;
      px.text(og, age, 0, 0, '#fff', s3);
      og.globalCompositeOperation = 'source-atop';
      px.ditherGradient(og, 0, 0, aw, ah, P.goldPale, P.pink, 6);
      og.globalCompositeOperation = 'source-over';
      g.save(); g.globalAlpha = px.ease(k3);
      // soft shadow block
      g.globalAlpha = 0.5 * px.ease(k3); var sh = px.makeCanvas(aw, ah); px.text(sh.g, age, 0, 0, '#000', s3); g.drawImage(sh.c, cx - Math.round(aw / 2) + 3, ay + 3);
      g.globalAlpha = px.ease(k3); g.drawImage(off.c, cx - Math.round(aw / 2), ay);
      // One candle, precisely centered over the first digit (the 1).
      // The bitmap glyph is 3 pixels wide, so its center is 1.5 scaled pixels
      // from the left edge of the age string, not halfway across the whole 18.
      if (k3 > 0.9) {
        var ageX = cx - Math.round(aw / 2);
        var fx = ageX + Math.round(1.5 * s3), fy = ay - 6;
        var f = Math.floor(t * 8) % 3;
        R(g, fx - 1, fy + 2, 3, 5, P.cream);
        R(g, fx, fy - 2, 1, 4 - (f === 2 ? 1 : 0), '#F2B66B');
        PX(g, fx, fy - 3 + (f === 1 ? 1 : 0), P.goldPale);
        g.save(); g.globalAlpha = 0.18; px.circle(g, fx, fy, 8, '#FFD98A'); g.restore();
      }
      g.restore();
      st.ageBottom = ay + ah;
    }
    // the two closing lines
    if (rt > REVEAL.lines) {
      var lines = B.reveal.sub, ly = Math.min(Math.round(H * 0.73), (st.ageBottom || Math.round(H * 0.62)) + 9), sc = 1;
      lines.forEach(function (ln, i) {
        var start = REVEAL.lines + i * 1.8, k = px.clamp((rt - start) / 1.4, 0, 1);
        if (k <= 0) return;
        var count = Math.floor(ln.length * k), txt = ln.slice(0, count), lw2 = px.textWidth(ln, sc);
        px.text(g, txt, cx - Math.round(lw2 / 2), ly + i * (8 * sc + 4), P.cream, sc, { shadow: 'rgba(0,0,0,0.6)' });
      });
    }
  }

  /* ---------- the call from Udaipur ---------- */
  function drawCallBackdrop(g, W, H, t) {
    px.ditherGradient(g, 0, 0, W, H, '#07101B', '#1A2C40', 8);
    for (var i = 0; i < 22; i++) {
      var x = (i * 47 + Math.floor(t * 2) * (i % 3 + 1)) % W;
      var y = (i * 29 + 11) % H;
      g.save(); g.globalAlpha = 0.14 + (i % 4) * 0.035;
      PX(g, x, y, i % 2 ? '#9DB9AA' : P.goldPale); g.restore();
    }
  }

  function drawIncomingCall(g, W, H, callT, t, alpha) {
    g.save(); g.globalAlpha = alpha;
    drawCallBackdrop(g, W, H, t);
    var pw = Math.min(W - 22, Math.max(108, Math.min(150, Math.round(H * 0.72))));
    var ph = Math.min(H - 18, Math.round(pw * 1.38));
    pw = Math.max(108, pw); ph = Math.max(118, ph);
    var shake = callT < CALL.ring ? Math.round(Math.sin(callT * 19) * (1 - callT / CALL.ring) * 2) : 0;
    var x = Math.round((W - pw) / 2) + shake, y = Math.round((H - ph) / 2);
    R(g, x - 4, y - 4, pw + 8, ph + 8, '#03070D');
    R(g, x - 2, y - 2, pw + 4, ph + 4, '#496276');
    R(g, x, y, pw, ph, '#102033'); R(g, x + 2, y + 2, pw - 4, 1, '#7890A2');
    R(g, x + 3, y + 7, pw - 6, 1, '#273D52');
    px.text(g, 'INCOMING VIDEO CALL', W / 2, y + 13, P.cream, 1, { align: 'center' });

    var cx = W / 2, cy = y + Math.round(ph * 0.43), pulse = 0.5 + 0.5 * Math.sin(callT * 8);
    g.save(); g.globalAlpha = 0.13 + 0.14 * pulse; px.circle(g, cx, cy, 23 + Math.round(pulse * 4), P.sage); g.restore();
    px.circle(g, cx, cy, 17, '#294B48'); px.circle(g, cx, cy, 14, '#3C7463');
    // Tiny pixel handset in the caller medallion.
    R(g, cx - 8, cy - 7, 4, 3, P.cream); R(g, cx - 6, cy - 4, 4, 7, P.cream);
    R(g, cx - 3, cy + 1, 7, 4, P.cream); R(g, cx + 3, cy + 4, 4, 3, P.cream);
    px.text(g, 'FROM UDAIPUR', cx, y + Math.round(ph * 0.68), P.goldPale, 2, { align: 'center' });
    px.text(g, 'VIDEO CALL', cx, y + Math.round(ph * 0.77), '#9FB4C4', 1, { align: 'center' });

    var by = y + ph - 23, gap = 35;
    px.circle(g, cx - gap, by, 9, '#9E3547');
    px.circle(g, cx + gap, by, 9, '#3F9B72');
    // reject / answer handset pixels
    R(g, cx - gap - 4, by - 1, 3, 4, P.cream); R(g, cx - gap + 1, by + 2, 4, 3, P.cream);
    R(g, cx + gap - 4, by - 1, 3, 4, P.cream); R(g, cx + gap + 1, by + 2, 4, 3, P.cream);
    px.text(g, 'DECLINE', cx - gap, by + 13, '#D9A6AE', 1, { align: 'center' });
    px.text(g, 'ANSWER', cx + gap, by + 13, '#A9D9BF', 1, { align: 'center' });
    g.restore();
  }

  function drawKurtasCaller(g, x, y, w, h, index, t) {
    var palettes = [
      { skin: '#B97855', hair: '#211B1B', kurta: '#416B58', shade: '#294B3D', trim: '#E9C77D', bg: '#263E4D' },
      { skin: '#C88D68', hair: '#29201D', kurta: '#D9C7A2', shade: '#B6A17D', trim: '#9E5363', bg: '#314556' },
      { skin: '#A96F4F', hair: '#17191D', kurta: '#9E5363', shade: '#713545', trim: '#F0D39B', bg: '#253B4A' }
    ];
    var p = palettes[index];
    R(g, x, y, w, h, '#030A12');
    R(g, x + 2, y + 2, w - 4, h - 4, p.bg);
    // Quiet indoor background details behind each caller.
    R(g, x + 7, y + 8, 2, Math.max(8, h - 18), '#71818A');
    R(g, x + w - 11, y + 7, 3, 3, P.gold);
    R(g, x + w - 14, y + 12, 9, 1, '#A78C6C');

    var headW = Math.max(15, Math.round(w * 0.25));
    var headH = Math.max(15, Math.round(h * 0.26));
    var hx = Math.round(x + (w - headW) / 2), hy = y + Math.max(8, Math.round(h * 0.12));
    var bodyTop = hy + headH + 4, bodyW = Math.round(w * 0.58), bodyX = Math.round(x + (w - bodyW) / 2);
    var bodyH = Math.max(15, y + h - bodyTop - 3);

    // Straight-cut kurta with shoulders, sleeves, collar, placket and small embroidery.
    R(g, bodyX - 5, bodyTop + 2, bodyW + 10, Math.max(8, bodyH - 2), p.kurta);
    R(g, bodyX - 8, bodyTop + 5, 7, Math.max(9, bodyH - 9), p.shade);
    R(g, bodyX + bodyW + 1, bodyTop + 5, 7, Math.max(9, bodyH - 9), p.shade);
    R(g, bodyX, bodyTop + 1, bodyW, bodyH, p.kurta);
    R(g, bodyX + 2, bodyTop + 2, bodyW - 4, 2, p.trim);
    R(g, bodyX + Math.floor(bodyW / 2) - 1, bodyTop + 3, 2, Math.max(6, bodyH - 5), p.shade);
    R(g, bodyX + Math.floor(bodyW / 2) - 2, bodyTop + 3, 4, 2, p.trim);
    for (var b = 0; b < 3; b++) PX(g, bodyX + Math.floor(bodyW / 2), bodyTop + 9 + b * 5, P.goldPale);
    R(g, hx + Math.floor(headW / 2) - 2, hy + headH - 1, 4, 5, p.skin);
    R(g, hx, hy + 2, headW, headH - 2, p.skin);
    // Hairlines differ slightly so the three callers read as separate people.
    R(g, hx - 1, hy, headW + 2, 4, p.hair);
    if (index === 0) { R(g, hx - 1, hy + 2, 3, 5, p.hair); R(g, hx + headW - 2, hy + 2, 3, 4, p.hair); }
    else if (index === 1) { R(g, hx + 1, hy - 2, headW - 2, 3, p.hair); R(g, hx + headW - 3, hy, 4, 3, p.hair); }
    else { R(g, hx - 2, hy + 1, 4, 6, p.hair); R(g, hx + headW - 2, hy + 1, 4, 6, p.hair); PX(g, hx + 4, hy - 1, p.hair); PX(g, hx + headW - 5, hy - 1, p.hair); }
    var eyeY = hy + Math.round(headH * 0.55);
    PX(g, hx + Math.round(headW * 0.28), eyeY, '#211B1B');
    PX(g, hx + Math.round(headW * 0.7), eyeY, '#211B1B');
    R(g, hx + Math.round(headW * 0.42), hy + headH - 4, 3, 1, '#75463B');
    R(g, x + 3, y + h - 3, w - 6, 1, '#AAB9BC');
  }

  function drawVideoCall(g, W, H, callT, t, alpha) {
    g.save(); g.globalAlpha = alpha;
    px.ditherGradient(g, 0, 0, W, H, '#0A1420', '#17283B', 7);
    R(g, 0, 0, W, 18, '#0B111B'); R(g, 0, 17, W, 1, '#526779');
    px.text(g, 'VIDEO CALL', 7, 6, P.cream, 1);
    px.text(g, 'FROM UDAIPUR', W / 2, 6, P.goldPale, 1, { align: 'center' });
    px.text(g, 'LIVE', W - 7, 6, '#A9D9BF', 1, { align: 'right' });
    var gap = 4, margin = 5, tileY = 25, tileW, tileH, bubbleY;
    var stackCallers = H > W * 1.05 && H >= 350;
    if (stackCallers) {
      tileW = W - 12;
      tileH = Math.min(105, Math.max(70, Math.floor((H - 145) / 3)));
      for (var i = 0; i < 3; i++) drawKurtasCaller(g, 6, tileY + i * (tileH + gap), tileW, tileH, i, t);
      bubbleY = tileY + 3 * tileH + 2 * gap + 7;
    } else {
      tileW = Math.floor((W - margin * 2 - gap * 2) / 3);
      tileH = Math.min(Math.max(58, Math.round(H * 0.40)), H - 85);
      for (var j = 0; j < 3; j++) drawKurtasCaller(g, margin + j * (tileW + gap), tileY, tileW, tileH, j, t);
      bubbleY = tileY + tileH + 7;
    }
    // Two-line speech bubble sized for the full pixel-font dialogue.
    var bubbleH = Math.max(32, Math.min(58, Math.round(H * 0.19)));
    if (bubbleY + bubbleH > H - 34) bubbleY = H - 34 - bubbleH;
    R(g, 7, bubbleY + 2, W - 14, bubbleH, '#03080E');
    R(g, 5, bubbleY, W - 14, bubbleH, '#F0E8D8');
    R(g, 5, bubbleY, W - 14, 2, P.gold);
    if (callT >= CALL.dialogue) {
      var k = px.clamp((callT - CALL.dialogue) / 0.55, 0, 1);
      g.save(); g.globalAlpha *= px.ease(k);
      // Use the game's bitmap font, not a browser monospace overlay. Split the
      // exact line over two rows so it remains legible on narrow screens.
      var dialogue = ['I LOOK SO SHAT', 'WHY ARE YOU CALLING NOW'];
      var dialogueScale = Math.max(1, Math.min(2, Math.floor((W - 24) / px.textWidth(dialogue[1], 1))));
      var dialogueHeight = 12 * dialogueScale;
      var dialogueY = bubbleY + Math.max(1, Math.round((bubbleH - dialogueHeight) / 2));
      px.text(g, dialogue[0], W / 2, dialogueY, '#2A2020', dialogueScale, { align: 'center' });
      px.text(g, dialogue[1], W / 2, dialogueY + 7 * dialogueScale, '#2A2020', dialogueScale, { align: 'center' });
      g.restore();
    } else {
      px.text(g, 'CONNECTED', W / 2, bubbleY + Math.round(bubbleH / 2) - 2, '#526779', 1, { align: 'center' });
    }

    // Small call controls stay clear of the dialogue box.
    var cy = H - 15, center = W / 2;
    R(g, center - 31, cy - 5, 62, 10, '#101A28');
    px.circle(g, center - 19, cy, 4, '#526779');
    px.circle(g, center, cy, 5, '#9E3547');
    px.circle(g, center + 19, cy, 4, '#526779');
    R(g, center - 21, cy - 2, 4, 1, P.cream); R(g, center - 1, cy - 2, 3, 4, P.cream); R(g, center + 17, cy - 2, 4, 1, P.cream);
    g.restore();
  }

  function drawCallCutscene(g, W, H, t, callT) {
    var k = px.clamp((callT - CALL.ring) / CALL.pickup, 0, 1);
    if (k < 1) drawIncomingCall(g, W, H, callT, t, 1 - px.ease(k));
    if (k > 0) {
      g.save();
      var zoom = 0.91 + 0.09 * px.ease(k);
      g.translate(W / 2, H / 2); g.scale(zoom, zoom); g.translate(-W / 2, -H / 2);
      drawVideoCall(g, W, H, callT, t, px.ease(k));
      g.restore();
    }
  }

  /* ---------- scene ---------- */
  var scene = {
    id: 'rooftop', audio: 'rooftop',

    enter: function (G, opts) {
      glints = new FX.Glints();
      var done = Save.flag('finale_done');
      st = { phase: done ? 'table' : 'intro', cam: done ? 1 : 0, t0: 0, appear: {}, rt: 0, ageBottom: 0, started: G.time, letterOpen: false, embers: [], reduce: G.reduce };
      if (G.reduce && !done) st.cam = 0.6;
      bq = Save.state.bouquet;
    },
    exit: function () { removeButtons(); ui = null; },

    layout: function (G, W, H) {
      build(W, H);
      if (!ui) buildUI(G); else layoutUI(G);
    },

    hotspots: function (G, W, H) {
      if (!L || !st) return [];
      var out = [], g0 = L.g, S = itemSlots(g0), oy = camOffset();
      if (st.phase !== 'table') return out;
      out.push({ id: 'envelope', label: 'THE LETTER', aria: 'The envelope, open your letter', hint: true, x: S.envelope.x, y: S.envelope.y, w: S.envelope.w, h: S.envelope.h, pad: 5, onActivate: function () { openLetter(G); } });
      ITEM_ORDER.forEach(function (id) {
        if (!Save.hasItem(id)) return;
        var s = S[id]; if (!s) return;
        out.push({ id: 'item-' + id, label: ITEM_NAME[id], aria: ITEM_NAME[id].toLowerCase() + ', look at it again', x: s.x, y: s.y - (id === 'bouquet' ? 0 : 4), w: s.w, h: s.h + 4, pad: 3, onActivate: function () { Inv.view(id); } });
      });
      polaroidRects().forEach(function (r) {
        out.push({ id: 'photo-' + r.id, label: 'A MEMORY', aria: 'A photograph, look at it again', x: r.x, y: r.y, w: r.w, h: r.h, pad: 3, onActivate: function () { UI.showMemory(r.id); } });
      });
      return out;
    },

    update: function (dt, t, G) {
      snow.update(dt, t); glints.update(dt); steam.update(dt, t);
      // camera dolly toward the table
      if (st.phase === 'intro') {
        var dur = G.reduce ? 1.4 : 9;
        st.cam = Math.min(1, st.cam + dt / dur);
        if (st.cam >= 1) { st.phase = 'table'; st.t0 = G.time; DNY.Audio.sfx('chime'); G.refreshSceneHotspots(); }
      }
      // items reappear one after another once the camera is nearly there
      if (st.cam > 0.82 || st.phase === 'table') {
        var delay = 0, ids = ['ticket', 'bouquet', 'receipt', 'p1', 'p2', 'p3', 'fortune', 'envelope'];
        ids.forEach(function (id) {
          if (id !== 'envelope' && !Save.hasItem(id)) return;
          if (st.appear[id] === undefined) st.appear[id] = -delay;
          delay += (id === 'envelope' ? 0.6 : 0.45);
        });
        Object.keys(st.appear).forEach(function (k) { st.appear[k] = Math.min(1.2, st.appear[k] + dt * (G.reduce ? 4 : 1.1)); });
        if (!st.itemsDone && st.appear.envelope >= 0.5) { st.itemsDone = true; DNY.Audio.sfx('sparkle'); }
      }
      if (st.phase === 'reveal') {
        st.rt += dt;
        if (Math.random() < dt * 4) st.embers.push({ x: Math.random() * L.g.W, y: L.g.H + 4, vx: (Math.random() - 0.5) * 6, vy: -(8 + Math.random() * 10), a: 0, ph: Math.random() * 6 });
        if (st.rt > REVEAL.end && st.phase === 'reveal') {
          st.phase = 'after'; st.embers = [];
          Save.flag('finale_done', true);
          G.goto('finale', { noCine: true, dur: 1.2 });
        }
      }
      if (st.phase === 'call') {
        st.callT += dt;
        if (st.callT >= CALL.end) {
          st.callT = CALL.end; st.phase = 'callAfter';
          Save.flag('finale_done', true); showButtons(G); G.refreshSceneHotspots();
        }
      }
      if (st.phase === 'after') { st.rt += dt; if (Math.random() < dt * 2.5) st.embers.push({ x: Math.random() * L.g.W, y: L.g.H + 4, vx: (Math.random() - 0.5) * 6, vy: -(8 + Math.random() * 8), a: 0, ph: Math.random() * 6 }); }
      for (var i = st.embers.length - 1; i >= 0; i--) { var e = st.embers[i]; e.y += e.vy * dt; e.x += (e.vx + Math.sin(t + e.ph) * 5) * dt; e.a += dt; if (e.y < -6) st.embers.splice(i, 1); }
      // ASCII bouquet overlay
      if (ui && bq) {
        var now = performance.now();
        if (now - lastAscii > (G.reduce ? 200 : 66)) {
          lastAscii = now;
          var since = Math.max(0, (st.appear.bouquet || 0)), growth = bq.flowers.map(function (f, i) { return px.clamp((since * 1.25 - i * 0.12) * (st.appear.bouquet !== undefined ? 1 : 0), 0, 1); });
          if (Save.flag('finale_done') && st.phase !== 'intro') growth = growth.map(function () { return 1; });
          AS.renderBouquet(ui.grid, bq, t * 1000, { growth: growth, sway: G.reduce ? 0 : 1 });
          ui.view.draw(ui.grid);
        }
        positionBouquet(G);
      }
    },

    draw: function (g, t, dt, G) {
      var W = G.W, H = G.H, g0 = L.g, oy = camOffset();
      var kk = px.ease(st.cam);
      // sky layer (fixed) + ASCII stars
      g.drawImage(far, Math.round(-20 - kk * 8), Math.round(-kk * 4));
      A.stars(g, W, g0.horizon * 0.8, t, 14, Math.round(W / 6));
      if (L.blinkers) L.blinkers.forEach(function (b) { if (Math.floor(t * 1.1) % 2 === 0) R(g, b[0] - 20 - Math.round(kk * 8), b[1], 1, 1, '#ff5a73'); });
      // aeroplane crossing, very slowly
      var px0 = ((t * 5) % (W + 80)) - 40; R(g, px0, 20, 1, 1, '#ff5a73'); if (Math.floor(t * 2) & 1) R(g, px0 + 3, 20, 1, 1, '#fff');
      steam.draw(g);
      // near towers shift more than far ones (parallax dolly)
      g.drawImage(mid, Math.round(-40 - kk * 20), 0);
      // beacon on the spire
      if (L.spire && Math.floor(t * 1.4) % 2 === 0) R(g, L.spire.x - 40 - Math.round(kk * 20), L.spire.y + Math.round(kk * 6), 2, 2, '#ff5a73');
      // foreground rooftop slides up into frame
      g.drawImage(fore, 0, Math.round(oy));
      // string lights over the table + polaroids
      var sy = g0.tableY - 86 + oy;
      A.stringLights(g, -2, sy, W + 2, sy - 2, 12, t, [P.gold, P.cream, P.pink, P.goldPale], 31);
      A.stringLights(g, -2, sy + 14, W + 2, sy + 12, 8, t + 1, [P.gold, P.pink, P.cream], 33);
      // heater glow
      if (L.heater) { g.save(); g.globalAlpha = 0.1 + 0.02 * Math.sin(t * 5); px.ellipse(g, L.heater.x, L.heater.y + oy, 40, 34, '#FFB866'); g.restore(); }
      drawTableTop(g, oy, t);
      // items
      var S = itemSlots(g0);
      var hov = DNY.Interact.hover;
      ['ticket', 'receipt', 'p1', 'p2', 'p3', 'fortune'].forEach(function (id) {
        if (!Save.hasItem(id)) return;
        drawItem(g, id, S[id], oy, t, px.clamp(st.appear[id] || 0, 0, 1), hov && hov.id === 'item-' + id);
      });
      if (st.phase === 'table' || st.phase === 'after' || st.phase === 'intro') {
        if (st.phase !== 'reveal') drawPolaroids(g, oy, t, px.clamp(st.appear.receipt === undefined ? 0 : st.appear.receipt, 0, 1) || (st.phase === 'table' ? 1 : 0));
      }
      if (st.phase !== 'letter' && st.phase !== 'reveal' && st.phase !== 'after') drawItem(g, 'envelope', S.envelope, oy, t, px.clamp(st.appear.envelope || 0, 0, 1), hov && hov.id === 'envelope');
      glints.draw(g);
      // second pass of a gentle snowfall in front of everything
      snow.draw(g, 0.95);
      // embers (reveal): slow warm sparks only
      if (st.embers.length) { g.save(); st.embers.forEach(function (e) { var k = Math.min(1, e.a / 1.2); g.globalAlpha = 0.7 * k * (0.5 + 0.5 * Math.sin(t * 3 + e.ph)); R(g, e.x, e.y, 1, 1, P.goldPale); if (e.ph > 4) R(g, e.x + 1, e.y, 1, 1, P.gold); }); g.restore(); }
      // reveal: sink the scene into night and write over it
      if (st.phase === 'reveal' || st.phase === 'after') {
        var dim = px.clamp(st.rt / 2.5, 0, 0.72);
        g.save(); g.globalAlpha = dim; R(g, 0, 0, W, H, '#050a12'); g.restore();
        drawReveal(g, W, H, t);
      }
      if (st.phase === 'call' || st.phase === 'callAfter') drawCallCutscene(g, W, H, t, st.callT || 0);
      g.drawImage(FX.vignette(W, H, 0.9), 0, 0);
    }
  };

  function camOffset() { var g0 = L.g; return (1 - px.ease(st.cam)) * g0.camDrop; }

  /* ---------- ASCII bouquet overlay ---------- */
  function buildUI(G) {
    if (!bq) { ui = { dummy: true }; return; }
    var root = document.createElement('div'); root.style.cssText = 'position:absolute;inset:0;pointer-events:none;overflow:hidden;';
    document.getElementById('overlay').appendChild(root);
    var cv = document.createElement('canvas'); cv.style.cssText = 'position:absolute;pointer-events:none;'; cv.setAttribute('aria-hidden', 'true'); cv.style.filter = 'brightness(1.45) saturate(1.25) drop-shadow(0 0 3px rgba(5,10,18,0.9))'; root.appendChild(cv);
    ui = { root: root, cv: cv, view: new AS.View(cv, AS.BOUQ.cols, AS.BOUQ.rows), grid: new AS.Grid(AS.BOUQ.cols, AS.BOUQ.rows) };
    G.addOverlay({ el: root, resize: function () { layoutUI(G); } });
    layoutUI(G);
  }
  function layoutUI(G) {
    if (!ui || ui.dummy || !L) return;
    var S = itemSlots(L.g).bouquet, k = G.S / G.dpr;
    ui.view.resize(S.w * k, S.h * k, G.dpr);
    ui.base = S;
    positionBouquet(G);
  }
  function positionBouquet(G) {
    if (!ui || ui.dummy || !ui.base) return;
    var S = ui.base, k = G.S / G.dpr, oy = camOffset();
    var a = px.clamp(st.appear.bouquet === undefined ? 0 : st.appear.bouquet * 2, 0, 1);
    var w = parseFloat(ui.cv.style.width) || S.w * k;
    ui.cv.style.left = ((S.x * k) + (S.w * k - w) / 2) + 'px';
    ui.cv.style.top = (((S.y + S.h + oy) * k) - (parseFloat(ui.cv.style.height) || S.h * k)) + 'px';
    ui.cv.style.opacity = (st.phase === 'call' || st.phase === 'callAfter') ? 0 : ((st.phase === 'reveal' || st.phase === 'after') ? Math.max(0, 1 - st.rt / 1.5) : a);
    ui.cv.style.visibility = (!Save.hasItem('bouquet') && !Save.state.bouquet) ? 'hidden' : 'visible';
  }

  /* ---------- the letter ---------- */
  function openLetter(G) {
    if (st.phase !== 'table') return;
    st.phase = 'letter'; DNY.Interact.set([]);
    DNY.Audio.sfx('seal'); G.after(0.2, function () { DNY.Audio.sfx('paper'); });
    var B = DNY.data.birthday, finished = false;
    UI.modal({
      label: 'Your birthday letter', close: false, backdropClose: false,
      build: function (api) {
        var wrap = UI.el('div', 'letter-wrap', api.frame);
        var holder = UI.el('div', 'letter', wrap);
        if (UI.isPlaceholder(B.letter)) { holder.classList.add('placeholder-note'); holder.style.padding = '12px 14px'; holder.appendChild(px.pxIcon('pencil', 4, 'pencil')); }
        holder.appendChild(UI.richText(B.letter, 'hand'));
        var seal = UI.el('div', 'letter-seal-row', holder); seal.appendChild(px.pxIcon('envelope', 5));
        var f = api.foot();
        var done = UI.btn({ icon: 'check', label: 'DONE', aria: 'I have finished reading', cls: 'pxbtn primary big', scale: 4, textScale: 3, onClick: function () { finished = true; api.close(true); startReveal(G); } });
        f.appendChild(done);
        // she must reach the end of the letter first (unless it is short enough to fit)
        var check = function () { var atEnd = wrap.scrollTop + wrap.clientHeight >= wrap.scrollHeight - 12; done.disabled = !atEnd; done.style.visibility = atEnd ? 'visible' : 'hidden'; if (atEnd && !done.dataset.shown) { done.dataset.shown = '1'; done.classList.add('bob'); } };
        wrap.addEventListener('scroll', check); setTimeout(check, 60); setTimeout(check, 400);
        // keep a visible hint while there is more to read
        var hint = UI.el('div', 'center', f); hint.style.cssText = 'position:absolute;left:0;right:0;bottom:6px;pointer-events:none;';
        var scrollHint = px.pxIcon('arrow-down', 4, 'bob'); hint.appendChild(scrollHint);
        var upd = function () { var atEnd = wrap.scrollTop + wrap.clientHeight >= wrap.scrollHeight - 12; hint.style.display = atEnd ? 'none' : 'grid'; };
        wrap.addEventListener('scroll', upd); setTimeout(upd, 80); setTimeout(upd, 450);
      },
      onClose: function () { if (!finished) { st.phase = 'table'; G.refreshSceneHotspots(); } },
      focus: '.letter-wrap'
    });
    // the letter can be closed with Escape if she wants to come back to it later
  }

  function startReveal(G) {
    st.phase = 'reveal'; st.rt = 0; st.embers = [];
    DNY.Interact.set([]); removeButtons();
    DNY.Audio.sfx('reveal');
    G.after(REVEAL.hb, function () { DNY.Audio.sfx('chime'); });
    G.after(REVEAL.name, function () { DNY.Audio.sfx('sparkle'); glints.burst(L.g.W / 2, L.g.H * 0.34, 18, P.pink, 1.3); });
    G.after(REVEAL.age, function () { DNY.Audio.sfx('bell'); glints.burst(L.g.W / 2, L.g.H * 0.52, 26, P.goldPale, 1.5); });
  }

  /* ---------- buttons after the reveal ---------- */
  var btnRow = null;
  function showButtons(G) {
    removeButtons();
    btnRow = document.createElement('div');
    btnRow.className = 'finale-actions';
    btnRow.style.cssText = 'position:absolute;left:0;right:0;bottom:2%;display:flex;flex-wrap:wrap;gap:8px;justify-content:center;align-items:center;padding:0 10px;pointer-events:none;z-index:6;';
    var a = UI.btn({ icon: 'replay', label: 'AGAIN', aria: 'Watch the birthday reveal again', cls: 'pxbtn primary', scale: 3, textScale: 1, onClick: function () { startReveal(G); } });
    var b = UI.btn({ icon: 'envelope', label: 'LETTER', aria: 'Read the letter again', cls: 'pxbtn gold', scale: 3, textScale: 1, onClick: function () { removeButtons(); st.phase = 'table'; st.rt = 0; st.embers = []; G.refreshSceneHotspots(); openLetter(G); } });
    var c = UI.btn({ icon: 'map', label: 'MAP', aria: 'Open the map', cls: 'pxbtn', scale: 3, textScale: 1, onClick: function () { DNY.Nav.open(); } });
    var d = UI.btn({ icon: 'replay', label: 'REPLAY EVENING', aria: 'Replay the entire evening from the beginning', cls: 'pxbtn primary', scale: 3, textScale: 1, onClick: function () {
      UI.confirm({ icon: 'replay', text: 'Replay the whole evening from the beginning?', yesAria: 'Yes, replay evening', noAria: 'No, stay here', onYes: function () { G.restart(); } });
    } });
    [a, b, c, d].forEach(function (x) { x.style.pointerEvents = 'auto'; x.style.minHeight = '48px'; x.style.padding = '6px 9px'; btnRow.appendChild(x); });
    document.getElementById('overlay').appendChild(btnRow);
    a.focus && setTimeout(function () { try { a.focus({ preventScroll: true }); } catch (e) {} }, 80);
  }
  function removeButtons() { if (btnRow && btnRow.parentNode) btnRow.parentNode.removeChild(btnRow); btnRow = null; }

  DNY.Game.register(scene);
})(window.DNY = window.DNY || {});
