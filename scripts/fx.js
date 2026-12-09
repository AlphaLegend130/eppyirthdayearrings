/* ============================================================
   fx.js — particle systems drawn on the low-res stage canvas
   rain (pixel streaks + ASCII glyph drops), snow, ASCII steam,
   puddle ripples, glints, glow, vignette.
   One canvas, no per-particle DOM nodes.
   ============================================================ */
(function (DNY) {
  'use strict';
  var px = DNY.px, P = DNY.P, R = px.R;

  function rand(a, b) { return a + Math.random() * (b - a); }

  /* ---------- ripples (puddles) ---------- */
  function ringEllipse(g, cx, cy, rx, ry, col) {
    g.fillStyle = col;
    var n = Math.max(10, Math.round(rx * 3));
    var lx = -999, ly = -999;
    for (var i = 0; i < n; i++) {
      var a = i / n * Math.PI * 2;
      var x = Math.round(cx + Math.cos(a) * rx), y = Math.round(cy + Math.sin(a) * ry);
      if (x === lx && y === ly) continue;
      g.fillRect(x, y, 1, 1); lx = x; ly = y;
    }
  }

  function Ripples(max) { this.list = []; this.max = max || 28; }
  Ripples.prototype.add = function (x, y, size) {
    if (this.list.length >= this.max) this.list.shift();
    this.list.push({ x: x, y: y, age: 0, life: 0.9 + Math.random() * 0.4, size: size || 7 });
  };
  Ripples.prototype.update = function (dt) {
    for (var i = this.list.length - 1; i >= 0; i--) { var r = this.list[i]; r.age += dt; if (r.age > r.life) this.list.splice(i, 1); }
  };
  Ripples.prototype.draw = function (g, col) {
    g.save();
    for (var i = 0; i < this.list.length; i++) {
      var r = this.list[i], k = r.age / r.life;
      g.globalAlpha = (1 - k) * 0.7;
      ringEllipse(g, r.x, r.y, 1 + r.size * k, Math.max(1, (1 + r.size * k) * 0.32), col || P.sage);
    }
    g.restore();
  };

  /* ---------- rain ---------- */
  // opts: W,H, ground (y where the street starts), count, wind (px/s, negative = leans left)
  function Rain(opts) {
    this.W = opts.W; this.H = opts.H; this.ground = opts.ground; this.groundH = opts.groundH || 30;
    this.wind = opts.wind === undefined ? -22 : opts.wind;
    this.density = opts.density === undefined ? 1 : opts.density;
    this.drops = []; this.glyphs = []; this.splashes = [];
    this.ripples = opts.ripples || new Ripples(30);
    this.splashRect = opts.splashRect || null; // area on the ground where drops land {x0,x1}
    var n = Math.round((this.W * this.H / 420) * this.density);
    for (var i = 0; i < n; i++) this.drops.push(this._drop(true));
    var gn = Math.round(this.W / 22 * this.density);
    for (i = 0; i < gn; i++) this.glyphs.push(this._glyph(true));
  }
  Rain.prototype._drop = function (init) {
    var layer = Math.random() < 0.45 ? 1 : 0;
    return {
      x: rand(0, this.W + 30), y: init ? rand(-10, this.H) : rand(-30, -2),
      vy: layer ? rand(210, 270) : rand(150, 200), len: layer ? Math.round(rand(3, 5)) : Math.round(rand(2, 3)),
      layer: layer, land: this.ground + rand(2, this.groundH)
    };
  };
  Rain.prototype._glyph = function (init) {
    var ch = ["'", ':', '.', '/', ',', "'"][Math.floor(Math.random() * 6)];
    return { x: rand(0, this.W + 20), y: init ? rand(-10, this.H) : rand(-20, -4), vy: rand(70, 130), ch: ch };
  };
  Rain.prototype.update = function (dt) {
    var i, d, w = this.wind;
    for (i = 0; i < this.drops.length; i++) {
      d = this.drops[i];
      d.y += d.vy * dt; d.x += w * dt * (d.layer ? 1 : 0.7);
      if (d.y >= d.land) {
        if (Math.random() < 0.5) this.splashes.push({ x: d.x, y: d.land, age: 0 });
        if (Math.random() < 0.12) this.ripples.add(d.x, d.land, 4 + Math.random() * 4);
        var nd = this._drop(false); this.drops[i] = nd;
      } else if (d.x < -6) { d.x += this.W + 30; }
    }
    for (i = 0; i < this.glyphs.length; i++) {
      d = this.glyphs[i]; d.y += d.vy * dt; d.x += w * dt * 0.5;
      if (d.y > this.H + 6 || d.x < -6) this.glyphs[i] = this._glyph(false);
    }
    for (i = this.splashes.length - 1; i >= 0; i--) { this.splashes[i].age += dt; if (this.splashes[i].age > 0.18) this.splashes.splice(i, 1); }
    this.ripples.update(dt);
  };
  Rain.prototype.draw = function (g, opts) {
    opts = opts || {};
    var i, d, a = opts.alpha === undefined ? 1 : opts.alpha;
    g.save();
    g.globalAlpha = 0.34 * a; g.fillStyle = '#A9C3D8';
    for (i = 0; i < this.drops.length; i++) { d = this.drops[i]; if (!d.layer) g.fillRect(d.x | 0, d.y | 0, 1, d.len); }
    g.globalAlpha = 0.6 * a; g.fillStyle = '#D5E4EE';
    for (i = 0; i < this.drops.length; i++) {
      d = this.drops[i];
      if (d.layer) { g.fillRect(d.x | 0, d.y | 0, 1, d.len - 1); g.fillRect((d.x + 1) | 0, (d.y - 1) | 0, 1, 1); }
    }
    // splashes
    g.globalAlpha = 0.55 * a; g.fillStyle = '#E3EEF5';
    for (i = 0; i < this.splashes.length; i++) {
      d = this.splashes[i]; var k = d.age / 0.18;
      g.fillRect((d.x - 1 - k * 1.5) | 0, (d.y - 1 - (k < 0.5 ? k * 2 : 1 - k)) | 0, 1, 1);
      g.fillRect((d.x + 1 + k * 1.5) | 0, (d.y - 1 - (k < 0.5 ? k * 2 : 1 - k)) | 0, 1, 1);
    }
    // ASCII glyph rain (foreground)
    g.globalAlpha = 0.5 * a;
    for (i = 0; i < this.glyphs.length; i++) { d = this.glyphs[i]; px.text(g, d.ch, d.x | 0, d.y | 0, '#C6DAE8', 1); }
    g.restore();
    this.ripples.draw(g, '#9DB9AA');
  };

  /* ---------- snow ---------- */
  function Snow(opts) {
    this.W = opts.W; this.H = opts.H; this.wind = opts.wind === undefined ? 6 : opts.wind;
    this.flakes = [];
    var n = Math.round((this.W * this.H / 520) * (opts.density || 1));
    this.ground = opts.ground || this.H;
    for (var i = 0; i < n; i++) this.flakes.push(this._flake(true));
  }
  Snow.prototype._flake = function (init) {
    var big = Math.random() < 0.12, mid = !big && Math.random() < 0.35;
    return { x: rand(0, this.W), y: init ? rand(-4, this.H) : rand(-8, -1), vy: big ? rand(16, 24) : (mid ? rand(11, 17) : rand(7, 12)),
      s: big ? 2 : (mid ? 1 : 0), ph: Math.random() * 6.28, sw: rand(2, 7), a: big ? 0.95 : (mid ? 0.8 : 0.55) };
  };
  Snow.prototype.update = function (dt, time) {
    for (var i = 0; i < this.flakes.length; i++) {
      var f = this.flakes[i];
      f.y += f.vy * dt; f.x += (this.wind + Math.sin(time * 1.1 + f.ph) * f.sw) * dt;
      if (f.y > this.ground + Math.random() * 6) { this.flakes[i] = this._flake(false); }
      else if (f.x > this.W + 4) f.x = -3; else if (f.x < -4) f.x = this.W + 2;
    }
  };
  Snow.prototype.draw = function (g, alpha) {
    g.save(); g.fillStyle = P.cream;
    for (var i = 0; i < this.flakes.length; i++) {
      var f = this.flakes[i]; g.globalAlpha = f.a * (alpha === undefined ? 1 : alpha);
      var x = f.x | 0, y = f.y | 0;
      if (f.s === 2) { g.fillRect(x, y - 1, 1, 3); g.fillRect(x - 1, y, 3, 1); g.globalAlpha *= 0.45; g.fillRect(x - 1, y - 1, 1, 1); g.fillRect(x + 1, y - 1, 1, 1); g.fillRect(x - 1, y + 1, 1, 1); g.fillRect(x + 1, y + 1, 1, 1); }
      else if (f.s === 1) { g.fillRect(x, y, 2, 2); }
      else g.fillRect(x, y, 1, 1);
    }
    g.restore();
  };

  /* ---------- ASCII steam ---------- */
  function Steam(x, y, opts) {
    opts = opts || {};
    this.x = x; this.y = y; this.puffs = []; this.acc = 0; this.rate = opts.rate || 7; this.width = opts.width || 5;
    this.rise = opts.rise || 14; this.col = opts.color || '#D5DCE4'; this.drift = opts.drift === undefined ? 4 : opts.drift;
  }
  Steam.prototype.update = function (dt, time) {
    this.acc += dt * this.rate;
    while (this.acc >= 1) {
      this.acc -= 1;
      this.puffs.push({ x: this.x + rand(-this.width / 2, this.width / 2), y: this.y, age: 0, life: rand(1.6, 2.6), ph: Math.random() * 6, ch: '.' });
    }
    for (var i = this.puffs.length - 1; i >= 0; i--) {
      var p = this.puffs[i]; p.age += dt; p.y -= this.rise * dt * (0.6 + p.age * 0.35);
      p.x += (this.drift + Math.sin(time * 1.5 + p.ph) * 6) * dt;
      if (p.age > p.life) this.puffs.splice(i, 1);
    }
  };
  Steam.prototype.draw = function (g) {
    g.save();
    for (var i = 0; i < this.puffs.length; i++) {
      var p = this.puffs[i], k = p.age / p.life;
      var ch = k < 0.2 ? '.' : (k < 0.45 ? 'o' : (k < 0.7 ? '~' : ':'));
      g.globalAlpha = (1 - k) * 0.65;
      px.text(g, ch, p.x | 0, p.y | 0, this.col, 1);
    }
    g.restore();
  };

  /* ---------- glints ---------- */
  function Glints() { this.list = []; }
  Glints.prototype.burst = function (x, y, n, col, spread) {
    for (var i = 0; i < n; i++) {
      var a = Math.random() * 6.28, s = rand(8, 30) * (spread || 1);
      this.list.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 10, age: 0, life: rand(0.5, 1.1), col: col || P.gold, sz: Math.random() < 0.3 ? 2 : 1 });
    }
  };
  Glints.prototype.update = function (dt) {
    for (var i = this.list.length - 1; i >= 0; i--) {
      var p = this.list[i]; p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 26 * dt; p.vx *= 0.98;
      if (p.age > p.life) this.list.splice(i, 1);
    }
  };
  Glints.prototype.draw = function (g) {
    g.save();
    for (var i = 0; i < this.list.length; i++) {
      var p = this.list[i], k = p.age / p.life;
      g.globalAlpha = 1 - k;
      if (p.sz === 2 && k < 0.7) px.sparkle(g, p.x | 0, p.y | 0, 1, p.col); else R(g, p.x, p.y, 1, 1, p.col);
    }
    g.restore();
  };

  /* ---------- glow (stepped, pixel-art friendly) ---------- */
  function glow(g, x, y, r, col, alpha) {
    g.save();
    for (var i = 3; i >= 1; i--) {
      g.globalAlpha = (alpha || 0.12) * (4 - i) * 0.55;
      px.ellipse(g, x, y, Math.round(r * i / 3), Math.round(r * i / 3 * 0.8), col);
    }
    g.restore();
  }

  // ordered-dither vignette, cached per size
  var vigCache = {};
  function vignette(W, H, strength) {
    var key = W + 'x' + H + ':' + (strength || 1);
    if (vigCache[key]) return vigCache[key];
    var cv = px.makeCanvas(W, H), g = cv.g;
    g.fillStyle = P.ink;
    for (var y = 0; y < H; y++) {
      for (var x = 0; x < W; x++) {
        var dx = (x / W - 0.5) * 2, dy = (y / H - 0.5) * 2;
        var d = (dx * dx * 0.8 + dy * dy) / 2;
        var v = (d - 0.5) * 1.1 * (strength || 1);
        if (v <= 0) continue;
        var th = px.BAYER[((y & 3) << 2) | (x & 3)] / 16;
        if (th < Math.min(0.5, v)) g.fillRect(x, y, 1, 1);
      }
    }
    vigCache[key] = cv.c;
    return cv.c;
  }

  DNY.FX = { Rain: Rain, Snow: Snow, Steam: Steam, Ripples: Ripples, Glints: Glints, glow: glow, vignette: vignette, ringEllipse: ringEllipse, rand: rand };
})(window.DNY = window.DNY || {});
