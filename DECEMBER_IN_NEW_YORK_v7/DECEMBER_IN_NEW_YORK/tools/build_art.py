#!/usr/bin/env python3
"""
Builds assets/art/station.js and assets/art/counter.js from the two source pictures.
Not needed to play the game; only run it if you replace the source art.
  python3 tools/build_art.py station_source.webp counter_source.png
The station picture is split into three layers so the train can drive in on its own:
  bg    scenery without the train
  train the train, with the pillars and snow drifts that hide it painted out
  fg    pillars, signal box and snow drifts that stay in front of the train
"""
import sys, io, base64, os
import numpy as np
from PIL import Image

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'art')

def b64(img):
    buf = io.BytesIO(); img.save(buf, 'PNG', optimize=True)
    return 'data:image/png;base64,' + base64.b64encode(buf.getvalue()).decode()

def native(im, k=2, crop_h=None):
    a = np.array(im.convert('RGB')).astype(float)
    if crop_h: a = a[:crop_h]
    H, W, _ = a.shape
    s = a[:H // k * k, :W // k * k].reshape(H // k, k, W // k, k, 3).mean(axis=(1, 3))
    return np.clip(s.round(), 0, 255).astype('uint8')

def station(src):
    base = native(Image.open(src), 2)                    # 144 x 250
    H, W, _ = base.shape
    x0, x1, y0, y1 = 128, W, 59, 118                     # train region
    bg = base.copy()
    # ----- foreground set F
    F = np.zeros((H, W), bool)
    F[y0:y1, 157:163] = True                             # pillar 2
    F[y0:y1, 214:223] = True                             # pillar 3
    F[85:95, 217:226] = True                             # signal box on pillar 3
    for y in range(100, y1):                             # snow drifts + platform snow in front of the train
        for x in range(x0, x1):
            if base[y, x].min() > 200: F[y, x] = True
    # recolour red fringe pixels on the pillars / signal box (colour bleed from the train)
    for (xa, xb, ya, yb) in ((157, 163, y0, y1), (214, 223, y0, y1), (217, 226, 85, 95)):
        for y in range(ya, yb):
            for x in range(xa, xb):
                r, g_, b_ = [int(v) for v in base[y, x]]
                if r > g_ + 26:
                    for dx in (-1, 1, -2, 2):
                        r2, g2, b2 = [int(v) for v in base[y, x + dx]]
                        if r2 <= g2 + 26 and xa <= x + dx < xb: base[y, x] = base[y, x + dx]; break
    bg = base.copy()
    # ----- scenery behind the train: ping-pong tile of the gap left of the nose
    strip = base[:, 106:128].copy()                      # 22 px wide
    sw = strip.shape[1]
    for x in range(x0, x1):
        k = (x - x0) % (sw * 2)
        sx = (sw - 1 - k) if k < sw else (k - sw)
        for y in range(y0, y1):
            if not F[y, x]: bg[y, x] = strip[y, sx] if y < 113 else (240, 252, 255)
    # ----- train sprite (with the F pixels painted out)
    tr = base[y0:y1, x0:x1].copy()
    Fs = F[y0:y1, x0:x1]
    def px_(x, y): return base[y, x]
    for y in range(y0, y1):
        for x in range(157, 163): tr[y - y0, x - x0] = px_(156, y)
        left, right = px_(213, y), px_(226 if 85 <= y < 95 else 223, y)
        for x in range(214, 219): tr[y - y0, x - x0] = left
        for x in range(219, 223): tr[y - y0, x - x0] = right
        if 85 <= y < 95:
            for x in range(223, 226): tr[y - y0, x - x0] = px_(226, y)
    for x in range(x0, x1):                              # snow drifts: continue the body colour from above
        for y in range(100, y1):
            if Fs[y - y0, x - x0] and not (157 <= x < 163 or 214 <= x < 226):
                yy = y - 1
                while yy > y0 and (F[yy, x] or base[yy, x].min() > 200): yy -= 1
                tr[y - y0, x - x0] = base[yy, x]
    sprite = Image.fromarray(tr)
    # ----- foreground overlay
    fg = np.zeros((H, W, 4), 'uint8'); fg[..., :3] = base; fg[..., 3] = np.where(F, 255, 0)
    # check: composite at rest must equal the original
    comp = bg.copy(); comp[y0:y1, x0:x1] = tr
    comp[F] = base[F]
    diff = np.abs(comp.astype(int) - base.astype(int)).sum(axis=2)
    print('station rest-pose mismatch pixels:', int((diff > 0).sum()))
    js = 'window.DNY = window.DNY || {}; DNY.art = DNY.art || {};\nDNY.art.station = ' + \
         '{ w: %d, h: %d, trainX: %d, trainY: %d, bg: "%s", train: "%s", fg: "%s" };\n' % (
             W, H, x0, y0, b64(Image.fromarray(bg)), b64(sprite), b64(Image.fromarray(fg, 'RGBA')))
    open(os.path.join(OUT, 'station.js'), 'w').write(js)
    Image.fromarray(bg).save('/tmp/st_bg.png'); sprite.save('/tmp/st_train.png'); Image.fromarray(fg, 'RGBA').save('/tmp/st_fg.png')

def counter(src):
    base = native(Image.open(src), 2, crop_h=404)        # watermark band cropped away -> 388 x 202
    H, W, _ = base.shape
    js = 'window.DNY = window.DNY || {}; DNY.art = DNY.art || {};\nDNY.art.counter = { w: %d, h: %d, img: "%s" };\n' % (W, H, b64(Image.fromarray(base)))
    open(os.path.join(OUT, 'counter.js'), 'w').write(js)

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    station(sys.argv[1]); counter(sys.argv[2])
    print('ok')
