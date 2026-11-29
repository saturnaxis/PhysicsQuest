"""Original pre-rendered research environments. Dev only: numpy + Pillow.
Two seamless 2048x720 layers per expedition, with restrained contrast so
foreground terrain, labels and pickups remain readable. No runtime dependencies.
"""
from pathlib import Path
import math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

OUT = Path(__file__).resolve().parents[1] / 'public/assets/enhanced'
W,H=2048,720
Y,X=np.mgrid[:H,:W].astype(np.float32)
T=X/W*2*np.pi

def noise(rng, scale=100, octaves=6):
    result=np.zeros((H,W),np.float32)
    for i in range(octaves):
        nx=max(3,round(W/scale*2**i)); ny=max(3,round(H/scale*2**i))
        a=rng.random((ny,nx),dtype=np.float32)
        a=np.concatenate((a[:,-2:],a,a[:,:2]),axis=1)
        im=Image.fromarray(a,'F').resize((round(W*(nx+4)/nx),H),Image.Resampling.BICUBIC)
        off=(im.width-W)//2
        result+=np.asarray(im)[:,off:off+W]*.52**i
    return result/sum(.52**i for i in range(octaves))

def rgb(a): return Image.fromarray(np.uint8(np.clip(a,0,255)),'RGB')
def glow(layer,xy,r,color,opacity=65):
    r=int(r); s=r*2+1; yy,xx=np.mgrid[-r:r+1,-r:r+1]; d=np.hypot(xx,yy)/r
    a=np.zeros((s,s,4),np.uint8); a[:,:,:3]=color; a[:,:,3]=np.uint8(np.clip((np.exp(-d*d*5)-np.exp(-5))*opacity,0,255))
    layer.alpha_composite(Image.fromarray(a,'RGBA'),(int(xy[0])-r,int(xy[1])-r))

def sphere(r, color):
    r=int(r); yy,xx=np.mgrid[-r:r+1,-r:r+1].astype(float); x=xx/r;y=yy/r;d=x*x+y*y;z=np.sqrt(np.maximum(0,1-d))
    light=.24+.76*np.maximum(0,-.48*x-.55*y+.68*z)
    spec=np.maximum(0,-.26*x-.32*y+.91*z)**36*.28
    a=np.zeros((2*r+1,2*r+1,4),np.uint8); a[:,:,:3]=np.uint8(np.clip(light[:,:,None]*np.array(color)+spec[:,:,None]*130,0,255)); a[:,:,3]=np.uint8(np.clip((1-np.sqrt(d))*r+.5,0,1)*255)
    return Image.fromarray(a,'RGBA')

def put(layer, sprite, x,y): layer.alpha_composite(sprite,(int(x)-sprite.width//2,int(y)-sprite.height//2))

def bond(layer,a,b,col,width=8):
    d=ImageDraw.Draw(layer); x,y=a;u,v=b
    d.line((x+2,y+3,u+2,v+3),fill=(6,12,24,175),width=width+4)
    d.line((x,y,u,v),fill=(*col,190),width=width)
    d.line((x,y-2,u,v-2),fill=tuple(min(255,int(c*1.35)) for c in col)+(180,),width=max(2,width//3))

def ring(layer,cx,cy,r,col,angle=0,broken=False):
    pts=[(cx+r*math.cos(angle+i*math.pi/3),cy+r*.69*math.sin(angle+i*math.pi/3)) for i in range(6)]
    for i in range(6):
        if broken and i==2: continue
        bond(layer,pts[i],pts[(i+1)%6],tuple(int(c*.64) for c in col),max(5,int(r*.10)))
        if i%2==0:
            a,b=pts[i],pts[(i+1)%6]; a=(a[0]*.85+cx*.15,a[1]*.85+cy*.15);b=(b[0]*.85+cx*.15,b[1]*.85+cy*.15)
            bond(layer,a,b,tuple(int(c*.48) for c in col),3)
    for a in pts: put(layer,sphere(max(6,int(r*.17)),col),*a)
    return pts

def shade_layer(a, strength=.75):
    arr=np.asarray(a).copy(); arr[:,:,3]=np.uint8(arr[:,:,3]*strength);return Image.fromarray(arr,'RGBA')

def crust(rng):
    n=noise(rng,150); f=noise(rng,32,5)
    # Curved crust strata with fractal relief and subdued directional highlights.
    warp=Y+43*np.sin(T*2+.6)+22*np.sin(T*5)+75*(n-.5)
    bands=np.sin(warp/27+1.7*n); ridge=np.maximum(0,bands)**5
    light=np.clip(.24+.35*n+.14*f+.13*ridge,0,1)
    bottom=np.clip((Y-160)/560,0,1)
    a=np.array([8,12,27])+light[...,None]*np.array([42,39,62])+bottom[...,None]*np.array([16,5,9])
    a+=np.exp(-((Y-175-35*np.sin(T*2))/100)**2)[...,None]*np.array([18,29,44])
    mid=Image.new('RGBA',(W,H)); d=ImageDraw.Draw(mid)
    for cx in range(130,W-100,285):
        cy=int(rng.integers(390,640)); glow(mid,(cx,cy),118,(112,75,142),36)
        for j in range(4):
            x=cx+int(rng.integers(-65,65)); y=cy+int(rng.integers(-12,34)); ht=int(rng.integers(45,135)); wd=int(rng.integers(12,32)); tip=(x+int(rng.integers(-20,20)),y-ht)
            pts=[(x-wd,y),(x-wd,y-ht*.48),tip,(x+wd,y-ht*.42),(x+wd,y)]
            d.polygon(pts,fill=(39,33,66,210));d.polygon([pts[0],pts[1],tip,(x,y)],fill=(76,66,112,215));d.polygon([tip,pts[3],pts[4],(x,y)],fill=(49,38,83,210));d.line([pts[1],tip,pts[3]],fill=(119,105,151,130),width=2)
    for _ in range(170):
        x,y=int(rng.integers(8,W-8)),int(rng.integers(270,710));r=int(rng.integers(1,4));d.ellipse((x-r,y-r,x+r,y+r),fill=(135,157,196,int(rng.integers(25,85))))
    return rgb(a),shade_layer(mid,.7)

def core(rng):
    n=noise(rng,210); f=noise(rng,46,5)
    curve=460+65*np.sin(T*2)+29*np.cos(T*5)
    band=np.exp(-((Y-curve)/175)**2)
    wave=.5+.5*np.sin(Y/18+4*n+2*np.sin(T*3))
    a=np.array([5,10,26])+n[...,None]*np.array([19,21,43])+band[...,None]*(.4+.4*wave[...,None]+.2*f[...,None])*np.array([22,49,71])
    mid=Image.new('RGBA',(W,H)); d=ImageDraw.Draw(mid)
    for i,cx in enumerate(range(200,W-150,370)):
        cy=390+int(rng.integers(-40,80)); glow(mid,(cx,cy),165,(54,133,178),46)
        for j in range(3):
            pts=[]
            for k in range(180):
                p=k/179; theta=p*math.pi*6+j*math.pi*2/3; rr=30+58*p
                pts.append((cx+rr*math.cos(theta),cy-225*p+rr*.25*math.sin(theta)))
            d.line(pts,fill=(19,59,93,160),width=10);d.line(pts,fill=(62,133,168,165),width=3)
        d.ellipse((cx-48,cy-13,cx+48,cy+13),outline=(81,156,190,110),width=3)
    return rgb(a),shade_layer(mid,.76)

def molecular(rng, charge=False):
    n=noise(rng,185); f=noise(rng,50,4)
    c=np.array([14,35,57] if charge else [12,36,37]); a=np.array([5,14,23])+n[...,None]*c+np.exp(-((Y-430-45*np.cos(T*3))/230)**2)[...,None]*np.array([9,18,23])
    base=rgb(a).convert('RGBA'); lattice=Image.new('RGBA',(W,H)); d=ImageDraw.Draw(lattice)
    for row in range(7):
        for col in range(17):
            x=col*128+(row%2)*64;y=70+row*105
            pts=[(x+54*math.cos(k*math.pi/3),y+37*math.sin(k*math.pi/3)) for k in range(6)]
            d.line(pts+[pts[0]],fill=(49,89,103,75),width=2)
    base.alpha_composite(lattice)
    mid=Image.new('RGBA',(W,H))
    for chain in range(3):
        cy=325+chain*130
        for i,cx in enumerate(range(135,W-110,118)):
            yy=cy+int(35*math.sin(i*.53+chain)); color=(79,154,174) if charge else (83,145,122)
            if charge and (i+chain)%5==2: color=(150,83,145);glow(mid,(cx,yy),85,color,35)
            pts=ring(mid,cx,yy,62,color,0,broken=(i+chain)%7==5)
            if charge and i%4==0: put(mid,sphere(12,(93,189,209) if chain%2 else (196,108,165)),cx,yy-28)
    return base.convert('RGB'),shade_layer(mid,.58)

def lab(rng, fair=False):
    n=noise(rng,150); a=np.array([9,14,26])+n[...,None]*np.array([25,29,44])+np.exp(-((Y-340)/240)**2)[...,None]*np.array([9,14,20]); base=rgb(a);d=ImageDraw.Draw(base)
    for x in range(0,W,256):
        d.rectangle((x,10,x+253,H),outline=(38,49,65),width=3);d.line((x+5,12,x+5,H),fill=(43,53,66),width=2)
        d.rectangle((x+22,84,x+232,450),fill=(21,31,45),outline=(53,67,82),width=4)
        d.rectangle((x+30,92,x+224,442),fill=(19,32,46),outline=(37,51,66),width=3)
        for y in [190,310]: d.rectangle((x+30,y,x+224,y+5),fill=(49,63,78))
    d.rectangle((0,660,W,H),fill=(19,26,40));d.line((0,659,W,659),fill=(42,55,69),width=3)
    mid=Image.new('RGBA',(W,H));d=ImageDraw.Draw(mid)
    for x in range(65,W-400,510):
        glow(mid,(x+185,343),205,(56,102,145),23)
        # recessed chalkboard, beveled metal/wood, soft shadow
        d.rounded_rectangle((x+7,272,x+397,477),radius=5,fill=(5,10,18,170))
        d.rectangle((x,260,x+390,465),fill=(47,60,73,235),outline=(87,105,116,220),width=4)
        d.rectangle((x+12,272,x+378,451),fill=(13,30,39,235),outline=(26,43,53,230),width=4)
        for k in range(1,7): d.line((x+12+k*50,278,x+12+k*50,445),fill=(45,73,83,105),width=1)
        for k in range(1,4): d.line((x+18,274+k*42,x+372,274+k*42),fill=(45,73,83,105),width=1)
        if not fair:
            d.line([(x+32,418),(x+94,381),(x+150,381),(x+224,331),(x+300,331),(x+352,300)],fill=(87,147,161,130),width=3)
        else:
            for j in [0,1]:
                bx=x+35+j*171; by=421
                d.polygon([(bx,by),(bx,by-38-j*43),(bx+138,by)],fill=(74,92,111,140));d.line((bx,by-38-j*43,bx+138,by),fill=(111,134,150,140),width=3)
        # perspective workbench + instruments
        d.polygon([(x+16,523),(x+374,523),(x+399,548),(x-4,548)],fill=(60,72,83,220));d.rectangle((x-4,548,x+399,565),fill=(37,49,65,220))
        for bx in [x+26,x+344]: d.rectangle((bx,565,bx+19,662),fill=(34,46,62,210));d.rectangle((bx,565,bx+4,662),fill=(65,80,96,190))
        for j in range(3):
            bx=x+35+j*109; by=485-int(rng.integers(0,18));d.rounded_rectangle((bx,by,bx+86,526),radius=4,fill=(43,59,73,220),outline=(77,99,117,200),width=2);d.rectangle((bx+7,by+8,bx+57,by+24),fill=(12,32,45,230));d.line((bx+12,by+18,bx+28,by+13,bx+49,by+19),fill=(92,165,169,150),width=2);d.ellipse((bx+64,by+13,bx+76,by+25),fill=(110,124,134,220))
    return base,shade_layer(mid,.72)

if __name__=='__main__':
    specs=[('ns1',crust),('ns2',core),('cm1',molecular),('cm2',lambda r:molecular(r,True)),('per1',lab),('per2',lambda r:lab(r,True))]
    for i,(name,render) in enumerate(specs):
        base,mid=render(np.random.default_rng(72170+i)); folder=OUT/name;folder.mkdir(parents=True,exist_ok=True)
        base.save(folder/'far.webp','WEBP',quality=86,method=6);mid.save(folder/'mid.webp','WEBP',quality=88,method=6)
