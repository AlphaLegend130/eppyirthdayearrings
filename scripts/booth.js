/* ============================================================
   booth.js — the photobooth: live camera, Snapchat style filters
   (stickers, face-anchored props, warps, glitch, halftone, pixelation),
   a four-shot countdown, a photo strip, download, and storage for the
   finale. Everything is processed on this device; nothing is uploaded.
   ============================================================ */
(function (DNY) {
  'use strict';
  var px = DNY.px, P = DNY.P, R = px.R, PX = px.PX, UI = DNY.UI, Save = DNY.Save;
  var Booth = DNY.Booth = {};
  var KEY = 'dny.photostrip.v1';
  var LW = 160, LH = 120;                       // sticker layer grid (chunky pixel art over the photo)
  var INK = '#1b1418';

  /* ---------- stored strip ---------- */
  Booth.getStrip = function () { try { return localStorage.getItem(KEY) || ''; } catch (e) { return ''; } };
  Booth.hasStrip = function () { return !!Booth.getStrip(); };
  Booth.saveStrip = function (url) { try { localStorage.setItem(KEY, url); Save.flag('photobooth_done', true); return true; } catch (e) { return false; } };
  Booth.download = function (url, name) {
    var a = document.createElement('a'); a.href = url; a.download = name || 'photobooth-strip.png'; document.body.appendChild(a); a.click(); a.remove();
  };

  /* ---------- helpers ---------- */
  function mk(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function lum(r, g, b) { return 0.299 * r + 0.587 * g + 0.114 * b; }
  var PAL = ['#1b1418', '#2a2433', '#3b4a6b', '#6f8fb8', '#cfe3f0', '#f0e8d8', '#e9c77d', '#d98a3a', '#b3263e', '#e8a2b7', '#713545', '#35574a', '#6cae82', '#4a2f22', '#c9a37a', '#ffffff'];
  var PALRGB = PAL.map(function (h) { return [parseInt(h.substr(1, 2), 16), parseInt(h.substr(3, 2), 16), parseInt(h.substr(5, 2), 16)]; });
  function nearest(r, g, b) { var bi = 0, bd = 1e9; for (var i = 0; i < PALRGB.length; i++) { var p = PALRGB[i], d = (p[0] - r) * (p[0] - r) * 0.9 + (p[1] - g) * (p[1] - g) * 1.2 + (p[2] - b) * (p[2] - b) * 0.8; if (d < bd) { bd = d; bi = i; } } return PALRGB[bi]; }

  var heart = [' kk kk ', 'kRRkRRk', 'kRRRRRk', ' kRRRk ', '  kRk  ', '   k   '];
  function drawHeart(g, x, y, col) { for (var j = 0; j < heart.length; j++) for (var i = 0; i < heart[j].length; i++) { var c = heart[j][i]; if (c === ' ') continue; PX(g, x + i, y + j, c === 'k' ? INK : col); } }

  /* ---------- face anchor ---------- */
  var face = { cx: 80, cy: 58, w: 50, h: 62, live: false };
  var detector = null, detBusy = false, detT = 0;
  var MP = { state: 'idle', det: null };
  var MP_JS = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs';
  var MP_WASM = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm';
  var MP_MODEL = 'https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite';
  // face tracking model: loaded once, in the background, only when the booth opens
  function loadMP() {
    if (MP.state !== 'idle') return; MP.state = 'loading';
    var imp; try { imp = new Function('u', 'return import(u)'); } catch (e) { MP.state = 'failed'; return; }
    function make(m, fs, delegate) { return m.FaceDetector.createFromOptions(fs, { baseOptions: { modelAssetPath: MP_MODEL, delegate: delegate }, runningMode: 'VIDEO', minDetectionConfidence: 0.35 }); }
    imp(MP_JS).then(function (m) {
      return m.FilesetResolver.forVisionTasks(MP_WASM).then(function (fs) { return make(m, fs, 'GPU').catch(function () { return make(m, fs, 'CPU'); }); });
    }).then(function (d) { MP.det = d; MP.state = 'ready'; }, function () { MP.state = 'failed'; });
  }
  function setFace(video, bx, by, bw, bh) {
    // the preview is the video drawn "cover" cropped to 4:3 and mirrored; convert to the 160x120 sticker grid
    var vw = video.videoWidth, vh = video.videoHeight, sc = Math.max(LW / vw, LH / vh), ox = (LW - vw * sc) / 2, oy = (LH - vh * sc) / 2;
    var nx = LW - ((bx + bw / 2) * sc + ox), ny = (by + bh / 2) * sc + oy, nw = bw * sc * 1.0, nh = bh * sc * 1.15;
    var k = face.live ? 0.55 : 1;
    face.cx += (nx - face.cx) * k; face.cy += (ny - face.cy + nh * 0.04) * k; face.w += (nw - face.w) * k; face.h += (nh - face.h) * k; face.live = true;
  }
  function trackFace(video, t) {
    if (!video.videoWidth || video.readyState < 2) return;
    if (detector === null && 'FaceDetector' in window) { try { detector = new window.FaceDetector({ fastMode: true, maxDetectedFaces: 1 }); } catch (e) { detector = false; } }
    if (detector) {
      if (detBusy || t - detT < 0.1) return; detBusy = true; detT = t;
      detector.detect(video).then(function (fs) { detBusy = false; if (!fs.length) { face.live = false; return; } var b = fs[0].boundingBox; setFace(video, b.x, b.y, b.width, b.height); }, function () { detBusy = false; detector = false; });
      return;
    }
    if (MP.state === 'idle') loadMP();
    if (MP.state !== 'ready' || t - detT < 0.04) return; detT = t;
    try {
      var r = MP.det.detectForVideo(video, performance.now());
      if (r && r.detections && r.detections.length) { var b2 = r.detections[0].boundingBox; setFace(video, b2.originX, b2.originY, b2.width, b2.height); } else face.live = false;
    } catch (e) { MP.state = 'failed'; }
  }
  Booth.preload = loadMP;

  /* ---------- video to canvas (mirrored, cover) ---------- */
  function drawVideo(ctx, src, W, H) {
    var vw = src.videoWidth || src.width, vh = src.videoHeight || src.height;
    if (!vw || !vh) { ctx.fillStyle = '#1b1418'; ctx.fillRect(0, 0, W, H); return; }
    var sc = Math.max(W / vw, H / vh), dw = vw * sc, dh = vh * sc;
    ctx.save(); ctx.translate(W, 0); ctx.scale(-1, 1); ctx.drawImage(src, (W - dw) / 2, (H - dh) / 2, dw, dh); ctx.restore();
  }
  function pixels(ctx, W, H, fn) { var id = ctx.getImageData(0, 0, W, H), d = id.data; fn(d, W, H); ctx.putImageData(id, 0, 0); }
  function vignette(ctx, W, H, a) { var g = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.85); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,' + a + ')'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
  // run sticker art on the 160x120 grid
  function layer(ctx, W, H, fn) { ctx.save(); ctx.scale(W / LW, H / LH); ctx.imageSmoothingEnabled = false; fn(ctx); ctx.restore(); }

  /* ---------- particles shared by filters ---------- */
  function fall(g, t, n, cols, size, speed, seed) {
    var r = px.rng(seed || 3);
    for (var i = 0; i < n; i++) {
      var x = r() * LW, y0 = r() * LH, v = (0.6 + r() * 0.8) * speed, yy = ((y0 + t * v) % (LH + 8)) - 4, xx = x + Math.sin(t * 1.4 + i) * 3;
      g.fillStyle = cols[i % cols.length]; g.fillRect(Math.round(xx), Math.round(yy), size, size);
    }
  }

  /* ---------- the filters ---------- */
  var FILTERS = [];
  function F(id, name, tag, fx) { FILTERS.push({ id: id, name: name, tag: tag, fx: fx }); }

  F('classic', 'CLASSIC', 'B&W', function (ctx, W, H, t, src) {
    drawVideo(ctx, src, W, H);
    pixels(ctx, W, H, function (d) { for (var i = 0; i < d.length; i += 4) { var l = lum(d[i], d[i + 1], d[i + 2]); l = (l - 128) * 1.25 + 135 + (Math.random() - 0.5) * 22; d[i] = d[i + 1] = d[i + 2] = Math.max(0, Math.min(255, l)); } });
    vignette(ctx, W, H, 0.55);
  });

  F('pixel', 'PIXEL', '16 COL', function (ctx, W, H, t, src) {
    var sw = 80, sh = 60, tiny = mk(sw, sh), tg = tiny.getContext('2d');
    drawVideo(tg, src, sw, sh);
    var id = tg.getImageData(0, 0, sw, sh), d = id.data;
    for (var y = 0; y < sh; y++) for (var x = 0; x < sw; x++) {
      var i = (y * sw + x) * 4, bias = ((x + y) & 1) ? 10 : -10, c = nearest(Math.max(0, Math.min(255, d[i] + bias)), Math.max(0, Math.min(255, d[i + 1] + bias)), Math.max(0, Math.min(255, d[i + 2] + bias)));
      d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2];
    }
    tg.putImageData(id, 0, 0); ctx.imageSmoothingEnabled = false; ctx.drawImage(tiny, 0, 0, W, H);
  });

  F('puppy', 'PUPPY', 'EARS', function (ctx, W, H, t, src) {
    drawVideo(ctx, src, W, H);
    layer(ctx, W, H, function (g) {
      var f = face, wig = Math.sin(t * 6) * 1.2, ey = f.cy - f.h * 0.28;
      [[-1, 0], [1, 1]].forEach(function (s) {
        var ex = f.cx + s[0] * f.w * 0.52, sw = s[0] * wig;
        px.ellipse(g, ex + sw, ey + 9, 9, 15, INK); px.ellipse(g, ex + sw, ey + 9, 8, 14, '#7a4a2e'); px.ellipse(g, ex + sw - s[0] * 2, ey + 8, 4, 9, '#c98a5a'); px.ellipse(g, ex + sw + s[0] * 3, ey + 4, 2, 5, '#9a6238');
      });
      var ny = f.cy + f.h * 0.08;
      R(g, f.cx - 5, ny - 1, 10, 7, INK); R(g, f.cx - 4, ny, 8, 5, '#2b2024'); R(g, f.cx - 3, ny + 1, 3, 1, '#7a6a78');
      var th = 6 + Math.round(Math.sin(t * 8) * 1.2); R(g, f.cx - 3, ny + 10, 7, th, INK); R(g, f.cx - 2, ny + 10, 5, th - 1, '#e8708c'); R(g, f.cx, ny + 10, 1, th - 2, '#b3405c');
      for (var i = 0; i < 3; i++) { PX(g, f.cx - 9 - i, ny + 7 + i, INK); PX(g, f.cx + 9 + i, ny + 7 + i, INK); }
    });
  });

  F('cat', 'KITTY', 'WHISKERS', function (ctx, W, H, t, src) {
    drawVideo(ctx, src, W, H);
    layer(ctx, W, H, function (g) {
      var f = face, top = f.cy - f.h * 0.46;
      [-1, 1].forEach(function (s) {
        var ex = f.cx + s * f.w * 0.36;
        for (var j = 0; j < 14; j++) { var w = Math.round((14 - j) * 0.7); R(g, ex - s * 0 - w + (s > 0 ? 0 : 0), top - 14 + j, w * 2, 1, INK); }
        for (j = 1; j < 13; j++) { var w2 = Math.round((13 - j) * 0.55); R(g, ex - w2, top - 13 + j, w2 * 2, 1, j > 4 ? '#e8a2b7' : '#3a2f3a'); }
      });
      var ny = f.cy + f.h * 0.06; R(g, f.cx - 3, ny, 7, 5, INK); R(g, f.cx - 2, ny + 1, 5, 3, '#e8708c'); PX(g, f.cx - 1, ny + 1, '#fff');
      [[-1, -3], [-1, 0], [-1, 3], [1, -3], [1, 0], [1, 3]].forEach(function (w) { for (var i = 0; i < 20; i++) PX(g, Math.round(f.cx + w[0] * (7 + i)), Math.round(ny + 3 + w[1] * (i / 5)), INK); });
    });
  });

  F('flowers', 'BLOOM', 'CROWN', function (ctx, W, H, t, src) {
    drawVideo(ctx, src, W, H);
    pixels(ctx, W, H, function (d) { for (var i = 0; i < d.length; i += 4) { d[i] = Math.min(255, d[i] * 1.05 + 8); d[i + 2] = Math.min(255, d[i + 2] * 1.04 + 6); } });
    layer(ctx, W, H, function (g) {
      var f = face, n = 9, types = ['peony', 'carnP', 'carnW', 'peony', 'carnP'], A = DNY.Ascii;
      for (var i = 0; i < n; i++) {
        var a = Math.PI * (1.08 + 0.84 * i / (n - 1)), rx = f.w * 0.62, ry = f.h * 0.5, x = f.cx + Math.cos(a) * rx, y = f.cy - f.h * 0.1 + Math.sin(a) * ry + Math.sin(t * 2 + i) * 0.6;
        if (i % 2 === 0 && A && A.drawLeaf) A.drawLeaf({ g: g }.g, x, y, a + Math.PI / 2 + 0.3, 8, 2.4, 1);
      }
      for (i = 0; i < n; i++) {
        var a2 = Math.PI * (1.08 + 0.84 * i / (n - 1)), x2 = f.cx + Math.cos(a2) * f.w * 0.62, y2 = f.cy - f.h * 0.1 + Math.sin(a2) * f.h * 0.5 + Math.sin(t * 2 + i) * 0.6;
        var sp = A.headSprite(types[i % types.length], 5 + i, i % 2 ? 4 : 5.5, 1);
        g.drawImage(sp, Math.round(x2 - sp.width / 2), Math.round(y2 - sp.height / 2));
      }
      fall(g, t, 14, ['#f2a3b0', '#fde6ec', '#e9c77d'], 1, 6, 11);
    });
  });

  F('shades', 'COOL', 'SHADES', function (ctx, W, H, t, src) {
    drawVideo(ctx, src, W, H);
    pixels(ctx, W, H, function (d) { for (var i = 0; i < d.length; i += 4) { d[i] = Math.min(255, (d[i] - 128) * 1.15 + 140); d[i + 1] = Math.min(255, (d[i + 1] - 128) * 1.1 + 128); d[i + 2] = Math.min(255, (d[i + 2] - 128) * 1.05 + 120); } });
    layer(ctx, W, H, function (g) {
      var f = face, y = Math.round(f.cy - f.h * 0.1), lw = Math.round(f.w * 0.36), lh = 12, gap = 6;
      [-1, 1].forEach(function (s) {
        var x = Math.round(f.cx + s * (lw / 2 + gap / 2) - lw / 2);
        R(g, x - 1, y - 1, lw + 2, lh + 2, INK); R(g, x, y, lw, lh, '#0c0a10'); R(g, x + 2, y + 2, lw - 4, 2, '#3a2f5a'); R(g, x + 3, y + 1, 2, 2, '#fff'); R(g, x + 6, y + 3, 1, 1, '#fff');
        R(g, x + 1, y + lh - 3, lw - 2, 2, '#1d1a2a');
      });
      R(g, f.cx - gap / 2, y + 2, gap, 3, INK); R(g, Math.round(f.cx - lw - gap / 2 - 6), y + 2, 6, 2, INK); R(g, Math.round(f.cx + lw + gap / 2), y + 2, 6, 2, INK);
      var gl = ((t * 40) % 120) - 20; if (gl < lw * 2) { g.save(); g.globalAlpha = 0.6; R(g, Math.round(f.cx - lw - 3 + gl), y + 1, 2, lh - 2, '#fff'); g.restore(); }
      fall(g, t, 22, ['#e9c77d', '#e8a2b7', '#6f8fb8', '#f0e8d8', '#b3263e'], 2, 14, 21);
    });
  });

  F('glitch', 'VHS', 'GLITCH', function (ctx, W, H, t, src) {
    drawVideo(ctx, src, W, H);
    var id = ctx.getImageData(0, 0, W, H), d = id.data, o = new Uint8ClampedArray(d), sh = Math.max(2, Math.round(W / 70));
    var seed = Math.floor(t * 9);
    for (var y = 0; y < H; y++) {
      var band = Math.sin(y * 0.09 + seed * 3.1) > 0.93 ? Math.round(Math.sin(seed + y) * W * 0.05) : 0;
      for (var x = 0; x < W; x++) {
        var i = (y * W + x) * 4, xr = Math.min(W - 1, Math.max(0, x - sh + band)), xb = Math.min(W - 1, Math.max(0, x + sh + band)), xg = Math.min(W - 1, Math.max(0, x + band));
        d[i] = o[(y * W + xr) * 4]; d[i + 1] = o[(y * W + xg) * 4 + 1]; d[i + 2] = o[(y * W + xb) * 4 + 2];
        if (y % 3 === 0) { d[i] *= 0.82; d[i + 1] *= 0.82; d[i + 2] *= 0.82; }
      }
    }
    ctx.putImageData(id, 0, 0);
    layer(ctx, W, H, function (g) {
      if (Math.floor(t * 2) % 2 === 0) { px.circle(g, 12, 10, 3, '#e03a4a'); } px.text(g, 'REC', 18, 7, '#fff', 1);
      px.text(g, 'PLAY >', 8, LH - 12, '#fff', 1); px.text(g, DNY.data.birthday.dateShort, LW - 8, LH - 12, '#fff', 1, { align: 'right' });
    });
  });

  F('comic', 'COMIC', 'HALFTONE', function (ctx, W, H, t, src) {
    var sw = 64, sh = 48, tiny = mk(sw, sh), tg = tiny.getContext('2d');
    drawVideo(tg, src, sw, sh);
    var d = tg.getImageData(0, 0, sw, sh).data;
    ctx.fillStyle = '#f6efdc'; ctx.fillRect(0, 0, W, H);
    var cw = W / sw, ch = H / sh;
    for (var y = 0; y < sh; y++) for (var x = 0; x < sw; x++) {
      var i = (y * sw + x) * 4, l = lum(d[i], d[i + 1], d[i + 2]) / 255, r = (1 - l) * cw * 0.78;
      ctx.fillStyle = l > 0.55 ? 'rgba(179,38,62,0.9)' : '#1b1418'; if (l > 0.55) r = (1 - l) * cw * 1.4;
      if (r > 0.3) { ctx.beginPath(); ctx.arc((x + 0.5) * cw, (y + 0.5) * ch, r, 0, 6.283); ctx.fill(); }
    }
    layer(ctx, W, H, function (g) {
      var bx = LW - 46, by = 8, s = 1 + Math.sin(t * 7) * 0.04;
      g.save(); g.translate(bx + 18, by + 12); g.scale(s, s); g.translate(-(bx + 18), -(by + 12));
      for (var i = 0; i < 12; i++) { var a = i / 12 * 6.283, r1 = i % 2 ? 14 : 20; R(g, Math.round(bx + 18 + Math.cos(a) * r1) - 1, Math.round(by + 12 + Math.sin(a) * r1 * 0.7) - 1, 3, 3, INK); }
      px.ellipse(g, bx + 18, by + 12, 17, 11, INK); px.ellipse(g, bx + 18, by + 12, 15, 9, '#ffd84a'); px.text(g, 'POW!', bx + 18, by + 8, '#b3263e', 1, { align: 'center' }); g.restore();
    });
  });

  F('funhouse', 'FUNHOUSE', 'WARP', function (ctx, W, H, t, src) {
    drawVideo(ctx, src, W, H);
    var id = ctx.getImageData(0, 0, W, H), o = new Uint8ClampedArray(id.data), d = id.data;
    var cx = (face.cx / LW) * W, cy = (face.cy / LH) * H, Rr = H * 0.46, k = 0.55 + 0.08 * Math.sin(t * 2);
    for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) {
      var dx = x - cx, dy = y - cy, r = Math.sqrt(dx * dx + dy * dy), sx = x, sy = y;
      if (r < Rr) { var f = k + (1 - k) * Math.pow(r / Rr, 2); sx = cx + dx * f; sy = cy + dy * f; }
      sx += Math.sin(y * 0.05 + t * 3) * W * 0.004;
      var ix = Math.max(0, Math.min(W - 1, Math.round(sx))), iy = Math.max(0, Math.min(H - 1, Math.round(sy))), a = (iy * W + ix) * 4, b = (y * W + x) * 4;
      d[b] = o[a]; d[b + 1] = o[a + 1]; d[b + 2] = o[a + 2];
    }
    ctx.putImageData(id, 0, 0);
    layer(ctx, W, H, function (g) { for (var i = 0; i < 5; i++) { var x = 10 + i * 34, y = 8 + Math.sin(t * 3 + i) * 3; PX(g, x, y, '#fff'); PX(g, x - 1, y, '#e9c77d'); PX(g, x + 1, y, '#e9c77d'); PX(g, x, y - 1, '#e9c77d'); PX(g, x, y + 1, '#e9c77d'); } });
  });

  F('party', 'PARTY', 'HAT', function (ctx, W, H, t, src) {
    drawVideo(ctx, src, W, H);
    layer(ctx, W, H, function (g) {
      var f = face, bx = Math.round(f.cx + f.w * 0.1), top = Math.round(f.cy - f.h * 0.46), hh = 34, hw = 13;
      for (var j = 0; j < hh; j++) { var w = Math.round(hw * (j / hh)) + 1, x0 = Math.round(bx - w + Math.sin(t * 3) * (1 - j / hh) * 0.8); R(g, x0 - 1, top - hh + j + 6, w * 2 + 2, 1, INK); R(g, x0, top - hh + j + 6, w * 2, 1, (Math.floor((j + 5) / 5) & 1) ? '#e8a2b7' : '#e9c77d'); }
      R(g, bx - hw - 2, top + 5, hw * 2 + 4, 3, INK); R(g, bx - hw - 1, top + 5, hw * 2 + 2, 2, '#b3263e');
      px.circle(g, bx, top - hh + 5, 4, INK); px.circle(g, bx, top - hh + 5, 3, '#fff'); PX(g, bx - 1, top - hh + 4, '#cfe3f0');
      [[10, 90, '#e8a2b7'], [LW - 12, 84, '#e9c77d'], [24, 100, '#6f8fb8']].forEach(function (b, i) { var y = b[1] + Math.sin(t * 2 + i) * 2; R(g, b[0], y + 14, 1, 22, INK); px.ellipse(g, b[0], y, 7, 9, INK); px.ellipse(g, b[0], y, 6, 8, b[2]); R(g, b[0] - 3, y - 4, 2, 3, '#fff'); });
      fall(g, t, 40, ['#e9c77d', '#e8a2b7', '#6f8fb8', '#b3263e', '#6cae82', '#fff'], 2, 18, 41);
      px.text(g, 'HAPPY BIRTHDAY', LW / 2, LH - 11, '#fff', 1, { align: 'center', shadow: '#b3263e' });
    });
  });

  F('snow', 'SNOWGLOBE', 'GLOW', function (ctx, W, H, t, src) {
    drawVideo(ctx, src, W, H);
    pixels(ctx, W, H, function (d) { for (var i = 0; i < d.length; i += 4) { d[i] = Math.min(255, d[i] * 1.06 + 12); d[i + 1] = Math.min(255, d[i + 1] * 1.0 + 4); d[i + 2] = Math.min(255, d[i + 2] * 0.94); } });
    var g2 = ctx.createRadialGradient(W / 2, H / 2, H * 0.28, W / 2, H / 2, H * 0.78); g2.addColorStop(0, 'rgba(255,230,180,0)'); g2.addColorStop(1, 'rgba(10,18,50,0.78)'); ctx.fillStyle = g2; ctx.fillRect(0, 0, W, H);
    layer(ctx, W, H, function (g) {
      var cols = ['#ffd98a', '#e8a2b7', '#f0e8d8', '#cfe3f0'];
      for (var i = 0; i < 17; i++) { var x = 4 + i * 9.5, y = 6 + Math.sin(i * 0.9) * 3 + (i & 1) * 2, on = Math.floor(t * 2 + i) & 1; R(g, Math.round(x), Math.round(y), 2, 2, cols[i % 4]); if (on) { g.save(); g.globalAlpha = 0.25; px.circle(g, Math.round(x) + 1, Math.round(y) + 1, 4, cols[i % 4]); g.restore(); } if (i) R(g, Math.round(x - 7), Math.round(6 + Math.sin((i - 1) * 0.9) * 3 + ((i - 1) & 1) * 2) + 1, 8, 1, '#3a2f3a'); }
      fall(g, t, 60, ['#fff', '#cfe3f0', '#fff'], 1, 9, 51); fall(g, t, 16, ['#fff'], 2, 14, 52);
      R(g, 0, LH - 8, LW, 8, '#f0e8d8'); for (i = 0; i < LW; i += 6) R(g, i, LH - 10 + (i % 4 === 0 ? 0 : 1), 4, 3, '#fff');
    });
  });

  F('hearts', 'BLUSH', 'HEARTS', function (ctx, W, H, t, src) {
    drawVideo(ctx, src, W, H);
    pixels(ctx, W, H, function (d) { for (var i = 0; i < d.length; i += 4) { d[i] = Math.min(255, d[i] * 1.06 + 14); d[i + 1] = Math.min(255, d[i + 1] * 1.0 + 6); d[i + 2] = Math.min(255, d[i + 2] * 1.02 + 10); } });
    layer(ctx, W, H, function (g) {
      var f = face;
      [-1, 1].forEach(function (s) { g.save(); g.globalAlpha = 0.45; px.ellipse(g, f.cx + s * f.w * 0.3, f.cy + f.h * 0.14, 9, 5, '#ff6f91'); g.restore(); for (var i = 0; i < 3; i++) R(g, Math.round(f.cx + s * f.w * 0.3 - 4 + i * 3), Math.round(f.cy + f.h * 0.14 - 1), 1, 3, '#d9446a'); });
      for (var i = 0; i < 9; i++) { var ph = (t * 0.35 + i * 0.37) % 1, x = 14 + ((i * 53) % 130) + Math.sin(t * 2 + i) * 4, y = LH - ph * (LH + 10); g.save(); g.globalAlpha = Math.min(1, ph * 6) * (1 - ph * 0.5); drawHeart(g, Math.round(x), Math.round(y), i % 2 ? '#ff6f91' : '#e8a2b7'); g.restore(); }
      [[20, 24], [LW - 24, 30], [30, 60]].forEach(function (p, i) { if (Math.floor(t * 3 + i) & 1) { PX(g, p[0], p[1], '#fff'); PX(g, p[0] - 1, p[1], '#fff'); PX(g, p[0] + 1, p[1], '#fff'); PX(g, p[0], p[1] - 1, '#fff'); PX(g, p[0], p[1] + 1, '#fff'); } });
    });
  });

  Booth.FILTERS = FILTERS;

  /* ---------- strip composer ---------- */
  var THEMES = {
    cream: { bg: '#f1e7cf', fg: '#3a2a22', frame: '#1b1418', acc: '#b3263e' },
    black: { bg: '#17131a', fg: '#f0e8d8', frame: '#f0e8d8', acc: '#e9c77d' },
    pink: { bg: '#f4c4d1', fg: '#5a1f35', frame: '#5a1f35', acc: '#b3263e' },
    blue: { bg: '#bcd3ea', fg: '#17304f', frame: '#17304f', acc: '#e9c77d' },
    mint: { bg: '#cfe8d6', fg: '#1f4a36', frame: '#1f4a36', acc: '#d9446a' },
    red: { bg: '#9b2335', fg: '#f6efdc', frame: '#f6efdc', acc: '#e9c77d' }
  };
  var FONTS = { mono: '"Courier New", monospace', serif: 'Georgia, "Times New Roman", serif', hand: '"Comic Sans MS", "Segoe Print", cursive' };
  var ICONS = {
    heart: ['.kk.kk.', 'kAAkAAk', 'kAAAAAk', '.kAAAk.', '..kAk..', '...k...'],
    star: ['...k...', '..kAk..', 'kkkAkkk', 'kAAAAAk', '.kAAAk.', '.kAkAk.', '.k...k.'],
    flower: ['..kkk..', '.kAAAk.', 'kAAYAAk', 'kAAAAAk', '.kAAAk.', '..kkk..', '...g...'],
    snow: ['...k...', 'k..k..k', '.k.k.k.', '..kkk..', 'kkkkkkk', '..kkk..', '.k.k.k.', 'k..k..k', '...k...'],
    none: null
  };
  var DEF = { title: '', sub: '', icon: 'heart', theme: 'cream', font: 'mono' };
  var CFGKEY = 'dny.boothcfg.v1';
  Booth.config = function () {
    var c = {}, k; for (k in DEF) c[k] = DEF[k];
    try { var o = JSON.parse(localStorage.getItem(CFGKEY) || '{}'); for (k in o) if (k in DEF) c[k] = o[k]; } catch (e) {}
    return c;
  };
  Booth.saveConfig = function (c) { try { localStorage.setItem(CFGKEY, JSON.stringify(c)); } catch (e) {} };
  Booth.ICON_NAMES = ['heart', 'star', 'flower', 'snow', 'none']; Booth.THEME_NAMES = Object.keys(THEMES); Booth.FONT_NAMES = Object.keys(FONTS);
  function iconCanvas(name, T) {
    var rows = ICONS[name]; if (!rows) return null;
    var c = mk(rows[0].length, rows.length), g = c.getContext('2d');
    for (var j = 0; j < rows.length; j++) for (var i = 0; i < rows[j].length; i++) { var ch = rows[j][i]; if (ch === '.') continue; g.fillStyle = ch === 'k' ? (name === 'snow' ? T.fg : INK) : ch === 'A' ? T.acc : ch === 'Y' ? '#ffd84a' : '#4b8068'; g.fillRect(i, j, 1, 1); }
    return c;
  }
  Booth.composeStrip = function (shots, cfg) {
    if (typeof cfg === 'string') cfg = { theme: cfg };
    cfg = cfg || {}; var D = Booth.config(); for (var kk in D) if (cfg[kk] == null) cfg[kk] = D[kk];
    var T = THEMES[cfg.theme] || THEMES.cream, fw = 480, fh = 360, pad = 22, n = shots.length, hasIcon = !!ICONS[cfg.icon];
    var title = (cfg.title || '').trim() || ((DNY.data.birthday.recipient || 'EARRINGS') + '  &  FRIENDS'), sub = (cfg.sub != null && cfg.sub !== '' ? cfg.sub : ('NEW YORK  ' + (DNY.data.birthday.dateShort || 'DEC 12')));
    var foot = 70 + (sub ? 40 : 0) + (hasIcon ? 56 : 0), W = fw + pad * 2, H = pad + n * (fh + pad) + foot, c = mk(W, H), g = c.getContext('2d');
    g.fillStyle = T.bg; g.fillRect(0, 0, W, H);
    var r = px.rng(7); g.fillStyle = 'rgba(0,0,0,.04)'; for (var i = 0; i < 1400; i++) g.fillRect(Math.floor(r() * W), Math.floor(r() * H), 2, 2);
    shots.forEach(function (s, k) { var y = pad + k * (fh + pad); g.fillStyle = T.frame; g.fillRect(pad - 4, y - 4, fw + 8, fh + 8); g.drawImage(s, pad, y, fw, fh); });
    var fy = pad + n * (fh + pad) + 4, ff = FONTS[cfg.font] || FONTS.mono;
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = T.fg;
    // fit the title inside the strip, shrinking long text rather than letting it leak out
    var fs = 40; do { g.font = 'bold ' + fs + 'px ' + ff; fs -= 2; } while (g.measureText(title).width > W - 56 && fs > 14);
    g.fillText(title, W / 2, fy + 32); var y2 = fy + 32 + 18 + fs / 2;
    if (sub) { var fs2 = 24; do { g.font = fs2 + 'px ' + ff; fs2 -= 2; } while (g.measureText(sub).width > W - 56 && fs2 > 10); g.fillText(sub, W / 2, fy + 78); y2 = fy + 78 + 30; }
    var ic = iconCanvas(cfg.icon, T);
    if (ic) { var sc = Math.max(2, Math.round(26 / ic.height)) * 1; g.imageSmoothingEnabled = false; var iw = ic.width * sc, ih = ic.height * sc, gap = 26, total = 5 * iw + 4 * gap; for (i = 0; i < 5; i++) g.drawImage(ic, Math.round(W / 2 - total / 2 + i * (iw + gap)), Math.round(y2 + 4), iw, ih); }
    return c;
  };

  /* ---------- the UI ---------- */
  var live = null;
  Booth.open = function (opts) {
    if (live) return; opts = opts || {};
    var root = document.createElement('div'); root.className = 'booth-root'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'Photobooth');
    document.body.appendChild(root);
    var S = { stream: null, video: document.createElement('video'), filter: 0, raf: 0, shots: [], phase: 'live', count: 0, flash: 0, theme: 'cream', stripCanvas: null, fallback: null, t0: performance.now(), busy: false };
    S.video.setAttribute('playsinline', ''); S.video.muted = true; S.video.autoplay = true;
    live = S;
    DNY.Audio.pushEvent('event.photobooth');

    function close() {
      cancelAnimationFrame(S.raf); if (S.stream) S.stream.getTracks().forEach(function (t) { t.stop(); });
      root.remove(); live = null; DNY.Audio.popEvent('event.photobooth'); if (opts.onClose) opts.onClose();
    }
    function el(tag, cls, parent, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; if (parent) parent.appendChild(e); return e; }

    var head = el('div', 'booth-head', root);
    el('div', 'booth-title', head, 'PHOTOBOOTH');
    var xb = el('button', 'booth-x', head, '✕'); xb.type = 'button'; xb.setAttribute('aria-label', 'Close the photobooth'); xb.onclick = close;
    var stage = el('div', 'booth-stage', root), curtain = el('div', 'booth-curtain', stage);
    var wrap = el('div', 'booth-screen', stage), cv = el('canvas', 'booth-cv', wrap); cv.width = 320; cv.height = 240;
    var ctx = cv.getContext('2d'), over = el('div', 'booth-over', wrap), guide = { style: {} };
    var msg = el('div', 'booth-msg', root, 'Starting the camera…');
    var chips = el('div', 'booth-chips', root);
    var tray = el('div', 'booth-tray', root);
    var bar = el('div', 'booth-bar', root);

    FILTERS.forEach(function (f, i) {
      var b = el('button', 'booth-chip', chips); b.type = 'button'; b.setAttribute('aria-label', f.name + ' filter');
      el('b', '', b, f.name); el('i', '', b, f.tag);
      b.onclick = function () { S.filter = i; DNY.Audio.sfx('click'); refreshChips(); };
    });
    function refreshChips() { var cs = chips.children; for (var i = 0; i < cs.length; i++) { cs[i].classList.toggle('on', i === S.filter); if (i === S.filter && cs[i].scrollIntoView) { try { chips.scrollTo({ left: cs[i].offsetLeft - chips.clientWidth / 2 + cs[i].clientWidth / 2, behavior: 'smooth' }); } catch (e) {} } } }
    refreshChips();

    var shutter = el('button', 'booth-shutter', bar); shutter.type = 'button'; shutter.setAttribute('aria-label', 'Take four photos'); el('span', '', shutter);
    var upl = el('label', 'booth-btn', bar, 'USE PHOTOS'); var fi = el('input', '', upl); fi.type = 'file'; fi.accept = 'image/*'; fi.multiple = true; fi.style.display = 'none';
    var prev = el('button', 'booth-btn', bar, '◀'), next = el('button', 'booth-btn', bar, '▶'); prev.type = next.type = 'button'; prev.setAttribute('aria-label', 'Previous filter'); next.setAttribute('aria-label', 'Next filter');
    prev.onclick = function () { S.filter = (S.filter + FILTERS.length - 1) % FILTERS.length; refreshChips(); };
    next.onclick = function () { S.filter = (S.filter + 1) % FILTERS.length; refreshChips(); };
    bar.insertBefore(prev, shutter); bar.appendChild(next); bar.appendChild(upl);

    /* camera */
    function startCam() {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { noCam('This browser has no camera access here.'); return; }
      navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 960 } }, audio: false }).then(function (st) {
        S.stream = st; S.video.srcObject = st; S.video.play().catch(function () {});
        updateTray();
      }, function (e) { noCam(e && e.name === 'NotAllowedError' ? 'Camera is blocked. Allow it in your browser settings, or use photos from your device.' : 'Could not start the camera. You can use photos from your device instead.'); });
    }
    function noCam(m) { msg.textContent = m; S.nocam = true; guide.style.display = 'none'; }

    fi.onchange = function () {
      var room = 4 - S.shots.length, files = Array.prototype.slice.call(fi.files || [], 0, room); fi.value = ''; if (!files.length) return;
      Promise.all(files.map(function (f) { return new Promise(function (res) { var im = new Image(); im.onload = function () { res(im); }; im.onerror = function () { res(null); }; im.src = URL.createObjectURL(f); }); })).then(function (ims) {
        ims.filter(Boolean).forEach(function (im) { var c = mk(480, 360); FILTERS[S.filter].fx(c.getContext('2d'), 480, 360, performance.now() / 1000, im); S.shots.push(c); });
        updateTray();
      });
    };

    function source() { if (S.video.videoWidth) return S.video; if (S.fallback) return S.fallback[0]; return null; }

    /* render loop */
    function loop(now) {
      S.raf = requestAnimationFrame(loop);
      var t = (now - S.t0) / 1000, src = source();
      if (S.phase === 'live' || S.phase === 'count') {
        if (src) { if (src === S.video) trackFace(S.video, t); FILTERS[S.filter].fx(ctx, 320, 240, t, src); }
        else { ctx.fillStyle = '#1b1418'; ctx.fillRect(0, 0, 320, 240); }
        if (S.flash > 0) { S.flash -= 0.06; ctx.fillStyle = 'rgba(255,255,255,' + Math.max(0, S.flash) + ')'; ctx.fillRect(0, 0, 320, 240); }
      }
    }
    S.raf = requestAnimationFrame(loop);

    /* one photo at a time, collected in the tray */
    function updateTray() {
      tray.innerHTML = '';
      for (var i = 0; i < 4; i++) {
        var slot = el('button', 'booth-slot' + (S.shots[i] ? ' full' : ''), tray); slot.type = 'button';
        if (S.shots[i]) {
          var im = el('img', '', slot); im.src = S.shots[i].toDataURL('image/jpeg', 0.6); im.alt = 'Photo ' + (i + 1);
          el('span', 'x', slot, '✕'); slot.setAttribute('aria-label', 'Remove photo ' + (i + 1) + ' and retake it');
          (function (k) { slot.onclick = function () { if (S.busy) return; S.shots.splice(k, 1); updateTray(); }; })(i);
        } else { el('span', 'n', slot, String(i + 1)); slot.disabled = true; slot.setAttribute('aria-label', 'Empty slot ' + (i + 1)); }
      }
      var full = S.shots.length >= 4;
      shutter.disabled = full; shutter.style.opacity = full ? 0.35 : 1; upl.style.opacity = full ? 0.35 : 1;
      mk2.style.display = S.shots.length ? '' : 'none'; mk2.textContent = full ? 'MAKE MY STRIP' : 'MAKE STRIP (' + S.shots.length + ')';
      mk2.className = 'booth-btn ' + (full ? 'pri' : 'gold');
      if (!S.busy) msg.textContent = full ? 'All four taken! Make your strip, or tap a photo to retake it.' : (S.shots.length ? 'PHOTO ' + (S.shots.length + 1) + ' OF 4. Change the look if you like.' : 'Pick a look, then press the red button.');
    }
    var mk2 = el('button', 'booth-btn gold', bar, 'MAKE STRIP'); mk2.type = 'button'; mk2.style.display = 'none';
    mk2.onclick = function () { if (S.busy || !S.shots.length) return; showResult(); };
    shutter.onclick = function () {
      if (S.phase !== 'live' || S.busy || S.shots.length >= 4) return;
      if (!source()) { msg.textContent = S.nocam ? 'No camera. Use USE PHOTOS to pick pictures from your device.' : 'Camera is still starting…'; return; }
      S.busy = true; S.phase = 'count'; var c = 3;
      (function tick() {
        over.textContent = c > 0 ? String(c) : ''; over.className = 'booth-over show'; msg.textContent = 'PHOTO ' + (S.shots.length + 1) + ' OF 4';
        if (c > 0) { DNY.Audio.sfx('tick'); c--; setTimeout(tick, 800); return; }
        DNY.Audio.sfx('card'); S.flash = 1;
        var big = mk(480, 360), src = source(); if (src) FILTERS[S.filter].fx(big.getContext('2d'), 480, 360, (performance.now() - S.t0) / 1000, src);
        S.shots.push(big); over.className = 'booth-over';
        setTimeout(function () { S.busy = false; S.phase = 'live'; updateTray(); }, 500);
      })();
    };

    /* result screen */
    function showResult() {
      S.phase = 'result'; guide.style.display = 'none'; chips.style.display = 'none'; tray.style.display = 'none'; bar.innerHTML = ''; over.className = 'booth-over';
      msg.textContent = 'Your photo strip!';
      wrap.style.display = 'none'; curtain.style.display = 'none';
      var holder = el('div', 'booth-strip', stage), img = el('img', '', holder);
      var cfg = Booth.config(); S.cfg = cfg;
      function compose() { S.stripCanvas = Booth.composeStrip(S.shots, cfg); img.src = S.stripCanvas.toDataURL('image/png'); img.alt = 'Your photo strip'; Booth.saveConfig(cfg); }
      compose();
      var row = el('div', 'booth-custom', root); root.insertBefore(row, bar);
      function field(label, key, ph, max) {
        var w = el('label', 'booth-field', row); el('span', '', w, label); var inp = el('input', '', w); inp.type = 'text'; inp.maxLength = max; inp.placeholder = ph; inp.value = cfg[key] || '';
        inp.oninput = function () { cfg[key] = inp.value; compose(); }; return inp;
      }
      field('TITLE', 'title', (DNY.data.birthday.recipient || 'EARRINGS') + ' & FRIENDS', 28); field('LINE 2', 'sub', 'NEW YORK ' + (DNY.data.birthday.dateShort || 'DEC 12'), 32);
      function group(label, key, names, mk1) {
        var g1 = el('div', 'booth-group', row); el('span', 'lab', g1, label); var box = el('div', 'opts', g1), bs = [];
        names.forEach(function (nm) { var b = mk1(box, nm); b.type = 'button'; bs.push(b); b.onclick = function () { cfg[key] = nm; refresh(); compose(); }; (b._nm = nm); });
        function refresh() { bs.forEach(function (b) { b.classList.toggle('on', cfg[key] === b._nm); b.setAttribute('aria-pressed', cfg[key] === b._nm); }); } refresh();
      }
      group('COLOUR', 'theme', Booth.THEME_NAMES, function (box, nm) { var b = el('button', 'booth-theme t-' + nm, box); b.setAttribute('aria-label', nm + ' strip'); return b; });
      group('ICONS', 'icon', Booth.ICON_NAMES, function (box, nm) { var b = el('button', 'booth-opt', box, nm === 'none' ? 'NONE' : nm.toUpperCase()); b.setAttribute('aria-label', nm + ' icons'); return b; });
      group('FONT', 'font', Booth.FONT_NAMES, function (box, nm) { var b = el('button', 'booth-opt f-' + nm, box, nm === 'mono' ? 'TYPE' : nm === 'serif' ? 'SERIF' : 'HAND'); b.setAttribute('aria-label', nm + ' font'); return b; });
      var dl = el('button', 'booth-btn gold', bar, 'SAVE TO DEVICE'), again = el('button', 'booth-btn', bar, 'RETAKE'), done = el('button', 'booth-btn pri', bar, 'DONE');
      dl.type = again.type = done.type = 'button';
      dl.onclick = function () { Booth.download(S.stripCanvas.toDataURL('image/png'), 'photobooth-strip.png'); };
      again.onclick = function () { holder.remove(); row.remove(); wrap.style.display = ''; curtain.style.display = ''; chips.style.display = ''; bar.innerHTML = ''; S.phase = 'live'; S.shots = []; tray.style.display = ''; bar.appendChild(prev); bar.appendChild(shutter); bar.appendChild(next); bar.appendChild(upl); bar.appendChild(mk2); updateTray(); };
      done.onclick = function () {
        var url = S.stripCanvas.toDataURL('image/jpeg', 0.86);
        if (!Booth.saveStrip(url)) { msg.textContent = 'Could not store it on this device. Use SAVE TO DEVICE, then continue.'; return; }
        DNY.Audio.sfx('chime'); close();
      };
    }
    updateTray(); loadMP(); startCam();
    return { close: close };
  };

  /* viewer for an existing strip (used by the finale) */
  Booth.view = function () {
    var url = Booth.getStrip(); if (!url) return;
    UI.modal({
      label: 'Your photo strip', dark: true,
      build: function (api) {
        var c = UI.el('div', 'center', api.frame), im = UI.el('img', 'booth-view', c); im.src = url; im.alt = 'Your four photo strip';
        api.foot().appendChild(UI.btn({ icon: 'save', label: 'SAVE', aria: 'Save the photo strip to your device', cls: 'pxbtn gold', scale: 3, onClick: function () { Booth.download(url, 'photobooth-strip.jpg'); } }));
      }
    });
  };
})(window.DNY = window.DNY || {});
