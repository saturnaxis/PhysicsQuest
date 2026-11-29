import Phaser from 'phaser';

const HEART = [
  '0110110',
  '1111111',
  '1111111',
  '0111110',
  '0011100',
  '0001000',
];

export function drawHealth(graphics: Phaser.GameObjects.Graphics, health: number, total: number) {
  graphics.clear();
  for (let heart = 0; heart < total; heart++) {
    for (let row = 0; row < HEART.length; row++) {
      for (let col = 0; col < HEART[row].length; col++) {
        if (HEART[row][col] !== '1') continue;
        graphics.fillStyle(0x07152f).fillRect(heart * 28 + col * 3 - 1, row * 3 - 1, 5, 5);
      }
    }
    graphics.fillStyle(heart < health ? 0xff7796 : 0x8498b3);
    HEART.forEach((row, y) => [...row].forEach((pixel, x) => {
      if (pixel === '1') graphics.fillRect(heart * 28 + x * 3, y * 3, 3, 3);
    }));
  }
}

export function drawTimer(graphics: Phaser.GameObjects.Graphics, x: number, y: number, fraction: number, color: number, scaleX = 1) {
  for (let i = 0; i < 6; i++) {
    graphics.fillStyle(0x07152f).fillRect(x + i * 10 * scaleX, y, 9 * scaleX, 6);
    graphics.fillStyle(i < Math.ceil(fraction * 6) ? color : 0x526789).fillRect(x + (i * 10 + 1) * scaleX, y + 1, 7 * scaleX, 4);
  }
}

export function scorePopup(scene: Phaser.Scene, x: number, y: number, points: number) {
  if (scene.cameras.main.scrollX + 80 > x) x = scene.cameras.main.scrollX + 80;
  const popup = scene.add.text(x, y - 23, `+${points}`, {
    fontFamily: RETRO_FONT,
    fontSize: '24px',
    fontStyle: 'bold',
    color: '#ffe28a',
    stroke: '#1c1731',
    shadow: {offsetX:2,offsetY:2,color:'#1c1731',blur:0,fill:true},
    strokeThickness: 5,
  }).setOrigin(.5, 1).setDepth(30);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    scene.time.delayedCall(720, () => popup.destroy());
  } else {
    scene.tweens.add({ targets: popup, y: popup.y - 18, alpha: 0, delay: 360, duration: 360, onComplete: () => popup.destroy() });
  }
}

export const RETRO_FONT = 'monospace';
const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Cosmetic only: a bounded number of transient squares, no physics bodies. */
export function pixelBurst(scene: Phaser.Scene,x:number,y:number,kind:'dust'|'sparkle'|'impact',color?:number) {
  if(reduceMotion())return;
  const count=kind==='dust'?4:6;
  for(let i=0;i<count;i++){
    const angle=kind==='dust'?Math.PI+(i+.5)*Math.PI/count:i*Math.PI*2/count;
    const radius=kind==='dust'?14:kind==='impact'?26:22;
    const size=i%3===0?4:2;
    const square=scene.add.rectangle(Math.round(x/2)*2,Math.round(y/2)*2,size,size,color??(kind==='dust'?0xd7cfbb:i%2?0x7ce9ff:0xffd166)).setDepth(25);
    scene.tweens.add({targets:square,x:Math.round((x+Math.cos(angle)*radius)/2)*2,y:Math.round((y+Math.sin(angle)*radius)/2)*2,alpha:0,duration:kind==='dust'?190:280,onComplete:()=>square.destroy()});
  }
  if(kind==='impact'){
    const flash=scene.add.rectangle(Math.round(x/2)*2,Math.round(y/2)*2,12,4,0xfff4ce).setDepth(26);
    scene.time.delayedCall(40,()=>flash.destroy());
  }
}

/** Track support visually; never modify body velocity, contacts, or jump state. */
export class LandingDust {
  private airborne=false;
  private falling=false;
  reset(){this.airborne=false;this.falling=false;}
  update(scene: Phaser.Scene,body: Phaser.Physics.Arcade.Body){
    const grounded=(body.blocked.down||body.touching.down)&&body.velocity.y>=0;
    if(!grounded){this.airborne=true;if(body.velocity.y>100)this.falling=true;}
    else {if(this.airborne&&this.falling)pixelBurst(scene,body.center.x,body.bottom,'dust');this.reset();}
  }
}
