/* ============================================================
   scenes/subway.js — the snowbound station.
   A fixed 250x144 pixel picture in three layers (scenery / train / foreground),
   so the red train can roll in from off screen once the ticket is printed.
   ============================================================ */
(function (DNY) {
  'use strict';
  var px = DNY.px, P = DNY.P, R = px.R, PX = px.PX, UI = DNY.UI, Save = DNY.Save, Inv = DNY.Inventory, FX = DNY.FX;

  var A = DNY.art.station, W = A.w, H = A.h;
  var img = {}, loaded = 0;
  ['bg', 'train', 'fg'].forEach(function (k) { var i = new Image(); i.onload = function () { loaded++; }; i.src = A[k]; img[k] = i; });

  var M = { x: 8, y: 77, w: 25, h: 38 }; // ticket kiosk sits flush to the far-left edge            // ticket machine
  var DOOR = { x: 12, y: 15, w: 17, h: 29 };         // complete door panels, including their original frame and sill
  var st, snowB, snowF, glints, puffs;

  function makeTicketNo() {
    var d = ''; for (var i = 0; i < 6; i++) d += Math.floor(Math.random() * 10);
    return 'NY-' + (DNY.data.birthday.dateShort || 'DEC').replace(/\D/g, '') + '-' + d;
  }

  function drawMachine(g, t) {
    var x = M.x, y = M.y, w = M.w, h = M.h;
    g.save(); g.globalAlpha = 0.35; R(g, x + 1, y + h, w, 2, P.ink); g.restore();
    R(g, x - 1, y - 1, w + 2, h + 2, P.ink); R(g, x, y, w, h, '#46596b'); R(g, x, y, 1, h, '#6a8296'); R(g, x + w - 2, y, 2, h, '#2b3a48'); R(g, x, y, w, 1, '#7d95a8');
    var flick = (Math.floor(t * 9) % 29 === 0) ? 0.55 : 1;
    g.save(); g.globalAlpha = flick; R(g, x + 2, y + 2, w - 4, 7, '#b3263e'); R(g, x + 2, y + 2, w - 4, 1, '#e5546c'); px.text(g, 'TIX', x + w / 2, y + 3, P.cream, 1, { align: 'center' }); g.restore();
    R(g, x + 2, y + 10, w - 4, 11, P.ink); R(g, x + 3, y + 11, w - 6, 9, '#16313a');
    if (st.phase === 'idle') { var b = Math.floor(t * 2) & 1; R(g, x + 5, y + 13 + b, 11, 4, P.goldPale); R(g, x + 6, y + 14 + b, 9, 1, P.goldDeep); PX(g, x + 10, y + 18, P.gold); }
    else if (st.phase === 'printing') { var pr = px.clamp(st.t / 1.8, 0, 1); R(g, x + 5, y + 13, 11, 3, '#0b1a20'); R(g, x + 5, y + 13, Math.round(11 * pr), 3, '#9DB9AA'); for (var i = 0; i < 2; i++) R(g, x + 5, y + 17 + i * 2, 3 + ((Math.floor(t * 10) + i * 4) % 8), 1, '#6e8a7e'); }
    else g.drawImage(px.icon('check', 1, { k: P.ink, g: '#9DB9AA' }), x + 6, y + 12);
    for (var r = 0; r < 3; r++) for (var c = 0; c < 3; c++) { var kx = x + 3 + c * 6, ky = y + 23 + r * 3; R(g, kx, ky, 5, 2, P.ink); R(g, kx, ky, 5, 1, r === 1 && c === 1 ? P.pink : '#8fa5b6'); }
    R(g, x + 3, y + 32, 4, 2, P.ink); R(g, x + 9, y + 31, 10, 4, P.ink); R(g, x + 10, y + 32, 8, 2, '#0a1018');
    if (st.phase === 'idle') { g.save(); g.globalAlpha = 0.1 + 0.05 * Math.sin(t * 3); R(g, x - 3, y - 3, w + 6, h + 6, P.gold); g.restore(); }
    if (st.ticketY !== null) { var ty = Math.round(y + 32 + st.ticketY); R(g, x + 10, ty, 8, 6, P.cream); R(g, x + 10, ty, 8, 1, '#fff'); R(g, x + 10, ty + 5, 8, 1, P.creamDeep); R(g, x + 10, ty + 1, 8, 1, P.burgundy); PX(g, x + 15, ty + 3, P.gold); }
  }

  DNY.data.text = DNY.data.text || {};
  DNY.data.text.subway = DNY.data.text.subway || { platformTop: 'PLATFORM', platformNum: '9 3/4' };
  function drawPlatformSign(g, t) {
    var tt = DNY.data.text.subway, x = 104, y = 22, w = 50, h = 24, sw = Math.round(Math.sin(t * 1.1) * 0.5);
    R(g, x + 6, y - 5, 1, 6, '#3a4250'); R(g, x + w - 7, y - 5, 1, 6, '#3a4250');
    x += sw;
    R(g, x - 1, y, w + 2, h + 2, '#1a1410'); R(g, x, y + 1, w, h, '#0e2a4a'); R(g, x + 1, y + 2, w - 2, h - 2, '#16406e');
    R(g, x + 2, y + 3, w - 4, 1, '#d8b25a'); R(g, x + 2, y + h - 1, w - 4, 1, '#d8b25a'); R(g, x + 2, y + 3, 1, h - 3, '#d8b25a'); R(g, x + w - 3, y + 3, 1, h - 3, '#d8b25a');
    px.text(g, tt.platformTop, x + w / 2, y + 6, '#f6e3b0', 1, { align: 'center' });
    px.text(g, tt.platformNum, x + w / 2, y + 13, '#ffffff', 2, { align: 'center' });
    PX(g, x + 1, y + 2, '#d8b25a'); PX(g, x + w - 2, y + 2, '#d8b25a');
  }

  var scene = {
    id: 'subway', audio: 'station', logical: { w: W, h: H },

    enter: function (G, opts) {
      var has = Save.hasItem('ticket');
      st = { phase: has ? 'wait' : 'idle', t: 0, ticketY: null, d: 330, mode: 'away', mt: 0, door: 0, taken: has, shown: has, vx: 0 };
      snowB = new FX.Snow({ W: W, H: H, density: 0.55, wind: 6, ground: H - 28 });
      snowF = new FX.Snow({ W: W, H: H, density: 0.35, wind: 9, ground: H });
      glints = new FX.Glints(); puffs = [];
      if (has) G.after(1.4, function () { arrive(G); });
    },

    hotspots: function (G) {
      var out = [];
      if (st.phase === 'idle') out.push({ id: 'machine', label: 'TICKET MACHINE', aria: 'Ticket machine', hint: true, x: M.x - 1, y: M.y - 1, w: M.w + 2, h: M.h + 2, pad: 5, onActivate: function () { dispense(G); } });
      if (st.phase === 'taking') out.push({ id: 'ticket', label: 'TAKE TICKET', aria: 'Take your ticket', hint: true, x: M.x + 7, y: M.y + 29, w: 16, h: 15, pad: 6, onActivate: function (s) { take(G, s); } });
      if (st.mode === 'stopped' && st.taken) out.push({ id: 'train', label: 'BOARD TRAIN', aria: 'Board the train', hint: true, x: 137, y: 77, w: 24, h: 25, pad: 2, onActivate: function () { board(G); } });
      return out;
    },

    update: function (dt, t, G) {
      st.t += dt; snowB.update(dt, t); snowF.update(dt, t); glints.update(dt);
      if (st.phase === 'printing' && st.t > 1.8) { st.phase = 'taking'; st.t = 0; st.ticketY = 0; DNY.Audio.sfx('ticket'); G.refreshSceneHotspots(); arrive(G); }
      if (st.phase === 'taking' && st.ticketY < 7) st.ticketY = Math.min(7, st.ticketY + dt * 9);
      if (st.mode === 'arriving') {
        st.mt += dt; var k = px.clamp(st.mt / 5.6, 0, 1), e = 1 - Math.pow(1 - k, 2.6);
        st.vx = st.d; st.d = 330 * (1 - e); st.vx = (st.vx - st.d) / Math.max(dt, 0.001);
        if (k > 0.55 && Math.random() < dt * 14) puffs.push({ x: 128 + st.d + Math.random() * 60, y: 112 - Math.random() * 3, a: 0, vx: st.vx * 0.05 + 6, vy: -4 - Math.random() * 6 });
        if (k >= 1) { st.d = 0; st.mode = 'stopped'; st.vx = 0; DNY.Audio.sfx('bell'); G.refreshSceneHotspots(); maybeTicket(); }
      } else if (st.mode === 'opening') { st.mt += dt; st.door = px.clamp(st.mt / 1.0, 0, 1); }
      for (var i = puffs.length - 1; i >= 0; i--) { var p = puffs[i]; p.a += dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.a > 1.2) puffs.splice(i, 1); }
      // breath of the three waiting girls
      if (Math.random() < dt * 1.1) { var gx = [48, 63, 87][Math.floor(Math.random() * 3)]; puffs.push({ x: gx, y: 87, a: 0, vx: 4, vy: -3, small: true }); }
    },

    draw: function (g, t, dt, G) {
      g.fillStyle = P.ink; g.fillRect(0, 0, W, H);
      if (loaded < 3) return;
      g.drawImage(img.bg, 0, 0);
      snowB.draw(g, 0.55);
      var tx = A.trainX + Math.round(st.d), ty = A.trainY;
      if (st.mode !== 'away') {
        // headlight wash on the platform ahead of the nose
        if (st.mode === 'arriving') { g.save(); g.globalAlpha = 0.14; for (var j = 0; j < 5; j++) R(g, tx - 40 + j * 6, 100 + j * 3, 40 - j * 6, 12 - j * 2, '#fff3c0'); g.restore(); }
        g.drawImage(img.train, tx, ty);
        // Split the complete original passenger doorway, not just its glass.
        // Both leaves are cropped from this train sprite and move into the
        // existing side recesses. The opening is limited to the sprite's door.
        if (st.door > 0) {
          var dx = tx + DOOR.x, dy = ty + DOOR.y, k = px.ease(st.door);
          var leftW = Math.floor(DOOR.w / 2), rightW = DOOR.w - leftW;
          var shift = Math.round(leftW * k);
          var seam = dx + leftW;

          // A softly lit carriage is revealed only inside the sprite's door aperture.
          R(g, dx + 1, dy + 1, DOOR.w - 2, DOOR.h - 2, '#192C38');
          R(g, dx + 3, dy + 5, DOOR.w - 6, DOOR.h - 12, '#334B53');
          R(g, dx + 5, dy + 7, DOOR.w - 10, DOOR.h - 16, '#263D46');
          R(g, dx + 7, dy + 4, 3, 1, '#E7C77E');
          R(g, dx + 3, dy + DOOR.h - 5, DOOR.w - 6, 2, '#B5A88D');

          // Clip the moving panels to the original doorway, so they disappear
          // behind its existing jambs instead of covering the adjacent windows.
          g.save();
          g.beginPath(); g.rect(dx, dy, DOOR.w, DOOR.h); g.clip();
          g.drawImage(img.train, DOOR.x, DOOR.y, leftW, DOOR.h,
            dx - shift, dy, leftW, DOOR.h);
          g.drawImage(img.train, DOOR.x + leftW, DOOR.y, rightW, DOOR.h,
            seam + shift, dy, rightW, DOOR.h);
          g.restore();

          // A thin highlight on the moving inner edges makes both full leaves readable.
          if (k < 0.98) {
            var leftEdge = dx - shift + leftW - 1, rightEdge = seam + shift;
            R(g, leftEdge, dy + 3, 1, DOOR.h - 6, '#B85D70');
            R(g, rightEdge, dy + 3, 1, DOOR.h - 6, '#B85D70');
          }

          // Keep the original outer jamb edges fixed while the two full leaves part.
          g.drawImage(img.train, DOOR.x, DOOR.y, 2, DOOR.h, dx, dy, 2, DOOR.h);
          g.drawImage(img.train, DOOR.x + DOOR.w - 2, DOOR.y, 2, DOOR.h,
            dx + DOOR.w - 2, dy, 2, DOOR.h);
        }
        // spray of snow thrown up by the wheels
        g.save(); puffs.forEach(function (p) { if (p.small) return; g.globalAlpha = (1 - p.a / 1.2) * 0.8; R(g, p.x, p.y, 2, 1, '#f2fcff'); R(g, p.x + 1, p.y - 1, 1, 1, '#f2fcff'); }); g.restore();
        // speed streaks while it is moving fast
        if (st.mode === 'arriving' && st.d > 40) { g.save(); g.globalAlpha = px.clamp(st.d / 300, 0, 0.5); for (var s = 0; s < 6; s++) R(g, tx + 90 + s * 13 + ((t * 80 + s * 31) % 40), 70 + s * 6, 14, 1, '#f2fcff'); g.restore(); }
      }
      g.drawImage(img.fg, 0, 0);
      drawPlatformSign(g, t);
      // LED board: lights up when the train is coming
      if (st.mode === 'arriving' || st.mode === 'stopped' || st.mode === 'opening') {
        R(g, 158, 40, 86, 19, '#06141f'); R(g, 160, 42, 82, 13, '#101c29'); var on = (Math.floor(t * 2.2) & 1) || st.mode !== 'arriving';
        if (on) px.text(g, st.mode === 'arriving' ? 'ARRIVING' : 'NOW BOARDING', 201, 45, '#ff414c', 1, { align: 'center' });
        R(g, 158, 57, 86, 2, '#4a1018');
      }
      // breath puffs
      g.save(); puffs.forEach(function (p) { if (!p.small) return; g.globalAlpha = (1 - p.a / 1.2) * 0.7; R(g, p.x, p.y, 2, 1, '#e6f2f0'); R(g, p.x + 1, p.y - 1, 1, 1, '#e6f2f0'); }); g.restore();
      // a warm lamp glow in the waiting hut window
      g.save(); g.globalAlpha = 0.06 + 0.02 * Math.sin(t * 1.3); R(g, 8, 74, 36, 20, '#f2d9a0'); g.restore();
      drawMachine(g, t);
      snowF.draw(g, 0.8);
      glints.draw(g);
    }
  };

  function arrive(G) {
    if (st.mode !== 'away') return;
    st.mode = 'arriving'; st.mt = 0; st.d = 330;
    DNY.Audio.sfx('train'); G.after(0.7, function () { DNY.Audio.sfx('brake'); });
  }
  function maybeTicket() { if (st.taken && !st.shown && st.mode === 'stopped') { st.shown = true; UI.showTicket(); } }

  function dispense(G) {
    if (st.phase !== 'idle') return;
    st.phase = 'printing'; st.t = 0; DNY.Audio.sfx('click');
    if (!Save.state.ticketNo) { Save.state.ticketNo = makeTicketNo(); Save.save(); }
    G.refreshSceneHotspots();
    glints.burst(M.x + M.w / 2, M.y + 34, 8, P.goldPale, 0.5);
  }
  function take(G, s) {
    if (st.phase !== 'taking') return;
    st.phase = 'wait'; st.ticketY = null; G.refreshSceneHotspots();
    var from = s.screen || G.toScreen(M.x + 14, M.y + 36);
    glints.burst(M.x + 14, M.y + 36, 12, P.gold, 0.7);
    Inv.collect('ticket', { no: Save.state.ticketNo }, from, function () { st.taken = true; G.refreshSceneHotspots(); maybeTicket(); });
  }
  function board(G) {
    if (st.mode !== 'stopped') return;
    st.mode = 'opening'; st.mt = 0; DNY.Interact.set([]);
    DNY.Audio.sfx('doors'); Save.unlock('street'); Save.save(true);
    glints.burst(148, 86, 10, P.goldPale, 0.6);
    G.after(1.7, function () { G.goto('street'); });
  }

  DNY.Game.register(scene);
})(window.DNY = window.DNY || {});
