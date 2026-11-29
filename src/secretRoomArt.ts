import type Phaser from 'phaser';
import { GAME_WIDTH } from './gameData';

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
    rect(g,shadow,0,0,width,720);
    for(let x=24;x<width;x+=248){
      panel(g,x,146,224,350,mid,0x688292);rect(g,shadow,x+14,164,196,312);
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
export function drawBridgeSocket(g:Graphics,left:number,right:number,top:number,blueprint=false){
  for(const x of [left-22,right-8]){panel(g,x,top-12,30,54,0x65546f,0xe0b48d);rect(g,ink,x+6,top+4,18,12);rect(g,0xc287bf,x+8,top+6,14,4);}
  if(blueprint){rect(g,0x72e6ed,left,top-12,right-left,12,.22);for(let x=left;x<right;x+=32){rect(g,0x9ef6f7,x,top-12,22,2);rect(g,0x9ef6f7,x,top-2,22,2);rect(g,0x9ef6f7,x,top-10,2,8);}}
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
