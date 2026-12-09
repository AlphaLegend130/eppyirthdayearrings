/* ============================================================
   inventory.js — collected objects, persisted in localStorage.
   Slots show pixel-art icons (never captions); tapping a slot
   opens the object again (ticket, bouquet, receipt, presents, photos).
   ============================================================ */
(function (DNY) {
  'use strict';
  var px = DNY.px, P = DNY.P, UI = DNY.UI, Save = DNY.Save;

  var Inv = { defs: {}, order: ['ticket', 'bouquet', 'receipt', 'p1', 'p2', 'p3'], baseSlots: ['ticket', 'bouquet', 'receipt', 'p1', 'p2', 'p3'] };

  Inv.register = function (d) { Inv.defs[d.id] = d; };
  Inv.has = function (id) { return Save.hasItem(id); };
  Inv.count = function (ids) { return ids.filter(Inv.has).length; };

  /* ---------- icons ---------- */
  function bouquetIcon(cfg) {
    var paper = (DNY.Ascii.PAPERS[cfg && cfg.paper] || DNY.Ascii.PAPERS.cream), rib = (DNY.Ascii.RIBBONS[cfg && cfg.ribbon] || DNY.Ascii.RIBBONS.burgundy);
    var c = px.makeCanvas(14, 13), g = c.g;
    var heads = { peony: '#9E2A3E', carnW: '#F0E8D8', carnP: '#E8A2B7' };
    var fl = (cfg && cfg.flowers) || [{ type: 'peony' }, { type: 'carnW' }, { type: 'carnP' }];
    var spots = [[6, 1], [3, 3], [9, 3], [1, 5], [11, 5], [6, 4], [4, 6]];
    for (var i = 0; i < Math.min(fl.length, spots.length); i++) {
      var s = spots[i], col = heads[fl[i].type] || P.pink;
      px.R(g, s[0] - 1, s[1] - 1, 3, 3, col); px.PX(g, s[0], s[1], i % 3 === 0 ? P.redDeep : px.mix(col, '#FFFFFF', 0.35));
    }
    px.R(g, 5, 6, 4, 1, P.sageDark);
    // paper cone
    for (var y = 0; y < 7; y++) { var hw = 5 - Math.floor(y * 0.6); px.R(g, 7 - hw, 6 + y, hw * 2, 1, y % 2 ? paper.main : paper.shade); px.PX(g, 7 - hw, 6 + y, P.ink); px.PX(g, 7 + hw - 1, 6 + y, P.ink); }
    px.R(g, 5, 8, 4, 1, rib.main);
    px.R(g, 6, 12, 2, 1, P.ink);
    return c.c;
  }

  Inv.iconFor = function (id) {
    if (id === 'ticket') return px.icon('ticket', 1);
    if (id === 'bouquet') return bouquetIcon(Save.state.bouquet);
    if (id === 'receipt') return px.icon('receipt', 1);
    if (id === 'p1') return px.icon('present1', 1);
    if (id === 'p2') return px.icon('present2', 1);
    if (id === 'p3') return px.icon('present3', 1);
    if (id === 'fortune') return px.icon('fortune', 1);
    return px.icon('photo', 1);
  };

  Inv.nameFor = function (id) {
    var n = { ticket: 'Subway ticket', bouquet: 'Your bouquet', receipt: 'Sushi receipt', p1: 'First present', p2: 'Second present', p3: 'Third present', fortune: 'Fortune' };
    if (n[id]) return n[id];
    if (id.indexOf('photo:') === 0) return 'A photo';
    return id;
  };

  /* ---------- HUD and reusable collected-items view ---------- */
  Inv.renderInto = function (host, foundOnly) {
    if (!host) return;
    host.innerHTML = '';
    var ids = Inv.baseSlots.slice();
    Object.keys(Save.state.items).forEach(function (k) { if (ids.indexOf(k) < 0) ids.push(k); });
    if (foundOnly) ids = ids.filter(function (id) { return Inv.has(id); });
    ids.forEach(function (id) {
      var have = Inv.has(id);
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'slot' + (have ? '' : ' empty'); b.dataset.item = id;
      var icon = Inv.iconFor(id), cv = document.createElement('canvas');
      cv.width = icon.width; cv.height = icon.height; cv.getContext('2d').drawImage(icon, 0, 0);
      cv.className = 'pxicon'; cv.style.width = (icon.width * 3) + 'px'; cv.style.height = (icon.height * 3) + 'px';
      b.appendChild(cv);
      if (have) {
        b.setAttribute('aria-label', Inv.nameFor(id) + ' — open');
        b.addEventListener('click', function () { DNY.Audio.unlock(); DNY.Audio.sfx('click'); Inv.view(id); });
      } else {
        b.setAttribute('aria-label', Inv.nameFor(id) + ' — not found yet');
        b.setAttribute('aria-disabled', 'true'); b.tabIndex = -1;
      }
      host.appendChild(b);
    });
    if (foundOnly && !host.children.length) {
      var empty = document.createElement('div'); empty.className = 'small-note';
      empty.textContent = 'Nothing collected yet. Your discoveries will appear here.';
      host.appendChild(empty);
    }
  };

  Inv.render = function () {
    Inv.renderInto(document.getElementById('inventory'), false);
  };

  Inv.slotEl = function (id) { return document.querySelector('#inventory .slot[data-item="' + id + '"]'); };

  // from: {x,y} in screen px (centre of where it was found)
  Inv.collect = function (id, data, from, cb) {
    var added = Save.addItem(id, data);
    if (!added) { Inv.render(); if (cb) cb(); return false; }
    Inv.render();
    var el = Inv.slotEl(id);
    if (el) el.style.visibility = 'hidden';
    var icon = Inv.iconFor(id);
    DNY.Audio.sfx('card');
    UI.announce(Inv.nameFor(id) + ' added to your bag');
    UI.fly(icon, from || { x: window.innerWidth / 2, y: window.innerHeight / 2 }, el, 5, function () {
      var e2 = Inv.slotEl(id);
      if (e2) { e2.style.visibility = ''; e2.classList.add('pop'); setTimeout(function () { e2.classList.remove('pop'); }, 600); }
      if (cb) cb();
    });
    return true;
  };

  /* ---------- viewers ---------- */
  Inv.view = function (id) {
    if (id === 'ticket') return UI.showTicket();
    if (id === 'bouquet') return Inv.showBouquet();
    if (id === 'receipt') return Inv.showReceipt(Save.state.items.receipt && Save.state.items.receipt.data, false);
    if (id === 'p1' || id === 'p2' || id === 'p3') return Inv.openPresent(id);
    if (id === 'fortune') return Inv.showFortune();
    if (id.indexOf('photo:') === 0) return UI.showMemory(id.slice(6));
  };

  Inv.showFortune = function () {
    var J = DNY.data.jokes;
    return UI.note({ label: 'Your fortune', icon: 'fortune', iconScale: 8, text: J.fortune });
  };

  Inv.presentDef = function (id) {
    var list = DNY.data.birthday.presents || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return { id: id, type: 'note', text: '[EDIT: this present has no content in data/birthday.js]' };
  };

  Inv.openPresent = function (id) {
    var d = Inv.presentDef(id), J = DNY.data.jokes;
    if (d.type === 'photo') return UI.showMemory(d.memory || 'present-photo');
    if (d.type === 'joke') return UI.note({ label: 'Inside joke', icon: 'joke', iconScale: 7, text: J[d.joke] || d.text || '[EDIT: inside joke missing in data/jokes.js]' });
    return UI.note({ label: 'A note', icon: 'note', iconScale: 7, text: d.text });
  };

  Inv.showBouquet = function () {
    var cfg = Save.state.bouquet; if (!cfg) return;
    var A = DNY.Ascii, raf = 0, view;
    var api = UI.modal({
      label: 'Your bouquet', dark: true,
      build: function (api) {
        var c = UI.el('div', 'center', api.frame);
        var cv = UI.el('canvas', null, c); cv.setAttribute('role', 'img');
        cv.setAttribute('aria-label', 'Your bouquet: ' + cfg.flowers.length + ' flowers in wrapping paper');
        var vw = Math.min(window.innerWidth * 0.8, (window.innerHeight - 220) * 0.7, 460);
        view = new A.View(cv, A.BOUQ.cols, A.BOUQ.rows); view.resize(vw, vw / 0.7);
        var grid = new A.Grid(A.BOUQ.cols, A.BOUQ.rows);
        var t0 = performance.now(), last = 0;
        (function loop(now) {
          if (api.closed) return;
          if (now - last > 70 || DNY.Game.reduce) { A.renderBouquet(grid, cfg, now - t0, { sway: DNY.Game.reduce ? 0 : 1 }); view.draw(grid); last = now; }
          raf = requestAnimationFrame(loop);
        })(performance.now());
        api.foot().appendChild(UI.btn({ icon: 'save', aria: 'Save the bouquet as a picture', cls: 'pxbtn gold', scale: 3, onClick: function () { Inv.exportBouquet(); } }));
      },
      onClose: function () { cancelAnimationFrame(raf); }
    });
    return api;
  };

  Inv.exportBouquet = function () {
    var cfg = Save.state.bouquet; if (!cfg) return;
    var url = DNY.Ascii.exportBouquet(cfg, DNY.data.birthday.recipient + '  ' + DNY.data.birthday.dateShort);
    try {
      var a = document.createElement('a');
      fetch(url).then(function (r) { return r.blob(); }).then(function (b) {
        a.href = URL.createObjectURL(b); a.download = 'my-bouquet.png';
        document.body.appendChild(a); a.click();
        setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
      }).catch(function () { window.open(url, '_blank'); });
    } catch (e) { window.open(url, '_blank'); }
  };

  /* ---------- receipt ---------- */
  Inv.restaurant = function () { return DNY.data.birthday.restaurantName || 'KOTO SUSHI'; };

  Inv.buildReceipt = function (d, animate) {
    var r = UI.el('div', 'receipt' + (animate ? ' printout' : ''));
    var h = UI.el('div', 'head', r);
    h.innerHTML = '';
    h.appendChild(px.pxText(Inv.restaurant(), { scale: 3, color: '#1d1d1d', shadow: 'rgba(0,0,0,0)' }));
    var sub = UI.el('div', 'row', r); sub.style.justifyContent = 'center'; sub.style.fontSize = '11px';
    sub.textContent = (DNY.data.birthday.dateShort || '') + ' · TABLE 18 · #' + d.no;
    UI.el('div', 'rule', r);
    d.items.forEach(function (it) {
      var row = UI.el('div', 'row', r);
      var n = UI.el('span', null, row); n.textContent = it.name;
      var p = UI.el('span', null, row); p.textContent = it.price;
    });
    UI.el('div', 'rule', r);
    var tr = UI.el('div', 'row', r); tr.style.fontWeight = 'bold';
    UI.el('span', null, tr).textContent = 'TOTAL'; UI.el('span', null, tr).textContent = d.total;
    if (typeof d.stars === 'number') {
      var sr = UI.el('div', 'row', r); sr.style.justifyContent = 'center'; sr.style.letterSpacing = '3px';
      var n9 = Math.max(0, Math.min(9, d.stars)); sr.textContent = 'CHEF SCORE  ' + '*'.repeat(n9) + '.'.repeat(9 - n9);
    }
    UI.el('div', 'rule', r);
    var m = UI.el('div', 'msg' + (UI.isPlaceholder(d.msg) ? ' placeholder-note' : ''), r);
    m.textContent = d.msg;
    return r;
  };

  Inv.showReceipt = function (d, animate, opts) {
    if (!d) return;
    opts = opts || {};
    return UI.modal({
      label: 'Sushi receipt', dark: true,
      build: function (api) {
        var c = UI.el('div', 'center', api.frame);
        c.appendChild(Inv.buildReceipt(d, animate));
        if (opts.afterPrint) setTimeout(function () { if (!api.closed) opts.afterPrint(c, api); }, DNY.Game.reduce ? 200 : 1900);
        else if (d.memory) c.appendChild(UI.memoryCard(d.memory));
      },
      onClose: opts.onClose
    });
  };

  DNY.Inventory = Inv;
})(window.DNY = window.DNY || {});
