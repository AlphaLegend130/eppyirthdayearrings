/* ============================================================
   interactions.js — one interaction model for pointer, touch and keyboard.
   Every hotspot is a real <button> laid over the canvas, so:
     touch  -> tap
     mouse / trackpad -> hover caption + click
     keyboard -> Tab / arrow keys to move between objects, Enter / Space
   Nothing needs hover to work; hover only adds a caption + brackets.
   Unfound objects shimmer with a small sparkle so touch players can see them.
   Captions and brackets are drawn on the canvas with the pixel font.
   ============================================================ */
(function (DNY) {
  'use strict';
  var px = DNY.px, P = DNY.P, R = px.R;

  var I = { list: [], hover: null, focus: null, host: null, lastSync: '' };

  I.init = function () { I.host = document.getElementById('hotspots'); };

  I.set = function (arr) {
    I.list = arr || [];
    I.hover = I.focus = null;
    var h = I.host; if (!h) return;
    h.innerHTML = '';
    I.list.forEach(function (s) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'hotspot' + (s.visibleButton ? ' visible-hotspot' : ''); b.dataset.id = s.id;
      b.setAttribute('aria-label', s.aria || s.label || s.id);
      if (s.visibleButton) {
        (s.buttonLines || [s.label || 'CONTINUE']).forEach(function (line) {
          var kk = DNY.Game ? DNY.Game.S / DNY.Game.dpr : 3;
          b.appendChild(px.pxText(line, { scale: Math.max(2, Math.round(kk * 0.75)), color: P.cream }));
        });
      }
      if (s.disabled) b.disabled = true;
      b.addEventListener('click', function (e) {
        if (s.disabled || DNY.Game.busy || DNY.UI.stack.length) return;
        DNY.Audio.unlock();
        DNY.Audio.sfx('click');
        s.fromScreen = { x: e.clientX || 0, y: e.clientY || 0 };
        var r = b.getBoundingClientRect();
        if (!e.clientX && !e.clientY) s.fromScreen = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
        s.screen = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
        if (s.onActivate) s.onActivate(s, e);
      });
      b.addEventListener('pointerenter', function (e) { if (e.pointerType !== 'touch') { I.hover = s; if (!s.disabled) DNY.Audio.sfx('hover'); } });
      b.addEventListener('pointerleave', function () { if (I.hover === s) I.hover = null; });
      b.addEventListener('focus', function () { I.focus = s; });
      b.addEventListener('blur', function () { if (I.focus === s) I.focus = null; });
      if (s.pointerdown) b.addEventListener('pointerdown', function (e) { s.pointerdown(s, e); });
      s.el = b;
      h.appendChild(b);
    });
    I.sync(true);
  };

  I.get = function (id) { for (var i = 0; i < I.list.length; i++) if (I.list[i].id === id) return I.list[i]; return null; };

  I.remove = function (id) {
    var s = I.get(id); if (!s) return;
    if (s.el && s.el.parentNode) s.el.parentNode.removeChild(s.el);
    I.list.splice(I.list.indexOf(s), 1);
    if (I.hover === s) I.hover = null; if (I.focus === s) I.focus = null;
  };

  I.add = function (s) { I.list.push(s); I.set(I.list.slice()); };

  // keep DOM positions in step with logical coordinates (cheap: only writes on change)
  I.sync = function (force) {
    var G = DNY.Game, W = G.W, H = G.H;
    for (var i = 0; i < I.list.length; i++) {
      var s = I.list[i], b = s.el; if (!b) continue;
      var key = s.x + ',' + s.y + ',' + s.w + ',' + s.h + ',' + (s.hidden ? 1 : 0) + ',' + W + ',' + H;
      if (!force && s._k === key) continue;
      s._k = key;
      var pad = s.pad === undefined ? 2 : s.pad;
      // every target is at least 44 CSS px, grown evenly around its art
      var mn = 44 / Math.max(0.5, G.S / G.dpr), bx = s.x - pad, by = s.y - pad, bw = s.w + pad * 2, bh = s.h + pad * 2;
      if (!s.visibleButton) {
        if (bw < mn) { bx -= (mn - bw) / 2; bw = mn; } if (bh < mn) { by -= (mn - bh) / 2; bh = mn; }
        bx = Math.max(0, Math.min(bx, W - bw)); by = Math.max(0, Math.min(by, H - bh));
      }
      b.style.left = (bx / W * 100) + '%'; b.style.top = (by / H * 100) + '%';
      b.style.width = (bw / W * 100) + '%'; b.style.height = (bh / H * 100) + '%';
      b.style.display = s.hidden ? 'none' : 'block';
      b.tabIndex = s.hidden ? -1 : 0;
    }
  };

  /* ---------- drawing: hint sparkles, brackets, caption ---------- */
  function brackets(g, x, y, w, h, t, col) {
    var o = (Math.floor(t * 3) & 1), L = 4;
    x = Math.round(x) - 2 - o; y = Math.round(y) - 2 - o; w = Math.round(w) + 4 + o * 2; h = Math.round(h) + 4 + o * 2;
    R(g, x, y, L, 1, col); R(g, x, y, 1, L, col);
    R(g, x + w - L, y, L, 1, col); R(g, x + w - 1, y, 1, L, col);
    R(g, x, y + h - 1, L, 1, col); R(g, x, y + h - L, 1, L, col);
    R(g, x + w - L, y + h - 1, L, 1, col); R(g, x + w - 1, y + h - L, 1, L, col);
  }

  function caption(g, label, s, W, H, t) {
    if (!label) return;
    var tw = px.textWidth(label, 1), bw = tw + 10, bh = 13;
    var cx = s.x + s.w / 2, bx = Math.round(px.clamp(cx - bw / 2, 3, W - bw - 3));
    var by = Math.round(s.y - bh - 5); if (by < 3) by = Math.round(s.y + s.h + 5);
    by = Math.round(px.clamp(by, 3, H - bh - 3));
    R(g, bx - 1, by - 1, bw + 2, bh + 2, P.ink);
    R(g, bx, by, bw, bh, P.navy);
    R(g, bx + 1, by + 1, bw - 2, 1, P.slate3);
    R(g, bx, by + bh - 2, bw, 2, P.slate2);
    // little pointer
    var px0 = Math.round(px.clamp(cx, bx + 5, bx + bw - 5));
    if (by < s.y) { R(g, px0 - 2, by + bh, 5, 1, P.ink); R(g, px0 - 1, by + bh + 1, 3, 1, P.ink); R(g, px0, by + bh + 2, 1, 1, P.ink); }
    px.text(g, label, bx + 5, by + 4, P.cream, 1);
  }

  I.draw = function (g, t) {
    var G = DNY.Game, W = G.W, H = G.H, i, s;
    // hint sparkles
    for (i = 0; i < I.list.length; i++) {
      s = I.list[i];
      if (!s.hint || s.done || s.hidden || s.disabled) continue;
      var cyc = (t * 0.55 + i * 0.37) % 1;
      var sx = Math.round(s.x + s.w - 3), sy = Math.round(s.y + 2);
      var sz = cyc < 0.5 ? (cyc < 0.25 ? 1 : 2) : 0;
      g.save(); g.globalAlpha = 0.95;
      if (G.reduce) { R(g, sx, sy, 2, 2, P.goldPale); }
      else {
        if (cyc < 0.5) px.sparkle(g, sx, sy, sz, P.goldPale);
        if (sz === 2) { R(g, sx - 1, sy - 1, 1, 1, P.gold); R(g, sx + 1, sy + 1, 1, 1, P.gold); }
        else if (cyc >= 0.5 && cyc < 0.7) PX(g, sx, sy, P.gold);
      }
      g.restore();
    }
    var cur = I.hover || I.focus;
    if (cur && !cur.hidden && !cur.disabled && !G.busy && !DNY.UI.stack.length) {
      brackets(g, cur.x, cur.y, cur.w, cur.h, t, P.gold);
      caption(g, cur.label, cur, W, H, t);
    }
  };
  function PX(g, x, y, c) { R(g, x, y, 1, 1, c); }

  /* ---------- arrow keys move between objects (Magic Keyboard) ---------- */
  document.addEventListener('keydown', function (e) {
    var dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!dir || DNY.UI.stack.length || DNY.Game.busy) return;
    var t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
    var vis = I.list.filter(function (s) { return !s.hidden && !s.disabled && s.el; });
    if (!vis.length) return;
    var cur = I.focus || I.hover;
    if (!cur) { vis[0].el.focus(); e.preventDefault(); return; }
    var cx = cur.x + cur.w / 2, cy = cur.y + cur.h / 2, best = null, bd = 1e9;
    vis.forEach(function (s) {
      if (s === cur) return;
      var dx = s.x + s.w / 2 - cx, dy = s.y + s.h / 2 - cy;
      var along = dx * dir[0] + dy * dir[1];
      if (along <= 2) return;
      var across = Math.abs(dx * dir[1]) + Math.abs(dy * dir[0]);
      var d = along + across * 1.6;
      if (d < bd) { bd = d; best = s; }
    });
    if (best) { best.el.focus(); e.preventDefault(); }
  });

  DNY.Interact = I;
})(window.DNY = window.DNY || {});
