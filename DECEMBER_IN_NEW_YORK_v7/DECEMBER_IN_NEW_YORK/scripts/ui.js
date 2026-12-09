/* ============================================================
   ui.js — dialogs, pixel buttons, memory polaroids, notes, letter text.
   Accessible: real <button>s, role="dialog", focus trap, Escape closes,
   focus returns to where it came from.
   ============================================================ */
(function (DNY) {
  'use strict';
  var px = DNY.px, P = DNY.P;

  var UI = { stack: [] };
  var root = function () { return document.getElementById('modalRoot'); };

  UI.el = function (tag, cls, parent) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (parent) parent.appendChild(e);
    return e;
  };

  UI.announce = function (msg) {
    var l = document.getElementById('live'); if (!l) return;
    l.textContent = ''; setTimeout(function () { l.textContent = msg; }, 30);
  };

  UI.isPlaceholder = function (s) { return typeof s === 'string' && /^\s*\[EDIT/i.test(s); };

  /* ---------- pixel button ---------- */
  // opts: icon, label (drawn with the pixel font), aria, cls, scale, onClick, disabled
  UI.btn = function (opts) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = (opts.cls ? opts.cls : 'pxbtn');
    if (opts.icon) b.appendChild(px.pxIcon(opts.icon, opts.scale || 3));
    if (opts.label) b.appendChild(px.pxText(opts.label, { scale: opts.textScale || 2 }));
    b.setAttribute('aria-label', opts.aria || opts.label || opts.icon || 'button');
    if (opts.disabled) b.disabled = true;
    if (opts.onClick) b.addEventListener('click', function (e) { DNY.Audio.unlock(); DNY.Audio.sfx('click'); opts.onClick(e, b); });
    return b;
  };

  /* ---------- modal ---------- */
  // opts: label (aria), dark, build(api), onClose, close (bool), backdropClose (bool), cls
  UI.modal = function (opts) {
    opts = opts || {};
    var opener = document.activeElement;
    var back = UI.el('div', 'backdrop');
    var dlg = UI.el('div', 'dialog' + (opts.dark ? ' dark' : '') + (opts.cls ? ' ' + opts.cls : ''), back);
    dlg.setAttribute('role', 'dialog'); dlg.setAttribute('aria-modal', 'true');
    dlg.setAttribute('aria-label', opts.label || 'Dialog');
    var frame = UI.el('div', 'frame' + (opts.dark ? ' dark' : '') + (opts.frameCls ? ' ' + opts.frameCls : ''), dlg);
    var foot = null;
    var api = { el: back, dlg: dlg, frame: frame, closed: false };
    api.foot = function () { if (!foot) foot = UI.el('div', 'dialog-foot', dlg); return foot; };
    api.close = function (silent) {
      if (api.closed) return; api.closed = true;
      var i = UI.stack.indexOf(api); if (i >= 0) UI.stack.splice(i, 1);
      if (back.parentNode) back.parentNode.removeChild(back);
      if (!silent) DNY.Audio.sfx('close');
      if (opener && opener.focus && document.body.contains(opener)) { try { opener.focus({ preventScroll: true }); } catch (e) {} }
      if (opts.onClose) opts.onClose(api);
    };
    if (opts.close !== false) {
      var cb = UI.btn({ icon: 'close', aria: 'Close', cls: 'pxbtn dialog-close', scale: 3, onClick: function () { api.close(); } });
      cb.style.minWidth = '48px'; cb.style.minHeight = '48px'; cb.style.padding = '0';
      dlg.appendChild(cb);
      api.closeBtn = cb;
    }
    if (opts.backdropClose !== false) back.addEventListener('pointerdown', function (e) { if (e.target === back) api.close(); });
    if (opts.build) opts.build(api);
    root().appendChild(back);
    UI.stack.push(api);
    DNY.Audio.sfx('open');
    // focus first sensible control
    setTimeout(function () {
      var f = opts.focus ? dlg.querySelector(opts.focus) : (foot && foot.querySelector('button')) || dlg.querySelector('.frame button') || api.closeBtn;
      if (f && f.focus) { try { f.focus({ preventScroll: true }); } catch (e) {} }
    }, 30);
    return api;
  };

  UI.closeTop = function () {
    var t = UI.stack[UI.stack.length - 1];
    if (t) { t.close(); return true; }
    return false;
  };
  UI.closeAll = function () { while (UI.stack.length) UI.stack[UI.stack.length - 1].close(true); };

  // trap Tab inside the top dialog
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Tab' || !UI.stack.length) return;
    var top = UI.stack[UI.stack.length - 1];
    var f = top.dlg.querySelectorAll('button:not([disabled]), input, [tabindex]:not([tabindex="-1"]), textarea, a[href]');
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (!top.dlg.contains(document.activeElement)) { first.focus(); e.preventDefault(); return; }
    if (e.shiftKey && document.activeElement === first) { last.focus(); e.preventDefault(); }
    else if (!e.shiftKey && document.activeElement === last) { first.focus(); e.preventDefault(); }
  });

  UI.confirm = function (opts) {
    return UI.modal({
      label: opts.label || 'Are you sure?', dark: true, close: false, backdropClose: true,
      build: function (api) {
        var c = UI.el('div', 'center', api.frame);
        if (opts.icon) c.appendChild(px.pxIcon(opts.icon, 8));
        if (opts.text) { var p = UI.el('p', 'caps', c); p.textContent = opts.text; p.style.maxWidth = '30ch'; p.style.lineHeight = '1.6'; }
        var f = api.foot();
        f.appendChild(UI.btn({ icon: 'check', aria: opts.yesAria || 'Yes', cls: 'pxbtn primary big', scale: 4, onClick: function () { api.close(true); opts.onYes && opts.onYes(); } }));
        f.appendChild(UI.btn({ icon: 'close', aria: opts.noAria || 'No', cls: 'pxbtn big', scale: 4, onClick: function () { api.close(); } }));
      },
      focus: '.dialog-foot .pxbtn:last-child'
    });
  };

  /* ---------- rich text (letters, notes) ---------- */
  UI.richText = function (src, cls) {
    var wrap = document.createElement('div');
    wrap.className = 'paper-text' + (cls ? ' ' + cls : '');
    var blocks = String(src).replace(/\r/g, '').split(/\n{2,}/);
    blocks.forEach(function (blk) {
      if (/^\s*---+\s*$/.test(blk)) { wrap.appendChild(document.createElement('hr')); return; }
      var p = document.createElement('p');
      var parts = blk.split(/(\*\*[^*]+\*\*|\*[^*\n]+\*)/g);
      parts.forEach(function (part) {
        if (!part) return;
        var m;
        if ((m = /^\*\*([^*]+)\*\*$/.exec(part))) { var b = document.createElement('b'); b.textContent = m[1]; p.appendChild(b); }
        else if ((m = /^\*([^*\n]+)\*$/.exec(part))) { var em = document.createElement('em'); em.textContent = m[1]; p.appendChild(em); }
        else p.appendChild(document.createTextNode(part));
      });
      wrap.appendChild(p);
    });
    return wrap;
  };

  // text that may be an unfilled placeholder: dashed outline + pencil
  UI.editableText = function (text, cls) {
    var holder = document.createElement('div');
    if (UI.isPlaceholder(text)) {
      holder.className = 'placeholder-note';
      holder.style.padding = '10px 12px';
      holder.appendChild(px.pxIcon('pencil', 3, 'pencil'));
    }
    var span = UI.richText(text, cls);
    span.style.display = UI.isPlaceholder(text) ? 'inline' : 'block';
    if (UI.isPlaceholder(text)) { var p = span.querySelector('p'); if (p) p.style.display = 'inline'; }
    holder.appendChild(span);
    return holder;
  };

  /* ---------- notes ---------- */
  // opts: icon, lines (array) or text, hand, label, actions:[{icon,aria,onClick}]
  UI.note = function (opts) {
    return UI.modal({
      label: opts.label || 'Note',
      build: function (api) {
        var c = UI.el('div', 'note-card center', api.frame);
        if (opts.icon) c.appendChild(px.pxIcon(opts.icon, opts.iconScale || 7));
        var body = UI.el('div', null, c);
        body.style.textAlign = 'center'; body.style.maxWidth = '34ch';
        var text = opts.text || (opts.lines || []).join('\n');
        body.appendChild(UI.editableText(text, opts.hand === false ? '' : 'hand'));
        if (opts.extra) opts.extra(c, api);
        if (opts.actions && opts.actions.length) {
          var f = api.foot();
          opts.actions.forEach(function (a) {
            f.appendChild(UI.btn({ icon: a.icon, label: a.label, aria: a.aria, cls: 'pxbtn ' + (a.cls || 'primary'), scale: a.scale || 3, onClick: function () { api.close(true); a.onClick && a.onClick(api); } }));
          });
        }
      },
      onClose: opts.onClose
    });
  };

  /* ---------- memories (photos) ---------- */
  UI.getMemory = function (id) {
    var list = (DNY.data && DNY.data.memories) || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return { id: id, image: 'assets/photos/' + id + '.jpg', caption: '[EDIT: add this memory to data/memories.js]', location: '', reveal: 'fade' };
  };

  UI.memoryImages = function (m) {
    var list = (m.images && m.images.length) ? m.images.slice() : (m.image ? [m.image] : []);
    return list.filter(Boolean);
  };

  function loadInto(slot, src, alt, cls) {
    var img = new Image(); img.alt = alt; img.decoding = 'async';
    img.onload = function () { slot.innerHTML = ''; slot.appendChild(img); if (cls) img.className = cls; };
    img.onerror = function () {
      slot.innerHTML = '';
      var ms = UI.el('div', 'missing', slot);
      ms.appendChild(px.pxIcon('photo', 5));
      ms.appendChild(px.pxText('ADD PHOTO', { scale: 2, color: P.gold }));
      var tag = UI.el('div', 'path-tag', ms); tag.textContent = src;
    };
    img.src = (DNY.Content && DNY.Content.src) ? DNY.Content.src(src) : src;
  }

  UI.memoryCard = function (id) {
    var m = UI.getMemory(id), imgs = UI.memoryImages(m), layout = m.layout || 'single';
    if (imgs.length < 2) layout = 'single';
    var fig = UI.el('figure', 'polaroid mem-' + layout); fig.style.margin = '0 auto';
    var pic = UI.el('div', 'pic', fig);
    var cap = UI.el('figcaption', 'cap', fig);
    if (UI.isPlaceholder(m.caption)) { cap.className = 'cap placeholder-note'; }
    cap.textContent = m.caption || '';
    if (m.location) { var loc = UI.el('div', 'loc', fig); loc.textContent = m.location; }
    var alt = m.caption && !UI.isPlaceholder(m.caption) ? m.caption : 'A photo from the story';

    if (layout === 'single') {
      if (!imgs.length) loadInto(pic, '', alt); else loadInto(pic, imgs[0], alt, m.reveal === 'polaroid' ? 'developing' : '');
    } else if (layout === 'photostrip') {
      fig.style.maxWidth = '210px';
      pic.style.cssText = 'display:flex;flex-direction:column;gap:6px;background:#17131a;padding:8px 8px 14px;aspect-ratio:auto;height:auto';
      imgs.slice(0, 4).forEach(function (src) {
        var s = UI.el('div', 'strip-slot', pic); s.style.cssText = 'width:100%;aspect-ratio:4/3;overflow:hidden;background:#243a50';
        loadInto(s, src, alt, m.reveal === 'polaroid' ? 'developing' : ''); s.className += ' strip-slot';
      });
    } else if (layout === 'collage') {
      fig.style.maxWidth = '320px';
      var n = Math.min(imgs.length, 6), cols = n <= 4 ? 2 : 3;
      pic.style.cssText = 'display:grid;grid-template-columns:repeat(' + cols + ',1fr);gap:5px;aspect-ratio:auto;height:auto;background:#f6f0e2;padding:6px';
      imgs.slice(0, n).forEach(function (src, i) {
        var s = UI.el('div', 'collage-slot', pic);
        s.style.cssText = 'aspect-ratio:1/1;overflow:hidden;background:#243a50;border:3px solid #fff;box-shadow:0 2px 0 rgba(0,0,0,.3);transform:rotate(' + [-2, 1.5, 2, -1.5, 1, -2.5][i] + 'deg)';
        loadInto(s, src, alt, '');
      });
    } else { // polaroids: a little fan of instant photos
      fig.style.maxWidth = '300px';
      pic.style.cssText = 'position:relative;aspect-ratio:auto;height:' + (imgs.length > 2 ? 250 : 200) + 'px;background:transparent';
      imgs.slice(0, 4).forEach(function (src, i, arr) {
        var s = UI.el('div', 'fan-slot', pic), w = 138;
        s.style.cssText = 'position:absolute;width:' + w + 'px;aspect-ratio:1/1;overflow:hidden;background:#243a50;border:6px solid #f6f0e2;border-bottom-width:22px;box-shadow:0 3px 0 rgba(0,0,0,.35);left:' + (i % 2 ? 'auto' : '0') + ';right:' + (i % 2 ? '0' : 'auto') + ';top:' + (Math.floor(i / 2) * 78 + (i % 2) * 14) + 'px;transform:rotate(' + [-5, 4, 3, -3][i] + 'deg);z-index:' + (i + 1);
        loadInto(s, src, alt, '');
      });
    }
    if (m.reveal === 'slide') fig.classList.add('slide-in');
    if (m.reveal === 'fade') fig.style.animation = 'fadein 1s steps(6) 1 both';
    return fig;
  };

  UI.showMemory = function (id, opts) {
    opts = opts || {};
    DNY.Save.discover(id);
    return UI.modal({
      label: 'A memory', dark: true,
      build: function (api) {
        var c = UI.el('div', 'center', api.frame);
        c.appendChild(UI.memoryCard(id));
        if (opts.extra) opts.extra(c, api);
      },
      onClose: opts.onClose
    });
  };

  /* ---------- ticket close-up (drawn, not typed) ---------- */
  UI.ticketCanvas = function (no) {
    var B = DNY.data.birthday;
    var W = 112, H = 52, c = px.makeCanvas(W, H), g = c.g;
    // base
    px.R(g, 0, 0, W, H, P.cream);
    px.R(g, 0, 0, W, 1, '#fff'); px.R(g, 0, H - 1, W, 1, P.creamDeep);
    // notched ends
    px.circle(g, 0, H / 2, 4, 'rgba(0,0,0,0)'); g.clearRect(0, H / 2 - 4, 4, 9); g.clearRect(W - 4, H / 2 - 4, 4, 9);
    // top band
    px.R(g, 0, 0, W, 11, P.burgundy);
    px.text(g, 'RAIL TICKET', 5, 3, P.cream, 1);
    px.text(g, 'SINGLE RIDE', W - 5, 3, P.goldPale, 1, { align: 'right' });
    // magnetic strip
    px.R(g, 0, 42, W, 6, '#2a2022'); for (var i = 0; i < W; i += 3) px.PX(g, i, 44, '#3b2f31');
    // fields
    px.text(g, B.recipient, 6, 16, P.ink, 2);
    px.text(g, B.city.replace(' CITY', ''), 6, 29, P.burgundy, 1);
    px.text(g, B.dateShort, 6, 36, P.slate, 1);
    // line bullet
    px.circle(g, W - 17, 27, 9, P.gold); px.circle(g, W - 17, 27, 7, P.burgundy);
    px.text(g, 'NY', W - 17, 24, P.cream, 1, { align: 'center' });
    // number
    px.text(g, no, W - 5, 36, P.ink, 1, { align: 'right' });
    // perforation
    for (var y = 12; y < 40; y += 3) px.PX(g, 56, y, P.creamDeep);
    // star stamp
    px.sparkle(g, 48, 24, 2, P.gold);
    return c.c;
  };
  UI.showTicket = function () {
    var no = DNY.Save.state.ticketNo || 'NY-0000-0000';
    return UI.modal({
      label: 'Your subway ticket', dark: true,
      build: function (api) {
        var c = UI.el('div', 'center ticket-view', api.frame);
        var cv = UI.ticketCanvas(no); cv.className = 'sprite-canvas';
        cv.style.width = 'min(86vw, 520px)'; cv.style.height = 'auto';
        c.appendChild(cv);
        var s = UI.el('span', 'sr-only', c); s.textContent = 'Ticket for ' + DNY.data.birthday.recipient + ', New York, ' + DNY.data.birthday.dateLine + ', number ' + no;
      }
    });
  };

  /* ---------- flying pickup animation ---------- */
  // from: {x,y} screen px, icon: canvas, toEl: element to land on
  UI.fly = function (icon, from, toEl, scale, done) {
    var layer = document.getElementById('flyRoot');
    var cv = document.createElement('canvas'); cv.width = icon.width; cv.height = icon.height;
    cv.getContext('2d').drawImage(icon, 0, 0);
    cv.className = 'fly';
    var s = scale || 4, w = icon.width * s, h = icon.height * s;
    cv.style.width = w + 'px'; cv.style.height = h + 'px';
    cv.style.left = (from.x - w / 2) + 'px'; cv.style.top = (from.y - h / 2) + 'px';
    layer.appendChild(cv);
    var to = toEl ? toEl.getBoundingClientRect() : { left: window.innerWidth - 60, top: window.innerHeight - 60, width: 40, height: 40 };
    var dx = to.left + to.width / 2 - from.x, dy = to.top + to.height / 2 - from.y;
    var reduce = DNY.Game && DNY.Game.reduce;
    requestAnimationFrame(function () { requestAnimationFrame(function () {
      cv.style.transform = 'translate(' + dx + 'px,' + dy + 'px) scale(' + (reduce ? 1 : 0.5) + ')';
      cv.style.opacity = '0.0';
    }); });
    setTimeout(function () { if (cv.parentNode) cv.parentNode.removeChild(cv); if (done) done(); }, reduce ? 200 : 1000);
  };

  UI.slider = function (value, onInput, label) {
    var r = document.createElement('input');
    r.type = 'range'; r.min = 0; r.max = 100; r.value = Math.round(value * 100); r.className = 'range';
    r.setAttribute('aria-label', label || 'Volume');
    r.addEventListener('input', function () { onInput(r.value / 100); });
    return r;
  };

  DNY.UI = UI;
})(window.DNY = window.DNY || {});
