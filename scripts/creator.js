/* ============================================================
   creator.js — the hidden Creator panel (lazy loaded).
   Lock: PBKDF2-SHA256 password check (data/admin.js).
   Edits: every text in DNY.data.* plus photos (single, photo strip,
   collage, polaroids). Edits are drafted on this device, then PUBLISH
   writes data/content.js and assets/photos/* to GitHub in ONE commit
   using a fine-grained token that lives only on this device, encrypted
   with the creator password. Nothing secret is ever in the repository.
   ============================================================ */
(function (DNY) {
  'use strict';
  var C = DNY.Content, enc = new TextEncoder();
  var Cr = DNY.Creator = DNY.Creator || {};
  var KEYS = { tok: 'dny.tok.v1', repo: 'dny.repo.v1', fail: 'dny.fail.v1' };
  var S = { unlocked: false, key: null, pw: '', work: null, files: {}, newAdmin: null, tab: 'text', sect: 'birthday', root: null, idle: 0 };

  /* ---------- tiny helpers ---------- */
  function $(t, c, p, txt) { var e = document.createElement(t); if (c) e.className = c; if (txt != null) e.textContent = txt; if (p) p.appendChild(e); return e; }
  function hex(b) { return Array.prototype.map.call(new Uint8Array(b), function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); }
  function unhex(h) { var a = new Uint8Array(h.length / 2); for (var i = 0; i < a.length; i++) a[i] = parseInt(h.substr(i * 2, 2), 16); return a; }
  function b64(buf) { var s = '', a = new Uint8Array(buf); for (var i = 0; i < a.length; i += 0x8000) s += String.fromCharCode.apply(null, a.subarray(i, i + 0x8000)); return btoa(s); }
  function fromB64(s) { var b = atob(s), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; }
  function pbkdf2(pw, salt, iter, len) {
    return crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']).then(function (k) {
      return crypto.subtle.deriveBits({ name: 'PBKDF2', salt: salt, iterations: iter, hash: 'SHA-256' }, k, len || 256);
    });
  }
  function lsGet(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  function safeEq(a, b) { if (a.length !== b.length) return false; var r = 0; for (var i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; }

  /* ---------- IndexedDB for photo/audio blobs ---------- */
  function db() {
    return new Promise(function (res, rej) {
      var rq = indexedDB.open('dny-creator', 1);
      rq.onupgradeneeded = function () { rq.result.createObjectStore('img'); };
      rq.onsuccess = function () { res(rq.result); }; rq.onerror = function () { rej(rq.error); };
    });
  }
  function idb(mode, fn) {
    return db().then(function (d) { return new Promise(function (res, rej) {
      var t = d.transaction('img', mode), st = t.objectStore('img'), r = fn(st);
      t.oncomplete = function () { res(r && r.result); }; t.onerror = function () { rej(t.error); };
    }); });
  }
  function getBlob(path) {
    if (S.files[path]) return Promise.resolve(S.files[path]);
    if (!window.indexedDB) return Promise.resolve(null);
    return idb('readonly', function (st) { return st.get(path); }).then(function (b) { return b || null; }, function () { return null; });
  }

  /* ---------- opening: lock screen ---------- */
  Cr.requestOpen = function () {
    if (S.root) return;
    if (!window.crypto || !crypto.subtle) { alert('The creator needs a secure page (https or localhost).'); return; }
    if (!DNY.admin) { alert('Creator lock file is missing (data/admin.js).'); return; }
    if (S.unlocked) return openPanel();
    ensureCss(lockScreen);
  };

  function overlay() {
    var o = $('div', 'cr-root'); o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-label', 'Creator');
    document.body.appendChild(o); S.root = o; return o;
  }
  function close() { if (S.root) { S.root.remove(); S.root = null; } }

  function lockScreen() {
    var o = overlay(), box = $('div', 'cr-lock', o);
    $('h2', '', box, 'CREATOR'); $('p', 'cr-sub', box, 'Enter the creator password.');
    var inp = $('input', 'cr-in', box); inp.type = 'password'; inp.autocomplete = 'current-password'; inp.placeholder = 'password';
    var msg = $('div', 'cr-msg', box), row = $('div', 'cr-row', box);
    var cancel = $('button', 'cr-btn', row, 'CANCEL'), go = $('button', 'cr-btn pri', row, 'UNLOCK');
    cancel.onclick = close;
    function lockedFor() { var f = lsGet(KEYS.fail) || { n: 0, until: 0 }; return Math.max(0, f.until - Date.now()); }
    function tick() { var ms = lockedFor(); if (ms > 0) { msg.textContent = 'Too many attempts. Try again in ' + Math.ceil(ms / 1000) + 's.'; go.disabled = true; setTimeout(tick, 500); } else { go.disabled = false; if (/Too many/.test(msg.textContent)) msg.textContent = ''; } }
    tick();
    function submit() {
      if (lockedFor() > 0 || !inp.value) return;
      go.disabled = true; msg.textContent = 'Checking…';
      var A = DNY.admin;
      pbkdf2(inp.value, unhex(A.salt), A.iter).then(function (bits) {
        if (safeEq(hex(bits), A.hash)) {
          localStorage.removeItem(KEYS.fail); S.pw = inp.value; S.unlocked = true; touch();
          return deriveKey(S.pw).then(function (k) { S.key = k; close(); openPanel(); });
        }
        var f = lsGet(KEYS.fail) || { n: 0, until: 0 }; f.n++;
        if (f.n >= 5) { f.until = Date.now() + Math.min(3600000, 30000 * Math.pow(2, f.n - 5)); }
        lsSet(KEYS.fail, f); msg.textContent = 'Wrong password.'; inp.value = ''; inp.focus(); tick();
        setTimeout(function () { if (lockedFor() <= 0) go.disabled = false; }, 800);
      }, function () { msg.textContent = 'Could not check the password.'; go.disabled = false; });
    }
    go.onclick = submit; inp.onkeydown = function (e) { if (e.key === 'Enter') submit(); if (e.key === 'Escape') close(); };
    setTimeout(function () { inp.focus(); }, 50);
  }
  function deriveKey(pw) {
    var salt = unhex(DNY.admin.salt); var s2 = new Uint8Array(salt.length + 1); s2.set(salt); s2[salt.length] = 1;
    return pbkdf2(pw, s2, 120000, 256).then(function (bits) { return crypto.subtle.importKey('raw', bits, 'AES-GCM', false, ['encrypt', 'decrypt']); });
  }
  function encTok(t) {
    var iv = crypto.getRandomValues(new Uint8Array(12));
    return crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, S.key, enc.encode(t)).then(function (c) { lsSet(KEYS.tok, { iv: b64(iv), c: b64(c) }); });
  }
  function decTok() {
    var o = lsGet(KEYS.tok); if (!o) return Promise.resolve('');
    return crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(o.iv) }, S.key, fromB64(o.c)).then(function (b) { return new TextDecoder().decode(b); }, function () { return ''; });
  }
  /* auto lock after 10 idle minutes */
  function touch() { clearTimeout(S.idle); S.idle = setTimeout(lock, 600000); }
  function lock() { S.unlocked = false; S.key = null; S.pw = ''; close(); }

  /* ---------- the panel ---------- */
  function ensureCss(cb) {
    if (document.getElementById('cr-css')) return cb();
    var l = document.createElement('link'); l.id = 'cr-css'; l.rel = 'stylesheet'; l.href = 'styles/creator.css'; l.onload = cb; l.onerror = cb; document.head.appendChild(l);
  }
  function openPanel() {
    ensureCss(function () {
      if (S.root) close();
      if (!S.work) S.work = C.current();
      if (C.normalizeMemories) C.normalizeMemories(S.work.memories);
      render();
    });
  }

  function sections() {
    var l = [['birthday', 'Story and names'], ['jokes', 'Jokes and notes']];
    Object.keys(S.work.text || {}).forEach(function (k) { l.push(['text.' + k, 'Scene: ' + k]); });
    return l;
  }
  function getSec(id) { return id.indexOf('text.') === 0 ? S.work.text[id.slice(5)] : S.work[id]; }

  function render() {
    var scroll = S.root && S.root.querySelector('.cr-main') ? S.root.querySelector('.cr-main').scrollTop : 0;
    if (S.root) S.root.remove();
    var o = overlay(); touch();
    o.addEventListener('pointerdown', touch); o.addEventListener('keydown', touch);
    var top = $('header', 'cr-top', o); $('b', '', top, 'CREATOR'); $('span', 'cr-tag', top, C.hasDraft || S.dirty ? 'unpublished draft' : 'in sync');
    var tabs = $('nav', 'cr-tabs', top);
    [['text', 'Text'], ['mem', 'Photos'], ['music', 'Music'], ['pub', 'Publish']].forEach(function (t) {
      var b = $('button', 'cr-tab' + (S.tab === t[0] ? ' on' : ''), tabs, t[1]); b.onclick = function () { S.tab = t[0]; render(); };
    });
    var x = $('button', 'cr-btn', top, 'CLOSE'); x.onclick = function () { close(); if (S.dirty) location.reload(); };
    var main = $('main', 'cr-main', o);
    if (S.tab === 'text') tabText(main); else if (S.tab === 'mem') tabMem(main); else if (S.tab === 'music') tabMusic(main); else tabPub(main);
    main.scrollTop = scroll;
  }

  function changed() {
    S.dirty = true;
    if (C.normalizeMemories) C.normalizeMemories(S.work.memories);
    SECT_LIVE();
    var ov = C.overridesFrom(S.work);
    lsSet(C.DRAFT, { t: Date.now(), overrides: ov }); C.hasDraft = true;
    var tag = S.root && S.root.querySelector('.cr-tag'); if (tag) tag.textContent = 'unpublished draft';
  }
  function SECT_LIVE() { C.SECTIONS.forEach(function (s) { if (S.work[s] !== undefined) DNY.data[s] = C.clone(S.work[s]); }); }

  /* ---------- text editor ---------- */
  var HIDE = /^(id|image|images|scene|reveal|layout|audio|src|file|track|voiceNote.*|phoneBoothVoiceNote)$/;
  function label(k) { return k.replace(/([A-Z])/g, ' $1').replace(/[_-]/g, ' ').toLowerCase(); }

  function field(parent, obj, key, path) {
    var v = obj[key];
    if (typeof v === 'function' || v === null || v === undefined) return;
    if (typeof v === 'string' || typeof v === 'number') {
      var w = $('label', 'cr-f', parent); $('span', '', w, label(key));
      var long = typeof v === 'string' && (v.length > 48 || /\n/.test(v));
      var el = $(long ? 'textarea' : 'input', 'cr-in', w); if (long) el.rows = Math.min(7, Math.ceil(v.length / 54) + 1); else el.type = typeof v === 'number' ? 'number' : 'text';
      el.value = v;
      el.oninput = function () { obj[key] = typeof v === 'number' ? Number(el.value) : el.value; changed(); };
    } else if (typeof v === 'boolean') {
      var w2 = $('label', 'cr-f cr-chk', parent), cb = $('input', '', w2); cb.type = 'checkbox'; cb.checked = v; $('span', '', w2, label(key));
      cb.onchange = function () { obj[key] = cb.checked; changed(); };
    } else if (Array.isArray(v)) {
      if (v.every(function (x) { return typeof x === 'string'; })) {
        var w3 = $('label', 'cr-f', parent); $('span', '', w3, label(key) + ' (one line each)');
        var ta = $('textarea', 'cr-in', w3); ta.rows = Math.min(12, Math.max(3, v.length + 1)); ta.value = v.join('\n');
        ta.oninput = function () { obj[key] = ta.value.split('\n'); changed(); };
      } else { var n = $('div', 'cr-note', parent, label(key) + ' has structured items. Use the Photos tab for memories.'); }
    } else if (typeof v === 'object') {
      var fs = $('fieldset', 'cr-set', parent); $('legend', '', fs, label(key));
      Object.keys(v).forEach(function (k) { if (!HIDE.test(k)) field(fs, v, k, path + '.' + k); });
    }
  }
  function tabText(main) {
    var side = $('aside', 'cr-side', main), pane = $('section', 'cr-pane', main);
    sections().forEach(function (s) {
      var b = $('button', 'cr-sbtn' + (S.sect === s[0] ? ' on' : ''), side, s[1]); b.onclick = function () { S.sect = s[0]; render(); };
    });
    var sec = getSec(S.sect) || getSec('birthday'); if (!getSec(S.sect)) S.sect = 'birthday';
    $('h3', '', pane, sections().filter(function (s) { return s[0] === S.sect; })[0][1]);
    $('p', 'cr-sub', pane, 'Changes save as a draft on this device and show in the game straight away. Use Publish to make them live.');
    Object.keys(sec).forEach(function (k) { if (!HIDE.test(k)) field(pane, sec, k, S.sect + '.' + k); });
  }

  /* ---------- photos / memories ---------- */
  var LAYOUTS = [['single', 'Single photo'], ['photostrip', 'Photo strip'], ['collage', 'Collage'], ['polaroids', 'Polaroids']];
  var SCENES = ['street', 'sushi', 'christmas', 'rooftop'], REVEALS = ['polaroid', 'slide', 'fade'];

  function imgs(m) { return (m.images && m.images.length) ? m.images : (m.image ? [m.image] : []); }
  function makeUniqueId(list, raw) {
    var base = String(raw || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || ('memory-' + (list.length + 1));
    var id = base, n = 2;
    while (list.some(function (x) { return x && x.id === id; })) { id = base + '-' + n; n++; }
    return id;
  }
  function setMemImages(m, arr) {
    m.images = arr.slice();
    m.image = m.images[0] || '';
  }

  function tabMem(main) {
    var pane = $('section', 'cr-pane wide', main);
    $('h3', '', pane, 'Photos and memories');
    $('p', 'cr-sub', pane, 'Upload one or many photos per memory (shown as a single photo, photo strip, collage or polaroid fan). Photos are resized for the web automatically and uploaded to GitHub when you Publish.');
    var list = S.work.memories || (S.work.memories = []);
    list.forEach(function (m, i) {
      var card = $('div', 'cr-mem', pane), head = $('div', 'cr-mh', card);
      $('b', '', head, m.title || m.location || m.id);
      var del = $('button', 'cr-btn sm', head, 'REMOVE'); del.onclick = function () { if (confirm('Remove this memory?')) { list.splice(i, 1); changed(); render(); } };
      var g = $('div', 'cr-grid', card);
      sel(g, 'layout', LAYOUTS, m.layout || 'single', function (v) { m.layout = v; changed(); });
      sel(g, 'found at', SCENES.map(function (s) { return [s, s]; }), m.scene || 'rooftop', function (v) { m.scene = v; changed(); });
      sel(g, 'reveal', REVEALS.map(function (s) { return [s, s]; }), m.reveal || 'fade', function (v) { m.reveal = v; changed(); });
      var lc = $('label', 'cr-f', g); $('span', '', lc, 'place / title label'); var li = $('input', 'cr-in', lc); li.value = m.location || ''; li.oninput = function () { m.location = li.value; changed(); };
      var cl = $('label', 'cr-f', card); $('span', '', cl, 'caption'); var ci = $('textarea', 'cr-in', cl); ci.rows = 2; ci.value = m.caption || ''; ci.oninput = function () { m.caption = ci.value; changed(); };
      var strip = $('div', 'cr-thumbs', card), arr = imgs(m);
      arr.forEach(function (src, j) {
        var t = $('div', 'cr-th', strip), im = $('img', '', t); im.alt = ''; im.src = C.src(src); im.onerror = function () { im.style.display = 'none'; t.classList.add('miss'); };
        var bar = $('div', 'cr-thb', t);
        [['◀', -1], ['▶', 1], ['✕', 0]].forEach(function (a) {
          var b = $('button', '', bar, a[0]); b.setAttribute('aria-label', a[1] ? 'Move photo' : 'Remove photo');
          b.onclick = function () {
            var a2 = imgs(m).slice(); if (a[1] === 0) a2.splice(j, 1); else { var k = j + a[1]; if (k < 0 || k >= a2.length) return; var tmp = a2[j]; a2[j] = a2[k]; a2[k] = tmp; }
            setMemImages(m, a2); changed(); render();
          };
        });
      });
      var add = $('label', 'cr-add', strip, '+ ADD PHOTOS'), fi = $('input', '', add); fi.type = 'file'; fi.accept = 'image/*'; fi.multiple = true;
      fi.onchange = function () { addPhotos(m, fi.files); };
    });

    var actions = $('div', 'cr-row', pane);
    var upNew = $('label', 'cr-btn pri cr-pick', actions, '+ UPLOAD PHOTOS AS NEW MEMORY');
    var upInp = $('input', '', upNew); upInp.type = 'file'; upInp.accept = 'image/*'; upInp.multiple = true; upInp.style.display = 'none';
    upInp.onchange = function () {
      if (!upInp.files || !upInp.files.length) return;
      var first = upInp.files[0].name.replace(/\.[^.]+$/, '');
      var id = makeUniqueId(list, first);
      var m = { id: id, images: [], image: '', caption: '', location: '', reveal: 'polaroid', scene: 'rooftop', layout: upInp.files.length > 1 ? 'collage' : 'single' };
      list.push(m);
      addPhotos(m, upInp.files);
    };

    var nb = $('button', 'cr-btn', actions, '+ EMPTY MEMORY');
    nb.onclick = function () {
      var label = prompt('Optional name or label (leave blank for automatic):') || '';
      var id = makeUniqueId(list, label);
      list.push({ id: id, images: [], image: '', caption: '', location: label.trim(), reveal: 'polaroid', scene: 'rooftop', layout: 'single' });
      changed(); render();
    };
  }
  function sel(parent, name, opts, val, fn) {
    var w = $('label', 'cr-f', parent); $('span', '', w, name); var s = $('select', 'cr-in', w);
    opts.forEach(function (o) { var op = $('option', '', s, o[1]); op.value = o[0]; if (o[0] === val) op.selected = true; });
    s.onchange = function () { fn(s.value); };
  }
  function resize(file) {
    return new Promise(function (res, rej) {
      var u = URL.createObjectURL(file), im = new Image();
      im.onload = function () {
        var k = Math.min(1, 1600 / Math.max(im.width, im.height)), c = document.createElement('canvas');
        c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
        var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
        URL.revokeObjectURL(u); c.toBlob(function (b) { b ? res(b) : rej(); }, 'image/jpeg', 0.86);
      };
      im.onerror = function () { URL.revokeObjectURL(u); rej(); }; im.src = u;
    });
  }
  function addPhotos(m, files) {
    var arr = imgs(m).slice(), stamp = Date.now().toString(36), rand = Math.random().toString(36).slice(2, 6);
    var jobs = Array.prototype.slice.call(files).map(function (f, i) {
      return resize(f).then(function (blob) {
        var name = 'assets/photos/' + m.id + '-' + stamp + '-' + i + '-' + rand + '.jpg';
        C.blobs[name] = URL.createObjectURL(blob); S.files[name] = blob;
        arr.push(name); return idb('readwrite', function (st) { return st.put(blob, name); }).catch(function () {});
      });
    });
    Promise.all(jobs).then(function () { setMemImages(m, arr); changed(); render(); }, function () { alert('One of the files could not be read as an image.'); });
  }


  /* ---------- music: a song for every scene, cutscene and event ---------- */
  function tabMusic(main) {
    var pane = $('section', 'cr-pane wide', main), A = DNY.Audio, mu = S.work.music || (S.work.music = {});
    $('h3', '', pane, 'Music for each scene, cutscene and event');
    $('p', 'cr-sub', pane, 'Pick a song file for any slot, or leave it empty. A scene with no song just keeps the previous one playing. A cutscene plays over the scene change. An event sits on top of the scene song and gives it back when it ends. The same file in two slots carries on without restarting. Keep each file under about 8 MB (mp3 or m4a, which also play on iPad). Only use music you have the right to share.');
    A.SLOTS.forEach(function (grp) {
      var set = $('fieldset', 'cr-set', pane); $('legend', '', set, grp[0]);
      grp[1].forEach(function (slot) { musicRow(set, slot[0], slot[1], mu); });
    });
    var stop = $('button', 'cr-btn', pane, 'STOP PREVIEW'); stop.onclick = function () { A.stopPreview(); };
  }
  function musicRow(parent, key, labelTxt, mu) {
    var A = DNY.Audio, m = mu[key] || (mu[key] = { file: '' }), box = $('div', 'cr-mus', parent);
    var head = $('div', 'cr-mh', box); $('b', '', head, labelTxt);
    var name = $('span', 'cr-musfile', head, m.silent && !m.file ? 'music stops here' : (m.file ? m.file.replace(/^.*\//, '') : 'no song'));
    var row = $('div', 'cr-row', box);
    var pick = $('label', 'cr-btn sm cr-pick', row, m.file ? 'REPLACE SONG' : 'CHOOSE SONG'), fi = $('input', '', pick); fi.type = 'file'; fi.accept = 'audio/*,.mp3,.m4a,.ogg,.wav'; fi.style.display = 'none';
    var pv = $('button', 'cr-btn sm', row, 'PLAY'), clr = $('button', 'cr-btn sm', row, 'CLEAR');
    pv.disabled = !m.file; clr.disabled = !m.file && !m.silent;
    pv.onclick = function () { A.preview({ file: m.file, volume: m.volume, loop: m.loop, fade: 0.4, start: m.start }); };
    clr.onclick = function () { mu[key] = { file: '' }; changed(); render(); };
    fi.onchange = function () {
      var f = fi.files && fi.files[0]; if (!f) return;
      if (f.size > 12 * 1048576 && !confirm('That file is ' + Math.round(f.size / 1048576) + ' MB. Large files make the site slow to load. Use it anyway?')) return;
      var ext = (/\.([a-z0-9]{2,4})$/i.exec(f.name) || [0, 'mp3'])[1].toLowerCase();
      var base = f.name.replace(/\.[^.]+$/, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || key.replace(/\./g, '-');
      var path = 'assets/audio/' + base + '.' + ext;
      C.blobs[path] = URL.createObjectURL(f); S.files[path] = f;
      idb('readwrite', function (st) { return st.put(f, path); }).then(function () {
        m.file = path; m.silent = false; if (!m.title) m.title = base; changed(); render();
      }, function () { m.file = path; changed(); render(); });
    };
    var g = $('div', 'cr-grid', box);
    var vw = $('label', 'cr-f', g); $('span', '', vw, 'volume ' + Math.round((m.volume == null ? 1 : m.volume) * 100) + '%');
    var vi = $('input', '', vw); vi.type = 'range'; vi.min = 0; vi.max = 100; vi.value = Math.round((m.volume == null ? 1 : m.volume) * 100);
    vi.oninput = function () { m.volume = vi.value / 100; vw.firstChild.textContent = 'volume ' + vi.value + '%'; changed(); if (A._preview) A.preview({ file: m.file, volume: m.volume, loop: m.loop, fade: 0.2, start: m.start }); };
    sel(g, 'fade in (seconds)', [['0.5', '0.5'], ['1.5', '1.5'], ['3', '3'], ['5', '5']], String(m.fade == null ? 1.5 : m.fade), function (v) { m.fade = parseFloat(v); changed(); });
    var lw = $('label', 'cr-f cr-chk', g), li = $('input', '', lw); li.type = 'checkbox'; li.checked = m.loop !== false; $('span', '', lw, 'repeat the song'); li.onchange = function () { m.loop = li.checked; changed(); };
    var sw = $('label', 'cr-f cr-chk', g), si = $('input', '', sw); si.type = 'checkbox'; si.checked = !!m.silent && !m.file; $('span', '', sw, 'silence here (stop the music)');
    si.onchange = function () { if (si.checked) { m.file = ''; m.silent = true; } else m.silent = false; changed(); render(); };
  }

  /* ---------- publish ---------- */
  function repoGuess() {
    var saved = lsGet(KEYS.repo); if (saved) return saved;
    var m = /^([^.]+)\.github\.io$/.exec(location.hostname), seg = location.pathname.split('/').filter(Boolean)[0];
    if (m) return { owner: m[1], repo: seg && !/\.html?$/.test(seg) ? seg : m[1] + '.github.io', branch: '' };
    return { owner: '', repo: '', branch: '' };
  }
  function contentFile() {
    var rev = Math.max(C.rev || 0, DNY.contentRev || 0) + 1, ov = C.overridesFrom(S.work);
    return { rev: rev, text: '/* Published edits made in the Creator panel. Rewritten automatically on PUBLISH. */\nwindow.DNY = window.DNY || {};\nDNY.contentRev = ' + rev + ';\nDNY.contentOverrides = ' + JSON.stringify(ov, null, 1) + ';\n' };
  }
  function usedPhotos() {
    var u = {}; (S.work.memories || []).forEach(function (m) { imgs(m).forEach(function (p) { if (p) u[String(p).replace(/^\.?\//, '')] = 1; }); });
    var mu = S.work.music || {}; Object.keys(mu).forEach(function (k) { if (mu[k] && mu[k].file) u[String(mu[k].file).replace(/^\.?\//, '')] = 1; });
    return Object.keys(u);
  }
  function gh(tok, repo, path, opt) {
    opt = opt || {};
    return fetch('https://api.github.com/repos/' + repo.owner + '/' + repo.repo + path, { method: opt.method || 'GET', headers: { 'Authorization': 'Bearer ' + tok, 'Accept': 'application/vnd.github+json', 'Content-Type': 'application/json' }, body: opt.body ? JSON.stringify(opt.body) : undefined })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error((j && j.message) || ('GitHub ' + r.status)); return j; }); });
  }
  function publish(tok, repo, log) {
    var cf = contentFile(), files = [{ path: 'data/content.js', content: b64(enc.encode(cf.text)) }], pend = [], staged = [];
    usedPhotos().forEach(function (p) {
      pend.push(getBlob(p).then(function (blob) {
        if (!blob) return;
        staged.push(p);
        return blob.arrayBuffer().then(function (b) { files.push({ path: p, content: b64(b) }); });
      }));
    });
    if (S.newAdmin) files.push({ path: 'data/admin.js', content: b64(enc.encode(S.newAdmin)) });
    var branch, parent, baseTree;
    return Promise.all(pend).then(function () { log('Connecting…'); return gh(tok, repo, ''); })
      .then(function (r) { branch = repo.branch || r.default_branch; log('Reading ' + branch + '…'); return gh(tok, repo, '/git/ref/heads/' + branch); })
      .then(function (r) { parent = r.object.sha; return gh(tok, repo, '/git/commits/' + parent); })
      .then(function (c) {
        baseTree = c.tree.sha; log('Uploading ' + files.length + ' file(s)…');
        return Promise.all(files.map(function (f) { return gh(tok, repo, '/git/blobs', { method: 'POST', body: { content: f.content, encoding: 'base64' } }).then(function (b) { return { path: f.path, mode: '100644', type: 'blob', sha: b.sha }; }); }));
      })
      .then(function (tree) { return gh(tok, repo, '/git/trees', { method: 'POST', body: { base_tree: baseTree, tree: tree } }); })
      .then(function (t) { return gh(tok, repo, '/git/commits', { method: 'POST', body: { message: 'Creator: update story content (rev ' + cf.rev + ')', tree: t.sha, parents: [parent] } }); })
      .then(function (c) { log('Saving…'); return gh(tok, repo, '/git/refs/heads/' + branch, { method: 'PATCH', body: { sha: c.sha } }); })
      .then(function () {
        S.files = {}; S.newAdmin = null; DNY.contentRev = cf.rev; C.rev = cf.rev;
        localStorage.removeItem(C.DRAFT); C.hasDraft = false; S.dirty = false;
        if (window.indexedDB && staged.length) {
          idb('readwrite', function (st) { staged.forEach(function (k) { st.delete(k); }); }).catch(function () {});
        }
      });
  }

  function tabPub(main) {
    var pane = $('section', 'cr-pane wide', main), repo = repoGuess();
    $('h3', '', pane, 'Publish to GitHub Pages');
    $('p', 'cr-sub', pane, 'One tap commits your text and photos to the repository. The site refreshes about a minute later. The token below is encrypted with your creator password and stays on this device only.');
    var g = $('div', 'cr-grid', pane), f = {};
    [['owner', 'GitHub user'], ['repo', 'Repository'], ['branch', 'Branch (blank = default)']].forEach(function (a) {
      var w = $('label', 'cr-f', g); $('span', '', w, a[1]); f[a[0]] = $('input', 'cr-in', w); f[a[0]].value = repo[a[0]] || '';
    });
    var tw = $('label', 'cr-f', pane); $('span', '', tw, 'Fine grained token (Contents: read and write, this repository only)');
    var ti = $('input', 'cr-in', tw); ti.type = 'password'; ti.autocomplete = 'off'; ti.placeholder = 'github_pat_…  (saved encrypted; leave blank to keep the saved one)';
    decTok().then(function (t) { if (t) ti.placeholder = 'a token is saved on this device (hidden)'; });
    var row = $('div', 'cr-row', pane), pub = $('button', 'cr-btn pri', row, 'PUBLISH NOW'), zip = $('button', 'cr-btn', row, 'DOWNLOAD ZIP INSTEAD');
    var out = $('div', 'cr-msg', pane);
    function readRepo() { var r = { owner: f.owner.value.trim(), repo: f.repo.value.trim(), branch: f.branch.value.trim() }; lsSet(KEYS.repo, r); return r; }
    pub.onclick = function () {
      var r = readRepo(); if (!r.owner || !r.repo) { out.textContent = 'Enter the GitHub user and repository.'; return; }
      pub.disabled = true; out.textContent = '';
      var p = ti.value.trim() ? encTok(ti.value.trim()).then(function () { return ti.value.trim(); }) : decTok();
      p.then(function (tok) {
        if (!tok) throw new Error('Paste a token first.');
        return publish(tok, r, function (m) { out.textContent = m; });
      }).then(function () { out.textContent = 'Published. Live in about a minute.'; ti.value = ''; var t = S.root.querySelector('.cr-tag'); if (t) t.textContent = 'in sync'; pub.disabled = false; },
        function (e) { out.textContent = 'Failed: ' + e.message; pub.disabled = false; });
    };
    zip.onclick = function () { exportZip(out); };

    var sec = $('fieldset', 'cr-set', pane); $('legend', '', sec, 'Housekeeping');
    var r2 = $('div', 'cr-row', sec);
    var dis = $('button', 'cr-btn', r2, 'DISCARD DRAFT'); dis.onclick = function () { if (confirm('Throw away all unpublished edits on this device?')) { localStorage.removeItem(C.DRAFT); S.files = {}; try { idb('readwrite', function (s) { return s.clear(); }); } catch (e) {} location.reload(); } };
    var pw = $('button', 'cr-btn', r2, 'CHANGE PASSWORD'); pw.onclick = changePw;
    var lk = $('button', 'cr-btn', r2, 'LOCK'); lk.onclick = lock;
    $('p', 'cr-note', sec, 'How the lock works: the password is only checked as a salted hash, and publishing needs the GitHub token that is never in the code. A visitor who somehow opens this screen still cannot change the live site.');
  }
  function changePw() {
    var a = prompt('New creator password (at least 10 characters)'); if (!a) return; if (a.length < 10) { alert('Too short.'); return; }
    if (prompt('Type it again') !== a) { alert('They do not match.'); return; }
    var salt = crypto.getRandomValues(new Uint8Array(16)), iter = 250000;
    pbkdf2(a, salt, iter).then(function (bits) {
      S.newAdmin = '/* Creator lock. Hash only, never the password. */\nwindow.DNY = window.DNY || {};\nDNY.admin = { salt: \'' + hex(salt) + '\', iter: ' + iter + ', hash: \'' + hex(bits) + '\' };\n';
      alert('Done. The new password takes effect on the next PUBLISH or ZIP export. Re-enter your token after that.');
      localStorage.removeItem(KEYS.tok);
    });
  }

  /* ---------- zip export (stored, no compression) ---------- */
  var CRC = (function () { var t = [], c; for (var n = 0; n < 256; n++) { c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(a) { var c = 0xFFFFFFFF; for (var i = 0; i < a.length; i++) c = CRC[(c ^ a[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function makeZip(entries) {
    var parts = [], cen = [], off = 0;
    function u16(v) { return [v & 255, v >> 8 & 255]; } function u32(v) { return [v & 255, v >> 8 & 255, v >> 16 & 255, v >>> 24 & 255]; }
    entries.forEach(function (e) {
      var nm = enc.encode(e.path), cr = crc32(e.data), sz = e.data.length;
      var h = [].concat(u32(0x04034b50), u16(20), u16(0x0800), u16(0), u16(0), u16(0x21), u32(cr), u32(sz), u32(sz), u16(nm.length), u16(0));
      parts.push(new Uint8Array(h), nm, e.data);
      cen.push(new Uint8Array([].concat(u32(0x02014b50), u16(20), u16(20), u16(0x0800), u16(0), u16(0), u16(0x21), u32(cr), u32(sz), u32(sz), u16(nm.length), u16(0), u16(0), u16(0), u16(0), u32(0), u32(off))), nm);
      off += h.length + nm.length + sz;
    });
    var cl = 0; cen.forEach(function (c) { cl += c.length; });
    var end = new Uint8Array([].concat(u32(0x06054b50), u16(0), u16(0), u16(entries.length), u16(entries.length), u32(cl), u32(off), u16(0)));
    return new Blob(parts.concat(cen, [end]), { type: 'application/zip' });
  }
  function exportZip(out) {
    var cf = contentFile(), ents = [{ path: 'data/content.js', data: enc.encode(cf.text) }], pend = [];
    if (S.newAdmin) ents.push({ path: 'data/admin.js', data: enc.encode(S.newAdmin) });
    usedPhotos().forEach(function (p) {
      pend.push(getBlob(p).then(function (blob) {
        if (!blob) return;
        return blob.arrayBuffer().then(function (b) { ents.push({ path: p, data: new Uint8Array(b) }); });
      }));
    });
    Promise.all(pend).then(function () {
      var a = document.createElement('a'); a.href = URL.createObjectURL(makeZip(ents)); a.download = 'creator-update.zip'; document.body.appendChild(a); a.click(); a.remove();
      out.textContent = 'Zip downloaded. Unzip it over your repository folder (keep the paths) and commit.';
    });
  }
})(window.DNY = window.DNY || {});
