/* ============================================================
   renderer.js — pixel-art toolkit
   - palette
   - seeded random
   - bitmap fonts (3x5) so every label is drawn, not typed
   - sprite helpers + pixel icon set (data URLs for buttons)
   - small drawing primitives used by every scene
   ============================================================ */
(function (DNY) {
  'use strict';

  var P = {
    midnight: '#18232F', navy: '#111B29', slate: '#283D52',
    pink: '#E8A2B7', gold: '#E9C77D', sage: '#9DB9AA',
    cream: '#F0E8D8', burgundy: '#713545',
    // supporting tones derived from the palette
    ink: '#0A1018', slate2: '#1F3043', slate3: '#3B5570', slate4: '#54718D',
    goldDeep: '#C79A4A', goldPale: '#F6E3B0', pinkDeep: '#B9647F', pinkPale: '#F5CFDA',
    sageDeep: '#5F8573', sageDark: '#35574A', red: '#9E2A3E', redDeep: '#5E1827',
    creamDeep: '#CDBFA4', wood: '#6B4430', woodDark: '#43291C', woodLight: '#92613F',
    taxi: '#E6B52C', taxiDark: '#A97C16'
  };

  // ---------- seeded random (mulberry32) ----------
  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function ease(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function easeOut(t) { t = clamp(t, 0, 1); return 1 - Math.pow(1 - t, 3); }

  function hex2rgb(h) {
    h = h.replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function mix(c1, c2, t) {
    var a = hex2rgb(c1), b = hex2rgb(c2);
    return 'rgb(' + Math.round(lerp(a[0], b[0], t)) + ',' + Math.round(lerp(a[1], b[1], t)) + ',' + Math.round(lerp(a[2], b[2], t)) + ')';
  }
  function rgba(c, al) {
    var a = hex2rgb(c);
    return 'rgba(' + a[0] + ',' + a[1] + ',' + a[2] + ',' + al + ')';
  }

  function makeCanvas(w, h) {
    var c = document.createElement('canvas');
    c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h));
    var g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    return { c: c, g: g };
  }

  // ---------- drawing primitives (all integer pixel work) ----------
  function R(g, x, y, w, h, col) { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
  function PX(g, x, y, col) { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), 1, 1); }

  // 4x4 Bayer matrix for ordered dithering
  var BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

  // Dithered vertical gradient between two colours (banded, pixel-art style)
  function ditherGradient(g, x, y, w, h, c1, c2, steps) {
    steps = steps || 6;
    var a = hex2rgb(c1), b = hex2rgb(c2);
    for (var s = 0; s < steps; s++) {
      var t = s / (steps - 1);
      g.fillStyle = 'rgb(' + Math.round(lerp(a[0], b[0], t)) + ',' + Math.round(lerp(a[1], b[1], t)) + ',' + Math.round(lerp(a[2], b[2], t)) + ')';
      var y0 = y + Math.floor(h * s / steps), y1 = y + Math.floor(h * (s + 1) / steps);
      g.fillRect(x, y0, w, y1 - y0);
      // dither seam into next band
      if (s < steps - 1) {
        var t2 = (s + 1) / (steps - 1);
        g.fillStyle = 'rgb(' + Math.round(lerp(a[0], b[0], t2)) + ',' + Math.round(lerp(a[1], b[1], t2)) + ',' + Math.round(lerp(a[2], b[2], t2)) + ')';
        for (var yy = y1 - 3; yy < y1; yy++) {
          for (var xx = 0; xx < w; xx++) {
            var th = BAYER[((yy & 3) << 2) | ((x + xx) & 3)] / 16;
            if (th < (yy - (y1 - 3) + 1) / 4 * 0.9) g.fillRect(x + xx, yy, 1, 1);
          }
        }
      }
    }
  }

  // Filled ellipse (pixel perfect-ish)
  function ellipse(g, cx, cy, rx, ry, col) {
    g.fillStyle = col;
    for (var y = -ry; y <= ry; y++) {
      var k = Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry + 0.0001)));
      var w = Math.round(rx * k);
      g.fillRect(Math.round(cx - w), Math.round(cy + y), w * 2 + 1, 1);
    }
  }
  function circle(g, cx, cy, r, col) { ellipse(g, cx, cy, r, r, col); }

  function line(g, x0, y0, x1, y1, col) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    var dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, err = dx + dy;
    g.fillStyle = col;
    for (var i = 0; i < 2000; i++) {
      g.fillRect(x0, y0, 1, 1);
      if (x0 === x1 && y0 === y1) break;
      var e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
  }

  // ---------- bitmap font (3x5) ----------
  var FONT = {
    'A': '010101111101101', 'B': '110101110101110', 'C': '011100100100011', 'D': '110101101101110',
    'E': '111100110100111', 'F': '111100110100100', 'G': '011100101101011', 'H': '101101111101101',
    'I': '111010010010111', 'J': '001001001101010', 'K': '101101110101101', 'L': '100100100100111',
    'M': '101111111101101', 'N': '111101101101101', 'O': '010101101101010', 'P': '110101110100100',
    'Q': '010101101111011', 'R': '110101110101101', 'S': '011100010001110', 'T': '111010010010010',
    'U': '101101101101111', 'V': '101101101101010', 'W': '101101111111101', 'X': '101101010101101',
    'Y': '101101010010010', 'Z': '111001010100111',
    '0': '111101101101111', '1': '010110010010111', '2': '110001010100111', '3': '110001010001110',
    '4': '101101111001001', '5': '111100110001110', '6': '011100111101111', '7': '111001010010010',
    '8': '111101111101111', '9': '111101111001110',
    '.': '000000000000010', ',': '000000000010100', '!': '010010010000010', '?': '110001010000010',
    ':': '000010000010000', '-': '000000111000000', '/': '001001010100100', '°': '111101111000000',
    '#': '101111101111101', "'": '010010000000000', '+': '000010111010000', '*': '101010111010101',
    '&': '010101010101011', '(': '010100100100010', ')': '010001001001010', ' ': '000000000000000',
    '=': '000111000111000', '_': '000000000000111', '<': '001010100010001', '>': '100010001010100',
    '%': '101001010100101', '$': '011110010011110', '"': '101101000000000', '@': '010101111100011',
    '[': '110100100100110', ']': '011001001001011', '—': '000000111000000', ';': '000010000010100'
  };

  // wider glyphs for the letters a 3px grid cannot draw clearly
  var FONTW = {
    'N': ['1001', '1101', '1011', '1001', '1001'],
    'M': ['10001', '11011', '10101', '10001', '10001'],
    'W': ['10001', '10001', '10101', '10101', '01010']
  };
  function glyphRows(ch) {
    if (FONTW[ch]) return FONTW[ch];
    var gl = FONT[ch] || (ch === ' ' ? null : FONT['?']);
    if (!gl) return null;
    var rows = [];
    for (var r = 0; r < 5; r++) rows.push(gl.substr(r * 3, 3));
    return rows;
  }
  function advance(ch) { var r = glyphRows(ch); return (r ? r[0].length : 3) + 1; }

  function textWidth(str, scale) {
    str = String(str).toUpperCase();
    var w = 0;
    for (var i = 0; i < str.length; i++) w += advance(str[i]);
    return Math.max(0, w - 1) * (scale || 1);
  }

  function text(g, str, x, y, col, scale, opts) {
    scale = scale || 1; str = String(str).toUpperCase();
    opts = opts || {};
    if (opts.align === 'center') x -= Math.floor(textWidth(str, scale) / 2);
    else if (opts.align === 'right') x -= textWidth(str, scale);
    x = Math.round(x); y = Math.round(y);
    if (opts.shadow) textRaw(g, str, x + scale, y + scale, opts.shadow, scale);
    textRaw(g, str, x, y, col, scale);
  }
  function textRaw(g, str, x, y, col, scale) {
    g.fillStyle = col;
    var cx = x;
    for (var i = 0; i < str.length; i++) {
      var rows = glyphRows(str[i]);
      if (rows) {
        for (var r = 0; r < 5; r++) for (var c = 0; c < rows[r].length; c++)
          if (rows[r].charCodeAt(c) === 49) g.fillRect(cx + c * scale, y + r * scale, scale, scale);
      }
      cx += advance(str[i]) * scale;
    }
  }

  // ---------- sprites from string art ----------
  function sprite(rows, pal) {
    var h = rows.length, w = 0, i, x, y;
    for (i = 0; i < h; i++) w = Math.max(w, rows[i].length);
    var cv = makeCanvas(w, h);
    for (y = 0; y < h; y++) {
      for (x = 0; x < rows[y].length; x++) {
        var ch = rows[y][x];
        if (ch === '.' || ch === ' ') continue;
        var col = pal[ch];
        if (!col) continue;
        cv.g.fillStyle = col; cv.g.fillRect(x, y, 1, 1);
      }
    }
    return cv.c;
  }

  // ---------- pixel icon set ----------
  var ICONS = {}, iconCache = {};
  var IP = { k: P.ink, c: P.cream, g: P.gold, G: P.goldDeep, p: P.pink, P: P.pinkDeep, s: P.sage, S: P.sageDeep,
             b: P.burgundy, r: P.red, w: '#FFFFFF', n: P.slate3, N: P.slate2, y: P.taxi, d: P.creamDeep, o: P.wood, O: P.woodLight };

  ICONS.map = [
    '............',
    '.kkkkkkkkkk.', 'kcccgcccsck.'
  ];
  // helper to build icons more compactly
  function defIcon(name, rows, pal) { ICONS[name] = { rows: rows, pal: pal || IP }; }

  defIcon('map', [
    '..............',
    '.nn.nnnn.nnn..',
    '.nccnccccnccn.',
    '.nccnccccnccn.',
    '.nccnccccnccn.',
    '.ncgnccscnccn.',
    '.nccnccccnccn.',
    '.nccnccccnccn.',
    '.nn.nnnn.nnn..',
    '..............'
  ]);
  ICONS.map.rows = [
    '..............',
    '.kkkkkkkkkkkk.',
    '.kccckcccckck.',
    '.kcpckcccckck.',
    '.kcccksccckgk.',
    '.kcccksscckck.',
    '.kccckcccckck.',
    '.kkkkkkkkkkkk.',
    '..............'
  ];
  defIcon('sound', [
    '..............',
    '......k.......',
    '.....kc...k...',
    '.kkkkcc....k..',
    '.kccccc.k..k..',
    '.kccccc.k..k..',
    '.kkkkcc....k..',
    '.....kc...k...',
    '......k.......'
  ]);
  defIcon('mute', [
    '..............',
    '......k.......',
    '.....kc.......',
    '.kkkkcc.k...k.',
    '.kccccc..k.k..',
    '.kccccc...k...',
    '.kkkkcc..k.k..',
    '.....kc.k...k.',
    '......k.......'
  ]);

  defIcon('maximize', [
    '..............',
    '.kkkk....kkkk.',
    '.kccc....cccK.'.replace('K','k'),
    '.kc........ck.',
    '.kc........ck.',
    '..............',
    '..............',
    '.kc........ck.',
    '.kc........ck.',
    '.kccc....cccK.'.replace('K','k'),
    '.kkkk....kkkk.'
  ]);
  defIcon('heart', [
    '..............',
    '..kkk...kkk...',
    '.kppPk.kppPk..',
    '.kpppPkpppPk..',
    '.kppppppppPk..',
    '..kppppppPk...',
    '...kppppPk....',
    '....kppPk.....',
    '.....kPk......',
    '......k.......'
  ]);
  defIcon('taxi', [
    '..............',
    '.....kkkk.....',
    '....kyyyyk....',
    '..kkkyyyykkk..',
    '.kyyyyyyyyyyk.',
    '.kyywyyyywyyk.',
    '.kyyyyyyyyyyk.',
    '.kkkkkkkkkkkk.',
    '..kk.kk.kk.kk.'.replace('..kk.kk.kk.kk.','..kkk....kkk..'),
    '..............'
  ], { k: P.ink, y: P.taxi, w: P.goldPale });
  defIcon('phone-end', [
    '..............',
    '..kkkkkkkkkk..',
    '.kccccccccccK.'.replace('K','k'),
    '.kcckkkkkkcck.',
    '..kck....kck..',
    '...kk....kk...',
    '..............'
  ]);
  defIcon('unlock', [
    '....kkkk......',
    '...kccccK.....'.replace('K','k'),
    '...kc..ck.....',
    '...kc..ck.....',
    '..kkkkkkkkk...',
    '..kggggggck...',
    '..kggkkggck...',
    '..kggkkggck...',
    '..kggggggck...',
    '..kkkkkkkkk...'
  ], { k: P.ink, c: P.cream, g: P.gold });
  defIcon('gear', [
    '......kk......',
    '..k..kccx..k..',
    '.kckkccccckkc.',
    '..kcccckcccck.',
    '.kcccckkkcccc.',
    '.kcccckkkcccc.',
    '..kcccckccckk.',
    '.kckkccccckkc.',
    '..k..kccx..k..',
    '......kk......'
  ], { k: P.ink, c: P.cream, x: P.cream });
  defIcon('bag', [
    '..............',
    '.....kkkk.....',
    '....k....k....',
    '....k....k....',
    '..kkkkkkkkkk..',
    '..kooooooook..',
    '..koOOOOOOok..',
    '..koOOggOOok..',
    '..koOOOOOOok..',
    '..kooooooook..',
    '..kkkkkkkkkk..'
  ]);
  defIcon('ticket', [
    '................',
    '.kkkkkkkkkkkkk..',
    'kcccccccccgcccc.'.slice(0, 15),
  ]);
  ICONS.ticket.rows = [
    '................',
    '.kkkkkkkkkkkkkk.',
    'kccccccccgcccccK'.replace('K', 'k'),
    'kcbbbbbccgccccck',
    'kccccccccgcccccK'.replace('K', 'k'),
    'kcbbbccccgcsscck',
    'kccccccccgcccccK'.replace('K', 'k'),
    '.kkkkkkkkkkkkkk.'
  ];
  defIcon('receipt', [
    '..............',
    '..kkkkkkkkkk..',
    '..kccccccccck.',
    '..kcnnnncccck.',
    '..kccccccccck.',
    '..kcnnnnnnnck.',
    '..kcnnnncccck.',
    '..kccccccccck.',
    '..kcnnnnnccck.',
    '..kccccccccck.',
    '..kckckckckck.',
    '..k.k.k.k.k.k.'
  ]);
  defIcon('present1', [
    '..............',
    '....pp..pp....',
    '...p..pp..p...',
    '....pppppp....',
    '..kkkkggkkkk..',
    '..kPPPggPPPk..',
    '..kPPPggPPPk..',
    '..kggggggggk..',
    '..kPPPggPPPk..',
    '..kPPPggPPPk..',
    '..kkkkkkkkkk..'
  ]);
  defIcon('present2', [
    '..............',
    '....cc..cc....',
    '...c..cc..c...',
    '....cccccc....',
    '..kkkkrrkkkk..',
    '..kSSSrrSSSk..',
    '..kSSSrrSSSk..',
    '..krrrrrrrrk..',
    '..kSSSrrSSSk..',
    '..kSSSrrSSSk..',
    '..kkkkkkkkkk..'
  ]);
  defIcon('present3', [
    '..............',
    '....gg..gg....',
    '...g..gg..g...',
    '....gggggg....',
    '..kkkkccckkk..',
    '..kbbbcccbbk..',
    '..kbbbcccbbk..',
    '..kcccccccck..',
    '..kbbbcccbbk..',
    '..kbbbcccbbk..',
    '..kkkkkkkkkk..'
  ]);
  defIcon('bouquet', [
    '....rr..cc....',
    '...rRRrcccc...',
    '..cppRRrcCcr..',
    '..ccrrcpppcc..',
    '...ccrRcpcc...',
    '....kkkkkk....',
    '....kdddddk...',
    '.....kdddk....',
    '.....kbbbk....',
    '......kbk.....',
    '......kkk.....'
  ], { k: P.ink, c: P.cream, p: P.pink, r: P.red, R: P.redDeep, C: P.creamDeep, d: P.cream, b: P.burgundy });
  defIcon('fortune', [
    '..............',
    '..............',
    '....kkkkkk....',
    '..kkGGGGGGkk..',
    '.kGggggggggGk.',
    '.kGgggGGgggGk.',
    '..kkGGGGGGkk..',
    '....kkkkkk....',
    '..............'
  ]);
  defIcon('photo', [
    '..............',
    '.kkkkkkkkkkk..',
    '.kcccccccccck.',
    '.kcnnnnnnnnck.',
    '.kcnsssnnnnck.',
    '.kcnsssnpnnck.',
    '.kcnnnnnnnnck.',
    '.kcccccccccck.',
    '.kcccccccccck.',
    '.kkkkkkkkkkk..'
  ]);
  defIcon('note', [
    '..............',
    '.kkkkkkkkkkkk.',
    '.kccccccccccK.'.replace('K', 'k'),
    '.kcckkkkkkcck.',
    '.kccccccccccK.'.replace('K', 'k'),
    '.kcckkkkkccck.',
    '.kccccccccccK.'.replace('K', 'k'),
    '.kcckkkcccccK.'.replace('K', 'k'),
    '.kkkkkkkkkkkk.'
  ]);
  defIcon('joke', [
    '..............',
    '..kkkkkkkkkk..',
    '.kccccccccccK.'.replace('K', 'k'),
    '.kcckccckcckK.'.replace('K', 'k'),
    '.kccccccccccK.'.replace('K', 'k'),
    '.kcckkkkkcckK.'.replace('K', 'k'),
    '..kkkkkckkk...',
    '......kck.....',
    '.......k......'
  ]);
  defIcon('left', [
    '..............',
    '.....k........',
    '....kc........',
    '...kcc.kkkkk..',
    '..kcccccccck..',
    '...kcc.kkkkk..',
    '....kc........',
    '.....k........'
  ]);
  defIcon('right', [
    '..............',
    '........k.....',
    '........ck....',
    '..kkkkk.ccck..',
    '..kcccccccccck'.slice(0, 14),
    '..kkkkk.ccck..',
    '........ck....',
    '........k.....'
  ]);
  ICONS.right.rows = [
    '..............',
    '.......k......',
    '.......ck.....',
    '..kkkkk.ck....',
    '..kcccccccck..',
    '..kkkkk.ck....',
    '.......ck.....',
    '.......k......'
  ];
  ICONS.left.rows = [
    '..............',
    '......k.......',
    '.....kc.......',
    '....kc.kkkkk..',
    '...kcccccccck.',
    '....kc.kkkkk..',
    '.....kc.......',
    '......k.......'
  ];
  defIcon('trash', [
    '..............',
    '....kkkk......',
    '..kkkkkkkkk...',
    '..kccccccck...',
    '...kcnckck....',
    '...kcnckck....',
    '...kcnckck....',
    '...kcnckck....',
    '...kcccccck...',
    '....kkkkkk....'
  ]);
  defIcon('check', [
    '..............',
    '..........k...',
    '.........kg...',
    '........kgk...',
    '.k.....kgk....',
    '.gk...kgk.....',
    '..gk.kgk......',
    '...gkgk.......',
    '....gk........',
    '.....k........'
  ], { k: P.ink, g: P.sage });
  defIcon('close', [
    '..............',
    '..kk......kk..',
    '..kck....kck..',
    '...kck..kck...',
    '....kckkck....',
    '.....kcck.....',
    '....kckkck....',
    '...kck..kck...',
    '..kck....kck..',
    '..kk......kk..'
  ]);
  defIcon('replay', [
    '..............',
    '....kkkkkk....',
    '...kccccccck..',
    '..kck....kck..',
    '..kck....kck..',
    '..kcckkkkcck..',
    '...kk..kcck...',
    '.......kkk....'
  ]);
  ICONS.replay.rows = [
    '..............',
    '....kkkkkk....',
    '..kkcccccckk..',
    '.kcck....kcck.',
    '.kck......kck.',
    '.kck......kck.',
    '.kccck....kck.',
    '..kcccc..kcck.',
    '...kkkkckkkk..',
    '......kcck....',
    '.......kk.....'
  ];
  defIcon('play', [
    '..............',
    '...k..........',
    '...kkk........',
    '...kcckk......',
    '...kccccck....',
    '...kcckk......',
    '...kkk........',
    '...k..........'
  ]);
  defIcon('pause', [
    '..............',
    '..kkk..kkk....',
    '..kck..kck....',
    '..kck..kck....',
    '..kck..kck....',
    '..kck..kck....',
    '..kkk..kkk....'
  ]);
  defIcon('prev', [
    '..............',
    '..k...k.......',
    '..k..kc.......',
    '..k.kcc.......',
    '..kkccc.......',
    '..k.kcc.......',
    '..k..kc.......',
    '..k...k.......'
  ]);
  defIcon('next', [
    '..............',
    '.......k...k..',
    '......ck...k..',
    '......cck..k..',
    '......cccckk..',
    '......cck..k..',
    '......ck...k..',
    '.......k...k..'
  ]);
  ICONS.next.rows = [
    '..............',
    '.k...k........',
    '.ck..k........',
    '.cck.k........',
    '.ccckk........',
    '.cck.k........',
    '.ck..k........',
    '.k...k........'
  ];
  ICONS.prev.rows = [
    '..............',
    '........k...k.',
    '........kc..k.',
    '........kcc.k.',
    '........kcckk.',
    '........kcc.k.',
    '........kc..k.',
    '........k...k.'
  ];
  defIcon('note-music', [
    '..............',
    '....kkkkk.....',
    '....kcccck....',
    '....kk..ck....',
    '....k...ck....',
    '..kkk..kkk....',
    '.kcck.kcck....',
    '..kk...kk.....'
  ]);
  defIcon('save', [
    '..............',
    '..kkkkkkkkk...',
    '..kccccccckk..',
    '..kcnnnnnckk..',
    '..kcnnnnnck...',
    '..kccccccck...',
    '..kcckkkkck...',
    '..kcckcccck...',
    '..kkkkkkkkk...'
  ]);
  defIcon('pencil', [
    '..............',
    '.........kk...',
    '........kgck..',
    '.......kgck...',
    '......kgck....',
    '.....kgck.....',
    '....kgck......',
    '...kkck.......',
    '...kk.........'
  ], { k: P.ink, g: P.gold, c: P.cream });
  defIcon('eye', [
    '..............',
    '....kkkkkk....',
    '..kkccccccckk.',
    '.kcccckkkcccck',
    'kccccckkkccccK'.replace('K', 'k'),
    '.kcccckkkcccck',
    '..kkccccccckk.',
    '....kkkkkk....'
  ]);
  defIcon('envelope', [
    '..............',
    '.kkkkkkkkkkkk.',
    '.kcckccccKcck.'.replace('K', 'k'),
    '.kckcckkcckck.',
    '.kcccckkcccck.',
    '.kccccccccck..'.replace('ck..', 'cck.'),
    '.kccccccccck..'.replace('ck..', 'cck.'),
    '.kkkkkkkkkkkk.'
  ]);
  defIcon('train', [
    '..............',
    '..kkkkkkkkkk..',
    '..kccccccccck.',
    '..kcnnkknnck..',
    '..kcnnkknnck..',
    '..kccccccccck.',
    '..kkkkkkkkkkk.',
    '...kk....kk...'
  ]);
  defIcon('shop', [
    '..............',
    '.ggggggggggg..',
    '.gSgSgSgSgSg..',
    '.kkkkkkkkkkk..',
    '.kcnnkccckck..',
    '.kcnnkcckkck..',
    '.kcnnkcckkck..',
    '.kkkkkkkkkkk..'
  ]);
  defIcon('star', [
    '.......k......',
    '......kgk.....',
    '......kgk.....',
    '.kkkkkkgkkkkk.',
    '..kgggggggk...',
    '...kgggggk....',
    '..kgggkgggk...',
    '..kggk.kggk...',
    '..kk.....kk...'
  ], { k: P.goldDeep, g: P.gold });
  defIcon('lock', [
    '..............',
    '....kkkkkk....',
    '...k......k...',
    '...k......k...',
    '..kkkkkkkkkk..',
    '..knnnnnnnnk..',
    '..knnnkknnnk..',
    '..knnnkknnnk..',
    '..knnnnnnnnk..',
    '..kkkkkkkkkk..'
  ], { k: P.slate2, n: P.slate3 });
  defIcon('arrow-down', [
    '..............',
    '.....kkkk.....',
    '.....kccK.....'.replace('K', 'k'),
    '.....kcck.....',
    '..kkkkcckkkk..',
    '...kcccccck...',
    '....kcccck....',
    '.....kcck.....',
    '......kk......'
  ]);
  defIcon('hand', [
    '..............',
    '....kk........',
    '...kccckkk....',
    '...kcckccckk..',
    '...kcckcckcck.',
    '.kkkcckcckcck.',
    '.kcckccccccck.',
    '..kcccccccck..',
    '...kcccccck...',
    '....kkkkkk....'
  ]);
  defIcon('question', [
    '..............',
    '....kkkkk.....',
    '...kcccccck...',
    '...kkk..kck...',
    '.......kck....',
    '......kck.....',
    '......kck.....',
    '..............',
    '......kck.....',
    '.......k......'
  ]);

  function iconCanvas(name, scale, palOverride) {
    var key = name + '|' + (scale || 1) + '|' + (palOverride ? JSON.stringify(palOverride) : '');
    if (iconCache[key]) return iconCache[key];
    var d = ICONS[name]; if (!d) return null;
    var pal = palOverride || d.pal;
    var s = sprite(d.rows, pal);
    var out = s;
    if (scale && scale > 1) {
      var cv = makeCanvas(s.width * scale, s.height * scale);
      cv.g.imageSmoothingEnabled = false;
      cv.g.drawImage(s, 0, 0, s.width * scale, s.height * scale);
      out = cv.c;
    }
    iconCache[key] = out;
    return out;
  }
  function iconURL(name, scale, pal) { var c = iconCanvas(name, scale, pal); return c ? c.toDataURL() : ''; }

  // A <canvas> element with pixel-font text — used for every label/button caption
  function pxText(str, opts) {
    opts = opts || {};
    var scale = opts.scale || 2, col = opts.color || P.cream;
    var w = textWidth(String(str), 1) + 2, h = 7;
    var c = document.createElement('canvas');
    c.width = w; c.height = h;
    var g = c.getContext('2d'); g.imageSmoothingEnabled = false;
    text(g, str, 1, 1, col, 1, { shadow: opts.shadow || 'rgba(0,0,0,0.55)' });
    c.className = 'pxtext';
    c.style.width = (w * scale) + 'px'; c.style.height = (h * scale) + 'px';
    c.setAttribute('role', 'img');
    c.setAttribute('aria-label', String(str));
    return c;
  }

  function pxIcon(name, scale, extraClass) {
    var src = iconCanvas(name, 1) || iconCanvas('question', 1) || makeCanvas(8, 8).c;
    var c = document.createElement('canvas');
    c.width = src.width; c.height = src.height;
    c.getContext('2d').drawImage(src, 0, 0);
    c.className = 'pxicon' + (extraClass ? ' ' + extraClass : '');
    c.style.width = (src.width * (scale || 3)) + 'px';
    c.style.height = (src.height * (scale || 3)) + 'px';
    c.setAttribute('aria-hidden', 'true');
    return c;
  }

  // ---------- sparkle / ripple helpers drawn straight to the stage ----------
  function sparkle(g, x, y, size, col) {
    R(g, x, y - size, 1, size * 2 + 1, col);
    R(g, x - size, y, size * 2 + 1, 1, col);
  }

  DNY.P = P;

  // little pixel heart centred on (cx,cy); scale 1 = 7px wide
  function heart(g, cx, cy, scale, col) {
    var k = scale || 1, rows = ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000'];
    for (var r = 0; r < rows.length; r++) for (var c = 0; c < 7; c++)
      if (rows[r].charCodeAt(c) === 49) R(g, cx - 3 * k + c * k, cy - 3 * k + r * k, k, k, col);
  }

  DNY.px = {
    rng: rng, clamp: clamp, lerp: lerp, ease: ease, easeOut: easeOut, mix: mix, rgba: rgba, hex2rgb: hex2rgb,
    makeCanvas: makeCanvas, R: R, PX: PX, ellipse: ellipse, circle: circle, line: line,
    ditherGradient: ditherGradient, BAYER: BAYER, text: text, textWidth: textWidth, sprite: sprite,
    icon: iconCanvas, iconURL: iconURL, pxText: pxText, pxIcon: pxIcon, ICONS: ICONS, sparkle: sparkle, heart: heart, defIcon: defIcon
  };
})(window.DNY = window.DNY || {});
