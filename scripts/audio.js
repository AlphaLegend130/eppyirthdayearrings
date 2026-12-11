/* ============================================================
   audio.js — sound for a static page
   1. Built-in ambience + sound effects are SYNTHESISED live with the
      Web Audio API (rain, subway rumble, restaurant murmur, wind).
      No audio files are needed and nothing copyrighted is shipped.
   2. Music: a cue engine plays YOUR songs per scene, per cutscene and
      per event (data/music.js, editable in the Creator's Music tab),
      with crossfades. The old jukebox list in data/tracks.js still works.
      Missing files are skipped quietly.
   Audio starts only after the first tap / key press.
   ============================================================ */
(function (DNY) {
  'use strict';

  var A = {
    ctx: null, master: null, ambBus: null, sfxBus: null,
    layers: {}, started: false, noiseBuf: null,
    tracks: [], el: null, current: -1, playing: false, trackOK: {},
    settings: null, listeners: [], sceneId: null, _clinkTimer: 0,
    stack: [], stage: null, _base: null, _els: [], _cur: null, _eventDriven: false, _preview: null, nowPlaying: ''
  };

  /* every place a song can be attached. key -> label (shown in the Creator) */
  A.SLOTS = [
    ['Scenes', [['opening', 'Postcard desk (start)'], ['subway', 'Subway station'], ['street', 'Night street'], ['florist', 'Flower shop'], ['sushi', 'Sushi restaurant'], ['christmas', 'Christmas market'], ['rooftop', 'Rooftop'], ['finale', 'Finale (whole scene)']]],
    ['Cutscenes', [['cine.dawn', 'Dawn, desk to station'], ['cine.ride', 'Subway ride'], ['cine.walkRain', 'Walk in the rain'], ['cine.walkLantern', 'Walk with the lanterns'], ['cine.taxi', 'Taxi ride'], ['cine.rise', 'Rising to the rooftop'], ['cine.travel', 'Short travel scene']]],
    ['Events', [['opening.back', 'Postcard turned over (invitation)'], ['event.news', 'Street: newspaper stand'], ['event.diner', 'Street: diner window'], ['event.phone', 'Street: telephone booth'], ['event.sign', 'Street: flower shop sign'], ['event.photobooth', 'Photobooth'], ['finale.ring', 'Finale: incoming call'], ['finale.call', 'Finale: video call'], ['finale.cake', 'Finale: cake'], ['finale.ride', 'Finale: scooter ride'], ['finale.black', 'Finale: black screen'], ['finale.card', 'Finale: RIDE PLS card']]]
  ];

  function emit() { A.listeners.forEach(function (f) { try { f(); } catch (e) {} }); }
  A.onChange = function (f) { A.listeners.push(f); };

  A.init = function (settings) {
    A.settings = settings;
    A.tracks = (DNY.data && DNY.data.tracks ? DNY.data.tracks : []).filter(function (t) { return t && t.file; });
    if (A.settings.track >= A.tracks.length) A.settings.track = 0;
    A._legacy = {};
    A.tracks.forEach(function (t) { if (t.scene && !A._legacy[t.scene]) A._legacy[t.scene] = { file: t.file, title: t.title, volume: 1 }; });
  };

  function ensureCtx() {
    if (A.ctx) return A.ctx;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      A.ctx = new AC();
      A.master = A.ctx.createGain();
      A.ambBus = A.ctx.createGain();
      A.sfxBus = A.ctx.createGain();
      A.ambBus.gain.value = 0.9;
      A.sfxBus.gain.value = 0.9;
      A.ambBus.connect(A.master); A.sfxBus.connect(A.master);
      A.master.connect(A.ctx.destination);
      applyVolume();
      // noise buffer
      var len = A.ctx.sampleRate * 2, buf = A.ctx.createBuffer(1, len, A.ctx.sampleRate), d = buf.getChannelData(0);
      var last = 0;
      for (var i = 0; i < len; i++) { var w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = (w * 0.5 + last * 3.2) * 0.6; }
      A.noiseBuf = buf;
      buildLayers();
    } catch (e) { A.ctx = null; }
    return A.ctx;
  }

  function noiseSrc() {
    var s = A.ctx.createBufferSource(); s.buffer = A.noiseBuf; s.loop = true;
    s.loopStart = Math.random(); s.start(0, Math.random() * 1.5); return s;
  }

  function buildLayers() {
    var c = A.ctx, L = A.layers;
    function layer(name, nodes) { var g = c.createGain(); g.gain.value = 0; nodes.out.connect(g); g.connect(A.ambBus); L[name] = g; }
    // rain: hiss band
    (function () {
      var n = noiseSrc(), hp = c.createBiquadFilter(), lp = c.createBiquadFilter();
      hp.type = 'highpass'; hp.frequency.value = 900; lp.type = 'lowpass'; lp.frequency.value = 7000;
      n.connect(hp); hp.connect(lp); layer('rain', { out: lp });
    })();
    // distant rumble (subway, city)
    (function () {
      var n = noiseSrc(), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 130;
      n.connect(lp); layer('rumble', { out: lp });
    })();
    // fluorescent hum
    (function () {
      var o1 = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain();
      o1.frequency.value = 120; o2.frequency.value = 240; o1.type = 'sine'; o2.type = 'triangle';
      g.gain.value = 0.25; o1.connect(g); o2.connect(g); o1.start(); o2.start(); layer('hum', { out: g });
    })();
    // wind
    (function () {
      var n = noiseSrc(), bp = c.createBiquadFilter(), lfo = c.createOscillator(), lg = c.createGain();
      bp.type = 'bandpass'; bp.frequency.value = 450; bp.Q.value = 0.6;
      lfo.frequency.value = 0.12; lg.gain.value = 180; lfo.connect(lg); lg.connect(bp.frequency); lfo.start();
      n.connect(bp); layer('wind', { out: bp });
    })();
    // restaurant murmur
    (function () {
      var n = noiseSrc(), bp = c.createBiquadFilter(), g = c.createGain(), lfo = c.createOscillator(), lg = c.createGain();
      bp.type = 'bandpass'; bp.frequency.value = 520; bp.Q.value = 1.4;
      g.gain.value = 0.7; lfo.frequency.value = 0.33; lg.gain.value = 0.3; lfo.connect(lg); lg.connect(g.gain); lfo.start();
      n.connect(bp); bp.connect(g); layer('murmur', { out: g });
    })();
    // warm room tone
    (function () {
      var n = noiseSrc(), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 320;
      n.connect(lp); layer('room', { out: lp });
    })();
    // sparkly snow shimmer (very soft high band)
    (function () {
      var n = noiseSrc(), bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 5200; bp.Q.value = 3;
      n.connect(bp); layer('shimmer', { out: bp });
    })();
  }

  function applyVolume() {
    var s = A.settings || { volume: 0.7, muted: false };
    var v = s.muted ? 0 : s.volume;
    if (A.master) A.master.gain.setTargetAtTime(v * v * 1.0, A.ctx.currentTime, 0.05);
    A._els.forEach(applyEl);
    if (A.el && A._els.indexOf(A.el) < 0) A.el.volume = s.muted ? 0 : Math.min(1, s.volume * 0.85);
  }
  function applyEl(el) {
    var st = A.settings || { volume: 0.7, muted: false };
    el.volume = st.muted ? 0 : Math.max(0, Math.min(1, st.volume * 0.85 * (el._g == null ? 1 : el._g) * (el._fade == null ? 1 : el._fade)));
  }

  /* ---------- ambience ---------- */
  var AMB = {
    opening: { shimmer: 0.02, wind: 0.05 },
    station: { wind: 0.14, shimmer: 0.02, hum: 0.03 },
    cine: { wind: 0.1, shimmer: 0.02 },
    subway:  { rumble: 0.55, hum: 0.05, murmur: 0.06 },
    street:  { rain: 0.5, rumble: 0.14, wind: 0.06 },
    florist: { rain: 0.1, room: 0.22 },
    sushi:   { murmur: 0.2, room: 0.12, rain: 0.05 },
    christmas: { wind: 0.12, murmur: 0.05, shimmer: 0.015 },
    rooftop: { wind: 0.16, shimmer: 0.015, rumble: 0.05 },
    none: {}
  };
  A.setScene = function (id) {
    // a cutscene is the 'cine' scene; its music key is cine.<name>
    var mkey = id;
    if (DNY.Game && DNY.Game.curId === 'cine' && DNY.Cine && DNY.Cine.cur) mkey = 'cine.' + DNY.Cine.cur.name;
    var ambId = id === 'cine' ? 'cine' : id;
    if (id === 'opening' && DNY.Game && DNY.Game.curId === 'cine') ambId = 'cine';
    A.sceneId = id; A.musicKey = mkey; A.stage = null; A._preview = null;
    var ms = specFor(mkey); if (ms) A._base = ms;
    if (!A.ctx) { A.refreshMusic(); return; }
    var spec = AMB[ambId] || AMB.none, t = A.ctx.currentTime;
    var on = A.settings && A.settings.ambience !== false;
    Object.keys(A.layers).forEach(function (k) {
      var target = on && spec[k] ? spec[k] : 0;
      A.layers[k].gain.cancelScheduledValues(t);
      A.layers[k].gain.setTargetAtTime(target, t, 0.8);
    });
    A.refreshMusic();
    clearInterval(A._clinkTimer);
    if (id === 'sushi') A._clinkTimer = setInterval(function () { if (Math.random() < 0.6) A.sfx('clink'); }, 2600);
    if (id === 'station') A._clinkTimer = setInterval(function () { if (Math.random() < 0.25) A.sfx('announce'); }, 7000);
  };

  /* ---------- music cues: scene, cutscene, event ---------- */
  function specFor(key) {
    var m = DNY.data && DNY.data.music && DNY.data.music[key];
    if (m && (m.file || m.silent)) return m;
    return (A._legacy && A._legacy[key]) || null;
  }
  A.hasMusicFor = function (key) { return !!specFor(key); };
  // an event (modal, minigame) sits on top of the scene's song and hands it back when it ends
  A.pushEvent = function (key) { A.stack.push(key); A.refreshMusic(); };
  A.popEvent = function (key) { var i = A.stack.lastIndexOf(key); if (i >= 0) A.stack.splice(i, 1); A.refreshMusic(); };
  // a stage is one phase inside a scene (the finale's call, cake...). Setting a new one replaces the old.
  A.setStage = function (key) { A.stage = key || null; A.refreshMusic(); };
  A.preview = function (spec) { A.unlock(); A._preview = spec; A.refreshMusic(); };
  A.stopPreview = function () { A._preview = null; A.refreshMusic(); };

  A.refreshMusic = function () {
    if (!A.started) return;
    var spec = null, ev = false, i;
    if (A._preview) { spec = A._preview; ev = true; }
    for (i = A.stack.length - 1; i >= 0 && !spec; i--) { spec = specFor(A.stack[i]); ev = !!spec; }
    if (!spec && A.stage) { spec = specFor(A.stage); ev = !!spec; }
    if (!spec) spec = A._base;
    A._eventDriven = ev;
    if (!spec) { if (A._cur) fadeOutAll(1.2); A._cur = null; return; }
    playSpec(spec);
  };

  function fadeEl(el, to, secs, done) {
    clearInterval(el._iv);
    var from = el._fade == null ? 1 : el._fade, t0 = performance.now(), ms = Math.max(0.01, secs) * 1000;
    el._iv = setInterval(function () {
      var k = Math.min(1, (performance.now() - t0) / ms); el._fade = from + (to - from) * k; applyEl(el);
      if (k >= 1) { clearInterval(el._iv); if (done) done(); }
    }, 40);
  }
  function killEl(el) {
    clearInterval(el._iv); el.onerror = null; el.onended = null; try { el.pause(); } catch (e) {}
    var i = A._els.indexOf(el); if (i >= 0) A._els.splice(i, 1);
  }
  function fadeOutAll(secs) {
    A._els.slice().forEach(function (el) { if (el._dying) return; el._dying = true; fadeEl(el, 0, secs, function () { killEl(el); if (A.el === el) { A.el = null; A.playing = false; A.nowPlaying = ''; emit(); } }); });
  }
  function playSpec(spec) {
    if (spec.silent && !spec.file) { if (A._cur) fadeOutAll(spec.fade == null ? 1.2 : spec.fade); A._cur = null; return; }
    var url = DNY.Content && DNY.Content.src ? DNY.Content.src(spec.file) : spec.file;
    if (A._cur && A._cur.file === spec.file && A.el && !A.el._dying && !spec.restart) {
      A.el._g = spec.volume == null ? 1 : spec.volume; applyEl(A.el); return;       // same song carries on across scenes
    }
    var fade = spec.fade == null ? 1.5 : spec.fade;
    fadeOutAll(fade);
    var el = new Audio(); el.preload = 'auto'; el.loop = spec.loop !== false;
    el._g = spec.volume == null ? 1 : Math.max(0, Math.min(1, spec.volume)); el._fade = 0;
    el.onerror = function () { if (A.el === el) { A.playing = false; emit(); } };
    el.src = url; if (spec.start) { try { el.currentTime = spec.start; } catch (e) {} }
    A._els.push(el); A.el = el; A._cur = spec; A.current = -1; A.nowPlaying = spec.title || '';
    applyEl(el);
    var p = el.play();
    if (p && p.then) p.then(function () { if (A.el === el) { A.playing = true; emit(); } }, function () { if (A.el === el) { A.playing = false; emit(); } });
    A.playing = true; fadeEl(el, 1, fade);
    emit();
  }
  A.setAmbienceEnabled = function (on) { A.settings.ambience = !!on; A.setScene(A.sceneId); emit(); };

  /* ---------- unlock on first gesture ---------- */
  A.unlock = function () {
    if (A.started) return;
    A.started = true;
    var c = ensureCtx();
    if (c && c.state === 'suspended') c.resume();
    A.setScene(A.sceneId || 'opening');
    if (!A._cur && !A._base && A.tracks.length) A.playTrack(A.settings.track, true);   // old behaviour: no cues set, play the jukebox
    emit();
  };

  /* ---------- jukebox ---------- */
  A.playTrack = function (i, quiet) {
    if (!A.tracks.length) return;
    i = (i + A.tracks.length) % A.tracks.length;
    var t = A.tracks[i];
    if (A.current === i && A.el && !A.el.paused) return;
    A.current = i; A.settings.track = i;
    playSpec({ file: t.file, title: t.title, volume: 1, loop: true, fade: 0.6 });
    A.current = i;
    if (DNY.Save) DNY.Save.save();
    emit();
  };
  A.nextTrack = function (d) { if (A.tracks.length) A.playTrack((A.current < 0 ? A.settings.track : A.current) + (d || 1)); };
  A.toggleMusic = function () {
    if (!A.el) { if (A.tracks.length) A.playTrack(A.settings.track); return; }
    if (A.el.paused) { var p = A.el.play(); if (p && p.catch) p.catch(function () {}); A.playing = true; }
    else { A.el.pause(); A.playing = false; }
    emit();
  };
  A.setVolume = function (v) { A.settings.volume = Math.max(0, Math.min(1, v)); applyVolume(); if (A.settings.volume > 0 && A.settings.muted) A.settings.muted = false; applyVolume(); DNY.Save.save(); emit(); };
  A.setMuted = function (m) { A.settings.muted = !!m; applyVolume(); DNY.Save.save(); emit(); };
  A.toggleMute = function () { A.setMuted(!A.settings.muted); };

  /* ---------- sound effects (synthesised) ---------- */
  function tone(freq, dur, type, vol, slideTo, delay) {
    if (!A.ctx || !A.started) return;
    var c = A.ctx, t0 = c.currentTime + (delay || 0), o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.15, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(A.sfxBus); o.start(t0); o.stop(t0 + dur + 0.05);
  }
  function burst(dur, f, q, vol, type, delay, sweepTo) {
    if (!A.ctx || !A.started) return;
    var c = A.ctx, t0 = c.currentTime + (delay || 0), s = c.createBufferSource(), flt = c.createBiquadFilter(), g = c.createGain();
    s.buffer = A.noiseBuf; flt.type = type || 'bandpass'; flt.frequency.setValueAtTime(f, t0); flt.Q.value = q || 1;
    if (sweepTo) flt.frequency.exponentialRampToValueAtTime(sweepTo, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol || 0.2, t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(flt); flt.connect(g); g.connect(A.sfxBus); s.start(t0, Math.random()); s.stop(t0 + dur + 0.05);
  }

  var SFX = {
    click: function () { tone(740, 0.05, 'square', 0.05); },
    hover: function () { tone(1180, 0.025, 'square', 0.018); },
    tick: function () { burst(0.03, 3200, 4, 0.12); },
    open: function () { tone(392, 0.12, 'triangle', 0.12); tone(587, 0.2, 'triangle', 0.1, null, 0.07); },
    close: function () { tone(587, 0.1, 'triangle', 0.1); tone(392, 0.16, 'triangle', 0.08, null, 0.06); },
    paper: function () { burst(0.22, 2600, 0.7, 0.14, 'highpass', 0, 900); },
    seal: function () { burst(0.08, 600, 1, 0.3); tone(180, 0.12, 'sine', 0.2, 90); },
    ticket: function () { for (var i = 0; i < 12; i++) burst(0.035, 2400 + (i % 3) * 400, 6, 0.1, 'bandpass', i * 0.05); tone(1320, 0.12, 'sine', 0.1, null, 0.62); },
    card: function () { tone(1568, 0.1, 'sine', 0.1); tone(2093, 0.18, 'sine', 0.09, null, 0.08); },
    chime: function () { [659, 784, 988, 1319].forEach(function (f, i) { tone(f, 0.5, 'sine', 0.09, null, i * 0.09); }); },
    sparkle: function () { [1760, 2349, 2637].forEach(function (f, i) { tone(f, 0.25, 'sine', 0.05, null, i * 0.05); }); },
    lights: function () { for (var i = 0; i < 14; i++) tone(520 * Math.pow(1.0595, i * 2), 0.28, 'sine', 0.06, null, i * 0.1); },
    bell: function () { tone(2093, 1.0, 'sine', 0.11); tone(2794, 0.8, 'sine', 0.07, null, 0.02); },
    doors: function () { burst(0.5, 500, 0.8, 0.22, 'bandpass', 0, 120); tone(440, 0.18, 'triangle', 0.1, null, 0.5); tone(330, 0.28, 'triangle', 0.1, null, 0.62); },
    brake: function () { burst(2.4, 4200, 2, 0.12, 'bandpass', 0, 900); burst(2.6, 90, 1, 0.3, 'lowpass', 0); },
    train: function () { burst(1.6, 200, 0.8, 0.3, 'lowpass', 0, 60); },
    whoosh: function () { burst(0.5, 300, 0.7, 0.2, 'bandpass', 0, 3000); },
    plate: function () { tone(1250, 0.12, 'triangle', 0.1); tone(1750, 0.14, 'triangle', 0.08, null, 0.05); },
    clink: function () { tone(2400 + Math.random() * 600, 0.18, 'triangle', 0.035); tone(3400, 0.12, 'triangle', 0.02, null, 0.03); },
    nope: function () { tone(180, 0.16, 'square', 0.07, 120); tone(140, 0.2, 'square', 0.07, 90, 0.12); },
    receipt: function () { for (var i = 0; i < 26; i++) burst(0.028, 1800 + (i % 4) * 300, 5, 0.08, 'bandpass', i * 0.065); },
    crack: function () { burst(0.06, 2500, 2, 0.3); burst(0.1, 1200, 2, 0.2, 'bandpass', 0.05); },
    shake: function () { for (var i = 0; i < 6; i++) burst(0.06, 3000 + Math.random() * 2000, 2, 0.08, 'bandpass', i * 0.07); },
    pop: function () { tone(500, 0.08, 'sine', 0.15, 900); },
    drop: function () { tone(880, 0.3, 'sine', 0.08, 330); },
    ring: function () { for (var i = 0; i < 6; i++) { tone(1400, 0.1, 'square', 0.04, null, i * 0.16); tone(1100, 0.1, 'square', 0.04, null, i * 0.16 + 0.08); } },
    pickup: function () { tone(300, 0.07, 'square', 0.07); tone(300, 0.07, 'square', 0.07, null, 0.12); },
    announce: function () { tone(659, 0.35, 'triangle', 0.03); tone(523, 0.45, 'triangle', 0.03, null, 0.3); },
    reveal: function () { [392, 494, 587, 784, 988].forEach(function (f, i) { tone(f, 1.6, 'sine', 0.06, null, i * 0.25); }); },
    step: function () { burst(0.05, 300, 1, 0.1, 'lowpass'); }
  };
  A.sfx = function (name) {
    if (!A.started || !A.ctx || (A.settings && A.settings.muted)) return;
    var f = SFX[name]; if (f) { try { f(); } catch (e) {} }
  };

  // keep audio from running in a hidden tab
  document.addEventListener('visibilitychange', function () {
    if (!A.ctx) return;
    if (document.hidden) { A.ctx.suspend(); if (A.el && !A.el.paused) { A.el.pause(); A._wasPlaying = true; } }
    else { A.ctx.resume(); if (A._wasPlaying && A.el) { var p = A.el.play(); if (p && p.catch) p.catch(function () {}); A._wasPlaying = false; } }
  });

  DNY.Audio = A;
})(window.DNY = window.DNY || {});
