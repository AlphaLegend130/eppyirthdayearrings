/* ============================================================
   navigation.js — the city map.
   A pixel-art Manhattan with six stops. Locked stops are padlocked,
   unlocked stops can be travelled to (back navigation), the current
   stop has a bobbing arrow. New stops are announced by opening the
   map with that stop pulsing.
   ============================================================ */
(function (DNY) {
  'use strict';
  var px = DNY.px, P = DNY.P, R = px.R, UI = DNY.UI, Save = DNY.Save;

  var N = {};

  // positions are in map pixels (map canvas is 176 x 120)
  N.stops = [
    { id: 'subway',    x: 30,  y: 94, label: 'STATION',  aria: 'The snowbound station' },
    { id: 'street',    x: 66,  y: 60, label: '42ND ST',  aria: 'Rainy 42nd Street' },
    { id: 'florist',   x: 50,  y: 30, label: 'FLOWERS',  aria: 'The flower district' },
    { id: 'sushi',     x: 112, y: 70, label: 'SUSHI',    aria: 'The sushi restaurant' },
    { id: 'christmas', x: 120, y: 36, label: '5TH AVE',  aria: 'Christmas Avenue' },
    { id: 'rooftop',   x: 150, y: 98, label: 'ROOFTOP',  aria: 'The rooftop' }
  ];
  N.W = 176; N.H = 120;

  /* ---------- tiny stop icons (9x9) ---------- */
  var ICO = {};
  function mk(rows, pal) { return px.sprite(rows, pal); }
  var K = P.ink;
  ICO.subway = mk([
    '.kkkkkkk.', 'kcccccccK'.replace('K', 'k'), 'kcnnknncK'.replace('K', 'k'), 'kcnnknncK'.replace('K', 'k'),
    'kcccccccK'.replace('K', 'k'), 'kgcccccgK'.replace('K', 'k'), '.kkkkkkk.', '.k.....k.', 'kk.....kk'
  ], { k: K, c: P.cream, n: '#6f9bbd', g: P.gold });
  ICO.street = mk([
    '....g....', '...ggg...', '..kkkkk..', '.kyyyyyk.', 'kkyyyyykk', 'kkkkkkkkk', '.kk...kk.', '.........', '.........'
  ], { k: K, y: P.taxi, g: P.gold });
  ICO.florist = mk([
    '..rr.pp..', '.rRRrppp.', '.rRrrpp..', '..rr.cc..', '...kkk...', '..kcccK..'.replace('K', 'k'), '...kcck..', '....kk...', '.........'
  ], { k: K, r: P.red, R: P.redDeep, p: P.pink, c: P.cream });
  ICO.sushi = mk([
    '.........', '..kkkkk..', '.kooooook'.slice(0, 9), '.kpppppk.', 'kcccccccK'.replace('K', 'k'), 'kcrcrcrck', '.kkkkkkk.', '.........', '.........'
  ], { k: K, o: P.pink, p: '#E87A6B', c: P.cream, r: P.cream });
  ICO.christmas = mk([
    '....g....', '...sss...', '..sdsds..', '...sss...', '..sdsds..', '.sssdsss.', '....k....', '....k....', '.........'
  ], { k: K, s: '#4F7E65', d: P.red, g: P.gold });
  ICO.rooftop = mk([
    '.g.....g.', '...g.....', 'kk.kk.kkk', 'kkkkkkkkk', 'kwkkwkkwk', 'kkkkkkkkk', 'kwkkkkwkk', 'kkkkkkkkk', 'kkkkkkkkk'
  ], { k: '#2a3a4e', w: P.gold, g: P.goldPale });

  var base = null;
  function buildBase() {
    if (base) return base;
    var W = N.W, H = N.H, c = px.makeCanvas(W, H), g = c.g, r = px.rng(11);
    R(g, 0, 0, W, H, P.navy);
    // rivers
    R(g, 0, 0, 10, H, '#1a2c40'); R(g, W - 14, 0, 14, H, '#1a2c40');
    for (var y = 3; y < H; y += 6) { R(g, 2 + ((y * 5) % 5), y, 3, 1, P.slate3); R(g, W - 12 + ((y * 3) % 5), y + 2, 3, 1, P.slate3); }
    // island body
    R(g, 10, 0, W - 24, H, P.midnight);
    // street grid
    for (var x = 18; x < W - 14; x += 14) R(g, x, 0, 2, H, '#202f40');
    for (y = 6; y < H; y += 12) R(g, 10, y, W - 24, 2, '#202f40');
    // avenues in a lighter tone (Broadway diagonal)
    px.line(g, 24, H, 150, 0, '#2c4258'); px.line(g, 25, H, 151, 0, '#2c4258');
    // blocks with tiny lit windows
    for (x = 20; x < W - 18; x += 14) for (y = 8; y < H; y += 12) {
      if (r() < 0.55) { R(g, x, y, 9, 8, '#1b2a3b'); if (r() < 0.5) R(g, x + 1 + Math.floor(r() * 6), y + 1 + Math.floor(r() * 5), 1, 1, P.gold); }
    }
    // central park
    R(g, 74, 0, 26, 26, '#1d3a33');
    for (var i = 0; i < 30; i++) R(g, 75 + Math.floor(r() * 24), Math.floor(r() * 25), 1, 1, i & 1 ? P.sageDeep : P.sageDark);
    R(g, 80, 6, 12, 6, '#1a3a4f'); // pond
    // ticks of snow
    for (i = 0; i < 40; i++) R(g, Math.floor(r() * W), Math.floor(r() * H), 1, 1, 'rgba(240,232,216,0.35)');
    // frame
    R(g, 0, 0, W, 2, P.ink); R(g, 0, H - 2, W, 2, P.ink); R(g, 0, 0, 2, H, P.ink); R(g, W - 2, 0, 2, H, P.ink);
    R(g, 2, 2, W - 4, 1, P.slate); R(g, 2, H - 3, W - 4, 1, P.slate); R(g, 2, 2, 1, H - 4, P.slate); R(g, W - 3, 2, 1, H - 4, P.slate);
    // compass
    px.circle(g, 22, 18, 8, P.navy); px.circle(g, 22, 18, 7, '#1f3043');
    R(g, 22, 12, 1, 12, P.slate3); R(g, 16, 18, 13, 1, P.slate3); R(g, 21, 11, 3, 3, P.gold); R(g, 22, 10, 1, 1, P.goldPale);
    base = c.c;
    return base;
  }

  function draw(g, t, hl) {
    var W = N.W, H = N.H;
    g.clearRect(0, 0, W, H);
    g.drawImage(buildBase(), 0, 0);
    var cur = DNY.Game.curId;
    // dotted route through unlocked stops in story order
    var prev = null;
    N.stops.forEach(function (s) {
      if (!Save.isUnlocked(s.id)) return;
      if (prev) {
        var dx = s.x - prev.x, dy = s.y - prev.y, n = Math.round(Math.sqrt(dx * dx + dy * dy) / 3);
        for (var i = 1; i < n; i++) if ((i + Math.floor(t * 3)) % 2 === 0) R(g, prev.x + dx * i / n, prev.y + dy * i / n, 1, 1, P.gold);
      }
      prev = s;
    });
    N.stops.forEach(function (s) {
      var open = Save.isUnlocked(s.id), isCur = s.id === cur, isHl = hl === s.id;
      var pulse = isHl ? (Math.floor(t * 4) & 1) : 0;
      // pad
      px.circle(g, s.x, s.y, 9 + pulse, P.ink);
      px.circle(g, s.x, s.y, 8, open ? '#24384d' : '#162231');
      if (open) { px.circle(g, s.x, s.y, 8, '#2c455d'); px.circle(g, s.x, s.y, 7, '#24384d'); }
      if (isHl) { for (var a = 0; a < 6.28; a += 0.5) R(g, s.x + Math.cos(a) * (11 + pulse), s.y + Math.sin(a) * (11 + pulse), 1, 1, P.goldPale); }
      if (open) g.drawImage(ICO[s.id], s.x - 4, s.y - 4);
      else {
        g.save(); g.globalAlpha = 0.9; g.drawImage(px.icon('lock', 1), s.x - 7, s.y - 5); g.restore();
      }
      var lab = open ? s.label : '???';
      px.text(g, lab, s.x, s.y + 12, open ? P.cream : P.slate3, 1, { align: 'center', shadow: P.ink });
      if (isCur) {
        var bob = Math.floor(t * 3) % 2;
        g.drawImage(px.icon('arrow-down', 1, { k: P.ink, c: P.gold, d: P.goldDeep }), s.x - 7, s.y - 22 + bob);
      }
    });
  }

  /* open the map. opts: highlight (stop id), onClose */
  N.open = function (opts) {
    opts = opts || {};
    if (DNY.Game.busy) return;
    var raf = 0, cv, g, t0 = performance.now();
    var api = UI.modal({
      label: 'City map', dark: true,
      build: function (api) {
        var wrap = UI.el('div', 'map-wrap', api.frame);
        cv = UI.el('canvas', null, wrap); cv.width = N.W; cv.height = N.H; g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
        cv.style.width = 'min(88vw, calc((100dvh - 170px) * 1.4666), 700px)';
        cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'Map of New York with the places you have unlocked');
        N.stops.forEach(function (s) {
          var open = Save.isUnlocked(s.id);
          var b = UI.el('button', 'map-stop', wrap);
          b.type = 'button';
          b.style.left = (s.x / N.W * 100) + '%'; b.style.top = (s.y / N.H * 100) + '%';
          b.style.width = 'calc(100% * 28 / ' + N.W + ')'; b.style.height = 'calc(100% * 28 / ' + N.H + ')';
          b.style.minWidth = '0'; b.style.minHeight = '0';
          if (open) {
            b.setAttribute('aria-label', s.aria + (DNY.Game.curId === s.id ? ' — you are here' : ' — go there'));
            b.addEventListener('click', function () {
              DNY.Audio.unlock();
              if (DNY.Game.curId === s.id) { DNY.Audio.sfx('nope'); return; }
              DNY.Audio.sfx('click'); api.close(true); DNY.Game.goto(s.id);
            });
          } else {
            b.setAttribute('aria-label', 'Locked place'); b.setAttribute('aria-disabled', 'true'); b.tabIndex = -1; b.style.cursor = 'default';
          }
        });
        wrap.appendChild(document.createElement('div'));
        (function loop(now) { if (api.closed) return; draw(g, (now - t0) / 1000, opts.highlight); raf = requestAnimationFrame(loop); })(performance.now());
      },
      onClose: function () { cancelAnimationFrame(raf); if (opts.onClose) opts.onClose(); },
      focus: opts.highlight ? '.map-stop' : '.dialog-close'
    });
    return api;
  };

  /* announce a newly unlocked destination: sparkle + map */
  N.reveal = function (id, onClose) {
    var added = Save.unlock(id);
    DNY.Audio.sfx('chime');
    UI.announce('New place on your map: ' + (N.stops.filter(function (s) { return s.id === id; })[0] || {}).aria);
    N.open({ highlight: id, onClose: onClose });
    return added;
  };

  DNY.Nav = N;
})(window.DNY = window.DNY || {});
