import Phaser from 'phaser';
import './style.css';
import { touchControls } from './touchControls';
import { hideCard, setCardNote, showCard } from './card';
import { animateDiscovery, hideDiscovery, openJournal, journal, recordDiscovery } from './discovery';
import { toggleFullscreen } from './fullscreen';
import { showGameUpdates } from './gameUpdates';
import { showFirstLaunchTip } from './menuWelcome';
import { drawWarning, drawZoneMarks, showExperiment, type ZoneMark } from './scienceVisuals';
import { BONUS_LEDGE_Y, findBonusLedgeX, PASTA_SCANNER_ROUTE } from './bonusPlatform';
import { HazardClock, knockbackVelocity } from './hazardTiming';
import { JumpControl } from './jumpControl';
import { biomeFor, makeAvatarArt, makeEnemyArt, makeTerrainArt } from './gameArt';
import { formatTime, levelScores, missionBonuses, sampleSummary, saveLevelScore, SCIENCE_REWARD } from './scoring';
import { scienceChallenges } from './scienceChallenges';
import {
  TRANSIT_SHOT_RADIUS, TRANSIT_SHOT_RANGE, TRANSIT_SHOT_SPEED,
  transitShotAngles, transitShotPoint, transitVolleyPhase,
} from './transitVolley';
import { buildSecretPuzzle } from './secretRoomPuzzles';
import { ROOM_DROP_Y, ROOM_FLOOR_Y, ROOM_LAND_Y, ROOM_REWARD, secretRoomSites } from './secretRoomSites';
import { drawHealth, drawTimer, scorePopup } from './playFeedback';

const shell = document.querySelector<HTMLElement>('#game-shell')!;
const openMenuDialog = () => document.querySelector<HTMLDialogElement>('.menu-dialog[open]');
const isTouchLayout = () => document.documentElement.classList.contains('touch-layout');
import {RESEARCH_LESSONS,makeResearchLedges,EXPERIMENTS,type ResearchZone} from './researchData';
import {AVATARS,POWERUPS,powerKind,layoutSeed,seededRandom,protectedXs,safeGroundX,spacedGroundX,variedPlatformX,type PowerKind} from './variety';
import {RAYS,RESEARCH_ENEMIES,rayPhase,rayProgress,secretCollisionEnabled,canStomp,NEUTRON_ENCOUNTERS,neutronSweep,pulsarCone,PULSAR_HALO_HALF_ANGLE,PULSAR_CORE_HALF_ANGLE,type NeutronBeam,type NeutronLevel,type RayKind,type EnemyMotion} from './radiation';
import {CHECKPOINT_XS,RESEARCH_WORLDS,SECRET_SITES,VOLUME_STEP,adjustVolume,DISCOVERIES,GAME_HEIGHT,GAME_WIDTH,GROUND_SEGMENTS,MAX_HEALTH,MAX_JUMPS,PLAYER_SPEED,TOKEN_GOAL,TRANSIT_CHECKPOINTS,WORLD_WIDTH,type Discovery} from './gameData';

const MUSIC_VOLUME_KEY='physicsQuestMusicVolumeV2';
const DEFAULT_MUSIC_VOLUME=.1;
const AVATAR_KEY='physicsQuestAvatar';
const readAvatar=()=>Math.max(0,AVATARS.findIndex(a=>a.key===localStorage.getItem(AVATAR_KEY))===-1?1:AVATARS.findIndex(a=>a.key===localStorage.getItem(AVATAR_KEY)));
const runNumber=(level:string)=>Number(localStorage.getItem('physicsQuestRun:'+level)??0)||0;
let feedbackContext:AudioContext|undefined;
const readMusicVolume=()=>Phaser.Math.Clamp(Number(localStorage.getItem(MUSIC_VOLUME_KEY)??DEFAULT_MUSIC_VOLUME),0,1);
const saveMusicVolume=(volume:number)=>{const value=Phaser.Math.Clamp(volume,0,1);localStorage.setItem(MUSIC_VOLUME_KEY,String(value));return value};
const tracks:Record<string,string>={menu:'mapping-the-zenith.mp3','EXO-1':'planet-x.mp3','EXO-2':'keplers-horizon.mp3','NS-1':'beneath-the-crust.mp3','NS-2':'under-the-stellar-current.mp3','CM-1':'conjugated-chains.mp3','CM-2':'electron-highway.mp3','PER-1':'laws-in-motion.mp3','PER-2':'eureka-loop.mp3'};
// Match measured integrated loudness to -20.3 LUFS without recompressing the MP3s.
const trackGain:Record<string,number>={menu:10**(-2/20),'EXO-1':10**(-4.6/20),'EXO-2':10**(-2.5/20),'NS-1':10**(-1.6/20),'NS-2':10**(-1.3/20),'CM-1':10**(-2.4/20),'CM-2':1,'PER-1':10**(-1.6/20),'PER-2':10**(-.8/20)};
type MusicVoice={audio:HTMLAudioElement;gain:number;fade:number;timer?:ReturnType<typeof setInterval>};
let currentTrack:MusicVoice|undefined;let outgoingTrack:MusicVoice|undefined;let musicVolume=readMusicVolume();
const applyMusicVolume=(voice:MusicVoice)=>{voice.audio.volume=musicVolume*voice.gain*voice.fade};
const setMusicVolume=(volume:number)=>{musicVolume=volume;if(currentTrack)applyMusicVolume(currentTrack);if(outgoingTrack)applyMusicVolume(outgoingTrack)};
const disposeMusic=(voice:MusicVoice)=>{clearInterval(voice.timer);voice.audio.pause();voice.audio.removeAttribute('src');voice.audio.load()};
const fadeMusic=(voice:MusicVoice,target:number,duration:number,done?:()=>void)=>{clearInterval(voice.timer);const start=performance.now(),initial=voice.fade;voice.timer=setInterval(()=>{const progress=Math.min(1,(performance.now()-start)/duration);voice.fade=initial+(target-initial)*progress;applyMusicVolume(voice);if(progress===1){clearInterval(voice.timer);done?.()}},33)};
const resumeMusic=()=>{const voice=currentTrack;if(voice&&voice.audio.paused)void voice.audio.play().catch(()=>{})};
const stopMusic=()=>{const voice=currentTrack;if(!voice)return; currentTrack=undefined;if(outgoingTrack)disposeMusic(outgoingTrack);outgoingTrack=voice;fadeMusic(voice,0,500,()=>{disposeMusic(voice);if(outgoingTrack===voice)outgoingTrack=undefined})};
const playMusic=(key:string)=>{stopMusic();const file=tracks[key];if(!file)return;const audio=new Audio();audio.loop=true;audio.preload='auto';const voice:MusicVoice={audio,gain:trackGain[key]??1,fade:0};currentTrack=voice;setMusicVolume(readMusicVolume());audio.addEventListener('playing',()=>{if(currentTrack===voice)fadeMusic(voice,1,750)},{once:true});audio.src=`assets/audio/${file}`;resumeMusic()};
window.addEventListener('pointerdown',resumeMusic);window.addEventListener('keydown',resumeMusic);

class BootScene extends Phaser.Scene{
  constructor(){super('boot')}
  create(){
    this.makeTextures();
    const lion = this.textures.get('lion').getSourceImage();
    if (lion instanceof HTMLCanvasElement) {
      const portrait = document.querySelector<HTMLImageElement>('#welcome-lion')!;
      portrait.src = lion.toDataURL();
      portrait.hidden = false;
    }
    this.scene.start('menu');
  }
  makeTextures(){
    const g=this.add.graphics();
    const texture=(key:string,w:number,h:number,draw:()=>void)=>{g.clear();draw();g.generateTexture(key,w,h)};
    texture('pixel',1,1,()=>g.fillStyle(0xffffff).fillRect(0,0,1,1));
    const paintToken=()=>{g.fillStyle(0xffdc5e).fillCircle(17,17,15);g.lineStyle(3,0xfff3a5).strokeCircle(17,17,13);g.fillStyle(0x36c5f0).fillCircle(16,16,8);g.fillStyle(0x55df8b).fillRect(11,11,7,4).fillRect(17,17,6,5);g.lineStyle(3,0xf59345).strokeEllipse(17,18,29,10)};
    texture('token',34,34,paintToken);
    texture('token-glint',34,34,()=>{
      paintToken();
      g.fillStyle(0xfff8dd).fillRect(24,5,2,9).fillRect(21,8,8,2);
    });
    const paintSample=()=>{g.fillStyle(0x132b50).fillCircle(17,17,16);g.lineStyle(2,0x7ce9ff).strokeEllipse(17,17,30,11).strokeEllipse(17,17,11,30);g.fillStyle(0xffffff).fillCircle(17,17,5);g.fillStyle(0xff6b8a).fillCircle(5,17,3).fillCircle(29,17,3)};
    texture('sample',34,34,paintSample);
    texture('sample-glint',34,34,()=>{
      paintSample();
      g.fillStyle(0xfff8dd).fillRect(24,5,2,9).fillRect(21,8,8,2);
    });
    texture('checkpoint-pole',14,70,()=>{
      g.fillStyle(0xe9f4ff).fillRect(4,2,5,66);
      g.fillStyle(0xffffff).fillCircle(7,65,7);
    });
    texture('checkpoint-banner',34,24,()=>{
      g.fillStyle(0xffffff).fillTriangle(0,0,34,12,0,24);
    });
    texture('boost',46,50,()=>{g.fillStyle(0x7b5cff).fillRoundedRect(5,8,36,38,8);g.fillStyle(0x58e6e6).fillRect(11,3,9,12).fillRect(26,3,9,12);g.fillStyle(0xffd166).fillCircle(23,27,8);g.fillStyle(0xffffff).fillCircle(23,27,3)});
    texture('shield',48,52,()=>{g.fillStyle(0x43d9ff).fillCircle(24,25,22);g.lineStyle(4,0xffffff).strokeCircle(24,25,18);g.fillStyle(0x1768b5).fillTriangle(24,9,38,16,34,35).fillTriangle(24,9,10,16,14,35);g.fillStyle(0x9ff6ff).fillCircle(18,17,5)});
    texture('speed',50,48,()=>{g.fillStyle(0xffd166).fillTriangle(28,2,18,20,29,20).fillTriangle(22,46,32,27,21,27);g.fillStyle(0xff713f).fillTriangle(35,5,26,20,36,20).fillTriangle(29,43,38,27,28,27);g.lineStyle(3,0xffffff).strokeCircle(25,24,21)});
    makeAvatarArt(g,texture);
    makeTerrainArt(g,texture);
    texture('energy',48,50,()=>{g.fillStyle(0x244e40).fillRoundedRect(2,2,44,46,9);g.lineStyle(3,0x72f5a7).strokeRoundedRect(2,2,44,46,9);g.fillStyle(0xffd166).fillTriangle(28,5,12,28,24,28).fillTriangle(20,45,36,22,24,22)});
    texture('exciton',48,50,()=>{g.fillStyle(0x633b75).fillCircle(24,25,23);g.lineStyle(3,0xffaddb).strokeCircle(24,25,20);g.fillStyle(0x7ce9ff).fillCircle(16,25,9);g.fillStyle(0xff8bcf).fillCircle(32,25,9);g.fillStyle(0xffffff).fillRect(11,24,10,2).fillRect(27,24,10,2).fillRect(31,20,2,10)});
    texture('mobility',48,50,()=>{g.fillStyle(0x20464e).fillRoundedRect(2,2,44,46,9);g.lineStyle(4,0x72f5a7).lineBetween(7,35,17,20).lineBetween(17,20,26,29).lineBetween(26,29,39,10);g.fillStyle(0x72f5a7).fillTriangle(40,7,29,10,39,19);for(let i=0;i<3;i++)g.fillCircle(8+i*13,42,3)});
    texture('spring',48,50,()=>{g.fillStyle(0x533c65).fillRoundedRect(2,2,44,46,9);g.lineStyle(5,0xffd166).beginPath().moveTo(8,39).lineTo(38,34).lineTo(10,26).lineTo(38,18).lineTo(10,10).strokePath();g.fillStyle(0xffd166).fillRect(6,40,36,5)});
    texture('evidence',48,50,()=>{g.fillStyle(0x283d60).fillRoundedRect(4,2,40,46,6);g.fillStyle(0xffffff).fillRect(10,7,28,34);g.lineStyle(4,0x38ba9a).lineBetween(15,25,22,32).lineBetween(22,32,34,17);g.fillStyle(0xffd166).fillCircle(37,41,8)});
    texture('motion',48,50,()=>{g.fillStyle(0x34456a).fillRoundedRect(2,2,44,46,9);g.fillStyle(0x7ce9ff).fillTriangle(10,8,27,25,10,42).fillTriangle(24,8,42,25,24,42)});
    texture('pulsar',90,90,()=>{
      g.lineStyle(2,0x80bfff,.45).strokeEllipse(45,45,86,30);
      g.lineStyle(3,0x9b82f6,.65).strokeEllipse(45,45,58,37);
      g.fillStyle(0x2f3479).fillCircle(45,45,23);
      g.fillStyle(0x80beff).fillCircle(45,45,17);
      g.fillStyle(0xd7f5ff).fillCircle(45,45,11);
      g.fillStyle(0xffffff).fillRect(42,38,6,14).fillRect(38,42,14,6);
      g.fillStyle(0xffda86).fillCircle(24,45,3).fillCircle(66,45,3);
    });
    makeEnemyArt(g,texture);
    texture('goal',100,120,()=>{g.fillStyle(0x5ce1e6).fillRoundedRect(7,5,86,110,18);g.fillStyle(0x07152f).fillRoundedRect(15,13,70,94,14);g.lineStyle(5,0xffd166).strokeCircle(50,58,25);g.fillStyle(0x5ce1e6).fillCircle(50,58,12)});
    g.destroy();
  }
}

const scoreLevels = RESEARCH_WORLDS.flatMap(world => world.levels.map(level => level.code));

class MenuScene extends Phaser.Scene{
  scoreBoard!: Phaser.GameObjects.Container;
  scoreLevel = 0;
  showLegacyScores = false;
  avatar=readAvatar();avatarCards:Phaser.GameObjects.Rectangle[]=[];prevAvatarX=false;avatarLabel!:Phaser.GameObjects.Text;
  selection=0;world=0;levelCards:Phaser.GameObjects.Rectangle[]=[];levelScenes:string[]=[];worldTabs:Phaser.GameObjects.Rectangle[]=[];levelPanel!:Phaser.GameObjects.Container;prevMenuAxis=0;prevMenuY=0;prevMenuA=false;musicVolume=readMusicVolume();volumeLabel!:Phaser.GameObjects.Text;
  constructor(){super('menu')}
  create(data?: { level?: string }){
    this.showLegacyScores=false;
    showGameUpdates(true);
    showFirstLaunchTip(true);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      showGameUpdates(false);
      showFirstLaunchTip(false);
    });
    this.musicVolume=readMusicVolume();playMusic('menu');this.events.once(Phaser.Scenes.Events.SHUTDOWN,stopMusic);
    this.cameras.main.setBackgroundColor('#06142f');for(let i=0;i<110;i++)this.add.circle(Phaser.Math.Between(0,GAME_WIDTH),Phaser.Math.Between(0,GAME_HEIGHT),Phaser.Math.Between(1,3),0xffffff,Phaser.Math.FloatBetween(.25,.9));
    this.add.text(52,34,'PHYSICS QUEST',{fontFamily:'Arial, sans-serif',fontSize:'26px',fontStyle:'900',color:'#5ce1e6'});this.add.text(52,68,'RESEARCH RUN',{fontFamily:'Arial, sans-serif',fontSize:'48px',fontStyle:'900',color:'#fff'});this.add.text(62,123,'CHOOSE A RESEARCH AREA',{fontFamily:'Arial, sans-serif',fontSize:'19px',fontStyle:'900',color:'#ffd166'});
    const journalButton = this.add.text(GAME_WIDTH - 24, 34, isTouchLayout()?'DISCOVERY JOURNAL':'DISCOVERY JOURNAL  •  J', {fontFamily:'Arial, sans-serif',fontSize:'16px',fontStyle:'bold',color:'#07152f',backgroundColor:'#ffd166',padding:{x:12,y:7}}).setOrigin(1,0).setInteractive({useHandCursor:true});
    const showJournal = () => {
      if (openMenuDialog()) return;
      openJournal();
      if (this.input.keyboard) this.input.keyboard.enabled = false;
      journal.addEventListener('close', () => {
        if (this.input.keyboard) this.input.keyboard.enabled = true;
      }, {once:true});
    };
    journalButton.on('pointerdown', showJournal);
    this.input.keyboard?.on('keydown-J', showJournal);
    this.worldTabs=[];
    RESEARCH_WORLDS.forEach((world,i)=>{
      const x=167+i*220;
      const tab=this.add.rectangle(x,201,210,88,world.color,.85)
        .setStrokeStyle(3,0x5ce1e6).setInteractive({useHandCursor:true});
      this.worldTabs.push(tab);
      this.add.text(x,188,world.name,{
        fontFamily:'Arial, sans-serif',fontSize:'18px',fontStyle:'bold',color:'#fff',
        align:'center',wordWrap:{width:178},lineSpacing:-2,
      }).setOrigin(.5);
      this.add.text(x,224,world.subtitle,{
        fontFamily:'Arial, sans-serif',fontSize:'13px',color:'#d8f8ff',align:'center',
        wordWrap:{width:178},
      }).setOrigin(.5);
      tab.on('pointerdown',()=>this.selectWorld(i));
    });
    this.createScoreBoard();
    const previousWorld=RESEARCH_WORLDS.findIndex(world=>world.levels.some(level=>level.code===data?.level));
    this.levelPanel=this.add.container(0,0);
    this.selectWorld(previousWorld>=0?previousWorld:this.world);
    const previousLevel=RESEARCH_WORLDS[this.world].levels.findIndex(level=>level.code===data?.level);
    if(previousLevel>=0)this.selectLevel(previousLevel);
    this.avatar=readAvatar();this.avatarCards=[];this.add.rectangle(970,495,480,178,0x081a35,.96).setStrokeStyle(3,0x5ce1e6);this.add.text(970,424,isTouchLayout()?'CHOOSE YOUR AVATAR':'CHOOSE YOUR AVATAR  •  C / X',{fontFamily:'Arial, sans-serif',fontSize:'18px',fontStyle:'900',color:'#ffd166'}).setOrigin(.5);AVATARS.forEach((a,i)=>{const x=800+i*113;const card=this.add.rectangle(x,498,103,108,0x17345c).setStrokeStyle(2,0x5ce1e6).setInteractive({useHandCursor:true});this.avatarCards.push(card);this.add.image(x,482,a.key).setScale(.95);this.add.text(x,527,a.name,{fontFamily:'Arial, sans-serif',fontSize:'12px',fontStyle:'900',color:'#fff',align:'center',wordWrap:{width:96}}).setOrigin(.5);card.on('pointerdown',()=>this.selectAvatar(i))});this.avatarLabel=this.add.text(970,570,'',{fontFamily:'Arial, sans-serif',fontSize:'13px',color:'#b9d4ef'}).setOrigin(.5);this.selectAvatar(this.avatar);this.input.keyboard?.on('keydown-C',()=>this.selectAvatar(this.avatar+1));
    const movementHints=isTouchLayout()
      ? ['Move: ◀ / ▶     Jump: tap to hop, hold for height', 'Tap Jump again in midair to double jump     Scan / Pause']
      : ['Move: A / D, ← / →, or stick     Jump: Space, ↑, or gamepad A',
        'Tap for a hop, hold for height     Press again in midair to double jump',
        'Scan: E / X     Pause: P     Menu: arrows + Enter     Scores: H / L'];
    this.add.text(62,603,movementHints,{
      fontFamily:'Arial, sans-serif',fontSize:isTouchLayout()?'18px':'16px',
      color:'#c8dcf2',lineSpacing:5,wordWrap:{width:640},
    });
    this.add.text(795,672,'MUSIC',{fontFamily:'Arial, sans-serif',fontSize:'15px',fontStyle:'900',color:'#b9efff'}).setOrigin(0,.5);const down=this.add.text(900,672,'−',{fontFamily:'Arial, sans-serif',fontSize:'22px',fontStyle:'900',color:'#07152f',backgroundColor:'#5ce1e6',padding:{x:12,y:3}}).setOrigin(.5).setInteractive({useHandCursor:true});this.volumeLabel=this.add.text(955,672,'',{fontFamily:'Arial, sans-serif',fontSize:'17px',fontStyle:'900',color:'#fff'}).setOrigin(.5);const up=this.add.text(1010,672,'+',{fontFamily:'Arial, sans-serif',fontSize:'22px',fontStyle:'900',color:'#07152f',backgroundColor:'#5ce1e6',padding:{x:11,y:3}}).setOrigin(.5).setInteractive({useHandCursor:true});const mute=this.add.text(1090,672,'MUTE',{fontFamily:'Arial, sans-serif',fontSize:'14px',fontStyle:'900',color:'#07152f',backgroundColor:'#ffd166',padding:{x:12,y:7}}).setOrigin(.5).setInteractive({useHandCursor:true});if(!isTouchLayout())this.add.text(1260,672,'[ / ] / M',{fontFamily:'Arial, sans-serif',fontSize:'13px',color:'#9fbcdb'}).setOrigin(1,.5);down.on('pointerdown',()=>this.changeVolume(-VOLUME_STEP));up.on('pointerdown',()=>this.changeVolume(VOLUME_STEP));mute.on('pointerdown',()=>this.setVolume(this.musicVolume>0?0:DEFAULT_MUSIC_VOLUME));this.input.keyboard?.on('keydown-OPEN_BRACKET',()=>this.changeVolume(-VOLUME_STEP));this.input.keyboard?.on('keydown-CLOSED_BRACKET',()=>this.changeVolume(VOLUME_STEP));this.input.keyboard?.on('keydown-M',()=>this.setVolume(this.musicVolume>0?0:DEFAULT_MUSIC_VOLUME));this.updateVolumeLabel();
    this.input.keyboard?.on('keydown-UP',()=>this.selectWorld(this.world-1));this.input.keyboard?.on('keydown-DOWN',()=>this.selectWorld(this.world+1));this.input.keyboard?.on('keydown-LEFT',()=>this.selectLevel(this.selection-1));this.input.keyboard?.on('keydown-RIGHT',()=>this.selectLevel(this.selection+1));this.input.keyboard?.on('keydown-ENTER',()=>this.launch());this.input.keyboard?.on('keydown-SPACE',()=>this.launch());['ONE','TWO','THREE','FOUR'].forEach((key,i)=>this.input.keyboard?.on('keydown-'+key,()=>{if(i<this.levelScenes.length)this.launch(i)}));
  }
  createScoreBoard(){
    this.add.rectangle(970,260,480,260,0x081a35,.96).setStrokeStyle(4,0xffd166);
    this.add.text(970,151,'LOCAL HIGH SCORES',{
      fontFamily:'Arial, sans-serif',fontSize:'27px',fontStyle:'bold',color:'#ffd166',
    }).setOrigin(.5);
    const arrowStyle={
      fontFamily:'Arial, sans-serif',fontSize:'20px',fontStyle:'bold',color:'#8deeff',
      padding:{x:12,y:6},
    };
    for (const [delta, x, label] of [[-1,769,'◀'],[1,1171,'▶']] as const) {
      this.add.text(x,190,label,arrowStyle).setOrigin(.5).setInteractive({useHandCursor:true})
        .on('pointerdown',()=>this.browseScores(delta));
    }
    this.scoreBoard=this.add.container(0,0);
    this.input.keyboard?.on('keydown-H',()=>this.browseScores(1));
    this.input.keyboard?.on('keydown-L',()=>this.toggleScoreHistory());
  }

  browseScores(delta:number){
    if(openMenuDialog())return;
    this.scoreLevel=Phaser.Math.Wrap(this.scoreLevel+delta,0,scoreLevels.length);
    this.drawScoreBoard();
  }

  drawScoreBoard(){
    const level=scoreLevels[this.scoreLevel];
    this.scoreBoard.removeAll(true);
    const heading=this.add.text(970,190,`${level}  •  ${this.showLegacyScores?'LEGACY':'CURRENT'}`,{
      fontFamily:'Arial, sans-serif',fontSize:'17px',fontStyle:'bold',color:'#eaf6ff',
    }).setOrigin(.5);
    this.scoreBoard.add(heading);
    const entries=levelScores(localStorage,level,this.showLegacyScores);
    if(!entries.length){
      this.scoreBoard.add(this.add.text(970,274,'No scores for this level yet.',{
        fontFamily:'Arial, sans-serif',fontSize:'18px',color:'#9fbcdb',
      }).setOrigin(.5));
    }
    entries.forEach((entry,index)=>{
      const y=219+index*25;
      const style={fontFamily:'Arial, sans-serif',fontSize:'18px',color:'#eaf6ff'};
      this.scoreBoard.add([
        this.add.text(797,y,`${index+1}.  ${entry.score.toLocaleString()} pts`,style),
        this.add.text(1143,y,formatTime(entry.seconds),style).setOrigin(1,0),
      ]);
    });
    const toggle=this.add.text(970,374,this.showLegacyScores?'Show current scores':'Show legacy scores',{
      fontFamily:'Arial, sans-serif',fontSize:'16px',fontStyle:'bold',color:'#8deeff',padding:{x:12,y:4},
    }).setOrigin(.5).setInteractive({useHandCursor:true});
    toggle.on('pointerdown',()=>this.toggleScoreHistory());
    this.scoreBoard.add(toggle);
  }

  toggleScoreHistory(){
    if(openMenuDialog())return;
    this.showLegacyScores=!this.showLegacyScores;
    this.drawScoreBoard();
  }

  selectWorld(index:number){this.world=Phaser.Math.Wrap(index,0,RESEARCH_WORLDS.length);const w=RESEARCH_WORLDS[this.world];this.worldTabs.forEach((t,i)=>t.setStrokeStyle(i===this.world?5:2,i===this.world?0xffd166:0x5ce1e6));this.levelPanel.removeAll(true);this.levelCards=[];this.levelScenes=w.levels.map(l=>l.scene);w.levels.forEach((l,i)=>{const x=220+(i%2)*325,y=328+Math.floor(i/2)*156;const card=this.add.rectangle(x,y,310,138,w.color,.9).setStrokeStyle(3,0x5ce1e6).setInteractive({useHandCursor:true});this.levelCards.push(card);const label=this.add.text(x-140,y-49,l.code+'  •  '+(i+1),{fontFamily:'Arial, sans-serif',fontSize:'14px',fontStyle:'900',color:'#5ce1e6'});const title=this.add.text(x-140,y-20,l.title,{fontFamily:'Arial, sans-serif',fontSize:'21px',fontStyle:'bold',color:'#fff',wordWrap:{width:280},lineSpacing:-2});const desc=this.add.text(x-140,y+56,l.subtitle,{fontFamily:'Arial, sans-serif',fontSize:'14px',color:'#d8f8ff',wordWrap:{width:280}}).setOrigin(0,1);this.levelPanel.add([card,label,title,desc]);card.on('pointerover',()=>this.selectLevel(i));card.on('pointerdown',()=>this.launch(i))});this.selectLevel(0)}
  selectAvatar(index:number){this.avatar=Phaser.Math.Wrap(index,0,AVATARS.length);localStorage.setItem(AVATAR_KEY,AVATARS[this.avatar].key);this.avatarCards.forEach((c,i)=>c.setStrokeStyle(i===this.avatar?4:2,i===this.avatar?0xffd166:0x5ce1e6));this.avatarLabel?.setText(`${AVATARS[this.avatar].name} selected • identical abilities`)}
  selectLevel(index:number){
    const next=Phaser.Math.Wrap(index,0,this.levelCards.length);
    this.selection=next;
    this.levelCards.forEach((card,i)=>card.setStrokeStyle(i===next?6:3,i===next?0xffd166:0x5ce1e6));
    const level=scoreLevels.indexOf(RESEARCH_WORLDS[this.world].levels[next].code);
    if(this.scoreLevel===level&&this.scoreBoard.length)return;
    this.scoreLevel=level;
    this.drawScoreBoard();
  }
  launch(index=this.selection){if(openMenuDialog())return;const key=this.levelScenes[index];if(key)this.scene.start(key)}
  setVolume(volume:number){this.musicVolume=saveMusicVolume(volume);setMusicVolume(this.musicVolume);resumeMusic();this.updateVolumeLabel()}
  changeVolume(delta:number){this.setVolume(adjustVolume(this.musicVolume,delta))}
  updateVolumeLabel(){this.volumeLabel?.setText(`${Math.round(this.musicVolume*100)}%`)}
  update(){const pad=this.input.gamepad?.getPad(0);if(journal.open){if(pad?.B)journal.close();return}const modal=openMenuDialog();if(modal){const pressedA=Boolean(pad?.A);if(pad?.B||(modal.id==='first-launch-tip'&&pressedA&&!this.prevMenuA))modal.close();this.prevMenuA=pressedA;return}if(!pad)return;const axis=pad.axes[0]?.getValue()??0;const dy=pad.axes[1]?.getValue()??0;const direction=axis>.5||pad.right?1:axis<-.5||pad.left?-1:0;const vertical=dy>.65||pad.down?1:dy<-.65||pad.up?-1:0;if(vertical&&vertical!==this.prevMenuY)this.selectWorld(this.world+vertical);if(direction&&direction!==this.prevMenuAxis)this.selectLevel(this.selection+direction);const x=Boolean(pad.X);if(x&&!this.prevAvatarX)this.selectAvatar(this.avatar+1);this.prevAvatarX=x;const a=Boolean(pad.A);if(a&&!this.prevMenuA)this.launch();this.prevMenuAxis=direction;this.prevMenuY=vertical;this.prevMenuA=a}
}

class LevelScene extends Phaser.Scene{
  discoveryQueue: Discovery[] = [];
  sampleTypes = new Map<string,number>();
  stationVisited = false;
  secretHatch?: Phaser.GameObjects.Container;
  secretHatchPrompt?: Phaser.GameObjects.Text;
  secretRoom?: {
    board: HTMLElement;
    actions: HTMLButtonElement[];
    enteredAt: number;
    direction: number;
  };
  secretRoomSolved = false;
  secretPortalDrop = false;
  portalGraceUntil = 0;
  stationOpen = false;
  stationResolved = false;
  stationButtons: HTMLButtonElement[] = [];
  stationSelection = 0;
  stationDirection = 0;
  stationMarkers: Phaser.GameObjects.Text[] = [];
  stationVisual?: HTMLElement;
  discoveryTimer?: number;
  researchHazards:Array<{sprite:Phaser.Physics.Arcade.Image;kind:RayKind;motion:EnemyMotion;name:string;x:number;y:number;phaseOffset:number;gfx:Phaser.GameObjects.Graphics;label:Phaser.GameObjects.Text;pedestal:Phaser.GameObjects.Rectangle}>=[];slowUntil=0;
  readonly hazardClock=new HazardClock();
  cameraDirection=1;
  cameraTurnSince:number|undefined;
  exitPortal!: Phaser.GameObjects.Image;
  insideExitPortal=false;
  avatarKey: typeof AVATARS[number]['key'] = 'lion';
  hurtPoseUntil = 0;
  reducedArtMotion = matchMedia('(prefers-reduced-motion: reduce)');
  layoutRun=0;layoutRandom=seededRandom(0);evidenceUntil=0;activeJump:PowerKind='gravity';activeShield:PowerKind='shield';activeSpeed:PowerKind='speed';
  secrets:Array<{x:number;y:number;sample:Phaser.Physics.Arcade.Image;marker:Phaser.GameObjects.Text;ledge:Phaser.Physics.Arcade.Image;revealed:boolean;route?:Phaser.Physics.Arcade.Image[];beacon?:Phaser.GameObjects.Arc;steps?:Phaser.GameObjects.Text[]}>=[];scanReady=0;scanUntil=0;bonus=0;prevPadX=false;scannerHud!:Phaser.GameObjects.Text;scanRing!:Phaser.GameObjects.Arc;visitedCheckpoints=new Set<number>();quakeUntil=0;quakeWarned=false;zoneVisited=new Set<string>();
  player!:Phaser.Physics.Arcade.Sprite;cursors!:Phaser.Types.Input.Keyboard.CursorKeys;keys!:Record<string,Phaser.Input.Keyboard.Key>;platforms!:Phaser.Physics.Arcade.StaticGroup;moving:Phaser.Physics.Arcade.Image[]=[];tokens!:Phaser.Physics.Arcade.Group;powerups!:Phaser.Physics.Arcade.Group;antagonists!:Phaser.Physics.Arcade.Group;hazards:Phaser.GameObjects.Graphics[]=[];checkpointPoints:Array<{x:number;y:number;respawnY:number;banner:Phaser.GameObjects.Image}>=[];health=MAX_HEALTH;collected=0;score=0;levelStart=0;levelCode='EXO-1';introDiscovery='binary';missionLabel='EXOPLANET EXPEDITION';checkpoint={x:160,y:520};hud!:Phaser.GameObjects.Text;message!:Phaser.GameObjects.Text;paused=false;complete=false;boostUntil=0;shieldUntil=0;speedUntil=0;jumpControl=new JumpControl();keyboardJumpPressed=false;prevPadA=false;prevPadB=false;lastHurt=0;beamTimer=0;beamActive=false;discoverySeen=new Set<string>();scienceMilestones:Array<{x:number;key:string}>=[];music?:Phaser.Sound.BaseSound;
  constructor(key='level'){super(key)}
  dataHud!:Phaser.GameObjects.Text;
  timeHud!:Phaser.GameObjects.Text;
  healthIcons!:Phaser.GameObjects.Graphics;
  timerMeters!:Phaser.GameObjects.Graphics;
  powerCues!:Phaser.GameObjects.Graphics;
  powerLabels:Phaser.GameObjects.Text[]=[];
  drawnHealth=-1;

  create(){
    shell.classList.add('playing');
    this.drawnHealth=-1;
    this.sampleTypes.clear();
    this.stationVisited=false;
    this.secretHatch=undefined;
    this.secretHatchPrompt=undefined;
    this.secretRoom=undefined;
    this.secretRoomSolved=false;
    this.secretPortalDrop=false;
    this.portalGraceUntil=0;
    this.stationOpen=false;
    this.stationResolved=false;
    this.stationButtons=[];
    this.stationDirection=0;
    this.stationMarkers=[];
    this.stationVisual=undefined;
    playMusic(this.levelCode);this.events.once(Phaser.Scenes.Events.SHUTDOWN,stopMusic);
    this.moving=[];this.hazards=[];this.checkpointPoints=[];this.scienceMilestones=[];this.secrets=[];this.visitedCheckpoints.clear();this.zoneVisited.clear();this.discoverySeen.clear();this.health=MAX_HEALTH;this.collected=0;this.score=0;this.checkpoint={x:160,y:520};this.paused=false;this.complete=false;this.boostUntil=0;this.shieldUntil=0;this.speedUntil=0;this.jumpControl.reset();this.keyboardJumpPressed=false;this.lastHurt=0;this.prevPadA=false;this.prevPadB=false;this.prevPadX=false;this.scanReady=0;this.scanUntil=0;this.bonus=0;this.quakeUntil=0;this.quakeWarned=false;this.physics.resume();this.layoutRun=runNumber(this.levelCode);this.layoutRandom=seededRandom(layoutSeed(this.levelCode,this.layoutRun));this.evidenceUntil=0;this.activeJump=powerKind(this.levelCode,'gravity');this.activeShield=powerKind(this.levelCode,'shield');this.activeSpeed=powerKind(this.levelCode,'speed');this.discoveryQueue=[];this.discoveryTimer=undefined;this.researchHazards=[];this.slowUntil=0;
    this.physics.world.setBounds(0,0,WORLD_WIDTH,GAME_HEIGHT);this.cameras.main.setBounds(0,0,WORLD_WIDTH,GAME_HEIGHT);this.cameras.main.setBackgroundColor('#050a20');
    this.createBackground();this.platforms=this.physics.add.staticGroup();this.tokens=this.physics.add.group({allowGravity:false});this.powerups=this.physics.add.group({allowGravity:false,immovable:true});this.antagonists=this.physics.add.group({allowGravity:false,immovable:true});this.buildLevel();
    this.exitPortal=this.add.image(9020,520,'goal');
    this.insideExitPortal=false;
    this.varyLayout();this.setupResearchHazards();this.createScienceFeatures();this.createSecrets();this.createScienceStation();this.createSecretHatch();
    this.avatarKey=AVATARS[readAvatar()].key;
    this.hurtPoseUntil=0;
    this.player=this.physics.add.sprite(160,500,this.avatarKey).setCollideWorldBounds(true).setDepth(10);this.player.body?.setSize(30,54).setOffset(7,3);this.player.setMaxVelocity(PLAYER_SPEED,900).setDragX(1500);
    this.physics.add.collider(this.player,this.platforms);this.moving.forEach(p=>this.addMovingPlatformCollider(p));this.physics.add.overlap(this.player,this.tokens,(_,o)=>this.collect(o as Phaser.Physics.Arcade.Image));this.physics.add.overlap(this.player,this.powerups,(_,o)=>this.collectPowerup(o as Phaser.Physics.Arcade.Image));this.physics.add.overlap(this.player,this.antagonists,(_,o)=>this.hitAntagonist(o as Phaser.Physics.Arcade.Image));
    this.cameraDirection=1;
    this.cameraTurnSince=undefined;
    this.cameras.main.startFollow(this.player,true,.09,.09,-205,30);this.cursors=this.input.keyboard!.createCursorKeys();this.keys=this.input.keyboard!.addKeys('A,D,W,E,P,Q,R,F,ESC') as Record<string,Phaser.Input.Keyboard.Key>;
    for(const key of ['UP','SPACE','W']){
      this.input.keyboard?.on('keydown-'+key,(event:KeyboardEvent)=>{
        if(!event.repeat&&!this.paused&&!this.complete)this.keyboardJumpPressed=true;
      });
    }
    this.hud=this.add.text(24,22,'',{fontFamily:'Arial, sans-serif',fontSize:'22px',fontStyle:'900',color:'#fff',stroke:'#07152f',strokeThickness:7}).setScrollFactor(0).setDepth(100);
    const counterStyle={fontFamily:'system-ui, sans-serif',fontSize:'22px',fontStyle:'bold',color:'#fff',stroke:'#07152f',strokeThickness:5};
    this.dataHud=this.add.text(229,23,'',counterStyle).setScrollFactor(0).setDepth(100);
    this.timeHud=this.add.text(446,23,'',counterStyle).setScrollFactor(0).setDepth(100);
    this.healthIcons=this.add.graphics({x:348,y:28}).setScrollFactor(0).setDepth(101);
    this.timerMeters=this.add.graphics().setScrollFactor(0).setDepth(101);
    this.powerCues=this.add.graphics().setDepth(11);
    this.powerLabels=Array.from({length:4},()=>this.add.text(0,103,'',{fontFamily:'system-ui, sans-serif',fontSize:'15px',fontStyle:'bold',color:'#fff',backgroundColor:'#07152f',padding:{x:4,y:2}}).setScrollFactor(0).setDepth(101));
    this.add.image(211,37,this.levelCode.startsWith('EXO')?'token':'sample').setDisplaySize(24,24).setScrollFactor(0).setDepth(101);
    this.scannerHud=this.add.text(92,55,'',{fontFamily:'Arial, sans-serif',fontSize:'15px',fontStyle:'900',color:'#8deeff',stroke:'#07152f',strokeThickness:5}).setScrollFactor(0).setDepth(100);this.scanRing=this.add.circle(0,0,20,0x5ce1e6,.08).setStrokeStyle(3,0x5ce1e6,.8).setDepth(9).setVisible(false);
    this.message=this.add.text(GAME_WIDTH/2,105,'',{fontFamily:'Arial, sans-serif',fontSize:'21px',fontStyle:'900',color:'#07152f',backgroundColor:'#ffd166',padding:{x:18,y:10}}).setOrigin(.5).setScrollFactor(0).setDepth(100).setAlpha(0);
    const quit=this.add.text(GAME_WIDTH-24,24,isTouchLayout()?'MAIN MENU':'ESC / Q / B  MAIN MENU',{fontFamily:'Arial, sans-serif',fontSize:'16px',fontStyle:'900',color:'#07152f',backgroundColor:'#ffd166',padding:{x:12,y:7}}).setOrigin(1,0).setScrollFactor(0).setDepth(400).setInteractive({useHandCursor:true});if(!isTouchLayout())this.add.text(GAME_WIDTH-24,68,'P  PAUSE     F  FULLSCREEN',{fontFamily:'Arial, sans-serif',fontSize:'15px',color:'#bad2ec',stroke:'#07152f',strokeThickness:5}).setOrigin(1,0).setScrollFactor(0).setDepth(100);
    quit.on('pointerdown',()=>this.returnToMenu());this.input.keyboard!.on('keydown-P',()=>this.togglePause());this.input.keyboard!.on('keydown-ESC',()=>this.secretRoom?this.leaveSecretRoom(false):this.stationOpen?this.closeScienceStation():!this.secretPortalDrop&&this.returnToMenu());this.input.keyboard!.on('keydown-Q',()=>{if(this.secretRoom)this.leaveSecretRoom(false);else if(!this.secretPortalDrop)this.returnToMenu()});this.input.keyboard!.on('keydown-R',()=>{if(!this.secretRoom&&!this.secretPortalDrop)this.scene.restart()});this.input.keyboard!.on('keydown-F',()=>void toggleFullscreen());
    touchControls.attach(() => this.togglePause());
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      document.querySelector('#game-card')?.removeEventListener('keydown',this.secretRoomKeys);
      hideCard();
      this.clearDiscovery();
      touchControls.detach();
      shell.classList.remove('playing');
    });
    this.levelStart=this.game.loop.time;
    this.hazardClock.reset(this.levelStart);this.showMessage(`${this.missionLabel} — collect ${TOKEN_GOAL} data samples!`,2200);this.showDiscovery(this.introDiscovery);
  }
  addMovingPlatformCollider(platform: Phaser.Physics.Arcade.Image) {
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    let beforeCarry = 0;
    this.physics.add.collider(this.player, platform, () => {
      const displacement = body.x - beforeCarry;
      if (!displacement || !body.touching.down) return;

      // Arcade carries a rider during vertical separation. Stop that carry
      // at a revealed ledge so the platform can continue out from underneath.
      for (const secret of this.secrets) {
        for (const platform of secret.route ?? [secret.ledge]) {
          const ledge = platform.body;
          if (!ledge?.enable || body.bottom <= ledge.top || body.top >= ledge.bottom) continue;
          if (displacement > 0 && beforeCarry + body.width <= ledge.left && body.right > ledge.left) {
            body.x = ledge.left - body.width;
          } else if (displacement < 0 && beforeCarry >= ledge.right && body.left < ledge.right) {
            body.x = ledge.right;
          }
        }
      }
      body.updateCenter();
    }, () => {
      beforeCarry = body.x;
      return true;
    });
  }

  varyLayout(){
    const protectedPoints=protectedXs(this.levelCode);
    const random=this.layoutRandom;
    const ledges=[...this.platforms.getChildren().filter(p=>p.getData('regularLedge')) as Phaser.Physics.Arcade.Image[],...this.moving];
    const tokens=this.tokens.getChildren() as Phaser.Physics.Arcade.Image[];
    const enemies=this.antagonists.getChildren() as Phaser.Physics.Arcade.Image[];
    const powers=this.powerups.getChildren() as Phaser.Physics.Arcade.Image[];
    const fixed=enemies.filter(enemy=>enemy.getData('fixedHazard'));
    const openLanes=this.levelCode==='NS-1'
      ? [...protectedPoints,...PASTA_SCANNER_ROUTE.map(step=>step.x)] : protectedPoints;
    const movedTokens=new Set<Phaser.Physics.Arcade.Image>();
    if(this.layoutRun>0&&this.levelCode!=='EXO-2'){
      for(const p of ledges){
        const {x,y}=p;
        const move=p.getData('maxX')?Number(p.getData('maxX'))-x:0;
        const occupied=ledges.filter(q=>q!==p&&Math.abs(q.y-y)<70).map(q=>q.x);
        const reserved=y>=430?[...openLanes,...fixed.map(enemy=>enemy.x)]:openLanes;
        const next=variedPlatformX(x,y,move,random,reserved,occupied);
        if(next===x||(y>=430&&fixed.some(enemy=>Math.abs(enemy.x-next)<125)))continue;
        const token=tokens.find(t=>!movedTokens.has(t)&&t.x===x&&Math.abs(t.y-(y-55))<20);
        p.setX(next);
        if(move){
          p.setData('minX',next-move).setData('maxX',next+move);
          const body=p.body as Phaser.Physics.Arcade.Body;
          body.reset(next,y);
          body.setVelocityX(70*p.getData('direction'));
        }else p.refreshBody();
        if(token){
          (token.body as Phaser.Physics.Arcade.Body).reset(next,token.y);
          movedTokens.add(token);
        }
      }
    }

    const occupied=fixed.map(enemy=>enemy.x);
    const ordered=[...powers,...enemies.filter(enemy=>!enemy.getData('fixedHazard'))];
    for(const actor of ordered){
      // Keep the EXO-2 science route for data. Supplies and antagonists use the floor below.
      const y=this.levelCode==='EXO-2'?535:actor.y;
      const emitter=Boolean(RESEARCH_ENEMIES[this.levelCode])&&enemies.includes(actor);
      const clearance=emitter?150:115;
      const nearbyCoins=tokens.filter(token=>Math.abs(token.y-y)<(emitter?150:95));
      const exclusions=[...openLanes,...occupied,...nearbyCoins.map(token=>token.x)];
      const x=spacedGroundX(actor.x,exclusions,clearance,this.layoutRun?random:undefined);
      actor.setPosition(x,y);
      (actor.body as Phaser.Physics.Arcade.Body).reset(x,y);
      occupied.push(x);
      if(enemies.includes(actor))actor.setData('baseY',y);
      else this.floatPowerup(actor,y);
    }
  }

  setupResearchHazards(){
    const patterns=RESEARCH_ENEMIES[this.levelCode];if(!patterns)return;const enemies=this.antagonists.getChildren() as Phaser.Physics.Arcade.Image[];
    enemies.forEach((sprite,i)=>{const p=patterns[i%patterns.length];const x=sprite.x,y=sprite.y;this.tweens.killTweensOf(sprite);sprite.setAngle(0).setTint(RAYS[p.kind].color).setData('ray',p.kind).setData('motion',p.motion);const pedestal=this.add.rectangle(x,570,56,14,0x26344f).setStrokeStyle(2,RAYS[p.kind].color,.7).setDepth(4);const gfx=this.add.graphics().setDepth(8);const label=this.add.text(x,y-45,'',{fontFamily:'Arial, sans-serif',fontSize:'15px',fontStyle:'900',color:'#fff',stroke:'#07152f',strokeThickness:5,align:'center'}).setOrigin(.5).setDepth(9);this.researchHazards.push({sprite,kind:p.kind,motion:p.motion,name:p.name,x,y,phaseOffset:i*1300,gfx,label,pedestal})});
  }
  updateResearchHazards(time:number){
    for(const h of this.researchHazards){const {sprite,gfx,label,pedestal}=h;gfx.clear();if(!sprite.active){label.setVisible(false);pedestal.setVisible(false);continue}const ray=RAYS[h.kind],elapsed=this.hazardClock.elapsed(time),phase=rayPhase(elapsed,h.phaseOffset),progress=rayProgress(elapsed,h.phaseOffset);const active=phase==='active',warning=phase==='warning';let x=h.x,y=h.y;const ground=GROUND_SEGMENTS.find(([a,b])=>h.x>=a&&h.x<=b);const minX=(ground?.[0]??h.x-100)+80,maxX=(ground?.[1]??h.x+100)-80;let tangible=true;
      if(h.motion==='patrol'){x=Phaser.Math.Clamp(h.x+Math.sin(elapsed/1250+h.phaseOffset/3000)*55,minX,maxX)}else if(h.motion==='oscillate'){y=h.y-45*(1+Math.sin(elapsed/750+h.phaseOffset/3000))}else if(h.motion==='emerge'||h.motion==='trap'){y=active?h.y-15:warning?h.y+16:580;tangible=active}else if(h.motion==='blink'){tangible=active;sprite.setAlpha(active?1:warning?.45:.13)}
      sprite.setPosition(x,y);const body=sprite.body as Phaser.Physics.Arcade.Body;body.reset(x,y);body.enable=tangible;const scanned=time<this.scanUntil&&Math.abs(x-this.player.x)<370;sprite.setTint(warning?0xffd166:ray.color);if(h.motion!=='blink')sprite.setAlpha(tangible?1:.4);pedestal.setPosition(x,570);label.setPosition(x,y-(warning?78:39)).setVisible(scanned).setText(ray.label);
      this.playHazardWarning(gfx,warning&&Math.abs(x-this.player.x)<300,360);
      if(warning){
        gfx.lineStyle(3,0xffd166,.85).strokeCircle(x,y,35);
        drawWarning(gfx,x,y-43);
        continue;
      }
      if(!active)continue;
      // Color-coded, deliberately fictional moving dots and pulses, not physical radiation propagation.
      const reach=h.kind==='alpha'?100:h.kind==='beta'?165:200;const direction=-1;const px=Phaser.Math.Clamp(x+direction*reach*progress,minX,maxX);if(protectedXs(this.levelCode).some(c=>Math.abs(px-c)<95))continue;const py=y-7;const radius=h.kind==='alpha'?12:h.kind==='beta'?7:10;
      gfx.lineStyle(3,0xfff2e5,.9).strokeRect(px-12,py-12,24,24);
      gfx.fillStyle(ray.color,.95);
      if(ray.shape==='particle'){gfx.fillCircle(px,py,radius);gfx.fillStyle(0xffffff,.8).fillCircle(px-3,py-3,3)}else if(ray.shape==='wave'){gfx.lineStyle(4,ray.color,.9);gfx.beginPath();for(let j=0;j<=12;j++){const xx=px-24+j*4,yy=py+Math.sin(j*Math.PI/3)*8;if(j===0)gfx.moveTo(xx,yy);else gfx.lineTo(xx,yy)}gfx.strokePath()}else{gfx.fillRoundedRect(px-18,py-6,36,12,4);gfx.fillStyle(0xffffff,.8).fillRoundedRect(px-10,py-2,20,4,2)}
      const player=this.player.getBounds();if(Phaser.Geom.Intersects.RectangleToRectangle(player,new Phaser.Geom.Rectangle(px-12,py-12,24,24))&&time-this.lastHurt>=1500){this.hurt(px)}
    }
  }
  createSecrets(){
    const staticLedges=(this.platforms.getChildren() as Phaser.Physics.Arcade.Image[]).filter(p=>p.getData('regularLedge'));
    const obstacles=[...staticLedges,...this.moving].flatMap(platform=>{
      const body=platform.body;
      if(!body)return [];
      const min=Number(platform.getData('minX')??platform.x);
      const max=Number(platform.getData('maxX')??platform.x);
      return [{
        left:body.left-(platform.x-min),right:body.right+(max-platform.x),
        top:body.top,bottom:body.bottom,
      }];
    });
    const actorXs=[...this.powerups.getChildren(),...this.antagonists.getChildren()]
      .map(actor=>(actor as Phaser.Physics.Arcade.Image).x);
    for(const [baseX] of (this.levelCode==='NS-1'?SECRET_SITES.slice(0,2):SECRET_SITES)){
      const occupied=this.secrets.map(secret=>secret.x);
      const reserved=[...protectedXs(this.levelCode),...occupied];
      const target=this.layoutRun?safeGroundX(baseX,this.layoutRandom,reserved,[],140):baseX;
      const x=findBonusLedgeX(target,obstacles,[...reserved,...actorXs])
        ??findBonusLedgeX(target,obstacles,reserved)??target;
      const y=BONUS_LEDGE_Y;
      const ledge=this.platform(x,y).setAlpha(.14);if(ledge.body)ledge.body.enable=secretCollisionEnabled(false);const sample=this.token(x,y-52).setTint(0xffd166);sample.setData('bonus',true);sample.disableBody(true,true);
      const marker=this.add.text(x,y+38,'?  SCAN',{fontFamily:'Arial, sans-serif',fontSize:'17px',fontStyle:'900',color:'#94f6ff',stroke:'#07152f',strokeThickness:5}).setOrigin(.5).setDepth(5);
      this.secrets.push({x,y,sample,marker,ledge,revealed:false});
    }
  }
  addPastaScannerRoute(){
    const route=PASTA_SCANNER_ROUTE.map(({x,y,kind})=>{
      const ledge=this.platform(x,y).setTexture(`pasta-${kind}`).setAlpha(.18);
      if(ledge.body)ledge.body.enable=false;
      return ledge;
    });
    const first=PASTA_SCANNER_ROUTE[0];
    const last=PASTA_SCANNER_ROUTE[2];
    const sample=this.token(last.x,last.y-52).setTint(0xffd166).setData('bonus',true);
    sample.disableBody(true,true);
    const beacon=this.add.circle(last.x,last.y-52,17,0xffd166,.38).setStrokeStyle(3,0xffd166,.95).setDepth(5);
    const steps=route.map((ledge,i)=>this.add.text(ledge.x,ledge.y+28,String(i+1),{fontFamily:'system-ui, sans-serif',fontSize:'18px',fontStyle:'bold',color:'#ffe08f',backgroundColor:'#07152f',padding:{x:6,y:3}}).setOrigin(.5).setDepth(6).setVisible(false));
    const marker=this.add.text(first.x,525,'OPTIONAL ROUTE  •  SCAN FOR +750',{fontFamily:'Arial, sans-serif',fontSize:'17px',fontStyle:'900',color:'#ffe08f',stroke:'#07152f',strokeThickness:5}).setOrigin(.5).setDepth(5);
    this.secrets.push({x:first.x,y:first.y,sample,marker,ledge:route[0],revealed:false,route,beacon,steps});
  }

  scan(time:number){if(time<this.scanUntil){this.scanUntil=0;this.scanRing.setVisible(false);this.showMessage('SCANNER OFF',800);return}if(time<this.scanReady)return;this.scanReady=time+9000;this.scanUntil=time+6000;this.soundFeedback(940);this.showMessage('RESEARCH SCANNER ACTIVE — LOOK FOR HIDDEN DATA',1400)}
  updateScanner(time:number){
    const active=time<this.scanUntil;
    this.scanRing.setVisible(active);
    if(active){
      this.scanRing.setPosition(this.player.x,this.player.y).setRadius(150+20*Math.sin(time/120));
      for(const secret of this.secrets){
        if(secret.revealed||Math.abs(this.player.x-secret.x)>=370)continue;
        secret.revealed=true;
        for(const ledge of secret.route??[secret.ledge]){
          ledge.setAlpha(1).setTint(0x8deeff);
          if(ledge.body){ledge.body.enable=secretCollisionEnabled(true);ledge.refreshBody()}
        }
        secret.sample.enableBody(true,secret.sample.x,secret.sample.y,true,true);
        secret.beacon?.setVisible(false);
        secret.steps?.forEach(step=>step.setVisible(true));
        secret.marker.setText(secret.route?'PASTA ROUTE  ↑  +750':'BONUS +750');
        this.soundFeedback(740);
      }
    }
    let identified='';for(const obj of this.antagonists.getChildren()){const a=obj as Phaser.Physics.Arcade.Image;if(!a.active)continue;if(active&&Math.abs(a.x-this.player.x)<370){a.setTint(0xffd166);identified=a.getData('ray')?RAYS[a.getData('ray') as RayKind].label+' RADIATION':String(a.getData('type')).replaceAll('-',' ').toUpperCase();const kind=a.getData('ray') as RayKind|undefined;if(kind&&!this.zoneVisited.has('ray:'+kind)){this.zoneVisited.add('ray:'+kind);this.showMessage(RAYS[kind].description+' (game signal)',2200)}}else a.clearTint()}
    this.scannerHud.setText(`${isTouchLayout()?'SCAN':'E / X SCAN'}: ${active?'ACTIVE':time<this.scanReady?`${Math.ceil((this.scanReady-time)/1000)}s`:'READY'}   •   SECRET DATA ${this.bonus}/3${this.levelCode==='EXO-2'?`   •   TRANSITS ${(this as unknown as TransitScene).evidence}/3`:''}${identified?`   •   ${identified}`:''}`);
  }
  backgroundSign(x:number,y:number,label:string,color='#ffe08f',size=18){
    return this.add.text(x,y,label,{
      fontFamily:'system-ui, sans-serif',fontSize:`${size}px`,fontStyle:'bold',
      color,align:'center',stroke:'#07152f',strokeThickness:5,
    }).setOrigin(.5).setDepth(2);
  }

  regionSign(start:number,title:string,subtitle:string){
    this.backgroundSign(start+430,199,title,'#edf8ff',26);
    this.backgroundSign(start+430,230,subtitle,'#c8deed',15);
  }

  scienceZone(x:number,width:number,label:string,color:number,mark:ZoneMark='boundary'){
    drawZoneMarks(this.add.graphics({x}).setDepth(1),width,color,mark);
    this.backgroundSign(x-width/2+165,272,label);
  }

  createScienceFeatures(){
    if(this.levelCode==='EXO-1'){this.scienceZone(2740,650,'HIGH GRAVITY • SHORTER JUMPS',0xffb678,'gravity');this.scienceZone(5750,680,'WIND CURRENT • AIRBORNE PUSH',0x7ce9ff,'flow');this.scienceZone(7850,650,'ORBITAL BOOST • TEMPORARILY RUN FASTER',0xffd166)}
    if(this.levelCode==='NS-1'){this.scienceZone(3900,700,'CRUSTQUAKE • LEDGES SPEED UP',0xffb678);this.scienceZone(7600,650,'NUCLEAR PASTA • LEDGES SPEED UP',0xff7bc7);for(const [x,y,w,label] of [[7150,370,76,'GNOCCHI'],[7670,390,130,'SPAGHETTI'],[8100,360,170,'LASAGNA']] as [number,number,number,string][]){const p=this.platform(x,y);p.setTexture(`pasta-${label.toLowerCase()}`).setDisplaySize(w,32).refreshBody();this.add.text(x,y-25,label,{fontFamily:'Arial, sans-serif',fontSize:'13px',fontStyle:'900',color:'#ffd166',stroke:'#07152f',strokeThickness:4}).setOrigin(.5).setDepth(4)}}
    if(this.levelCode==='NS-2'){for(const [x,w] of [[2700,600],[4800,700],[7500,650]]){this.scienceZone(x,w,'SUPERFLUID FLOW • AIRBORNE PUSH',0x5ce1e6,'flow')}}
  }
  updateScienceFeatures(time:number){
    const x=this.player.x,body=this.player.body as Phaser.Physics.Arcade.Body;body.setGravityY(0);
    if(this.levelCode==='EXO-1'){if(x>2415&&x<3065)body.setGravityY(90);if(x>5410&&x<6090&&!body.blocked.down)body.setAccelerationX(body.acceleration.x+90);if(x>7525&&x<8175&&!this.zoneVisited.has('assist')){this.zoneVisited.add('assist');this.speedUntil=time+5500;this.soundFeedback(760)}}
    if(this.levelCode==='NS-2'&&((x>2400&&x<3000)||(x>4450&&x<5150)||(x>7175&&x<7825))&&!body.blocked.down)body.setAccelerationX(body.acceleration.x+130);
    if(this.levelCode==='NS-1'){const inZone=(x>3550&&x<4250)||(x>7275&&x<7925);const hazardTime=this.hazardClock.elapsed(time);const cycle=hazardTime%8500;if(inZone&&cycle>5500&&cycle<6500&&!this.quakeWarned){this.quakeWarned=true;this.showMessage('CRUSTQUAKE WARNING',1400)}if(inZone&&cycle>=6500&&this.quakeWarned){this.quakeWarned=false;this.quakeUntil=hazardTime+1300;this.cameras.main.shake(500,.003);this.showMessage('CRUSTQUAKE',1100)}if(cycle<5500)this.quakeWarned=false}
  }
  starfieldBackground(){
    const far=this.add.container(0,0).setScrollFactor(.08);for(let i=0;i<220;i++)far.add(this.add.circle(Phaser.Math.Between(0,WORLD_WIDTH*.18+GAME_WIDTH),Phaser.Math.Between(20,610),Phaser.Math.Between(1,3),0xffffff,Phaser.Math.FloatBetween(.2,.8)));
    for(let i=0;i<25;i++){const x=Phaser.Math.Between(100,WORLD_WIDTH);const y=Phaser.Math.Between(70,430);const c=Phaser.Math.RND.pick([0x54d6ff,0xff7bc7,0xffd166,0x7d8cff]);this.add.circle(x,y,Phaser.Math.Between(16,48),c,.25).setScrollFactor(.25).setStrokeStyle(4,0xffffff,.1)}
    const sunA=this.add.circle(1030,150,84,0xffc247).setScrollFactor(.12).setStrokeStyle(18,0xff713f,.25);const sunB=this.add.circle(1190,245,52,0x74dcff).setScrollFactor(.12).setStrokeStyle(12,0xffffff,.18);this.tweens.add({targets:[sunA,sunB],alpha:{from:.75,to:1},duration:1200,yoyo:true,repeat:-1});
  }
  createBackground(){this.starfieldBackground();const zones:[[number,number,number,string,string],...Array<[number,number,number,string,string]>]=[[0,2300,0x814a37,'TERRESTRIAL','ROCKY WORLDS'],[2300,4600,0x67436f,'SUPER-EARTH','LARGER THAN EARTH'],[4600,6900,0x255a78,'NEPTUNE-LIKE','ICY GIANTS'],[6900,9200,0x6d5231,'GAS GIANT','DEEP ATMOSPHERES']];zones.forEach(([x0,x1,color,title,sub])=>{this.add.rectangle((x0+x1)/2,375,x1-x0,470,color,.13).setDepth(-1);this.regionSign(x0,title,sub)});[[1130,315,68,0xd56b45],[3450,300,94,0x9b6dc7],[5750,320,110,0x45a6c8],[8050,285,145,0xd39a4c]].forEach(([x,y,r,c])=>this.add.circle(x,y,r,c,.45).setStrokeStyle(8,0xffffff,.12).setDepth(0))}
  ground(x:number,y:number,w:number){
    const count=Math.ceil(w/64);
    for(let tile=0;tile<count;tile++){
      const edge=count===1?'both':tile===0?'left':tile===count-1?'right':'middle';
      this.platforms.create(x+tile*64+32,y,`floor-${biomeFor(this.levelCode)}-${edge}`).setDisplaySize(64,64).refreshBody();
    }
  }
  platform(x:number,y:number,move=0){
    const texture=`ledge-${biomeFor(this.levelCode)}`;
    if(!move){
      const platform=this.platforms.create(x,y,texture) as Phaser.Physics.Arcade.Image;
      platform.setSize(88,28).setOffset(4,5).refreshBody().setData('regularLedge',true);
      return platform;
    }
    const platform=this.physics.add.image(x,y,texture).setImmovable(true);
    const body=platform.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    body.setSize(88,28).setOffset(4,5);
    platform.setData('minX',x-move).setData('maxX',x+move);
    platform.setData('direction',this.layoutRandom()<.5?-1:1);
    platform.setVelocityX(70*platform.getData('direction'));
    this.moving.push(platform);
    return platform;
  }
  token(x:number,y:number){const t=this.tokens.create(x,y,'token') as Phaser.Physics.Arcade.Image;t.setData('baseY',y);t.setData('phase',Phaser.Math.FloatBetween(0,6.28));t.setData('artKey',t.texture.key);return t}
  powerup(x:number,y:number,key:string,type:string){const kind=powerKind(this.levelCode,type);const p=this.powerups.create(x,y,POWERUPS[kind]?.texture??key) as Phaser.Physics.Arcade.Image;p.setData('type',kind);return p}
  floatPowerup(power:Phaser.Physics.Arcade.Image,y:number){
    this.tweens.add({targets:power,y:y-10,duration:850,yoyo:true,repeat:-1,ease:'Sine.inOut'});
  }
  checkpointFlag(x:number,y:number,respawnY:number){
    this.add.image(x-15,y,'checkpoint-pole').setDepth(6);
    const banner=this.add.image(x+5,y+15,'checkpoint-banner').setDepth(6).setTint(0x5ce1e6);
    this.checkpointPoints.push({x,y,respawnY,banner});
  }
  antagonist(x:number,y:number,key:string,type:string,range=70){const a=this.antagonists.create(x,y,key) as Phaser.Physics.Arcade.Image;a.setData('type',type);a.setData('baseY',y);a.setData('phase',Phaser.Math.FloatBetween(0,6.28));a.setData('range',range);a.body?.setSize(52,40);this.tweens.add({targets:a,angle:key==='binaryEnemy'?360:8,duration:2600,yoyo:key!=='binaryEnemy',repeat:-1});return a}
  hitAntagonist(a:Phaser.Physics.Arcade.Image){if(this.paused||this.complete||this.time.now<this.portalGraceUntil)return;const body=this.player.body as Phaser.Physics.Arcade.Body;const enemy=a.body as Phaser.Physics.Arcade.Body;if(!canStomp(a.getData('motion') as EnemyMotion|undefined)){if(a.getData('motion')==='trap')this.slowUntil=this.hazardClock.elapsed(this.game.loop.time)+2200;this.hurt(a.x);return}if(body.velocity.y>120&&body.bottom<=enemy.top+26){a.disableBody(true,true);this.score+=200;scorePopup(this,a.x,a.y,200);this.player.setVelocityY(-440);this.jumpControl.afterBounce();this.soundFeedback(850);this.showMessage('HAZARD NEUTRALIZED   +200',1100);return}if(this.time.now-this.lastHurt<1500)return;this.score=Math.max(0,this.score-75);this.hurt(a.x)}
  buildLevel(){
    GROUND_SEGMENTS.forEach(([start,end])=>this.ground(start,610,end-start));
    [[430,525,0],[650,485,0],[860,445,120],[1080,500,0],[1420,430,0],[1740,350,160],[1980,500,0],[2350,420,110],[2750,510,0],[3150,410,160],[3570,320,0],[3820,500,0],[4300,430,65],[4580,330,0],[4990,480,120],[5450,390,0],[5850,500,130],[6270,405,0],[6660,330,150],[7120,480,0],[7520,390,0],[7910,300,180],[8260,470,0]].forEach(v=>this.platform(...v as [number,number,number]));
    [[430,475],[650,435],[860,390],[1210,540],[1490,375],[1740,300],[2170,540],[2420,365],[3150,350],[3570,270],[4030,540],[4300,375],[4660,280],[5080,425],[5780,540],[6270,350],[6660,275],[7040,540],[7520,335],[7910,245],[8500,540],[8790,540]].forEach(v=>this.token(...v as [number,number]));
    CHECKPOINT_XS.forEach(x=>this.checkpointFlag(x,540,500));
    this.powerup(4450,525,'boost','gravity');this.powerup(5960,525,'shield','shield');this.powerup(7720,525,'speed','speed');
    this.antagonist(1520,545,'crustEnemy','impact');this.antagonist(3340,545,'binaryEnemy','stellar-noise');this.antagonist(5660,545,'noiseEnemy','wind');this.antagonist(7850,545,'vortexEnemy','wind');
    this.scienceMilestones=[{x:800,key:'terrestrial'},{x:2600,key:'superEarth'},{x:4900,key:'neptunian'},{x:7200,key:'gasGiant'}];
    [3400,6150].forEach((x,i)=>this.createPulsar(x,i));
  }
  addNeutronEncounters(level:NeutronLevel,texture:string){
    const {emitters,beams}=NEUTRON_ENCOUNTERS[level];
    emitters.forEach(x=>this.antagonist(x,530,texture,'radiation').setData('fixedHazard',true));
    beams.forEach((beam,i)=>this.createPulsar(beam.x,i,beam));
  }

  createPulsar(x:number,index:number,pattern?:NeutronBeam){
    const star=this.add.image(x,190,'pulsar').setDepth(4);
    const beam=this.add.graphics({x,y:190}).setDepth(3);
    beam.setData('pattern',pattern);
    beam.setData('length',pattern?.length??730);
    this.hazards.push(beam);
    this.tweens.add({targets:star,angle:360,duration:2800+index*500,repeat:-1});
  }
  collect(t:Phaser.Physics.Arcade.Image){t.disableBody(true,true);if(t.getData('bonus')){const secret=this.secrets.find(s=>s.sample===t);secret?.marker.setText('DATA FOUND ✓');secret?.steps?.forEach(step=>step.setVisible(false));this.bonus++;this.score+=750;scorePopup(this,t.x,t.y,750);this.soundFeedback(880);this.showMessage('SECRET RESEARCH SAMPLE   +750',1500);return}
    this.collected++;
    const sampleType=t.getData('sampleType') as string|undefined;
    if(sampleType)this.sampleTypes.set(sampleType,(this.sampleTypes.get(sampleType)??0)+1);
    const reward=this.levelCode==='PER-1'&&this.time.now<this.evidenceUntil?500:250;if(reward===500)this.evidenceUntil=0;this.score+=reward;scorePopup(this,t.x,t.y,reward);this.soundFeedback(620);this.showMessage(`DATA COLLECTED  ${this.collected} / ${TOKEN_GOAL}   +${reward}`,900);if(this.collected===1&&this.levelCode==='EXO-1')this.showDiscovery('exoplanet')}
  collectPowerup(p:Phaser.Physics.Arcade.Image){const type=p.getData('type') as PowerKind;const info=POWERUPS[type];p.disableBody(true,true);this.score+=150;scorePopup(this,p.x,p.y,150);this.soundFeedback(760);if(type==='gravity'||type==='energy'||type==='spring'){this.activeJump=type;this.boostUntil=this.time.now+info.duration;if(type==='gravity')this.showDiscovery('gravity')}if(type==='shield'||type==='exciton'){this.activeShield=type;this.shieldUntil=this.time.now+info.duration}if(type==='speed'||type==='mobility'||type==='motion'){this.activeSpeed=type;this.speedUntil=this.time.now+info.duration}if(type==='evidence')this.evidenceUntil=this.time.now+info.duration;this.showMessage(`${info.name.toUpperCase()} — ${info.effect.toUpperCase()}  +150`,1800)}
  playHazardWarning(cue:Phaser.GameObjects.Graphics,audible:boolean,frequency:number){
    if(audible&&!cue.getData('warningAudible'))this.soundFeedback(frequency);
    if(audible!==cue.getData('warningAudible'))cue.setData('warningAudible',audible);
  }
  soundFeedback(freq:number){try{feedbackContext=feedbackContext??new AudioContext();const ac=feedbackContext;if(ac.state==='suspended')void ac.resume();const o=ac.createOscillator();const gain=ac.createGain();o.frequency.value=freq;o.connect(gain);gain.connect(ac.destination);gain.gain.setValueAtTime(.06,ac.currentTime);gain.gain.exponentialRampToValueAtTime(.001,ac.currentTime+.12);o.start();o.stop(ac.currentTime+.12)}catch{}}
  showMessage(text:string,ms=1200){this.message.setText(text).setAlpha(1);this.time.delayedCall(ms,()=>this.message.setAlpha(0))}
  showDiscovery(key: string) {
    if (this.complete || this.discoverySeen.has(key)) return;
    const discovery = DISCOVERIES[key] ?? RESEARCH_LESSONS[key];
    if (!discovery) return;
    this.discoverySeen.add(key);
    recordDiscovery(key);
    this.discoveryQueue.push(discovery);
    this.presentNextDiscovery();
  }

  presentNextDiscovery() {
    if (this.complete || this.discoveryTimer || this.paused) return;
    const discovery = this.discoveryQueue.shift();
    if (!discovery) return;
    const duration = animateDiscovery(discovery);
    this.discoveryTimer = window.setTimeout(() => {
      this.clearDiscovery();
      this.presentNextDiscovery();
    }, duration);
  }

  clearDiscovery() {
    window.clearTimeout(this.discoveryTimer);
    this.discoveryTimer = undefined;
    hideDiscovery();
  }
  setGameplayPaused(paused:boolean){
    this.paused=paused;
    if(paused){
      this.hazardClock.pause(this.game.loop.time);
      this.physics.pause();
    }else{
      this.hazardClock.resume(this.game.loop.time);
      this.physics.resume();
    }
  }

  togglePause(){
    if(this.complete||this.secretRoom||this.secretPortalDrop||this.stationOpen||(this as unknown as LearningScene).experimentOpen)return;
    this.setGameplayPaused(!this.paused);
    this.jumpControl.clearBuffer();
    this.keyboardJumpPressed=false;
    touchControls.show(true,this.paused);
    if(this.paused)this.showMessage('PAUSED — SELECT RESUME OR PRESS P',999999);
    else this.message.setAlpha(0);
  }
  returnToMenu(){this.scene.start('menu',{level:this.levelCode})}
  hurt(sourceX=this.player.x){
    if(this.paused||this.complete||this.time.now<this.portalGraceUntil||this.time.now-this.lastHurt<1500)return;
    this.lastHurt=this.time.now;
    if(this.time.now<this.shieldUntil){
      this.shieldUntil=0;
      this.cameras.main.flash(140,67,217,255);
      this.showMessage('SHIELD ABSORBED THE HIT!',1200);
      return;
    }
    this.health--;
    if(this.health===0){
      this.endFailedRun();
      return;
    }
    this.hurtPoseUntil=this.time.now+280;
    this.cameras.main.shake(180,.012);
    this.player.setTint(0xff6688);
    this.time.delayedCall(300,()=>this.player.clearTint());
    this.player.setVelocity(knockbackVelocity(this.player.x,sourceX,this.player.flipX),-300);
    this.showMessage(`CAREFUL!  ${this.health} HEARTS LEFT`,1100);
  }

  respawnFromGap(){
    if(this.complete)return;
    this.health--;
    this.score=Math.max(0,this.score-100);
    if(this.health===0){
      this.endFailedRun();
      return;
    }
    this.jumpControl.reset();
    this.player.setPosition(this.checkpoint.x,this.checkpoint.y).setVelocity(0);
    this.resetCameraAtCheckpoint();
    this.cameras.main.flash(180,92,225,230);
    this.showMessage('RETURNED TO LAST CHECKPOINT   −100',1400);
  }

  endFailedRun(){
    this.complete=true;
    this.physics.pause();
    this.clearDiscovery();
    this.jumpControl.reset();
    this.keyboardJumpPressed=false;
    touchControls.show(false);
    this.updatePlayHud(this.time.now);
    this.add.text(GAME_WIDTH/2,GAME_HEIGHT/2,'OUT OF HEARTS',{
      fontFamily:'system-ui, sans-serif',fontSize:'32px',fontStyle:'bold',
      color:'#ffe08f',backgroundColor:'#07152f',padding:{x:18,y:10},
    }).setOrigin(.5).setScrollFactor(0).setDepth(500);

    if(!this.reducedArtMotion.matches){
      this.time.delayedCall(360,()=>this.cameras.main.fadeOut(340,5,10,22));
    }
    this.time.delayedCall(760,()=>this.returnToMenu());
  }
  checkPortalEntry(){
    const {x,y}=this.exitPortal;
    // Require the avatar's center to enter the opening inside the portal frame.
    const inside=Math.abs(this.player.x-x)<25 && Math.abs(this.player.y-y)<41;
    const entered=inside&&!this.insideExitPortal;
    this.insideExitPortal=inside;
    if(entered)this.finish();
  }

  finish(){
    if(this.complete||this.paused)return;
    if(this.collected<TOKEN_GOAL){
      this.showMessage(`RESEARCH STATION NEEDS ${TOKEN_GOAL-this.collected} MORE DATA SAMPLES`,1800);
      return;
    }
    this.complete=true;
    this.clearDiscovery();
    touchControls.show(false);
    localStorage.setItem('physicsQuestRun:'+this.levelCode,String(this.layoutRun+1));
    this.physics.pause();
    const seconds=Math.max(1,Math.floor(this.hazardClock.elapsed(this.game.loop.time)/1000));
    const bonuses=missionBonuses(this.health,seconds);
    this.score+=bonuses.completion+bonuses.health+bonuses.time;
    saveLevelScore(localStorage,this.levelCode,{
      score:this.score,tokens:this.collected,seconds,date:new Date().toISOString(),level:this.levelCode,
    });
    const samples=[...this.sampleTypes].map(([type,count])=>`${count} ${type}${count===1?'':'s'}`).join('  •  ');
    const recap=this.stationResolved ? scienceChallenges[this.levelCode]?.recap : undefined;
    const summary=[
      `${this.levelCode}  •  ${formatTime(seconds)}  •  ${sampleSummary(this.collected,this.bonus)}`,
      samples,
      recap,
      this.secretRoomSolved ? `Secret room cleared  •  +${ROOM_REWARD} research points` : undefined,
    ].filter(Boolean).join('\n');
    const detail=`Final score ${this.score.toLocaleString()}\nHealth bonus ${bonuses.health.toLocaleString()}  •  Time bonus ${bonuses.time.toLocaleString()}`;
    showCard('Mission complete!', summary, detail, [
      { label: 'Play again', run: () => this.scene.restart() },
      { label: 'Main menu', run: () => this.returnToMenu() },
    ]);
    const returnWithKey = (event: KeyboardEvent) => {
      if (!event.repeat && !(event.target instanceof HTMLButtonElement)) this.returnToMenu();
    };
    this.input.keyboard?.on('keydown-ENTER', returnWithKey);
    this.input.keyboard?.on('keydown-SPACE', returnWithKey);
    this.input.gamepad?.once('down', () => this.returnToMenu());
  }
  update(time:number,delta=16.67){
    const pad=this.input.gamepad?.getPad(0);
    const padB=Boolean(pad?.B),freshB=padB&&!this.prevPadB;
    const padA=Boolean(pad?.A),freshA=padA&&!this.prevPadA;
    this.prevPadB=padB;
    this.prevPadA=padA;
    const padX=Boolean(pad?.X),freshX=padX&&!this.prevPadX;
    this.prevPadX=padX;
    if(this.secretRoom){
      if(freshB)this.leaveSecretRoom(false);
      else if(pad){
        const axis=pad.axes[0]?.getValue()??0;
        const vertical=pad.axes[1]?.getValue()??0;
        const direction=axis<-.5||vertical<-.5||pad.left||pad.up?-1:axis>.5||vertical>.5||pad.right||pad.down?1:0;
        if(direction&&direction!==this.secretRoom.direction)this.focusSecretAction(direction);
        this.secretRoom.direction=direction;
        if(freshA)(this.secretActions().find(action=>action===document.activeElement)??this.secretActions()[0])?.click();
      }
      return;
    }
    if(this.secretPortalDrop)return;
    if(this.stationOpen){
      if(freshB)this.closeScienceStation();
      else if(pad){
        const axis=pad.axes[0]?.getValue()??0;
        const direction=axis<-.5||pad.left?-1:axis>.5||pad.right?1:0;
        if(direction&&direction!==this.stationDirection)this.focusStationButton(this.stationSelection+direction);
        this.stationDirection=direction;
        if(freshA)this.stationButtons[this.stationSelection]?.click();
      }
      return;
    }
    if(freshB){this.returnToMenu();return}
    if(this.paused||this.complete||!this.player)return;this.presentNextDiscovery();const axis=pad?.axes[0]?.getValue()??0;const touchJump=touchControls.consume('jump');const touchScan=touchControls.consume('scan');const left=touchControls.isHeld('left')||this.cursors.left.isDown||this.keys.A.isDown||axis<-.25;const right=touchControls.isHeld('right')||this.cursors.right.isDown||this.keys.D.isDown||axis>.25;const jumpPressed=this.keyboardJumpPressed||freshA||touchJump;
    this.keyboardJumpPressed=false;
    const jumpHeld=this.cursors.up.isDown||this.cursors.space.isDown||this.keys.W.isDown||padA||touchControls.isHeld('jump');
    const canEnter=this.updateSecretHatch(time);
    if(Phaser.Input.Keyboard.JustDown(this.keys.E)||freshX||touchScan){
      if(canEnter){this.enterSecretRoom();return}
      this.scan(time);
    }
    const speedActive=time<this.speedUntil;this.player.setMaxVelocity(speedActive?410:PLAYER_SPEED,900);if(left){this.player.setAccelerationX(speedActive?-1750:-1300).setFlipX(true)}else if(right){this.player.setAccelerationX(speedActive?1750:1300).setFlipX(false)}else this.player.setAccelerationX(0);
    const body=this.player.body as Phaser.Physics.Arcade.Body;
    const boosted=time<this.boostUntil;
    const jump=this.jumpControl.step(time,body.blocked.down||body.touching.down,body.velocity.y,jumpPressed,jumpHeld,boosted);
    if(jump){
      this.player.setVelocityY(jump.velocity);
      // A release cuts the ascent without replaying the launch cue.
      if(jump.launched){
        const doubleJump=this.jumpControl.used===MAX_JUMPS;
        this.soundFeedback(doubleJump?650:boosted?520:420);
        if(doubleJump)this.showMessage('DOUBLE JUMP!',500);
      }
    }
    const hazardTime=this.hazardClock.elapsed(time);
    if(this.player.y>675){this.respawnFromGap();if(this.complete)return}this.updateScienceFeatures(time);if(hazardTime<this.slowUntil)this.player.setMaxVelocity(195,900);this.updateScanner(time);
    this.moving.forEach(p=>{const minX=p.getData('minX');const maxX=p.getData('maxX');let direction=p.getData('direction');if(p.x<=minX)direction=1;if(p.x>=maxX)direction=-1;p.setData('direction',direction);p.setVelocityX((65+Math.floor(p.x/2300)*8+(hazardTime<this.quakeUntil?25:0))*direction)});
    this.tokens.getChildren().forEach(o=>{const t=o as Phaser.Physics.Arcade.Image;if(!t.active)return;
      const phase=t.getData('phase') as number;
      t.y=t.getData('baseY')+Math.sin(time/350+phase)*7;
      const art=t.getData('artKey') as string;
      const glint=!this.reducedArtMotion.matches && (time+phase*200)%1750<155;
      const texture=glint?`${art}-glint`:art;
      if(t.texture.key!==texture)t.setTexture(texture);});
    this.antagonists.getChildren().forEach(o=>{const a=o as Phaser.Physics.Arcade.Image;if(a.active&&!a.getData('ray'))a.y=a.getData('baseY')+Math.sin(hazardTime/500+a.getData('phase'))*Math.min(22,a.getData('range'))});this.updateResearchHazards(time);
    this.updateCameraLookAhead(time,delta);
    this.updateAvatarArt(time);
    this.updateInteractions();
    if(this.paused||this.complete)return;
    this.updateBeams(time);
    this.updatePlayHud(time);
  }

  updateCameraLookAhead(time:number,delta:number){
    const body=this.player.body as Phaser.Physics.Arcade.Body;
    const velocity=body.velocity.x;
    const turning=Math.abs(velocity)>45 && Math.sign(velocity)!==this.cameraDirection;
    if(!turning)this.cameraTurnSince=undefined;
    else if(this.cameraTurnSince===undefined)this.cameraTurnSince=time;
    else if(time-this.cameraTurnSince>=125){
      this.cameraDirection=Math.sign(velocity);
      this.cameraTurnSince=undefined;
    }
    const camera=this.cameras.main;
    const target=this.cameraDirection>0?-205:155;
    camera.followOffset.x=Phaser.Math.Linear(camera.followOffset.x,target,1-Math.exp(-delta/260));
  }

  resetCameraAtCheckpoint(x=this.checkpoint.x){
    this.cameraDirection=1;
    this.cameraTurnSince=undefined;
    const camera=this.cameras.main;
    camera.followOffset.x=-205;
    camera.setScroll(Phaser.Math.Clamp(x-GAME_WIDTH/2+205,0,WORLD_WIDTH-GAME_WIDTH),0);
  }

  updateAvatarArt(time:number){
    const body=this.player.body as Phaser.Physics.Arcade.Body;
    let pose='';
    if(time<this.hurtPoseUntil)pose='hurt';
    else if(!body.blocked.down && !body.touching.down){
      pose=body.velocity.y<0?(this.jumpControl.used===MAX_JUMPS?'double':'rise'):'fall';
    }else if(Math.abs(body.velocity.x)>35){
      pose=`run${this.reducedArtMotion.matches?0:Math.floor(time/95)%4}`;
    }
    const texture=pose?`${this.avatarKey}-${pose}`:this.avatarKey;
    if(this.player.texture.key!==texture)this.player.setTexture(texture);
  }

  updatePlayHud(time:number){
    const elapsed=Math.floor(this.hazardClock.elapsed(time)/1000);
    this.hud.setText(`SCORE ${this.score.toLocaleString()}`);
    this.dataHud.setText(`${this.collected}/${TOKEN_GOAL}`);
    this.timeHud.setText(`${Math.floor(elapsed/60)}:${String(elapsed%60).padStart(2,'0')}`);
    if(this.drawnHealth!==this.health){
      drawHealth(this.healthIcons,this.health,MAX_HEALTH);
      this.drawnHealth=this.health;
    }
    const scanActive=time<this.scanUntil;
    this.timerMeters.clear();
    drawTimer(this.timerMeters,25,63,scanActive?(this.scanUntil-time)/6000:time<this.scanReady?(this.scanReady-time)/9000:1,scanActive?0x8deeff:0x5ce1e6);

    const jump=time<this.boostUntil;
    const shield=time<this.shieldUntil;
    const speed=time<this.speedUntil;
    const powers=[
      ...(jump?[{label:POWERUPS[this.activeJump].hud,fraction:(this.boostUntil-time)/POWERUPS[this.activeJump].duration,color:0xccadff}]:[]),
      ...(shield?[{label:POWERUPS[this.activeShield].hud,fraction:(this.shieldUntil-time)/POWERUPS[this.activeShield].duration,color:0x8deeff}]:[]),
      ...(speed?[{label:POWERUPS[this.activeSpeed].hud,fraction:(this.speedUntil-time)/POWERUPS[this.activeSpeed].duration,color:0xffd166}]:[]),
      ...(this.time.now<this.evidenceUntil?[{label:'2× EVIDENCE',fraction:(this.evidenceUntil-time)/POWERUPS.evidence.duration,color:0xb9f58e}]:[]),
    ];
    let left=24;
    this.powerLabels.forEach((label,i)=>{
      const power=powers[i];
      label.setVisible(Boolean(power));
      if(!power)return;
      label.setX(left).setText(power.label);
      drawTimer(this.timerMeters,left+3,125,power.fraction,power.color);
      left+=Math.max(66,label.width)+10;
    });

    const {x,y}=this.player;
    const cues=this.powerCues.clear();
    if(shield)cues.lineStyle(3,0x8deeff,.85).strokeEllipse(x,y,52,66);
    if(jump){
      cues.lineStyle(3,0xccadff,.95);
      cues.lineBetween(x-14,y+27,x-8,y+34).lineBetween(x-8,y+34,x-2,y+27);
      cues.lineBetween(x+2,y+27,x+8,y+34).lineBetween(x+8,y+34,x+14,y+27);
    }
    if(speed){
      const trail=this.player.flipX?1:-1;
      cues.fillStyle(0xffd166,.85).fillRect(x+trail*36-6,y-8,12,3).fillRect(x+trail*30-5,y+1,10,3);
    }
    if(this.time.now<this.evidenceUntil)cues.fillStyle(0xb9f58e).fillRect(x-3,y-40,6,6);
  }
  updateInteractions(){const x=this.player.x;this.checkpointPoints.forEach((point,i)=>{if(Math.abs(x-point.x)<45&&this.checkpoint.x!==point.x){this.checkpoint={x:point.x,y:point.respawnY};const first=!this.visitedCheckpoints.has(point.x);this.visitedCheckpoints.add(point.x);if(first){this.score+=500;point.banner.setTint(0xffd166);if(matchMedia('(prefers-reduced-motion: reduce)').matches)point.banner.setY(point.y-18);else this.tweens.add({targets:point.banner,y:point.y-18,duration:330,ease:'Cubic.Out'});scorePopup(this,point.x,point.y,500)}this.showMessage(first?'CHECKPOINT REACHED   +500':'CHECKPOINT REACHED',1200);this.soundFeedback(720);if(i===0&&this.levelCode==='EXO-1')this.showDiscovery('pulsar')}});this.scienceMilestones.forEach(m=>{if(x>m.x)this.showDiscovery(m.key)});this.checkPortalEntry();if(!this.complete)this.checkScienceStation()}
  createSecretHatch(){
    const site=secretRoomSites[this.levelCode];
    if(!site)return;
    const seam=this.add.graphics();
    seam.fillStyle(0x10182b,.85).fillRect(-22,-13,44,13);
    seam.lineStyle(2,site.accent,.28).lineBetween(-22,-13,22,-13);
    seam.fillStyle(0x8ca5bc,.42).fillRect(-5,-8,10,3);
    if(this.levelCode.startsWith('NS')){
      seam.lineStyle(3,0x142039,.72).lineBetween(-22,-2,-10,-14).lineBetween(-10,-14,4,-5).lineBetween(4,-5,25,-20);
    }else if(this.levelCode==='EXO-2'||this.levelCode==='CM-2'){
      seam.lineStyle(2,site.accent,.16).lineBetween(-56,-4,-34,-4).lineBetween(-34,-4,-22,-10);
    }else{
      seam.fillStyle(0x8ca5bc,.22);
      for(const x of [-17,-10,10,17])seam.fillRect(x,-10,2,5);
    }
    const beacon=this.add.rectangle(0,-16,10,3,site.accent).setVisible(false);
    this.secretHatch=this.add.container(site.entrance,ROOM_FLOOR_Y,[seam,beacon]).setDepth(4);
    this.secretHatchPrompt=this.add.text(site.entrance,ROOM_FLOOR_Y-84,'',{
      fontFamily:'system-ui, sans-serif',fontSize:'15px',fontStyle:'bold',color:'#ffe08f',
      backgroundColor:'#07152f',padding:{x:6,y:3},
    }).setOrigin(.5).setDepth(5).setVisible(false);
  }

  updateSecretHatch(time:number){
    const hatch=this.secretHatch;
    if(!hatch||this.secretRoomSolved)return false;
    const distance=Math.abs(this.player.x-hatch.x);
    const near=distance<=38&&Math.abs(this.player.y-ROOM_LAND_Y)<46;
    const revealed=time<this.scanUntil&&distance<240;
    hatch.getAt<Phaser.GameObjects.Rectangle>(1).setVisible(near||revealed);
    this.secretHatchPrompt?.setText(near?(isTouchLayout()?'Hidden hatch':'E / X  Enter'):'Hidden hatch')
      .setVisible(near||revealed);
    touchControls.setEnter(near);
    return near;
  }

  enterSecretRoom(){
    this.setGameplayPaused(true);
    this.jumpControl.reset();
    this.keyboardJumpPressed=false;
    touchControls.show(false);
    this.clearDiscovery();
    const puzzle=buildSecretPuzzle(this.levelCode,explanation=>{
      this.secretRoomSolved=true;
      this.score+=ROOM_REWARD;
      this.soundFeedback(850);
      setCardNote(explanation);
      const [leave,portal]=this.secretRoom!.actions;
      leave.hidden=true;
      portal.hidden=false;
      portal.focus({preventScroll:true});
    });
    const accent=secretRoomSites[this.levelCode]!.accent.toString(16).padStart(6,'0');
    puzzle.board.style.setProperty('--room-accent',`#${accent}`);
    const actions=showCard(puzzle.title,puzzle.prompt,'',[
      {label:'Leave room',run:()=>this.leaveSecretRoom(false)},
      {label:'Enter sky portal',run:()=>this.leaveSecretRoom(true)},
    ],puzzle.board);
    actions[1].hidden=true;
    this.secretRoom={board:puzzle.board,actions,enteredAt:this.time.now,direction:0};
    const card=puzzle.board.closest('#game-card');
    card?.addEventListener('keydown',this.secretRoomKeys);
    card?.classList.add('secret-room-open');
    (card as HTMLElement|null)?.style.setProperty('--room-accent',`#${accent}`);
  }

  secretRoomKeys=(event:Event)=>{
    const key=event as KeyboardEvent;
    if(!this.secretRoom)return;
    const directions:Record<string,number>={ArrowLeft:-1,ArrowUp:-1,ArrowDown:1,ArrowRight:1};
    const direction=key.key==='Tab'?(key.shiftKey?-1:1):directions[key.key];
    if(direction){
      key.preventDefault();
      this.focusSecretAction(direction);
    }else if(key.key==='Escape'){
      key.preventDefault();
      this.leaveSecretRoom(false);
    }else if(key.key==='Enter'&&!(key.target instanceof HTMLButtonElement)){
      key.preventDefault();
      this.secretActions()[0]?.focus();
    }
    key.stopPropagation();
  };

  secretActions(){
    const room=this.secretRoom;
    if(!room)return [];
    return [...room.board.querySelectorAll('button'),...room.actions].filter(control=>!control.hidden&&!control.disabled);
  }

  focusSecretAction(direction:number){
    const actions=this.secretActions();
    const current=actions.findIndex(action=>action===document.activeElement);
    const next=current===-1?(direction>0?0:actions.length-1):Phaser.Math.Wrap(current+direction,0,actions.length);
    actions[next]?.focus();
  }

  leaveSecretRoom(portal:boolean){
    const room=this.secretRoom;
    const site=secretRoomSites[this.levelCode];
    if(!room||!site)return;
    portal=portal||this.secretRoomSolved;
    room.board.closest('#game-card')?.removeEventListener('keydown',this.secretRoomKeys);
    this.secretRoom=undefined;
    hideCard();
    touchControls.setEnter(false);
    const body=this.player.body as Phaser.Physics.Arcade.Body;
    const completeReturn=()=>{
      const elapsed=this.time.now-room.enteredAt;
      for(const key of ['scanUntil','scanReady','boostUntil','shieldUntil','speedUntil','evidenceUntil'] as const){
        if(this[key]>room.enteredAt)this[key]+=elapsed;
      }
      this.secretPortalDrop=false;
      this.setGameplayPaused(false);
      touchControls.show(true);
    };
    if(!portal){
      body.reset(site.entrance-44,ROOM_LAND_Y);
      completeReturn();
      return;
    }

    this.secretPortalDrop=true;
    this.secretHatchPrompt?.setVisible(false);
    const portalArt=this.add.graphics({x:site.landing,y:ROOM_DROP_Y}).setDepth(7);
    portalArt.fillStyle(0x111930,.98).fillEllipse(0,0,100,34);
    portalArt.lineStyle(5,site.accent,.95).strokeEllipse(0,0,96,30);
    body.reset(site.landing,ROOM_DROP_Y);
    this.resetCameraAtCheckpoint(site.landing);
    const land=()=>{
      body.reset(site.landing,ROOM_LAND_Y);
      portalArt.destroy();
      this.portalGraceUntil=this.time.now+1100;
      completeReturn();
      this.showMessage('SECRET ROOM CLEARED   +750',1450);
    };
    if(this.reducedArtMotion.matches)land();
    else{
      const drop={y:ROOM_DROP_Y};
      this.tweens.add({
        targets:drop,y:ROOM_LAND_Y,duration:520,ease:'Quad.in',
        onUpdate:()=>body.reset(site.landing,drop.y),onComplete:land,
      });
    }
  }

  createScienceStation(){
    const challenge=scienceChallenges[this.levelCode];
    if(!challenge)return;
    const heights=this.levelCode==='EXO-2'?[210,540]:[540];
    this.stationMarkers=heights.map(y=>this.add.text(challenge.x,y,'OPTIONAL RESEARCH LAB',{
      fontFamily:'system-ui, sans-serif',fontSize:'17px',fontStyle:'bold',color:'#ffe08f',
      backgroundColor:'#07152f',padding:{x:8,y:4},
    }).setOrigin(.5).setDepth(5));
  }

  checkScienceStation(){
    const challenge=scienceChallenges[this.levelCode];
    if(!challenge||this.stationVisited||this.paused||Math.abs(this.player.x-challenge.x)>126)return;
    const body=this.player.body as Phaser.Physics.Arcade.Body;
    if(body.velocity.y<0||!(body.blocked.down||body.touching.down))return;
    this.stationVisited=true;
    this.stationOpen=true;
    this.setGameplayPaused(true);
    this.jumpControl.clearBuffer();
    this.keyboardJumpPressed=false;
    this.clearDiscovery();
    touchControls.show(false);
    this.stationVisual=challenge.visual();
    this.showScienceStation();
  }

  showScienceStation(hint=''){
    const challenge=scienceChallenges[this.levelCode];
    if(!challenge)return;
    const actions=challenge.options.map((label,index)=>({label,run:()=>{
      if(this.stationVisual?.classList.contains('carrier-comparison')&&!this.stationVisual.dataset.ready){
        setCardNote('Run the comparison first and watch where the carriers finish.');
        return;
      }
      if(index!==challenge.answer){
        this.showScienceStation(challenge.hint);
        return;
      }
      if(this.stationResolved)return;
      this.stationResolved=true;
      this.score+=SCIENCE_REWARD;
      this.showDiscovery(challenge.lesson);
      this.stationMarkers.forEach(mark=>mark.setText('RESEARCH COMPLETE').setColor('#abf5d5'));
      this.stationButtons=showCard('Evidence found',challenge.result,
        `+${SCIENCE_REWARD} research points`,[{label:'Continue',run:()=>this.closeScienceStation()}]);
      this.stationSelection=0;
    }}));
    const buttons=showCard(challenge.title,challenge.prompt,hint,
      [...actions,{label:'Skip lab',run:()=>this.closeScienceStation()}],this.stationVisual);
    const run=this.stationVisual?.querySelector('button');
    this.stationButtons=run?[run,...buttons]:buttons;
    this.stationSelection=0;
  }

  focusStationButton(index:number){
    this.stationSelection=Phaser.Math.Wrap(index,0,this.stationButtons.length);
    this.stationButtons[this.stationSelection]?.focus();
  }

  closeScienceStation(){
    this.stationOpen=false;
    this.stationButtons=[];
    this.stationVisual=undefined;
    if(!this.stationResolved)this.stationMarkers.forEach(mark=>mark.setVisible(false));
    hideCard();
    this.setGameplayPaused(false);
    touchControls.show(true);
  }

  updateBeams(time:number){
    const player=this.player.getBounds();
    const elapsed=this.hazardClock.elapsed(time);
    this.hazards.forEach((beam,i)=>{
      const pattern=beam.getData('pattern') as NeutronBeam|undefined;
      const cycle=(elapsed+i*2100)%6000;
      const {active,warning,angle}=pattern
        ?neutronSweep(elapsed,pattern,i%2===1)
        :{active:cycle>=4500,warning:cycle>3500&&cycle<4500,angle:(elapsed/22+i*130)%360};
      const length=beam.getData('length') as number;
      const halo=pulsarCone(0,0,length,angle,PULSAR_HALO_HALF_ANGLE);
      const core=pulsarCone(0,0,length,angle,PULSAR_CORE_HALF_ANGLE);
      beam.clear();
      beam.fillStyle(warning?0xffbd63:0x6f95e8,active?.17:warning?.23:.045)
        .fillTriangle(halo.x1,halo.y1,halo.x2,halo.y2,halo.x3,halo.y3);
      if(warning){
        beam.lineStyle(2,0xffd58a,.85).strokeTriangle(core.x1,core.y1,core.x2,core.y2,core.x3,core.y3);
      }
      this.playHazardWarning(beam,warning&&Math.abs(beam.x-this.player.x)<440,245);
      if(warning)drawWarning(beam,0,45);
      if(!active)return;
      beam.fillStyle(0x7df4ff,.69).fillTriangle(core.x1,core.y1,core.x2,core.y2,core.x3,core.y3);
      beam.lineStyle(2,0xe4ffff,.94).strokeTriangle(core.x1,core.y1,core.x2,core.y2,core.x3,core.y3);
      if(pattern&&CHECKPOINT_XS.some(x=>Math.abs(this.player.x-x)<100))return;
      const hit=pulsarCone(beam.x,beam.y,length,angle,PULSAR_CORE_HALF_ANGLE);
      const triangle=new Phaser.Geom.Triangle(hit.x1,hit.y1,hit.x2,hit.y2,hit.x3,hit.y3);
      if(Phaser.Geom.Intersects.RectangleToTriangle(player,triangle))this.hurt(beam.x);
    });
  }
}

class TransitScene extends LevelScene{
  levelCode='EXO-2';introDiscovery='exoplanet';missionLabel='TRANSIT LIGHT CURVE';transitMilestones=[false,false,false];evidence=0;
  constructor(){super('transit')}
  curveHud!:Phaser.GameObjects.Graphics;
  volleys:Array<{
    enemy:Phaser.Physics.Arcade.Image;
    graphics:Phaser.GameObjects.Graphics;
    seed:number;
    offset:number;
    cycle:number;
    angles:number[];
    distance:number;
  }>=[];
  create(){
    this.transitMilestones=[false,false,false];
    this.evidence=0;
    super.create();
    this.curveHud=this.add.graphics().setScrollFactor(0).setDepth(101);
    this.drawCurve();
    const enemies=this.antagonists.getChildren() as Phaser.Physics.Arcade.Image[];
    this.volleys=enemies.map((enemy,index)=>({
      enemy,graphics:this.add.graphics().setDepth(8),seed:layoutSeed(this.levelCode,this.layoutRun+index*991),
      offset:index*1350,cycle:-1,angles:[],distance:0,
    }));
    shell.classList.add('transit-monitor-visible');
    this.events.once(Phaser.Scenes.Events.SHUTDOWN,()=>shell.classList.remove('transit-monitor-visible'));
  }
  update(time:number,delta:number){
    super.update(time,delta);
    if(!this.paused&&!this.complete)this.updateVolleys(time);
  }
  updateVolleys(time:number){
    const elapsed=this.hazardClock.elapsed(time);
    const player=this.player.body as Phaser.Physics.Arcade.Body;
    const playerArea=new Phaser.Geom.Rectangle(
      player.left-TRANSIT_SHOT_RADIUS,player.top-TRANSIT_SHOT_RADIUS,
      player.width+2*TRANSIT_SHOT_RADIUS,player.height+2*TRANSIT_SHOT_RADIUS,
    );
    const nearCheckpoint=this.checkpointPoints.some(checkpoint=>
      Math.abs(checkpoint.x-this.player.x)<75&&Math.abs(checkpoint.respawnY-this.player.y)<65,
    );
    for(const volley of this.volleys){
      const {enemy,graphics}=volley;
      graphics.clear();
      if(!enemy.active)continue;
      const phase=transitVolleyPhase(elapsed,volley.offset);
      const x=enemy.x;
      // Anchor the projectiles to the launch point so they fly straight while the enemy bobs.
      const y=Number(enemy.getData('baseY'))-23;
      this.playHazardWarning(graphics,phase.warning&&Math.abs(x-this.player.x)<530,330);
      if(!phase.warning&&!phase.firing)continue;
      if(phase.cycle!==volley.cycle){
        volley.cycle=phase.cycle;
        volley.angles=transitShotAngles(volley.seed,phase.cycle);
        volley.distance=0;
      }
      if(phase.warning){
        drawWarning(graphics,x,y-20);
        graphics.fillStyle(0xffc470,.55);
        for(const angle of volley.angles){
          for(let distance=58;distance<=TRANSIT_SHOT_RANGE;distance+=30){
            const point=transitShotPoint(x,y,angle,distance);
            graphics.fillCircle(point.x,point.y,2.5);
          }
        }
        continue;
      }
      const distance=Math.min(TRANSIT_SHOT_RANGE,phase.flightTime*TRANSIT_SHOT_SPEED/1000);
      for(const angle of volley.angles){
        const point=transitShotPoint(x,y,angle,distance);
        const previous=transitShotPoint(x,y,angle,volley.distance);
        graphics.fillStyle(0x341930).fillCircle(point.x,point.y,TRANSIT_SHOT_RADIUS+3);
        graphics.fillStyle(0xff7796).fillCircle(point.x,point.y,TRANSIT_SHOT_RADIUS);
        graphics.fillStyle(0xffe8b7).fillCircle(point.x,point.y,4);
        if(!nearCheckpoint&&Phaser.Geom.Intersects.LineToRectangle(
          new Phaser.Geom.Line(previous.x,previous.y,point.x,point.y),playerArea,
        ))this.hurt(enemy.x);
      }
      volley.distance=distance;
    }
  }
  drawCurve(){const g=this.curveHud;g.clear();g.fillStyle(0x07152f,.9).fillRoundedRect(24,110,216,60,8);for(let i=0;i<3;i++){const x=35+i*65;g.lineStyle(3,this.transitMilestones[i]?0x5ce1e6:0x7695b5);g.beginPath().moveTo(x,126).lineTo(x+15,126).lineTo(x+22,152).lineTo(x+42,152).lineTo(x+50,126).lineTo(x+60,126).strokePath()}}
  createBackground(){this.starfieldBackground();const g=this.add.graphics().setDepth(1);g.lineStyle(8,0x5ce1e6,.38);const points=[[200,300],[1500,300],[1800,510],[2700,510],[3150,300],[4100,300],[4400,510],[5500,510],[5900,300],[6800,300],[7100,510],[8200,510],[8600,300],[9100,300]];g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.strokePath();[[2250,'TRANSIT 1'],[4950,'TRANSIT 2'],[7650,'TRANSIT 3']].forEach(([x,label])=>{const sx=x as number;this.add.circle(sx,330,330,0xffb13b,.34).setStrokeStyle(24,0xff6b35,.18).setDepth(.5);this.add.circle(sx-85,260,74,0x2a2444,.82).setDepth(.7);this.add.text(sx,165,label as string,{fontFamily:'Arial, sans-serif',fontSize:'30px',fontStyle:'900',color:'#ffd166',stroke:'#07152f',strokeThickness:8}).setOrigin(.5).setDepth(2)});[[700,'OUT OF TRANSIT: FULL STARLIGHT'],[3500,'OUT OF TRANSIT'],[6200,'OUT OF TRANSIT'],[8750,'OUT OF TRANSIT']].forEach(([x,label])=>this.add.text(x as number,230,label as string,{fontFamily:'Arial, sans-serif',fontSize:'18px',fontStyle:'900',color:'#8deeff',stroke:'#07152f',strokeThickness:6}).setOrigin(.5).setDepth(2))}
  addLandingMarkers(){
    const marks=this.add.graphics().setDepth(5);
    for(const [edge,landing] of [[1500,1800],[3900,4400],[6600,7100]]){
      const sign=this.add.text(edge+52,342,'LOWER ROUTE  ↘',{
        fontFamily:'system-ui, sans-serif',fontSize:'15px',fontStyle:'bold',color:'#ffe08f',
        backgroundColor:'#07152f',padding:{x:6,y:4},
      }).setDepth(5);
      sign.setOrigin(0,.5);
      for(const [color,width] of [[0x07152f,8],[0xffdd82,4]]){
        marks.lineStyle(width,color,1);
        marks.lineBetween(landing-32,487,landing-32,473)
          .lineBetween(landing-32,473,landing+32,473)
          .lineBetween(landing+32,473,landing+32,487);
      }
      marks.fillStyle(0x07152f).fillTriangle(landing-13,447,landing+13,447,landing,468);
      marks.fillStyle(0xffdd82).fillTriangle(landing-8,451,landing+8,451,landing,463);
    }
  }
  photonClimb(x:number){[500,440,380,320].forEach((y,i)=>{this.platform(x+i*105,y,0);for(let p=0;p<4;p++)this.add.circle(x+i*105,540-p*55,5,0xfff3a5,.7).setDepth(2)})}
  buildLevel(){GROUND_SEGMENTS.forEach(([start,end])=>this.ground(start,610,end-start));const upper=[[420,500],[620,430],[820,360],[1020,300],[1260,300],[1500,300],[3300,300],[3600,300],[3900,300],[6000,300],[6300,300],[6600,300],[8650,300],[8900,300]];const lower=[[1800,500],[2050,510],[2300,510],[2550,510],[2750,500],[4400,500],[4650,510],[4900,510],[5150,510],[5400,500],[7100,500],[7350,510],[7600,510],[7850,510],[8100,500]];upper.forEach(([x,y])=>{this.platform(x,y);this.token(x,y-55).setData('sampleType','full-starlight reading')});lower.forEach(([x,y])=>{this.platform(x,y);this.token(x,y-55).setData('sampleType','in-transit reading')});this.photonClimb(2850);this.photonClimb(5550);this.photonClimb(8250);this.addLandingMarkers();TRANSIT_CHECKPOINTS.forEach(([x,y,respawnY])=>this.checkpointFlag(x,y,respawnY));this.powerup(3650,245,'shield','shield');this.powerup(6350,245,'boost','gravity');this.powerup(7750,445,'speed','speed');this.antagonist(2580,535,'binaryEnemy','background-binary');this.antagonist(6040,535,'noiseEnemy','stellar-noise');this.antagonist(7920,535,'glitchEnemy','systematic-noise')}
  addEvidence(key:string,label:string){this.evidence++;this.drawCurve();this.showMessage(`OBSERVATION ${this.evidence}/3: ${label}`,1800);if(key!=='transitThree')this.showDiscovery(key)}
  updateInteractions(){super.updateInteractions();if(this.complete||this.paused)return;const x=this.player.x;if(x>1850&&x<2800&&this.player.y>365&&!this.transitMilestones[0]){this.transitMilestones[0]=true;this.addEvidence('transit','STARLIGHT DIP')}if(x>4500&&x<5550&&this.player.y>365&&!this.transitMilestones[1]){this.transitMilestones[1]=true;this.addEvidence('transitTwo','SECOND STARLIGHT DIP')}if(x>7200&&x<8250&&this.player.y>365&&!this.transitMilestones[2]){this.transitMilestones[2]=true;this.addEvidence('transitThree','THIRD STARLIGHT DIP')}}
}

class NeutronScene extends LevelScene{
  levelCode='NS-1';introDiscovery='crust';missionLabel='SURFACE & CRUST DESCENT';
  constructor(){super('neutron')}
  createBackground(){this.cameras.main.setBackgroundColor('#090818');const strata=this.add.graphics().setScrollFactor(.32).setDepth(1);
    for(let x=110;x<4100;x+=274){
      const y=270+Math.round(50*Math.sin(x/300));
      strata.fillStyle(0x29223e,.68).fillPoints([{x:x-55,y:y+29},{x:x-33,y:y+7},{x:x+14,y},{x:x+49,y:y+24},{x:x+39,y:y+34}],true);
      strata.lineStyle(3,0xa080ab,.2).lineBetween(x-34,y+16,x+31,y+11);
    }const zones:[[number,number,number,string,string],...Array<[number,number,number,string,string]>]=[[0,2100,0x364d73,'ATMOSPHERE','MAGNETIC FIELD + HOT PLASMA'],[2100,4400,0x5c6077,'OUTER CRUST','IRON-RICH NUCLEI + ELECTRONS'],[4400,7000,0x65415f,'INNER CRUST','NEUTRON DRIP'],[7000,9200,0x513246,'NUCLEAR PASTA','RODS, SLABS, AND TUBES']];zones.forEach(([x0,x1,color,title,sub])=>{this.add.rectangle((x0+x1)/2,GAME_HEIGHT/2,x1-x0,GAME_HEIGHT,color,.48).setDepth(0);this.regionSign(x0,title,sub)});for(let i=0;i<180;i++)this.add.circle(Phaser.Math.Between(0,WORLD_WIDTH),Phaser.Math.Between(230,560),Phaser.Math.Between(3,9),Phaser.Math.RND.pick([0xffffff,0x7ce9ff,0xff7bc7]),.32).setDepth(1)}
  token(x:number,y:number){const t=this.tokens.create(x,y,'sample') as Phaser.Physics.Arcade.Image;t.setData('baseY',y);t.setData('phase',Phaser.Math.FloatBetween(0,6.28));t.setData('artKey',t.texture.key);return t}
  buildLevel(){GROUND_SEGMENTS.forEach(([start,end])=>this.ground(start,610,end-start));const ledges=[[420,500,0],[760,440,0],[1120,375,90],[1650,455,0],[1900,350,120],[2280,500,0],[2680,405,100],[3100,330,0],[3500,470,130],[3950,380,0],[4380,500,0],[4800,420,120],[5250,340,0],[5870,465,90],[6150,370,0],[6600,500,130],[7050,420,0],[7500,330,100],[7990,460,0],[8400,370,130],[8750,500,0]];ledges.forEach(([x,y,m])=>{this.platform(x,y,m);this.token(x,y-55)});CHECKPOINT_XS.forEach(x=>this.checkpointFlag(x,540,500));this.powerup(3250,540,'shield','shield');this.powerup(6350,540,'speed','speed');this.powerup(8050,540,'boost','gravity');this.addNeutronEncounters('NS-1','crustEnemy')}
  createSecrets(){this.addPastaScannerRoute();super.createSecrets()}
  createScienceFeatures(){
    super.createScienceFeatures();
    this.backgroundSign(1260,272,'WARNING RING • CROSS AFTER THE FLASH');
    this.backgroundSign(2780,272,'PULSAR • AVOID THE BRIGHT CORE');
  }
  updateInteractions(){super.updateInteractions();const x=this.player.x;
    if(x>2600)this.showDiscovery('pulsar');if(x>2300)this.showDiscovery('crust');if(x>4550)this.showDiscovery('neutronDrip');if(x>7150)this.showDiscovery('nuclearPasta')}
}

class CoreScene extends LevelScene{
  levelCode='NS-2';introDiscovery='outerCore';missionLabel='NEUTRON STAR CORE DESCENT';
  constructor(){super('core')}
  createBackground(){this.cameras.main.setBackgroundColor('#050a18');const zones:[[number,number,number,string,string],...Array<[number,number,number,string,string]>]=[[0,2300,0x203d68,'OUTER CORE','SUPERFLUID NEUTRONS'],[2300,4600,0x1c4966,'QUANTIZED VORTICES','ROTATION IN A SUPERFLUID'],[4600,6900,0x3c285d,'INNER CORE','EXTREME-DENSITY MATTER'],[6900,9200,0x5a214e,'OPEN QUESTION','HYPERONS OR QUARKS?']];zones.forEach(([x0,x1,color,title,sub])=>{this.add.rectangle((x0+x1)/2,GAME_HEIGHT/2,x1-x0,GAME_HEIGHT,color,.7);this.regionSign(x0,title,sub)});for(let i=0;i<130;i++)this.add.circle(Phaser.Math.Between(0,WORLD_WIDTH),Phaser.Math.Between(240,570),Phaser.Math.Between(3,8),Phaser.Math.RND.pick([0x7ce9ff,0xff7bc7,0xffffff]),.35)}
  token(x:number,y:number){const t=this.tokens.create(x,y,'sample') as Phaser.Physics.Arcade.Image;t.setData('baseY',y);t.setData('phase',Phaser.Math.FloatBetween(0,6.28));t.setData('artKey',t.texture.key);return t}
  buildLevel(){GROUND_SEGMENTS.forEach(([start,end])=>this.ground(start,610,end-start));const ledges=[[420,500,0],[760,420,110],[1120,340,0],[1720,470,0],[1900,380,130],[2280,500,0],[2680,390,120],[3100,310,0],[3260,465,80],[3950,360,0],[4380,500,0],[4800,400,130],[5250,320,0],[5700,465,100],[6150,350,0],[6600,500,140],[7050,400,0],[7500,310,120],[7990,460,0],[8400,350,140],[8750,500,0]];ledges.forEach(([x,y,m])=>{this.platform(x,y,m);this.token(x,y-55)});CHECKPOINT_XS.forEach(x=>this.checkpointFlag(x,540,500));this.powerup(3250,540,'shield','shield');this.powerup(5850,540,'boost','gravity');this.powerup(8050,540,'speed','speed');this.addNeutronEncounters('NS-2','vortexEnemy')}
  updateInteractions(){super.updateInteractions();const x=this.player.x;if(x>2600)this.showDiscovery('pulsar');if(x>2500)this.showDiscovery('superfluid');if(x>4850)this.showDiscovery('innerCore');if(x>7200)this.showDiscovery('coreUncertainty')}
}

class ResearchScene extends LevelScene{
  zones:ResearchZone[]=[];palette=0x5ce1e6;variant=0;lab=false;
  createBackground(){
    this.cameras.main.setBackgroundColor(this.lab?'#11152d':'#071f25');
    const g=this.add.graphics().setDepth(0);for(const z of this.zones){g.fillStyle(z.color,.55).fillRect(z.start,0,z.end-z.start,GAME_HEIGHT);this.regionSign(z.start,z.title,z.subtitle);}
    if(this.lab){for(let x=0;x<WORLD_WIDTH;x+=95){g.lineStyle(1,0xa7bafa,.12).lineBetween(x,260,x,580)}for(let y=260;y<580;y+=55)g.lineStyle(1,0xa7bafa,.12).lineBetween(0,y,WORLD_WIDTH,y);for(let x=180;x<WORLD_WIDTH;x+=620){g.fillStyle(0xc2defa,.18).fillRoundedRect(x,300,170,88,9);g.lineStyle(3,0x8deeff,.38).lineBetween(x+15,370,x+155,320);g.fillStyle(0xffd166,.6).fillCircle(x+155,320,6)}}else{for(let x=80;x<WORLD_WIDTH;x+=145){const y=320+Math.sin(x/300)*75;for(let i=0;i<4;i++){const px=x+i*23,py=y+(i%2)*24;g.lineStyle(4,this.palette,.22).lineBetween(px,py,px+23,y+((i+1)%2)*24);g.fillStyle(this.palette,.32).fillCircle(px,py,10);g.lineStyle(2,0xffffff,.13).strokeCircle(px,py,10)}}}
  }
  token(x:number,y:number){const t=this.tokens.create(x,y,'sample') as Phaser.Physics.Arcade.Image;t.setTint(this.palette).setData('baseY',y).setData('phase',Phaser.Math.FloatBetween(0,6.28));t.setData('artKey',t.texture.key);return t}
  buildLevel(){
    GROUND_SEGMENTS.forEach(([a,b])=>this.ground(a,610,b-a));makeResearchLedges(this.variant).forEach(([x,y,m],i)=>{this.platform(x,y,m);const t=this.token(x,y-55);if(this.levelCode==='CM-2')t.setTint(i%2?0xff8bcf:0x7ce9ff);
      const zone=this.zones.find(zone=>x>=zone.start&&x<zone.end);
      if(this.levelCode==='CM-1'&&zone?.lesson==='packing')t.setData('sampleType','ordered-packing reading');
      if(this.levelCode==='CM-1'&&zone?.lesson==='disorder')t.setData('sampleType','disorder reading');
      if(this.levelCode==='CM-2'&&zone?.lesson==='hopping')t.setData('sampleType','hopping reading');
      if(this.levelCode==='CM-2'&&zone?.lesson==='disorder')t.setData('sampleType','charge-trap reading');});
    if(this.levelCode==='PER-1')this.token(5110,535);
    CHECKPOINT_XS.forEach(x=>this.checkpointFlag(x,540,500));this.powerup(1550,535,'shield','shield');this.powerup(4100,535,'boost','gravity');this.powerup(6000,535,'speed','speed');
    const type=this.levelCode==='CM-1'?'molecular-disorder':this.levelCode==='CM-2'?'charge-trap':this.levelCode==='PER-1'?'measurement-noise':'misconception';[1650,3300,5000,7850].forEach((x,i)=>this.antagonist(x,535,i%2?'noiseEnemy':'glitchEnemy',type,14));
    this.scienceMilestones=this.zones.slice(1).filter(z=>z.lesson).map(z=>({x:z.start+180,key:z.lesson}));this.add.text(9020,438,this.levelCode==='CM-2'?'ORGANIC SOLAR CELL':'RESEARCH STATION',{fontFamily:'Arial, sans-serif',fontSize:'16px',fontStyle:'900',color:'#ffd166',stroke:'#07152f',strokeThickness:5}).setOrigin(.5);
  }
}
class MolecularScene extends ResearchScene{
  levelCode='CM-1';introDiscovery='conjugation';missionLabel='MOLECULAR MATERIALS';variant=0;palette=0x7be4b1;
  zones=[{start:0,end:2300,title:'CONJUGATED CHAINS',subtitle:'ELECTRONIC STATES IN ORGANIC MOLECULES',color:0x173c39,lesson:'conjugation'},{start:2300,end:4600,title:'ORDERED PACKING',subtitle:'MOLECULAR ALIGNMENT • EASIER TRANSPORT',color:0x295c43,lesson:'packing'},{start:4600,end:6900,title:'DISORDERED PACKING',subtitle:'STRUCTURAL DEFECTS • LOWER MOBILITY',color:0x403956,lesson:'disorder'},{start:6900,end:9200,title:'MATERIAL DESIGN',subtitle:'CONNECT STRUCTURE TO PROPERTIES',color:0x225451,lesson:''}];
  constructor(){super('molecules')}
  createScienceFeatures(){this.scienceZone(3150,850,'HIGH MOBILITY • RUN FASTER',0x7be4b1);this.scienceZone(4900,700,'LOW MOBILITY • RUN SLOWER',0xff8bcf);this.scienceZone(7650,700,'ORDERED PATH • RUN FASTER',0x7be4b1)}
  updateScienceFeatures(time:number){super.updateScienceFeatures(time);const x=this.player.x;if(x>2725&&x<3575||x>7300&&x<8000)this.player.setMaxVelocity(time<this.speedUntil?410:340,900);if(x>4550&&x<5250)this.player.setMaxVelocity(time<this.speedUntil?410:250,900)}
}
class ChargeScene extends ResearchScene{
  levelCode='CM-2';introDiscovery='field';missionLabel='CHARGE TRANSPORT';variant=1;palette=0x73caff;
  zones=[{start:0,end:2300,title:'ELECTRIC FIELD',subtitle:'POSITIVE AND NEGATIVE CHARGE',color:0x183b59,lesson:'field'},{start:2300,end:4600,title:'HOPPING TRANSPORT',subtitle:'LOCALIZED ELECTRONIC STATES',color:0x26464d,lesson:'hopping'},{start:4600,end:6900,title:'CHARGE TRAPS',subtitle:'DISORDER CAN LOWER MOBILITY',color:0x493758,lesson:'disorder'},{start:6900,end:9200,title:'DONOR–ACCEPTOR',subtitle:'CHARGE SEPARATION AND COLLECTION',color:0x274e68,lesson:'interface'}];
  constructor(){super('charge')}
  createScienceFeatures(){this.scienceZone(1540,600,'ELECTRIC FIELD • PUSHES YOU RIGHT',0x7ce9ff,'field');this.scienceZone(3300,650,'ENERGY LEDGES • JUMP BETWEEN STATES',0xffd166);this.scienceZone(5050,650,'CHARGE TRAPS • RUN SLOWER',0xff8bcf);this.scienceZone(7750,700,'FIELD ASSIST • RUN FASTER',0x7ce9ff)}
  updateScienceFeatures(time:number){super.updateScienceFeatures(time);const x=this.player.x,b=this.player.body as Phaser.Physics.Arcade.Body;if((x>1240&&x<1840)||(x>7400&&x<8100)){this.player.setMaxVelocity(time<this.speedUntil?410:345,900);if(!b.blocked.down)b.setAccelerationX(b.acceleration.x+120)}if(x>4725&&x<5375)this.player.setMaxVelocity(time<this.speedUntil?410:245,900)}
}
class MotionScene extends ResearchScene{
  levelCode='PER-1';introDiscovery='motion';missionLabel='MOTION LABORATORY';variant=2;palette=0xffd166;lab=true;graph!:Phaser.GameObjects.Graphics;graphLabel!:Phaser.GameObjects.Text;history:number[]=[];nextSample=0;
  zones=[{start:0,end:2300,title:'POSITION & TIME',subtitle:'MEASURE WHERE YOU ARE',color:0x263450,lesson:'motion'},{start:2300,end:4600,title:'CONSTANT VELOCITY',subtitle:'EQUAL DISTANCES IN EQUAL TIMES',color:0x2f4761,lesson:''},{start:4600,end:6900,title:'ACCELERATION',subtitle:'VELOCITY CHANGES WITH TIME',color:0x4a385b,lesson:'acceleration'},{start:6900,end:9200,title:'PROJECTILE MOTION',subtitle:'JUMP AND STUDY THE TRAJECTORY',color:0x3c4c54,lesson:'projectile'}];
  constructor(){super('motion')}
  create(){this.history=[];this.nextSample=0;super.create();this.graph=this.add.graphics().setPosition(990,0).setScrollFactor(0).setDepth(101);this.graphLabel=this.add.text(1022,116,'POSITION vs TIME',{fontFamily:'Arial, sans-serif',fontSize:'13px',fontStyle:'900',color:'#d8f8ff'}).setScrollFactor(0).setDepth(102)}
  createScienceFeatures(){this.scienceZone(3150,800,'CONSTANT VELOCITY • STEADY LEDGES',0xffd166);this.scienceZone(5300,750,'ACCELERATION • LEDGES CHANGE SPEED',0xffd166);this.scienceZone(7650,750,'PROJECTILE MOTION • FOLLOW YOUR JUMP ARC',0x7ce9ff)}
  update(time:number,delta:number){super.update(time,delta);if(this.paused||this.complete||!this.graph||time<this.nextSample)return;this.nextSample=time+160;const b=this.player.body as Phaser.Physics.Arcade.Body;this.history.push(this.player.x);if(this.history.length>45)this.history.shift();const g=this.graph;g.clear();g.fillStyle(0x07152f,.9).fillRoundedRect(24,109,240,115,8);g.lineStyle(1,0x7695b5).lineBetween(39,204,251,204).lineBetween(39,204,39,144);const lo=Math.min(...this.history),hi=Math.max(lo+300,...this.history);g.lineStyle(2,0xffd166);g.beginPath();this.history.forEach((x,i)=>{const px=40+i*210/44,py=203-(x-lo)/(hi-lo)*58;if(i)g.lineTo(px,py);else g.moveTo(px,py)});g.strokePath();this.graphLabel.setText(`POSITION vs TIME  •  v = ${Math.round(b.velocity.x)} px/s`);for(const p of this.moving){if(p.x>4600&&p.x<6900)p.setVelocityX((70+45*(1+Math.sin(time/650)))*p.getData('direction'))}}
}
class LearningScene extends ResearchScene{
  levelCode='PER-2';introDiscovery='evidence';missionLabel='LEARNING THROUGH DISCOVERY';variant=3;palette=0xe6a5ff;lab=true;completedExperiments=new Set<number>();experimentPanel?:Phaser.GameObjects.Container;experimentOpen=false;experimentIndex=-1;pendingExperiment=-1;experimentPhase=0;choice=0;prevChoiceA=false;prevChoiceAxis=0;choiceButtons:HTMLButtonElement[]=[];
  zones=[{start:0,end:2300,title:'PREDICT',subtitle:'WHAT DO YOU THINK WILL HAPPEN?',color:0x443554,lesson:'evidence'},{start:2300,end:4600,title:'OBSERVE',subtitle:'TEST YOUR MODEL AGAINST EVIDENCE',color:0x34526a,lesson:''},{start:4600,end:6900,title:'EXPLAIN',subtitle:'CONNECT EVIDENCE TO PHYSICS',color:0x4d365d,lesson:''},{start:6900,end:9200,title:'REVISE & REFLECT',subtitle:'GOOD SCIENCE WELCOMES NEW EVIDENCE',color:0x334e58,lesson:''}];
  constructor(){super('discovery')}
  create(){this.completedExperiments.clear();this.experimentPanel=undefined;this.experimentOpen=false;this.experimentIndex=-1;this.pendingExperiment=-1;this.experimentPhase=0;super.create();this.input.keyboard?.on('keydown-ONE',()=>this.answer(0));this.input.keyboard?.on('keydown-TWO',()=>this.answer(1));this.input.keyboard?.on('keydown-LEFT',()=>this.selectAnswer(0));this.input.keyboard?.on('keydown-RIGHT',()=>this.selectAnswer(1));this.input.keyboard?.on('keydown-ENTER',(event:KeyboardEvent)=>{if(!event.repeat&&!(event.target instanceof HTMLButtonElement))this.answer(this.choice)})}
  createScienceFeatures(){EXPERIMENTS.forEach((e,i)=>{this.add.rectangle(e.x,490,120,110,0x253956,.9).setStrokeStyle(3,0xe6a5ff).setDepth(3);this.add.text(e.x,465,`LAB ${i+1}`,{fontFamily:'Arial, sans-serif',fontSize:'18px',fontStyle:'900',color:'#ffd166'}).setOrigin(.5).setDepth(4);this.add.text(e.x,500,'PREDICT & TEST',{fontFamily:'Arial, sans-serif',fontSize:'12px',color:'#fff'}).setOrigin(.5).setDepth(4)})}
  updateInteractions(){
    super.updateInteractions();
    if(this.complete||this.paused||this.experimentOpen)return;
    if(this.pendingExperiment<0){
      this.pendingExperiment=EXPERIMENTS.findIndex((experiment,index)=>
        !this.completedExperiments.has(index)&&Math.abs(this.player.x-experiment.x)<55,
      );
    }
    const body=this.player.body as Phaser.Physics.Arcade.Body;
    if(this.pendingExperiment<0||body.velocity.y<0||!(body.blocked.down||body.touching.down))return;
    this.experimentIndex=this.pendingExperiment;
    this.pendingExperiment=-1;
    this.experimentPhase=0;
    this.setGameplayPaused(true);
    this.jumpControl.clearBuffer();
    this.clearDiscovery();
    this.renderExperiment();
  }
  renderExperiment() {
    touchControls.show(false);
    this.experimentPanel?.destroy();
    this.experimentPanel = undefined;
    this.experimentOpen = true;
    const experiment = EXPERIMENTS[this.experimentIndex];
    const predict = this.experimentPhase === 0;
    const prompt = predict ? experiment.prediction : experiment.explanation;
    const options = predict ? experiment.options : experiment.explanations;
    this.choiceButtons = showCard(experiment.title, prompt, predict ? '' : experiment.observation, options.map((label, i) => ({ label, run: () => this.answer(i) })));
    this.selectAnswer(0);
  }
  selectAnswer(index: number) {
    if (!this.experimentOpen || this.experimentPhase === 2) return;
    this.choice = index;
    this.choiceButtons.forEach((button, i) => button.classList.toggle('selected', i === index));
  }
  answer(i:number){
    if(!this.experimentOpen || this.experimentPhase===2)return;
    const experiment=EXPERIMENTS[this.experimentIndex];
    if(this.experimentPhase===0){
      this.experimentPhase=2;
      hideCard();
      this.experimentPanel=showExperiment(this,this.experimentIndex,experiment.observation);
      this.time.delayedCall(3400,()=>{
        if(!this.experimentPanel)return;
        this.experimentPhase=1;
        this.renderExperiment();
      });
      return;
    }

    const correct=i===experiment.answer;
    this.completedExperiments.add(this.experimentIndex);
    hideCard();
    this.experimentOpen=false;
    touchControls.show(true);
    this.setGameplayPaused(false);
    if(correct){
      const reward=this.time.now<this.evidenceUntil?1000:500;
      this.evidenceUntil=0;
      this.score+=reward;
      scorePopup(this,this.player.x,this.player.y,reward);
      this.showMessage(`EVIDENCE-BASED EXPLANATION  +${reward}`,1600);
      this.soundFeedback(850);
    }else{
      this.showMessage(`CORRECT EXPLANATION: ${experiment.explanations[experiment.answer]}`,2500);
    }
  }
  update(time:number,delta:number){const pad=this.input.gamepad?.getPad(0);if(this.experimentOpen&&this.experimentPhase!==2){const axis=pad?.axes[0]?.getValue()??0;const direction=axis>.5||pad?.right?1:axis<-.5||pad?.left?-1:0;const a=Boolean(pad?.A);if(direction&&direction!==this.prevChoiceAxis)this.selectAnswer(direction>0?1:0);if(a&&!this.prevChoiceA)this.answer(this.choice);this.prevChoiceA=a;this.prevChoiceAxis=direction}super.update(time,delta)}
}
const config:Phaser.Types.Core.GameConfig={type:Phaser.AUTO,parent:'game',width:GAME_WIDTH,height:GAME_HEIGHT,backgroundColor:'#050a20',pixelArt:true,roundPixels:true,audio:{disableWebAudio:true},physics:{default:'arcade',arcade:{gravity:{x:0,y:1450},debug:false}},scale:{mode:Phaser.Scale.FIT,autoCenter:Phaser.Scale.CENTER_BOTH},scene:[BootScene,MenuScene,LevelScene,TransitScene,NeutronScene,CoreScene,MolecularScene,ChargeScene,MotionScene,LearningScene],input:{gamepad:true,windowEvents:false}};
const game = new Phaser.Game(config);
const playfield = document.querySelector<HTMLElement>('#game')!;
game.events.once(Phaser.Core.Events.READY, () => {
  const observer = new ResizeObserver(() => {
    if (game.scale.getParentBounds()) game.scale.refresh();
  });
  observer.observe(playfield);
  game.events.once(Phaser.Core.Events.DESTROY, () => observer.disconnect());
});
