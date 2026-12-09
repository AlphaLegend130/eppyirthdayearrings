/* ============================================================
   save.js — localStorage persistence with graceful fallbacks.
   If localStorage is blocked (private mode, file:// quirks) or the
   saved JSON is corrupted, the game keeps working from memory.
   ============================================================ */
(function (DNY) {
  'use strict';

  var KEY = 'december_in_new_york.save.v1';

  function defaults() {
    return {
      v: 1,
      scene: 'opening',
      started: false,          // opening finished
      unlocked: ['subway'],    // map destinations the player may travel to
      visited: [],
      items: {},               // inventory: id -> { at: timestamp, data: {...} }
      flags: {},               // arbitrary story flags
      bouquet: null,           // { flowers:[{type,seed}], paper, ribbon }
      memories: [],            // ids of memories that were discovered
      sushi: { got: [] },      // minigame progress
      presents: {},            // { p1:true, ... }
      ticketNo: null,
      settings: {
        volume: 0.7,
        muted: false,
        track: 0,
        ambience: true,
        reduceMotion: null     // null = follow the system setting
      }
    };
  }

  function isObj(o) { return o && typeof o === 'object' && !Array.isArray(o); }

  function merge(base, incoming) {
    // shallow-safe merge that tolerates corrupted/partial data
    var out = base;
    if (!isObj(incoming)) return out;
    Object.keys(base).forEach(function (k) {
      if (!(k in incoming)) return;
      var b = base[k], i = incoming[k];
      if (isObj(b) && b !== null) {
        if (isObj(i)) out[k] = Object.keys(b).length ? merge(JSON.parse(JSON.stringify(b)), i) : i;
      } else if (Array.isArray(b)) {
        if (Array.isArray(i)) out[k] = i;
      } else if (b === null) {
        out[k] = i;
      } else if (typeof b === typeof i) {
        out[k] = i;
      }
    });
    return out;
  }

  var Save = {
    state: defaults(),
    storageOK: true,
    _timer: 0,

    load: function () {
      var raw = null;
      try { raw = window.localStorage.getItem(KEY); }
      catch (e) { this.storageOK = false; }
      if (raw) {
        try { this.state = merge(defaults(), JSON.parse(raw)); }
        catch (e) { this.state = defaults(); }
      }
      return this.state;
    },

    save: function (immediate) {
      var self = this;
      if (immediate) { self._write(); return; }
      clearTimeout(self._timer);
      self._timer = setTimeout(function () { self._write(); }, 150);
    },

    _write: function () {
      try {
        window.localStorage.setItem(KEY, JSON.stringify(this.state));
        this.storageOK = true;
      } catch (e) { this.storageOK = false; }
    },

    reset: function () {
      var settings = this.state.settings;
      this.state = defaults();
      this.state.settings = settings; // keep sound / motion preferences
      try { window.localStorage.removeItem(KEY); } catch (e) {}
      this._write();
    },

    hasItem: function (id) { return !!this.state.items[id]; },
    addItem: function (id, data) {
      if (this.state.items[id]) { if (data) this.state.items[id].data = data; this.save(); return false; }
      this.state.items[id] = { at: Date.now(), data: data || {} };
      this.save();
      return true;
    },
    unlock: function (id) {
      if (this.state.unlocked.indexOf(id) < 0) { this.state.unlocked.push(id); this.save(); return true; }
      return false;
    },
    isUnlocked: function (id) { return this.state.unlocked.indexOf(id) >= 0; },
    flag: function (k, v) {
      if (arguments.length === 1) return !!this.state.flags[k];
      this.state.flags[k] = v; this.save(); return v;
    },
    discover: function (memoryId) {
      if (memoryId && this.state.memories.indexOf(memoryId) < 0) {
        this.state.memories.push(memoryId); this.save();
      }
    }
  };

  DNY.Save = Save;
})(window.DNY = window.DNY || {});
