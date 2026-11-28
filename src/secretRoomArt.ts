import type Phaser from 'phaser';
import { GAME_WIDTH } from './gameData';

const palette: Record<string, readonly [number, number]> = {
  'EXO-1': [0x101537,0x263c74], 'EXO-2': [0x181736,0x5b3852],
  'NS-1': [0x23132f,0x6a395a], 'NS-2': [0x141330,0x344281],
  'CM-1': [0x112b29,0x235b4f], 'CM-2': [0x102638,0x24556d],
  'PER-1': [0x172936,0x3c5761], 'PER-2': [0x211a37,0x51405a],
};

export function drawRoomBackdrop(g: Phaser.GameObjects.Graphics, level: string, accent: number) {
  const [shadow, mid] = palette[level];
  g.fillStyle(shadow).fillRect(0,0,GAME_WIDTH,720);
  g.fillStyle(mid,.32).fillRect(0,242,GAME_WIDTH,356);
  if(level.startsWith('EXO')){
    g.fillStyle(0x070d26).fillRect(48,248,1184,294);
    for(let i=0;i<125;i++){
      const x=52+(i*137)%1170, y=252+(i*83)%278;
      g.fillStyle(i%7===0?accent:0x8d9bc6,.62).fillRect(x,y,i%7===0?4:2,i%7===0?4:2);
    }
    const cx=level==='EXO-1'?960:430;
    for(let y=-96;y<96;y+=8){
      const half=Math.floor(Math.sqrt(96*96-y*y)/8)*8;
      g.fillStyle(y<0?accent:mid,.32).fillRect(cx-half,392+y,2*half,8);
    }
    g.lineStyle(8,mid).strokeRect(48,248,1184,294);
    for(const x of [45,333,944,1225])g.fillStyle(mid).fillRect(x,248,10,294);
  }else if(level.startsWith('NS')){
    for(let y=246;y<600;y+=30){
      for(let x=0;x<1280;x+=34){
        const rise=((x*13+y*7)%23);
        g.fillStyle(mid,(y+x)%4===0?.6:.31).fillRect(x,y+rise,34,31);
        g.fillStyle(accent,.15).fillRect(x+4,y+rise+8,18,4);
      }
    }
    if(level==='NS-2'){
      for(const x of [195,790,1100]){
        g.lineStyle(5,accent,.27).strokeCircle(x,407,55).strokeCircle(x,407,32).strokeCircle(x,407,12);
      }
    }else{
      for(const x of [105,470,1070]){
        g.fillStyle(accent,.36).fillTriangle(x-23,598,x+24,598,x,457);
        g.fillStyle(0xffcbea,.35).fillTriangle(x-7,593,x+4,593,x,462);
      }
    }
  }else if(level.startsWith('CM')){
    for(let y=276;y<576;y+=65){
      for(let x=35;x<1250;x+=100){
        const offset=y%2?35:0;
        g.lineStyle(3,accent,.22).lineBetween(x+offset,y,x+offset+52,y+26).lineBetween(x+offset+52,y+26,x+offset+100,y);
        g.fillStyle(mid).fillRect(x+offset-6,y-6,12,12);
        if(level==='CM-2')g.fillStyle(accent,.22).fillRect(x+offset+40,y+10,22,27);
      }
    }
  }else{
    for(const x of [53,362,671,980]){
      g.fillStyle(mid,.58).fillRect(x,274,245,144);
      g.fillStyle(shadow).fillRect(x+8,282,229,128);
      g.lineStyle(2,accent,.25);
      if(level==='PER-1'){
        g.lineBetween(x+28,386,x+219,386).lineBetween(x+28,386,x+28,303);
        g.lineBetween(x+38,369,x+94,334).lineBetween(x+94,334,x+152,334).lineBetween(x+152,334,x+210,369);
      }else{
        g.lineBetween(x+22,371,x+211,371).lineBetween(x+36,324,x+172,369);
        g.fillStyle(accent,.35).fillRect(x+68,321,20,12);
      }
    }
    g.fillStyle(mid).fillRect(0,538,1280,12);
  }
  g.fillStyle(shadow,.93).fillRect(0,0,1280,228);
  g.fillStyle(accent,.65).fillRect(0,228,1280,3);
  g.fillStyle(mid).fillRect(0,232,1280,6);
}

export function drawSwitchSymbol(g: Phaser.GameObjects.Graphics, label: string, color: number) {
  g.clear().fillStyle(color);
  if(label.includes('planet')){
    const radius=label.startsWith('Big')?13:7;
    g.fillCircle(0,0,radius);
    g.fillStyle(0x17233b,.55).fillRect(-radius,-1,radius*2,3);
  }else if(label==='Flat sheet'){
    g.fillRect(-13,-3,26,6);
  }else if(label==='Round lump'){
    g.fillCircle(0,0,9);
  }else if(label.includes('rings')){
    const count=label.startsWith('Four')?4:2;
    g.lineStyle(2,color);
    for(let i=0;i<count;i++)g.strokeCircle(i%2*12-6,Math.floor(i/2)*12-(count===4?6:0),4);
  }else if(label.includes('link')){
    g.fillRect(-12,-2,9,4).fillRect(3,-2,9,4);
    if(label.startsWith('Joined'))g.fillRect(-3,-2,6,4);
    g.fillRect(-14,-4,4,8).fillRect(10,-4,4,8);
  }else if(label.includes('ramp')){
    g.lineStyle(3,color).lineBetween(-12,9,12,9)
      .lineBetween(-12,9,12,label.startsWith('Steep')?-12:2);
  }else if(label==='Wait'||label==='Move'){
    g.lineStyle(3,color).lineBetween(-12,7,12,label==='Wait'?7:-8);
  }
}
