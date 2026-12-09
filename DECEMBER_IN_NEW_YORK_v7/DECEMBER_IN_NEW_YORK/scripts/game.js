/* ============================================================
   game.js — the engine: loop, integer-pixel layout, scene lifecycle,
   dither transitions, timers, HUD, jukebox/settings, keyboard shortcuts.
   ============================================================ */
(function (DNY) {
  'use strict';
  var px = DNY.px, P = DNY.P, R = px.R, Save = DNY.Save, UI = DNY.UI, Audio = DNY.Audio, I = DNY.Interact, clamp = px.clamp;

  var G = DNY.Game = {
    scenes: {}, cur: null, curId: null, W: 320, H: 180, S: 1, dpr: 1, portrait: false,
    time: 0, reduce: false, busy: false, trans: null, timers: [], hudShown: false, overlays: []
  };

  var $ = function (id) { return document.getElementById(id); };
  var canvas, g, lastT = 0, running = false;

  G.register = function (def) { G.scenes[def.id] = def; };

  /* ---------- timers driven by game time (they pause with the loop) ---------- */
  G.after = function (sec, fn) { var t = { at: G.time + sec, fn: fn }; G.timers.push(t); return t; };
  G.cancel = function (t) { var i = G.timers.indexOf(t); if (i >= 0) G.timers.splice(i, 1); };
  G.clearTimers = function () { G.timers.length = 0; };

  /* ---------- layout: integer pixel scale, logical size fills the box ---------- */
  G.layout = function () {
    var play = $('play'); if (!play) return;
    var r = play.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 3);
    var bw = r.width, bh = r.height; if (bw < 20 || bh < 20) return;
    var portrait = bw / bh < 1, S, W, H;
    var fix = G.cur && G.cur.logical;
    if (fix) {
      // scenes built on a fixed picture: integer scale when it wastes little room, otherwise fit exactly
      W = fix.w; H = fix.h; portrait = false;
      var sf = Math.min(bw * dpr / W, bh * dpr / H), si = Math.floor(sf);
      S = (si >= 1 && sf / si < 1.28) ? si : sf;
    } else if (!portrait) {
      S = Math.max(1, Math.min(Math.round(bh * dpr / 180), Math.floor(bw * dpr / 240)));
      H = Math.floor(bh * dpr / S); W = clamp(Math.floor(bw * dpr / S), 240, 460);
    } else {
      S = Math.max(1, Math.min(Math.round(bw * dpr / 180), Math.floor(bh * dpr / 240)));
      W = Math.floor(bw * dpr / S); H = clamp(Math.floor(bh * dpr / S), 240, 460);
    }
    if (!fix) { H = clamp(H, 150, 460); W = clamp(W, 150, 460); }
    var changed = (W !== G.W || H !== G.H || portrait !== G.portrait);
    G.W = W; G.H = H; G.S = S; G.dpr = dpr; G.portrait = portrait;
    canvas.width = W; canvas.height = H;
    g = canvas.getContext('2d'); g.imageSmoothingEnabled = false;
    var stage = $('stage');
    stage.style.width = (W * S / dpr) + 'px'; stage.style.height = (H * S / dpr) + 'px';
    document.getElementById('app').classList.toggle('portrait', portrait);
    document.getElementById('app').classList.toggle('landscape', !portrait);
    if (G.cur && G.cur.layout) G.cur.layout(G, W, H, portrait);
    G.overlays.forEach(function (o) { if (o.resize) o.resize(); });
    if (G.cur && G.cur.hotspots) I.set(G.cur.hotspots(G, W, H, portrait)); else I.sync(true);
    G.buildTrans();
  };

  // rebuild the current scene's hotspots (after state changes)
  G.refreshSceneHotspots = function () { if (G.cur && G.cur.hotspots) I.set(G.cur.hotspots(G, G.W, G.H, G.portrait)); };

  // convert a pointer event to logical canvas coordinates
  G.pt = function (e) {
    var r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width * G.W, y: (e.clientY - r.top) / r.height * G.H };
  };
  // logical -> screen px
  G.toScreen = function (x, y) {
    var r = canvas.getBoundingClientRect();
    return { x: r.left + x / G.W * r.width, y: r.top + y / G.H * r.height };
  };

  // DOM overlays that track the stage (ASCII canvases etc.)
  G.addOverlay = function (o) { G.overlays.push(o); if (o.resize) o.resize(); return o; };
  G.clearOverlays = function () {
    G.overlays.forEach(function (o) { if (o.el && o.el.parentNode) o.el.parentNode.removeChild(o.el); });
    G.overlays = [];
  };

  /* ---------- fades (smooth, no dither) ---------- */
  G.buildTrans = function () {};
  // fade out -> mid() -> fade in
  G.fade = function (dur, mid, opts) {
    opts = opts || {};
    if (G.reduce) dur = Math.min(dur, 0.35);
    G.busy = true; G.transColor = opts.color || P.ink;
    G.trans = { phase: 'out', t: 0, dur: dur / 2, mid: mid, after: opts.after, hold: opts.hold || 0 };
  };
  function drawTrans() {
    var T = G.trans; if (!T) return;
    var k = T.phase === 'out' ? T.t / T.dur : (T.phase === 'hold' ? 1 : 1 - T.t / T.dur);
    k = px.ease(clamp(k, 0, 1));
    if (k <= 0.004) return;
    g.save(); g.globalAlpha = k; g.fillStyle = G.transColor || P.ink; g.fillRect(0, 0, G.W, G.H); g.restore();
  }
  function stepTrans(dt) {
    var T = G.trans; if (!T) return;
    T.t += dt;
    if (T.phase === 'out' && T.t >= T.dur) {
      T.phase = 'hold'; T.t = 0;
      if (T.mid) T.mid();
    } else if (T.phase === 'hold' && T.t >= T.hold) { T.phase = 'in'; T.t = 0; }
    else if (T.phase === 'in' && T.t >= T.dur) {
      var a = T.after; G.trans = null; G.busy = false; if (a) a();
    }
  }

  /* ---------- scenes ---------- */
  G.goto = function (id, opts) {
    opts = opts || {};
    var def = G.scenes[id];
    if (!def) { console.warn('Unknown scene', id); return; }
    if (G.busy) return;
    if (!opts.instant && !opts.noCine && G.cur && !def.cine && DNY.Cine) {
      var cut = DNY.Cine.route(G.curId, id);
      if (cut) { DNY.Cine.play(cut, id, opts); return; }
    }
    var swap = function () {
      UI.closeAll();
      if (G.cur && G.cur.exit) { try { G.cur.exit(G); } catch (e) { console.error(e); } }
      G.clearOverlays(); G.clearTimers();
      G.curId = id; G.cur = def;
      if (!def.cine) Save.state.scene = id;
      if (Save.state.visited.indexOf(id) < 0) Save.state.visited.push(id);
      Save.save();
      G.setHud(def.hud !== false && (Save.state.started || id === 'opening'));
      G.transColor = opts.color || P.ink;
      document.getElementById('app').dataset.scene = id;
      if (def.enter) def.enter(G, opts);
      G.layout();
      if (!def.hotspots) I.set([]);
      Audio.setScene(def.audio || id);
      G.renderHud();
    };
    if (opts.instant || !G.cur) {
      swap();
      G.transColor = opts.color || P.ink; G.busy = true;
      G.trans = { phase: 'in', t: 0, dur: (opts.dur || 1.2) / 2, hold: 0 };
      return;
    }
    G.fade(opts.dur || 1.1, swap, { color: opts.color, hold: opts.hold || 0.05 });
  };

  /* ---------- HUD ---------- */
  G.setHud = function (on) { G.hudShown = on; $('hud').hidden = !on; setTimeout(G.layout, 0); };

  G.renderHud = function () {
    var box = $('hudButtons'); if (!box || box.dataset.built) { DNY.Inventory.render(); G.updateSoundBtn(); return; }
    box.dataset.built = '1';
    var map = UI.btn({ icon: 'map', aria: 'Open the map (M)', cls: 'hudbtn', scale: 4, onClick: function () { DNY.Nav.open(); } });
    var bagBtn = UI.btn({ icon: 'bag', aria: 'Open collected items', cls: 'hudbtn', scale: 4, onClick: function () { G.openBag(); } });
    var juke = UI.btn({ icon: 'note-music', aria: 'Jukebox and sound', cls: 'hudbtn', scale: 4, onClick: function () { G.openSound(); } });
    var snd = UI.btn({ icon: 'sound', aria: 'Mute or unmute sound (S)', cls: 'hudbtn', scale: 4, onClick: function () { Audio.toggleMute(); } });
    snd.id = 'btnSound';
    // Bind settings directly to its real button so mouse, touch and keyboard
    // all use the same path as the other HUD controls.
    var gear = UI.btn({ icon: 'gear', aria: 'Open settings', cls: 'hudbtn settings-launcher', scale: 4, onClick: function () { G.openSettings(); } });
    gear.id = 'btnSettings';
    [map, bagBtn, juke, snd, gear].forEach(function (b) { box.appendChild(b); });
    DNY.Inventory.render(); G.updateSoundBtn();
  };
  G.updateSoundBtn = function () {
    var b = $('btnSound'); if (!b) return;
    var muted = Save.state.settings.muted || Save.state.settings.volume === 0;
    b.innerHTML = ''; b.appendChild(px.pxIcon(muted ? 'mute' : 'sound', 4));
    b.setAttribute('aria-pressed', muted ? 'true' : 'false');
  };

  /* ---------- jukebox + settings dialogs ---------- */
  G.openSound = function () {
    var S = Save.state.settings;
    return UI.modal({
      label: 'Jukebox and sound', dark: true,
      build: function (api) {
        var c = UI.el('div', 'menu-grid', api.frame);
        var row = UI.el('div', 'menu-row', c);
        row.appendChild(px.pxIcon('sound', 4));
        var sl = UI.slider(S.volume, function (v) { Audio.setVolume(v); G.updateSoundBtn(); }, 'Volume');
        sl.style.flex = '1'; row.appendChild(sl);
        var mute = UI.btn({ icon: S.muted ? 'mute' : 'sound', aria: 'Mute', cls: 'hudbtn', scale: 3, onClick: function (e, b) { Audio.toggleMute(); b.innerHTML = ''; b.appendChild(px.pxIcon(Save.state.settings.muted ? 'mute' : 'sound', 3)); G.updateSoundBtn(); } });
        row.appendChild(mute);
        var row2 = UI.el('div', 'menu-row', c); row2.style.justifyContent = 'center';
        var amb = UI.btn({ icon: 'eye', label: S.ambience === false ? 'AMBIENCE OFF' : 'AMBIENCE ON', aria: 'Toggle city ambience', cls: 'pxbtn', scale: 3, onClick: function (e, b) { Audio.setAmbienceEnabled(Save.state.settings.ambience === false); b.innerHTML = ''; b.appendChild(px.pxIcon('eye', 3)); b.appendChild(px.pxText(Save.state.settings.ambience === false ? 'AMBIENCE OFF' : 'AMBIENCE ON', { scale: 2 })); } });
        row2.appendChild(amb);
        var tracks = Audio.tracks;
        if (!tracks.length) {
          var empty = UI.el('div', 'center', c);
          empty.appendChild(px.pxIcon('note-music', 6));
          empty.appendChild(px.pxText('NO SONGS ADDED YET', { scale: 2, color: P.gold }));
          var s = UI.el('div', 'small-note', empty); s.style.textAlign = 'center'; s.textContent = 'data/tracks.js';
        } else {
          var title = UI.el('div', 'track-title', c);
          var upd = function () { title.textContent = (Audio.current >= 0 ? tracks[Audio.current].title : tracks[S.track].title) || ''; };
          upd();
          var ctl = UI.el('div', 'menu-row', c); ctl.style.justifyContent = 'center';
          ctl.appendChild(UI.btn({ icon: 'prev', aria: 'Previous song', cls: 'pxbtn', scale: 3, onClick: function () { Audio.nextTrack(-1); upd(); } }));
          var pp = UI.btn({ icon: Audio.playing ? 'pause' : 'play', aria: 'Play or pause', cls: 'pxbtn primary', scale: 3, onClick: function (e, b) { Audio.toggleMusic(); b.innerHTML = ''; b.appendChild(px.pxIcon(Audio.playing ? 'pause' : 'play', 3)); upd(); } });
          ctl.appendChild(pp);
          ctl.appendChild(UI.btn({ icon: 'next', aria: 'Next song', cls: 'pxbtn', scale: 3, onClick: function () { Audio.nextTrack(1); upd(); } }));
        }
      }
    });
  };

  G.setReduce = function (v) {
    Save.state.settings.reduceMotion = v;
    G.reduce = v === null ? !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) : !!v;
    document.body.classList.toggle('reduce', G.reduce);
    Save.save();
  };

  G.openBag = function () {
    // Menus remain usable during short scene fades; the modal layer sits above the game.
    var api = UI.modal({
      label: 'Collected items', dark: true, cls: 'bag-dropdown',
      build: function (api) {
        var c = UI.el('div', 'menu-grid', api.frame);
        var heading = UI.el('div', 'track-title', c); heading.textContent = 'COLLECTED ON YOUR JOURNEY';
        var list = UI.el('div', 'inventory-dropdown', c);
        DNY.Inventory.renderInto(list, true);
        var note = UI.el('div', 'small-note', c); note.textContent = 'Tap any found item to open it again.';
      }
    });
    api.el.classList.add('bag-backdrop');
    return api;
  };

  G.openSettings = function () {
    // Do not stack duplicate settings panels when a touch produces repeated clicks.
    for (var i = UI.stack.length - 1; i >= 0; i--) {
      if (UI.stack[i].dlg && UI.stack[i].dlg.classList.contains('settings-dropdown')) return UI.stack[i];
    }
    var api = UI.modal({
      label: 'Settings', dark: true, cls: 'settings-dropdown',
      build: function (api) {
        var c = UI.el('div', 'set-panel', api.frame);
        var h = UI.el('div', 'set-title', c); h.appendChild(px.pxText('SETTINGS', { scale: 3, color: P.gold }));

        // reduce motion: a real switch
        var row = UI.el('div', 'set-row', c);
        row.appendChild(px.pxText('REDUCE MOTION', { scale: 2 }));
        var sw = UI.el('button', 'set-switch' + (G.reduce ? ' on' : ''), row); sw.type = 'button'; sw.setAttribute('role', 'switch');
        sw.setAttribute('aria-label', 'Reduce motion'); sw.setAttribute('aria-checked', G.reduce ? 'true' : 'false');
        var knob = UI.el('span', 'knob', sw);
        sw.onclick = function () { G.setReduce(!G.reduce); sw.classList.toggle('on', !!G.reduce); sw.setAttribute('aria-checked', G.reduce ? 'true' : 'false'); DNY.Audio.sfx('click'); };

        var btns = UI.el('div', 'set-btns', c);
        btns.appendChild(UI.btn({ icon: 'maximize', label: 'FULL SCREEN', aria: 'Enter or exit full screen', cls: 'pxbtn', scale: 2, onClick: function () {
          var el = document.documentElement;
          if (!document.fullscreenElement && el.requestFullscreen) el.requestFullscreen().catch(function () {});
          else if (document.exitFullscreen) document.exitFullscreen();
        } }));
        btns.appendChild(UI.btn({ icon: 'bag', label: 'COLLECTED ITEMS', aria: 'Open collected items', cls: 'pxbtn', scale: 2, onClick: function () { api.close(true); G.openBag(); } }));
        btns.appendChild(UI.btn({ icon: 'replay', label: 'START OVER', aria: 'Start the whole adventure from the beginning', cls: 'pxbtn', scale: 2, onClick: function () {
          UI.confirm({ icon: 'replay', text: 'Start the adventure again from the very beginning?', yesAria: 'Yes, restart', noAria: 'No, keep playing', onYes: function () { G.restart(); } });
        } }));

        var keys = UI.el('div', 'keys', c);
        [['M', 'MAP'], ['I', 'ITEMS'], ['S', 'SOUND'], ['J', 'MUSIC'], ['ESC', 'CLOSE']].forEach(function (k) {
          var el = UI.el('span', 'key', keys); var b = UI.el('b', null, el); b.textContent = k[0];
          el.appendChild(px.pxText(k[1], { scale: 1, color: P.cream }));
        });
        if (!Save.storageOK) { var w = UI.el('div', 'small-note', c); w.textContent = 'Saving is off in this browser. Progress lasts until you close the page.'; }

        // version label: five quick taps open the creator lock
        var ver = UI.el('button', 'set-ver', c); ver.type = 'button'; ver.setAttribute('aria-label', 'Version 2.0'); ver.textContent = 'DECEMBER IN NEW YORK  V2.0';
        var taps = 0, tt = 0;
        ver.onclick = function () {
          taps++; clearTimeout(tt); tt = setTimeout(function () { taps = 0; }, 1800);
          if (taps >= 5) { taps = 0; api.close(true); setTimeout(function () { DNY.Creator && DNY.Creator.requestOpen(); }, 120); }
        };
      }
    });
    api.el.classList.add('settings-backdrop');
    return api;
  };

  G.restart = function () {
    UI.closeAll();
    Save.reset();
    DNY.Inventory.render();
    G.busy = false;
    G.fade(1.4, function () {
      G.cur && G.cur.exit && G.cur.exit(G);
      G.clearOverlays(); G.clearTimers(); G.cur = null; G.curId = null;
      G.setHud(false);
      G.busy = false; G.trans = null;
      G.goto('opening', { instant: true });
    });
  };

  /* ---------- keyboard shortcuts ---------- */
  document.addEventListener('keydown', function (e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    var t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) { if (e.key === 'Escape') t.blur(); return; }
    Audio.unlock();
    if (e.key === 'Escape') { if (UI.closeTop()) e.preventDefault(); return; }
    if (UI.stack.length || G.busy || !G.hudShown) return;
    var k = e.key.toLowerCase();
    if (k === 'm') { DNY.Nav.open(); e.preventDefault(); }
    else if (k === 's') { Audio.toggleMute(); e.preventDefault(); }
    else if (k === 'j') { G.openSound(); e.preventDefault(); }
    else if (k === 'i') { G.openBag(); e.preventDefault(); }
  });

  // space bar must never scroll or click twice
  document.addEventListener('keydown', function (e) { if (e.key === ' ' && e.target === document.body) e.preventDefault(); });

  /* ---------- main loop ---------- */
  function frame(now) {
    if (!running) return;
    requestAnimationFrame(frame);
    var dt = Math.min(0.05, (now - lastT) / 1000 || 0.016); lastT = now;
    if (document.hidden) return;
    G.time += dt;
    // timers
    for (var i = 0; i < G.timers.length; i++) {
      var t = G.timers[i];
      if (G.time >= t.at) { G.timers.splice(i, 1); i--; try { t.fn(); } catch (e) { console.error(e); } }
    }
    stepTrans(dt);
    if (G.cur) {
      try {
        if (G.cur.update) G.cur.update(dt, G.time, G);
        g.save(); G.cur.draw(g, G.time, dt, G); g.restore();
      } catch (e) { if (!G._err) { console.error('Scene error', e); G._err = true; } }
    } else { g.fillStyle = P.ink; g.fillRect(0, 0, G.W, G.H); }
    I.sync(); I.draw(g, G.time);
    drawTrans();
  }

  G.boot = function () {
    canvas = $('screen'); g = canvas.getContext('2d');
    Save.load();
    Audio.init(Save.state.settings);
    I.init();
    G.setReduce(Save.state.settings.reduceMotion);
    G.layout();
    // first gesture unlocks sound
    var unlock = function () { Audio.unlock(); };
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock);
    window.addEventListener('touchend', unlock, { passive: true });
    var rs = function () { clearTimeout(G._rs); G._rs = setTimeout(G.layout, 60); };
    window.addEventListener('resize', rs); window.addEventListener('orientationchange', function () { setTimeout(G.layout, 250); });
    if (window.visualViewport) window.visualViewport.addEventListener('resize', rs);
    if (window.matchMedia) { try { matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', function () { if (Save.state.settings.reduceMotion === null) G.setReduce(null); }); } catch (e) {} }
    // block page scroll / pinch on iPad Safari
    ['gesturestart', 'gesturechange', 'gestureend'].forEach(function (n) { document.addEventListener(n, function (e) { e.preventDefault(); }); });
    document.addEventListener('touchmove', function (e) { if (!e.target.closest || !e.target.closest('.frame, .letter-wrap, .range, #inventory')) e.preventDefault(); }, { passive: false });
    document.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    Audio.onChange(G.updateSoundBtn);
    running = true; lastT = performance.now(); requestAnimationFrame(frame);
    var st = Save.state;
    // developer shortcut for testing: index.html?dev=street  (jumps to a scene, unlocks the map)
    try {
      var m = /[?&]dev=([a-z]+)/.exec(location.search);
      if (m && G.scenes[m[1]]) {
        st.started = true; st.scene = m[1];
        ['subway', 'street', 'florist', 'sushi', 'christmas', 'rooftop'].forEach(function (k) { Save.unlock(k); });
        if (!st.ticketNo) st.ticketNo = 'NY-1212-000000';
        Save.save(true);
      }
    } catch (e) {}
    var first = st.started && G.scenes[st.scene] ? st.scene : 'opening';
    G.goto(first, { instant: true, dur: 1.6, resumed: first !== 'opening' });
  };

  DNY.stageCtx = function () { return g; };
})(window.DNY = window.DNY || {});
