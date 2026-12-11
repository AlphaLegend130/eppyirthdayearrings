/* ============================================================
   scenes/opening.js — typed intro, then an airmail POSTCARD FROM NEW YORK.
   Tap the postcard to flip it. The back carries the invitation.
   ============================================================ */
(function (DNY) {
  'use strict';
  var px = DNY.px, P = DNY.P, R = px.R, PX = px.PX, UI = DNY.UI, Save = DNY.Save, A = DNY.Art, clamp = px.clamp, ease = px.ease;
  var B = function () { return DNY.data.birthday; };

  DNY.data.text = DNY.data.text || {};
  DNY.data.text.opening = {
    invitationArrived: 'AN INVITATION HAS ARRIVED.', destination: 'DESTINATION: UNKNOWN',
    greetings: 'GREETINGS FROM', place: 'NEW YORK', tapHint: 'TAP THE POSTCARD', to: 'TO:',
    stampWord: 'AIR', signature: 'SEE YOU THERE', begin: 'BEGIN ADVENTURE'
  };
  var T = function () { return DNY.data.text.opening; };

  var st, lines, snow, glints, cache = {};

  function buildLines() {
    var b = B();
    return [
      { t: b.city, c: P.cream, big: true },
      { t: b.dateLine, c: P.gold, big: true },
      { t: '' },
      { t: 'WEATHER: ' + b.weather, c: P.sage },
      { t: 'TEMPERATURE: ' + b.temperature, c: P.sage },
      { t: '' },
      { t: T().invitationArrived, c: P.cream },
      { t: '' },
      { t: 'RECIPIENT: ' + b.recipient, c: P.pink },
      { t: T().destination, c: P.pink }
    ];
  }

  /* ---------- text wrapping in the pixel font ---------- */
  function wrap(str, maxW, sc) {
    var out = [];
    String(str).split('\n').forEach(function (para) {
      if (!para.trim()) { out.push(''); return; }
      var cur = '';
      para.split(' ').forEach(function (w) {
        var t = cur ? cur + ' ' + w : w;
        if (px.textWidth(t, sc) > maxW && cur) { out.push(cur); cur = w; } else cur = t;
      });
      if (cur) out.push(cur);
    });
    return out;
  }

  /* ---------- postcard geometry ---------- */
  function cardLayout(W, H, G) {
    var k = G ? G.S / G.dpr : 3, hud = Math.ceil(66 / k) + 4;
    var tall = H > W * 1.15;
    var cw, ch;
    var bh = 24, bw = Math.min(130, W - 24), side = false, top, lx;
    if (tall) { cw = Math.min(W - 16, 220); ch = Math.min(Math.round(cw * 1.45), H - hud - 70); }
    else {
      cw = Math.min(W - 20, 300); ch = Math.min(Math.round(cw * 0.66), H - hud - 56); cw = Math.min(cw, Math.round(ch / 0.62));
      // wide but short window: the card would be too small to hold the writing, so put the button beside it instead
      var bwS = 84, cwS = Math.min(300, W - bwS - 26, Math.round((H - hud - 10) / 0.62));
      if (cw < 190 && cwS >= 190) { side = true; bw = bwS; cw = cwS; ch = Math.min(H - hud - 10, Math.round(cw * 0.62)); }
    }
    if (side) { top = Math.max(hud, Math.round((H - ch) / 2)); lx = Math.round((W - cw - bw - 14) / 2); }
    else { var total = ch + 12 + bh; top = Math.max(hud, Math.round((H - total) / 2)); lx = Math.round((W - cw) / 2); }
    return { w: cw, h: ch, x: lx, y: top, tall: tall, bh: bh, bw: bw, side: side };
  }

  /* ---------- the front: a pixel-art night skyline ---------- */
  function buildFront(L) {
    var c = px.makeCanvas(L.w, L.h), g = c.g, w = L.w, h = L.h, r = px.rng(41);
    R(g, 0, 0, w, h, '#f4ecd8');
    var m = 4, iw = w - m * 2, ih = h - m * 2;
    px.ditherGradient(g, m, m, iw, ih, '#0b1530', '#2c4a74', 9);
    // stars
    for (var i = 0; i < 40; i++) PX(g, m + Math.floor(r() * iw), m + Math.floor(r() * ih * 0.5), r() < 0.3 ? P.goldPale : '#9fb4c8');
    // moon
    px.circle(g, m + Math.round(iw * 0.8), m + Math.round(ih * 0.36), Math.max(6, Math.round(ih * 0.09)), '#f4e8c0'); px.circle(g, m + Math.round(iw * 0.8) + 3, m + Math.round(ih * 0.36) - 2, Math.max(5, Math.round(ih * 0.08)), '#1a2c4e');
    // skyline: two depths + an art-deco spire
    var base = m + ih - Math.round(ih * 0.16), x = m;
    while (x < m + iw) { var bw = 8 + Math.floor(r() * 12), bh = Math.round(ih * (0.14 + r() * 0.22)); R(g, x, base - bh, bw, bh, '#1c2f4f'); x += bw; }
    x = m;
    while (x < m + iw) {
      var bw2 = 10 + Math.floor(r() * 14), bh2 = Math.round(ih * (0.18 + r() * 0.3));
      R(g, x, base - bh2, bw2, bh2, '#0f1b33'); R(g, x, base - bh2, bw2, 1, '#2b4468');
      for (var wy = base - bh2 + 3; wy < base - 3; wy += 4) for (var wx = x + 2; wx < x + bw2 - 2; wx += 3) if (r() < 0.45) PX(g, wx, wy, r() < 0.5 ? P.gold : P.goldPale);
      x += bw2;
    }
    var sx = m + Math.round(iw * 0.64), sh = Math.round(ih * 0.62);
    R(g, sx - 7, base - sh * 0.55, 14, sh * 0.55, '#13223e'); R(g, sx - 5, base - sh * 0.8, 10, sh * 0.25, '#17294a'); R(g, sx - 3, base - sh * 0.95, 6, sh * 0.15, '#1c3358'); R(g, sx, base - sh, 1, sh * 0.06, '#cfd8e0');
    for (i = 0; i < 6; i++) R(g, sx - 3, base - sh * 0.5 + i * 5, 2, 2, P.gold);
    // street + snow ground
    R(g, m, base, iw, m + ih - base, '#e8eef2'); R(g, m, base, iw, 1, '#fff');
    for (i = 0; i < 28; i++) PX(g, m + Math.floor(r() * iw), base + 2 + Math.floor(r() * (ih * 0.14)), '#bcc9d3');
    // snowflakes
    for (i = 0; i < 40; i++) PX(g, m + Math.floor(r() * iw), m + Math.floor(r() * (ih - 6)), '#fff');
    // lettering with a drop shadow
    var big = w >= 240 ? 3 : 2, sm = 1, ty = m + Math.round(ih * 0.1);
    px.text(g, T().greetings, w / 2, ty, P.goldPale, sm, { align: 'center', shadow: '#0b1530' });
    px.text(g, T().place, w / 2, ty + 10, P.pink, big, { align: 'center', shadow: '#5e1827' });
    R(g, Math.round(w / 2 - px.textWidth(T().place, big) / 2), ty + 10 + 7 * big + 2, px.textWidth(T().place, big), 1, P.gold);
    // repaint the paper margin so nothing from the picture can leak past the frame
    R(g, 0, 0, w, m, '#f4ecd8'); R(g, 0, h - m, w, m, '#f4ecd8'); R(g, 0, 0, m, h, '#f4ecd8'); R(g, w - m, 0, m, h, '#f4ecd8');
    R(g, m - 1, m - 1, iw + 2, 1, '#cdbf9e'); R(g, m - 1, h - m, iw + 2, 1, '#cdbf9e'); R(g, m - 1, m - 1, 1, ih + 2, '#cdbf9e'); R(g, w - m, m - 1, 1, ih + 2, '#cdbf9e');
    // paper border highlights + postcard gloss
    R(g, 0, 0, w, 1, '#fff'); R(g, 0, h - 1, w, 1, '#cdbf9e'); R(g, 0, 0, 1, h, '#fff'); R(g, w - 1, 0, 1, h, '#cdbf9e');
    px.text(g, B().dateShort, w - m - 2, h - m - 8, '#4a5a70', 1, { align: 'right' });
    return c.c;
  }

  /* ---------- the back: message, address, stamp, postmark ---------- */
  function buildBack(L) {
    var c = px.makeCanvas(L.w, L.h), g = c.g, w = L.w, h = L.h, ink = '#2a2a3a';
    R(g, 0, 0, w, h, '#f1e7cf');
    for (var i = 0; i < w; i += 3) { R(g, i, 0, 2, 3, i % 6 ? '#b3263e' : '#1d3b66'); R(g, i, h - 3, 2, 3, i % 6 ? '#b3263e' : '#1d3b66'); }
    for (i = 0; i < h; i += 3) { R(g, 0, i, 3, 2, i % 6 ? '#b3263e' : '#1d3b66'); R(g, w - 3, i, 3, 2, i % 6 ? '#b3263e' : '#1d3b66'); }
    R(g, 0, 0, w, 1, '#fff9ea');
    var pad = 9, msgLines = (B().invitation || []).join('\n');
    var stampW = 26, stampH = 31;
    var msgX, msgY, msgW, msgH, addrX, addrY, addrW;
    if (!L.tall) {
      var dx = Math.round(w * 0.55);
      for (i = 8; i < h - 8; i += 3) PX(g, dx, i, '#b9ab8a');
      msgX = pad; msgY = pad + 2; msgW = dx - pad - 7; msgH = h - msgY - pad - 12;
      addrX = dx + 8; addrW = w - addrX - pad; addrY = pad + stampH + 18;
      stamp(g, w - pad - stampW, pad, stampW, stampH);
      postmark(g, Math.max(dx + 21, w - pad - stampW - 20), pad + 17);
    } else {
      stamp(g, w - pad - stampW, pad, stampW, stampH);
      postmark(g, w - pad - stampW - 24, pad + 17);
      msgX = pad; msgY = pad + stampH + 10; msgW = w - pad * 2; msgH = h - msgY - 62;
      addrX = pad; addrW = w - pad * 2; addrY = h - 52;
    }
    // message: wrapped, then compacted step by step until the text AND the signature fit inside the card
    var sc = 1, sig = T().signature, modes = [[7, 7], [7, 4], [6, 3], [6, 2]], wl, lh, gap, need, mi;
    wl = wrap(msgLines, msgW, sc); while (wl.length && !wl[wl.length - 1]) wl.pop();
    for (mi = 0; mi < modes.length; mi++) {
      lh = modes[mi][0]; gap = modes[mi][1];
      need = wl.reduce(function (a, ln) { return a + (ln ? lh : gap); }, 0) + 4 + 7;
      if (need <= msgH + 8) break;
    }
    var yy = msgY;
    wl.forEach(function (ln) { if (ln) { px.text(g, ln, msgX, yy, ink, sc); yy += lh; } else yy += gap; });
    px.text(g, sig, msgX + msgW, Math.min(yy + 4, h - pad - 8), '#8D354A', 1, { align: 'right' });
    // address block
    px.text(g, T().to, addrX, addrY, '#8D354A', 1);
    px.text(g, String(B().recipient || '').toUpperCase(), addrX, addrY + 9, ink, 1);
    R(g, addrX, addrY + 18, addrW, 1, '#b9ab8a');
    px.text(g, B().city, addrX, addrY + 22, '#4a5a70', 1);
    R(g, addrX, addrY + 31, addrW, 1, '#b9ab8a');
    px.text(g, B().dateLine, addrX, addrY + 35, '#4a5a70', 1);
    R(g, addrX, addrY + 44, addrW, 1, '#b9ab8a');
    return c.c;
  }
  function stamp(g, x, y, w, h) {
    R(g, x, y, w, h, '#f9f3e0');
    for (var i = 0; i < w; i += 2) { R(g, x + i, y - 1, 1, 1, '#f1e7cf'); R(g, x + i, y + h, 1, 1, '#f1e7cf'); }
    for (i = 0; i < h; i += 2) { R(g, x - 1, y + i, 1, 1, '#f1e7cf'); R(g, x + w, y + i, 1, 1, '#f1e7cf'); }
    R(g, x + 2, y + 2, w - 4, h - 4, '#1d3b66'); R(g, x + 3, y + 3, w - 6, h - 6, '#2c5a8c');
    px.circle(g, x + (w >> 1), y + 12, 6, '#f4e8c0'); px.circle(g, x + (w >> 1) + 3, y + 10, 5, '#2c5a8c');
    R(g, x + 5, y + 16, w - 10, 8, '#13223e'); for (var k = 0; k < 4; k++) PX(g, x + 7 + k * 4, y + 18 + (k & 1) * 2, P.gold);
    px.sparkle(g, x + (w >> 1) - 5, y + 8, 1, P.goldPale);
    px.text(g, T().stampWord, x + (w >> 1), y + h - 8, '#f4e8c0', 1, { align: 'center' });
  }
  function postmark(g, cx, cy) {
    var dt = String(B().dateShort || ''), tw = px.textWidth(dt, 1), r = Math.max(15, Math.ceil(tw / 2) + 4);
    g.save(); g.globalAlpha = 0.8;
    px.circle(g, cx, cy, r, '#6a2a3a'); px.circle(g, cx, cy, r - 1, '#f1e7cf'); px.circle(g, cx, cy, r - 3, '#6a2a3a'); px.circle(g, cx, cy, r - 4, '#f1e7cf');
    px.text(g, 'NYC', cx, cy - 7, '#6a2a3a', 1, { align: 'center' }); R(g, cx - r + 4, cy - 1, (r - 4) * 2, 1, '#6a2a3a'); px.text(g, dt, cx, cy + 2, '#6a2a3a', 1, { align: 'center' });
    for (var i = 0; i < 4; i++) R(g, cx + r + 1 + i * 3, cy - 6 + i * 4, 9, 1, '#6a2a3a');
    g.restore();
  }

  /* ---------- drawing the desk + the card ---------- */
  function drawDesk(g, W, H, t, L) {
    px.ditherGradient(g, 0, 0, W, H, '#0B121C', '#18232F', 7);
    A.stars(g, W, H * 0.5, t, 5, Math.round(W / 9));
    // window frame with the snowy skyline outside
    var wx = Math.round(W * 0.06), wy = 6, ww = W - wx * 2, wh = Math.round(H * 0.3);
    R(g, wx - 2, wy - 2, ww + 4, wh + 4, '#080F18'); R(g, wx, wy, ww, wh, '#5a4636'); R(g, wx + 3, wy + 3, ww - 6, wh - 6, '#142640');
    var rr = px.rng(3); for (var x = wx + 4; x < wx + ww - 8; x += 9) { var bh = 6 + Math.floor(rr() * (wh - 16)); R(g, x, wy + wh - 3 - bh, 8, bh, '#1e3454'); for (var q = 0; q < bh - 3; q += 4) if (rr() < 0.5) PX(g, x + 2 + (q & 2), wy + wh - 3 - bh + 2 + q, P.gold); }
    R(g, wx + (ww >> 1), wy + 3, 2, wh - 6, '#5a4636');
    var dy = Math.round(H * 0.7);
    A.horizontalPlanks(g, 0, dy, W, H - dy, { base: '#3a2619', dark: '#241810', light: '#4a3223', plank: 7, seed: 3 }); R(g, 0, dy, W, 1, '#6b4430');
    snow.draw(g, 0.55);
    // lamp glow over the desk
    DNY.FX.glow(g, Math.round(W * 0.5), L.y + (L.h >> 1), Math.max(L.w * 0.9, 100), '#E9C77D', 0.07 + 0.01 * Math.sin(t * 2));
  }

  function drawCard(g, W, H, t, L, a) {
    var f = st.flip, sx = Math.abs(Math.cos(f * Math.PI)), img = f < 0.5 ? cache.front : cache.back;
    if (!img) return;
    var dw = Math.max(2, Math.round(L.w * sx)), cx = L.x + (L.w >> 1), lift = Math.round(Math.sin(f * Math.PI) * 6), bob = st.phase === 'front' ? Math.round(Math.sin(t * 2) * 1) : 0;
    var dy = L.y - lift + bob - Math.round((1 - a) * 30);
    g.save(); g.globalAlpha = a;
    g.save(); g.globalAlpha = 0.28 * a; px.ellipse(g, cx, L.y + L.h + 3, dw / 2 + 4, 4, '#000'); g.restore();
    R(g, cx - (dw >> 1) - 1, dy - 1, dw + 2, L.h + 2, '#05090f');
    g.drawImage(img, 0, 0, L.w, L.h, cx - (dw >> 1), dy, dw, L.h);
    g.restore();
  }

  /* ---------- scene ---------- */
  var scene = {
    id: 'opening', hud: true, audio: 'opening',

    enter: function (G) {
      lines = buildLines(); cache = {};
      st = { phase: 'type', line: 0, ch: 0, acc: 0, wait: 0, fade: 0, textAlpha: 1, drop: 0, flip: 0, flipTo: 0, shown: false, hintT: 0 };
      snow = new DNY.FX.Snow({ W: 460, H: 460, density: 0.45, wind: 3 });
      glints = new DNY.FX.Glints();
      UI.announce(lines.map(function (l) { return l.t; }).join('. '));
    },
    exit: function () {},
    layout: function (G, W, H) {
      snow = new DNY.FX.Snow({ W: W, H: H, density: G.reduce ? 0.2 : 0.5, wind: 3 });
      cache = {}; var L = cardLayout(W, H, G); cache.front = buildFront(L); cache.back = buildBack(L); cache.L = L;
    },
    hotspots: function (G, W, H) {
      var out = [];
      if (st.phase === 'type') out.push({ id: 'skip', label: '', aria: 'Skip the introduction text', x: 0, y: 0, w: W, h: H, pad: 0, onActivate: skipType });
      else if (st.phase === 'front' || st.phase === 'back') {
        var L = cache.L || cardLayout(W, H, G);
        out.push({ id: 'postcard', label: st.flipTo ? 'FLIP BACK' : 'FLIP', aria: st.flipTo ? 'Turn the postcard over to the picture' : 'Turn the postcard over to read the invitation', hint: !st.flipTo, x: L.x, y: L.y, w: L.w, h: L.h, pad: 0, onActivate: flip });
        if (st.phase === 'back' && st.flip > 0.95) out.push({ id: 'begin-adventure', label: T().begin, buttonLines: [T().begin], visibleButton: true, aria: 'Begin the New York adventure', x: L.side ? L.x + L.w + 14 : Math.round((W - L.bw) / 2), y: L.side ? Math.round(L.y + L.h / 2 - L.bh / 2) : Math.min(H - L.bh - 6, L.y + L.h + 12), w: L.bw, h: L.bh, pad: 0, onActivate: begin });
      }
      return out;
    },
    update: function (dt, t, G) {
      snow.update(dt, t); glints.update(dt);
      var mk = st.flipTo ? 'opening.back' : null; if (st.mk !== mk) { st.mk = mk; DNY.Audio.setStage(mk); }   // music cue: postcard turned over
      if (st.phase === 'type') {
        var cur = lines[st.line];
        if (!cur) { st.phase = 'hold'; st.wait = 1.4; return; }
        if (st.wait > 0) { st.wait -= dt; return; }
        st.acc += dt; var speed = cur.t === '' ? 0.01 : 0.045;
        while (st.acc >= speed) {
          st.acc -= speed; st.ch++;
          if (st.ch > cur.t.length) { st.line++; st.ch = 0; st.wait = cur.t === '' ? 0.18 : (st.line === 2 || st.line === 6 ? 0.7 : 0.35); break; }
          if (cur.t[st.ch - 1] !== ' ') DNY.Audio.sfx('tick');
        }
      } else if (st.phase === 'hold') { st.wait -= dt; if (st.wait <= 0) { st.phase = 'fadeText'; st.fade = 0; } }
      else if (st.phase === 'fadeText') {
        st.fade += dt; st.textAlpha = 1 - st.fade;
        if (st.fade >= 1) { st.phase = 'drop'; st.drop = 0; st.textAlpha = 0; DNY.Audio.sfx('paper'); }
      } else if (st.phase === 'drop') {
        st.drop += dt / 1.1; if (st.drop >= 1) { st.drop = 1; st.phase = 'front'; DNY.Audio.sfx('chime'); G.refreshSceneHotspots(); glints.burst(G.W / 2, G.H * 0.4, 16, P.goldPale, 1); }
      } else {
        var d = st.flipTo - st.flip; st.flip += Math.sign(d) * Math.min(Math.abs(d), dt / (G.reduce ? 0.2 : 0.7));
        if (st.phase === 'flipping' && Math.abs(d) < 0.001) { st.flip = st.flipTo; st.phase = st.flipTo ? 'back' : 'front'; G.refreshSceneHotspots(); }
      }
    },
    draw: function (g, t, dt, G) {
      var W = G.W, H = G.H, L = cache.L || cardLayout(W, H, G);
      R(g, 0, 0, W, H, P.navy);
      if (st.phase !== 'type' && st.phase !== 'hold' && st.phase !== 'fadeText') { drawDesk(g, W, H, t, L); drawCard(g, W, H, t, L, ease(st.drop)); if (st.phase === 'front' && st.flip < 0.01) hint(g, W, H, t, L); }
      else px.ditherGradient(g, 0, 0, W, H, '#0B121C', '#18232F', 7);
      glints.draw(g);
      if (st.textAlpha > 0 && (st.phase === 'type' || st.phase === 'hold' || st.phase === 'fadeText')) drawTerminal(g, G, t);
      g.drawImage(DNY.FX.vignette(W, H, 1), 0, 0);
    }
  };

  function hint(g, W, H, t, L) {
    if (Math.floor(t * 1.5) % 2) return;
    if (!L.side) return; // the FLIP chip under the card already says it
    var s = T().tapHint, y = Math.min(H - 12, L.y + L.h + 14), x = W / 2;
    if (L.side) { x = L.x + L.w + 14 + Math.round(L.bw / 2); y = Math.round(L.y + L.h / 2 - 3); }
    px.text(g, s, x, y, P.goldPale, 1, { align: 'center', shadow: '#000' });
  }

  function drawTerminal(g, G, t) {
    var W = G.W, H = G.H, sc = W >= 420 ? 2 : 1, big = sc + 1, lh = 10 * sc, bl = 7 * big + 5;
    var maxw = 0, total = 0;
    lines.forEach(function (l) { maxw = Math.max(maxw, px.textWidth(l.t, l.big ? big : sc)); total += l.big ? bl : lh; });
    var x0 = Math.round((W - maxw) / 2), y = Math.round((H - total) / 2);
    g.save(); g.globalAlpha = st.textAlpha;
    var shown = (st.phase === 'type') ? st.line : lines.length, lastX = x0, lastY = y;
    for (var i = 0; i < lines.length; i++) {
      var l = lines[i], s = l.big ? big : sc;
      var txt = i < shown ? l.t : (i === shown && st.phase === 'type' ? l.t.slice(0, st.ch) : '');
      if (txt) px.text(g, txt, x0, y, l.c || P.cream, s, { shadow: 'rgba(0,0,0,0.55)' });
      if (i === shown || (shown >= lines.length && i === lines.length - 1)) { lastX = x0 + (txt ? px.textWidth(txt, s) + s * 2 : 0); lastY = y; }
      y += l.big ? bl : lh;
    }
    if (Math.floor(t * 2) % 2 === 0) R(g, lastX, lastY, sc * 3, sc * 5, P.cream);
    g.restore();
  }

  function skipType() { if (st.phase !== 'type') return; st.line = lines.length; st.ch = 0; st.phase = 'hold'; st.wait = 0.9; DNY.Audio.unlock(); }
  function flip() {
    if (st.phase !== 'front' && st.phase !== 'back') return;
    st.flipTo = st.flipTo ? 0 : 1; st.phase = 'flipping'; DNY.Audio.sfx('card'); DNY.Game.refreshSceneHotspots();
    DNY.Interact.set([]);
  }
  function begin() {
    var G = DNY.Game; if (st.phase !== 'back') return;
    Save.state.started = true; Save.unlock('subway'); Save.save(true);
    G.goto('subway', { dur: 1.8, color: P.ink });
  }

  DNY.Game.register(scene);
})(window.DNY = window.DNY || {});
