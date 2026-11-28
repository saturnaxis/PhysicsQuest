import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, PLAYER_SPEED } from './gameData';
import { JumpControl } from './jumpControl';
import { toggleFullscreen } from './fullscreen';
import { roomPuzzles, isStomp, relayIsOpen } from './secretRoomPuzzles';
import { touchControls } from './touchControls';

export const SECRET_ROOM_SCENE = 'secret-room';
const FLOOR_TOP = 598;
const PAD_TOP = 554;
const PAD_X = [470, 650, 830];
const HATCH_X = 105;
const PORTAL_X = 1150;

export type SecretRoomLaunch = {
  level: string;
  avatar: string;
  accent: number;
  completed: boolean;
  award: () => void;
  leave: (portal: boolean) => void;
};

export class SecretRoomScene extends Phaser.Scene {
  room!: SecretRoomLaunch;
  player!: Phaser.Physics.Arcade.Sprite;
  clue!: Phaser.Physics.Arcade.Image;
  task!: Phaser.GameObjects.Text;
  status!: Phaser.GameObjects.Text;
  portal!: Phaser.GameObjects.Container;
  apparatus!: Phaser.GameObjects.Graphics;
  pads: Array<{ top: Phaser.GameObjects.Rectangle; label: Phaser.GameObjects.Text; sensor: Phaser.GameObjects.Zone }> = [];
  stage = 0;
  hasClue = false;
  solved = false;
  leaving = false;
  lastPad = -1;
  relayStart = 0;
  paused = false;
  private jump = new JumpControl();
  private jumpPressed = false;
  private prevA = false;
  private prevB = false;
  private prevX = false;
  private cursor!: Phaser.Types.Input.Keyboard.CursorKeys;
  private keys!: Record<string, Phaser.Input.Keyboard.Key>;

  constructor() { super(SECRET_ROOM_SCENE); }

  create(room: SecretRoomLaunch) {
    this.room = room;
    this.stage = 0;
    this.hasClue = room.completed;
    this.solved = room.completed;
    this.leaving = false;
    this.paused = false;
    this.lastPad = -1;
    this.jump.reset();
    this.jumpPressed = false;
    const pad = this.input.gamepad?.getPad(0);
    this.prevA = Boolean(pad?.A);
    this.prevB = Boolean(pad?.B);
    this.prevX = Boolean(pad?.X);

    const puzzle = roomPuzzles[room.level];
    this.cameras.main.setBackgroundColor('#080f21');
    this.physics.world.setBounds(0, 0, GAME_WIDTH, GAME_HEIGHT);
    const wall = this.add.graphics();
    wall.fillStyle(room.accent, .08).fillRect(30, 24, 1220, FLOOR_TOP);
    wall.lineStyle(3, room.accent, .22).strokeRect(30, 24, 1220, FLOOR_TOP - 24);
    for (let x = 42; x < 1240; x += 106) {
      wall.lineStyle(2, room.accent, .12).lineBetween(x, 260, x, FLOOR_TOP);
      wall.fillStyle(room.accent, .20).fillRect(x, FLOOR_TOP - 21, 64, 3);
    }
    this.text(640, 57, puzzle.title, '#fff1cd', 36);
    this.text(640, 105, puzzle.objective, '#e4edf8', 23);
    this.task = this.text(640, 155, '', '#fff0b3', 24);
    this.status = this.text(640, 203, '', '#cbeaff', 20);
    this.text(640, 672, 'Jump to climb  ·  Land from above to stomp a switch', '#b9cce5', 19);

    const terrain = this.physics.add.staticGroup();
    const floor = this.add.rectangle(640, FLOOR_TOP + 20, GAME_WIDTH, 40, 0x203351).setStrokeStyle(3, room.accent);
    terrain.add(floor);
    puzzle.climb.forEach((x, i) => {
      const ledge = this.add.rectangle(x, 489 - i * 113, 125, 22, 0x273e61).setStrokeStyle(3, room.accent);
      terrain.add(ledge);
    });
    this.player = this.physics.add.sprite(105, 552, room.avatar).setCollideWorldBounds(true).setDepth(10);
    this.player.body?.setSize(30, 54).setOffset(7, 3);
    this.player.setDragX(1500).setMaxVelocity(PLAYER_SPEED, 900);
    this.physics.add.collider(this.player, terrain);

    const [,, deskX] = puzzle.climb;
    const paper = this.add.graphics({ x: deskX, y: 222 });
    paper.fillStyle(0xffdf97).fillRect(-15, -20, 30, 37);
    paper.fillStyle(0x524461).fillRect(-9, -12, 18, 3).fillRect(-9, -5, 18, 3).fillRect(-9, 2, 10, 3);
    this.clue = this.physics.add.image(deskX, 222, room.avatar).setAlpha(0);
    this.clue.setImmovable(true);
    const clueBody=this.clue.body as Phaser.Physics.Arcade.Body;
    clueBody.setAllowGravity(false).setSize(32,38);
    if (this.hasClue) { paper.setVisible(false); this.clue.disableBody(true, true); }
    this.physics.add.overlap(this.player, this.clue, () => {
      if (this.hasClue) return;
      this.hasClue = true;
      this.clue.disableBody(true, true);
      paper.setVisible(false);
      this.refresh();
    });

    this.pads = PAD_X.map((x, index) => {
      const top = this.add.rectangle(x, PAD_TOP + 6, 112, 12, room.accent).setStrokeStyle(2, 0xf8eab1);
      this.add.rectangle(x, PAD_TOP + 28, 83, 32, 0x203351).setStrokeStyle(2, room.accent);
      const label = this.text(x, PAD_TOP + 28, '', '#fff4da', 17).setDepth(2);
      const sensor = this.add.zone(x, PAD_TOP + 14, 112, 28);
      this.physics.add.existing(sensor, true);
      this.physics.add.overlap(this.player, sensor, () => this.stomp(index));
      return { top, label, sensor };
    });

    const hatch = this.add.rectangle(HATCH_X, 554, 68, 82, 0x17293f).setStrokeStyle(3, 0x9ab5d5);
    this.add.circle(hatch.x + 17, hatch.y, 3, 0xffe4a5);
    const touch=document.documentElement.classList.contains('touch-layout');
    this.text(HATCH_X, 495, touch?'Hatch':'Hatch · E / X', '#d7e9fa', 17);
    this.apparatus=this.add.graphics({x:1008,y:335});
    const ring = this.add.ellipse(0, -43, 83, 105, 0x202b56).setStrokeStyle(5, room.accent);
    this.portal = this.add.container(PORTAL_X, FLOOR_TOP, [ring, this.text(0, -112, 'Sky portal', '#fff1cd', 20)]);
    this.refresh();

    this.cursor = this.input.keyboard!.createCursorKeys();
    this.keys = this.input.keyboard!.addKeys('A,D,W,E') as Record<string, Phaser.Input.Keyboard.Key>;
    for (const key of ['UP', 'SPACE', 'W']) {
      this.input.keyboard!.on('keydown-' + key, (event: KeyboardEvent) => {
        if (!event.repeat && !this.paused) this.jumpPressed = true;
      });
    }
    this.input.keyboard!.on('keydown-ESC', () => this.exit(false));
    this.input.keyboard!.on('keydown-Q', () => this.exit(false));
    this.input.keyboard!.on('keydown-P', () => this.togglePause());
    touchControls.attach(() => this.togglePause());
    this.input.keyboard!.on('keydown-F',()=>void toggleFullscreen());
  }

  private text(x: number, y: number, value: string, color: string, size: number) {
    return this.add.text(x, y, value, {
      fontFamily: 'system-ui, sans-serif', fontSize: `${size}px`, fontStyle: 'bold',
      color, align: 'center', wordWrap: { width: 1120 },
    }).setOrigin(.5);
  }

  private refresh(message?: string) {
    const puzzle = roomPuzzles[this.room.level];
    const step = puzzle.stages[this.stage];
    this.task.setText(this.solved ? (this.room.completed?'Portal open':'Portal open  ·  +750 research points') : this.hasClue
      ? `${this.stage + 1}/${puzzle.stages.length}   ${step.task}` : 'Find the field document above the ledges.');
    this.status.setText(message ?? (this.solved ? puzzle.complete : this.hasClue ? puzzle.clue : ''));
    this.portal.setVisible(this.solved);
    this.pads.forEach(({ top, label }, i) => {
      label.setText(this.solved || !this.hasClue ? '—' : step.pads[i]);
      top.setAlpha(this.solved || !this.hasClue || !step.pads[i] ? .28 : 1);
    });
    this.drawApparatus();
    if (step?.timing) this.relayStart = this.time.now;
  }

  private drawApparatus() {
    const g=this.apparatus.clear();
    const accent=this.room.accent;
    g.fillStyle(0x13223c).fillRect(-99,-68,198,136);
    g.lineStyle(3,accent,.65).strokeRect(-99,-68,198,136);
    const room=this.room.level;
    const count=roomPuzzles[room].stages.length;
    for(let i=0;i<count;i++){
      g.fillStyle(i<this.stage||this.solved?accent:0x344767).fillRect(-20*(count-1)+i*40-6,49,12,8);
    }
    if(room==='EXO-1'){
      [11,18,25].forEach((radius,i)=>{
        if(i>=this.stage&&!this.solved)return;
        const x=-56+56*i;
        g.fillStyle(accent,.85).fillCircle(x,26-radius,radius);
        g.fillStyle(0xf4e6bd).fillRect(x-19,30,38,3);
      });
    }else if(room==='NS-1'){
      g.fillStyle(0x526988).fillRect(-88,4,43,23).fillRect(45,4,43,23);
      if(this.stage>=1||this.solved)g.fillStyle(accent).fillRect(-8,2,16,36);
      if(this.solved)g.fillStyle(0xd9eaff).fillRect(-47,-7,94,11);
    }else if(room==='CM-1'){
      g.fillStyle(0x526988).fillRect(-74,-3,11,21).fillRect(63,13,11,21);
      g.lineStyle(5,accent);
      if(this.stage>0||this.solved)g.lineBetween(-64,8,-14,8);
      if(this.stage>1||this.solved)g.lineBetween(-14,8,0,8).lineBetween(0,8,0,23);
      if(this.solved)g.lineBetween(0,23,65,23);
    }else if(room==='PER-1'){
      g.lineStyle(2,0x587494).lineBetween(-70,29,76,29).lineBetween(-70,29,-70,-42);
      g.lineStyle(5,accent);
      if(this.stage>0||this.solved)g.lineBetween(-63,24,-18,-20);
      if(this.stage>1||this.solved)g.lineBetween(-18,-20,27,-20);
      if(this.solved)g.lineBetween(27,-20,72,24);
    }else{
      g.lineStyle(2,0x587494).lineBetween(-80,-20,80,-20).lineBetween(-80,18,80,18);
      for(let i=0;i<=this.stage;i++){
        if(i>3)break;
        g.fillStyle(accent,.35+i*.15).fillCircle(-66+i*44,i%2?18:-20,8);
      }
    }
  }

  private stomp(index: number) {
    if (this.paused || this.solved || this.lastPad === index) return;
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    if (!isStomp(body.velocity.y, body.bottom, PAD_TOP)) return;
    const puzzle = roomPuzzles[this.room.level];
    const step = puzzle.stages[this.stage];
    if (!step.pads[index]) return;

    this.lastPad = index;
    this.player.setVelocityY(-330);
    this.jump.afterBounce();
    if (!this.hasClue) { this.refresh('Collect the field document first.'); return; }
    const onBeat = !step.timing || relayIsOpen(this.time.now - this.relayStart);
    if (index !== step.answer || !onBeat) {
      this.status.setText(step.hint + '\n' + puzzle.clue);
      return;
    }

    this.stage++;
    if (this.stage === puzzle.stages.length) {
      this.solved = true;
      this.room.award();
    }
    this.refresh();
  }

  private togglePause() {
    this.paused = !this.paused;
    if (this.paused) {
      this.physics.pause();
      this.status.setText('Paused');
    } else {
      this.physics.resume();
      this.refresh();
    }
    this.jumpPressed = false;
    this.jump.clearBuffer();
    touchControls.show(true, this.paused);
  }

  private exit(portal: boolean) {
    if (this.leaving) return;
    this.leaving = true;
    this.room.leave(portal);
  }

  update(time: number) {
    if (this.leaving) return;
    const pad = this.input.gamepad?.getPad(0);
    const a = Boolean(pad?.A), b = Boolean(pad?.B), x = Boolean(pad?.X);
    const touchJump=touchControls.consume('jump');
    const jump=(a&&!this.prevA)||touchJump||this.jumpPressed;
    const leave = b && !this.prevB;
    const keyUse=Phaser.Input.Keyboard.JustDown(this.keys.E);
    const touchUse=touchControls.consume('scan');
    const use=(x&&!this.prevX)||keyUse||touchUse;
    this.prevA = a;
    this.prevB = b;
    this.prevX = x;
    this.jumpPressed = false;
    if (leave) { this.exit(false); return; }
    if (this.paused) return;

    const position = this.player.x;
    const atPortal = this.solved && Math.abs(position - PORTAL_X) < 27 && this.player.y > FLOOR_TOP - 87;
    const atHatch = Math.abs(position - HATCH_X) < 41 && this.player.y > FLOOR_TOP - 90;
    touchControls.setAction('Leave','Leave secret room',atHatch);
    if (atPortal || (atHatch && use)) { this.exit(atPortal); return; }

    const axis = pad?.axes[0]?.getValue() ?? 0;
    const left = this.cursor.left.isDown || this.keys.A.isDown || pad?.left || axis < -.25 || touchControls.isHeld('left');
    const right = this.cursor.right.isDown || this.keys.D.isDown || pad?.right || axis > .25 || touchControls.isHeld('right');
    const direction = Number(Boolean(right)) - Number(Boolean(left));
    this.player.setAccelerationX(direction * 1350);
    if (direction) this.player.setFlipX(direction < 0);
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    const grounded = body.blocked.down || body.touching.down;
    if (grounded) this.lastPad = -1;
    const held = this.cursor.up.isDown || this.cursor.space.isDown || this.keys.W.isDown || a || touchControls.isHeld('jump');
    const launch = this.jump.step(time, grounded, body.velocity.y, jump, held, false);
    if (launch) this.player.setVelocityY(launch.velocity);
    const frame = grounded ? '' : body.velocity.y < 0 ? '-rise' : '-fall';
    const texture = this.room.avatar + frame;
    if (this.textures.exists(texture) && this.player.texture.key !== texture) this.player.setTexture(texture);

    if (!this.solved && this.hasClue && roomPuzzles[this.room.level].stages[this.stage].timing) {
      const ready = relayIsOpen(this.time.now - this.relayStart);
      this.pads[1].top.setFillStyle(ready ? 0xc5f593 : 0x607699);
      this.pads[1].label.setText(ready ? 'DIP' : 'Full light');
    }
  }
}
