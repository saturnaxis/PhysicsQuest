import type Phaser from 'phaser';
import { GAME_WIDTH } from './gameData';
import type { MoleculePhase, SolarField, SolarPhase, GraphPoint, FairRamp, FairCart } from './secretRoomPuzzles';

type Graphics = Phaser.GameObjects.Graphics;
const ink = 0x1c1731;
const palette: Record<string, readonly [number, number]> = {
  'EXO-1': [0x101537,0x263c74], 'EXO-2': [0x181736,0x5b3852],
  'NS-1': [0x23132f,0x6a395a], 'NS-2': [0x141330,0x344281],
  'CM-1': [0x112b29,0x235b4f], 'CM-2': [0x102638,0x24556d],
  'PER-1': [0x172936,0x3c5761], 'PER-2': [0x211a37,0x51405a],
};
const px = (n: number) => Math.round(n/2)*2;
function rect(g: Graphics, color: number, x: number, y: number, w: number, h: number, alpha=1) {
  if(w>0&&h>0)g.fillStyle(color,alpha).fillRect(px(x),px(y),px(w),px(h));
}
function panel(g: Graphics,x:number,y:number,w:number,h:number,mid:number,light:number) {
  rect(g,ink,x,y,w,h);rect(g,mid,x+4,y+4,w-8,h-8);
  rect(g,light,x+4,y+4,w-8,4);rect(g,ink,x+4,y+h-8,w-8,4);
  for(const dx of [8,w-12])for(const dy of [8,h-12])rect(g,light,x+dx,y+dy,4,4);
}
function disk(g: Graphics,x:number,y:number,r:number,color:number) {
  for(let dy=-r;dy<r;dy+=2){const half=px(Math.sqrt(Math.max(0,r*r-(dy+1)*(dy+1))));rect(g,color,x-half,y+dy,2*half,2);}
}
function arch(g:Graphics,x:number,y:number,w:number,h:number,color:number) {
  const r=w/2;
  for(let dy=0;dy<r;dy+=2){const half=px(Math.sqrt(Math.max(0,r*r-(r-dy-1)**2)));rect(g,color,x+r-half,y+dy,half*2,2);}
  rect(g,color,x,y+r,w,h-r);
}
export function drawRoomParallax(scene: Phaser.Scene,level:string,accent:number,width:number) {
  if(level.startsWith('EXO')){
    const sky=scene.add.graphics().setDepth(-5).setScrollFactor(.2);
    rect(sky,0x080d25,0,0,width,720);
    for(let i=0;i<Math.ceil(width/6);i++){
      const x=12+(i*137)% (width-24),y=92+(i*83)%480;
      rect(sky,i%9===0?accent:0x9cb2df,x,y,i%9===0?4:2,i%9===0?4:2,.8);
    }
  }else if(level.startsWith('NS')){
    for(const [factor,color,base,depth] of [[.25,0x352545,240,-5],[.5,0x49304f,330,-4]]){
      const rock=scene.add.graphics().setDepth(depth).setScrollFactor(factor);
      for(let x=0;x<width;x+=24){const top=base+px(Math.sin(x/90)*56+Math.sin(x/31)*26);rect(rock,color,x,top,24,720-top);rect(rock,ink,x,top,24,4,.5);}
    }
  }else if(level.startsWith('CM')){
    const lattice=scene.add.graphics().setDepth(-5).setScrollFactor(.25);
    rect(lattice,0x101d30,0,0,width,720);
    for(let row=0;row<8;row++)for(let x=32+(row%2)*44;x<width+88;x+=88){
      hexFrame(lattice,x,120+row*66,80,54,0x304e58,0x182b3a,2);
    }
  }else if(level.startsWith('PER')){
    const lab=scene.add.graphics().setDepth(-5).setScrollFactor(.25);
    rect(lab,0x172535,0,0,width,720);
    for(let x=0;x<width;x+=48)rect(lab,0x344b59,x,112,2,430);
    for(let y=112;y<548;y+=48)rect(lab,0x344b59,0,y,width,2);
    for(let x=48;x<width;x+=256){panel(lab,x,440,190,18,0x46596a,0x7896a0);for(let i=0;i<5;i++)panel(lab,x+12+i*32,410-(i%2)*8,24,30+(i%2)*8,0x425367,0x69838f);}
  }
}

// A single continuous world-space backdrop; the HUD plaque is drawn separately.
export function drawRoomBackdrop(g: Graphics, level: string, accent: number, width=GAME_WIDTH) {
  const [shadow, mid] = palette[level];
  if(level.startsWith('EXO')){
    rect(g,shadow,0,0,width,132);rect(g,shadow,0,486,width,234);
    for(let x=0;x<width;x+=256){
      // Leave the interior of each stepped window transparent for the distant stars.
      rect(g,ink,x,132,32,354);rect(g,mid,x+4,132,24,354);
      rect(g,0x52618a,x+6,132,4,354);
      for(let yy=132;yy<242;yy+=2){const half=px(Math.sqrt(Math.max(0,110**2-(242-yy-1)**2)));const left=x+128-half,right=x+128+half;
        rect(g,shadow,x+32,yy,left-x-32,2);rect(g,shadow,right,yy,x+256-right,2);
        rect(g,mid,left,yy,8,2);rect(g,mid,right-8,yy,8,2);
      }
      rect(g,mid,x+122,242,8,244);rect(g,mid,x+32,352,224,6);
      rect(g,ink,x,482,256,10);rect(g,0x806c81,x,484,256,4);
      // Brass orrery/telescope silhouettes, behind the playable ledges.
      if(x%512===0){const cx=x+174;rect(g,ink,cx-28,468,56,12);rect(g,0x8d705c,cx-4,412,8,56);
        for(let k=0;k<13;k++)rect(g,0xa48a69,cx-36+k*6,412-k*4,12,12);
        rect(g,0xc4a57b,cx+36,362,12,20);
      }else{const cx=x+170;rect(g,0x937659,cx-4,412,8,68);disk(g,cx,410,22,ink);disk(g,cx,410,16,0x90715f);disk(g,cx,410,10,mid);disk(g,cx-28,390,8,0xbba175);}
    }
    for(let x=0;x<width;x+=24){if(level==='EXO-1'&&x>=432&&x<1536)continue;rect(g,(x/24)%2?mid:ink,x,584,24,12);rect(g,(x/24)%2?ink:mid,x,596,24,12);}
  }else if(level.startsWith('NS')){
    for(let x=0;x<width;x+=16){const end=126+px(Math.sin(x/55)*28+Math.sin(x/17)*18);rect(g,shadow,x,0,16,end);rect(g,ink,x,end,16,6);rect(g,mid,x,end-8,16,6);}
    for(let x=54;x<width;x+=168){const h=48+px(x%68);for(let y=0;y<h;y+=2){const w=px(32*(1-y/h));rect(g,ink,x-w,118+y,w*2,2);rect(g,mid,x-w+4,118+y,w*2-8,2);}}
    for(let x=74;x<width;x+=242){for(let i=0;i<3;i++){const cx=x+i*22, h=42+(x+i*31)%60;for(let y=0;y<h;y+=2){const half=px(Math.min(10,y/2,(h-y)/2+5));rect(g,ink,cx-half,584-h+y,half*2,2);rect(g,mid,cx-half+2,584-h+y,half*2-4,2);rect(g,accent,cx,584-h+y,2,2,.72);}}}
    if(level==='NS-2')for(let x=180;x<width;x+=310){disk(g,x,376,48,ink);disk(g,x,376,40,mid);disk(g,x,376,30,shadow);disk(g,x,376,18,mid);disk(g,x,376,10,shadow);}
  }else{
    rect(g,shadow,0,0,width,720,level.startsWith('CM')?.58:level.startsWith('PER')?.48:1);
    for(let x=24;x<width;x+=248){
      panel(g,x,146,224,350,mid,0x688292);rect(g,shadow,x+14,164,196,312,level.startsWith('CM')?.48:level.startsWith('PER')?.45:1);
      for(let y=190;y<450;y+=64){rect(g,mid,x+26,y,168,4);rect(g,mid,x+26,y,4,46);
        if(level.startsWith('CM'))for(let i=0;i<5;i++){const dx=x+42+i*28;rect(g,accent,dx,y+16+(i%2)*12,14,8,.55);rect(g,mid,dx+14,y+20,14,4);}
        else for(let i=0;i<7;i++)rect(g,accent,x+38+i*20,y+32-(level==='PER-1'?Math.min(i,6-i)*8:i*4),20,4,.55);
      }
    }
    rect(g,ink,0,536,width,12);rect(g,mid,0,548,width,6);
  }
}
export function drawHeader(g:Graphics,accent:number){panel(g,12,4,836,84,0x27304b,accent);rect(g,0x12192f,24,14,812,62);}

export function drawPlanetPedestal(g:Graphics,x:number,y:number,r:number,accent:number){
  panel(g,x-50,y-50,100,100,0x303d60,0x7da4bd);
  rect(g,0x11213c,x-40,y-40,80,78);rect(g,0x5bbad2,x-38,y-38,4,70,.7);rect(g,0x8de6f2,x-34,y-38,18,4,.7);
  disk(g,x,y,r+2,ink);disk(g,x,y,r,0x527ea8);disk(g,x-4,y-4,Math.max(4,r-6),accent);
  rect(g,0xb7f0ed,x-r+8,y-8,r,4,.7);rect(g,0x284966,x-2,y+8,r-4,4,.7);
  panel(g,x-54,y+42,108,16,0x675369,0xc5a779);rect(g,accent,x-14,y+48,28,4);
}
export function drawRadiusRuler(g:Graphics,x:number,y:number,r:number){
  rect(g,ink,x-4,y-4,r+8,8);rect(g,0xffe19a,x,y-2,r,4);
  for(let d=0;d<=r;d+=6)rect(g,0xfff3bc,x+d,y-6,2,12);
  rect(g,0xffffff,x+r-2,y-8,4,16);rect(g,0xffffff,x-2,y-8,4,16);
}
// A recessed material-testing chamber, with a neutral target height.
export function drawStackingPit(g:Graphics,left:number,right:number,top:number,base:number){
  rect(g,ink,left,top,right-left,base-top+8);
  rect(g,0x292039,left+4,top+4,right-left-8,base-top-4);
  for(let y=top+12;y<base;y+=16)rect(g,0x48334f,left+4,y,right-left-8,2,.6);
  rect(g,0x806182,left,base,right-left,8);
  for(const x of [left-12,right]){panel(g,x,top-8,12,base-top+16,0x65546f,0xe0b48d);}
  for(let x=left+4;x<right;x+=20)rect(g,0xe2c48e,x,top,10,2,.85);
}
export function drawGnocchiParticle(g:Graphics){
  disk(g,0,0,12,ink);disk(g,0,0,10,0xc586b3);disk(g,-2,-2,6,0xe2a6cb);rect(g,0xffd9d6,-6,-6,6,4);
}
export function drawSpaghettiRod(g:Graphics,width:number){
  rect(g,ink,-width/2,-4,width,10);rect(g,0xc78dbb,-width/2+2,-2,width-4,6);rect(g,0xf1c4dc,-width/2+4,-2,width-8,2);
}
export function drawLasagnaSheet(g:Graphics,width:number,height:number){
  rect(g,ink,-width/2,-height/2,width,height);
  rect(g,0xc68db8,-width/2+2,-height/2+2,width-4,height-4);
  rect(g,0xf3c6dd,-width/2+2,-height/2+2,width-4,4);
  rect(g,0x885980,-width/2+2,height/2-6,width-4,4);
  for(let x=-width/2+8;x<width/2-8;x+=16){rect(g,0xe5aace,x,-2,6,4);rect(g,0xa26c9b,x+8,4,4,4);}
}
export function drawPastaScannerOverlay(g:Graphics){
  // Camera-fixed, nonmodal comparison; all three shapes receive equal emphasis.
  panel(g,236,132,388,122,0x255064,0x85e9e5);
  rect(g,0x112638,242,138,376,110);
  for(let i=0;i<3;i++){
    const x=248+i*124;rect(g,0x254355,x,144,116,78);rect(g,0x69c9cf,x,144,116,2);
    if(i===0){for(let r=0;r<3;r++)for(let c=0;c<4;c++){disk(g,x+18+c*26,158+r*22,8,0x71c9ce);disk(g,x+18+c*26,158+r*22,4,0xa7eee4);}}
    else if(i===1){for(let c=0;c<4;c++){rect(g,0x71c9ce,x+14+c*25,152,10,62);rect(g,0xa7eee4,x+16+c*25,154,2,58);}}
    else{for(let r=0;r<3;r++){rect(g,0x71c9ce,x+10,154+r*22,96,12);rect(g,0xa7eee4,x+12,156+r*22,92,2);}}
  }
}
export function drawPastaPiece(g:Graphics,kind:string,x=0,y=0){
  if(kind==='Gnocchi'){for(const [dx,dy] of [[-12,2],[0,-6],[12,3]]){disk(g,x+dx,y+dy,7,ink);disk(g,x+dx,y+dy,5,0xda90c1);rect(g,0xffd7b5,x+dx-2,y+dy-4,4,4);}}
  else if(kind==='Spaghetti'){for(let i=0;i<3;i++){rect(g,ink,x-17,y-12+i*9,34,7);rect(g,0xe5b0d9,x-15,y-10+i*9,30,4);}}
  else{panel(g,x-18,y-8,36,16,0xc27eb1,0xffd7b5);rect(g,0xe5b0d9,x-12,y-2,24,4);}
}
export function makeRoomTextures(scene:Phaser.Scene,accent:number){
  const prefix=`room-${accent.toString(16)}`;
  const make=(name:string,w:number,h:number,draw:(g:Graphics)=>void)=>{const key=`${prefix}-${name}`;if(!scene.textures.exists(key)){const g=scene.add.graphics();draw(g);g.generateTexture(key,w,h);g.destroy();}return key;};
  const hatch=make('hatch',80,94,g=>{panel(g,0,0,80,94,0x46506a,0xb1a18b);panel(g,12,12,56,82,0x24344b,0x8198aa);rect(g,ink,38,14,4,78);rect(g,accent,48,44,10,6);rect(g,0xc6e8dc,50,46,4,2);});
  const portal=(open:boolean,frame=0)=>make(`portal-${open?frame:'locked'}`,104,126,g=>{arch(g,0,0,104,126,ink);arch(g,4,4,96,122,0x6a516e);arch(g,10,10,84,116,0xa38a9c);arch(g,16,16,72,110,ink);arch(g,22,22,60,104,open?0x395c86:0x21243b);if(open){arch(g,28,28,48,98,frame?0x5497bd:0x467eaa);for(let y=48;y<118;y+=12)rect(g,accent,32+(y+frame*8)%16,y,22,2,.85);}for(const x of [8,88])for(let y=58;y<122;y+=16)rect(g,open?accent:0x9e8296,x,y,6,6);rect(g,ink,0,120,104,6);});
  return {hatch,locked:portal(false),open:[portal(true,0),portal(true,1)]};
}

export function drawSwitchSymbol(g: Graphics, label: string, color: number) {
  g.clear();
  if(['Gnocchi','Spaghetti','Lasagna'].includes(label)){drawPastaPiece(g,label);return;}
  if(label.includes('planet')){disk(g,0,0,label.startsWith('Big')?14:8,color);}
  else if(label.includes('rings')){const count=label.startsWith('Four')?4:2;for(let i=0;i<count;i++){const x=i%2*14-7,y=Math.floor(i/2)*14-(count===4?7:0);disk(g,x,y,6,color);disk(g,x,y,2,ink);}}
  else if(label.includes('link')){rect(g,color,-14,-4,10,8);rect(g,color,4,-4,10,8);if(label.startsWith('Joined'))rect(g,color,-4,-2,8,4);}
  else if(label.includes('ramp')||label==='Wait'||label==='Move'){for(let x=-12;x<12;x+=2)rect(g,color,x,label==='Wait'?6:px(8-(x+12)*(label.startsWith('Gentle')?.25:.8)),2,4);}
}

// Relay / vortex pilot apparatus: all artwork shares the two-pixel grid.
export function drawRelayPlatform(g:Graphics,x:number,top:number,w:number,phase:'solid'|'warning'|'ghost',periodic:boolean,scanned:boolean,beat:number){
  const color=phase==='warning'?0xf2b96c:periodic?0x79dbe4:0xde88c8;
  if(phase==='ghost'){
    for(let dx=0;dx<w;dx+=14){rect(g,ink,x-w/2+dx,top,10,10,.7);rect(g,color,x-w/2+dx,top,8,4,.65);}
  }else{
    panel(g,x-w/2,top,w,24,periodic?0x38566c:0x6d3a68,color);
    for(let dx=12;dx<w-10;dx+=16)rect(g,color,x-w/2+dx,top+10,8,4,.7);
  }
  if(scanned){
    for(const side of [-1,1]){const edge=x+side*(w/2+6);rect(g,color,edge-2,top-12,4,48);rect(g,color,side<0?edge:edge-12,top-12,12,4);rect(g,color,side<0?edge:edge-12,top+32,12,4);}
    if(periodic){rect(g,ink,x-w/2,top+30,w,8);rect(g,0x79dbe4,x-w/2+2,top+32,Math.max(2,(w-4)*beat),4);}
  }
}
export function drawRelaySpring(g:Graphics,x:number,top:number){
  panel(g,x-36,top-12,72,12,0x38566c,0x90eef0);
  for(let i=0;i<4;i++){rect(g,ink,x-20+i*12,top-32,8,20);rect(g,0x77d3d9,x-18+i*12,top-30,4,16);}
  rect(g,ink,x-30,top-36,60,8);rect(g,0xe2f5bb,x-26,top-34,52,4);
}
export function drawRelayCadence(g:Graphics,elapsed:number,reduced:boolean){
  panel(g,220,132,420,78,0x29455a,0x89dfe7);rect(g,0x14273a,228,140,404,62);
  for(let i=0;i<3;i++){
    const x=240+i*124;rect(g,0x3d6575,x,152,114,28);rect(g,0x9ae6e6,x,158,78,4);rect(g,0x9ae6e6,x+74,162,4,12);rect(g,0x9ae6e6,x+78,174,20,4);rect(g,0x9ae6e6,x+98,158,4,20);rect(g,0x9ae6e6,x+102,158,12,4);
  }
  if(!reduced)rect(g,0xffe2a1,240+Math.floor((elapsed%2400)/2400*362/2)*2,184,6,10);
  else rect(g,0x9ae6e6,240,190,362,2);
}
export function drawVortexDial(g:Graphics,x:number,y:number,fast:boolean){
  panel(g,x-104,y-65,208,100,0x37415f,0xb6a5df);rect(g,0x171c36,x-96,y-57,192,84);
  disk(g,x,y-9,30,ink);disk(g,x,y-9,26,0x4e6586);disk(g,x,y-9,20,0x202b49);
  const a=fast?-.6:-2.5;for(let n=2;n<=20;n+=2)rect(g,0xffd88e,x+Math.cos(a)*n,y-9+Math.sin(a)*n,4,4);
  for(let i=0;i<4;i++)rect(g,i<(fast?4:2)?0x82eadf:0x39465e,x-40+i*22,y+17,14,6);
}
export function drawVortexColumn(g:Graphics,x:number,top:number,floor:number,elapsed:number,scanned:boolean,reduced:boolean,active=true){
  const color=active?0x8cdbed:0x54536b;
  panel(g,x-48,floor-12,96,12,0x43455f,color);
  for(const r of [40,28,16]){rect(g,color,x-r,floor-18,r*2,2,.7);rect(g,color,x-r+8,floor-22,r*2-16,2,.55);}
  if(!active)return;
  if(scanned||reduced){
    rect(g,color,x-56,top,112,floor-top,.09);for(let dx=-52;dx<52;dx+=12)rect(g,color,x+dx,top,8,4,.95);
    for(let y=top;y<floor-20;y+=18){rect(g,color,x-54,y,2,8,.7);rect(g,color,x+52,y,2,8,.7);}
  }
  for(let i=0;i<(scanned?12:4);i++){
    const height=floor-top-24;const yy=floor-24-(i*41+(reduced?0:Math.floor(elapsed/30)*2))%height;
    const xx=x+(i%3-1)*28;
    if(reduced){rect(g,color,xx,yy,4,4,scanned?.9:.35);continue;}
    const alpha=scanned?.9:.35;
    rect(g,color,xx-2,yy,4,4,alpha);rect(g,color,xx-6,yy+4,4,4,alpha);rect(g,color,xx+2,yy+4,4,4,alpha);
  }
}
export function drawVortexBalcony(g:Graphics,left:number,right:number,top:number){
  panel(g,left,top,right-left,30,0x464260,0xaaa3e3);
  for(let x=left+8;x<right-12;x+=36)rect(g,0x7f759d,x,top+12,20,4);
}

// Pixel-stepped line, including diagonal molecular bonds (no smooth vector edges).
function pixelLine(g:Graphics,x1:number,y1:number,x2:number,y2:number,color:number,thickness=4,alpha=1){
  const steps=Math.max(1,Math.ceil(Math.max(Math.abs(x2-x1),Math.abs(y2-y1))/2));
  for(let i=0;i<=steps;i++)rect(g,color,x1+(x2-x1)*i/steps-thickness/2,y1+(y2-y1)*i/steps-thickness/2,thickness,thickness,alpha);
}
function hexFrame(g:Graphics,x:number,y:number,w:number,h:number,edge:number,inside:number,thickness=6){
  for(let dy=-h/2;dy<h/2;dy+=2){const half=px(w/2-(w/4)*Math.abs((dy+1)/(h/2)));rect(g,edge,x-half,y+dy,2*half,2);if(dy>=-h/2+thickness&&dy<h/2-thickness)rect(g,inside,x-half+thickness,y+dy,2*(half-thickness),2);}
}
export function drawHexRingPlatform(g:Graphics,x:number,top:number,width:number,phase:MoleculePhase,highlight:boolean,offset=0){
  const broken=phase==='broken',active=phase==='lit'||highlight;
  const color=broken||phase==='wobble'?0xd783b5:active?0x7be4b1:0x628f95;
  x+=offset;
  if(broken){for(let i=-width/2;i<width/2;i+=16)rect(g,color,x+i,top,8,4,.65);return;}
  hexFrame(g,x,top+24,width,48,ink,0x152b37,8);
  const points=[[-width/4,top+4],[width/4,top+4],[width/2-5,top+24],[width/4,top+44],[-width/4,top+44],[-width/2+5,top+24],[-width/4,top+4]];
  for(let i=0;i<6;i++){
    const [a,b]=points[i], [c,d]=points[i+1];pixelLine(g,x+a,b,x+c,d,color,6);
    if(i%2===0)pixelLine(g,x+a*.75,top+24+(b-top-24)*.65,x+c*.75,top+24+(d-top-24)*.65,color,2,.85);
  }
  rect(g,ink,x-width/2,top,width,8);rect(g,color,x-width/2+4,top,width-8,4);
  if(active)rect(g,0xd0ffda,x-width/4,top,width/2,2);
}
export function drawMoleculeBond(g:Graphics,x1:number,y1:number,x2:number,y2:number,lit:boolean){
  const color=lit?0xc3ffe0:0x7be4b1;
  pixelLine(g,x1,y1+15,x2,y2+15,ink,10,.9);
  pixelLine(g,x1,y1+11,x2,y2+11,color,4,.85);
  pixelLine(g,x1,y1+19,x2,y2+19,color,4,.85);
}
export function drawMoleculeElectrode(g:Graphics,x:number,top:number,active:boolean){
  panel(g,x-24,top-98,48,98,0x38555c,0x8aadb0);
  panel(g,x-18,top-88,36,42,0x192c38,active?0x7be4b1:0x7396a0);
  for(let y=top-36;y<top-4;y+=10)rect(g,active?0x7be4b1:0x527b87,x-14,y,28,4);
  rect(g,ink,x-32,top-6,64,8);rect(g,active?0x7be4b1:0x8aadb0,x-28,top-6,56,4);
}
export type SolarArtState = {phase:SolarPhase;field:SolarField;holeX:number;electronX:number;trapCleared:boolean};
export function drawSolarConduit(g:Graphics,state:SolarArtState,scanned:boolean,accent:number){
  const y=248,lit=state.phase==='docked';
  panel(g,460,y-30,1000,60,0x33536a,lit?0x7be4b1:0x8aafc2);
  rect(g,0x122637,470,y-20,980,40);rect(g,0x5b8296,472,y-18,976,4,.7);
  for(let x=530;x<1420;x+=48){rect(g,lit?0x7be4b1:0x416677,x,y+14,26,2);rect(g,0x597e8e,x,y-26,4,8);}
  for(const [x,color] of [[490,0xe491c1],[1430,0x77dfee]]){
    panel(g,x-30,y-38,60,76,0x304a60,color);disk(g,x,y,22,ink);disk(g,x,y,18,color);disk(g,x,y,12,0x23364a);
  }
  panel(g,920,y-47,80,94,0x435366,accent);rect(g,0x1c1731,932,y-28,56,56);rect(g,0xc389b0,934,y-24,24,48);rect(g,0x6cbcca,962,y-24,24,48);
  if(!state.trapCleared){hexFrame(g,1220,y,54,58,ink,0xb67942,5);hexFrame(g,1220,y,36,42,0xffce79,0x795337,5);rect(g,0xffe6a6,1216,y-16,8,28);}
  for(const [x,color,positive] of [[state.holeX,0xf4a8d2,1],[state.electronX,0x83e6f4,0]]){
    disk(g,x,y,18,ink);disk(g,x,y,15,color);rect(g,0xfff5e1,x-8,y-2,16,4);if(positive)rect(g,0xfff5e1,x-2,y-8,4,16);
  }
  if(scanned){
    const arrow=(x:number,yy:number,dir:number,color:number)=>{pixelLine(g,x-dir*38,yy,x+dir*38,yy,color,4);pixelLine(g,x+dir*38,yy,x+dir*24,yy-10,color,4);pixelLine(g,x+dir*38,yy,x+dir*24,yy+10,color,4);};
    arrow(790,y-56,state.field,0xf4a8d2);arrow(1130,y-56,-state.field,0x83e6f4);
    if(!state.trapCleared){for(let yy=y+38;yy<375;yy+=14)rect(g,0xffd180,1218,yy,4,8);}
  }
}

// Quantized strokes keep the plot and ramp edges on the same 2px grid as the other rooms.
function pixelLine(g:Graphics,color:number,x1:number,y1:number,x2:number,y2:number,size=4){
  const steps=Math.max(1,Math.ceil(Math.max(Math.abs(x2-x1),Math.abs(y2-y1))/2));
  for(let i=0;i<=steps;i++)rect(g,color,x1+(x2-x1)*i/steps-size/2,y1+(y2-y1)*i/steps-size/2,size,size);
}
export function drawGraphChalkboard(g:Graphics,targetPoints:readonly GraphPoint[],playerPoints:readonly GraphPoint[],progress:number,lamps:readonly boolean[],scanned:boolean,accent:number){
  panel(g,460,148,900,244,0x3f5965,accent);
  rect(g,0x142b35,476,180,868,198);
  const left=520,right=1320,top=204,bottom=350;
  for(let i=0;i<=6;i++)rect(g,0x34515c,left+(right-left)*i/6,top,2,bottom-top);
  for(let i=0;i<=3;i++)rect(g,0x34515c,left,top+(bottom-top)*i/3,right-left,2);
  rect(g,0xb3c8ce,left-2,top,4,bottom-top+2);rect(g,0xb3c8ce,left,bottom,right-left,4);
  const map=(p:GraphPoint)=>[left+(right-left)*Math.max(0,Math.min(1,p.t/6000)),bottom-(bottom-top)*Math.max(0,Math.min(1,(p.x-460)/900))] as const;
  const trace=(points:readonly GraphPoint[],color:number,size:number)=>{for(let i=1;i<points.length;i++){const a=map(points[i-1]),b=map(points[i]);pixelLine(g,color,a[0],a[1],b[0],b[1],size);}};
  trace(targetPoints,0x78dfe5,4);trace(playerPoints,0xffd17a,4);
  if(playerPoints.length){const x=left+(right-left)*Math.max(0,Math.min(1,progress));rect(g,0xffe0a0,x,top,2,bottom-top,.7);}
  for(let i=0;i<3;i++){
    const x=left+(right-left)*(i+.5)/3;
    panel(g,x-24,154,48,24,0x20343e,0x7996a0);rect(g,lamps[i]?0x7be4b1:0x455c65,x-18,160,36,12);
    if(scanned){const sx=left+(right-left)*i/3;rect(g,0x82e1dd,sx+6,184,(right-left)/3-12,4);}
  }
}
export function drawGraphTrack(g:Graphics,scanned:boolean){
  rect(g,ink,460,582,900,16);rect(g,0x57727b,464,586,892,10);
  for(let i=0;i<=6;i++)rect(g,i%2===0?0xe7e9cd:0x819fa2,460+i*150,582,4,i%2===0?16:8);
  if(scanned)for(const [x,w,c] of [[500,320,0x7adbdc],[820,200,0xecc879],[1020,320,0x7adbdc]]){rect(g,c,x,570,w,6,.85);rect(g,c,x,564,4,18);rect(g,c,x+w-4,564,4,18);}
}
export function drawRampBay(g:Graphics,x:number,y:number,ramp:FairRamp,cart:FairCart,cartProgress:number,title:string,accent:number){
  panel(g,x,y,456,220,0x485767,accent);rect(g,0x192b3b,x+12,y+30,432,178);
  const steep=ramp==='steep',startX=x+60,endX=x+390,startY=y+(steep?58:104),endY=y+174;
  for(let dx=0;dx<=endX-startX;dx+=2){const yy=startY+(endY-startY)*dx/(endX-startX);rect(g,ink,startX+dx,yy,2,endY-yy+10);rect(g,0x64798a,startX+dx,yy+4,2,endY-yy+2);rect(g,0xb2c4c8,startX+dx,yy,2,4);}
  rect(g,ink,endX-2,endY-58,4,64);for(let row=0;row<3;row++)for(let col=0;col<4;col++)rect(g,(row+col)%2?ink:0xf2ead9,endX+2+col*6,endY-58+row*6,6,6);
  const p=Math.max(0,Math.min(1,cartProgress)),cx=startX+(endX-startX-14)*p,cy=startY+(endY-startY)*p;
  panel(g,cx-24,cy-30,48,22,title.startsWith('TRIAL A')?0x4d94c4:0x66a9ac,0x9de6e8);
  for(const dx of [-14,14]){disk(g,cx+dx,cy-5,7,ink);disk(g,cx+dx,cy-5,3,0xb9d4d8);}
  if(cart==='heavy')panel(g,cx-16,cy-46,32,16,0xc4924a,0xffd77a);
  if(p>=1)rect(g,0x7be4b1,endX+8,endY+4,24,6);
}
export function drawFairTestBadges(g:Graphics,rampDiff:boolean,cartDiff:boolean){
  for(const [x,diff] of [[1057,rampDiff],[1282,cartDiff]] as const){panel(g,x-86,430,172,42,0x263a48,diff?0xe6ad63:0x7be4b1);const c=diff?0xe6ad63:0x7be4b1;rect(g,c,x-72,444,20,4);rect(g,c,x-72,452,20,4);if(diff)pixelLine(g,c,x-72,458,x-52,440,4);}
}
