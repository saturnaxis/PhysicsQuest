import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, PLAYER_SPEED } from './gameData';
import { JumpControl } from './jumpControl';
import { toggleFullscreen } from './fullscreen';
import { biomeFor } from './gameArt';
import { drawRoomBackdrop, drawRoomParallax, drawHeader, drawSwitchSymbol, drawPlanetPedestal, drawRadiusRuler, drawStackingPit, drawGnocchiParticle, drawSpaghettiRod, drawLasagnaSheet, drawPastaScannerOverlay, makeRoomTextures, drawRelayPlatform, drawRelaySpring, drawRelayCadence, drawVortexDial, drawVortexColumn, drawVortexBalcony, drawHexRingPlatform, drawMoleculeBond, drawMoleculeElectrode, drawSolarConduit, drawGraphChalkboard, drawGraphTrack, drawRampBay, drawFairTestBadges, type SolarArtState } from './secretRoomArt';
import { roomPuzzles, isStomp, ARCHIVE_DIVIDER, ARCHIVE_GATE, ARCHIVE_LEDGE_LAYOUT, ROOM_SCAN_MS, PASTA_FEEDBACK, archiveRouteContact, RELAY_PERIOD_MS, RELAY_ROW_X, RELAY_UPPER_TOP, RELAY_LOWER_TOP, RELAY_PLATFORM_WIDTH, RELAY_LOCK, RELAY_SPRINGS, RELAY_GATE_X, relayPhaseForMotion, relayLockReady, VORTEX_BALCONY_TOP, VORTEX_BALCONY_LEFT, vortexColumns, vortexCanSolve, type TransitPhase, MOLECULE_COLS, MOLECULE_ROWS, CONJUGATED_CHAIN, MOLECULE_WIDTH, MOLECULE_DRAIN, isConjugatedRing, moleculeCanSolve, moleculeDrainReady, moleculeDefectPhase, solarChargeStep, solarCanRelease, type MoleculePhase, type SolarField, GRAPH_DURATION_MS, GRAPH_SEGMENT_MS, GRAPH_START_X, GRAPH_START_TOP, GRAPH_TARGET, graphSegmentStats, evaluateGraphSegments, evaluateFairTest, fairCartProgress, type GraphPoint, type FairRamp, type FairCart } from './secretRoomPuzzles';
import { PASTA_PIT, PASTA_SHAPES, pastaLayout, pastaOutcome, canStartPasta, canCompletePasta, type PastaShape, type PastaState } from './pastaStack';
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
  pads: Array<{ top: Phaser.GameObjects.Rectangle; plaque: Phaser.GameObjects.Rectangle; label: Phaser.GameObjects.Text; sensor: Phaser.GameObjects.Zone; surface: number; symbol: Phaser.GameObjects.Graphics }> = [];
  stage = 0;
  hasClue = false;
  solved = false;
  leaving = false;
  private jumped = false;
  private bridgeReady = false;
  private bridgeBuilding = false;
  private pastaState: PastaState = 'idle';
  private pastaPieces: Phaser.GameObjects.Graphics[] = [];
  private pastaTimers: Phaser.Time.TimerEvent[] = [];
  private pastaFeedback = '';
  private pastaScanLabels: Phaser.GameObjects.Text[] = [];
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
  private relayPlatforms: Array<{x:number; top:number; periodic:boolean; index:number; phase:TransitPhase; block:Phaser.GameObjects.Rectangle; label:Phaser.GameObjects.Text}> = [];
  private relayContacts = new Set<number>();
  private relayElapsed=0;
  private relayArt?: Phaser.GameObjects.Graphics;
  private relayCadenceLabel?: Phaser.GameObjects.Text;
  private relaySpringCooldown=0;
  private relayLastLock=false;
  private fastSpin=false;
  private vortexArt?: Phaser.GameObjects.Graphics;
  private vortexDial?: Phaser.GameObjects.Graphics;
  private vortexDialLabel?: Phaser.GameObjects.Text;
  private vortexScanLabel?: Phaser.GameObjects.Text;
  private vortexGate?: Phaser.GameObjects.Rectangle;
  private vortexColumnX?: number;
  private wideArtFrame=-1;
  private moleculeRings: Array<{col:number;row:0|1;x:number;top:number;block:Phaser.GameObjects.Rectangle;label:Phaser.GameObjects.Text;phase:MoleculePhase;defectAt:number}> = [];
  private moleculeLit=new Set<number>();
  private moleculeArt?: Phaser.GameObjects.Graphics;
  private moleculeLastContact='';
  private moleculeFromChain=false;
  private moleculeElapsed=0;
  private moleculeSpringCooldown=0;
  private moleculeWave=0;
  private solarArt?: Phaser.GameObjects.Graphics;
  private solarLabels: Phaser.GameObjects.Text[]=[];
  private solar: SolarArtState={phase:'idle',field:1,holeX:944,electronX:976,trapCleared:false};
  private solarFeedback='';
  private graphArt?: Phaser.GameObjects.Graphics;
  private graphLabels: Phaser.GameObjects.Text[]=[];
  private graphRecording=false;
  private graphElapsed=0;
  private graphSamples: GraphPoint[]=[];
  private graphTrace: GraphPoint[]=[];
  private graphLamps: [boolean,boolean,boolean]=[false,false,false];
  private graphLastDraw=0;
  private graphOnStart=false;
  private graphFeedback='';
  private fairArt?: Phaser.GameObjects.Graphics;
  private fairLabels: Phaser.GameObjects.Text[]=[];
  private fairRamp: FairRamp='steep';
  private fairCart: FairCart='heavy';
  private fairRunning=false;
  private fairElapsed=0;
  private fairLastDraw=0;
  private fairFeedback='';
  private reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  private get archive() { return this.room.level === 'EXO-1'; }
  private get cavern() { return this.room.level === 'NS-1'; }
  private get relay() { return this.room.level === 'EXO-2'; }
  private get vortex() { return this.room.level === 'NS-2'; }
  private get workshop() { return this.room.level === 'CM-1'; }
  private get solarBay() { return this.room.level === 'CM-2'; }
  private get graphTrack() { return this.room.level === 'PER-1'; }
  private get fairTest() { return this.room.level === 'PER-2'; }
  private get pilot() { return this.archive || this.cavern || this.relay || this.vortex || this.workshop || this.solarBay || this.graphTrack || this.fairTest; }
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
    this.relayPlatforms=[];this.relayContacts.clear();this.relayElapsed=0;this.relayArt=undefined;this.relayCadenceLabel=undefined;this.relaySpringCooldown=0;this.relayLastLock=false;
    this.fastSpin=room.completed;this.vortexArt=undefined;this.vortexDial=undefined;this.vortexDialLabel=undefined;this.vortexScanLabel=undefined;this.vortexGate=undefined;this.vortexColumnX=undefined;this.wideArtFrame=-1;
    this.moleculeRings=[];this.moleculeLit.clear();this.moleculeArt=undefined;this.moleculeLastContact='';this.moleculeFromChain=false;this.moleculeElapsed=0;this.moleculeSpringCooldown=0;this.moleculeWave=0;
    this.solarArt=undefined;this.solarLabels=[];this.solar={phase:room.completed?'docked':'idle',field:room.completed?-1:1,holeX:room.completed?490:944,electronX:room.completed?1430:976,trapCleared:room.completed};this.solarFeedback='';
    this.graphArt=undefined;this.graphLabels=[];this.graphRecording=false;this.graphElapsed=room.completed?GRAPH_DURATION_MS:0;this.graphSamples=[];this.graphTrace=room.completed?GRAPH_TARGET.map(p=>({...p})):[];this.graphLamps=[room.completed,room.completed,room.completed];this.graphLastDraw=0;this.graphOnStart=false;this.graphFeedback='';
    this.fairArt=undefined;this.fairLabels=[];this.fairRamp='steep';this.fairCart=room.completed?'light':'heavy';this.fairRunning=false;this.fairElapsed=room.completed?900:0;this.fairLastDraw=0;this.fairFeedback='';
    this.stage = 0;
    this.bridgeBuilding=false;
    this.pastaState=room.completed?'completed':'idle';
    this.pastaPieces=[];this.pastaTimers=[];this.pastaFeedback='';this.pastaScanLabels=[];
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
    this.hasClue = room.completed || this.relay || this.vortex || this.workshop || this.solarBay || this.graphTrack || this.fairTest;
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
      if(!this.solarBay)terrain.add(ledge);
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
      drawStackingPit(this.add.graphics().setDepth(2),BRIDGE_LEFT,BRIDGE_RIGHT,FLOOR_TOP,PASTA_PIT.base);
      this.text((BRIDGE_LEFT+BRIDGE_RIGHT)/2,520,'STACKING TEST','#ffe9b2',22).setStroke('#1c1731',4);
      if(!room.completed){this.gate=this.addBarrier(BRIDGE_RIGHT,0,16,FLOOR_TOP,false);this.gateArt=this.add.graphics().setDepth(5);this.gateArt.fillStyle(0x1c1731).fillRect(BRIDGE_RIGHT,132,16,FLOOR_TOP-132).fillStyle(0xa47bc7,.7).fillRect(BRIDGE_RIGHT+4,132,8,FLOOR_TOP-132);}
      if(this.bridgeReady)this.startPastaExperiment('lasagna',false);
      this.drips=this.add.graphics().setScrollFactor(.5).setDepth(-2);
    }
    this.scanOverlay=this.add.graphics().setDepth(8).setVisible(false);
    if(this.cavern){this.scanOverlay.setScrollFactor(0);this.pastaScanLabels=['Clumps','Rods','Sheets'].map((label,i)=>this.text(306+124*i,235,label,'#b7f4ed',16).setScrollFactor(0).setDepth(9).setVisible(false));}
    this.scanPulse=this.add.graphics().setDepth(9).setVisible(false);
    if(this.relay)this.createRelay();
    if(this.vortex)this.createVortex();
    if(this.workshop)this.createWorkshop();
    if(this.solarBay){for(const [x,top,width] of puzzle.climb)this.oneWayPlatform(x,top,width);this.createSolarBay();}

    if(this.graphTrack)this.createGraphTrack();
    if(this.fairTest)this.createFairTest();

    if(!this.relay&&!this.vortex&&!this.workshop&&!this.solarBay&&!this.graphTrack&&!this.fairTest){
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

    }
    this.pads=(this.archive||this.relay||this.workshop||this.graphTrack?[]:puzzle.switches).map(([x,surface],index)=>{
      // Solid ledges below each sensor give the player a stable spot to jump again.
      const stand=this.add.image(x,surface+22,`ledge-${biome}`).setDisplaySize(140,22);
      terrain.add(stand);
      const top=this.add.rectangle(x,surface+5,106,10,room.accent).setStrokeStyle(2,0xf8eab1).setDepth(2);
      const plaque=this.add.rectangle(x,surface-72,170,54,0x1c1731,.96).setStrokeStyle(4,room.accent).setDepth(2);
      const label=this.text(x,surface-72,'','#fff4da',20).setDepth(3);
      const symbol=this.add.graphics({x:x-60,y:surface-72}).setDepth(3);
      const sensor=this.add.zone(x,surface+11,98,22);
      this.physics.add.existing(sensor,true);
      this.physics.add.overlap(this.player,sensor,()=>this.stomp(index));
      return {top,plaque,label,sensor,surface,symbol};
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
    this.portal = this.add.container(this.pilot?PILOT_PORTAL:PORTAL_X, this.vortex?VORTEX_BALCONY_TOP:FLOOR_TOP, [this.portalSprite, this.text(0, -145, 'Sky portal', '#fff1cd', 20).setStroke('#1c1731',4)]).setDepth(2);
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
    this.events.once('shutdown',()=>{layoutObserver.disconnect();this.clearPastaExperiment();});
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
  }

  private oneWayPlatform(x:number,top:number,width:number,height=24){
    const block=this.add.rectangle(x,top+height/2,width,height,0x1c1731,0);
    this.physics.add.existing(block,true);
    const body=block.body as Phaser.Physics.Arcade.StaticBody;
    body.checkCollision.down=false;body.checkCollision.left=false;body.checkCollision.right=false;
    this.physics.add.collider(this.player,block);
    return block;
  }

  private createRelay(){
    this.relayArt=this.add.graphics().setDepth(4);
    const fixed=this.add.graphics().setDepth(3);
    for(const x of RELAY_SPRINGS){drawRelaySpring(fixed,x,FLOOR_TOP);this.text(x,FLOOR_TOP-52,'BOUNCE','#bff7f0',15).setStroke('#1c1731',4);}
    drawRelayPlatform(fixed,RELAY_LOCK.x,RELAY_LOCK.top,RELAY_LOCK.width,'solid',true,false,1);
    this.oneWayPlatform(RELAY_LOCK.x,RELAY_LOCK.top,RELAY_LOCK.width);
    this.text(RELAY_LOCK.x,RELAY_LOCK.top-24,'SIGNAL LOCK','#fff0b3',16).setStroke('#1c1731',4);
    for(const periodic of [true,false])for(const [index,x] of RELAY_ROW_X.entries()){
      const top=periodic?RELAY_UPPER_TOP:RELAY_LOWER_TOP;
      const block=this.oneWayPlatform(x,top,RELAY_PLATFORM_WIDTH);
      const phase=relayPhaseForMotion(0,periodic,index,this.reducedMotion.matches);
      (block.body as Phaser.Physics.Arcade.StaticBody).enable=phase!=='ghost';
      const label=this.text(x,top-24,periodic?'PERIODIC':'NOISE',periodic?'#9af2ee':'#ffb8e3',16).setDepth(7).setStroke('#1c1731',4).setVisible(false);
      this.relayPlatforms.push({x,top,periodic,index,phase,block,label});
    }
    this.scanOverlay?.setScrollFactor(0);
    this.relayCadenceLabel=this.text(430,199,'1  –  2  –  DIP!     •     REGULAR BEAT','#bff7f0',15).setDepth(9).setScrollFactor(0).setVisible(false);
    if(!this.solved){
      this.gate=this.addBarrier(RELAY_GATE_X,0,16,GAME_HEIGHT,false);
      this.gateArt=this.add.graphics().setDepth(5);
      this.gateArt.fillStyle(0x1c1731).fillRect(RELAY_GATE_X,0,16,GAME_HEIGHT).fillStyle(0x64dbe6,.85).fillRect(RELAY_GATE_X+4,0,8,GAME_HEIGHT);
      for(let y=0;y<GAME_HEIGHT;y+=28)this.gateArt.fillStyle(0xc2f8f4).fillRect(RELAY_GATE_X+4,y,8,4);
    }
    this.renderRelay();
  }

  private renderRelay(){
    const g=this.relayArt;if(!g)return;
    const scanned=Boolean(this.scanOverlay?.visible),reduced=this.reducedMotion.matches;
    g.clear();
    for(const p of this.relayPlatforms){
      const beat=reduced?1:((this.relayElapsed-p.index*180)%RELAY_PERIOD_MS+RELAY_PERIOD_MS)%RELAY_PERIOD_MS/RELAY_PERIOD_MS;
      drawRelayPlatform(g,p.x,p.top,RELAY_PLATFORM_WIDTH,p.phase,p.periodic,scanned,beat);
      p.label.setVisible(scanned);
    }
    if(scanned&&this.scanOverlay){this.scanOverlay.clear();drawRelayCadence(this.scanOverlay,this.relayElapsed,reduced);}
  }

  private updateRelay(delta:number){
    this.relayElapsed+=delta;
    const body=this.player.body as Phaser.Physics.Arcade.Body;
    const grounded=(body.blocked.down||body.touching.down)&&body.velocity.y>=0;
    let redraw=false;
    for(const p of this.relayPlatforms){
      const standing=grounded&&Math.abs(body.bottom-p.top)<=5&&Math.abs(this.player.x-p.x)<=RELAY_PLATFORM_WIDTH/2+12;
      if(p.periodic&&standing&&p.phase!=='ghost'&&!this.solved){
        const count=this.relayContacts.size;this.relayContacts.add(p.index);
        if(count!==this.relayContacts.size){this.room.cue(580);this.refresh(`Repeating signal ${Math.min(2,this.relayContacts.size)}/2 recorded. Keep going!`);}
      }
      const phase=relayPhaseForMotion(this.relayElapsed,p.periodic,p.index,this.reducedMotion.matches);
      if(phase!==p.phase){
        if(phase==='ghost'&&standing&&!p.periodic&&!this.solved)this.refresh('Stellar noise — irregular dip! Use a bounce spring to recover.');
        p.phase=phase;(p.block.body as Phaser.Physics.Arcade.StaticBody).enable=phase!=='ghost';redraw=true;
      }
    }
    if(!this.solved&&relayLockReady(this.relayContacts,grounded,this.player.x,body.bottom))this.solvePilot();
    else if(!this.solved){
      const onLock=grounded&&Math.abs(body.bottom-RELAY_LOCK.top)<=5&&Math.abs(this.player.x-RELAY_LOCK.x)<=RELAY_LOCK.width/2;
      if(onLock&&!this.relayLastLock)this.refresh('Record two different periodic platforms before locking the signal.');
      this.relayLastLock=onLock;
    }
    if(grounded&&Math.abs(body.bottom-FLOOR_TOP)<=6&&this.relayElapsed>=this.relaySpringCooldown&&RELAY_SPRINGS.some(x=>Math.abs(this.player.x-x)<=42)){
      this.relaySpringCooldown=this.relayElapsed+600;
      this.player.setVelocityY(-860);this.jump.afterBounce();this.jumped=false;this.room.cue(520);
    }
    const frame=Math.floor(this.relayElapsed/100);
    if(redraw||this.wideArtFrame!==frame&&this.scanOverlay?.visible){this.wideArtFrame=frame;this.renderRelay();}
  }

  private createVortex(){
    const balcony=this.add.graphics().setDepth(3);
    drawVortexBalcony(balcony,VORTEX_BALCONY_LEFT,PILOT_WIDTH,VORTEX_BALCONY_TOP);
    this.oneWayPlatform((VORTEX_BALCONY_LEFT+PILOT_WIDTH)/2,VORTEX_BALCONY_TOP,PILOT_WIDTH-VORTEX_BALCONY_LEFT,30);
    this.vortexArt=this.add.graphics().setDepth(2);
    this.vortexDial=this.add.graphics().setDepth(2);
    this.vortexDialLabel=this.text(470,450,'','#d6f7f3',18).setDepth(3).setStroke('#1c1731',4);
    this.vortexScanLabel=this.text(470,350,'MORE SPIN = MORE VORTICES','#a7f5ed',17).setDepth(7).setStroke('#1c1731',4).setVisible(false);
    if(!this.solved){this.vortexGate=this.addBarrier(VORTEX_BALCONY_LEFT,0,16,FLOOR_TOP,false);}
    this.renderVortexDial();this.renderVortex(0);
  }

  private renderVortexDial(){
    if(this.vortexDial){this.vortexDial.clear();drawVortexDial(this.vortexDial,470,402,this.fastSpin);}
    this.vortexDialLabel?.setText(this.fastSpin?'FAST · 4':'SLOW · 2');
    this.vortexScanLabel?.setVisible(Boolean(this.scanOverlay?.visible)&&!this.fastSpin);
    if(this.vortexGate)(this.vortexGate.body as Phaser.Physics.Arcade.StaticBody).enable=!this.fastSpin;
  }

  private renderVortex(elapsed:number){
    const g=this.vortexArt;if(!g)return;
    g.clear();
    const active=vortexColumns(this.fastSpin),scanned=Boolean(this.scanOverlay?.visible),reduced=this.reducedMotion.matches;
    if(!this.fastSpin)for(const x of [960,1440])drawVortexColumn(g,x,435,FLOOR_TOP,0,false,true,false);
    for(const col of active)drawVortexColumn(g,col.x,col.topY,FLOOR_TOP,elapsed,scanned,reduced);
    if(!this.fastSpin){g.fillStyle(0x1c1731).fillRect(VORTEX_BALCONY_LEFT,0,16,FLOOR_TOP);g.fillStyle(0x8e88c4,.65).fillRect(VORTEX_BALCONY_LEFT+4,0,8,FLOOR_TOP);for(let y=0;y<FLOOR_TOP;y+=28)g.fillStyle(0xd5c4f7).fillRect(VORTEX_BALCONY_LEFT+4,y,8,4);}
  }

  private updateVortexChamber(delta:number){
    this.relayElapsed+=delta;
    const body=this.player.body as Phaser.Physics.Arcade.Body;
    const grounded=(body.blocked.down||body.touching.down)&&body.velocity.y>=0;
    if(!this.solved&&vortexCanSolve(this.fastSpin,grounded,this.player.x,body.bottom))this.solvePilot();
    const col=vortexColumns(this.fastSpin).find(c=>Math.abs(this.player.x-c.x)<=56);
    if(this.vortexColumnX!==undefined&&this.vortexColumnX!==col?.x)this.jump.reset();
    this.vortexColumnX=col?.x;
    if(col&&body.bottom>col.topY&&body.bottom<=FLOOR_TOP+8){
      // Preserve a stronger player jump. Compensate gravity as the column accelerates upward.
      if(body.velocity.y>-col.lift)this.player.setVelocityY(Math.max(-col.lift,body.velocity.y-3000*Math.min(delta,50)/1000));
    }
    if(col&&!this.fastSpin&&!this.solved&&body.bottom<=col.topY+12&&body.bottom>=col.topY-35&&this.status.text!== 'Too few vortices — stomp the Spin-Up pedal!')this.refresh('Too few vortices — stomp the Spin-Up pedal!');
    const frame=this.reducedMotion.matches?0:Math.floor(this.relayElapsed/70);
    if(frame!==this.wideArtFrame){this.wideArtFrame=frame;this.renderVortex(this.relayElapsed);}
  }

  private createCMGate(){
    if(this.solved)return;
    this.gate=this.addBarrier(1520,0,16,GAME_HEIGHT,false);
    this.gateArt=this.add.graphics().setDepth(5);
    this.gateArt.fillStyle(0x1c1731).fillRect(1520,0,16,GAME_HEIGHT).fillStyle(0x7be4b1,.8).fillRect(1524,0,8,GAME_HEIGHT);
    for(let y=0;y<GAME_HEIGHT;y+=28)this.gateArt.fillStyle(0xd4ffe4).fillRect(1524,y,8,4);
  }

  private createWorkshop(){
    this.moleculeArt=this.add.graphics().setDepth(4);
    const fixed=this.add.graphics().setDepth(3);
    for(const x of RELAY_SPRINGS){drawRelaySpring(fixed,x,FLOOR_TOP);this.text(x,FLOOR_TOP-52,'BOUNCE','#bff7f0',15).setStroke('#1c1731',4);}
    this.oneWayPlatform(MOLECULE_DRAIN.x,MOLECULE_DRAIN.top,MOLECULE_DRAIN.width);
    this.text(420,FLOOR_TOP-112,'SOURCE','#bff7f0',16).setStroke('#1c1731',4);
    this.text(1485,MOLECULE_DRAIN.top-112,'DRAIN','#bff7f0',16).setStroke('#1c1731',4);
    for(const [col,x] of MOLECULE_COLS.entries())for(const row of [0,1] as const){
      const top=MOLECULE_ROWS[row];
      const block=this.oneWayPlatform(x,top,MOLECULE_WIDTH);
      const label=this.text(x,top-24,'BREAK','#ffadd8',16).setDepth(7).setStroke('#1c1731',4).setVisible(false);
      const safe=isConjugatedRing(col,row);
      if(this.solved&&safe)this.moleculeLit.add(col);
      this.moleculeRings.push({col,row,x,top,block,label,phase:this.solved&&safe?'lit':'neutral',defectAt:-Infinity});
    }
    this.createCMGate();this.renderWorkshop();
  }

  private renderWorkshop(){
    const g=this.moleculeArt;if(!g)return;g.clear();
    const scanned=Boolean(this.scanOverlay?.visible),reduced=this.reducedMotion.matches;
    drawMoleculeElectrode(g,420,FLOOR_TOP,true);drawMoleculeElectrode(g,1500,MOLECULE_DRAIN.top,this.solved);
    for(let i=0;i<MOLECULE_COLS.length-1;i++)if(scanned||this.solved||this.moleculeLit.has(i)&&this.moleculeLit.has(i+1)){
      drawMoleculeBond(g,MOLECULE_COLS[i],MOLECULE_ROWS[CONJUGATED_CHAIN[i]],MOLECULE_COLS[i+1],MOLECULE_ROWS[CONJUGATED_CHAIN[i+1]],this.solved||this.moleculeLit.has(i)&&this.moleculeLit.has(i+1));
    }
    for(const r of this.moleculeRings){
      const safe=isConjugatedRing(r.col,r.row),lit=this.moleculeLit.has(r.col)&&safe;
      const phase=lit?'lit':r.phase;
      const offset=phase==='wobble'&&!reduced?(Math.floor(this.moleculeElapsed/55)%2?4:-4):0;
      drawHexRingPlatform(g,r.x,r.top,MOLECULE_WIDTH,phase,scanned&&safe,offset);
      r.label.setVisible((scanned&&!safe)||phase==='wobble'||phase==='broken');
      if(scanned&&!safe&&phase!=='broken')for(let dx=-26;dx<26;dx+=12)g.fillStyle(0xed90c4).fillRect(r.x+dx,r.top+52,8,4);
    }
    if(this.moleculeWave>0&&!reduced){const progress=(1-this.moleculeWave/650)*4;const index=Math.min(3,Math.floor(progress)),f=progress-index;const x=MOLECULE_COLS[index]+(MOLECULE_COLS[index+1]-MOLECULE_COLS[index])*f;const y=MOLECULE_ROWS[CONJUGATED_CHAIN[index]]+(MOLECULE_ROWS[CONJUGATED_CHAIN[index+1]]-MOLECULE_ROWS[CONJUGATED_CHAIN[index]])*f+12;const px=Math.round(x/2)*2,py=Math.round(y/2)*2;g.fillStyle(0xb5ffe2,.6).fillRect(px-14,py-8,28,16).fillStyle(0xe1fff0).fillRect(px-6,py-4,12,8);}
  }

  private updateWorkshop(delta:number){
    this.moleculeElapsed+=delta;
    const body=this.player.body as Phaser.Physics.Arcade.Body;
    const grounded=(body.blocked.down||body.touching.down)&&body.velocity.y>=0;
    let redraw=false;
    const contact=grounded?this.moleculeRings.find(r=>r.phase!=='broken'&&Math.abs(body.bottom-r.top)<=5&&Math.abs(this.player.x-r.x)<=MOLECULE_WIDTH/2+12):undefined;
    const contactKey=contact?`${contact.col}:${contact.row}`:'';
    if(!this.solved&&contact&&contactKey!==this.moleculeLastContact){
      if(isConjugatedRing(contact.col,contact.row)){
        this.moleculeFromChain=true;
        if(!this.moleculeLit.has(contact.col)){this.moleculeLit.add(contact.col);this.room.cue(580);this.refresh(`Conjugated bond connected! ${this.moleculeLit.size}/5 rings lit.`);redraw=true;}
        if(moleculeCanSolve(this.moleculeLit,grounded,contact.col,contact.row))this.finishWorkshop();
      }else{
        this.moleculeFromChain=false;
        if(contact.phase==='neutral'){contact.defectAt=this.moleculeElapsed;contact.phase='wobble';this.room.cue(260);this.refresh('Disordered defect — bond broken!');redraw=true;}
      }
    }
    this.moleculeLastContact=contactKey;
    for(const r of this.moleculeRings){
      if(r.defectAt===-Infinity)continue;
      const phase=moleculeDefectPhase(this.moleculeElapsed-r.defectAt);
      if(phase!==r.phase){r.phase=phase;(r.block.body as Phaser.Physics.Arcade.StaticBody).enable=phase!=='broken';redraw=true;if(phase==='neutral')r.defectAt=-Infinity;}
      if(phase==='wobble'&&!this.reducedMotion.matches)redraw=true;
    }
    const onDrain=grounded&&Math.abs(body.bottom-MOLECULE_DRAIN.top)<=5&&Math.abs(this.player.x-MOLECULE_DRAIN.x)<=MOLECULE_DRAIN.width/2+12;
    if(!this.solved&&onDrain&&moleculeDrainReady(this.moleculeLit,grounded,this.moleculeFromChain))this.finishWorkshop();
    if(grounded&&Math.abs(body.bottom-FLOOR_TOP)<=6){
      this.moleculeFromChain=false;
      if(this.moleculeElapsed>=this.moleculeSpringCooldown&&RELAY_SPRINGS.some(x=>Math.abs(this.player.x-x)<=42)){
        this.moleculeSpringCooldown=this.moleculeElapsed+600;this.player.setVelocityY(-860);this.jump.afterBounce();this.jumped=false;this.room.cue(520);
      }
    }
    if(this.moleculeWave>0){this.moleculeWave=Math.max(0,this.moleculeWave-delta);redraw=true;}
    if(redraw)this.renderWorkshop();
  }

  private finishWorkshop(){
    if(this.solved)return;
    for(let col=0;col<MOLECULE_COLS.length;col++)this.moleculeLit.add(col);
    this.moleculeWave=this.reducedMotion.matches?0:650;
    this.solvePilot();this.renderWorkshop();this.sparkles(1485,MOLECULE_DRAIN.top-30);
  }

  private createSolarBay(){
    this.solarArt=this.add.graphics().setDepth(3);
    this.text(490,190,'h⁺  CONTACT','#f4a8d2',18).setStroke('#1c1731',4);
    this.text(1430,190,'e⁻  CONTACT','#83e6f4',18).setStroke('#1c1731',4);
    this.text(960,174,'DONOR–ACCEPTOR','#fff1cd',16).setStroke('#1c1731',4);
    this.solarLabels=[this.text(790,165,'h⁺ follows E','#f4a8d2',16),this.text(1130,165,'e⁻ opposes E','#83e6f4',16),this.text(1220,306,'CHARGE TRAP — STOMP BELOW','#ffdc98',16)];
    this.solarLabels.forEach(label=>label.setDepth(7).setStroke('#1c1731',4).setVisible(false));
    this.createCMGate();this.renderSolarBay();
  }

  private renderSolarBay(){
    if(!this.solarArt)return;
    const scanned=Boolean(this.scanOverlay?.visible);
    this.solarArt.clear();drawSolarConduit(this.solarArt,this.solar,scanned,this.room.accent);
    this.solarLabels.forEach((label,i)=>label.setVisible(scanned&&(i!==2||!this.solar.trapCleared)));
  }

  private moveSolarCharges(holeX:number,electronX:number,duration:number,done:()=>void){
    if(this.reducedMotion.matches){this.solar.holeX=holeX;this.solar.electronX=electronX;this.renderSolarBay();done();return;}
    this.tweens.add({targets:this.solar,holeX,electronX,duration,ease:'Sine.easeInOut',onUpdate:()=>this.renderSolarBay(),onComplete:done});
  }

  private selectSolarField(field:SolarField){
    if(this.solar.phase!=='idle'&&this.solar.phase!=='mismatch')return;
    this.solar.field=field;this.solar.phase='moving';
    if(!this.reducedMotion.matches)this.cameras.main.setFollowOffset(this.player.x-960,0);
    const outcome=solarChargeStep(field,false);
    this.solarFeedback='Watch how the opposite charges move.';this.refresh();this.room.cue(460);this.renderSolarBay();
    if(outcome.state==='mismatch'){
      this.moveSolarCharges(1430,490,580,()=>{
        this.sparkles(1430,248);this.sparkles(490,248);this.room.cue(250);
        this.moveSolarCharges(944,976,420,()=>{this.solar.phase='mismatch';this.cameras.main.setFollowOffset(-190,0);this.solarFeedback='Opposite charges! Point the field LEFT so h⁺ moves left and e⁻ moves right.';this.renderSolarBay();this.refresh();});
      });
    }else this.moveSolarCharges(490,1220,650,()=>{
      this.solar.phase='trapped';this.cameras.main.setFollowOffset(-190,0);this.solarFeedback='Hole collected! Jump up and release the trapped electron.';this.room.cue(680);this.renderSolarBay();this.refresh();
    });
  }

  private releaseSolarTrap(){
    if(!solarCanRelease(this.solar.phase)){
      if(this.solar.phase!=='moving')this.refresh('Set the electric field first, then release the trapped electron.');return;
    }
    this.solar.phase='moving';if(!this.reducedMotion.matches)this.cameras.main.setFollowOffset(this.player.x-960,0);this.solar.trapCleared=true;this.solarFeedback='Trap released! Watch the electron reach its contact.';this.refresh();this.sparkles(1220,248);this.room.cue(740);this.renderSolarBay();
    this.moveSolarCharges(490,1430,480,()=>{this.solar.phase=solarChargeStep(-1,true).state;this.cameras.main.setFollowOffset(-190,0);this.solarFeedback='';this.renderSolarBay();this.solvePilot();});
  }

  private createGraphTrack(){
    this.graphArt=this.add.graphics().setDepth(3);
    this.oneWayPlatform(GRAPH_START_X,GRAPH_START_TOP,100,14);
    const start=this.add.graphics().setDepth(4);
    start.fillStyle(0x1c1731).fillRect(450,550,100,16).fillStyle(0x79dfe4).fillRect(454,552,92,6).fillStyle(0x3e8293).fillRect(454,558,92,6);
    this.text(500,516,'START','#d8f9f6',20).setStroke('#1c1731',4);
    this.text(500,620,'START SENSOR','#a9e3e6',15).setStroke('#1c1731',4);
    for(let i=0;i<4;i++)this.text(460+i*300,607,`${i*2} m`,'#d7e4da',16).setStroke('#1c1731',3);
    this.text(495,191,'x (m)','#bcdce0',16).setDepth(4);this.text(1340,368,'t (s)','#bcdce0',14).setDepth(4);
    for(let i=0;i<=3;i++){this.text(520+i*800/3,368,`${i*2}`,'#c5dce1',15).setDepth(4);this.text(492,350-i*146/3,`${i*2}`,'#c5dce1',14).setDepth(4);}
    for(let i=0;i<3;i++)this.text(520+(i+.5)*800/3,166,`${i+1}`,'#fff4db',16).setDepth(4).setStroke('#1c1731',3);
    this.text(700,408,'CYAN: TARGET','#8debf0',17).setStroke('#1c1731',4);this.text(1120,408,'GOLD: YOUR MOTION','#ffda8c',17).setStroke('#1c1731',4);
    this.graphLabels=[...['RISING = MOVE','FLAT = STOP','RISING = MOVE'].map((v,i)=>this.text(520+(i+.5)*800/3,195,v,'#d3f8f7',15)),...['WALK →','HOLD STILL','WALK →'].map((v,i)=>this.text([660,920,1180][i],548,v,'#d3f8f7',17))];
    this.graphLabels.forEach(l=>l.setDepth(7).setStroke('#1c1731',4).setVisible(false));
    this.createCMGate();this.renderGraphTrack();
  }

  private renderGraphTrack(){
    if(!this.graphArt)return;
    const scanned=Boolean(this.scanOverlay?.visible);
    this.graphArt.clear();drawGraphChalkboard(this.graphArt,GRAPH_TARGET,this.graphTrace,this.graphElapsed/GRAPH_DURATION_MS,this.graphLamps,scanned,this.room.accent);drawGraphTrack(this.graphArt,scanned);
    this.graphLabels.forEach(l=>l.setVisible(scanned));
  }

  private beginGraphTrace(){
    this.graphRecording=true;this.graphElapsed=0;this.graphSamples=[{t:0,x:this.player.x}];this.graphTrace=[{...this.graphSamples[0]}];this.graphLamps=[false,false,false];this.graphLastDraw=0;this.graphFeedback='Walk right for two seconds!';
    this.player.setMaxVelocity(220,900);this.room.cue(560);this.renderGraphTrack();this.refresh();
  }

  private updateGraphTrack(delta:number){
    const body=this.player.body as Phaser.Physics.Arcade.Body;
    const grounded=(body.blocked.down||body.touching.down)&&body.velocity.y>=0;
    const onStart=Math.abs(this.player.x-GRAPH_START_X)<=24&&grounded&&(Math.abs(body.bottom-FLOOR_TOP)<=8||Math.abs(body.bottom-GRAPH_START_TOP)<=8);
    const entered=onStart&&!this.graphOnStart;this.graphOnStart=onStart;
    this.framePERLab(910);
    if(this.solved)return;
    if(!this.graphRecording){if(entered)this.beginGraphTrace();return;}
    const prior=this.graphSamples[this.graphSamples.length-1],next=this.graphElapsed+Math.max(0,delta);
    this.graphElapsed=Math.min(GRAPH_DURATION_MS,next);
    const x=prior.x+(this.player.x-prior.x)*Math.min(1,(this.graphElapsed-prior.t)/Math.max(1,next-prior.t));
    if(this.graphElapsed>prior.t)this.graphSamples.push({t:this.graphElapsed,x});
    const boundary=Math.floor(this.graphElapsed/GRAPH_SEGMENT_MS),oldBoundary=Math.floor(prior.t/GRAPH_SEGMENT_MS);
    if(boundary!==oldBoundary||this.graphElapsed===GRAPH_DURATION_MS){
      const result=evaluateGraphSegments(...graphSegmentStats(this.graphSamples));
      for(let i=0;i<Math.min(3,boundary);i++)this.graphLamps[i]=result.passed[i];
      this.graphFeedback=boundary===1?'Hold still for two seconds!':boundary===2?'Walk right again!':result.hint;
      if(boundary<3)this.room.cue(620+boundary*80);
      this.refresh();
      if(this.graphElapsed===GRAPH_DURATION_MS){
        this.graphRecording=false;this.player.setMaxVelocity(PLAYER_SPEED,900);this.cameras.main.setFollowOffset(-190,0);
        if(result.solved){this.graphFeedback='';this.solvePilot();}else{this.graphFeedback=result.hint+' Return to START to retry.';this.room.cue(260);this.refresh();}
      }
    }
    const interval=this.reducedMotion.matches?250:50;
    if(this.graphElapsed-this.graphLastDraw>=interval||boundary!==oldBoundary||!this.graphRecording){this.graphLastDraw=this.graphElapsed;this.graphTrace.push({t:this.graphElapsed,x});this.renderGraphTrack();this.refresh();}
  }

  private createFairTest(){
    this.fairArt=this.add.graphics().setDepth(3);
    this.text(688,216,'TRIAL A · CONTROL','#def0fa',21).setDepth(4).setStroke('#1c1731',3);
    this.text(1178,216,'TRIAL B · CHANGE ONE','#def0fa',21).setDepth(4).setStroke('#1c1731',3);
    this.text(688,435,'GENTLE RAMP · LIGHT CART','#d5edf1',17).setDepth(4).setStroke('#1c1731',4);
    this.fairLabels=[this.text(1014,451,'','#fff1d4',16),this.text(1240,451,'','#fff1d4',16),this.text(1178,180,'','#fff1d4',17),this.text(1178,424,'','#d5edf1',17),this.text(688,399,'','#b9f2d5',17),this.text(1178,399,'','#b9f2d5',17)];
    this.fairLabels.forEach(l=>l.setDepth(7).setStroke('#1c1731',4));
    this.createCMGate();this.renderFairTest();
  }

  private renderFairTest(){
    if(!this.fairArt)return;
    const scanned=Boolean(this.scanOverlay?.visible),rampDiff=this.fairRamp==='steep',cartDiff=this.fairCart==='heavy';
    const elapsed=this.reducedMotion.matches&&this.fairRunning?900:this.fairElapsed;
    this.fairArt.clear();drawRampBay(this.fairArt,460,200,'gentle','light',fairCartProgress('gentle',elapsed),'TRIAL A · CONTROL',this.room.accent);drawRampBay(this.fairArt,950,200,this.fairRamp,this.fairCart,fairCartProgress(this.fairRamp,elapsed),'TRIAL B',this.room.accent);
    if(scanned)drawFairTestBadges(this.fairArt,rampDiff,cartDiff);
    this.fairLabels[0].setText(rampDiff?'RAMP: CHANGED':'RAMP: SAME').setX(1069).setVisible(scanned);
    this.fairLabels[1].setText(cartDiff?'CART: CHANGED':'CART: SAME').setX(1294).setVisible(scanned);
    this.fairLabels[2].setText(`CHANGES: ${evaluateFairTest(this.fairRamp,this.fairCart).changedCount} (FAIR TEST = 1)`).setVisible(scanned);
    this.fairLabels[3].setText(`${this.fairRamp.toUpperCase()} RAMP · ${this.fairCart.toUpperCase()} CART`).setVisible(true);
    this.fairLabels[4].setText('FINISH: 0.90 s').setVisible(elapsed>=900);
    this.fairLabels[5].setText(`FINISH: ${this.fairRamp==='steep'?'0.62':'0.90'} s`).setVisible(elapsed>=(this.fairRamp==='steep'?620:900));
  }

  private fairLever(index:number){
    if(this.fairRunning||this.solved)return;
    this.fairElapsed=0;this.fairLastDraw=0;
    if(index===0){this.fairRamp=this.fairRamp==='gentle'?'steep':'gentle';this.fairFeedback='Ramp changed. Keep the cart the same.';}
    else if(index===1){this.fairCart=this.fairCart==='light'?'heavy':'light';this.fairFeedback='Cart changed. Compare both trials before launching.';}
    else{this.fairRunning=true;this.fairFeedback='Watch both carts roll down their ramps.';}
    this.room.cue(440+index*120);this.renderFairTest();this.refresh();
    if(this.fairRunning&&this.reducedMotion.matches)this.updateFairTest(900);
  }

  // Keep both instruments in view when inside the lab, without losing the player.
  private framePERLab(target:number){
    if(this.player.x<400||this.player.x>1450){this.cameras.main.setFollowOffset(-190,0);return;}
    const center=Math.max(640,Math.min(1408,Math.max(this.player.x-480,Math.min(this.player.x+480,target))));
    this.cameras.main.setFollowOffset(this.player.x-center,0);
  }

  private updateFairTest(delta:number){
    this.framePERLab(940);
    if(!this.fairRunning)return;
    this.fairElapsed=Math.min(900,this.fairElapsed+Math.max(0,delta));
    if(this.fairElapsed-this.fairLastDraw>=33||this.fairElapsed>=900){this.fairLastDraw=this.fairElapsed;this.renderFairTest();}
    if(this.fairElapsed<900)return;
    this.fairRunning=false;this.cameras.main.setFollowOffset(-190,0);
    const result=evaluateFairTest(this.fairRamp,this.fairCart);this.fairFeedback=result.message+(this.fairRamp==='gentle'&&this.fairCart==='heavy'?' Equal ideal ramps give equal acceleration.':'');
    if(result.solved)this.solvePilot();else{this.room.cue(260);this.refresh();}
  }

  private scan() {
    if(!this.pilot||this.warping)return;
    if(this.cavern&&(this.bridgeReady||this.bridgeBuilding))return;
    const x=this.player.x;
    if(this.cavern&&(x<560||x>BRIDGE_RIGHT+100)){
      this.refresh('Move toward the shape pedestals, then Scan.');return;
    }
    this.room.cue(640);
    this.scanOverlay?.clear().setVisible(true);
    if(this.scanOverlay){
      if(this.archive){for(const [px,py,r] of [[650,310,18],[650,530,34]])drawRadiusRuler(this.scanOverlay,px,py,r);}
      else if(this.cavern){drawPastaScannerOverlay(this.scanOverlay);this.pastaScanLabels.forEach(label=>label.setVisible(true));}
      else if(this.relay){drawRelayCadence(this.scanOverlay,this.relayElapsed,this.reducedMotion.matches);this.relayCadenceLabel?.setVisible(true);}
      else if(this.vortex){this.vortexScanLabel?.setVisible(!this.fastSpin);}
      this.wideArtFrame=-1;
      if(this.relay)this.renderRelay();if(this.vortex)this.renderVortex(this.relayElapsed);if(this.workshop)this.renderWorkshop();if(this.solarBay)this.renderSolarBay();if(this.graphTrack)this.renderGraphTrack();if(this.fairTest)this.renderFairTest();
    }
    this.scanTimer?.remove(false);
    this.scanTimer=this.time.delayedCall(ROOM_SCAN_MS,()=>{this.scanOverlay?.setVisible(false);this.pastaScanLabels.forEach(label=>label.setVisible(false));this.relayCadenceLabel?.setVisible(false);this.vortexScanLabel?.setVisible(false);this.wideArtFrame=-1;if(this.relay)this.renderRelay();if(this.vortex)this.renderVortex(this.relayElapsed);if(this.workshop)this.renderWorkshop();if(this.solarBay)this.renderSolarBay();if(this.graphTrack)this.renderGraphTrack();if(this.fairTest)this.renderFairTest();this.refresh();});
    const pulse=this.scanPulse;
    if(pulse){
      this.tweens.killTweensOf(pulse);this.pulseTimer?.remove(false);
      pulse.clear().setPosition(this.player.x,this.player.y).setVisible(true).setScale(1).setAlpha(.9);
      for(let i=0;i<64;i++){const a=i*Math.PI/32;const dx=Math.round(Math.cos(a)*42/2)*2,dy=Math.round(Math.sin(a)*42/2)*2;pulse.fillStyle(0x90f0e9).fillRect(dx,dy,4,4);}
      if(this.reducedMotion.matches)this.pulseTimer=this.time.delayedCall(350,()=>pulse.setVisible(false));
      else this.tweens.add({targets:pulse,scale:3,alpha:0,duration:520,onComplete:()=>pulse.setVisible(false)});
    }
    this.refresh(this.archive?'Compare the glowing center-to-edge rulers.':this.relay?'Real transit dips repeat at regular intervals. Noise does not.':this.vortex?'More spin = more quantized vortices. Currents are an arcade model.':this.workshop?'Follow the connected green rings. Breaks disrupt charge transport.':this.solarBay?'Positive holes follow the field; negative electrons move opposite it.':this.graphTrack?'Rising = walk right. Flat = stop. Falling = walk left.':this.fairTest?'Compare Trial B to Trial A. Change only ramp steepness.':'Dense nuclear matter may form clumps, rods, or sheets.');
  }

  private clearPastaExperiment() {
    for(const timer of this.pastaTimers)timer.remove(false);
    for(const piece of this.pastaPieces){this.tweens.killTweensOf(piece);piece.destroy();}
    this.pastaTimers=[];this.pastaPieces=[];
  }

  private startPastaExperiment(shape:PastaShape,animate=true) {
    if(animate&&!canStartPasta(this.pastaState))return;
    this.clearPastaExperiment();
    this.pastaState='dropping';this.bridgeBuilding=true;
    this.pastaFeedback=`Watch how the ${shape==='gnocchi'?'round clumps':shape==='spaghetti'?'thin rods':'flat sheets'} stack.`;
    this.scanTimer?.remove(false);this.scanOverlay?.setVisible(false);this.pastaScanLabels.forEach(label=>label.setVisible(false));
    if(animate){this.refresh();this.room.cue(440);this.cameras.main.setFollowOffset(-420,0);}
    const layout=pastaLayout(shape);
    let remaining=layout.length;
    const settle=()=>{
      if(--remaining!==0)return;
      this.bridgeBuilding=false;this.pastaState=this.solved?'completed':pastaOutcome(shape);
      if(shape==='lasagna'){
        this.bridgeReady=true;
        const surface=this.add.rectangle((BRIDGE_LEFT+BRIDGE_RIGHT)/2,FLOOR_TOP+12,BRIDGE_RIGHT-BRIDGE_LEFT,24,0x1c1731,0);
        this.physics.add.existing(surface,true);this.physics.add.collider(this.player,surface);
        if(this.gate){(this.gate.body as Phaser.Physics.Arcade.StaticBody).enable=false;this.gate.destroy();this.gate=undefined;this.gateArt?.destroy();this.gateArt=undefined;}
        this.pastaFeedback='Flat sheets form continuous layers. Cross the bridge!';
        if(animate)this.room.cue(740);
      }else{
        this.pastaFeedback=PASTA_FEEDBACK[shape==='gnocchi'?0:1];this.room.cue(250);
      }
      if(animate)this.refresh();
    };
    for(const item of layout){
      const place=()=>{
        const piece=this.add.graphics({x:item.x,y:item.y}).setDepth(6);
        this.pastaPieces.push(piece);
        if(shape==='gnocchi')drawGnocchiParticle(piece);else if(shape==='spaghetti')drawSpaghettiRod(piece,item.width);else drawLasagnaSheet(piece,item.width,item.height);
        if(!animate||this.reducedMotion.matches){piece.setAngle(item.angle);settle();return;}
        piece.setPosition(item.x+(shape==='gnocchi'?12:0),FLOOR_TOP-130).setAngle(shape==='spaghetti'?-item.angle:0);
        this.tweens.add({targets:piece,x:item.x,y:item.y,angle:item.angle,duration:shape==='lasagna'?400:420,ease:shape==='gnocchi'?'Bounce.easeOut':'Quad.easeIn',onComplete:()=>{if(shape==='lasagna')this.sparkles(item.x,item.y-12);settle();}});
      };
      if(!animate||this.reducedMotion.matches)place();else this.pastaTimers.push(this.time.delayedCall(item.delay,place));
    }
  }

  private sparkles(x:number,y:number){
    if(this.reducedMotion.matches)return;
    for(let i=0;i<6;i++){
      const particle=this.add.rectangle(x,y,4,4,i%2?0xffe5a7:0x9df2e9).setDepth(12);
      this.tweens.add({targets:particle,x:x+(i-2.5)*12,y:y-10-(i%3)*14,alpha:0,duration:320,onComplete:()=>particle.destroy()});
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
    if((!this.archive&&!this.cavern)||this.warping)return;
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
      if(canCompletePasta(this.pastaState,grounded,x)){this.pastaState='completed';this.solvePilot();}
      else if(!this.solved)this.refresh('Build the layered bridge first. Return to the pedestals.');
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
      this.task.setText(this.solved?'Sky portal open':this.archive?'Which planet has the smaller radius?':this.bridgeReady?'Cross the bridge you built.':this.bridgeBuilding?'Watch the stacking experiment…':puzzle.stages[0].task);
      this.status.setText(message??(this.solved?(this.cavern?puzzle.complete:'Follow the hallway to the sky portal.'):this.archive?'Scan to measure both worlds, then choose a route.':
        this.pastaFeedback||puzzle.clue));
    }
    if(this.relay){this.task.setText(this.solved?(this.room.completed?'Sky portal open':'Sky portal open · +750 research points'):`Catch the repeating transit signal. (${Math.min(2,this.relayContacts.size)}/2)`);this.status.setText(message??(this.solved?puzzle.complete:puzzle.clue));}
    if(this.vortex){this.task.setText(this.solved?(this.room.completed?'Sky portal open':'Sky portal open · +750 research points'):this.fastSpin?'Ride the four vortices to the balcony.':'Spin up the superfluid model.');this.status.setText(message??(this.solved?puzzle.complete:this.fastSpin?'More vortices! Ride the rising currents and jump right.':puzzle.clue));}
    if(this.workshop){this.task.setText(this.solved?(this.room.completed?'Sky portal open':'Sky portal open · +750 research points'):`Cross the conjugated chain. (${this.moleculeLit.size}/5)`);this.status.setText(message??(this.solved?puzzle.complete:puzzle.clue));}
    if(this.solarBay){this.task.setText(this.solved?(this.room.completed?'Sky portal open':'Sky portal open · +750 research points'):this.solar.phase==='trapped'?'Release the trapped electron.':this.solar.phase==='moving'?'Observe the charge motion.':'Steer opposite charges to their contacts.');this.status.setText(message??(this.solved?puzzle.complete:this.solarFeedback||puzzle.clue));}
    if(this.graphTrack){const remaining=Math.max(0,Math.ceil((GRAPH_SEGMENT_MS-this.graphElapsed%GRAPH_SEGMENT_MS)/1000));this.task.setText(this.solved?'Sky portal open':this.graphRecording?`${this.graphElapsed<2000?'WALK RIGHT':this.graphElapsed<4000?'HOLD STILL':'WALK RIGHT'} · ${remaining} s`:'Be the graph: walk, stop, walk.');this.status.setText(message??(this.solved?puzzle.complete:this.graphFeedback||puzzle.clue));}
    if(this.fairTest){this.task.setText(this.solved?'Sky portal open':this.fairRunning?'Compare the two trials.':puzzle.stages[0].task);this.status.setText(message??(this.solved?puzzle.complete:this.fairFeedback||puzzle.clue));}
    const choicesComplete=this.solved||this.cavern&&this.bridgeReady;
    this.pads.forEach(({top,plaque,label,symbol},i)=>{
      plaque.setVisible(!choicesComplete);
      label.setVisible(!choicesComplete);
      symbol.setVisible(!choicesComplete);
      if(!choicesComplete)label.setText(this.hasClue||this.cavern?step.pads[i]:'Read the note');
      const showSymbol=(this.hasClue||this.cavern)&&!choicesComplete;
      if(showSymbol)drawSwitchSymbol(symbol,step.pads[i],this.room.accent);
      else symbol.clear();
      label.setX(symbol.x+(showSymbol&&symbol.commandBuffer.length?76:60));
      top.setFillStyle(this.room.accent,this.solved||!this.hasClue?.35:1);
      if(this.solarBay){const visible=!this.solved&&(i===2||this.solar.phase!=='trapped'&&!this.solar.trapCleared);plaque.setVisible(visible);symbol.setVisible(false);label.setText(step.pads[i]).setPosition(symbol.x+60,plaque.y).setVisible(visible);top.setFillStyle(i===2?0xe6af64:0x7bbbc8,visible?1:.35);}
      if(this.fairTest){symbol.setVisible(false);plaque.setY(top.y-48);label.setText(step.pads[i]).setPosition(symbol.x+60,plaque.y).setVisible(!this.solved);top.setFillStyle(i===2?0xe6af64:0x7bbbc8,this.fairRunning||this.solved?.35:1);}
      if(this.vortex){plaque.setVisible(false);symbol.setVisible(false);label.setText('SPIN-UP').setPosition(symbol.x+60,top.y-26).setVisible(!this.solved).setStroke('#1c1731',4);}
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
    if(this.cavern){this.startPastaExperiment(PASTA_SHAPES[index]);return;}
    if(this.fairTest){this.fairLever(index);return;}
    if(this.solarBay){if(index===2)this.releaseSolarTrap();else this.selectSolarField(index===0?-1:1);return;}
    if(this.vortex){this.fastSpin=!this.fastSpin;this.vortexColumnX=undefined;this.wideArtFrame=-1;this.renderVortexDial();this.renderVortex(this.relayElapsed);this.room.cue(this.fastSpin?740:350);this.refresh(this.fastSpin?'FAST: four vortices. Follow the rising currents.':'SLOW: two vortices. Stomp again to spin up.');return;}
    if(index!==step.answer){
      this.status.setText(step.hint);
      this.pads[index].top.setFillStyle(0xea8f8f);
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

  update(time: number, delta: number) {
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
    if(this.relay)this.updateRelay(delta);
    if(this.vortex)this.updateVortexChamber(delta);
    if(this.workshop)this.updateWorkshop(delta);
    if(this.graphTrack)this.updateGraphTrack(delta);
    if(this.fairTest)this.updateFairTest(delta);
    if(this.warping)return;
    const position = this.player.x;
    const atPortal = this.solved && Math.abs(position - this.portal.x) < 27 && this.player.y > this.portal.y - 87 && (!this.vortex||this.player.y < this.portal.y+8);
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
    const grounded = (body.blocked.down || body.touching.down)&&(!(this.relay||this.vortex||this.workshop||this.solarBay)||body.velocity.y>=0);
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
