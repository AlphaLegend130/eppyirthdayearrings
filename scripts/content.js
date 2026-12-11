/* ============================================================
   content.js — applies published (and, on the creator's own device,
   draft) edits on top of the built-in data before the game boots.
   Overrides are a plain object keyed by section:
     { birthday:{...}, jokes:{...}, text:{ns:{key:'..'}}, memories:[...] }
   Objects merge key by key; arrays and strings replace.
   ============================================================ */
(function (DNY) {
  'use strict';
  var SECTIONS = ['birthday', 'jokes', 'text', 'memories', 'tracks', 'music'];
  var C = DNY.Content = { defaults: {}, blobs: {}, rev: 0, SECTIONS: SECTIONS, DRAFT: 'dny.draft.v1' };

  function clone(o) { return o === undefined ? undefined : JSON.parse(JSON.stringify(o)); }
  C.clone = clone;
  function isObj(o) { return o && typeof o === 'object' && !Array.isArray(o); }
  function merge(dst, src) {
    Object.keys(src).forEach(function (k) {
      if (isObj(src[k]) && isObj(dst[k])) merge(dst[k], src[k]); else dst[k] = clone(src[k]);
    });
    return dst;
  }

  function normalizeMemories(list) {
    if (!Array.isArray(list)) return;
    list.forEach(function (m, i) {
      if (!m || typeof m !== 'object') return;
      if (!m.id) m.id = 'memory-' + (i + 1);
      if (Array.isArray(m.images) && m.images.length) {
        m.images = m.images.filter(Boolean);
        m.image = m.images[0] || '';
      } else if (m.image) {
        m.images = [m.image];
      } else {
        m.images = [];
        m.image = '';
      }
    });
  }
  C.normalizeMemories = normalizeMemories;

  /* what differs between b (edited) and a (default); undefined when equal */
  function diff(a, b) {
    if (JSON.stringify(a) === JSON.stringify(b)) return undefined;
    if (isObj(a) && isObj(b)) {
      var out = {}, any = false;
      Object.keys(b).forEach(function (k) { var d = diff(a[k], b[k]); if (d !== undefined) { out[k] = d; any = true; } });
      return any ? out : undefined;
    }
    return clone(b);
  }
  C.diff = diff;

  C.snapshot = function () {
    normalizeMemories(DNY.data.memories);
    SECTIONS.forEach(function (s) { C.defaults[s] = clone(DNY.data[s]); });
  };
  C.apply = function (ov) {
    if (!ov) return;
    SECTIONS.forEach(function (s) {
      if (ov[s] === undefined) return;
      if (isObj(DNY.data[s]) && isObj(ov[s])) merge(DNY.data[s], ov[s]); else DNY.data[s] = clone(ov[s]);
    });
    normalizeMemories(DNY.data.memories);
  };
  C.current = function () { var o = {}; SECTIONS.forEach(function (s) { o[s] = clone(DNY.data[s]); }); return o; };
  C.overridesFrom = function (cur) {
    normalizeMemories(cur.memories);
    var o = {}; SECTIONS.forEach(function (s) { var d = diff(C.defaults[s], cur[s]); if (d !== undefined) o[s] = d; });
    return o;
  };

  /* image path -> usable URL (draft blobs first, cache-busted published files otherwise) */
  C.src = function (p) {
    if (!p) return p;
    var clean = String(p).replace(/^\.?\//, '');
    if (C.blobs[p]) return C.blobs[p];
    if (C.blobs[clean]) return C.blobs[clean];
    if (/^(data:|blob:|https?:)/.test(p)) return p;
    var r = C.rev || DNY.contentRev || 0;
    return clean + (r ? '?v=' + r : '');
  };

  C.init = function () {
    C.snapshot();
    C.rev = DNY.contentRev || 0;
    C.apply(DNY.contentOverrides);
    var draft = null;
    try { draft = JSON.parse(localStorage.getItem(C.DRAFT) || 'null'); } catch (e) {}
    C.hasDraft = !!(draft && draft.overrides);
    if (C.hasDraft) C.apply(draft.overrides);
    // draft images live in IndexedDB on the creator's device only
    return new Promise(function (res) {
      if (!C.hasDraft || !window.indexedDB) return res();
      try {
        var rq = indexedDB.open('dny-creator', 1);
        rq.onupgradeneeded = function () { rq.result.createObjectStore('img'); };
        rq.onerror = function () { res(); };
        rq.onsuccess = function () {
          try {
            var st = rq.result.transaction('img').objectStore('img'), cur = st.openCursor();
            cur.onsuccess = function () {
              var c = cur.result; if (!c) return res();
              try { C.blobs[c.key] = URL.createObjectURL(c.value); } catch (e) {}
              c.continue();
            };
            cur.onerror = function () { res(); };
          } catch (e) { res(); }
        };
      } catch (e) { res(); }
    });
  };
})(window.DNY = window.DNY || {});

/* lazy loader for the hidden creator panel */
(function (DNY) {
  var loading = false;
  DNY.Creator = DNY.Creator || {};
  DNY.Creator.requestOpen = function () {
    if (loading) return; loading = true;
    var s = document.createElement('script'); s.src = 'scripts/creator.js';
    s.onload = function () { loading = false; DNY.Creator.requestOpen(); };
    s.onerror = function () { loading = false; alert('Could not load the creator.'); };
    document.head.appendChild(s);
  };
})(window.DNY = window.DNY || {});
