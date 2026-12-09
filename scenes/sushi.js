/* ============================================================
   scenes/sushi.js — the counter at KOTO SUSHI
   A fixed 388x202 picture. She sits at the counter, the chef calls the
   order, and she makes three dishes herself, each with its own little game:
     salmon nigiri : press the rice (timing) + slice the fish (drag)
     tuna maki     : remember the order (memory) + roll the mat (drag)
     third dish    : hold to cook, release in the zone + brush the glaze (timing)
   Then the receipt, the fortune cookie and the next clue.
   ============================================================ */
(function (DNY) {
  'use strict';
  var px = DNY.px, P = DNY.P, R = px.R, PX = px.PX, UI = DNY.UI, Save = DNY.Save, FX = DNY.FX, Inv = DNY.Inventory, clamp = px.clamp;

  var ART = DNY.art.counter, W = ART.w, H = ART.h;
  var bgImg = new Image(), bgOK = false; bgImg.onload = function () { bgOK = true; }; bgImg.src = ART.img;
  var sprites = {};
  var NAMES = { salmon: 'SALMON NIGIRI', tuna: 'TUNA MAKI', tamago: 'TAMAGO', ebi: 'EBI NIGIRI', inari: 'INARI', cucumber: 'CUCUMBER MAKI', edamame: 'EDAMAME', ginger: 'GINGER' };
  var ARIA = { salmon: 'Salmon nigiri', tuna: 'Tuna maki', tamago: 'Tamago, sweet egg sushi', ebi: 'Ebi, shrimp nigiri', inari: 'Inari, tofu pouch sushi', cucumber: 'Cucumber maki', edamame: 'A bowl of edamame', ginger: 'A dish of pickled ginger' };
  var RIM = { salmon: P.pink, tuna: P.burgundy, tamago: P.gold, ebi: P.pink, inari: P.gold, cucumber: P.sage, edamame: P.sage, ginger: P.cream };


  /* ---------- sushi sprites (pixel art, 18x12) ---------- */
  function rice(g, x, y, w, h) {
    R(g, x, y, w, h, '#F4EFE0'); R(g, x, y, w, 1, '#fff'); R(g, x, y + h - 1, w, 1, '#CFC6AE');
    for (var i = 0; i < w; i += 3) PX(g, x + i, y + 2 + (i % 2), '#DDD5BE');
  }
  function sprite(type) {
    if (sprites[type]) return sprites[type];
    var c = px.makeCanvas(18, 12), g = c.g, i;
    if (type === 'salmon') {
      rice(g, 3, 6, 12, 5);
      R(g, 2, 3, 14, 4, '#EE8C73'); R(g, 2, 3, 14, 1, '#F7B09A'); R(g, 2, 6, 14, 1, '#CF6B55');
      for (i = 3; i < 15; i += 3) { R(g, i, 3, 1, 4, '#FBD2C4'); }
      PX(g, 1, 4, '#EE8C73'); PX(g, 16, 4, '#EE8C73');
    } else if (type === 'tuna') {
      [[1, 2], [9, 2]].forEach(function (o) {
        px.circle(g, o[0] + 4, o[1] + 5, 4, P.ink); px.circle(g, o[0] + 4, o[1] + 5, 3, '#F4EFE0');
        px.circle(g, o[0] + 4, o[1] + 5, 1, '#B3263E'); PX(g, o[0] + 3, o[1] + 4, '#E5546C');
      });
    } else if (type === 'tamago') {
      rice(g, 3, 6, 12, 5);
      R(g, 3, 2, 12, 5, '#F2C14E'); R(g, 3, 2, 12, 1, '#FBE08C'); R(g, 3, 6, 12, 1, '#C79A2A');
      R(g, 8, 1, 3, 7, P.ink); R(g, 9, 1, 1, 7, '#1d2b3a');
    } else if (type === 'ebi') {
      rice(g, 3, 6, 12, 5);
      R(g, 2, 3, 14, 4, '#F7B28F'); R(g, 2, 3, 14, 1, '#FCD3B8');
      for (i = 3; i < 15; i += 3) R(g, i, 4, 1, 3, '#E56F58');
      R(g, 15, 5, 3, 2, '#E56F58'); PX(g, 17, 4, '#E56F58');
    } else if (type === 'inari') {
      for (var y = 0; y < 8; y++) { var hw = 3 + Math.floor(y * 0.75); R(g, 9 - hw, 2 + y, hw * 2, 1, y < 2 ? '#C98A3F' : '#A9702D'); }
      R(g, 4, 2, 10, 1, '#E3A957'); R(g, 5, 3, 8, 1, '#F4EFE0'); PX(g, 7, 3, '#7aa86c'); PX(g, 10, 3, '#D84A5C');
    } else if (type === 'cucumber') {
      [[1, 2], [9, 2]].forEach(function (o) {
        px.circle(g, o[0] + 4, o[1] + 5, 4, P.ink); px.circle(g, o[0] + 4, o[1] + 5, 3, '#F4EFE0');
        px.circle(g, o[0] + 4, o[1] + 5, 1, '#6aa86c'); PX(g, o[0] + 3, o[1] + 4, '#9bd29d');
      });
    } else if (type === 'edamame') {
      R(g, 3, 6, 12, 5, '#3a5a8c'); R(g, 3, 6, 12, 1, '#7ea5d1'); R(g, 4, 11, 10, 1, '#26406a');
      for (i = 0; i < 6; i++) { px.circle(g, 5 + (i % 3) * 4, 4 + (i >> 1) % 2 * 1, 2, '#6aa86c'); PX(g, 4 + (i % 3) * 4, 3, '#a2d6a4'); }
    } else if (type === 'ginger') {
      R(g, 4, 7, 10, 4, '#F4EFE0'); R(g, 4, 7, 10, 1, '#fff');
      for (i = 0; i < 4; i++) { R(g, 5 + i * 2, 4 + (i & 1), 3, 3, '#F2A8B5'); R(g, 5 + i * 2, 4 + (i & 1), 3, 1, '#F8D0D8'); }
    }
    sprites[type] = c.c;
    return c.c;
  }


  function third() { var t = DNY.data.birthday.sushiThird; return ['tamago', 'ebi', 'inari', 'cucumber'].indexOf(t) >= 0 ? t : 'tamago'; }
  function targets() { return ['salmon', 'tuna', third()]; }

  var PN = { x: 40, y: 106, w: 308, h: 92 };             // the prep board panel
  var CHEF = { x: 163, y: 98 };                          // where finished plates leave the kitchen
  var SLOT = [{ x: 192, y: 154 }, { x: 214, y: 154 }, { x: 236, y: 154 }];
  var COOKIE = { x: 340, y: 152, w: 24, h: 16 };
  var st, glints, steams, keyDown, keyUp, ptrMove, ptrUp;

  /* ---------- helpers ---------- */
  function say(txt, sec) { st.bubble = { t: txt, left: sec || 1.6 }; }
  function bubble(g, x, y, txt) {
    var w = px.textWidth(txt, 1) + 10;
    R(g, x - w / 2 - 1, y - 1, w + 2, 15, P.ink); R(g, x - w / 2, y, w, 13, P.cream); R(g, x - 2, y + 13, 5, 2, P.cream); R(g, x - 1, y + 15, 3, 1, P.cream);
    px.text(g, txt, x, y + 4, P.ink, 1, { align: 'center' });
  }
  function stars(g, x, y, n, of) { for (var i = 0; i < of; i++) px.sparkle(g, x + i * 7, y, i < n ? 2 : 1, i < n ? P.gold : '#6a5a3a'); }
  function bar(g, x, y, w, h) { R(g, x - 1, y - 1, w + 2, h + 2, P.ink); R(g, x, y, w, h, '#2a1a10'); }
  function riceBlob(g, cx, cy, w, h) { px.ellipse(g, cx, cy, w, h, '#F4EFE0'); px.ellipse(g, cx, cy - 1, w - 1, Math.max(1, h - 2), '#fff'); for (var i = -w + 2; i < w - 1; i += 3) PX(g, cx + i, cy + ((i / 3) & 1), '#DDD5BE'); }

  /* ---------- step games ---------- */
  // each: { title, hint, init(), update(dt), draw(g,x,y,w,h,t), down(x,y), up(x,y), move(x,y), tap(), key(k), done, score }
  function timingStep(need, title, hint, tint) {
    var s = { title: title, hint: hint || 'TAP IN THE GREEN', done: false, score: 0, hits: 0, sum: 0, miss: 0, m: 0, dir: 1, v: 0.85, zc: 0.55, zw: 0.3, flash: 0, shake: 0, res: '' };
    s.newZone = function () { s.zc = 0.25 + Math.random() * 0.5; s.zw = Math.max(0.14, 0.3 - s.hits * 0.05); s.v = 0.85 + s.hits * 0.22; };
    s.update = function (dt) { if (s.done) return; s.m += s.dir * s.v * dt; if (s.m > 1) { s.m = 1; s.dir = -1; } if (s.m < 0) { s.m = 0; s.dir = 1; } s.flash = Math.max(0, s.flash - dt); s.shake = Math.max(0, s.shake - dt); };
    s.tap = function () {
      if (s.done || s.flash > 0.12) return;
      var d = Math.abs(s.m - s.zc), q = d < s.zw * 0.22 ? 3 : (d < s.zw * 0.5 ? 2 : 0);
      if (q) { s.hits++; s.sum += q; s.res = q === 3 ? 'PERFECT' : 'GOOD'; s.flash = 0.5; DNY.Audio.sfx(q === 3 ? 'sparkle' : 'pop'); glints.burst(PN.x + PN.w / 2, PN.y + 52, q === 3 ? 10 : 4, P.goldPale, 0.6); say(s.res + '!', 0.8); if (s.hits >= need) { s.done = true; s.score = clamp(Math.round(s.sum / need - s.miss * 0.5), 1, 3); } else s.newZone(); }
      else { s.miss++; s.shake = 0.3; s.res = 'MISS'; DNY.Audio.sfx('nope'); }
    };
    s.down = s.tap; s.key = function (k) { if (k === ' ' || k === 'Enter') s.tap(); };
    s.draw = function (g, x, y, w, h, t) {
      var bw = w - 60, bx = x + 30, by = y + 8; bar(g, bx, by, bw, 8);
      R(g, bx + Math.round((s.zc - s.zw / 2) * bw), by, Math.round(s.zw * bw), 8, '#4f8a5c'); R(g, bx + Math.round((s.zc - s.zw * 0.11) * bw), by, Math.max(2, Math.round(s.zw * 0.22 * bw)), 8, '#9bd29d');
      R(g, bx + Math.round(s.m * bw) - 1, by - 3, 3, 14, P.cream);
      for (var i = 0; i < need; i++) px.circle(g, x + w / 2 - (need - 1) * 6 + i * 12, by + 20, 3, i < s.hits ? P.gold : '#3a2a1a');
      var sq = s.hits / need, sh = s.shake > 0 ? Math.round(Math.sin(t * 60) * 1.5) : 0, cx = x + w / 2 + sh, cy = y + h - 22;
      if (title.indexOf('RICE') >= 0) { riceBlob(g, cx, cy, Math.round(11 + sq * 9), Math.round(11 - sq * 4)); }
      else { px.ellipse(g, cx, cy, 16, 9, '#F7B09A'); px.ellipse(g, cx, cy - 1, 14, 7, tint || '#EE8C73'); for (var q = -10; q < 11; q += 5) R(g, cx + q, cy - 4, 1, 7, 'rgba(255,255,255,.35)'); px.circle(g, cx + 6, cy - 2, 1 + Math.round(sq * 2), P.goldPale); }
      if (s.flash > 0) px.text(g, s.res, cx, cy - 22 - Math.round((0.5 - s.flash) * 8), s.res === 'PERFECT' ? P.goldPale : P.cream, 1, { align: 'center', shadow: P.ink });
      if (s.res === 'MISS' && s.shake > 0) px.text(g, 'TRY AGAIN', cx, cy - 22, '#ff8a8a', 1, { align: 'center', shadow: P.ink });
    };
    s.newZone(); return s;
  }

  function sliceStep() {
    var s = { title: 'SLICE THE SALMON', hint: 'DRAG ACROSS THE DOTTED LINES', done: false, score: 0, cuts: [false, false, false], t0: 0, last: null, down_: false, kn: 0 };
    var fx = function (r) { return PN.x + 70 + Math.round(r * (PN.w - 140)); };
    s.update = function (dt) { if (!s.done) s.t0 += dt; };
    s.cut = function (i) { if (s.cuts[i]) return; s.cuts[i] = true; DNY.Audio.sfx('crack'); glints.burst(fx((i + 1) / 4), PN.y + 62, 6, '#fbd2c4', 0.5); if (s.cuts.every(Boolean)) { s.done = true; s.score = s.t0 < 4.5 ? 3 : (s.t0 < 9 ? 2 : 1); } };
    s.down = function (x) { s.down_ = true; s.last = x; s.kn = x; };
    s.up = function () { s.down_ = false; s.last = null; };
    s.move = function (x) { if (!s.down_ || s.last === null) return; s.kn = x; for (var i = 0; i < 3; i++) { var c = fx((i + 1) / 4); if ((s.last - c) * (x - c) <= 0 && Math.abs(x - s.last) > 0) s.cut(i); } s.last = x; };
    s.key = function (k) { if (k === ' ' || k === 'Enter') for (var i = 0; i < 3; i++) if (!s.cuts[i]) { s.cut(i); break; } };
    s.draw = function (g, x, y, w, h, t) {
      var x0 = fx(0), x1 = fx(1), cy = y + h - 24, gaps = 0;
      for (var i = 0; i < 4; i++) {
        var a = fx(i / 4), b = fx((i + 1) / 4), gl = (i > 0 && s.cuts[i - 1] ? 2 : 0) + (i < 3 && s.cuts[i] ? 2 : 0), off = (i - 1.5) * (s.cuts.filter(Boolean).length * 1.4);
        R(g, a + gl / 2 + off, cy - 9, b - a - gl, 16, '#EE8C73'); R(g, a + gl / 2 + off, cy - 9, b - a - gl, 2, '#F7B09A'); R(g, a + gl / 2 + off, cy + 5, b - a - gl, 2, '#CF6B55');
        for (var k = 0; k < 3; k++) R(g, a + 4 + k * 6 + off, cy - 5 + k, 1, 9, '#FBD2C4');
      }
      for (var c = 0; c < 3; c++) if (!s.cuts[c]) for (var yy = cy - 14; yy < cy + 11; yy += 3) R(g, fx((c + 1) / 4), yy, 1, 1, P.cream);
      if (s.down_ || !s.done) { var kx = clamp(s.kn || x0 - 8, x0 - 14, x1 + 14), ky = cy - 22; R(g, kx, ky, 2, 18, '#dfe8ee'); R(g, kx, ky, 1, 18, '#fff'); R(g, kx - 3, ky - 6, 8, 6, '#43291C'); }
    };
    return s;
  }

  function memoryStep() {
    var ING = [{ n: 'RICE', c: '#F4EFE0' }, { n: 'TUNA', c: '#B3263E' }, { n: 'CUKE', c: '#6aa86c' }, { n: 'NORI', c: '#1d2b24' }];
    var r = px.rng(Math.floor(Math.random() * 9999)), seq = [Math.floor(r() * 4), Math.floor(r() * 4), Math.floor(r() * 4)];
    var s = { seq: seq, title: 'REMEMBER THE ORDER', hint: 'WATCH, THEN TAP THEM IN ORDER', done: false, score: 0, mode: 'show', i: 0, t: 0.8, lit: -1, mistakes: 0, ok: 0, flash: -1, fl: 0 };
    var tile = function (i) { var tw = 56, gap = 10, x0 = PN.x + (PN.w - (4 * tw + 3 * gap)) / 2; return { x: x0 + i * (tw + gap), y: PN.y + 38, w: tw, h: 36 }; };
    s.update = function (dt) {
      s.fl = Math.max(0, s.fl - dt);
      if (s.mode === 'show') { s.t -= dt; if (s.t <= 0) { if (s.i >= seq.length + 0 && s.lit < 0) { s.mode = 'input'; s.i = 0; s.ok = 0; return; } if (s.lit >= 0) { s.lit = -1; s.t = 0.25; if (s.i >= seq.length) { s.mode = 'input'; s.i = 0; } } else { s.lit = seq[s.i]; s.i++; s.t = 0.7; DNY.Audio.sfx('plate'); } } }
    };
    s.press = function (i) {
      if (s.mode !== 'input' || s.done) return; s.flash = i; s.fl = 0.25;
      if (i === seq[s.ok]) { s.ok++; DNY.Audio.sfx('pop'); if (s.ok >= seq.length) { s.done = true; s.score = s.mistakes === 0 ? 3 : (s.mistakes === 1 ? 2 : 1); } }
      else { s.mistakes++; s.ok = 0; DNY.Audio.sfx('nope'); say('WATCH AGAIN', 1); s.mode = 'show'; s.i = 0; s.lit = -1; s.t = 0.9; }
    };
    s.down = function (x, y) { for (var i = 0; i < 4; i++) { var t = tile(i); if (x >= t.x && x <= t.x + t.w && y >= t.y - 6 && y <= t.y + t.h + 6) { s.press(i); return; } } };
    s.key = function (k) { if (k >= '1' && k <= '4') s.press(+k - 1); };
    s.draw = function (g, x, y, w, h, t) {
      for (var i = 0; i < 4; i++) {
        var tl = tile(i), on = s.lit === i || (s.flash === i && s.fl > 0);
        R(g, tl.x - 1, tl.y - 1, tl.w + 2, tl.h + 2, P.ink); R(g, tl.x, tl.y, tl.w, tl.h, on ? '#6b4430' : '#3a2616'); if (on) R(g, tl.x, tl.y, tl.w, 2, P.goldPale);
        px.ellipse(g, tl.x + tl.w / 2, tl.y + 14, 11, 7, ING[i].c); R(g, tl.x + 16, tl.y + 11, 8, 2, 'rgba(255,255,255,.3)');
        px.text(g, ING[i].n, tl.x + tl.w / 2, tl.y + 27, P.cream, 1, { align: 'center' });
        px.text(g, String(i + 1), tl.x + 4, tl.y + 3, '#a07a52', 1);
      }
      for (var k = 0; k < seq.length; k++) px.circle(g, x + w / 2 - 12 + k * 12, y + 22, 3, k < (s.mode === 'input' ? s.ok : 0) ? P.gold : '#3a2a1a');
      if (s.mode === 'show') px.text(g, 'WATCH', x + w / 2, y + 8, P.goldPale, 1, { align: 'center' });
    };
    return s;
  }

  function rollStep() {
    var s = { title: 'ROLL THE MAKI', hint: 'DRAG UP ON THE MAT, OR TAP TO ROLL', done: false, score: 0, p: 0, t0: 0, ly: null };
    s.update = function (dt) { if (!s.done) s.t0 += dt; };
    s.add = function (d) { if (s.done) return; s.p = clamp(s.p + d, 0, 1); if (Math.random() < 0.3) DNY.Audio.sfx('step'); if (s.p >= 1) { s.done = true; s.score = s.t0 < 5 ? 3 : (s.t0 < 9 ? 2 : 1); } };
    s.down = function (x, y) { s.ly = y; s.tapAdd = true; };
    s.move = function (x, y) { if (s.ly === null) return; var d = s.ly - y; if (d > 0) s.add(d / 70); s.ly = y; };
    s.up = function () { s.ly = null; };
    s.tap = function () { s.add(0.09); }; s.key = function (k) { if (k === ' ' || k === 'Enter') s.add(0.09); };
    s.draw = function (g, x, y, w, h, t) {
      var cx = x + w / 2, my = y + h - 14, mw = 120, mh = 40;
      R(g, cx - mw / 2, my - mh, mw, mh, '#c9a45c'); for (var i = 0; i < mw; i += 4) R(g, cx - mw / 2 + i, my - mh, 1, mh, '#a9843c'); R(g, cx - mw / 2, my - mh, mw, 2, '#e2c27e');
      var roll = s.p, ry = my - mh + Math.round(roll * (mh - 18));
      R(g, cx - 50, my - mh + 4, 100, Math.round(24 * (1 - roll * 0.4)), '#1d2b24');
      R(g, cx - 46, my - mh + 7, 92, Math.round(18 * (1 - roll * 0.4)), '#F4EFE0'); R(g, cx - 40, my - mh + 13, 80, 4, '#B3263E');
      if (roll > 0.15) { var rr = Math.round(5 + roll * 8); R(g, cx - 50, ry - rr + 12, 100, rr * 2, '#1d2b24'); R(g, cx - 50, ry - rr + 12, 100, 2, '#2e4a3c'); px.circle(g, cx - 50, ry + 12, rr, '#F4EFE0'); px.circle(g, cx - 50, ry + 12, 3, '#B3263E'); px.circle(g, cx + 50, ry + 12, rr, '#1d2b24'); }
      bar(g, x + 30, y + 8, w - 60, 6); R(g, x + 30, y + 8, Math.round((w - 60) * s.p), 6, P.gold);
    };
    return s;
  }

  function cookStep(type) {
    var T = { tamago: { n: 'COOK THE TAMAGO', a: '#fbe08c', b: '#c79a2a' }, ebi: { n: 'POACH THE EBI', a: '#d8c6b4', b: '#f2765e' }, inari: { n: 'FRY THE TOFU POUCH', a: '#e7c88a', b: '#a9702d' }, cucumber: { n: 'CHILL THE CUCUMBER', a: '#9bd29d', b: '#4f8a5c' } }[type];
    var s = { title: T.n, hint: 'HOLD TO HEAT, LET GO IN THE GOLD ZONE', done: false, score: 0, heat: 0, holding: false, round: 0, rounds: 2, sum: 0, z0: 0.62, flash: 0, res: '' };
    s.update = function (dt) { if (s.done) return; s.flash = Math.max(0, s.flash - dt); if (s.holding) { s.heat += dt / 2.1; if (s.heat >= 1) s.release(); } else s.heat = Math.max(0, s.heat - dt * 1.4); };
    s.down = function () { if (s.done || s.flash > 0.2) return; s.holding = true; DNY.Audio.sfx('click'); };
    s.release = function () {
      if (!s.holding) return; s.holding = false;
      var d = Math.abs(s.heat - (s.z0 + 0.09)), q = d < 0.04 ? 3 : (d < 0.11 ? 2 : (s.heat >= 1 ? 0 : 1));
      s.res = q === 3 ? 'PERFECT' : (q === 2 ? 'GOOD' : (s.heat >= 1 ? 'TOO HOT' : 'TOO RAW')); s.flash = 0.7; s.sum += q || 1; s.round++; DNY.Audio.sfx(q >= 2 ? 'sparkle' : 'nope'); say(s.res + '!', 0.9);
      s.heat = 0; if (s.round >= s.rounds) { s.done = true; s.score = clamp(Math.round(s.sum / s.rounds), 1, 3); } else s.z0 = 0.5 + Math.random() * 0.25;
    };
    s.up = s.release;
    s.key = function (k, dn) { if (k === ' ' || k === 'Enter') { if (dn) s.down(); else s.release(); } };
    s.draw = function (g, x, y, w, h, t) {
      var cx = x + w / 2, my = y + h - 18;
      px.ellipse(g, cx, my, 36, 12, '#1a1410'); px.ellipse(g, cx, my - 1, 34, 10, '#2a2420'); R(g, cx + 34, my - 3, 18, 3, '#43291C');
      var col = px.mix(T.a, T.b, clamp(s.heat * 1.1, 0, 1)); px.ellipse(g, cx, my - 2, 24, 7, col); px.ellipse(g, cx, my - 3, 20, 5, px.mix(col, '#ffffff', 0.18));
      if (s.holding) for (var i = 0; i < 5; i++) { var fx = cx - 22 + i * 11, fh = 3 + Math.floor((Math.sin(t * 14 + i * 2) + 1) * 2); R(g, fx, my + 7, 3, fh, i & 1 ? '#ff8a3a' : '#ffc23a'); R(g, fx + 1, my + 7 + 1, 1, fh - 1, '#fff3c0'); }
      if (s.holding && s.heat > 0.3) for (var j = 0; j < 3; j++) px.text(g, 'o', cx - 10 + j * 10 + Math.round(Math.sin(t * 3 + j) * 2), my - 14 - ((t * 14 + j * 5) % 14), 'rgba(235,235,235,.7)', 1);
      var mx = x + w - 34, mt = y + 12, mh = h - 28; bar(g, mx, mt, 9, mh);
      R(g, mx, mt + Math.round((1 - s.z0 - 0.18) * mh), 9, Math.round(0.18 * mh), '#c79a2a'); R(g, mx, mt + Math.round((1 - s.z0 - 0.1) * mh), 9, Math.round(0.02 * mh) + 1, P.goldPale);
      R(g, mx + 1, mt + mh - Math.round(clamp(s.heat, 0, 1) * mh), 7, Math.round(clamp(s.heat, 0, 1) * mh), '#ff8a3a');
      for (var r = 0; r < s.rounds; r++) px.circle(g, x + 38 + r * 10, y + 14, 3, r < s.round ? P.gold : '#3a2a1a');
      if (s.flash > 0) px.text(g, s.res, cx, my - 28, s.res === 'PERFECT' ? P.goldPale : P.cream, 1, { align: 'center', shadow: P.ink });
    };
    return s;
  }

  function dishDef(i) {
    var tp = targets()[i];
    if (i === 0) return { type: tp, name: 'SALMON NIGIRI', steps: [function () { return timingStep(3, 'SHAPE THE RICE', 'TAP IN THE GREEN'); }, sliceStep] };
    if (i === 1) return { type: tp, name: 'TUNA MAKI', steps: [memoryStep, rollStep] };
    return { type: tp, name: ({ tamago: 'TAMAGO', ebi: 'EBI NIGIRI', inari: 'INARI', cucumber: 'CUCUMBER MAKI' })[tp], steps: [function () { return cookStep(tp); }, function () { return timingStep(2, 'BRUSH THE GLAZE', 'TAP IN THE GREEN', '#d8a24a'); }] };
  }

  /* ---------- scene ---------- */
  var scene = {
    id: 'sushi', audio: 'sushi', logical: { w: W, h: H },
    debug: function () { return st; },

    enter: function (G) {
      glints = new FX.Glints();
      steams = [new FX.Steam(121, 86, { rate: 5, width: 5, rise: 12, drift: 2, color: '#E8DFC9' }), new FX.Steam(149, 140, { rate: 3, width: 3, rise: 9, drift: 1, color: '#E8DFC9' }), new FX.Steam(304, 140, { rate: 3, width: 3, rise: 9, drift: 1, color: '#E8DFC9' }), new FX.Steam(215, 99, { rate: 3, width: 6, rise: 10, drift: 2, color: '#E8DFC9' })];
      var got = (Save.state.sushi.got || []).slice(), done = Save.hasItem('receipt');
      st = { phase: done ? 'done' : 'intro', dish: got.length, step: 0, got: got, stars: (Save.state.sushi.stars || []).slice(), game: null, dd: null, bubble: null, fly: [], hover: 0, cookie: Save.hasItem('fortune') ? 'cracked' : 'whole', crack: 0, wait: 0, idle: 0 };
      if (done) st.got = targets().slice();
      if (!done) G.after(0.9, function () { say('IRASSHAIMASE!', 2.4); DNY.Audio.sfx('bell'); });
      keyDown = function (e) { if (!st.game || st.phase !== 'play' || DNY.UI.stack.length) return; if (st.game.key) { st.game.key(e.key, true); if (e.key === ' ' || e.key === 'Enter') e.preventDefault(); } };
      keyUp = function (e) { if (st.game && st.phase === 'play' && st.game.key) st.game.key(e.key, false); };
      ptrMove = function (e) { if (st.game && st.game.move && st.phase === 'play') { var p = DNY.Game.pt(e); st.game.move(p.x, p.y); } };
      ptrUp = function (e) { if (st.game && st.game.up && st.phase === 'play') { var p = DNY.Game.pt(e); st.game.up(p.x, p.y); } };
      document.addEventListener('keydown', keyDown); document.addEventListener('keyup', keyUp);
      window.addEventListener('pointermove', ptrMove); window.addEventListener('pointerup', ptrUp); window.addEventListener('pointercancel', ptrUp);
    },
    exit: function () {
      Save.state.sushi.got = st.got.slice(); Save.state.sushi.stars = st.stars.slice(); Save.save();
      document.removeEventListener('keydown', keyDown); document.removeEventListener('keyup', keyUp);
      window.removeEventListener('pointermove', ptrMove); window.removeEventListener('pointerup', ptrUp); window.removeEventListener('pointercancel', ptrUp);
    },

    hotspots: function (G) {
      var out = [];
      if (st.phase === 'intro') out.push({ id: 'chef', label: 'TAP TO ORDER', aria: 'Talk to the chef and order', hint: true, x: 140, y: 62, w: 50, h: 48, pad: 3, onActivate: function () { openOrder(G); } });
      if (st.phase === 'order') out.push({ id: 'start', label: '', aria: 'Start cooking', x: PN.x + PN.w / 2 - 36, y: PN.y + PN.h - 26, w: 72, h: 20, pad: 4, onActivate: function () { startDish(G); } });
      if (st.phase === 'play') out.push({ id: 'act', label: '', aria: 'Cooking game. Press space or tap to act.', x: PN.x, y: PN.y, w: PN.w, h: PN.h, pad: 0,
        pointerdown: function (s, e) { var p = G.pt(e); if (st.game && st.game.down) st.game.down(p.x, p.y); },
        onActivate: function (s, e) { if (e && e.detail === 0 && st.game && st.game.tap) st.game.tap(); } });
      if (st.phase === 'wait' && st.fly.length === 0) out.push({ id: 'receipt-ready', label: 'PRINT RECEIPT', aria: 'All sushi is ready. Tap to print the receipt and continue', hint: true, x: 274, y: 106, w: 54, h: 28, pad: 5, onActivate: function () { printReceipt(G); } });
      if (st.phase === 'done') { out.push({ id: 'cookie', label: 'FORTUNE COOKIE', aria: 'Fortune cookie', hint: st.cookie === 'whole', done: st.cookie !== 'whole', x: COOKIE.x, y: COOKIE.y, w: COOKIE.w, h: COOKIE.h, pad: 4, onActivate: function () { crack(G); } }); out.push({ id: 'leave-sushi', label: 'CONTINUE TO FIFTH AVENUE', buttonLines: ['CONTINUE', 'TO FIFTH AVENUE'], visibleButton: true, aria: 'Continue to Fifth Avenue by taxi', x: 254, y: 5, w: 128, h: 26, pad: 0, onActivate: function () { Save.unlock('christmas'); Save.save(true); G.goto('christmas'); } }); }
      return out;
    },

    update: function (dt, t, G) {
      steams.forEach(function (s) { s.update(dt, t); }); glints.update(dt);
      if (st.bubble) { st.bubble.left -= dt; if (st.bubble.left <= 0) st.bubble = null; }
      if (st.game && st.phase === 'play') {
        st.game.update(dt);
        if (st.game.done && !st.advancing) { st.advancing = true; var sc = st.game.score; st.stepScores.push(sc); G.after(0.9, function () { nextStep(G); }); }
      }
      for (var i = st.fly.length - 1; i >= 0; i--) {
        var f = st.fly[i]; f.t += dt; var k = clamp(f.t / 0.9, 0, 1);
        f.x = px.lerp(f.x0, f.x1, px.ease(k)); f.y = px.lerp(f.y0, f.y1, px.ease(k)) - Math.sin(k * Math.PI) * 26;
        if (f.t >= 0.9) { st.fly.splice(i, 1); glints.burst(f.x1, f.y1, 10, P.goldPale, 0.7); DNY.Audio.sfx('plate'); if (f.last) { st.phase = 'wait'; G.refreshSceneHotspots(); } }
      }
      if (st.cookie === 'cracking') { st.crack += dt; if (st.crack > 1.2) { st.cookie = 'cracked'; showFortune(G); } }
    },

    draw: function (g, t, dt, G) {
      g.fillStyle = P.ink; g.fillRect(0, 0, W, H);
      if (bgOK) g.drawImage(bgImg, 0, 0);
      // warm light cones under the hanging lamps
      [35, 142, 247, 352].forEach(function (lx, i) { g.save(); g.globalAlpha = 0.07 + 0.015 * Math.sin(t * 2 + i * 1.7); for (var r = 0; r < 14; r++) R(g, lx - 5 - r, 53 + r * 2, 10 + r * 2, 2, '#ffe9b0'); g.restore(); });
      steams.forEach(function (s) { s.draw(g); });
      drawCat(g, 14, 139, t);
      // the finished plates on the counter
      for (var d = 0; d < 3; d++) if (st.got.indexOf(targets()[d]) >= 0 || (st.phase === 'done')) { var sl = SLOT[d], ty = targets()[d]; drawPlate(g, sl.x, sl.y, ty); }
      if (st.phase === 'done') {
        drawCookie(g, t);
      }
      // chef speech
      if (st.bubble) bubble(g, 165, 40, st.bubble.t);
      if (st.phase === 'intro' && !st.bubble && Math.floor(t * 1.4) % 3 === 0) bubble(g, 165, 40, 'ORDER UP?');
      // panel
      if (st.phase === 'order' || st.phase === 'play') drawPanel(g, t);
      if (st.phase === 'wait' && st.fly.length === 0) { g.save(); g.globalAlpha = 0.92; R(g, 246, 101, 86, 18, '#2b211b'); px.text(g, 'TAP TO PRINT', 289, 106, P.goldPale, 1, { align: 'center' }); g.restore(); }
      st.fly.forEach(function (f) { g.drawImage(sprite(f.type), Math.round(f.x - 9), Math.round(f.y - 6)); });
      glints.draw(g);
      g.save(); g.globalAlpha = 0.04; R(g, 0, 0, W, H, '#FFB866'); g.restore();
      g.drawImage(FX.vignette(W, H, 0.55), 0, 0);
    }
  };

  function drawPlate(g, x, y, type) {
    g.save(); g.globalAlpha = 0.18; px.ellipse(g, x, y + 5, 12, 3, '#171d21'); g.restore();
    // low-profile warm stoneware, shaded to sit naturally on the wooden counter
    px.ellipse(g, x, y + 3, 12, 4, '#b9aa91');
    px.ellipse(g, x, y + 2, 11, 3, '#d8cbb2');
    px.ellipse(g, x, y + 2, 8, 2, '#b8aa92');
    px.ellipse(g, x, y + 1, 7, 2, '#d2c4aa');
    g.drawImage(sprite(type), x - 9, y - 8);
  }
  function drawCat(g, x, y, t) {
    R(g, x, y + 6, 14, 12, '#F0E8D8'); R(g, x, y + 6, 14, 1, '#fff'); R(g, x + 1, y, 12, 8, '#F0E8D8'); R(g, x + 1, y - 3, 3, 4, '#F0E8D8'); R(g, x + 10, y - 3, 3, 4, '#F0E8D8'); PX(g, x + 2, y - 2, P.pink); PX(g, x + 11, y - 2, P.pink);
    PX(g, x + 4, y + 3, P.ink); PX(g, x + 9, y + 3, P.ink); PX(g, x + 6, y + 5, P.pink); R(g, x + 1, y + 8, 12, 2, P.red); R(g, x + 6, y + 10, 3, 3, P.gold);
    var w = Math.round(Math.sin(t * 3) * 2); R(g, x + 13, y + 3 + w, 3, 7, '#F0E8D8'); R(g, x + 13, y + 2 + w, 3, 1, P.pink);
  }
  function drawCookie(g, t) {
    var x = COOKIE.x, y = COOKIE.y; R(g, x - 1, y + 13, 26, 2, '#F0E8D8'); R(g, x - 1, y + 14, 26, 1, P.burgundy);
    if (st.cookie === 'whole') { var j = (Math.floor(t * 1.5) % 4 === 0) ? -1 : 0; R(g, x + 3, y + 5 + j, 18, 9, '#E3A957'); R(g, x + 1, y + 7 + j, 4, 6, '#E3A957'); R(g, x + 19, y + 7 + j, 4, 6, '#E3A957'); R(g, x + 5, y + 3 + j, 14, 3, '#F2C27A'); R(g, x + 10, y + 7 + j, 6, 6, '#A9702D'); }
    else if (st.cookie === 'cracking') { var k = clamp(st.crack, 0, 1), s = Math.round(k * 6); R(g, x + 2 - s, y + 6, 9, 8, '#E3A957'); R(g, x + 13 + s, y + 6, 9, 8, '#E3A957'); R(g, x + 9, y + 9 - Math.round(k * 10), 7, 3, '#fff'); }
    else { R(g, x + 2, y + 8, 9, 6, '#E3A957'); R(g, x + 13, y + 10, 9, 4, '#E3A957'); R(g, x + 9, y + 5, 11, 3, '#fff'); R(g, x + 11, y + 6, 6, 1, P.burgundy); }
  }

  function drawPanel(g, t) {
    var x = PN.x, y = PN.y, w = PN.w, h = PN.h;
    g.save(); g.globalAlpha = 0.5; R(g, x + 2, y + 3, w, h, '#000'); g.restore();
    R(g, x - 2, y - 2, w + 4, h + 4, '#2a1a10'); R(g, x - 1, y - 1, w + 2, h + 2, P.ink); R(g, x, y, w, h, '#b88a52');
    for (var i = 0; i < w; i += 14) R(g, x + i, y, 1, h, 'rgba(120,80,40,.25)'); for (var j = 3; j < h; j += 9) R(g, x, y + j, w, 1, 'rgba(255,240,200,.08)');
    R(g, x, y, w, 12, '#5e3a22'); R(g, x, y + 11, w, 1, P.ink);
    if (st.phase === 'order') {
      px.text(g, 'TODAY\'S ORDER', x + w / 2, y + 4, P.goldPale, 1, { align: 'center' });
      var tg = targets(), nm = ['SALMON NIGIRI', 'TUNA MAKI', dishDef(2).name];
      for (var s = 0; s < 3; s++) { var sx = x + 12 + s * 98, done = st.got.indexOf(tg[s]) >= 0; R(g, sx, y + 18, 90, 44, '#f4ead2'); R(g, sx, y + 18, 90, 2, '#fff'); R(g, sx, y + 60, 90, 2, '#cdbfa4'); R(g, sx + 4, y + 18, 1, 44, 'rgba(179,38,62,.5)'); g.drawImage(sprite(tg[s]), sx + 36, y + 22); px.text(g, nm[s], sx + 45, y + 42, P.ink, 1, { align: 'center' }); px.text(g, 'NO. ' + (s + 1), sx + 45, y + 51, P.burgundy, 1, { align: 'center' }); if (done) px.text(g, 'DONE', sx + 45, y + 56, '#4f8a5c', 1, { align: 'center' }); }
      var bx = x + w / 2 - 36, by = y + h - 26, hov = DNY.Interact.hover && DNY.Interact.hover.id === 'start'; R(g, bx - 1, by - 1, 74, 22, P.ink); R(g, bx, by, 72, 20, hov ? '#c4506a' : P.burgundy); R(g, bx, by, 72, 2, '#c76a7e');
      px.text(g, st.got.length ? 'CONTINUE' : 'LET\'S COOK', bx + 36, by + 7, P.cream, 1, { align: 'center' });
      return;
    }
    var gm = st.game, dd = st.dd;
    px.text(g, dd.name, x + 6, y + 4, P.goldPale, 1); px.text(g, 'STEP ' + (st.step + 1) + '/2', x + w - 6, y + 4, P.cream, 1, { align: 'right' });
    px.text(g, gm.title, x + w / 2, y + 17, P.ink, 1, { align: 'center' });
    R(g, x + 6, y + h - 12, w - 12, 9, 'rgba(0,0,0,.25)'); px.text(g, gm.hint, x + w / 2, y + h - 10, P.cream, 1, { align: 'center' });
    gm.draw(g, x, y + 22, w, h - 36, t);
    stars(g, x + w - 28, y + 17, st.runStars, 3);
    if (!gm.done) { var any = Math.sin(t * 5) > 0; if (any && gm.title.indexOf('SLICE') < 0) { } }
  }

  /* ---------- flow ---------- */
  function openOrder(G) { if (st.phase !== 'intro') return; st.phase = 'order'; DNY.Audio.sfx('open'); say('WHAT\'LL IT BE?', 2); G.refreshSceneHotspots(); }
  function startDish(G) {
    if (st.phase !== 'order') return;
    if (st.got.length >= 3) return;
    st.dish = st.got.length; st.dd = dishDef(st.dish); st.step = 0; st.stepScores = []; st.runStars = 0; st.phase = 'play';
    st.game = st.dd.steps[0](); st.advancing = false; DNY.Audio.sfx('chime'); say('HAI! ' + st.dd.name + '!', 1.8); G.refreshSceneHotspots();
  }
  function nextStep(G) {
    st.advancing = false; st.step++;
    var sc = st.stepScores[st.stepScores.length - 1]; st.runStars = Math.round(st.stepScores.reduce(function (a, b) { return a + b; }, 0) / st.stepScores.length);
    say(sc === 3 ? 'PERFECT!' : (sc === 2 ? 'NICE!' : 'GOOD ENOUGH!'), 1.2);
    if (st.step < 2) { st.game = st.dd.steps[1](); return; }
    // dish finished: send the plate over the counter
    var type = st.dd.type, stars_ = st.runStars; st.stars.push(stars_); st.game = null; st.phase = 'order'; G.refreshSceneHotspots();
    var last = st.dish === 2;
    st.got.push(type); Save.state.sushi.got = st.got.slice(); Save.state.sushi.stars = st.stars.slice(); Save.save();
    st.fly.push({ type: type, x0: CHEF.x, y0: CHEF.y, x1: SLOT[st.dish].x, y1: SLOT[st.dish].y - 2, x: CHEF.x, y: CHEF.y, t: 0, last: last });
    DNY.Audio.sfx('pop'); say(stars_ === 3 ? 'MASTERFUL!' : 'ITADAKIMASU!', 2);
    if (last) { st.phase = 'wait'; G.refreshSceneHotspots(); say('ALL THREE PLATES ARE READY — TAP THE RECEIPT', 4); }
  }

  function printReceipt(G) {
    var B = DNY.data.birthday, J = DNY.data.jokes, tt = targets();
    var NM = { salmon: 'SALMON NIGIRI', tuna: 'TUNA MAKI', tamago: 'TAMAGO', ebi: 'EBI NIGIRI', inari: 'INARI', cucumber: 'CUCUMBER MAKI' };
    var items = B.receiptItems.map(function (it) { return { name: it.name || (NM[tt[2]] || 'SUSHI'), price: it.price }; });
    var total = B.receiptItems.reduce(function (a, it) { return a + parseFloat(it.price); }, 0).toFixed(2);
    var sum = st.stars.reduce(function (a, b) { return a + b; }, 0);
    var d = { no: 'R-' + (1000 + Math.floor(Math.random() * 9000)), items: items, total: total, msg: J.receiptMessage, memory: 'sushi-memory', stars: sum };
    DNY.Audio.sfx('receipt'); Save.addItem('receipt', d); Save.state.sushi.done = true; st.phase = 'done'; G.refreshSceneHotspots();
    Inv.showReceipt(d, true, {
      afterPrint: function (c, api) {
        Save.discover('sushi-memory'); c.appendChild(UI.memoryCard('sushi-memory'));
        api.foot().appendChild(UI.btn({ icon: 'right', label: 'NEXT', aria: 'Read the clue', cls: 'pxbtn primary', scale: 3, onClick: function () { st.went = true; api.close(true); clueNote(G); } }));
      },
      onClose: function () { if (!st.went) clueNote(G); }
    });
    Inv.render();
  }

  function clueNote(G) {
    if (st.clueShown) return; st.clueShown = true;
    var clue = DNY.data.birthday.clues.toChristmas, went = false;
    DNY.Audio.sfx('chime');
    UI.modal({
      label: 'A clue', dark: false,
      build: function (api) {
        var c = UI.el('div', 'note-card center', api.frame); c.appendChild(px.pxIcon('receipt', 8));
        var body = UI.el('div', null, c); body.style.textAlign = 'center'; body.style.maxWidth = '30ch'; body.appendChild(UI.editableText(clue.join('\n'), 'hand'));
        api.foot().appendChild(UI.btn({ icon: 'taxi', label: 'FIFTH AVENUE', aria: 'Continue to Fifth Avenue by taxi', cls: 'pxbtn primary big', scale: 4, textScale: 2, onClick: function () { went = true; api.close(true); Save.unlock('christmas'); Save.save(true); G.goto('christmas'); } }));
      },
      onClose: function () { if (!went) { var had = Save.isUnlocked('christmas'); Save.unlock('christmas'); if (!had) setTimeout(function () { DNY.Nav.reveal('christmas'); }, 150); } }
    });
  }

  function crack(G) {
    if (st.cookie === 'cracking') return;
    if (st.cookie === 'cracked') { showFortune(G); return; }
    st.cookie = 'cracking'; st.crack = 0; DNY.Audio.sfx('crack'); G.after(0.15, function () { DNY.Audio.sfx('sparkle'); }); G.refreshSceneHotspots();
  }
  function showFortune(G) {
    var first = !Save.hasItem('fortune'), cb = function () { Inv.showFortune(); };
    if (first) Inv.collect('fortune', {}, G.toScreen(COOKIE.x + 12, COOKIE.y + 6), cb); else cb();
    G.refreshSceneHotspots();
  }

  DNY.Game.register(scene);
})(window.DNY = window.DNY || {});
