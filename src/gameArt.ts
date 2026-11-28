import type Phaser from 'phaser';
import { AVATARS } from './variety';

type Avatar = typeof AVATARS[number]['key'];
type Graphics = Phaser.GameObjects.Graphics;
type Texture = (key: string, width: number, height: number, draw: () => void) => void;

const ink = 0x1c1731;
const faces = {
  lion: { hair: 0xa9542b, skin: 0xf5b857, light: 0xffde87, coat: 0xf8f0db, shadow: 0x899fc1, trim: 0x3197c1 },
  cub: { hair: 0xc88042, skin: 0xf8cb74, light: 0xffe6a3, coat: 0x60d8c8, shadow: 0x377b93, trim: 0xffd885 },
  einstein: { hair: 0xb9b9d7, skin: 0xdfa380, light: 0xffd3a1, coat: 0xb88a62, shadow: 0x6f5262, trim: 0x8d5865 },
  curie: { hair: 0x654366, skin: 0xe4ac86, light: 0xffd3ae, coat: 0x59467e, shadow: 0x382849, trim: 0x78e6b6 },
};

type Joint = readonly [number, number];
interface Pose { head: number; lean: number; feet: readonly [Joint, Joint]; hands: readonly [Joint, Joint] }
const poses: Record<string, Pose> = {
  idle: { head: 0, lean: 0, feet: [[7,27],[13,27]], hands: [[4,21],[16,21]] },
  run0: { head: 1, lean: 1, feet: [[3,27],[17,26]], hands: [[5,20],[17,17]] },
  run1: { head: 0, lean: 1, feet: [[9,27],[12,24]], hands: [[7,19],[14,21]] },
  run2: { head: 1, lean: 1, feet: [[17,26],[3,27]], hands: [[9,17],[12,20]] },
  run3: { head: 0, lean: 1, feet: [[12,24],[9,27]], hands: [[6,21],[16,18]] },
  rise: { head: -1, lean: 0, feet: [[6,24],[15,26]], hands: [[4,13],[16,10]] },
  fall: { head: 0, lean: 0, feet: [[5,27],[15,27]], hands: [[2,15],[18,15]] },
  double: { head: 1, lean: 1, feet: [[6,23],[15,24]], hands: [[6,19],[16,17]] },
  hurt: { head: -1, lean: -1, feet: [[5,26],[15,23]], hands: [[2,14],[17,11]] },
};

function paintAvatar(g: Graphics, avatar: Avatar, pose: Pose) {
  const palette = faces[avatar];
  const rect = (color: number, x: number, y: number, w: number, h: number) =>
    g.fillStyle(color).fillRect(x * 2, y * 2, w * 2, h * 2);
  const limb = (from: Joint, to: Joint, color: number) => {
    const steps = Math.max(Math.abs(to[0]-from[0]), Math.abs(to[1]-from[1]), 1);
    for (const [shade, width] of [[ink, 4], [color, 2]]) {
      for (let i = 0; i <= steps; i++) {
        const x = Math.round(from[0] + (to[0]-from[0]) * i / steps);
        const y = Math.round(from[1] + (to[1]-from[1]) * i / steps);
        rect(shade, x - width/2, Math.min(y - width/2, 29-width), width, width);
      }
    }
  };
  const x = pose.lean;
  const y = pose.head;
  limb([12+x,21+y], pose.feet[1], 0x6c6389);
  limb([8+x,21+y], pose.feet[0], 0x3f3757);
  limb([7+x,17+y], pose.hands[0], palette.shadow);
  rect(ink, 5+x, 14+y, 12, 10);
  rect(palette.shadow, 6+x, 15+y, 10, 8);
  rect(palette.coat, 7+x, 15+y, 8, 6);
  rect(palette.trim, 10+x, 15+y, 2, 7);
  limb([14+x,17+y], pose.hands[1], palette.coat);
  rect(palette.skin, pose.hands[1][0]-1, pose.hands[1][1]-1, 2, 2);
  if (avatar === 'curie') {
    const [hx, hy] = pose.hands[1];
    rect(ink, hx, hy-3, 3, 4);
    rect(0x78e6b6, hx+1, hy-2, 1, 3);
  }

  if (avatar === 'lion') {
    rect(ink, 2+x, 4+y, 18, 10);
    rect(palette.hair, 3+x, 5+y, 16, 8);
    rect(palette.hair, 4+x, 13+y, 4, 2);
    rect(palette.hair, 15+x, 13+y, 3, 2);
  }
  rect(ink, 5+x, 2+y, 12, 13);
  rect(ink, 3+x, 5+y, 16, 8);
  rect(palette.hair, 6+x, 3+y, 10, 11);
  rect(palette.hair, 4+x, 6+y, 14, 6);
  rect(palette.skin, 7+x, 6+y, 9, 7);
  rect(palette.light, 8+x, 7+y, 7, 4);
  if (avatar === 'lion' || avatar === 'cub') {
    rect(ink, 4+x, 3+y, 4, 4);
    rect(ink, 14+x, 3+y, 4, 4);
    rect(palette.skin, 5+x, 4+y, 2, 2);
    rect(palette.skin, 15+x, 4+y, 2, 2);
    rect(palette.light, 9+x, 10+y, 6, 3);
    rect(ink, 11+x, 10+y, 2, 1);
    if (avatar === 'lion') {
      rect(0x7ccbe6, 7+x, 7+y, 4, 3);
      rect(0x7ccbe6, 12+x, 7+y, 4, 3);
      rect(ink, 11+x, 8+y, 1, 1);
    }
  } else if (avatar === 'einstein') {
    rect(ink, 2+x, 4+y, 4, 6);
    rect(0xe8e4ef, 3+x, 5+y, 3, 4);
    rect(0xf4eef3, 7+x, 3+y, 9, 3);
    rect(0xf4eef3, 9+x, 10+y, 6, 2);
  } else {
    rect(ink, 14+x, 1+y, 5, 5);
    rect(palette.hair, 15+x, 2+y, 3, 3);
    rect(palette.hair, 7+x, 5+y, 9, 2);
  }
  rect(ink, 9+x, 8+y, 1, 2);
  rect(ink, 14+x, 8+y, 1, 2);
}

export function makeAvatarArt(g: Graphics, texture: Texture) {
  for (const {key} of AVATARS) {
    for (const [name, pose] of Object.entries(poses)) {
      texture(name === 'idle' ? key : `${key}-${name}`, 44, 58, () => paintAvatar(g, key, pose));
    }
  }
}

const terrain = {
  space: [0x24203b, 0x493454, 0x855980, 0xdeb2be],
  neutron: [0x252439, 0x413555, 0x936d9f, 0xdfbddb],
  matter: [0x102d39, 0x1b4d54, 0x438e81, 0xa8e8b3],
  lab: [0x192c49, 0x2f4f71, 0x658bbb, 0xc9e8f9],
} as const;

type Biome = keyof typeof terrain;
export function biomeFor(level: string): Biome {
  if (level.startsWith('NS')) return 'neutron';
  if (level.startsWith('CM')) return 'matter';
  if (level.startsWith('PER')) return 'lab';
  return 'space';
}

export function makeTerrainArt(g: Graphics, texture: Texture) {
  const fill = (c: number, x: number, y: number, w: number, h: number) => g.fillStyle(c).fillRect(x,y,w,h);
  for (const [biome, [shade, base, mid, top]] of Object.entries(terrain)) {
    for (const edge of ['middle','left','right','both']) {
      texture(`floor-${biome}-${edge}`,64,64,()=>{
        fill(shade,0,0,64,64);
        fill(base,0,5,64,49);
        fill(mid,0,3,64,10);
        fill(top,0,0,64,4);
        if (biome === 'lab') {
          fill(shade,3,16,58,32);
          fill(base,7,20,50,23);
          fill(mid,25,25,14,4);
          fill(top,14,36,5,3);
        } else {
          for (let i=0;i<5;i++) {
            const x=4+i*12;
            const y=18+(i*13)%28;
            fill(mid,x,y,8,4);
            fill(shade,x+3,y+4,8,4);
            if (biome === 'matter') fill(top,x+2,y-2,4,4);
            if (biome === 'neutron') fill(mid,x,y+11,10,2);
          }
        }
        // Cliff caps highlight the edge without moving the solid top surface.
        if (edge === 'left' || edge === 'both') {
          fill(mid,0,5,4,49);fill(top,0,4,3,13);fill(shade,4,35,4,19);
        }
        if (edge === 'right' || edge === 'both') {
          fill(mid,60,5,4,49);fill(top,61,4,3,13);fill(shade,56,35,4,19);
        }
      });
    }

    texture(`ledge-${biome}`,96,38,()=>{
      fill(shade,4,5,88,28);
      fill(base,5,8,86,19);
      fill(top,4,5,88,4);
      fill(mid,8,9,80,6);
      for(let x=12;x<84;x+=14){
        const y=biome==='lab'?19:17+(x%3)*2;
        fill(mid,x,y,8,4);
        if(biome==='matter')fill(top,x+2,y+1,4,3);
      }
      fill(mid,4,9,4,17);fill(mid,88,9,4,17);
      fill(shade,11,33,74,3);
    });
  }
  for (const kind of ['gnocchi','spaghetti','lasagna']) {
    texture(`pasta-${kind}`,96,38,()=>{
      fill(0x352344,4,5,88,17);
      fill(0xe9c1e3,4,5,88,4);
      if (kind === 'gnocchi') {
        for(let x=9;x<85;x+=13){
          const y=13+(x%3)*3;
          fill(0x352344,x-2,y-1,13,14);
          fill(0xb86da8,x,y,9,10);fill(0xf4acd3,x+2,y-2,5,4);
        }
      } else if (kind === 'spaghetti') {
        for(let y=12;y<29;y+=6){
          fill(0x352344,9+(y%4)*3,y-1,81-(y%4)*3,5);
          fill(0xc385cb,10+(y%4)*3,y,76-(y%4)*3,3);
          fill(0xf0b6db,13,y,17,2);fill(0xf0b6db,62,y,16,2);
        }
      } else {
        for(let y=11;y<30;y+=7){
          fill(0x352344,6+(y%3)*4,y-1,80,7);
          fill(0x996aa6,8+(y%3)*4,y,72,5);
          fill(0xe9a1c9,8+(y%3)*4,y,72,2);
        }
      }
    });
  }
}

export function makeEnemyArt(g: Graphics, texture: Texture) {
  const rect = (color: number, x: number, y: number, width: number, height: number) =>
    g.fillStyle(color).fillRect(x * 2, y * 2, width * 2, height * 2);

  texture('binaryEnemy', 64, 50, () => {
    rect(ink, 1, 7, 30, 11);
    rect(0x935b9f, 2, 9, 28, 7);
    rect(ink, 4, 4, 12, 13);
    rect(0xd48048, 5, 6, 10, 9);
    rect(0xffd166, 6, 5, 8, 8);
    rect(0xfff0ae, 7, 6, 3, 3);
    rect(ink, 18, 10, 10, 11);
    rect(0x528dca, 19, 12, 8, 8);
    rect(0x83e4f5, 20, 11, 6, 6);
    rect(0xf2fbff, 21, 12, 2, 2);
  });

  texture('noiseEnemy', 64, 50, () => {
    rect(ink, 1, 8, 30, 9);
    rect(ink, 6, 3, 20, 19);
    rect(0x623b73, 3, 9, 26, 7);
    rect(0x623b73, 8, 5, 16, 15);
    rect(0xff8ec7, 4, 12, 7, 2);
    rect(0xff8ec7, 9, 7, 3, 7);
    rect(0xff8ec7, 12, 10, 3, 8);
    rect(0xff8ec7, 15, 13, 3, 6);
    rect(0xff8ec7, 17, 8, 3, 6);
    rect(0xff8ec7, 20, 12, 8, 2);
  });

  texture('glitchEnemy', 64, 50, () => {
    rect(ink, 1, 9, 30, 9);
    rect(ink, 5, 3, 22, 19);
    rect(0x364672, 7, 4, 16, 5);
    rect(0x364672, 3, 9, 26, 7);
    rect(0x364672, 7, 16, 17, 5);
    rect(0x82dfed, 3, 9, 12, 3);
    rect(0xff738f, 15, 12, 14, 3);
    rect(0x82dfed, 8, 17, 11, 2);
    rect(0xecf6ff, 19, 6, 5, 2);
  });

  texture('crustEnemy', 64, 50, () => {
    rect(ink, 1, 9, 30, 11);
    rect(ink, 5, 5, 21, 18);
    rect(ink, 9, 2, 11, 6);
    rect(0x665174, 3, 10, 26, 9);
    rect(0x997e9f, 6, 7, 19, 10);
    rect(0x997e9f, 10, 4, 9, 5);
    rect(0xffca70, 14, 5, 3, 6);
    rect(0xffca70, 14, 10, 6, 2);
    rect(0xffca70, 18, 11, 2, 5);
    rect(0xffca70, 16, 15, 3, 5);
  });

  texture('vortexEnemy', 64, 50, () => {
    rect(ink, 2, 8, 28, 9);
    rect(ink, 7, 4, 18, 17);
    rect(ink, 11, 1, 10, 23);
    rect(0x69d3e8, 4, 8, 8, 3);
    rect(0x69d3e8, 8, 5, 11, 3);
    rect(0x69d3e8, 17, 6, 7, 3);
    rect(0x5394cf, 23, 9, 4, 7);
    rect(0x5394cf, 16, 16, 10, 3);
    rect(0x5394cf, 10, 14, 6, 4);
    rect(0xff86ca, 12, 10, 9, 4);
    rect(0xf5edff, 14, 10, 4, 2);
  });
}
