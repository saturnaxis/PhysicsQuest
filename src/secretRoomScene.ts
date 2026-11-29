import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, PLAYER_SPEED } from './gameData';
import { JumpControl } from './jumpControl';
import { toggleFullscreen } from './fullscreen';
import { biomeFor } from './gameArt';
import { drawRoomBackdrop, drawRoomParallax, drawHeader, drawSwitchSymbol, drawPlanetPedestal, drawRadiusRuler, drawBridgeSocket, makeRoomTextures } from './secretRoomArt';
import { roomPuzzles, isStomp, ARCHIVE_DIVIDER, ARCHIVE_GATE, ARCHIVE_LEDGE_LAYOUT, ROOM_SCAN_MS, PASTA_FEEDBACK, archiveRouteContact } from './secretRoomPuzzles';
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
  cue: (frequency: number) => void;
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
  private bridgeBuilding = false;
  private warping = false;
  private archiveUpperRoute = false;
  private gate?: Phaser.GameObjects.Rectangle;
  private gateArt?: Phaser.GameObjects.Graphics;
  private scanOverlay?: Phaser.GameObjects.Graphics;
  private scanPulse?: Phaser.GameObjects.Graphics;
  private scanTimer?: Phaser.Time.TimerEvent;
  private pulseTimer?: Phaser.Time.TimerEvent;
  private portalSprite!: Phaser.GameObjects.Image;
  private portalFrames!: string[];
  private portalLocked!: string;
  private drips?: Phaser.GameObjects.Graphics;
  private reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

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
    this.bridgeBuilding=false;
    this.warping=false;
    this.archiveUpperRoute=room.completed;
    this.gate=undefined;
    this.gateArt=undefined;
    this.scanOverlay=undefined;
    this.scanPulse=undefined;
    this.scanTimer=undefined;
    this.pulseTimer=undefined;
    this.drips=undefined;
    this.time.paused=false;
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
    drawRoomParallax(this,room.level,room.accent,width);
    drawRoomBackdrop(this.add.graphics().setDepth(-3),room.level,room.accent,width);
    drawHeader(this.add.graphics().setDepth(20).setScrollFactor(0),room.accent);
    this.text(430,27,puzzle.title,'#fff1cd',30).setScrollFactor(0).setDepth(21);
    this.task = this.text(430,61,'','#fff0b3',23).setScrollFactor(0).setDepth(21).setWordWrapWidth(810);
    this.status = this.text(430,106,'','#dcefff',21).setScrollFactor(0).setDepth(21).setWordWrapWidth(820).setStroke('#1c1731',5);

    const biome=biomeFor(room.level);
    const terrain=this.physics.add.staticGroup();
    for(let x=32;x<width;x+=64){
      if(this.archive&&x>448&&x<1536)continue;
      if(this.cavern&&x>BRIDGE_LEFT&&x<BRIDGE_RIGHT)continue;
      terrain.add(this.add.image(x,FLOOR_TOP+32,`floor-${biome}-middle`));
    }
    const ledges=this.archive ? ARCHIVE_LEDGE_LAYOUT
      : this.cavern ? [[268,519,116],[437,437,120]] : puzzle.climb;
    for(const [x,top,width] of ledges){
      const ledge=this.add.image(x,top+12,`ledge-${biome}`).setDisplaySize(width,24);
      terrain.add(ledge);
    }
    this.player = this.physics.add.sprite(105, 552, room.avatar).setCollideWorldBounds(true).setDepth(10);
    this.player.body?.setSize(30, 54).setOffset(7, 3);
    this.player.setDragX(1500).setMaxVelocity(PLAYER_SPEED, 900);
    if(this.pilot)this.cameras.main.startFollow(this.player,true,.11,1,-190,0);
    if(this.archive){
      this.drawArchiveDisplays();
      // The lower corridor ends against a solid wall; the ceiling over its
      // last section prevents a double jump over the divider from the pad.
      this.addBarrier(ARCHIVE_DIVIDER.x,ARCHIVE_DIVIDER.y,ARCHIVE_DIVIDER.width,ARCHIVE_DIVIDER.height);
      this.addBarrier(1198,414,208,16);
      if(!this.solved){
        this.gate=this.addBarrier(ARCHIVE_GATE.x,ARCHIVE_GATE.y,ARCHIVE_GATE.width,ARCHIVE_GATE.height,false);
        this.gateArt=this.add.graphics().setDepth(5);
        this.gateArt.fillStyle(0x1c1731).fillRect(1520,0,16,720).fillStyle(0x64dbe6,.85).fillRect(1524,0,8,720);
        for(let y=0;y<720;y+=28)this.gateArt.fillStyle(0xc2f8f4).fillRect(1524,y,8,4);
      }
      const warp=this.add.graphics().setDepth(3);
      warp.fillStyle(0x1c1731).fillRect(1236,532,88,10).fillStyle(0x9163a5).fillRect(1240,532,80,6);
      for(let x=1244;x<1318;x+=12)warp.fillStyle(0xffd08a).fillRect(x,534,6,4);
      this.text(1280,468,'RETURN PAD','#ffe0a1',17).setStroke('#1c1731',4);
    }
    if(this.cavern){
      drawBridgeSocket(this.add.graphics().setDepth(2),BRIDGE_LEFT,BRIDGE_RIGHT,FLOOR_TOP);
      this.text((BRIDGE_LEFT+BRIDGE_RIGHT)/2,520,'Wide, flat slot','#ffe9b2',22).setStroke('#1c1731',4);
      this.bridge=this.physics.add.staticGroup();
      this.physics.add.collider(this.player,this.bridge);
      if(this.bridgeReady)this.buildCrossing(false);
      this.drips=this.add.graphics().setScrollFactor(.5).setDepth(-2);
    }
    this.scanOverlay=this.add.graphics().setDepth(8).setVisible(false);
    this.scanPulse=this.add.graphics().setDepth(9).setVisible(false);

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

    this.pads=(this.archive?[]:puzzle.switches).map(([x,surface],index)=>{
      // Solid ledges below each sensor give the player a stable spot to jump again.
      const stand=this.add.image(x,surface+22,`ledge-${biome}`).setDisplaySize(140,22);
      terrain.add(stand);
      const top=this.add.rectangle(x,surface+5,106,10,room.accent).setStrokeStyle(2,0xf8eab1).setDepth(2);
      this.add.rectangle(x,surface-72,170,54,0x1c1731,.96).setStrokeStyle(4,room.accent).setDepth(2);
      const label=this.text(x,surface-72,'','#fff4da',20).setDepth(3);
      const symbol=this.add.graphics({x:x-60,y:surface-72}).setDepth(3);
      const sensor=this.add.zone(x,surface+11,98,22);
      this.physics.add.existing(sensor,true);
      this.physics.add.overlap(this.player,sensor,()=>this.stomp(index));
      return {top,label,sensor,surface,symbol};
    });

    // Check the descending stomp sensor before the terrain collider zeros velocity.
    this.physics.add.collider(this.player,terrain);
    const textures=makeRoomTextures(this,room.accent);
    this.add.image(HATCH_X,FLOOR_TOP,textures.hatch).setOrigin(.5,1).setDepth(1);
    const touch=document.documentElement.classList.contains('touch-layout');
    this.text(HATCH_X,485,touch?'Hatch':'Hatch · E / X', '#d7e9fa', 17).setStroke('#1c1731',4);
    this.apparatus=this.add.graphics({x:1001,y:318});
    this.portalFrames=textures.open;
    this.portalLocked=textures.locked;
    this.portalSprite=this.add.image(0,0,textures.locked).setOrigin(.5,1);
    this.portal = this.add.container(this.pilot?PILOT_PORTAL:PORTAL_X, FLOOR_TOP, [this.portalSprite, this.text(0, -145, 'Sky portal', '#fff1cd', 20).setStroke('#1c1731',4)]).setDepth(2);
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
    const returnHint=this.text(GAME_WIDTH-24,28,'ESC / Q / B  RETURN','#fff1cd',16).setOrigin(1,.5).setScrollFactor(0).setDepth(22).setStroke('#1c1731',4).setVisible(!touch);
    const layoutObserver=new MutationObserver(()=>returnHint.setVisible(!document.documentElement.classList.contains('touch-layout')));
    layoutObserver.observe(document.documentElement,{attributes:true,attributeFilter:['class']});
    this.events.once('shutdown',()=>layoutObserver.disconnect());
    touchControls.attach(() => this.togglePause(), () => this.exit(false), 'Return to level');
    touchControls.setAction(this.pilot?'Scan':'Leave',this.pilot?'Scan':'Leave secret room');
    this.input.keyboard!.on('keydown-F',()=>void toggleFullscreen());
  }

  private text(x: number, y: number, value: string, color: string, size: number) {
    return this.add.text(x, y, value, {
      fontFamily: 'system-ui, sans-serif', fontSize: `${size}px`, fontStyle: 'bold',
      color, align: 'center', wordWrap: { width: 1120 },
    }).setOrigin(.5);
  }

  private addBarrier(x:number,y:number,w:number,h:number,visible=true) {
    const block=this.add.rectangle(x+w/2,y+h/2,w,h,0x1c1731).setVisible(visible).setDepth(3);
    this.physics.add.existing(block,true);
    this.physics.add.collider(this.player,block);
    if(visible){const g=this.add.graphics().setDepth(4);g.fillStyle(0x635477).fillRect(x+4,y+4,w-8,h-8);for(let yy=y+8;yy<y+h-8;yy+=20)g.fillStyle(0x9e8299).fillRect(x+6,yy,4,4);}
    return block;
  }

  private drawArchiveDisplays() {
    const displays=this.add.graphics().setDepth(1);
    for(const [x,y,r] of [[650,310,18],[650,530,34]])drawPlanetPedestal(displays,x,y,r,this.room.accent);
    this.text(650,244,'↑ Upper route','#fff4da',20).setStroke('#1c1731',4);
    this.text(650,596,'↓ Lower route','#fff4da',20).setStroke('#1c1731',4);
  }

  private scan() {
    if(!this.pilot||this.warping)return;
    if(this.cavern&&(this.bridgeReady||this.bridgeBuilding))return;
    const x=this.player.x;
    if(this.cavern&&(x<BRIDGE_LEFT-560||x>BRIDGE_RIGHT+100)){
      this.refresh('Move toward the bridge socket, then Scan.');return;
    }
    this.room.cue(640);
    this.scanOverlay?.clear().setVisible(true);
    if(this.scanOverlay){
      if(this.archive){for(const [px,py,r] of [[650,310,18],[650,530,34]])drawRadiusRuler(this.scanOverlay,px,py,r);}
      else drawBridgeSocket(this.scanOverlay,BRIDGE_LEFT,BRIDGE_RIGHT,FLOOR_TOP,true);
    }
    this.scanTimer?.remove(false);
    this.scanTimer=this.time.delayedCall(ROOM_SCAN_MS,()=>{this.scanOverlay?.setVisible(false);this.refresh();});
    const pulse=this.scanPulse;
    if(pulse){
      this.tweens.killTweensOf(pulse);this.pulseTimer?.remove(false);
      pulse.clear().setPosition(this.player.x,this.player.y).setVisible(true).setScale(1).setAlpha(.9);
      for(let i=0;i<64;i++){const a=i*Math.PI/32;const dx=Math.round(Math.cos(a)*42/2)*2,dy=Math.round(Math.sin(a)*42/2)*2;pulse.fillStyle(0x90f0e9).fillRect(dx,dy,4,4);}
      if(this.reducedMotion.matches)this.pulseTimer=this.time.delayedCall(350,()=>pulse.setVisible(false));
      else this.tweens.add({targets:pulse,scale:3,alpha:0,duration:520,onComplete:()=>pulse.setVisible(false)});
    }
    this.refresh(this.archive?'Compare the glowing center-to-edge rulers.':'Blueprint: a continuous, wide flat slab.');
  }

  private buildCrossing(animate=true) {
    this.bridgeBuilding=true;
    const count=(BRIDGE_RIGHT-BRIDGE_LEFT)/64;
    const place=(i:number)=>{
      const x=BRIDGE_LEFT+32+i*64;
      this.bridge?.add(this.add.image(x,FLOOR_TOP+12,'pasta-lasagna').setDisplaySize(64,24));
      if(animate)this.sparkles(x,FLOOR_TOP-8);
      if(i===count-1){this.bridgeReady=true;this.bridgeBuilding=false;if(animate)this.refresh();}
    };
    for(let i=0;i<count;i++){
      if(!animate||this.reducedMotion.matches)place(i);
      else this.time.delayedCall(i*105,()=>place(i));
    }
    if(animate){this.room.cue(740);if(!this.reducedMotion.matches)this.cameras.main.shake(140,.002);}
  }

  private sparkles(x:number,y:number){
    if(this.reducedMotion.matches)return;
    for(let i=0;i<6;i++){
      const particle=this.add.rectangle(x,y,4,4,i%2?0xffe5a7:0x9df2e9).setDepth(12);
      this.tweens.add({targets:particle,x:x+(i-2.5)*12,y:y-10-(i%3)*14,alpha:0,duration:320,onComplete:()=>particle.destroy()});
    }
  }

  private wrongPasta(index:number){
    this.refresh(PASTA_FEEDBACK[index as 0|1]);
    this.room.cue(250);
    const count=index===0?4:3;
    for(let i=0;i<count;i++){
      const piece=this.add.graphics({x:BRIDGE_LEFT+20+i*24,y:FLOOR_TOP-48-i*7}).setDepth(6);
      if(index===0){piece.fillStyle(0x1c1731).fillRect(-8,-6,16,12).fillRect(-6,-8,12,16);piece.fillStyle(0xda90c1).fillRect(-6,-4,12,8).fillRect(-4,-6,8,12);piece.fillStyle(0xffdfb7).fillRect(-4,-4,4,4);}
      else {piece.fillStyle(0x1c1731).fillRect(-22,-4,44,8).fillStyle(0xe5b0d9).fillRect(-20,-2,40,4);}
      if(this.reducedMotion.matches){piece.setPosition(BRIDGE_LEFT+32+i*48,FLOOR_TOP+16+i*12);this.time.delayedCall(1000,()=>piece.destroy());continue;}
      if(index===0){
        piece.setPosition(BRIDGE_LEFT-28+i*10,FLOOR_TOP-18-i*4);
        this.tweens.add({targets:piece,x:BRIDGE_LEFT+10+i*12,y:FLOOR_TOP-64-i*5,duration:180+i*25,ease:'Quad.easeOut',onComplete:()=>{
          this.tweens.add({targets:piece,x:BRIDGE_LEFT+42+i*22,y:FLOOR_TOP-10,duration:180,ease:'Quad.easeIn',onComplete:()=>{
            this.tweens.add({targets:piece,x:BRIDGE_LEFT+76+i*26,y:FLOOR_TOP-38,duration:140,ease:'Quad.easeOut',onComplete:()=>{
              this.tweens.add({targets:piece,x:BRIDGE_LEFT+128+i*32,y:GAME_HEIGHT+24,duration:360,ease:'Quad.easeIn',onComplete:()=>piece.destroy()});
            }});
          }});
        }});
      }
      else this.tweens.add({targets:piece,x:BRIDGE_LEFT+90+i*72,y:GAME_HEIGHT+20,angle:20+i*14,duration:600+i*60,ease:'Quad.easeIn',onComplete:()=>piece.destroy()});
    }
  }

  private returnToFork() {
    if(this.warping)return;
    this.warping=true;
    if(!this.solved)this.archiveUpperRoute=false;
    this.refresh('Larger radius — dead end! Return to the fork.');
    this.room.cue(320);
    const body=this.player.body as Phaser.Physics.Arcade.Body;
    body.stop();body.enable=false;
    const finish=()=>{body.enable=true;body.reset(ARCHIVE_FORK,440);this.player.setAlpha(1);this.jump.reset();this.jumped=false;this.jumpPressed=false;touchControls.consume('jump');this.warping=false;};
    if(this.reducedMotion.matches)finish();
    else this.tweens.add({targets:this.player,x:ARCHIVE_FORK,y:440,alpha:.45,duration:500,ease:'Sine.easeInOut',onComplete:finish});
  }

  private solvePilot() {
    if(this.solved)return;
    this.solved=true;
    this.stage=roomPuzzles[this.room.level].stages.length;
    this.room.award();
    if(this.gate){
      (this.gate.body as Phaser.Physics.Arcade.StaticBody).enable=false;
      this.gate.destroy();this.gate=undefined;
      const art=this.gateArt;this.gateArt=undefined;
      if(art){
        if(this.reducedMotion.matches)art.destroy();
        else{art.clear().fillStyle(0xe4fff5,.8).fillRect(1522,0,12,GAME_HEIGHT);this.tweens.add({targets:art,alpha:0,duration:180,onComplete:()=>art.destroy()});}
      }
      this.sparkles(1528,420);this.room.cue(920);
    }
    this.refresh();
  }

  private updatePilotRoute() {
    if(!this.pilot||this.warping)return;
    const body=this.player.body as Phaser.Physics.Arcade.Body;
    const grounded=(body.blocked.down||body.touching.down)&&body.velocity.y>=0;
    const {x,y}=this.player;
    const contact=this.archive&&grounded?archiveRouteContact(x,body.bottom,this.archiveUpperRoute):undefined;
    if(contact)this.archiveUpperRoute=contact.upperRoute;
    if(y>656){
      if(this.archive&&!this.solved)this.archiveUpperRoute=false;
      body.reset(this.archive?ARCHIVE_FORK:1090,this.archive?440:560);
      this.jump.reset();
      this.jumped=false;
      this.refresh(this.archive?'Try another jump from the fork.':'Try again from the edge.');
    }else if(contact?.action==='return'){
      this.returnToFork();
    }else if(contact?.action==='solve'){
      this.solvePilot();
    }else if(this.archive&&!this.solved&&grounded&&x>1215&&x<1510&&body.bottom<490){
      this.refresh('Follow the upper route from the fork to unlock the gate.');
    }else if(this.cavern&&grounded&&x>BRIDGE_RIGHT+30){
      if(this.bridgeReady)this.solvePilot();
      else this.refresh('Fit the bridge before opening the portal. Return to the pedestals.');
    }
  }

  private refresh(message?: string) {
    const puzzle = roomPuzzles[this.room.level];
    const step = puzzle.stages[Math.min(this.stage,puzzle.stages.length-1)];
    this.task.setText(this.solved ? (this.room.completed?'Portal open':'Portal open  ·  +750 research points')
      : this.hasClue ? step.task : 'Climb to the glowing field note.');
    this.status.setText(message ?? (this.solved ? puzzle.complete : this.hasClue ? puzzle.clue : 'Follow the ledges. The note shows which switch to use.'));
    this.portalSprite.setTexture(this.solved?this.portalFrames[0]:this.portalLocked);
    if(this.pilot){
      this.task.setText(this.solved?'Sky portal open':this.archive?'Which planet has the smaller radius?':this.bridgeReady?'Cross the bridge you built.':this.bridgeBuilding?'Fitting the slabs…':'Which shape fits the flat bridge slot?');
      this.status.setText(message??(this.solved?'Follow the hallway to the sky portal.':this.archive?'Scan to measure both worlds, then choose a route.':
        this.bridgeReady?'The sheet spans the gap. Walk to the far side.':this.bridgeBuilding?'Wait for the slabs to lock into place.':'Scan the socket, then stomp the shape that fits.'));
    }
    this.pads.forEach(({top,label,symbol},i)=>{
      label.setText(this.solved||this.cavern&&this.bridgeReady?'Done':this.hasClue||this.cavern?step.pads[i]:'Read the note');
      const showSymbol=(this.hasClue||this.cavern)&&!this.solved&&!(this.cavern&&this.bridgeReady);
      if(showSymbol)drawSwitchSymbol(symbol,step.pads[i],this.room.accent);
      else symbol.clear();
      label.setX(symbol.x+(showSymbol&&symbol.commandBuffer.length?76:60));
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
    if(this.paused||this.solved||this.cavern&&(this.bridgeReady||this.bridgeBuilding)||!this.hasClue&&!this.cavern)return;
    const body=this.player.body as Phaser.Physics.Arcade.Body;
    if (!isStomp(this.jumped,body.velocity.y,body.bottom,this.pads[index].surface)) return;
    this.jumped=false;
    const puzzle=roomPuzzles[this.room.level];
    const step=puzzle.stages[this.stage];
    if(index!==step.answer){
      if(this.cavern)this.wrongPasta(index);else this.status.setText(step.hint);
      this.pads[index].top.setFillStyle(0xea8f8f);
      return;
    }
    if(this.cavern){
      this.scanTimer?.remove(false);
      this.scanOverlay?.setVisible(false);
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
    this.time.paused=this.paused;
    if(this.paused)this.tweens.pauseAll();else this.tweens.resumeAll();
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
    if (this.paused||this.warping) return;

    this.updatePilotRoute();
    if(this.warping)return;
    const position = this.player.x;
    const atPortal = this.solved && Math.abs(position - this.portal.x) < 27 && this.player.y > FLOOR_TOP - 87;
    const atHatch = Math.abs(position - HATCH_X) < 41 && this.player.y > FLOOR_TOP - 90;
    touchControls.setAction(atHatch?'Leave':'Scan',atHatch?'Leave secret room':'Scan',atHatch||this.pilot);
    if (atPortal || (atHatch && use)) { this.exit(atPortal); return; }
    if(use)this.scan();
    if(this.solved)this.portalSprite.setTexture(this.portalFrames[this.reducedMotion.matches?0:Math.floor(time/360)%2]);
    if(this.drips){this.drips.clear();for(let i=0;i<30;i++){const x=40+(i*173)%2000,y=176+(i*47+(this.reducedMotion.matches?0:Math.floor(time/100)*2))%360;this.drips.fillStyle(0xe5a5d6,.55).fillRect(x-x%2,y-y%2,2,4);}}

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
    const frame = grounded ? (Math.abs(body.velocity.x)>35?`-run${this.reducedMotion.matches?0:Math.floor(time/95)%4}`:'') : body.velocity.y < 0 ? '-rise' : '-fall';
    const texture = this.room.avatar + frame;
    if (this.textures.exists(texture) && this.player.texture.key !== texture) this.player.setTexture(texture);

  }
}
