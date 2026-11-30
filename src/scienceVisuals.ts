import Phaser from 'phaser';

type Graphics = Phaser.GameObjects.Graphics;

export function drawWarning(g: Graphics, x: number, y: number) {
  g.fillStyle(0x07152f).fillTriangle(x, y - 24, x - 23, y + 14, x + 23, y + 14);
  g.lineStyle(3, 0xffd166).strokeTriangle(x, y - 20, x - 19, y + 12, x + 19, y + 12);
  g.fillStyle(0xffd166).fillRect(x - 2, y - 8, 4, 10).fillRect(x - 2, y + 5, 4, 4);
}

export type ZoneMark = 'boundary' | 'gravity' | 'flow' | 'field';

export function drawZoneMarks(g: Graphics, width: number, color: number, mark: ZoneMark) {
  g.lineStyle(3, color, .36);
  for (let px = -width / 2 + 44; px < width / 2 - 25; px += 88) {
    if (mark === 'gravity') {
      for (const y of [459, 472]) g.lineBetween(px - 10, y, px, y + 8).lineBetween(px, y + 8, px + 10, y);
    } else if (mark === 'flow' || mark === 'field') {
      const rows = mark === 'flow' ? [474, 485] : [448, 469, 490];
      for (const y of rows) {
        g.lineBetween(px - 23, y, px + 21, y);
        g.lineBetween(px + 13, y - 6, px + 21, y).lineBetween(px + 21, y, px + 13, y + 6);
      }
    } else {
      g.lineBetween(px - 12, 497, px + 12, 497).lineBetween(px - 6, 504, px + 6, 504);
    }
  }
  if (mark === 'field') {
    g.lineStyle(5, color, .38);
    for (const x of [-width / 2 + 18, width / 2 - 18]) g.lineBetween(x, 425, x, 512);
  }
}

function caption(scene: Phaser.Scene, x: number, y: number, text: string, size = 22) {
  return scene.add.text(x, y, text, {
    fontFamily: 'system-ui, sans-serif', fontSize: `${size}px`, fontStyle: 'bold', color: '#edf8ff',
  }).setOrigin(.5);
}

function cart(scene: Phaser.Scene, x: number, y: number, color: number, load = false) {
  const g = scene.add.graphics();
  g.fillStyle(0x83a4c9).fillRect(-29, -6, 58, 8);
  g.fillStyle(color).fillRect(-26, -24, 52, 18);
  g.fillStyle(0xf4f8ff).fillRect(-20, -21, 40, 4);
  g.fillStyle(0x517099).fillCircle(-16, 4, 8).fillCircle(16, 4, 8);
  g.fillStyle(0xcbe1fb).fillCircle(-16, 4, 3).fillCircle(16, 4, 3);
  if (load) g.fillStyle(0xffcc78).fillRect(-17, -40, 34, 16);
  return scene.add.container(x, y, [g]);
}

export function showExperiment(scene: Phaser.Scene, index: number, observation: string) {
  const stage = scene.add.container(0, 0, [
    scene.add.rectangle(640, 360, 880, 470, 0x07152f).setStrokeStyle(4, 0xe6a5ff),
    caption(scene, 640, 160, 'OBSERVE THE EXPERIMENT', 29),
    caption(scene, 640, 550, observation),
  ]).setScrollFactor(0).setDepth(350);
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const track = (y: number) => stage.add(scene.add.rectangle(640, y, 630, 5, 0x8deeff));

  if (index === 0) {
    track(484);
    stage.add(caption(scene, 640, 204, 'Same release height • no air resistance'));
    stage.add(scene.add.rectangle(640, 281, 470, 2, 0x456286));
    const large = scene.add.graphics({x: 470, y: 281});
    large.fillStyle(0xda98f2).fillCircle(0, -27, 27);
    large.fillStyle(0x642e84).fillCircle(-6, -40, 4).fillCircle(4, -43, 4).fillCircle(7, -33, 4);
    const small = scene.add.graphics({x: 810, y: 281});
    small.fillStyle(0xf3efdd).fillCircle(0, -16, 16);
    small.lineStyle(3, 0xe46774).lineBetween(-8, -24, 1, -8).lineBetween(1, -8, 9, -12);
    stage.add([large, small, caption(scene, 470, 513, 'Heavier ball'), caption(scene, 810, 513, 'Lighter ball')]);
    if (reducedMotion) [large, small].forEach(ball => ball.setY(481));
    else scene.tweens.add({targets: [large, small], y: 481, duration: 1100, ease: 'Quad.In'});
  } else if (index === 1) {
    track(407);
    stage.add(caption(scene, 640, 216, 'Position marked every 0.3 s'));
    const vehicle = cart(scene, 410, 391, 0x5ce1e6);
    stage.add(vehicle);
    for (let i = 0; i <= 4; i++) {
      const x = 410 + i * 110;
      const marker = scene.add.container(x, 0, [
        scene.add.circle(0, 427, 6, 0xffd166),
        caption(scene, 0, 453, `${(i * .3).toFixed(1)} s`, 17),
      ]).setVisible(reducedMotion || i === 0);
      stage.add(marker);
      if (!reducedMotion && i > 0) scene.time.delayedCall(i * 300, () => { if (marker.scene) marker.setVisible(true); });
    }
    if (reducedMotion) vehicle.setX(850);
    else scene.tweens.add({targets: vehicle, x: 850, duration: 1200, ease: 'Linear'});
  } else {
    track(410);
    stage.add(caption(scene, 640, 205, 'Equal forces from an ideal massless spring'));
    const light = cart(scene, 580, 394, 0x5ce1e6);
    const heavy = cart(scene, 700, 394, 0xa1afff, true);
    const spring = scene.add.graphics({x: 640, y: 375});
    spring.lineStyle(4, 0xe0e9ff).beginPath().moveTo(-33, 0);
    for (let i = 1; i <= 8; i++) spring.lineTo(-33 + i * 7, i % 2 ? -8 : 8);
    spring.lineTo(33, 0).strokePath();
    const forces = scene.add.graphics();
    forces.lineStyle(5, 0xffd166);
    forces.lineBetween(570, 315, 494, 315).lineBetween(494, 315, 507, 305).lineBetween(494, 315, 507, 325);
    forces.lineBetween(710, 315, 786, 315).lineBetween(786, 315, 773, 305).lineBetween(786, 315, 773, 325);
    const forceLeft = caption(scene, 532, 282, 'Spring on light cart', 17);
    const forceRight = caption(scene, 748, 282, 'Spring on heavy cart', 17);
    stage.add([spring, light, heavy, forces, forceLeft, forceRight]);
    if (!reducedMotion) {
      scene.tweens.add({targets: light, x: 560, delay: 620, duration: 450, ease: 'Quad.In'});
      scene.tweens.add({targets: heavy, x: 710, delay: 620, duration: 450, ease: 'Quad.In'});
      scene.tweens.add({targets: spring, x: 635, scaleX: 1.45, delay: 620, duration: 450, ease: 'Quad.In'});
      scene.time.delayedCall(1070, () => {
        if (!stage.scene) return;
        [spring, forces, forceLeft, forceRight].forEach(item => item.setVisible(false));
        scene.tweens.add({targets: light, x: 484, duration: 850, ease: 'Linear'});
        scene.tweens.add({targets: heavy, x: 748, duration: 850, ease: 'Linear'});
      });
    }
  }
  return stage;
}
