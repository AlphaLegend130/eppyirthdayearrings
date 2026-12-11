/* ============================================================
   scenes/finale.js — after the birthday reveal
   phone call (a real phone screen with END CALL) -> cake cutscene ->
   POV scooter ride (cut just before the tree) -> black -> scooter card.
   ============================================================ */
(function (DNY) {
  'use strict';
  var px = DNY.px, P = DNY.P, R = px.R, PX = px.PX, Save = DNY.Save, FX = DNY.FX, clamp = px.clamp, lerp = px.lerp, ease = px.ease;

  DNY.data.text = DNY.data.text || {};
  DNY.data.text.finale = {
    incoming: 'INCOMING VIDEO CALL', from: 'FROM UDAIPUR', callTitle: 'VIDEO CALL', connected: 'CONNECTED',
    name1: 'ASHU', name2: 'MANU', name3: 'AMAR',
    line1: 'I LOOK SO SHAT', line2: 'WHY ARE YOU CALLING NOW',
    answer: 'ANSWER', decline: 'DECLINE', endCall: 'END CALL', calledAgain: 'THEY CALLED AGAIN',
    cakeTitle: 'HAPPY BIRTHDAY', cakeWish: 'MAKE A WISH', cakeCut: 'THE FIRST SLICE',
    rideText: 'RIDE PLS', again: 'WATCH AGAIN', map: 'MAP', photos: 'PHOTOS'
  };
  var T = function () { return DNY.data.text.finale; };

  var st, glints, snow, confetti = [], smoke = [], stars = [];
  var DUR = { ring: 3.4, cake: 11, ride: 8.2, black: 1.4 };

  /* ---------- geometry ---------- */
  function geo(W, H) {
    var ph = Math.min(H - 10, 330), pw = Math.min(W - 10, Math.round(ph * 0.6));
    if (W > H) pw = Math.min(W - 10, Math.round(ph * 0.58));
    var px0 = Math.round((W - pw) / 2), py0 = Math.round((H - ph) / 2);
    var g = { W: W, H: H, x: px0, y: py0, w: pw, h: ph };
    g.sx = px0 + 4; g.sy = py0 + 4; g.sw = pw - 8; g.sh = ph - 8;
    g.head = 14; g.bar = Math.max(30, Math.min(38, Math.round(ph * 0.15))); g.bub = Math.max(24, Math.min(40, Math.round(ph * 0.17)));
    var rh = g.sh - g.head - g.bar - g.bub - 8, gap = 2;
    g.gap = gap; g.tileH = Math.floor((rh - gap * 2) / 3); g.tileW = g.sw - 6; g.tileX = g.sx + 3; g.tileY = g.sy + g.head + 3;
    g.bubY = g.tileY + g.tileH * 3 + gap * 2 + 3;
    g.barY = g.sy + g.sh - g.bar; g.cx = px0 + Math.round(pw / 2); g.cy = g.barY + 12;
    return g;
  }

  /* ---------- callers ---------- */
  var CALLERS = [
    { skin: '#B97855', skinD: '#8f5a3d', hair: '#1b1616', kurta: '#3f7a6a', kd: '#2a5448', trim: '#E9C77D', wall1: '#2b4658', wall2: '#1f3445', curtain: '#9E5363', off: -2 },
    { skin: '#C88D68', skinD: '#9d6a49', hair: '#241c19', kurta: '#e0cfa8', kd: '#b8a47c', trim: '#9E5363', wall1: '#3a4a5a', wall2: '#283745', curtain: '#35574A', off: 0 },
    { skin: '#A96F4F', skinD: '#82503a', hair: '#15171b', kurta: '#9e5363', kd: '#713545', trim: '#F0D39B', wall1: '#2a4150', wall2: '#1c2f3d', curtain: '#C79A4A', off: 2 }
  ];
  function nameOf(i) { return T()['name' + (i + 1)]; }

  function caller(g, x, y, w, h, i, t, talk, alpha) {
    var C = CALLERS[i];
    g.save(); g.globalAlpha = alpha === undefined ? 1 : alpha; g.beginPath(); g.rect(x, y, w, h); g.clip();
    px.ditherGradient(g, x, y, w, h, C.wall1, C.wall2, 4);
    // window with curtain (right) and a framed picture + lamp (left)
    var ww = Math.max(12, Math.round(w * 0.2)), wh = Math.round(h * 0.52), wx = x + w - ww - 4, wy = y + 4;
    R(g, wx - 1, wy - 1, ww + 2, wh + 2, '#0a1018'); R(g, wx, wy, ww, wh, '#7fb0d0'); R(g, wx, wy, ww, 2, '#bfe0ee'); R(g, wx + (ww >> 1), wy, 1, wh, '#0a1018'); R(g, wx, wy + (wh >> 1), ww, 1, '#0a1018');
    R(g, wx - 2, wy - 2, 4, wh + 4, C.curtain); R(g, wx - 2, wy - 2, 1, wh + 4, px.mix(C.curtain, '#fff', 0.25));
    R(g, wx - 3, wy - 3, ww + 6, 1, '#6b4430');
    var fx = x + 4, fy = y + Math.round(h * 0.34), fw = Math.round(w * 0.14);
    R(g, fx, fy, fw, Math.round(fw * 0.8), '#0a1018'); R(g, fx + 1, fy + 1, fw - 2, Math.round(fw * 0.8) - 2, '#d9b36b'); R(g, fx + 2, fy + 2, fw - 4, Math.round(fw * 0.8) - 4, '#4f7e65');
    R(g, x, y + h - 4, w, 4, '#3a2619');
    // ceiling fan blur
    g.save(); g.globalAlpha = 0.18; R(g, x + Math.round(w * 0.3), y + 1, Math.round(w * 0.4), 1, '#e9ecef'); g.restore();

    var headH = Math.round(h * 0.4), headW = Math.round(headH * 0.88), cx = x + Math.round(w * 0.5) + C.off, hy = y + Math.round(h * 0.15), hx = cx - (headW >> 1);
    var bob = talk ? Math.round(Math.sin(t * 11 + i) * 0.6) : 0; hy += bob;
    // shoulders + kurta
    var bw = Math.round(headW * 2.1), bx = cx - (bw >> 1), by = hy + headH;
    R(g, bx, by + 1, bw, h, C.kurta); R(g, bx, by + 1, bw, 1, px.mix(C.kurta, '#fff', 0.25));
    R(g, bx, by + 1, 2, h, C.kd); R(g, bx + bw - 2, by + 1, 2, h, C.kd);
    R(g, cx - 1, by + 2, 2, h, C.kd);
    R(g, cx - 3, by, 6, 2, C.trim);
    PX(g, cx, by + 6, C.trim); PX(g, cx, by + 10, C.trim);
    R(g, cx - (headW >> 2), by - 2, headW >> 1, 3, C.skinD);                            // neck
    // head + ears
    R(g, hx, hy, headW, headH, C.skin); R(g, hx, hy + headH - 2, headW, 2, C.skinD);
    R(g, hx - 1, hy + (headH >> 1) - 1, 1, 4, C.skin); R(g, hx + headW, hy + (headH >> 1) - 1, 1, 4, C.skin);
    // hair / headwear
    if (i === 0) { R(g, hx - 1, hy - 1, headW + 2, 4, C.hair); R(g, hx - 1, hy + 2, 2, 4, C.hair); R(g, hx + headW - 1, hy + 2, 2, 4, C.hair); }
    else if (i === 1) { R(g, hx - 2, hy - 1, headW + 4, 5, '#35574A'); R(g, hx - 2, hy + 3, headW + 4, 1, '#1d3b30'); R(g, hx + 2, hy + 1, 2, 1, '#6ea58a'); }
    else { R(g, hx - 1, hy - 1, headW + 2, 3, C.hair); R(g, hx - 1, hy + 1, 4, 4, C.hair); R(g, hx + 3, hy + 2, headW - 3, 1, C.hair); }
    // face
    var ey = hy + Math.round(headH * 0.46), blink = ((t + i * 1.3) % 3.6) < 0.12;
    R(g, hx + 3, ey - 2, 4, 1, C.hair); R(g, hx + headW - 7, ey - 2, 4, 1, C.hair);          // brows
    if (blink) { R(g, hx + 3, ey, 3, 1, C.skinD); R(g, hx + headW - 6, ey, 3, 1, C.skinD); }
    else { R(g, hx + 3, ey - 1, 3, 2, '#f4efe4'); R(g, hx + headW - 6, ey - 1, 3, 2, '#f4efe4'); PX(g, hx + 4, ey, '#150f0f'); PX(g, hx + headW - 5, ey, '#150f0f'); }
    R(g, cx - 1, ey + 2, 2, 2, C.skinD);                                                      // nose
    var my = hy + headH - 4;
    if (i === 0) R(g, cx - 4, my - 2, 8, 2, C.hair);                                          // moustache
    if (i === 1) { R(g, hx, my - 1, headW, headH - (my - hy) + 1, C.hair); R(g, cx - 2, my - 1, 4, 1, C.skinD); }
    if (i === 2) { for (var d = 0; d < 7; d++) PX(g, hx + 2 + d * 2, my + 1 + (d & 1), C.skinD); }
    var open = talk && Math.sin(t * 15 + i * 2) > 0;
    if (i === 1) { if (open) R(g, cx - 1, my + 1, 3, 1, '#2a1313'); }
    else R(g, cx - 2, my + (i === 0 ? 1 : 0), 4, open ? 2 : 1, open ? '#2a1313' : '#75463B');
    // scanlines + vignette = video feel
    g.save(); g.globalAlpha = 0.07; for (var yy = y; yy < y + h; yy += 2) R(g, x, yy, w, 1, '#000'); g.restore();
    g.restore();
    // frame
    R(g, x - 1, y - 1, w + 2, 1, '#02060b'); R(g, x - 1, y + h, w + 2, 1, '#02060b'); R(g, x - 1, y, 1, h, '#02060b'); R(g, x + w, y, 1, h, '#02060b');
    if (talk) { g.save(); g.globalAlpha = 0.55 + 0.35 * Math.sin(t * 6); R(g, x, y, w, 1, '#5fd08f'); R(g, x, y + h - 1, w, 1, '#5fd08f'); R(g, x, y, 1, h, '#5fd08f'); R(g, x + w - 1, y, 1, h, '#5fd08f'); g.restore(); }
    // name badge on top
    var nm = nameOf(i), tw = px.textWidth(nm, 1), bdw = tw + 14, bdx = x + 3, bdy = y + 3;
    R(g, bdx - 1, bdy - 1, bdw + 2, 11, '#02060b'); R(g, bdx, bdy, bdw, 9, '#1c2f45'); R(g, bdx, bdy, 2, 9, P.gold);
    px.text(g, nm, bdx + 5, bdy + 2, P.cream, 1);
    R(g, bdx + bdw - 6, bdy + 3, 3, 3, talk ? '#5fd08f' : '#6e8294');
  }

  /* ---------- phone chrome ---------- */
  function phoneFrame(g, G) {
    R(g, G.x - 1, G.y + 2, G.w + 2, G.h - 4, '#02060b'); R(g, G.x + 2, G.y - 1, G.w - 4, G.h + 2, '#02060b');
    R(g, G.x, G.y, G.w, G.h, '#1a2430'); R(g, G.x + 1, G.y + 1, G.w - 2, 1, '#4a5d70'); R(g, G.x + 1, G.y + 1, 1, G.h - 2, '#33465a');
    R(g, G.x + G.w, G.y + 28, 2, 16, '#33465a'); R(g, G.x - 2, G.y + 24, 2, 10, '#33465a'); R(g, G.x - 2, G.y + 38, 2, 10, '#33465a');
    R(g, G.sx, G.sy, G.sw, G.sh, '#07101B');
  }
  function homeBar(g, G) { R(g, G.cx - 14, G.y + G.h - 7, 28, 2, '#aab8c4'); }

  function drawRing(g, G, t, alpha) {
    g.save(); g.globalAlpha = alpha;
    var shake = t < DUR.ring ? Math.round(Math.sin(t * 19) * (1 - t / DUR.ring) * 1.5) : 0;
    g.translate(shake, 0);
    phoneFrame(g, G);
    px.ditherGradient(g, G.sx, G.sy, G.sw, G.sh, '#0d1b2a', '#16324a', 6);
    px.text(g, T().incoming, G.cx, G.sy + 14, P.cream, 1, { align: 'center' });
    var cy = G.sy + Math.round(G.sh * 0.34), pulse = 0.5 + 0.5 * Math.sin(t * 8);
    for (var i = 0; i < 3; i++) {
      var ax = G.cx + (i - 1) * 30, C = CALLERS[i];
      g.save(); g.globalAlpha = 0.12 + 0.12 * pulse; px.circle(g, ax, cy, 15 + Math.round(pulse * 3), P.sage); g.restore();
      px.circle(g, ax, cy, 13, '#0a1018'); px.circle(g, ax, cy, 12, C.kurta);
      px.circle(g, ax, cy - 2, 6, C.skin); R(g, ax - 6, cy - 8, 12, 3, i === 1 ? '#35574A' : C.hair);
      px.text(g, nameOf(i), ax, cy + 18, P.cream, 1, { align: 'center' });
    }
    px.text(g, T().from, G.cx, G.sy + Math.round(G.sh * 0.6), P.goldPale, 1, { align: 'center' });
    px.text(g, T().callTitle, G.cx, G.sy + Math.round(G.sh * 0.6) + 10, '#9FB4C4', 1, { align: 'center' });
    if (st.again) px.text(g, T().calledAgain, G.cx, G.sy + Math.round(G.sh * 0.6) + 22, P.pink, 1, { align: 'center' });
    var by = G.sy + G.sh - 38, gap = Math.round(G.sw * 0.22);
    px.circle(g, G.cx - gap, by, 11, '#02060b'); px.circle(g, G.cx - gap, by, 10, '#9E3547');
    px.circle(g, G.cx + gap, by, 11, '#02060b'); px.circle(g, G.cx + gap, by, 10, '#3F9B72');
    var wob = Math.round(Math.sin(t * 10) * 1);
    handset(g, G.cx - gap, by, true); handset(g, G.cx + gap, by + wob, false);
    px.text(g, T().decline, G.cx - gap, by + 15, '#D9A6AE', 1, { align: 'center' });
    px.text(g, T().answer, G.cx + gap, by + 15, '#A9D9BF', 1, { align: 'center' });
    homeBar(g, G);
    g.restore();
  }
  function handset(g, cx, cy, hang) {
    R(g, cx - 6, cy - 2 + (hang ? 1 : 0), 3, 5, P.cream); R(g, cx - 4, cy - 4, 8, 3, P.cream); R(g, cx + 3, cy - 2 + (hang ? 1 : 0), 3, 5, P.cream);
    if (!hang) { R(g, cx - 6, cy - 4, 3, 3, P.cream); R(g, cx + 3, cy - 4, 3, 3, P.cream); }
  }

  function drawCall(g, G, t, ct) {
    phoneFrame(g, G);
    px.ditherGradient(g, G.sx, G.sy, G.sw, G.sh, '#0a1420', '#17283B', 6);
    // status bar
    R(g, G.sx, G.sy, G.sw, G.head, '#0B111B'); R(g, G.sx, G.sy + G.head - 1, G.sw, 1, '#33465a');
    px.circle(g, G.sx + 6, G.sy + 6, 2, (Math.floor(t * 2) & 1) ? '#e5546c' : '#7a2e3e');
    var secs = Math.floor(ct), mm = '0' + Math.floor(secs / 60), ss = ('0' + (secs % 60)).slice(-2);
    px.text(g, mm + ':' + ss, G.sx + 12, G.sy + 4, P.cream, 1);
    px.text(g, T().from, G.sx + G.sw - 4, G.sy + 4, P.goldPale, 1, { align: 'right' });
    var talk = ct > 1.2;
    var fade = clamp(ct / 0.6, 0, 1);
    for (var i = 0; i < 3; i++) caller(g, G.tileX, G.tileY + i * (G.tileH + G.gap), G.tileW, G.tileH, i, t, talk, fade);
    // speech bubble
    var bx = G.tileX, bw = G.tileW, by = G.bubY, bh = G.bub;
    R(g, bx + 2, by + 2, bw, bh, '#02060b'); R(g, bx, by, bw, bh, '#F0E8D8'); R(g, bx, by, bw, 2, P.gold);
    if (ct > 1.4) {
      var k = ease((ct - 1.4) / 0.5), l1 = T().line1, l2 = T().line2;
      var sc = px.textWidth(l2, 2) <= bw - 18 ? 2 : 1, lh = 7 * sc, top = by + Math.round((bh - lh * 2 - 3) / 2) + 1;
      g.save(); g.globalAlpha = k;
      px.text(g, l1, bx + bw / 2, top, '#2A2020', sc, { align: 'center' });
      px.text(g, l2, bx + bw / 2, top + lh + 3, '#2A2020', sc, { align: 'center' });
      g.restore();
    } else px.text(g, T().connected, bx + bw / 2, by + Math.round(bh / 2) - 2, '#526779', 1, { align: 'center' });
    // control bar
    R(g, G.sx, G.barY, G.sw, G.bar, '#0B111B'); R(g, G.sx, G.barY, G.sw, 1, '#33465a');
    px.circle(g, G.cx - 34, G.cy, 7, '#33465a'); R(g, G.cx - 36, G.cy - 3, 4, 5, P.cream); R(g, G.cx - 35, G.cy + 2, 2, 2, P.cream);
    px.circle(g, G.cx + 34, G.cy, 7, '#33465a'); R(g, G.cx + 31, G.cy - 2, 5, 4, P.cream); R(g, G.cx + 36, G.cy - 3, 2, 6, P.cream);
    var pulse = ct > 3 ? Math.round(Math.sin(t * 5)) : 0;
    px.circle(g, G.cx, G.cy, 12 + pulse, '#02060b'); px.circle(g, G.cx, G.cy, 11 + pulse, '#C23B52');
    R(g, G.cx - 6, G.cy - 1, 4, 3, P.cream); R(g, G.cx - 3, G.cy - 3, 6, 3, P.cream); R(g, G.cx + 2, G.cy - 1, 4, 3, P.cream);
    px.text(g, T().endCall, G.cx, G.cy + 14, '#E8A2B0', 1, { align: 'center' });
    homeBar(g, G);
  }

  /* ---------- cake cutscene ---------- */
  function candleDigit(g, ch, x, y, s, lit, t, seed) {
    var f = { '1': ['010', '110', '010', '010', '111'], '8': ['111', '101', '111', '101', '111'] }[ch];
    for (var r = 0; r < 5; r++) for (var c = 0; c < 3; c++) if (f[r][c] === '1') {
      R(g, x + c * s, y + r * s, s, s, (r + c) & 1 ? '#7fd0e8' : '#bdeaf6'); R(g, x + c * s, y + r * s, s, 1, '#e8fbff');
    }
    var fy = y - 4, fx = x + (ch === '1' ? s : s + (s >> 1));
    if (lit > 0) {
      var fl = Math.floor(t * 9 + seed) % 3;
      g.save(); g.globalAlpha = 0.2 * lit; px.circle(g, fx, fy, 9, '#FFD98A'); g.restore();
      R(g, fx - 1, fy - 2 - (fl === 2 ? 1 : 0), 2, 4, '#F2B66B'); PX(g, fx, fy - 4 + (fl === 1 ? 1 : 0), P.goldPale); PX(g, fx, fy, '#fff');
    }
  }

  function drawCake(g, W, H, t) {
    // room
    px.ditherGradient(g, 0, 0, W, H, '#1b1220', '#3b2431', 8);
    var wall = Math.round(H * 0.62);
    R(g, 0, wall, W, H - wall, '#4a2f22');
    for (var x = 0; x < W; x += 14) R(g, x, wall, 1, H - wall, '#3a2318');
    // bunting + string lights
    for (var i = 0; i < 12; i++) {
      var bx = Math.round(i * (W / 11)), by = 6 + Math.round(Math.sin(i / 11 * Math.PI) * 10);
      R(g, bx - 1, by, 5, 1, '#c8a96a'); R(g, bx, by + 1, 3, 3, [P.pink, P.gold, P.sage, '#7fb0d0'][i % 4]); PX(g, bx + 1, by + 4, [P.pink, P.gold, P.sage, '#7fb0d0'][i % 4]);
      if ((Math.floor(t * 2) + i) % 3) { g.save(); g.globalAlpha = 0.18; px.circle(g, bx + 1, by + 6, 5, P.goldPale); g.restore(); }
    }
    // balloons
    [[0.1, '#E8A2B7'], [0.16, '#E9C77D'], [0.88, '#9DB9AA'], [0.93, '#E8A2B7']].forEach(function (b, i) {
      var bx = Math.round(W * b[0]), by = Math.round(H * 0.3 + Math.sin(t * 1.2 + i) * 3);
      px.ellipse(g, bx, by, 8, 10, b[1]); R(g, bx - 4, by - 6, 2, 3, 'rgba(255,255,255,.45)'); R(g, bx, by + 10, 1, 24, '#c9c3b0');
    });
    // table
    var ty = Math.round(H * 0.7), cw = Math.min(W - 16, 260);
    R(g, 0, ty, W, H - ty, '#f1e8d2'); R(g, 0, ty, W, 2, '#fff'); R(g, 0, ty + 12, W, 5, P.burgundy);
    for (var q = 0; q < W; q += 6) R(g, q, ty + 17, 4, 2 + ((q >> 1) & 1), '#f1e8d2');
    // plates, forks
    var cx = Math.round(W / 2), cakeW = Math.min(104, Math.round(W * 0.42)), cakeH = 34;
    px.ellipse(g, cx, ty + 1, cakeW / 2 + 12, 4, '#cfc6ad'); px.ellipse(g, cx, ty, cakeW / 2 + 12, 4, '#ece6d4');
    var cy = ty - cakeH;
    // knife slice animation phases
    var cutK = clamp((t - 6.2) / 1.6, 0, 1), slideK = clamp((t - 7.8) / 1.2, 0, 1);
    var wish = t > 1.6 && t < 5, blown = t > 4.6;
    // bottom tier + top tier
    function tier(x, y, w, h, base, frost) {
      R(g, x - 1, y - 1, w + 2, h + 2, '#2a1620'); R(g, x, y, w, h, base);
      R(g, x, y, w, 4, frost); for (var d = 0; d < w; d += 6) R(g, x + d, y + 4, 3, 3 + ((d / 6 + 1) & 1) * 3, frost);
      R(g, x, y + h - 3, w, 3, px.mix(base, '#000', 0.2)); R(g, x, y, w, 1, '#fff6');
    }
    tier(cx - cakeW / 2, cy + 12, cakeW, 22, '#c97a8b', '#f6e9ee');
    tier(cx - cakeW * 0.3, cy - 2, cakeW * 0.6, 16, '#d68d9d', '#fbf1f4');
    // berries + sprinkles
    for (var b = 0; b < 6; b++) { var bxx = cx - cakeW * 0.5 + 6 + b * (cakeW - 12) / 5; px.circle(g, Math.round(bxx), cy + 12, 2, '#9E2A3E'); PX(g, Math.round(bxx) - 1, cy + 11, '#e5546c'); R(g, Math.round(bxx), cy + 9, 1, 2, '#35574A'); }
    var sp = px.rng(5); for (var s = 0; s < 22; s++) PX(g, cx - cakeW * 0.3 + Math.floor(sp() * cakeW * 0.6), cy - 1 + Math.floor(sp() * 3), [P.gold, P.sage, '#7fb0d0', P.cream][s & 3]);
    // candles
    var lit = blown ? 0 : clamp((t - 1.2) / 0.8, 0, 1);
    candleDigit(g, '1', cx - 10, cy - 20, 2, lit, t, 0); candleDigit(g, '8', cx + 4, cy - 20, 2, lit, t, 3);
    // smoke
    if (t > 4.6 && t < 6.2) for (var m = 0; m < 6; m++) { var k = (t - 4.6 + m * 0.1) % 1.6 / 1.6; g.save(); g.globalAlpha = 0.5 * (1 - k); R(g, cx - 6 + (m % 2) * 12 + Math.round(Math.sin(t * 4 + m) * 3), cy - 26 - Math.round(k * 26), 2, 2, '#dfe6ea'); g.restore(); }
    // cut
    if (cutK > 0) {
      var kx = cx, knifeY = lerp(cy - 36, cy + 26, ease(cutK));
      // knife blade
      R(g, kx - 1, knifeY, 2, 14, '#e3e9ee'); R(g, kx, knifeY, 1, 14, '#fff'); R(g, kx - 1, knifeY - 8, 3, 8, '#43291C');
      // hand holding the knife
      R(g, kx - 3, knifeY - 14, 8, 7, '#E8C9A3'); R(g, kx - 3, knifeY - 14, 8, 1, '#f4dcc0'); R(g, kx + 1, knifeY - 22, 5, 9, '#E8C9A3'); R(g, kx + 5, knifeY - 24, 14, 8, '#c64a6a'); R(g, kx + 5, knifeY - 24, 14, 1, '#e87a96');
      // cut line (a dark seam grows down the cake)
      if (slideK < 1) R(g, kx, cy - 2, 1, Math.round(ease(cutK) * 34), '#5e2a38');
    }
    if (slideK > 0) {
      // the slice slides out to a small plate
      var off = Math.round(ease(slideK) * (cakeW * 0.28 + 8));
      R(g, cx + 1 + off, cy + 10, Math.round(cakeW * 0.22), 22, '#c97a8b'); R(g, cx + 1 + off, cy + 10, Math.round(cakeW * 0.22), 4, '#f6e9ee');
      R(g, cx + 1 + off, cy + 31, Math.round(cakeW * 0.22), 1, '#7a4150');
      px.ellipse(g, cx + off + Math.round(cakeW * 0.11) + 1, ty, Math.round(cakeW * 0.16), 3, '#ece6d4');
      R(g, cx - 1, cy + 12, 3, 22, '#2a1620');
    }
    // hands clapping at the sides (silhouettes from the call, three pairs)
    // confetti + title
    if (t > 7.4) {
      if (confetti.length < 90 && Math.random() < 0.9) confetti.push({ x: Math.random() * W, y: -4, vy: 22 + Math.random() * 26, vx: (Math.random() - 0.5) * 16, c: [P.pink, P.gold, P.sage, P.cream, '#7fb0d0'][Math.floor(Math.random() * 5)], ph: Math.random() * 6 });
    }
    confetti.forEach(function (c) { R(g, c.x + Math.sin(t * 3 + c.ph) * 3, c.y, 2, 2, c.c); });
    caption(g, W, H, t);
    // glints on flames
    glints.draw(g);
  }
  function caption(g, W, H, t) {
    var s = W >= 360 ? 2 : 1;
    function line(str, a, y, col) { if (a <= 0) return; g.save(); g.globalAlpha = clamp(a, 0, 1); px.text(g, str, W / 2, y, col, s, { align: 'center', shadow: 'rgba(0,0,0,.7)' }); g.restore(); }
    line(T().cakeWish, ease((t - 2) / 0.6) * (1 - ease((t - 4.4) / 0.5)), Math.round(H * 0.14), P.goldPale);
    line(T().cakeCut, ease((t - 6) / 0.6) * (1 - ease((t - 7.6) / 0.5)), Math.round(H * 0.14), P.goldPale);
    var a = ease((t - 8) / 0.8);
    if (a > 0) { g.save(); g.globalAlpha = a; px.text(g, T().cakeTitle, W / 2, Math.round(H * 0.12), P.gold, s + 1, { align: 'center', shadow: 'rgba(0,0,0,.7)' }); g.restore(); }
  }

  /* ---------- POV scooter ---------- */
  function drawRide(g, W, H, t) {
    var hor = Math.round(H * 0.44), cx = Math.round(W / 2);
    var speedK = lerp(0.6, 1.5, ease(t / 6)), dist = (st.dist = (st.dist || 0) + 0), steer = ease((t - 3.2) / 4) * 0.55;
    // sky
    px.ditherGradient(g, 0, 0, W, hor + 2, '#7fc4ec', '#f6e6c4', 9);
    px.circle(g, Math.round(W * 0.78), hor - 22, 9, '#fff1b8'); g.save(); g.globalAlpha = 0.25; px.circle(g, Math.round(W * 0.78), hor - 22, 15, '#fff1b8'); g.restore();
    for (var c = 0; c < 5; c++) { var cxp = ((c * 83 - t * 4) % (W + 60) + W + 60) % (W + 60) - 30, cyp = 10 + c * 9; R(g, cxp, cyp, 26, 5, '#fff'); R(g, cxp + 5, cyp - 3, 14, 4, '#fff'); R(g, cxp, cyp + 4, 26, 1, '#cfe3ee'); }
    // distant skyline
    var r = px.rng(8), x = 0; while (x < W) { var bw = 8 + Math.floor(r() * 12), bh = 8 + Math.floor(r() * 22); R(g, x, hor - bh, bw, bh, '#8aa7bd'); R(g, x, hor - bh, bw, 1, '#a9c1d2'); x += bw; }
    // ground: grass
    R(g, 0, hor, W, H - hor, '#5c9a54');
    var roadHalfTop = 3, camH = 1.2, f = H * 0.9;
    var off = steer * 60;
    for (var y = hor + 1; y < H; y++) {
      var dy = y - hor, z = (camH * f) / dy;                       // depth of this scanline
      var hw = (2.6 * f) / z * (1) / 1;                            // road half width in px
      var rcx = cx - off * (1 - 1 / (1 + dy / 40)) * 0.0 + Math.round((0.0 - steer * 1.4) * (dy / (H - hor)) * 0) ;
      rcx = cx + Math.round(-steer * 20 * (1 - dy / (H - hor)) * 0 + (steer * 55) * (1 - Math.min(1, dy / (H - hor))));
      var stripe = (Math.floor(z * 0.9 + st.road) & 1);
      R(g, 0, y, W, 1, stripe ? '#58944f' : '#5fa058');
      R(g, rcx - hw - 3, y, hw * 2 + 6, 1, '#d8d2c0');            // kerb
      R(g, rcx - hw, y, hw * 2, 1, stripe ? '#4a4f58' : '#525862');
      if (stripe) R(g, rcx - Math.max(1, hw * 0.04), y, Math.max(2, hw * 0.08), 1, '#f4ecd2');
    }
    // roadside things (trees / lamps) — project by depth
    var items = st.items.slice().sort(function (a, b) { return b.z - a.z; });
    items.forEach(function (it) {
      var z = it.z; if (z < 0.8 || z > 40) return;
      var sc = 1 / z, dy = (camH * f) * sc, yb = hor + dy;
      var lat = it.side * (3.6 + it.o), rcx = cx + Math.round(steer * 55 * (1 - Math.min(1, dy / (H - hor))));
      var xb = rcx + lat * f * sc;
      if (it.k === 'lamp') { var hh = 2.4 * f * sc; R(g, xb, yb - hh, Math.max(1, 0.12 * f * sc), hh, '#2a2f38'); R(g, xb - 2 * f * sc * 0.1 * it.side, yb - hh, Math.max(2, 0.5 * f * sc), Math.max(1, 0.12 * f * sc), '#2a2f38'); }
      else tree(g, xb, yb, 1.6 * f * sc, it.v);
    });
    // the tree in the way
    var tz = lerp(34, 1.45, ease(clamp(t / 7.3, 0, 1))), tsc = 1 / tz, tdy = (camH * f) * tsc, tyb = hor + tdy;
    var trcx = cx + Math.round(steer * 55 * (1 - Math.min(1, tdy / (H - hor))));
    var txb = trcx + (0.9 + (1 - steer) * 0.3) * f * tsc * (tz > 6 ? 3.6 / 0.9 : 1) * 0.0 + lerp(3.9, 0.35, ease(clamp(t / 7.3, 0, 1))) * f * tsc;
    tree(g, txb, tyb, 4.2 * f * tsc, 1);
    // speed lines
    g.save(); g.globalAlpha = 0.25 * clamp((t - 2) / 3, 0, 1);
    for (var s = 0; s < 14; s++) { var a = s * 0.45 + 0.2, rr = 30 + ((t * 120 + s * 37) % (W * 0.7)); R(g, cx + Math.cos(a) * rr, hor + 10 + Math.sin(a) * rr * 0.6, 1, 6, '#fff'); R(g, cx - Math.cos(a) * rr, hor + 10 + Math.sin(a) * rr * 0.6, 1, 6, '#fff'); }
    g.restore();
    // handlebars + hands (first person)
    var hy = H - Math.round(H * 0.18), sh = (Math.sin(t * 40) * clamp((t - 4) / 3, 0, 1)) * 1;
    var turn = Math.round(steer * 8);
    R(g, cx - 40 + turn, hy + sh, 80, 5, '#1b2430'); R(g, cx - 40 + turn, hy + sh, 80, 1, '#4a5d70'); R(g, cx - 2 + turn, hy + sh + 5, 4, H, '#232c38');
    // dash
    R(g, cx - 14 + turn, hy - 12 + sh, 28, 12, '#0f161e'); R(g, cx - 13 + turn, hy - 11 + sh, 26, 10, '#16222f');
    px.circle(g, cx - 6 + turn, hy - 6 + sh, 4, '#0a1018'); px.circle(g, cx - 6 + turn, hy - 6 + sh, 3, '#243b4b');
    var ang = lerp(-2.2, 0.6, ease(t / 6)); R(g, cx - 6 + turn + Math.round(Math.cos(ang) * 2), hy - 6 + sh + Math.round(Math.sin(ang) * 2), 1, 1, '#ff6b6b'); R(g, cx - 6 + turn, hy - 6 + sh, 1, 1, '#ff6b6b');
    R(g, cx + 4 + turn, hy - 8 + sh, 6, 3, '#5fd08f');
    // grips and hands with bangles
    [-1, 1].forEach(function (sd) {
      var gx = cx + sd * 36 + turn;
      R(g, gx - 5, hy - 3 + sh, 10, 9, '#E8C9A3'); R(g, gx - 5, hy - 3 + sh, 10, 1, '#f6dec3'); R(g, gx - 5, hy + 4 + sh, 10, 2, '#c9a47c');
      for (var fi = 0; fi < 4; fi++) R(g, gx - 5 + fi * 3, hy + 6 + sh, 2, 4, '#E8C9A3');
      R(g, gx - 5, hy - 5 + sh, 10, 2, '#E9C77D'); R(g, gx - 5, hy - 7 + sh, 10, 1, '#E8A2B7');   // bangles
      R(g, gx - 6, hy - 8 + sh, 12, 3, '#B9647F');                                                  // sleeve
      mirror(g, gx + sd * 4, hy - 30 + sh, sd);
    });
    // wavy hair strands flicking at the frame edges (hers)
    for (var h = 0; h < 6; h++) { var hx2 = (h & 1 ? W - 3 : 1) - (h & 1 ? Math.round(Math.sin(t * 9 + h) * 4) : -Math.round(Math.sin(t * 9 + h) * 4)); R(g, hx2, 8 + h * 9, 3, 6, '#2a1c21'); R(g, hx2 + (h & 1 ? -1 : 1), 11 + h * 9, 2, 4, '#3b2a2f'); }
    // vignette tighter near the end
    var v = clamp((t - 6) / 1.3, 0, 1) * 0.5; if (v > 0) { g.save(); g.globalAlpha = v; R(g, 0, 0, W, 6, '#000'); R(g, 0, H - 6, W, 6, '#000'); R(g, 0, 0, 6, H, '#000'); R(g, W - 6, 0, 6, H, '#000'); g.restore(); }
    // little warning mark right before the cut
    if (t > 6.6 && (Math.floor(t * 10) & 1)) { px.text(g, '!', cx, Math.round(H * 0.2), '#ff5a73', 4, { align: 'center' }); }
  }
  function mirror(g, x, y, sd) { R(g, x, y + 8, 1, 12, '#1b2430'); R(g, x - 4 + (sd > 0 ? 2 : 0), y, 8, 8, '#1b2430'); R(g, x - 3 + (sd > 0 ? 2 : 0), y + 1, 6, 6, '#9db9c8'); R(g, x - 3 + (sd > 0 ? 2 : 0), y + 1, 6, 1, '#e3f1f7'); }
  function tree(g, xb, yb, h, v) {
    if (h < 2) return;
    var tw = Math.max(1, h * 0.09), cr = h * 0.34;
    R(g, xb - tw / 2, yb - h * 0.42, tw, h * 0.42, '#5a3b26'); R(g, xb - tw / 2, yb - h * 0.42, Math.max(1, tw * 0.3), h * 0.42, '#7a5237');
    var col = v ? '#2f6b3a' : '#3a7d42', hi = v ? '#4c9150' : '#58a35a';
    px.circle(g, xb - cr * 0.55, yb - h * 0.62, cr * 0.8, col); px.circle(g, xb + cr * 0.55, yb - h * 0.62, cr * 0.8, col); px.circle(g, xb, yb - h * 0.8, cr, col);
    px.circle(g, xb - cr * 0.25, yb - h * 0.86, cr * 0.5, hi);
    g.save(); g.globalAlpha = 0.25; px.ellipse(g, xb, yb, cr, Math.max(1, h * 0.04), '#000'); g.restore();
  }

  /* ---------- end card: the scooter with the two riders ---------- */
  function drawScooter(g, ox, oy, s, t) {
    g.save(); g.translate(ox, oy); g.scale(s, s);
    var bob = Math.round(Math.sin(t * 6) * 0.4);
    // ground shadow
    g.save(); g.globalAlpha = 0.35; R(g, 6, 44, 52, 2, '#000'); g.restore();
    // wheels
    function wheel(cx, cy) { px.circle(g, cx, cy, 6, '#0a1018'); px.circle(g, cx, cy, 4, '#2c3440'); px.circle(g, cx, cy, 2, '#9aa7b3'); R(g, cx, cy - 1, 1, 2, '#0a1018'); }
    wheel(14, 39); wheel(51, 39);
    // body (teal) — rear fairing, floorboard, leg shield, front fender
    R(g, 7, 27, 18, 9, '#2f8f86'); R(g, 7, 27, 18, 1, '#6fd0c6'); R(g, 6, 29, 2, 6, '#2f8f86'); R(g, 9, 34, 15, 2, '#1d5f59');
    R(g, 20, 34, 24, 3, '#2f8f86'); R(g, 20, 34, 24, 1, '#6fd0c6'); R(g, 20, 36, 24, 1, '#1d5f59');
    R(g, 41, 14, 5, 22, '#2f8f86'); R(g, 41, 14, 1, 22, '#6fd0c6'); R(g, 45, 14, 1, 22, '#1d5f59');
    R(g, 44, 31, 12, 3, '#2f8f86'); R(g, 47, 34, 8, 1, '#1d5f59');
    R(g, 50, 28, 4, 2, '#cfd8e0');
    // headlight, handlebar, grip
    R(g, 47, 17, 5, 5, '#fff1b8'); R(g, 47, 17, 5, 1, '#fff'); R(g, 52, 18, 1, 3, '#E9C77D');
    R(g, 39, 10, 10, 2, '#1b2430'); R(g, 47, 8, 4, 3, '#0a1018'); R(g, 43, 12, 2, 3, '#1b2430');
    // seat
    R(g, 10, 24, 22, 4, '#4a2f22'); R(g, 10, 24, 22, 1, '#7a4d33');
    // exhaust + tail light
    R(g, 3, 31, 5, 2, '#9aa7b3'); R(g, 5, 28, 2, 3, '#e5546c');

    // --- the guy behind: glasses, curly hair, green jacket, hands on her waist
    var gx = 12, gy = 1 + bob;
    R(g, gx, gy + 11, 9, 13, '#3f7a5a'); R(g, gx, gy + 11, 9, 1, '#6bb08a'); R(g, gx + 7, gy + 12, 2, 11, '#2a5440');
    R(g, gx + 1, gy + 24, 11, 4, '#2a3a5a'); R(g, gx + 9, gy + 26, 5, 8, '#2a3a5a'); R(g, gx + 9, gy + 33, 6, 2, '#e8e4dc');   // jeans + shoe
    R(g, gx + 1, gy + 3, 8, 8, '#E3B58C'); R(g, gx + 1, gy + 9, 8, 2, '#c99970');
    // curly hair: cluster of bumps
    [[0, 3], [2, 1], [4, 0], [6, 1], [8, 3], [-1, 5], [9, 5], [3, 2], [6, 2]].forEach(function (p) { px.circle(g, gx + 1 + p[0], gy + 2 + p[1] - 1, 2, '#1d1417'); });
    PX(g, gx + 3, gy + 1, '#3a2a30'); PX(g, gx + 6, gy + 2, '#3a2a30');
    // glasses
    R(g, gx + 2, gy + 6, 3, 2, '#0a1018'); R(g, gx + 6, gy + 6, 3, 2, '#0a1018'); R(g, gx + 5, gy + 6, 1, 1, '#0a1018'); PX(g, gx + 3, gy + 7, '#bfe6f5'); PX(g, gx + 7, gy + 7, '#bfe6f5'); R(g, gx + 8, gy + 6, 2, 1, '#0a1018');
    R(g, gx + 4, gy + 9, 3, 1, '#7a4636');
    R(g, gx + 9, gy + 14, 7, 3, '#3f7a5a'); R(g, gx + 15, gy + 14, 2, 3, '#E3B58C');       // arm to her waist

    // --- the girl in front: wavy hair, pink top, driving
    var px1 = 25, py1 = 3 + bob;
    R(g, px1, py1 + 11, 8, 12, '#d9738f'); R(g, px1, py1 + 11, 8, 1, '#f2a3b8'); R(g, px1, py1 + 11, 2, 12, '#b9556f');
    R(g, px1, py1 + 23, 10, 4, '#3a5a8a'); R(g, px1 + 7, py1 + 25, 5, 8, '#3a5a8a'); R(g, px1 + 7, py1 + 31, 6, 2, '#f0e8d8');
    R(g, px1 + 1, py1 + 3, 8, 8, '#E8C9A3'); R(g, px1 + 1, py1 + 9, 8, 2, '#cba57d');
    // wavy hair, streaming back
    var wv = Math.round(Math.sin(t * 7) * 1);
    R(g, px1, py1 + 1, 10, 4, '#2a1c21'); R(g, px1 - 1, py1 + 3, 3, 10, '#2a1c21');
    for (var w = 0; w < 5; w++) { var wx = px1 - 2 - w + ((w + wv) & 1 ? 1 : -1) * ((w & 1) ? 1 : 0); R(g, wx - 1, py1 + 3 + w * 2 + (w & 1), 3, 3, '#2a1c21'); }
    R(g, px1 - 3, py1 + 12 + wv, 3, 3, '#2a1c21'); R(g, px1 - 5, py1 + 14, 3, 2, '#3b2a2f'); R(g, px1 - 4, py1 + 10, 2, 3, '#3b2a2f');
    PX(g, px1 + 7, py1 + 6, '#150f0f'); R(g, px1 + 6, py1 + 5, 3, 1, '#2a1c21'); PX(g, px1 + 9, py1 + 8, '#c9604f'); PX(g, px1 + 5, py1 + 8, P.gold);   // eye, brow, smile, earring
    R(g, px1 + 7, py1 + 13, 12, 3, '#d9738f'); R(g, px1 + 18, py1 + 11, 2, 4, '#E8C9A3'); R(g, px1 + 18, py1 + 10, 3, 2, P.gold);   // arm to the grip
    g.restore();
  }

  var stripImg = null, stripSrc = '';
  function drawStripThumb(g, W, H, ox, sw, oy, k, sh) {
    if (!DNY.Booth || !DNY.Booth.hasStrip()) return;
    var u = DNY.Booth.getStrip();
    if (u !== stripSrc) { stripSrc = u; stripImg = new Image(); stripImg.src = u; }
    if (!stripImg || !stripImg.complete || !stripImg.naturalWidth) return;
    var th = Math.min(Math.round(H * 0.5), 90, sh + 8), tw = Math.round(th * stripImg.naturalWidth / stripImg.naturalHeight), room = Math.floor((W - sw) / 2);
    if (room < tw + 10) return;
    var cx = ox + sw + Math.round(room / 2), cy = oy + Math.round(th / 2) + 4;
    g.save(); g.globalAlpha = k; g.translate(cx, cy); g.rotate(0.07);
    R(g, -Math.floor(tw / 2) - 1, -Math.floor(th / 2) - 1, tw + 2, th + 2, '#0a1018');
    g.imageSmoothingEnabled = true; g.drawImage(stripImg, -Math.floor(tw / 2), -Math.floor(th / 2), tw, th);
    R(g, -6, -Math.floor(th / 2) - 3, 12, 4, 'rgba(233,199,125,.85)');
    g.restore();
  }

  function drawCard(g, W, H, t, ct) {
    px.ditherGradient(g, 0, 0, W, H, '#05080f', '#162338', 9);
    for (var i = 0; i < stars.length; i++) { var s = stars[i]; if ((Math.floor(t * 2 + i) % 6) !== 0) PX(g, s[0] * W, s[1] * H * 0.6, i % 3 ? P.cream : P.goldPale); }
    var sc = Math.max(1, Math.min(Math.floor(W * 0.8 / 64), Math.floor(H * 0.42 / 46), 4));
    var sw = 64 * sc, sh = 46 * sc;
    var txtS = W >= 300 ? 3 : 2, tH = 7 * txtS;
    var total = sh + 16 + tH + 20 + 26, top = Math.max(8, Math.round((H - total) / 2));
    var ox = Math.round((W - sw) / 2), oy = top, k = ease(ct / 1.2);
    // road line under the scooter
    g.save(); g.globalAlpha = k;
    R(g, 0, oy + sh - 1, W, 2, '#1b2a3a'); for (var d = 0; d < W; d += 18) R(g, (d + Math.round(ct * 6)) % W, oy + sh + 3, 8, 1, '#3b5570');
    g.save(); g.translate(0, Math.round((1 - k) * 14)); drawScooter(g, ox, oy, sc, t); g.restore();
    g.restore();
    // typed text, centred below
    var str = T().rideText, n = clamp(Math.floor((ct - 1.4) / 0.16), 0, str.length), shown = str.slice(0, n);
    var tw = px.textWidth(str, txtS), tx = Math.round((W - tw) / 2), ty = oy + sh + 16;
    if (n > 0) px.text(g, shown, tx, ty, P.cream, txtS, { shadow: 'rgba(0,0,0,.7)' });
    if (n < str.length || (Math.floor(t * 2) & 1)) R(g, tx + px.textWidth(shown, txtS) + 2, ty, txtS * 2, tH, P.gold);
    st.cardBottom = ty + tH;
    drawStripThumb(g, W, H, ox, sw, oy, k, sh);
  }

  /* ---------- scene ---------- */
  function setPhase(ph) { st.phase = ph; st.t = 0; DNY.Game.refreshSceneHotspots(); }
  function newItems() {
    var r = px.rng(4), a = [];
    for (var i = 0; i < 16; i++) a.push({ side: i & 1 ? 1 : -1, z0: 2 + i * 2.4, o: r() * 2.2, k: i % 4 === 0 ? 'lamp' : 'tree', v: r() < 0.5 ? 0 : 1, z: 0 });
    return a;
  }

  var scene = {
    id: 'finale', cine: true, hud: false, audio: 'rooftop',
    enter: function (G) {
      glints = new FX.Glints(); snow = null; confetti = []; smoke = []; stars = []; var r = px.rng(6); for (var i = 0; i < 40; i++) stars.push([r(), r()]);
      st = { phase: 'ring', t: 0, again: false, road: 0, items: newItems(), dist: 0, cardBottom: 0 };
      Save.flag('finale_done', true);
      DNY.Audio.sfx('ring');
    },
    exit: function () {},
    layout: function () {},
    hotspots: function (G, W, H) {
      var g = geo(W, H), out = [];
      if (st.phase === 'ring') {
        var by = g.sy + g.sh - 38, gap = Math.round(g.sw * 0.22);
        out.push({ id: 'answer', label: T().answer, aria: 'Answer the video call', x: g.cx + gap - 14, y: by - 14, w: 28, h: 28, pad: 4, onActivate: function () { answer(G); } });
        out.push({ id: 'decline', label: T().decline, aria: 'Decline the call', x: g.cx - gap - 14, y: by - 14, w: 28, h: 28, pad: 4, onActivate: function () { DNY.Audio.sfx('nope'); st.t = 0; st.again = true; DNY.Audio.sfx('ring'); } });
      } else if (st.phase === 'call') {
        out.push({ id: 'end-call', label: T().endCall, aria: 'End the call', hint: st.t > 3, x: g.cx - 13, y: g.cy - 13, w: 26, h: 26, pad: 4, onActivate: function () { endCall(G); } });
      } else if (st.phase === 'card' && st.t > 3.6) {
        var has = DNY.Booth && DNY.Booth.hasStrip(), nb = has ? 3 : 2, gp = 4, bw = Math.min(96, Math.floor((W - 16 - gp * (nb - 1)) / nb)), bh = 24, by2 = Math.min(H - bh - 10, Math.round(st.cardBottom + 18));
        var x0 = Math.round((W - (bw * nb + gp * (nb - 1))) / 2), labs = [['again', T().again, 'Watch the ending again', function () { restart(G); }], ['map', T().map, 'Open the map', function () { DNY.Nav.open(); }]];
        if (has) labs.push(['photos', T().photos, 'View and save your photo strip', function () { DNY.Booth.view(); }]);
        labs.forEach(function (l, i) { out.push({ id: l[0], label: l[1], buttonLines: [l[1]], visibleButton: true, aria: l[2], x: x0 + i * (bw + gp), y: by2, w: bw, h: bh, pad: 0, onActivate: l[3] }); });
      }
      return out;
    },
    update: function (dt, t, G) {
      if (st.mp !== st.phase) { st.mp = st.phase; DNY.Audio.setStage('finale.' + st.phase); }   // music cue per stage
      st.t += dt; glints.update(dt);
      if (st.phase === 'ring' && st.t >= DUR.ring) answer(G);
      else if (st.phase === 'cake') {
        if (Math.abs(st.t - 4.6) < dt) { DNY.Audio.sfx('whoosh'); glints.burst(G.W / 2, G.H * 0.5, 14, P.goldPale, 0.8); }
        if (Math.abs(st.t - 7.2) < dt) DNY.Audio.sfx('crack');
        if (Math.abs(st.t - 8) < dt) { DNY.Audio.sfx('reveal'); glints.burst(G.W / 2, G.H * 0.2, 24, P.pink, 1.3); }
        confetti.forEach(function (c) { c.y += c.vy * dt; c.x += c.vx * dt; });
        confetti = confetti.filter(function (c) { return c.y < G.H + 6; });
        if (st.t >= DUR.cake) { confetti = []; setPhase('ride'); DNY.Audio.sfx('whoosh'); }
      } else if (st.phase === 'ride') {
        var sp = lerp(0.55, 1.5, ease(st.t / 6)); st.road += dt * sp * 9; st.dist += dt * sp * 9;
        st.items.forEach(function (it) { var z = it.z0 - st.dist * 0.18; z = ((z % 40) + 40) % 40; it.z = z + 1; });
        if (st.t >= DUR.ride) { setPhase('black'); DNY.Audio.sfx('shake'); }
      } else if (st.phase === 'black') {
        if (st.t >= DUR.black) { setPhase('card'); DNY.Audio.sfx('chime'); G.setHud(true); }
      } else if (st.phase === 'card') {
        if (st.t > 3.6 && !st.btns) { st.btns = true; G.refreshSceneHotspots(); }
      }
    },
    draw: function (g, t, dt, G) {
      var W = G.W, H = G.H, ph = st.phase, G2 = geo(W, H);
      R(g, 0, 0, W, H, '#000');
      if (ph === 'ring' || ph === 'call') {
        px.ditherGradient(g, 0, 0, W, H, '#05090f', '#0e1a29', 8);
        for (var i = 0; i < 24; i++) { g.save(); g.globalAlpha = 0.15; PX(g, (i * 47 + Math.floor(t * 2) * (i % 3 + 1)) % W, (i * 29 + 11) % H, i % 2 ? '#9DB9AA' : P.goldPale); g.restore(); }
        if (ph === 'ring') drawRing(g, G2, st.t, 1); else drawCall(g, G2, t, st.t);
      } else if (ph === 'cake') {
        drawCake(g, W, H, st.t);
        var a = Math.max(1 - ease(st.t / 0.8), ease((st.t - (DUR.cake - 0.8)) / 0.8)); if (a > 0) { g.save(); g.globalAlpha = a; R(g, 0, 0, W, H, '#000'); g.restore(); }
      } else if (ph === 'ride') {
        drawRide(g, W, H, st.t);
        var a2 = 1 - ease(st.t / 0.6); if (a2 > 0) { g.save(); g.globalAlpha = a2; R(g, 0, 0, W, H, '#000'); g.restore(); }
      } else if (ph === 'card') {
        drawCard(g, W, H, t, st.t);
        var a3 = 1 - ease(st.t / 0.4); if (a3 > 0) { g.save(); g.globalAlpha = a3; R(g, 0, 0, W, H, '#000'); g.restore(); }
      }
      g.drawImage(FX.vignette(W, H, 0.9), 0, 0);
    }
  };

  function answer(G) { if (st.phase !== 'ring') return; DNY.Audio.sfx('pickup'); setPhase('call'); }
  function endCall(G) {
    if (st.phase !== 'call') return;
    DNY.Audio.sfx('click'); DNY.Audio.sfx('pop'); setPhase('cake'); confetti = [];
  }
  function restart(G) { G.setHud(false); scene.enter(G); G.refreshSceneHotspots(); }

  scene.jump = function (ph) { if (st) { st.phase = ph; st.t = 0; DNY.Game.refreshSceneHotspots(); } };
  DNY.Finale = scene;
  DNY.Game.register(scene);
})(window.DNY = window.DNY || {});
