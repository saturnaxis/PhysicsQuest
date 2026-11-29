"""Offline, reproducible 2.5D foreground sprites. Native logical dimensions are
identical to Classic textures, preserving Arcade bodies and portal coordinates.
Requires Pillow + NumPy only at authoring time, not in the PWA.
"""
from pathlib import Path
import math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageColor

OUT=Path(__file__).resolve().parents[1]/'public/assets/enhanced/foreground'
OUT.mkdir(parents=True,exist_ok=True)
S=3
INK='#1c1731'
PALE='#e9f6ff'
PALETTES={
 'space':('#302b48','#655b78','#b7adba'),
 'neutron':('#352544','#73506e','#edb5d5'),
 'matter':('#13383a','#397b70','#a4e8c5'),
 'lab':('#24374e','#526f8f','#badce9'),
}
def rgb(c): return np.array(ImageColor.getrgb(c),dtype=float)
def canvas(w,h): return Image.new('RGBA',(w*S,h*S))
def box(b): return tuple(int(round(x*S)) for x in b)
def rect(im,b,c,outline=None,width=1): ImageDraw.Draw(im).rectangle(box(b),fill=c,outline=outline,width=width*S)
def rounded(im,b,c,outline=None,r=3,width=1): ImageDraw.Draw(im).rounded_rectangle(box(b),radius=r*S,fill=c,outline=outline,width=width*S)
def ellipse(im,b,c,outline=None,width=1): ImageDraw.Draw(im).ellipse(box(b),fill=c,outline=outline,width=width*S)
def line(im,points,c,width=1): ImageDraw.Draw(im).line([(round(x*S),round(y*S)) for x,y in points],fill=c,width=width*S,joint='curve')
def poly(im,points,c,outline=None,width=1):
    d=ImageDraw.Draw(im);d.polygon([(round(x*S),round(y*S)) for x,y in points],fill=c)
    if outline:line(im,points+[points[0]],outline,width)
def shade(im,b,base,highlight,dark,shape='rect',seed=0,noise=0):
    x,y,x2,y2=box(b);w=x2-x+1;h=y2-y+1
    Y,X=np.mgrid[0:h,0:w];v=Y/max(1,h-1);u=X/max(1,w-1)
    if shape=='ellipse':
        nx=u*2-1;ny=v*2-1;nz=np.sqrt(np.maximum(0,1-nx*nx-ny*ny));light=np.maximum(0,-.46*nx-.52*ny+.74*nz);mask=(nx*nx+ny*ny<=1)
    else:light=.85-.67*v+.10*np.cos(u*math.pi*2);mask=np.ones((h,w),bool)
    light=np.clip(light,0,1);c=rgb(dark)[None,None,:]*(1-light[:,:,None])+rgb(base)[None,None,:]*light[:,:,None];spec=np.maximum(0,light-.65)*1.7;c=c*(1-spec[:,:,None])+rgb(highlight)*spec[:,:,None]
    if noise:
        r=np.random.default_rng(seed);a=r.normal(0,noise,(h,w));low=Image.fromarray(np.uint8(np.clip(128+r.normal(0,28,(max(3,h//12),max(3,w//12))),0,255))).resize((w,h),Image.Resampling.BICUBIC);c+=a[:,:,None]+(np.asarray(low,dtype=float)-128)[:,:,None]*.4
    tile=Image.fromarray(np.dstack([np.clip(c,0,255).astype('uint8'),mask.astype('uint8')*255]),'RGBA');im.alpha_composite(tile,(x,y))
def sphere(im,b,base,hi,dark,seed=0,noise=0):
    ellipse(im,b,INK); shade(im,(b[0]+1,b[1]+1,b[2]-1,b[3]-1),base,hi,dark,'ellipse',seed,noise)
def save(name,im,w,h):
    im.resize((w,h),Image.Resampling.LANCZOS).save(OUT/f'{name}.webp',lossless=True,method=6)
def rivet(im,x,y):sphere(im,(x-2,y-2,x+2,y+2),'#7890a1','#d7e9ec','#273248')

def terrain(biome,edge=None):
    dark,base,hi=PALETTES[biome];floor=edge is not None;w,h=(64,64) if floor else (96,38);im=canvas(w,h)
    l,t,r,b=(0,0,63,63) if floor else (4,5,91,32)
    rect(im,(l,t,r,b),INK);shade(im,(l,t,r,b-2),base,hi,dark,noise=3 if biome=='lab' else 6,seed=77)
    # Bright, uninterrupted support surface. Dark underside is not walkable.
    rect(im,(l,t,r,t+2),hi);rect(im,(l,t+3,r,t+5),base);line(im,[(l,t+6),(r,t+6)],dark,1)
    if biome in ('space','neutron'):
        rng=np.random.default_rng(113)
        for i in range(16 if floor else 10):
            x=float(rng.uniform(l+2,r-5));y=float(rng.uniform(t+9,b-5));ww=float(rng.uniform(4,13));hh=float(rng.uniform(2,5));x2=min(r,x+ww)
            poly(im,[(x,y),(x2-2,y-2),(x2,y+hh),(x+2,y+hh+1)],dark);line(im,[(x+1,y),(x2-2,y-1)],base,1)
        if biome=='neutron':
            for yy in range(t+11,b-2,8):line(im,[(l,yy),(l+(r-l)*.35,yy+2),(l+(r-l)*.7,yy-1),(r,yy)],'#9d7795',1)
    else:
        for x in range(l+8,r-4,20):
            if biome=='matter':
                yy=t+15;pts=[(x-5,yy),(x-2,yy-5),(x+4,yy-5),(x+7,yy),(x+4,yy+5),(x-2,yy+5),(x-5,yy)];line(im,pts,dark,2);line(im,pts,hi,1);line(im,[(x+7,yy),(min(x+14,r),yy)],hi,1)
            else:
                rounded(im,(x-5,t+10,min(x+11,r),b-5),dark,r=2);line(im,[(x-3,t+12),(min(x+9,r),t+12)],base,1);rivet(im,x+2,b-9)
    if not floor:
        line(im,[(l,t+3),(l,b-2),(r,b-2),(r,t+3)],dark,2);rivet(im,l+4,t+11);rivet(im,r-4,t+11)
    else:
        # Seam caps only on the real outer edge; center tiles tile horizontally.
        if edge in ('left','both'):rect(im,(0,4,3,61),dark);line(im,[(1,4),(1,21)],hi,1)
        if edge in ('right','both'):rect(im,(60,4,63,61),dark);line(im,[(61,4),(61,21)],hi,1)
        rect(im,(0,61,63,63),dark)
    save(f'floor-{biome}-{edge}' if floor else f'ledge-{biome}',im,w,h)

for b in PALETTES:
    for e in ('middle','left','right','both'):terrain(b,e)
    terrain(b)
for kind in ('gnocchi','spaghetti','lasagna'):
    im=canvas(96,38);rounded(im,(4,5,91,32),'#352344',INK,3)
    if kind=='gnocchi':
        for x in range(5,88,14):sphere(im,(x,7,min(x+16,91),28),'#b86da8','#f9d6e7','#493451',x,3)
    elif kind=='spaghetti':
        for y in (7,13,19,25):rounded(im,(5,y,90,y+6),'#bb85c7',INK,2);line(im,[(8,y+1),(87,y+1)],'#f7d5e9',1)
    else:
        for y in (5,13,21):rounded(im,(5,y,90,y+8),'#996aa6',INK,2);line(im,[(8,y+1),(87,y+1)],'#edc3de',2)
    line(im,[(6,5),(89,5)],'#f4d3e8',1);save('pasta-'+kind,im,96,38)

def glint(im,x,y):line(im,[(x-5,y),(x+5,y)],'#fff6cd',1);line(im,[(x,y-5),(x,y+5)],'#fff6cd',1);ellipse(im,(x-1,y-1,x+1,y+1),'#ffffff')
for key in ('token','sample'):
    im=canvas(34,34)
    sphere(im,(1,1,32,32),'#c18c3f','#ffe9a3','#563448',12,2)
    if key=='token':
        sphere(im,(6,5,27,27),'#3c87bc','#a5e8fd','#163354',3,3);poly(im,[(9,10),(15,8),(19,12),(16,15),(18,18),(13,20),(10,16)],'#80c88e');poly(im,[(20,19),(25,18),(25,23),(20,25)],'#58b48c');ImageDraw.Draw(im).arc(box((2,13,32,25)),10,170,fill='#ffe0a0',width=2*S)
    else:
        sphere(im,(5,5,28,28),'#2e6485','#88cfe4','#162c4a')
        for angle in (-45,45,90):
            orbit=canvas(34,34);ellipse(orbit,(5,12,29,22),None,'#b3f4ff',1);im.alpha_composite(orbit.rotate(angle,Image.Resampling.BICUBIC))
        sphere(im,(13,13,21,21),'#e9a75d','#fff5c7','#b65d65');sphere(im,(4,15,10,21),'#dc83bd','#f9cdeb','#613e78');sphere(im,(24,10,29,15),'#60d1ec','#dbffff','#2e669b')
    save(key,im,34,34);glint(im,25,7);save(key+'-glint',im,34,34)

BADGES={'boost':(46,50,'#7054a4','#baafff'),'shield':(48,52,'#326999','#9aeaff'),'speed':(50,48,'#a75d4c','#ffca86'),'energy':(48,50,'#39826a','#a5f5bc'),'exciton':(48,50,'#814e8b','#f6aedc'),'mobility':(48,50,'#326a6f','#9ff0c9'),'spring':(48,50,'#765487','#e4bbf4'),'evidence':(48,50,'#43638c','#c6e0f5'),'motion':(48,50,'#3e6688','#9deeff')}
for key,(w,h,base,hi) in BADGES.items():
    im=canvas(w,h);rounded(im,(1,2,w-2,h-2),INK,INK,7);rounded(im,(3,4,w-4,h-4),base,hi,6,2);rounded(im,(7,8,w-8,h-8),'#23354b',INK,5);sphere(im,(9,10,w-10,h-10),base,hi,'#192138');cx=w/2;cy=h/2
    if key in ('speed','energy'):
        poly(im,[(cx+2,cy-13),(cx-10,cy+2),(cx-1,cy+2),(cx-4,cy+14),(cx+12,cy-4),(cx+3,cy-4)],'#ffdc79',INK,1)
    elif key=='shield':poly(im,[(cx-11,cy-11),(cx+11,cy-11),(cx+10,cy+3),(cx,cy+14),(cx-10,cy+3)],'#8cecf0',INK,2);line(im,[(cx-7,cy-7),(cx-7,cy+1),(cx,cy+8)],'#e6ffff',2)
    elif key=='exciton':
        sphere(im,(cx-13,cy-7,cx,cy+6),'#4abdda','#d6fbff','#2b5384');sphere(im,(cx,cy-7,cx+13,cy+6),'#d66f9f','#ffdbeb','#66356f');line(im,[(cx-10,cy),(cx-3,cy)],PALE,2);line(im,[(cx+3,cy),(cx+10,cy)],PALE,2);line(im,[(cx+6.5,cy-3),(cx+6.5,cy+3)],PALE,2)
    elif key in ('motion','mobility','boost'):
        if key=='boost':poly(im,[(cx,cy-12),(cx-11,cy),(cx-5,cy),(cx-5,cy+10),(cx+5,cy+10),(cx+5,cy),(cx+11,cy)],'#fbe8a2',INK,1)
        else:
            for off in (-5,4):line(im,[(cx+off-5,cy-9),(cx+off+3,cy),(cx+off-5,cy+9)],'#b6f7e5',3)
    elif key=='spring':
        line(im,[(cx-10,cy-10),(cx+10,cy-6),(cx-10,cy-2),(cx+10,cy+2),(cx-10,cy+6),(cx+10,cy+10)],'#ffdc79',3)
    else:
        rounded(im,(cx-10,cy-12,cx+10,cy+12),'#f4e7c5',INK,2);line(im,[(cx-6,cy),(cx-1,cy+5),(cx+6,cy-6)],'#359b78',3)
    for x in (6,w-7):rivet(im,x,h-7)
    save(key,im,w,h)

for key in ('binaryEnemy','noiseEnemy','glitchEnemy','crustEnemy','vortexEnemy'):
    im=canvas(64,50)
    if key=='binaryEnemy':
        ellipse(im,(2,14,62,40),'#3b304f',INK,2);line(im,[(7,30),(55,19)],'#bb8ca7',2);sphere(im,(7,5,37,35),'#d37a48','#ffe5a0','#78374a',9,3);sphere(im,(32,16,58,42),'#5eacd4','#dcfbff','#30466f',10,2)
        for x,y in [(23,20),(46,29)]:ellipse(im,(x-3,y-3,x+3,y+3),INK);ellipse(im,(x-1,y-2,x+1,y),'#fff4d4')
    elif key=='noiseEnemy':
        sphere(im,(5,3,59,46),'#805a94','#deabdb','#332847',9,4);rounded(im,(9,15,55,35),'#2c2949',INK,5);line(im,[(12,25),(20,25),(24,18),(28,31),(34,20),(38,27),(51,27)],'#ffa5d4',3)
    elif key=='glitchEnemy':
        poly(im,[(5,16),(12,5),(47,5),(57,13),(60,33),(48,44),(13,44),(4,34)],'#293c5c',INK,2);rounded(im,(9,10,54,39),'#354e77','#9dd4e9',4);rect(im,(14,18,49,33),'#19253c');line(im,[(14,22),(27,22),(27,28),(43,28)],'#7ce9ff',3);line(im,[(31,19),(49,19),(49,24)],'#ff7796',3);ellipse(im,(30,12,35,17),'#ffd166')
    elif key=='crustEnemy':
        poly(im,[(3,24),(10,11),(23,5),(41,7),(54,14),(61,31),(50,44),(19,46),(5,36)],'#6d5577',INK,2);poly(im,[(10,13),(24,7),(34,17),(19,23)],'#af8fab');poly(im,[(34,17),(41,9),(53,17),(50,28)],'#987e9e');poly(im,[(7,34),(20,25),(29,36),(18,43)],'#4a3a58');line(im,[(32,8),(29,19),(39,23),(31,34),(35,43)],'#ffca75',3);ellipse(im,(17,24,24,30),INK);ellipse(im,(44,24,51,30),INK)
    else:
        sphere(im,(6,3,58,46),'#427aab','#a8e8ff','#292c56',9,2)
        for i in range(4):
            pts=[]
            for j in range(40):
                t=j/39;r=20*(1-t)+3;theta=t*math.pi*1.5+i*math.pi/2;pts.append((32+math.cos(theta)*r,25+math.sin(theta)*r*.85))
            line(im,pts,'#7cdbf5',2)
        sphere(im,(23,17,41,33),'#c66fac','#ffe2f5','#543354');ellipse(im,(30,21,35,28),INK)
    save(key,im,64,50)
im=canvas(90,90);sphere(im,(3,3,86,86),'#4a5f9a','#b7d8ff','#282540',13,3)
for a in (0,60,120):
    ring=canvas(90,90);ellipse(ring,(3,31,86,59),None,'#a5d8ff',2);im.alpha_composite(ring.rotate(a,Image.Resampling.BICUBIC))
sphere(im,(24,24,65,65),'#80baff','#effeff','#36588e');glint(im,44,44);save('pulsar',im,90,90)
im=canvas(14,70);rect(im,(4,5,9,65),INK);shade(im,(5,6,8,64),'#95adbf','#f2f8ec','#364b6a');sphere(im,(2,0,11,10),'#d0a25d','#fff1ba','#795342');rect(im,(1,64,12,69),INK);rect(im,(2,65,11,67),'#8294b2');save('checkpoint-pole',im,14,70)
im=canvas(34,24);poly(im,[(1,2),(32,2),(25,12),(32,22),(1,22)],'#efefe9',INK,2);poly(im,[(3,4),(29,4),(23,12),(29,20),(3,20)],'#c3d8dc');line(im,[(4,5),(27,5)],'#ffffff',2);line(im,[(4,18),(25,18)],'#75899a',2);save('checkpoint-banner',im,34,24)
# Research station, observatory dome, photovoltaic array and apparatus.
def doorway(im):
    rounded(im,(34,70,66,115),'#142a41',INK,5,2);rounded(im,(38,74,62,113),'#203e58','#89e8f3',4,2);line(im,[(50,75),(50,112)],'#759db3',1);rect(im,(45,92,48,97),'#d9e6dc');rect(im,(52,92,55,97),'#d9e6dc')
im=canvas(100,120);sphere(im,(7,3,92,85),'#809cb6','#d9f2f3','#33435c',3,2);rect(im,(7,51,92,116),INK);shade(im,(10,54,89,113),'#69839a','#c1dbe1','#30425d');rounded(im,(12,58,87,69),'#294761','#91bacb',2);rect(im,(42,12,58,50),'#344e68',INK);line(im,[(44,15),(44,47)],'#9cb4c5',2);doorway(im);save('goal',im,100,120)
im=canvas(100,120);rounded(im,(4,5,95,60),'#33506c',INK,4,2);shade(im,(8,9,91,55),'#426c9f','#9de7ef','#142c4d');
for x in range(8,92,14):line(im,[(x,9),(x,55)],'#a0d8ed',1)
for y in range(9,56,12):line(im,[(8,y),(91,y)],'#a0d8ed',1)
for x in (12,82):rect(im,(x,60,x+6,116),'#758ca7',INK,1)
doorway(im);save('goal-solar',im,100,120)
im=canvas(56,14);rounded(im,(0,1,55,13),'#26344f',INK,3);shade(im,(3,2,52,10),'#536b80','#afcfdf','#26344f');line(im,[(7,5),(48,5)],'#74d5d8',1);save('emitter-base',im,56,14)
for biome,(dark,base,hi) in PALETTES.items():
    im=canvas(120,110);rounded(im,(3,9,116,105),dark,INK,6,2);shade(im,(7,14,112,101),base,hi,dark,noise=2);rounded(im,(10,17,109,70),'#12263a',INK,4,2)
    if biome=='space':
        sphere(im,(20,24,57,61),'#56769e','#c5dfff','#1a294a');line(im,[(58,56),(84,30)],'#d6dfdf',7);line(im,[(63,52),(86,28)],'#648aa9',4);line(im,[(66,57),(69,67),(82,67)],'#9db6c5',3)
    elif biome=='neutron':
        for i in range(4):
            x=24+i*20;poly(im,[(x-7,62),(x-5,37-i%2*8),(x,27-i%2*8),(x+6,39),(x+7,62)],'#986eab','#e5b9e5',1)
    elif biome=='matter':
        for i in range(4):
            x=25+i*22;y=43+i%2*9;pts=[(x+10*math.cos(a*math.pi/3),y+10*math.sin(a*math.pi/3)) for a in range(6)];poly(im,pts,'#285d61','#9be7d6',2)
            if i<3:line(im,[(x+10,y),(x+12,y+(9 if i%2==0 else -9))],'#bdeedc',2)
    else:
        line(im,[(18,61),(18,27),(99,27)],'#56778e',1);line(im,[(19,58),(39,45),(60,45),(93,28)],'#8aebed',2);line(im,[(18,64),(101,64)],'#6b9bb8',1)
    rounded(im,(10,75,109,98),'#263a50',INK,3);for_x=[17,28,39,50,61,72,83,94]
    for i,x in enumerate(for_x):ellipse(im,(x,80,x+5,85),hi if i%3==0 else '#607f94');rect(im,(x,89,x+5,92),'#98afc4')
    save('station-'+biome,im,120,110)
print(f'{len(list(OUT.glob("*.webp")))} foreground textures, {sum(p.stat().st_size for p in OUT.glob("*.webp")):,} bytes')
