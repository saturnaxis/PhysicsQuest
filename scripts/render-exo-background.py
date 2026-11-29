"""Generate original, deterministic pre-rendered EXO-1 backgrounds.
Development-only: Python 3, numpy, Pillow. No runtime dependencies.
"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

OUT = Path(__file__).resolve().parents[1] / 'public/assets/enhanced/exo1'
OUT.mkdir(parents=True, exist_ok=True)
rng = np.random.default_rng(71831)

def noise(w, h, scale, octaves=5):
    result = np.zeros((h,w), np.float32)
    for i in range(octaves):
        nx, ny = max(2, int(w/scale*2**i)+1), max(2, int(h/scale*2**i)+1)
        source = Image.fromarray(rng.random((ny,nx), dtype=np.float32), 'F')
        result += np.asarray(source.resize((w,h), Image.Resampling.BICUBIC)) * .52**i
    return result / sum(.52**i for i in range(octaves))

def save_rgb(name, a, quality=88):
    Image.fromarray(np.uint8(np.clip(a,0,255)), 'RGB').save(OUT/name, 'WEBP', quality=quality, method=6)

# Deep nebular sky. Low luminance keeps the scientific labels and collision art legible.
w,h=2560,720
y,x=np.mgrid[0:h,0:w].astype(np.float32)
n=noise(w,h,260,7); fine=noise(w,h,85,5)
band=np.exp(-((y-(280+95*np.sin(x/490)+45*np.sin(x/217)))/205)**2)
cloud=np.clip((n-.30)*1.8,0,1)*band
cloud*=.7+.65*fine
hue=(np.sin(x/480)+1)/2
base=np.empty((h,w,3),np.float32)
for i,(a,b,c) in enumerate([(7,44,13),(12,28,38),(26,56,63)]):
    base[:,:,i]=a+cloud*(b*hue+c*(1-hue))
base+=np.clip((fine-.6)*9,0,5)[...,None]
# Two distant, diffuse stellar halos. No fake foreground collision shapes.
for cx,cy,r,col in [(720,208,18,(124,87,37)),(945,158,11,(53,106,145))]:
    d=np.hypot(x-cx,y-cy)
    halo=np.exp(-d/(r*2.6))*.68+np.exp(-(d/(r*.75))**2)*.65
    base+=halo[...,None]*np.array(col)
    mask=d<r
    base[mask]=np.array([220,199,149] if cx==720 else [164,220,246])
img=Image.fromarray(np.uint8(np.clip(base,0,255)),'RGB')
draw=ImageDraw.Draw(img)
for i in range(1450):
    sx,sy=int(rng.integers(w)),int(rng.integers(h)); lum=int(rng.integers(55,160)); c=(int(lum*.78),int(lum*.9),lum)
    if i%39==0:
        draw.line((sx-2,sy,sx+2,sy),fill=tuple(int(k*.65) for k in c));draw.line((sx,sy-2,sx,sy+2),fill=tuple(int(k*.65) for k in c));draw.point((sx,sy),fill=(lum+50,lum+50,min(lum+75,255)))
    else: draw.point((sx,sy),fill=c)
img.save(OUT/'nebula.webp','WEBP',quality=88,method=6)

# Render a spherical world with fractal terrain/banded clouds and directional illumination.
def planet(name,kind,colors,size=512):
    yy,xx=np.mgrid[0:size,0:size].astype(np.float32)
    radius=size*.405; X=(xx-size/2)/radius; Y=(yy-size/2)/radius
    rr=X*X+Y*Y; mask=rr<=1; Z=np.sqrt(np.maximum(0,1-rr))
    longitude=np.arctan2(X,Z); latitude=np.arcsin(np.clip(Y,-1,1))
    f=noise(size,size,100,7); small=noise(size,size,23,4); cloud=noise(size,size,56,6)
    if kind=='rock':
        material=np.clip((f-.27)*1.75+.19*small,0,1)
        # Crater basins with bright directional rims.
        craters=np.zeros_like(f)
        for _ in range(46):
            cx,cy=rng.uniform(-.8,.8,2); rad=rng.uniform(.018,.14); d=np.hypot(X-cx,Y-cy)/rad
            craters+=-.22*np.exp(-d*d*2)+.16*np.exp(-((d-.86)/.15)**2)
        material=np.clip(material+craters,0,1)
    elif kind=='earth':
        material=np.clip((f-.45)*4+.3,0,1)
    else:
        bands=np.sin(latitude*(21 if kind=='gas' else 15)+3.3*(f-.45)+.55*np.sin(longitude*4))
        material=np.clip(.43+.24*bands+.45*(small-.45),0,1)
    c0,c1=np.asarray(colors[0]),np.asarray(colors[1]); rgb=c0+(c1-c0)*material[...,None]
    if kind=='earth':
        white=np.clip((cloud-.54)*2.0,0,.4)[...,None]; rgb=rgb*(1-white)+np.array([174,192,188])*white
    if kind=='gas':
        storm=((X-.36)/.22)**2+((Y-.21)/.1)**2
        v=np.exp(-storm*2)[...,None]*.55; rgb=rgb*(1-v)+np.array([190,99,57])*v
    diffuse=np.maximum(0,-.58*X-.52*Y+.625*Z)
    light=.15+.85*diffuse
    rgb*=light[...,None]
    # Restrained atmospheric limb and terminator, rendered into the sprite.
    limb=np.maximum(0,1-Z)**2.8*np.maximum(0,diffuse+.13)
    atmos=np.array([88,137,191] if kind in ('earth','ice') else [160,121,83])
    rgb+=limb[...,None]*atmos*.33
    out=np.zeros((size,size,4),np.float32)
    out[:,:,:3]=rgb;out[:,:,3]=np.clip((1-np.sqrt(rr))*radius+0.4,0,1)*255
    # Very thin, transparent exterior atmosphere.
    glow=np.exp(-np.maximum(0,np.sqrt(rr)-1)*radius/3.0)*((rr>1)&(rr<1.14))*np.maximum(0,.35-.2*X-.2*Y)
    out[:,:,3]=np.maximum(out[:,:,3],glow*100);out[:,:,:3]=np.where(mask[...,None],out[:,:,:3],atmos)
    Image.fromarray(np.uint8(np.clip(out,0,255)),'RGBA').save(OUT/name,'WEBP',quality=91,method=6)

planet('rocky.webp','rock',[(58,32,29),(188,113,72)])
planet('super-earth.webp','earth',[(32,83,119),(136,127,77)])
planet('neptune.webp','ice',[(25,67,119),(110,171,193)])
planet('gas-giant.webp','gas',[(99,57,42),(220,174,112)])

# Dim, small irregular distant asteroid silhouettes in a transparent parallax layer.
w,h=2048,720
layer=Image.new('RGBA',(w,h))
for i in range(40):
    size=int(rng.integers(15,52)); cx=int(rng.integers(50,w-50)); cy=int(rng.integers(320,720))
    tex=noise(size,size,max(5,size/3),4); yy,xx=np.mgrid[0:size,0:size].astype(np.float32)
    X=(xx-size/2)/(size*.43);Y=(yy-size/2)/(size*.35); ang=np.arctan2(Y,X)
    dist=np.hypot(X,Y); edge=1+.12*np.sin(5*ang+i)+.08*np.cos(3*ang-i)
    mask=dist<edge; z=np.sqrt(np.maximum(0,1-(dist/edge)**2)); shade=np.maximum(0,-.45*X-.5*Y+.6*z)
    a=np.zeros((size,size,4),np.float32); a[:,:,:3]=(13+25*shade+15*tex)[...,None]*np.array([.78,.92,1.22]);a[:,:,3]=mask*150
    rock=Image.fromarray(np.uint8(np.clip(a,0,255)),'RGBA');layer.alpha_composite(rock,(cx-size//2,cy-size//2))
layer.save(OUT/'asteroids.webp','WEBP',quality=87,method=6)
