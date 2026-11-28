import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, PLAYER_SPEED } from './gameData';
import { JumpControl } from './jumpControl';
import { toggleFullscreen } from './fullscreen';
import { biomeFor } from './gameArt';
import { drawRoomBackdrop, drawSwitchSymbol } from './secretRoomArt';
import { roomPuzzles, isStomp } from './secretRoomPuzzles';
import { touchControls } from './touchControls';

export const SECRET_ROOM_SCENE = 'secret-room';
const FLOOR_TOP = 598;
const HATCH_X = 105;
const PORTAL_X = 1150;
const PILOT_WIDTH = 2048;
const ARCHIVE_FORK = 555;
const BRIDGE_LEFT = 1152;
const BRIDGE_RIGHT = 1664;
const PILOT_PORTAL = 1910;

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
  pads: Array<{ top: Phaser.GameObjects.Rectangle; label: Phaser.GameObjects.Text; sensor: Phaser.GameObjects.Zone; surface: number; symbol: Phaser.GameObjects.Graphics }> = [];
  stage = 0;
  hasClue = false;
  solved = false;
  leaving = false;
  private jumped = false;
  private bridge?: Phaser.Physics.Arcade.StaticGroup;
  private bridgeReady = false;

  private get archive() { return this.room.level === 'EXO-1'; }
  private get cavern() { return this.room.level === 'NS-1'; }
  private get pilot() { return this.archive || this.cavern; }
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
    this.bridge=undefined;
    this.bridgeReady=room.completed;
    this.hasClue = room.completed;
    this.solved = room.completed;
    this.leaving = false;
    this.paused = false;
    this.jumped = false;
    this.jump.reset();
    this.jumpPressed = false;
    const pad = this.input.gamepad?.getPad(0);
    this.prevA = Boolean(pad?.A);
    this.prevB = Boolean(pad?.B);
    this.prevX = Boolean(pad?.X);

    const puzzle = roomPuzzles[room.level];
    this.cameras.main.setBackgroundColor('#080f21');
    const width=this.pilot?PILOT_WIDTH:GAME_WIDTH;
    this.physics.world.setBounds(0,0,width,GAME_HEIGHT);
    this.cameras.main.setBounds(0,0,width,GAME_HEIGHT);
    drawRoomBackdrop(this.add.graphics(),room.level,room.accent);
    if(this.pilot)drawRoomBackdrop(this.add.graphics({x:GAME_WIDTH}),room.level,room.accent);
    this.text(640,57,puzzle.title,'#fff1cd',38).setScrollFactor(0).setDepth(20);
    this.task = this.text(640,114,'','#fff0b3',29).setScrollFactor(0).setDepth(20);
    this.status = this.text(640,169,'','#dcefff',22).setScrollFactor(0).setDepth(20);


    const biome=biomeFor(room.level);
    const terrain=this.physics.add.staticGroup();
    for(let x=32;x<width;x+=64){
      if(this.archive&&x>448&&x<1536)continue;
      if(this.cavern&&x>BRIDGE_LEFT&&x<BRIDGE_RIGHT)continue;
      terrain.add(this.add.image(x,FLOOR_TOP+32,`floor-${biome}-middle`));
    }
    const ledges=this.archive
      ? [[273,512,136],[427,446,124],[ARCHIVE_FORK,474,134],
        [726,377,128],[905,340,132],[1088,364,136],[1270,376,132],
        [732,535,142],[918,523,136],[1100,540,134],[1280,542,126],
        [1437,445,142],[1554,523,141]]
      : this.cavern ? [[268,519,116],[437,437,120],[628,489,135]] : puzzle.climb;
    for(const [x,top,width] of ledges){
      const ledge=this.add.image(x,top+12,`ledge-${biome}`).setDisplaySize(width,24);
      terrain.add(ledge);
    }
    this.player = this.physics.add.sprite(105, 552, room.avatar).setCollideWorldBounds(true).setDepth(10);
    this.player.body?.setSize(30, 54).setOffset(7, 3);
    this.player.setDragX(1500).setMaxVelocity(PLAYER_SPEED, 900);
    this.physics.add.collider(this.player, terrain);
    if(this.pilot)this.cameras.main.startFollow(this.player,true,.11,1,-190,0);
    if(this.archive)this.drawArchiveDisplays();
    if(this.cavern){
      const socket=this.add.graphics();
      socket.lineStyle(3,0xffda88,.65).lineBetween(BRIDGE_LEFT,FLOOR_TOP-10,BRIDGE_RIGHT,FLOOR_TOP-10);
      for(const x of [BRIDGE_LEFT,BRIDGE_RIGHT]){
        socket.fillStyle(0x5d446a).fillRect(x-16,FLOOR_TOP,32,22);
        socket.lineStyle(3,0xffda88).lineBetween(x-16,FLOOR_TOP,x+16,FLOOR_TOP);
      }
      this.text((BRIDGE_LEFT+BRIDGE_RIGHT)/2,520,'Wide, flat slot','#ffe9b2',22);
      this.bridge=this.physics.add.staticGroup();
      this.physics.add.collider(this.player,this.bridge);
      if(this.bridgeReady)this.buildCrossing();
    }

    const [deskX,deskTop]=puzzle.climb[puzzle.climb.length-1];
    const deskY=deskTop-44;
    const paper=this.add.graphics({x:deskX,y:deskY});
    paper.fillStyle(0x101831).fillRect(-21,-24,42,46);
    paper.lineStyle(2,room.accent).strokeRect(-21,-24,42,46);
    paper.fillStyle(0xffdf97).fillRect(-15, -20, 30, 37);
    paper.fillStyle(0x524461).fillRect(-9, -12, 18, 3).fillRect(-9, -5, 18, 3).fillRect(-9, 2, 10, 3);
    this.clue = this.physics.add.image(deskX, deskY, room.avatar).setAlpha(0);
    this.clue.setImmovable(true);
    const clueBody=this.clue.body as Phaser.Physics.Arcade.Body;
    clueBody.setAllowGravity(false).setSize(32,38);
    if (this.hasClue||this.pilot) { paper.setVisible(false); this.clue.disableBody(true, true); }
    this.physics.add.overlap(this.player, this.clue, () => {
      if (this.hasClue) return;
      this.hasClue = true;
      this.clue.disableBody(true, true);
      paper.setVisible(false);
      this.refresh();
    });

    this.pads=(this.archive?[]:this.cavern?[[824,551],[1020,551]]:puzzle.switches).map(([x,surface],index)=>{
      // Solid ledges below each sensor give the player a stable spot to jump again.
      const stand=this.add.image(x,surface+22,`ledge-${biome}`).setDisplaySize(140,22);
      terrain.add(stand);
      const top=this.add.rectangle(x,surface+5,106,10,room.accent).setStrokeStyle(2,0xf8eab1).setDepth(2);
      this.add.rectangle(x,surface-72,170,54,0x0a152d,.96).setStrokeStyle(2,room.accent).setDepth(2);
      const label=this.text(x,surface-72,'','#fff4da',20).setDepth(3);
      const symbol=this.add.graphics({x:x-60,y:surface-72}).setDepth(3);
      const sensor=this.add.zone(x,surface+11,98,22);
      this.physics.add.existing(sensor,true);
      this.physics.add.overlap(this.player,sensor,()=>this.stomp(index));
      return {top,label,sensor,surface,symbol};
    });

    const hatch = this.add.rectangle(HATCH_X, 554, 68, 82, 0x17293f).setStrokeStyle(3, 0x9ab5d5);
    this.add.circle(hatch.x + 17, hatch.y, 3, 0xffe4a5);
    const touch=document.documentElement.classList.contains('touch-layout');
    this.text(HATCH_X, 495, touch?'Hatch':'Hatch · E / X', '#d7e9fa', 17);
    this.apparatus=this.add.graphics({x:1001,y:318});
    const ring = this.add.ellipse(0, -43, 83, 105, 0x202b56).setStrokeStyle(5, room.accent);
    this.portal = this.add.container(this.pilot?PILOT_PORTAL:PORTAL_X, FLOOR_TOP, [ring, this.text(0, -112, 'Sky portal', '#fff1cd', 20)]);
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

  private drawArchiveDisplays() {
    const displays=this.add.graphics();
    for(const [x,y,r] of [[649,310,18],[650,550,34]]){
      displays.fillStyle(0x293b65).fillRoundedRect(x-49,y-47,98,94,8);
      displays.fillStyle(0x86aaf0).fillCircle(x,y,r);
      displays.lineStyle(4,0xffdc86).lineBetween(x,y,x+r,y);
      displays.fillStyle(0xffdc86).fillCircle(x,y,4);
    }
    this.text(655,245,'Small world  ↗','#fff4da',22);
    this.text(649,607,'Large world  ↘','#fff4da',22);
    this.text(1086,291,'Small world route','#ebf4fd',20);
    this.text(1100,484,'Large world route','#ebf4fd',20);
  }

  private buildCrossing() {
    for(let x=BRIDGE_LEFT+32;x<BRIDGE_RIGHT;x+=64){
      this.bridge?.add(this.add.image(x,FLOOR_TOP+12,'pasta-lasagna').setDisplaySize(64,24));
    }
  }

  private solvePilot() {
    if(this.solved)return;
    this.solved=true;
    this.stage=roomPuzzles[this.room.level].stages.length;
    this.room.award();
    this.refresh();
  }

  private updatePilotRoute() {
    if(!this.pilot)return;
    const body=this.player.body as Phaser.Physics.Arcade.Body;
    const grounded=body.blocked.down||body.touching.down;
    const {x,y}=this.player;
    if(y>656){
      body.reset(this.archive?ARCHIVE_FORK:1090,this.archive?440:560);
      this.jump.reset();
      this.jumped=false;
      this.refresh(this.archive?'Try another jump from the fork.':'Try again from the edge.');
    }else if(this.archive&&grounded&&x>1215&&x<1340&&y>490&&!this.solved){
      body.reset(ARCHIVE_FORK,440);
      this.jump.reset();
      this.jumped=false;
      this.refresh('Compare the center-to-edge lines. Which is shorter?');
    }else if(this.archive&&grounded&&x>1215&&x<1340&&y<370){
      this.solvePilot();
    }else if(this.cavern&&grounded&&this.bridgeReady&&x>BRIDGE_RIGHT+30){
      this.solvePilot();
    }
  }

  private refresh(message?: string) {
    const puzzle = roomPuzzles[this.room.level];
    const step = puzzle.stages[this.stage];
    this.task.setText(this.solved ? (this.room.completed?'Portal open':'Portal open  ·  +750 research points')
      : this.hasClue ? step.task : 'Climb to the glowing field note.');
    this.status.setText(message ?? (this.solved ? puzzle.complete : this.hasClue ? puzzle.clue : 'Follow the ledges. The note shows which switch to use.'));
    this.portal.setVisible(this.solved);
    if(this.pilot){
      this.task.setText(this.solved?'Sky portal open':this.archive?'Which planet has the smaller radius?':this.bridgeReady?'Cross the bridge you built.':'Which shape fits the flat bridge slot?');
      this.status.setText(message??(this.solved?'Follow the hallway to the sky portal.':this.archive?'Compare the lines from center to edge. Jump onto the route for your answer.':
        this.bridgeReady?'The sheet spans the gap. Walk to the far side.':'Jump onto the piece that fits. Then use it to cross.'));
    }
    this.pads.forEach(({top,label,symbol},i)=>{
      label.setText(this.solved||this.cavern&&this.bridgeReady?'Done':this.hasClue||this.cavern?step.pads[i]:'Read the note');
      if((this.hasClue||this.cavern)&&!this.solved)drawSwitchSymbol(symbol,step.pads[i],this.room.accent);
      else symbol.clear();
      label.setX(symbol.x+(symbol.commandBuffer.length?72:60));
      top.setFillStyle(this.room.accent,this.solved||!this.hasClue?.35:1);
    });
    if(!this.pilot)this.drawApparatus();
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
      [28,13].forEach((radius,i)=>{
        const x=-44+88*i;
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
      g.lineBetween(-63,-10,72,-10);
      if(this.solved)g.fillStyle(0xcff9a2).fillRect(-18,17,30,8);
    }else if(room==='EXO-2'){
      g.lineStyle(4,accent).lineBetween(-82,-18,-60,-18).lineBetween(-60,-18,-47,15)
        .lineBetween(-47,15,-32,15).lineBetween(-32,15,-19,-18).lineBetween(-19,-18,11,-18)
        .lineBetween(11,-18,24,15).lineBetween(24,15,39,15).lineBetween(39,15,52,-18).lineBetween(52,-18,83,-18);
    }else if(room==='NS-2'){
      g.lineStyle(3,accent);
      for(const x of [-53,-26,26,53])g.strokeCircle(x,-4,9).strokeCircle(x,-4,4);
    }else if(room==='CM-2'){
      g.fillStyle(0x7290a6).fillRect(-80,-32,10,62).fillRect(70,-32,10,62);
      g.fillStyle(accent).fillCircle(this.solved?-52:-18,-12,10).fillCircle(this.solved?52:18,12,10);
      g.fillStyle(0x13223c).fillRect(this.solved?-58:-24,-13,12,2)
        .fillRect(this.solved?46:12,11,12,2).fillRect(this.solved?51:17,6,2,12);
    }else{
      g.lineStyle(4,accent).lineBetween(-76,-15,-24,22).lineBetween(-24,22,75,22);
      if(this.stage>0||this.solved)g.lineBetween(-76,-42,-10,22);
      g.fillStyle(0xe6e8db).fillRect(-8,11,31,9).fillRect(31,11,31,9);
    }
  }

  private stomp(index: number) {
    if(this.paused||this.solved||this.cavern&&this.bridgeReady||!this.hasClue&&!this.cavern)return;
    const body=this.player.body as Phaser.Physics.Arcade.Body;
    if (!isStomp(this.jumped,body.velocity.y,body.bottom,this.pads[index].surface)) return;
    this.jumped=false;
    const puzzle=roomPuzzles[this.room.level];
    const step=puzzle.stages[this.stage];
    if(index!==step.answer){
      this.status.setText(step.hint);
      this.pads[index].top.setFillStyle(0xea8f8f);
      return;
    }
    if(this.cavern){
      this.bridgeReady=true;
      this.buildCrossing();
      this.refresh();
      this.pads[index].top.setFillStyle(0xb9f4a4);
      return;
    }
    this.stage++;
    if(this.stage===puzzle.stages.length){
      this.solved=true;
      this.room.award();
    }
    this.refresh();
    this.pads[index].top.setFillStyle(0xb9f4a4);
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

    this.updatePilotRoute();
    const position = this.player.x;
    const atPortal = this.solved && Math.abs(position - this.portal.x) < 27 && this.player.y > FLOOR_TOP - 87;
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
    if (grounded) this.jumped = false;
    const held = this.cursor.up.isDown || this.cursor.space.isDown || this.keys.W.isDown || a || touchControls.isHeld('jump');
    const launch = this.jump.step(time, grounded, body.velocity.y, jump, held, false);
    if (launch) {
      if(launch.launched)this.jumped=grounded||this.jumped;
      this.player.setVelocityY(launch.velocity);
    }
    const frame = grounded ? '' : body.velocity.y < 0 ? '-rise' : '-fall';
    const texture = this.room.avatar + frame;
    if (this.textures.exists(texture) && this.player.texture.key !== texture) this.player.setTexture(texture);

  }
}
