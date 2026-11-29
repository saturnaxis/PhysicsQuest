"""Deterministic EXO-2 scenery; development-only NumPy and Pillow."""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parents[1] / 'public/assets/enhanced/exo2'
OUT.mkdir(parents=True, exist_ok=True)
rng = np.random.default_rng(19451)

def noise(w, h, scale, octaves=5):
    a = np.zeros((h, w), np.float32)
    for i in range(octaves):
        nx, ny = max(2, int(w / scale * 2**i)+1), max(2, int(h / scale * 2**i)+1)
        field = Image.fromarray(rng.random((ny, nx), dtype=np.float32), 'F')
        a += np.asarray(field.resize((w, h), Image.Resampling.BICUBIC)) * .52**i
    return a / sum(.52**i for i in range(octaves))

def save(name, a, mode):
    Image.fromarray(np.uint8(np.clip(a, 0, 255)), mode).save(OUT/name, 'WEBP', quality=89, method=6)

# The observer sees a quiet starfield outside each transit window. No bright
# extra suns, so the repeating host star remains the unambiguous visual cue.
w, h = 2560, 720
y, x = np.mgrid[0:h, 0:w].astype(np.float32)
f = noise(w, h, 260, 7)
band = np.exp(-((y-(270+100*np.sin(x/550)))/235)**2)
cloud = np.clip((f-.29)*1.6, 0, 1)*band
rgb = np.array([6, 12, 27])+cloud[...,None]*np.array([25, 34, 62])
im = Image.fromarray(np.uint8(rgb), 'RGB'); d = ImageDraw.Draw(im)
for _ in range(1400):
    sx, sy = int(rng.integers(w)), int(rng.integers(h)); l = int(rng.integers(48, 152))
    d.point((sx,sy), fill=(int(l*.80),int(l*.90),l))
im.save(OUT/'sky.webp', 'WEBP', quality=88, method=6)

# A sparse transparent near-star layer, with softly shaded points only.
w,h=2048,720
layer = Image.new('RGBA',(w,h)); d=ImageDraw.Draw(layer)
for i in range(82):
    sx,sy=int(rng.integers(8,w-8)),int(rng.integers(12,h-12)); r=int(rng.integers(1,4)); lum=int(rng.integers(100,210))
    d.ellipse((sx-r,sy-r,sx+r,sy+r),fill=(lum,lum,min(255,lum+25),38))
    d.point((sx,sy),fill=(lum,lum,min(255,lum+35),155))
layer.save(OUT/'near-stars.webp','WEBP',quality=88,method=6)

# Photosphere: fractal granulation, limb darkening and a subdued corona.
# Disk radius 330px, aligned with the Classic transit marker.
s=768; yy,xx=np.mgrid[0:s,0:s].astype(np.float32); r=np.hypot(xx-s/2, yy-s/2); R=330
mu=np.sqrt(np.maximum(0,1-(r/R)**2)); limb=.42+.58*mu
coarse=noise(s,s,84,5); fine=noise(s,s,13,4); granular=noise(s,s,5,3)
texture=np.clip(.68+.45*(coarse-.45)+.40*(fine-.45)+.38*(granular-.45),.35,1)
colors=np.array([198,115,47]); rgb=limb[...,None]*texture[...,None]*colors
# faint stellar surface texture, intentionally less luminous than pickups
rgb += np.array([10,4,1]); alpha=np.clip(R-r+.5,0,1)*255*.75
halo=np.exp(-np.maximum(r-R,0)/13)*.23*(r>R)
alpha=np.maximum(alpha,halo*255); rgb=np.where((r<=R)[...,None],rgb,np.array([155,68,26]))
save('host-star.webp',np.dstack((rgb,alpha)),'RGBA')

# A mostly dark occulting disk. Thin rim only; never confused with a collectible.
s=160; yy,xx=np.mgrid[0:s,0:s].astype(np.float32); X=(xx-s/2)/74; Y=(yy-s/2)/74; r=np.hypot(X,Y)
mu=np.sqrt(np.maximum(0,1-r*r)); rim=np.maximum(0,1-mu)**3*np.maximum(0,-.65*X-.35*Y+.1)
field=noise(s,s,30,4)
rgb=np.array([12,15,28])+field[...,None]*np.array([7,8,13])+rim[...,None]*np.array([60,39,24])
alpha=np.clip((1-r)*74+.5,0,1)*255
save('occulting-planet.webp',np.dstack((rgb,alpha)),'RGBA')
