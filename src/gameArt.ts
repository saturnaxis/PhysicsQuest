import type Phaser from 'phaser';
import { enhancedAvatarKey } from './enhancedAvatars';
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
  // Right-facing run: contact, passing, opposite contact, opposite passing.
  run0: { head: 0, lean: 1, feet: [[4,27],[17,26]], hands: [[15,19],[5,20]] },
  run1: { head: -1, lean: 1, feet: [[10,27],[7,23]], hands: [[11,19],[10,20]] },
  run2: { head: 0, lean: 1, feet: [[17,26],[4,27]], hands: [[5,20],[15,19]] },
  run3: { head: -1, lean: 1, feet: [[7,23],[10,27]], hands: [[10,20],[11,19]] },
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
  // Every unflipped texture faces right. Phaser mirrors it for left movement.
  // Distinct near/far limbs and forward-facing boots make the stride readable.
  const boot = ([fx, fy]: Joint, color: number) => {
    const top = Math.min(fy - 1, 26);
    rect(ink, fx - 1, top, 4, 3);
    rect(color, fx, top, 2, 1);
  };
  limb([12+x,21+y], pose.feet[0], 0x3f3757);
  boot(pose.feet[0], 0x6c6389);
  limb([7+x,17+y], pose.hands[0], palette.shadow);
  rect(ink, 5+x, 14+y, 11, 10);
  rect(palette.shadow, 6+x, 15+y, 9, 8);
  rect(palette.coat, 8+x, 15+y, 7, 7);
  rect(palette.trim, 13+x, 15+y, 2, 7);
  limb([10+x,21+y], pose.feet[1], 0x6c6389);
  boot(pose.feet[1], 0x899fc1);
  limb([10+x,17+y], pose.hands[1], palette.coat);
  rect(palette.skin, pose.hands[1][0]-1, pose.hands[1][1]-1, 2, 2);
  if (avatar === 'curie') {
    const [hx, hy] = pose.hands[1];
    rect(ink, hx, hy-3, 3, 4);
    rect(0x78e6b6, hx+1, hy-2, 1, 3);
  }

  // Hair/mane occupies the rear (left); a single visible eye, projecting nose
  // and chin occupy the leading (right) edge, even during jumps and hurt poses.
  const feline = avatar === 'lion' || avatar === 'cub';
  if (avatar === 'lion') {
    rect(ink, 2+x, 4+y, 13, 11);
    rect(palette.hair, 3+x, 5+y, 11, 9);
    rect(palette.hair, 4+x, 13+y, 5, 2);
  }
  if (avatar === 'curie') {
    rect(ink, 2+x, 2+y, 5, 6);
    rect(palette.hair, 3+x, 3+y, 3, 4);
  }
  if (avatar === 'einstein') {
    rect(ink, 2+x, 4+y, 6, 8);
    rect(0xe8e4ef, 3+x, 5+y, 4, 6);
  }
  rect(ink, 5+x, 2+y, 13, 13);
  rect(palette.hair, 6+x, 3+y, 11, 11);
  rect(palette.skin, 10+x, 6+y, 7, 7);
  rect(palette.light, 12+x, 7+y, 5, 4);
  if (feline) {
    rect(ink, 6+x, 2+y, 5, 5);
    rect(palette.skin, 7+x, 3+y, 3, 3);
    rect(ink, 15+x, 9+y, 5, 5);
    rect(palette.light, 15+x, 10+y, 4, 3);
    rect(ink, 19+x, 10+y, 1, 2);
    if (avatar === 'lion') {
      rect(0x3197c1, 8+x, 7+y, 5, 1);
      rect(0x7ccbe6, 13+x, 7+y, 4, 3);
    }
  } else {
    rect(ink, 16+x, 8+y, 4, 4);
    rect(palette.skin, 16+x, 9+y, 3, 2);
    rect(ink, 17+x, 12+y, 1, 1);
    if (avatar === 'einstein') {
      rect(0xf4eef3, 7+x, 3+y, 9, 3);
      rect(0xf4eef3, 15+x, 11+y, 4, 1);
    } else {
      rect(palette.hair, 7+x, 5+y, 7, 2);
    }
  }
  rect(ink, 15+x, 8+y, 1, 2);
}

export function makeAvatarArt(g: Graphics, texture: Texture) {
  for (const {key} of AVATARS) {
    for (const [name, pose] of Object.entries(poses)) {
      texture(name === 'idle' ? key : `${key}-${name}`, 44, 58, () => paintAvatar(g, key, pose));
    }
  }
}

function paintEnhancedAvatar(g: Graphics, avatar: Avatar, pose: Pose) {
  const palette = faces[avatar];
  const fill = (color: number, x: number, y: number, w: number, h: number, alpha = 1) =>
    g.fillStyle(color, alpha).fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  const plot = (color: number, x: number, y: number, w = 1, h = 1, alpha = 1) => fill(color, x, y, w, h, alpha);
  const line = (from: Joint, to: Joint, color: number, width = 3, outline = 1) => {
    const [x1, y1] = [from[0] * 2, from[1] * 2];
    const [x2, y2] = [to[0] * 2, to[1] * 2];
    const steps = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1), 1);
    for (const [shade, thick] of [[ink, width + outline * 2], [color, width]] as const) {
      for (let i = 0; i <= steps; i++) {
        const x = Math.round(x1 + (x2 - x1) * i / steps);
        const y = Math.round(y1 + (y2 - y1) * i / steps);
        fill(shade, x - Math.floor(thick / 2), y - Math.floor(thick / 2), thick, thick);
      }
    }
  };
  const x = pose.lean * 2;
  const y = pose.head * 2;
  const hairShadow = avatar === 'curie' ? 0x432f55 : avatar === 'einstein' ? 0x9fa0bf : avatar === 'cub' ? 0x9e6739 : 0x7b3f24;
  const coatLight = avatar === 'curie' ? 0x6d58a2 : avatar === 'einstein' ? 0xc39a71 : avatar === 'cub' ? 0x76ecde : 0xffffff;
  const trimLight = avatar === 'curie' ? 0xaff6d7 : avatar === 'einstein' ? 0xc99ea5 : avatar === 'cub' ? 0xffebb0 : 0x7ed7ee;
  const bodyLeft = 10 + x;
  const bodyTop = 28 + y;

  line([11 + pose.lean, 21 + pose.head], pose.feet[0], 0x4a415f, 4, 2);
  line([10 + pose.lean, 21 + pose.head], pose.feet[1], 0x7982a2, 4, 2);
  line([8 + pose.lean, 17 + pose.head], pose.hands[0], palette.shadow, 4, 2);
  line([11 + pose.lean, 17 + pose.head], pose.hands[1], palette.coat, 4, 2);

  for (const [fx, fy, color] of [[pose.feet[0][0], pose.feet[0][1], 0x6e6688], [pose.feet[1][0], pose.feet[1][1], 0x97a6bf]] as const) {
    const bootX = fx * 2 - 3;
    const bootY = Math.min(fy * 2 - 2, 53);
    fill(ink, bootX - 1, bootY - 1, 8, 6);
    fill(color, bootX, bootY, 6, 4);
    fill(0xe7eef8, bootX + 1, bootY, 3, 1, .75);
  }

  fill(ink, bodyLeft - 2, bodyTop - 1, 18, 21);
  fill(palette.shadow, bodyLeft - 1, bodyTop, 16, 18);
  fill(palette.coat, bodyLeft + 1, bodyTop + 1, 12, 16);
  fill(coatLight, bodyLeft + 2, bodyTop + 2, 3, 12, .9);
  fill(palette.trim, bodyLeft + 10, bodyTop + 2, 3, 13);
  fill(trimLight, bodyLeft + 10, bodyTop + 2, 1, 12, .9);
  fill(ink, bodyLeft + 6, bodyTop + 1, 1, 14, .6);
  plot(0xfff5d1, pose.hands[1][0] * 2 - 1, pose.hands[1][1] * 2 - 1, 4, 4);
  if (avatar === 'curie') {
    const hx = pose.hands[1][0] * 2 + 1;
    const hy = pose.hands[1][1] * 2 - 6;
    fill(ink, hx - 1, hy - 1, 7, 8);
    fill(0x78e6b6, hx, hy, 5, 6);
    fill(0xd7fff2, hx + 1, hy + 1, 1, 3);
  }

  if (avatar === 'lion') {
    fill(ink, 3 + x, 8 + y, 22, 18);
    fill(hairShadow, 4 + x, 9 + y, 20, 16);
    fill(palette.hair, 5 + x, 10 + y, 18, 14);
    fill(0xd77a4e, 11 + x, 22 + y, 7, 3);
  } else if (avatar === 'cub') {
    fill(ink, 7 + x, 8 + y, 18, 15);
    fill(hairShadow, 8 + x, 9 + y, 16, 13);
    fill(palette.hair, 9 + x, 10 + y, 14, 11);
  } else if (avatar === 'einstein') {
    fill(ink, 5 + x, 7 + y, 20, 16);
    fill(0xdad7eb, 6 + x, 8 + y, 18, 14);
    fill(0xf2f1f9, 8 + x, 10 + y, 14, 4);
    fill(0xbab8cd, 7 + x, 15 + y, 16, 4);
  } else {
    fill(ink, 7 + x, 7 + y, 16, 15);
    fill(hairShadow, 8 + x, 8 + y, 14, 13);
    fill(palette.hair, 9 + x, 9 + y, 12, 11);
  }

  fill(ink, 12 + x, 8 + y, 19, 18);
  fill(palette.skin, 15 + x, 11 + y, 12, 11);
  fill(palette.light, 17 + x, 12 + y, 9, 8);
  fill(0xffffff, 18 + x, 13 + y, 2, 2);
  fill(0xe9f2ff, 20 + x, 13 + y, 3, 2);
  fill(ink, 19 + x, 14 + y, 2, 2);
  fill(ink, 24 + x, 14 + y, 2, 2);
  fill(0x6d4a3f, 20 + x, 18 + y, 5, 1);
  fill(0xfef3de, 16 + x, 12 + y, 2, 6, .55);

  if (avatar === 'lion' || avatar === 'cub') {
    fill(ink, 13 + x, 6 + y, 8, 7);
    fill(palette.skin, 14 + x, 7 + y, 6, 5);
    fill(ink, 26 + x, 16 + y, 8, 8);
    fill(palette.light, 27 + x, 17 + y, 6, 5);
    fill(0xf8f7ff, 30 + x, 18 + y, 2, 1);
    fill(ink, 33 + x, 19 + y, 1, 3);
    fill(0x3f2d31, 29 + x, 20 + y, 3, 2);
    if (avatar === 'lion') {
      fill(0x2c8fbb, 18 + x, 14 + y, 8, 2);
      fill(0x8de5ff, 24 + x, 14 + y, 5, 5);
    }
  } else if (avatar === 'einstein') {
    fill(0xf5f1f8, 14 + x, 8 + y, 11, 4);
    fill(0xf5f1f8, 26 + x, 19 + y, 5, 2);
    fill(0xbab8cd, 27 + x, 20 + y, 2, 1);
  } else {
    fill(0xefe5ff, 13 + x, 8 + y, 7, 3);
    fill(0x7df0c0, 17 + x, 12 + y, 3, 1);
  }

  for (let i = 0; i < 5; i++) plot(0xffffff, 17 + x + i, 33 + y + (i % 2));
  fill(ink, 14 + x, 45 + y, 8, 1, .35);
}

export function makeEnhancedAvatarArt(g: Graphics, texture: Texture) {
  for (const { key } of AVATARS) {
    for (const [name, pose] of Object.entries(poses)) {
      texture(enhancedAvatarKey(key, name === 'idle' ? undefined : name), 44, 58, () => paintEnhancedAvatar(g, key, pose));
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
    rect(ink, 10, 8, 2, 2);rect(ink, 23, 14, 2, 2);
    rect(0xfff0ae, 8, 11, 3, 1);rect(0xd9f8ff, 21, 16, 3, 1);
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
    rect(0xffd6ef, 9, 7, 2, 2);rect(0xffd6ef, 18, 8, 2, 2);
    rect(0x3b254e, 9, 19, 14, 2);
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
    rect(ink, 11, 10, 2, 2);rect(ink, 23, 12, 2, 2);
    rect(0xffd166, 12, 5, 3, 2);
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
    rect(0xfff0b5, 15, 7, 1, 3);rect(0xfff0b5, 17, 11, 2, 1);
    rect(ink, 9, 12, 2, 2);rect(ink, 22, 12, 2, 2);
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
    rect(0xbcf4ff, 9, 6, 5, 1);rect(0x9bd9f0, 19, 17, 4, 1);
    rect(ink, 12, 11, 1, 2);rect(ink, 19, 11, 1, 2);
  });
}

// All dimensions below are in logical (2 physical pixel) art units.
function px(g: Graphics, color: number, x: number, y: number, w=1, h=1, alpha=1) {
  g.fillStyle(color,alpha).fillRect(Math.round(x)*2,Math.round(y)*2,w*2,h*2);
}
function disk(g: Graphics,color: number,x: number,y: number,rx: number,ry=rx,alpha=1) {
  for(let dy=-ry;dy<=ry;dy++){
    const half=Math.floor(rx*Math.sqrt(Math.max(0,1-(dy/ry)**2)));
    px(g,color,x-half,y+dy,half*2+1,1,alpha);
  }
}
function pixelSegment(g: Graphics,color: number,x1: number,y1: number,x2: number,y2: number,size=1,alpha=1) {
  const n=Math.max(Math.abs(x2-x1),Math.abs(y2-y1),1);
  for(let i=0;i<=n;i++)px(g,color,x1+(x2-x1)*i/n,y1+(y2-y1)*i/n,size,size,alpha);
}
function ring(g: Graphics,color: number,x: number,y: number,rx: number,ry: number,alpha=1) {
  for(let i=0;i<96;i++){const a=i*Math.PI/48;px(g,color,x+Math.cos(a)*rx,y+Math.sin(a)*ry,1,1,alpha);}
}
function frame(g: Graphics,x: number,y: number,w: number,h: number,base: number,light: number) {
  px(g,ink,x+1,y,w-2,h);px(g,ink,x,y+1,w,h-2);
  px(g,base,x+2,y+2,w-4,h-4);px(g,light,x+2,y+2,w-4,1);px(g,light,x+2,y+3,1,h-5);
  px(g,0x34304e,x+2,y+h-3,w-4,1);px(g,0x34304e,x+w-3,y+3,1,h-5);
}

export function makeCollectibleArt(g: Graphics,texture: Texture) {
  const glint=()=>{px(g,0xfff9df,12,1,1,5);px(g,0xfff9df,10,3,5,1);};
  const token=()=>{
    disk(g,ink,8,8,8);disk(g,0xb86d42,8,8,7);disk(g,0xffd166,8,7,6);disk(g,0x388cbd,8,7,4);
    px(g,0x84e4a2,5,5,3,2);px(g,0x56bd8c,9,8,3,2);px(g,0xb6f0ff,7,4,3,1);
    ring(g,0xffd166,8,9,7,3);px(g,0xfff1ae,3,9,3,1);
  };
  const sample=()=>{
    disk(g,ink,8,8,8);disk(g,0x254264,8,8,7);ring(g,0x7ce9ff,8,8,6,3);ring(g,0x7ce9ff,8,8,3,6);
    disk(g,0xffebaf,8,8,2);px(g,0xff90b7,2,7,2,2);px(g,0xff90b7,13,8,2,2);px(g,0xe1f9ff,8,2,1,1);
  };
  texture('token',34,34,token);texture('token-glint',34,34,()=>{token();glint();});
  texture('sample',34,34,sample);texture('sample-glint',34,34,()=>{sample();glint();});
  texture('checkpoint-pole',14,70,()=>{px(g,ink,1,0,5,34);px(g,0x8295b5,2,3,3,30);px(g,0xf5e8c8,2,3,1,30);disk(g,ink,3,2,2);px(g,0xffd166,2,1,3,2);px(g,ink,0,32,7,3);px(g,0x99afc5,1,32,5,2);});
  texture('checkpoint-banner',34,24,()=>{for(let y=0;y<12;y++){const w=16-Math.max(0,4-Math.abs(y-5));px(g,ink,0,y,w);if(y>0&&y<11)px(g,0xffffff,1,y,w-2);if(y===1)px(g,0xffffff,2,y,10);}});
  const badge=(key:string,w:number,h:number,base:number,light:number,icon:(x:number,y:number)=>void)=>texture(key,w,h,()=>{frame(g,1,1,w/2-2,h/2-2,base,light);icon(Math.floor(w/4),Math.floor(h/4));});
  const bolt=(x:number,y:number,c:number)=>{px(g,c,x-1,y-8,4,6);px(g,c,x-4,y-2,8,3);px(g,c,x-2,y+1,4,5);px(g,c,x-3,y+5,2,3);};
  badge('boost',46,50,0x54408c,0xa99bff,(x,y)=>{px(g,0x8cecef,x-6,y-7,3,6);px(g,0x8cecef,x+4,y-7,3,6);disk(g,ink,x,y+2,6);disk(g,0xffd166,x,y+2,4);px(g,0xfff5c2,x-1,y+1,2,2);});
  badge('shield',48,52,0x215d91,0x7ce9ff,(x,y)=>{for(let i=0;i<13;i++){const w=i<6?7:Math.max(1,13-i);px(g,ink,x-w,y-7+i,2*w+1);if(w>1)px(g,0x8cecef,x-w+1,y-7+i,2*w-1);}px(g,0xe5fcff,x-4,y-5,2,6);});
  badge('speed',50,48,0x8b4e44,0xffba75,(x,y)=>{bolt(x-3,y,0xffd166);bolt(x+4,y,0xffec9b);});
  badge('energy',48,50,0x285848,0x72f5a7,(x,y)=>bolt(x,y,0xffd166));
  badge('exciton',48,50,0x633b75,0xffaddb,(x,y)=>{disk(g,ink,x-4,y,5);disk(g,ink,x+4,y,5);disk(g,0x7ce9ff,x-4,y,4);disk(g,0xff8bcf,x+4,y,4);px(g,ink,x-6,y,5);px(g,ink,x+2,y,5);px(g,ink,x+4,y-2,1,5);});
  badge('mobility',48,50,0x20464e,0x72f5a7,(x,y)=>{pixelSegment(g,0x72f5a7,x-7,y+5,x-2,y-2,2);pixelSegment(g,0x72f5a7,x-2,y-2,x+2,y+1,2);pixelSegment(g,0x72f5a7,x+2,y+1,x+6,y-7,2);px(g,0x72f5a7,x+2,y-7,6,2);px(g,0x72f5a7,x+6,y-7,2,6);});
  badge('spring',48,50,0x533c65,0xdcb4ee,(x,y)=>{for(let i=0;i<4;i++)pixelSegment(g,0xffd166,x+(i%2?6:-6),y-7+i*4,x+(i%2?-6:6),y-3+i*4,2);px(g,0xffd166,x-7,y+8,15,2);});
  badge('evidence',48,50,0x283d60,0x8eb9ee,(x,y)=>{px(g,0xf6efd8,x-6,y-8,12,16);pixelSegment(g,0x38a98e,x-4,y,x-1,y+3,2);pixelSegment(g,0x38a98e,x-1,y+3,x+4,y-4,2);disk(g,0xffd166,x+5,y+6,3);});
  badge('motion',48,50,0x34456a,0x7ce9ff,(x,y)=>{for(const o of [-7,0])for(let i=0;i<7;i++)px(g,0x7ce9ff,x+o+i,y-7+i,1,15-i*2);});
}

export function makeLandmarkArt(g: Graphics,texture: Texture) {
  texture('pulsar',90,90,()=>{ring(g,0x705f9e,22,22,21,8);ring(g,0x98b8f4,22,22,15,10);disk(g,ink,22,22,13);disk(g,0x485fa5,22,22,11);disk(g,0x80beff,22,21,8);disk(g,0xd7f5ff,22,21,5);px(g,0xffffff,21,17,2,9);px(g,0xffffff,18,20,8,2);px(g,0xffda86,7,22,2,2);px(g,0xffda86,35,22,2,2);});
  const door=()=>{frame(g,14,24,22,34,0x203650,0x5ce1e6);px(g,ink,18,29,14,27);px(g,0x2b5267,19,30,12,26);px(g,0x82e4e6,24,31,2,20);px(g,0xffd166,20,43,2,2);px(g,0x62798e,4,57,42,2);};
  texture('goal',100,120,()=>{disk(g,ink,25,25,24,22);disk(g,0x657fa7,25,25,22,20);disk(g,0x9dbbd1,25,23,19,17);ring(g,0x596c91,25,25,15,20);px(g,0xd7e6e5,16,8,9,2);frame(g,2,25,46,34,0x556d8f,0xb3d2d9);px(g,0xffd166,5,29,7,2);px(g,0xffd166,38,29,7,2);door();});
  texture('goal-solar',100,120,()=>{frame(g,2,4,46,24,0x273f67,0x8bdde8);for(let y=7;y<24;y+=5)for(let x=5;x<44;x+=8){px(g,0x587fb1,x,y,7,4);px(g,0xa2d9ef,x,y,7,1);}px(g,ink,8,27,5,29);px(g,ink,37,27,5,29);px(g,0x8d9aaf,9,28,3,27);px(g,0x8d9aaf,38,28,3,27);door();});
}

export function makeMenuBadgeArt(g: Graphics,texture: Texture) {
  texture('menu-star',24,24,()=>{const pattern=['00000100000','00001110000','00001110000','11111111111','01111111110','00111111100','00011111000','00111011100','00110001100','01100000110'];pattern.forEach((row,y)=>[...row].forEach((p,x)=>{if(p==='1')px(g,ink,x,y+1);}));pattern.forEach((row,y)=>[...row].forEach((p,x)=>{if(p==='1'&&row[x-1]==='1'&&row[x+1]==='1'&&pattern[y-1]?.[x]==='1'&&pattern[y+1]?.[x]==='1')px(g,0xffd166,x,y+1);}));});
  texture('menu-secret',24,24,()=>{disk(g,ink,4,4,4);disk(g,0x5ce1e6,4,4,3);disk(g,ink,4,4,1);px(g,ink,5,5,6,6);px(g,0x5ce1e6,6,6,2,4);px(g,0x5ce1e6,8,8,2,2);});
}

// Bake reusable, sub-2048px tiles once so mobile play does not redraw thousands of rectangles every frame.
export function drawMainParallax(scene: Phaser.Scene,kind:'core'|'molecule'|'lab',accent:number,worldWidth:number,screenWidth:number) {
  const farWidth=kind==='core'?1200:1080;
  const midWidth=kind==='core'?1160:kind==='molecule'?1136:1044;
  const farKey=`main-parallax-${kind}-${accent}-far`,midKey=`main-parallax-${kind}-${accent}-mid`;
  const place=(key:string,width:number,factor:number,depth:number)=>{
    for(let x=0;x<screenWidth+worldWidth*factor;x+=width)scene.add.image(x,0,key).setOrigin(0,0).setScrollFactor(factor).setDepth(depth);
  };
  if(scene.textures.exists(farKey)&&scene.textures.exists(midKey)){
    place(farKey,farWidth,.15,-2);place(midKey,midWidth,.35,-1);return;
  }
  const far=scene.add.graphics();
  const mid=scene.add.graphics();
  if(kind==='core'){
    for(let x=0;x<farWidth/2;x+=4){const h=Math.round(40+25*Math.sin(x*Math.PI/300)+12*Math.sin(x*Math.PI/100));px(far,0x43527f,x,220-h,4,h+140,.48);px(far,0x7d82bd,x,220-h,4,2,.6);}
    for(let x=60;x<midWidth/2;x+=116){for(let j=0;j<7;j++)ring(mid,accent,x+Math.round(Math.sin(j*.8)*8),145+j*13,25-j*2,6,.29);pixelSegment(mid,0xb6a8eb,x,145,x,229,1,.2);}
  }else if(kind==='molecule'){
    for(let y=80;y<300;y+=38)for(let x=-20;x<farWidth/2;x+=54){const xx=x+(Math.floor(y/38)%2)*27;const p=[[xx-12,y],[xx-6,y-10],[xx+6,y-10],[xx+12,y],[xx+6,y+10],[xx-6,y+10],[xx-12,y]];for(let i=1;i<p.length;i++)pixelSegment(far,accent,p[i-1][0],p[i-1][1],p[i][0],p[i][1],1,.15);}
    for(let x=20;x<midWidth/2;x+=142){for(let i=0;i<5;i++){const a=x+i*22,b=205+(i%2)*15;if(i<4){pixelSegment(mid,accent,a,b,a+22,205+((i+1)%2)*15,2,.30);if(i%2===0)pixelSegment(mid,accent,a,b+4,a+22,209+((i+1)%2)*15,1,.24);}disk(mid,ink,a,b,6,6,.50);disk(mid,accent,a,b,4,4,.34);}}
  }else{
    for(let x=0;x<farWidth/2;x+=90){px(far,0x63758f,x+2,88,82,178,.23);px(far,0x8ba6c1,x+5,91,76,75,.14);px(far,0x9eb6c6,x+42,91,2,75,.2);px(far,0x9eb6c6,x+5,126,76,2,.2);}
    for(let x=40;x<midWidth/2;x+=174){px(mid,ink,x,158,112,63,.6);px(mid,0x506c79,x+2,160,108,59,.45);px(mid,0x233d4d,x+5,163,102,53,.85);pixelSegment(mid,accent,x+13,207,x+40,184,1,.5);pixelSegment(mid,accent,x+40,184,x+64,184,1,.5);pixelSegment(mid,accent,x+64,184,x+94,170,1,.5);px(mid,0x536d7e,x,248,125,5,.6);for(let i=0;i<4;i++){px(mid,0x637f8d,x+10+i*25,233,18,15,.5);px(mid,accent,x+13+i*25,236,12,3,.45);}}
  }
  if(!scene.textures.exists(farKey))far.generateTexture(farKey,farWidth,720);
  if(!scene.textures.exists(midKey))mid.generateTexture(midKey,midWidth,720);
  far.destroy();mid.destroy();
  place(farKey,farWidth,.15,-2);place(midKey,midWidth,.35,-1);
}
