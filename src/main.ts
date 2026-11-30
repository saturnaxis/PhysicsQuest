import { CAMERA_LOOK_AHEAD, cameraOffset, firstConnected, shiftDeadline, sampleProgress, movingLedgeSpeed, safeRespawnY, portraitURL, isPortraitTouch } from './playtestFixes';
import { store } from './safeStorage';
import Phaser from 'phaser';
import './style.css';
import { touchControls } from './touchControls';
import { activateCardSelection, hideCard, moveCardSelection, setCardNote, showCard } from './card';
import { animateDiscovery, hideDiscovery, openJournal, journal, recordDiscovery } from './discovery';
import { DiscoverySequence } from './discoveryTiming';
import { powerHudLayout, POWER_HUD_LABEL_Y, POWER_HUD_METER_Y, POWER_HUD_RIGHT } from './powerHudLayout';
import { AvatarDoubleTap } from './avatarDoubleTap';
import { toggleFullscreen } from './fullscreen';
import { showGameUpdates } from './gameUpdates';
import { showProgressReset } from './menuProgressReset';
import { currentGraphicsMode, showGraphicsMode } from './menuGraphicsMode';
import { useEnhancedBackground } from './graphicsMode';
import { drawEnhancedExoBackground, drawEnhancedTransitBackground, drawEnhancedTransitMarker, preloadExoArt } from './enhancedExoArt';
import { drawEnhancedResearchBackground, preloadResearchArt } from './enhancedResearchArt';
import { FOREGROUND_DIMENSIONS, enhancedForegroundKey, foregroundTexture } from './enhancedForeground';
import { clearLedgeLayout, type LedgeEnvelope } from './platformClearance';
import { EXO1_LEDGES, TRANSIT_UPPER, TRANSIT_LOWER, TRANSIT_CLIMBS, transitClimbLedges, NS1_LEDGES, NS2_LEDGES, PASTA_FEATURES, reservedScannerLedges } from './mainLedgeLayouts';
import { antagonistAngles, antagonistPattern, antagonistPhase, shotDistance, type ShotOrigin } from './antagonistProjectiles';
import { showFirstLaunchTip } from './menuWelcome';
import { drawWarning, drawZoneMarks, showExperiment, type ZoneMark } from './scienceVisuals';
import { BONUS_LEDGE_Y, findBonusLedgeX, PASTA_SCANNER_ROUTE } from './bonusPlatform';
import { HazardClock, knockbackVelocity } from './hazardTiming';
import { JumpControl } from './jumpControl';
import { AVATAR_ABILITIES, avatarUnlocked, playableAvatar, avatarSpeed, avatarHealth, avatarPowerMs, sampleInReach } from './avatarAbilities';
import { biomeFor, makeAvatarArt, makeEnemyArt, makeTerrainArt, makeCollectibleArt, makeLandmarkArt, makeMenuBadgeArt, drawMainParallax } from './gameArt';
import { formatTime, levelScores, missionBonuses, sampleSummary, saveLevelScore, SCIENCE_REWARD } from './scoring';
import { scienceChallenges } from './scienceChallenges';
import {
  TRANSIT_SHOT_RADIUS,
  transitShotPoint,
} from './transitVolley';
import { levelRoutes } from './levelRoutes';
import { SECRET_ROOM_SCENE, SecretRoomScene } from './secretRoomScene';
import { ROOM_DROP_Y, ROOM_FLOOR_Y, ROOM_LAND_Y, ROOM_REWARD, secretRoomSites } from './secretRoomSites';
import { drawHealth, drawTimer, scorePopup, pixelBurst, LandingDust, RETRO_FONT } from './playFeedback';
import { avatarTextureKey, ENHANCED_AVATAR_ASSETS } from './enhancedAvatars';

const shell = document.querySelector<HTMLElement>('#game-shell')!;
const openMenuDialog = () => document.querySelector<HTMLDialogElement>('.menu-dialog[open]');
const isTouchLayout = () => document.documentElement.classList.contains('touch-layout');
import {RESEARCH_LESSONS,makeResearchLedges,researchRouteLedges,EXPERIMENTS,type ResearchZone} from './researchData';
import {AVATARS,POWERUPS,powerDetails,powerKind,layoutSeed,seededRandom,protectedXs,spacedGroundX,variedPlatformX,type PowerKind} from './variety';
import {RAYS,RESEARCH_ENEMIES,rayPhase,emitterTiming,secretCollisionEnabled,canStomp,NEUTRON_ENCOUNTERS,neutronSweep,pulsarCone,PULSAR_HALO_HALF_ANGLE,PULSAR_CORE_HALF_ANGLE,type NeutronBeam,type NeutronLevel,type RayKind,type EnemyMotion} from './radiation';
import {RESEARCH_WORLDS,VOLUME_STEP,adjustVolume,DISCOVERIES,GAME_HEIGHT,GAME_WIDTH,MAX_HEALTH,MAX_JUMPS,WORLD_WIDTH,type Discovery} from './gameData';

const MUSIC_VOLUME_KEY='physicsQuestMusicVolumeV2';
const LAST_MUSIC_VOLUME_KEY='physicsQuestLastMusicVolume';
const DEFAULT_MUSIC_VOLUME=.1;
const AVATAR_KEY='physicsQuestAvatar';
const readAvatar=()=>AVATARS.findIndex(a=>a.key===playableAvatar(store.getItem(AVATAR_KEY),store));
const secretBadgeEarned=(level:string)=>store.getItem('physicsQuestSecret:'+level)==='1';
const runNumber=(level:string)=>Number(store.getItem('physicsQuestRun:'+level)??0)||0;
let feedbackContext:AudioContext|undefined;
const readMusicVolume=()=>Phaser.Math.Clamp(Number(store.getItem(MUSIC_VOLUME_KEY)??DEFAULT_MUSIC_VOLUME),0,1);
const saveMusicVolume=(volume:number)=>{const value=Phaser.Math.Clamp(volume,0,1);store.setItem(MUSIC_VOLUME_KEY,String(value));return value};
const tracks:Record<string,string>={menu:'mapping-the-zenith.mp3','EXO-1':'planet-x.mp3','EXO-2':'keplers-horizon.mp3','NS-1':'beneath-the-crust.mp3','NS-2':'under-the-stellar-current.mp3','CM-1':'conjugated-chains.mp3','CM-2':'electron-highway.mp3','PER-1':'laws-in-motion.mp3','PER-2':'eureka-loop.mp3'};
type EasterEgg={
  key:string;
  x:number;
  radius:number;
  discovered:boolean;
  activate?:(scene:LevelScene)=>void;
  update?:(scene:LevelScene,active:boolean,near:boolean,time:number)=>void;
};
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
  preload(){
    preloadExoArt(this);
    // Load both visual sets before the menu: toggling graphics is instantaneous.
    for(const asset of ENHANCED_AVATAR_ASSETS)this.load.image(asset.key, `${import.meta.env.BASE_URL}${asset.file}`);
  }
  create(){
    this.makeTextures();
    for(const asset of ENHANCED_AVATAR_ASSETS)if(this.textures.exists(asset.key))this.textures.get(asset.key).setFilter(Phaser.Textures.FilterMode.LINEAR);
    const lionKey = avatarTextureKey('lion', undefined, currentGraphicsMode(), key => this.textures.exists(key));
    const lion = this.textures.get(lionKey).getSourceImage();
    if (lion instanceof HTMLCanvasElement || lion instanceof HTMLImageElement) {
      const portrait = document.querySelector<HTMLImageElement>('#welcome-lion')!;
      portrait.src = portraitURL(lion);
      portrait.dataset.graphicsMode = lionKey.startsWith('hd-avatar-') ? 'enhanced' : 'classic';
      portrait.hidden = false;
    }
    this.scene.start('menu');
  }
  makeTextures(){
    const g=this.add.graphics();
    const texture=(key:string,w:number,h:number,draw:()=>void)=>{g.clear();draw();g.generateTexture(key,w,h)};
    texture('pixel',1,1,()=>g.fillStyle(0xffffff).fillRect(0,0,1,1));
    makeCollectibleArt(g,texture);
    makeAvatarArt(g,texture);
    makeTerrainArt(g,texture);
    makeEnemyArt(g,texture);
    makeLandmarkArt(g,texture);
    makeMenuBadgeArt(g,texture);
    g.destroy();
  }
}

const scoreLevels = RESEARCH_WORLDS.flatMap(world => world.levels.map(level => level.code));

class MenuScene extends Phaser.Scene{
  scoreBoard!: Phaser.GameObjects.Container;
  private menuStars: Array<{star:Phaser.GameObjects.Rectangle;speed:number}>=[];
  private avatarSprites: Phaser.GameObjects.Image[]=[];
  private avatarLocks: Phaser.GameObjects.Graphics[]=[];
  private avatarDoubleTap=new AvatarDoubleTap();
  private prevAvatarLB=false;
  private prevAvatarRB=false;
  private portraitFrames=new Map<string,string>();
  private profileDialog=document.querySelector<HTMLDialogElement>('#researcher-profile')!;
  private profileImage=document.querySelector<HTMLImageElement>('#researcher-portrait')!;
  private menuMotion=matchMedia('(prefers-reduced-motion: reduce)');
  scoreLevel = 0;
  showLegacyScores = false;
  avatar=readAvatar();avatarCards:Phaser.GameObjects.Rectangle[]=[];prevAvatarX=false;avatarLabel!:Phaser.GameObjects.Text;
  selection=0;world=0;levelCards:Phaser.GameObjects.Rectangle[]=[];levelScenes:string[]=[];worldTabs:Phaser.GameObjects.Rectangle[]=[];levelPanel!:Phaser.GameObjects.Container;prevMenuAxis=0;prevMenuY=0;prevMenuA=false;musicVolume=readMusicVolume();volumeLabel!:Phaser.GameObjects.Text;
  constructor(){super('menu')}
  create(data?: { level?: string }){
    this.showLegacyScores=false;
    this.avatarDoubleTap.reset();
    showGameUpdates(true);
    showProgressReset(true);
    showGraphicsMode(true);
    showFirstLaunchTip(true);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      showGameUpdates(false);
      showProgressReset(false);
      showGraphicsMode(false);
      showFirstLaunchTip(false);
    });
    this.musicVolume=readMusicVolume();playMusic('menu');this.events.once(Phaser.Scenes.Events.SHUTDOWN,stopMusic);
    this.cameras.main.setBackgroundColor('#06142f');
    this.menuStars=[];
    for(let i=0;i<110;i++){
      const size=i%4===0?4:2;
      const star=this.add.rectangle((i*137)%GAME_WIDTH,(i*73)%GAME_HEIGHT,size,size,i%3===0?0x8bc8ef:0xffffff,i%4===0?.85:.42).setDepth(-3);
      this.menuStars.push({star,speed:i%4===0?8:3});
    }
    const titleFrame=this.add.graphics().setDepth(-1);
    titleFrame.fillStyle(0x1c1731).fillRect(36,18,574,134).fillStyle(0x425779).fillRect(40,22,566,126).fillStyle(0x5ce1e6).fillRect(44,26,558,4).fillRect(44,30,4,110).fillStyle(0x101b35).fillRect(52,34,546,104).fillStyle(0x25364f).fillRect(52,134,546,4);
    this.add.text(64,35,'PHYSICS QUEST',{fontFamily:RETRO_FONT,fontSize:'26px',fontStyle:'bold',color:'#5ce1e6',stroke:'#1c1731',strokeThickness:3});
    this.add.text(62,65,'RESEARCH RUN',{fontFamily:RETRO_FONT,fontSize:'46px',fontStyle:'bold',color:'#fff1d6',stroke:'#1c1731',strokeThickness:4});
    this.add.text(64,119,'CHOOSE A RESEARCH AREA',{fontFamily:RETRO_FONT,fontSize:'18px',fontStyle:'bold',color:'#ffd166'});
    const journalButton = this.add.text(GAME_WIDTH - 24, 34, isTouchLayout()?'DISCOVERY\nJOURNAL':'DISCOVERY\nJOURNAL · J', {fontFamily:'Arial, sans-serif',fontSize:'16px',fontStyle:'bold',color:'#07152f',backgroundColor:'#ffd166',align:'center',padding:{x:10,y:6}}).setOrigin(1,0).setInteractive({useHandCursor:true});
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
    this.avatar=readAvatar();this.avatarCards=[];this.avatarSprites=[];this.avatarLocks=[];this.add.rectangle(970,495,480,178,0x081a35,.96).setStrokeStyle(3,0x5ce1e6);this.add.text(970,424,isTouchLayout()?'CHOOSE YOUR AVATAR':'CHOOSE YOUR AVATAR  •  C / LB / RB',{fontFamily:RETRO_FONT,fontSize:'18px',fontStyle:'900',color:'#ffd166'}).setOrigin(.5);AVATARS.forEach((a,i)=>{const x=800+i*113;const card=this.add.rectangle(x,498,103,108,0x17345c).setStrokeStyle(2,0x5ce1e6).setInteractive({useHandCursor:true});this.avatarCards.push(card);this.avatarSprites.push(this.add.image(x,482,avatarTextureKey(a.key, undefined, currentGraphicsMode(), key => this.textures.exists(key))).setScale(.95));this.avatarLocks.push(this.add.graphics({x:x+25,y:450}).fillStyle(0x1c1731).fillRect(0,0,20,20).fillStyle(0xffd166).fillRect(4,8,12,10).fillRect(6,2,8,2).fillRect(4,4,2,6).fillRect(14,4,2,6).fillStyle(0x1c1731).fillRect(9,11,2,4));this.add.text(x,527,a.name,{fontFamily:RETRO_FONT,fontSize:'12px',fontStyle:'900',color:'#fff',align:'center',wordWrap:{width:96}}).setOrigin(.5);card.on('pointerdown',(pointer:Phaser.Input.Pointer)=>this.tapAvatar(i,pointer))});this.avatarLabel=this.add.text(751,570,'',{fontFamily:RETRO_FONT,fontSize:'13px',color:'#b9d4ef'}).setOrigin(0,.5);
    this.add.text(1190,570,isTouchLayout()?'Double-tap for profile':'E / pad X: profile',{fontFamily:RETRO_FONT,fontSize:'12px',color:'#9fbcdb'}).setOrigin(1,.5);
    this.selectAvatar(this.avatar,true);this.input.keyboard?.on('keydown-C',()=>this.selectAvatar(this.avatar+1));this.input.keyboard?.on('keydown-E',(event:KeyboardEvent)=>{if(!event.repeat)this.openResearcherProfile()});
    const profileKey=(event:KeyboardEvent)=>{if(this.profileDialog.open&&!event.repeat&&['e','escape'].includes(event.key.toLowerCase())){event.preventDefault();event.stopImmediatePropagation();this.profileDialog.close()}};
    const restoreKeyboard=()=>{if(this.input.keyboard)this.input.keyboard.enabled=true};
    window.addEventListener('keydown',profileKey,true);this.profileDialog.addEventListener('close',restoreKeyboard);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN,()=>{window.removeEventListener('keydown',profileKey,true);this.profileDialog.removeEventListener('close',restoreKeyboard);if(this.profileDialog.open)this.profileDialog.close();restoreKeyboard()});
    const movementHints=isTouchLayout()
      ? ['Move: ◀ / ▶     Jump: tap to hop, hold for height', 'Tap Jump again in midair to double jump     Scan / Pause']
      : ['Move: A / D, ← / →, or stick     Jump: Space, ↑, or gamepad A',
        'Tap for a hop, hold for height     Press again in midair to double jump',
        'Scan: E / pad X     Pause: P     Menu: arrows + Enter     Scores: H / L'];
    this.add.text(62,603,movementHints,{
      fontFamily:'Arial, sans-serif',fontSize:isTouchLayout()?'18px':'16px',
      color:'#c8dcf2',lineSpacing:5,wordWrap:{width:480},
    });
    // Stack the badge legend below the right-hand level cards, clear of control hints.
    const badgeLegendStyle={fontFamily:'Arial, sans-serif',fontSize:'15px',color:'#c8dcf2'};
    this.add.image(558,613,'menu-star');
    this.add.text(576,613,'Level completed',badgeLegendStyle).setOrigin(0,.5);
    this.add.image(558,638,'menu-secret');
    this.add.text(576,638,'Secret room solved',badgeLegendStyle).setOrigin(0,.5);
    this.add.text(795,672,'MUSIC',{fontFamily:'Arial, sans-serif',fontSize:'15px',fontStyle:'900',color:'#b9efff'}).setOrigin(0,.5);const down=this.add.text(900,672,'−',{fontFamily:'Arial, sans-serif',fontSize:'22px',fontStyle:'900',color:'#07152f',backgroundColor:'#5ce1e6',padding:{x:12,y:3}}).setOrigin(.5).setInteractive({useHandCursor:true});this.volumeLabel=this.add.text(955,672,'',{fontFamily:'Arial, sans-serif',fontSize:'17px',fontStyle:'900',color:'#fff'}).setOrigin(.5);const up=this.add.text(1010,672,'+',{fontFamily:'Arial, sans-serif',fontSize:'22px',fontStyle:'900',color:'#07152f',backgroundColor:'#5ce1e6',padding:{x:11,y:3}}).setOrigin(.5).setInteractive({useHandCursor:true});const mute=this.add.text(1090,672,'MUTE',{fontFamily:'Arial, sans-serif',fontSize:'14px',fontStyle:'900',color:'#07152f',backgroundColor:'#ffd166',padding:{x:12,y:7}}).setOrigin(.5).setInteractive({useHandCursor:true});if(!isTouchLayout())this.add.text(1260,672,'[ / ] / M',{fontFamily:'Arial, sans-serif',fontSize:'13px',color:'#9fbcdb'}).setOrigin(1,.5);down.on('pointerdown',()=>this.changeVolume(-VOLUME_STEP));up.on('pointerdown',()=>this.changeVolume(VOLUME_STEP));mute.on('pointerdown',()=>this.toggleMute());this.input.keyboard?.on('keydown-OPEN_BRACKET',()=>this.changeVolume(-VOLUME_STEP));this.input.keyboard?.on('keydown-CLOSED_BRACKET',()=>this.changeVolume(VOLUME_STEP));this.input.keyboard?.on('keydown-M',()=>this.toggleMute());this.updateVolumeLabel();
    this.input.keyboard?.on('keydown-UP',()=>{if(!openMenuDialog()&&!journal.open)this.selectWorld(this.world-1)});this.input.keyboard?.on('keydown-DOWN',()=>{if(!openMenuDialog()&&!journal.open)this.selectWorld(this.world+1)});this.input.keyboard?.on('keydown-LEFT',()=>{if(!openMenuDialog()&&!journal.open)this.selectLevel(this.selection-1)});this.input.keyboard?.on('keydown-RIGHT',()=>{if(!openMenuDialog()&&!journal.open)this.selectLevel(this.selection+1)});this.input.keyboard?.on('keydown-ENTER',()=>this.launch());this.input.keyboard?.on('keydown-SPACE',()=>this.launch());['ONE','TWO','THREE','FOUR'].forEach((key,i)=>this.input.keyboard?.on('keydown-'+key,()=>{if(i<this.levelScenes.length)this.launch(i)}));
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
    const entries=levelScores(store,level,this.showLegacyScores);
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

  selectWorld(index:number){this.world=Phaser.Math.Wrap(index,0,RESEARCH_WORLDS.length);const w=RESEARCH_WORLDS[this.world];this.worldTabs.forEach((t,i)=>t.setStrokeStyle(i===this.world?5:2,i===this.world?0xffd166:0x5ce1e6));this.levelPanel.removeAll(true);this.levelCards=[];this.levelScenes=w.levels.map(l=>l.scene);w.levels.forEach((l,i)=>{const x=220+(i%2)*325,y=328+Math.floor(i/2)*156;const card=this.add.rectangle(x,y,310,138,w.color,.9).setStrokeStyle(3,0x5ce1e6).setInteractive({useHandCursor:true});this.levelCards.push(card);const label=this.add.text(x-140,y-49,l.code+'  •  '+(i+1),{fontFamily:'Arial, sans-serif',fontSize:'14px',fontStyle:'900',color:'#5ce1e6'});const title=this.add.text(x-140,y-20,l.title,{fontFamily:'Arial, sans-serif',fontSize:'21px',fontStyle:'bold',color:'#fff',wordWrap:{width:280},lineSpacing:-2});const desc=this.add.text(x-140,y+56,`${levelRoutes[l.code].identity} · ${levelRoutes[l.code].sampleGoal} samples`,{fontFamily:'Arial, sans-serif',fontSize:'14px',color:'#d8f8ff',wordWrap:{width:280}}).setOrigin(0,1);this.levelPanel.add([card,label,title,desc]);if(runNumber(l.code)>0)this.levelPanel.add(this.add.image(x+102,y-48,'menu-star'));if(secretBadgeEarned(l.code))this.levelPanel.add(this.add.image(x+130,y-48,'menu-secret'));card.on('pointerover',()=>this.selectLevel(i));card.on('pointerdown',()=>this.launch(i))});this.selectLevel(0)}
  tapAvatar(index:number,pointer:Phaser.Input.Pointer){
    if(openMenuDialog()||journal.open){this.avatarDoubleTap.reset();return}
    this.selectAvatar(index);
    if(this.avatarDoubleTap.tap(index,performance.now(),pointer.wasTouch))this.openResearcherProfile();
  }
  selectAvatar(index:number,initializing=false){
    if(!initializing&&(openMenuDialog()||journal.open))return;
    const next=Phaser.Math.Wrap(index,0,AVATARS.length);
    if(next!==this.avatar)this.avatarDoubleTap.reset();
    this.avatar=next;
    const key=AVATARS[this.avatar].key, available=avatarUnlocked(key,store);
    if(available)store.setItem(AVATAR_KEY,key);
    this.avatarCards.forEach((c,i)=>{const unlocked=avatarUnlocked(AVATARS[i].key,store);c.setStrokeStyle(i===this.avatar?4:2,i===this.avatar?0xffd166:0x5ce1e6);this.avatarSprites[i].setAlpha(unlocked?1:.5);this.avatarLocks[i].setVisible(!unlocked)});
    this.avatarLabel?.setText(available?`${AVATARS[this.avatar].name} selected`:`Locked · complete ${AVATAR_ABILITIES[key].unlock.join(' + ')}`);
  }
  openResearcherProfile(){
    this.avatarDoubleTap.reset();
    if(openMenuDialog()||journal.open)return;
    const avatar=AVATARS[this.avatar], a=AVATAR_ABILITIES[avatar.key], unlocked=avatarUnlocked(avatar.key,store);
    document.querySelector('#researcher-name')!.textContent=avatar.name;
    document.querySelector('#researcher-role')!.textContent=a.role;
    document.querySelector('#researcher-status')!.textContent=unlocked?'Unlocked · ready to play':`Locked · complete ${a.unlock.join(' and ')}`;
    const list=document.querySelector('#researcher-abilities')!;list.replaceChildren(...a.descriptions.map(value=>{const item=document.createElement('li');item.textContent=value;return item}));
    const stats=document.querySelector('#researcher-stats')!;stats.replaceChildren(...['Mobility','Defense','Scanner','Power-ups'].map((name,i)=>{const row=document.createElement('div');const label=document.createElement('span');label.textContent=name;const meter=document.createElement('meter');meter.min=0;meter.max=5;meter.value=a.stats[i];meter.setAttribute('aria-label',name);row.append(label,meter);return row}));
    this.updateProfilePortrait(0);this.profileDialog.showModal();if(this.input.keyboard)this.input.keyboard.enabled=false;
  }
  updateProfilePortrait(time:number){
    const key=AVATARS[this.avatar].key;
    const pose=this.menuMotion.matches?undefined:`run${Math.floor(time/120)%4}`;
    const frame=avatarTextureKey(key, pose, currentGraphicsMode(), texture => this.textures.exists(texture));
    let url=this.portraitFrames.get(frame);
    if(!url){const source=this.textures.get(frame).getSourceImage();if(source instanceof HTMLCanvasElement||source instanceof HTMLImageElement){url=portraitURL(source);this.portraitFrames.set(frame,url)}}
    this.profileImage.dataset.graphicsMode=frame.startsWith('hd-avatar-')?'enhanced':'classic';
    if(url&&this.profileImage.getAttribute('src')!==url)this.profileImage.src=url;
  }
  selectLevel(index:number){
    const next=Phaser.Math.Wrap(index,0,this.levelCards.length);
    this.selection=next;
    this.levelCards.forEach((card,i)=>card.setStrokeStyle(i===next?6:3,i===next?0xffd166:0x5ce1e6));
    const level=scoreLevels.indexOf(RESEARCH_WORLDS[this.world].levels[next].code);
    if(this.scoreLevel===level&&this.scoreBoard.length)return;
    this.scoreLevel=level;
    this.drawScoreBoard();
  }
  launch(index=this.selection){if(openMenuDialog()||journal.open)return;if(!avatarUnlocked(AVATARS[this.avatar].key,store)){this.avatarLabel.setText('Locked · choose an available avatar');return}const key=this.levelScenes[index];if(key)this.scene.start(key)}
  toggleMute(){this.setVolume(this.musicVolume>0?0:Number(store.getItem(LAST_MUSIC_VOLUME_KEY))||DEFAULT_MUSIC_VOLUME)}
  setVolume(volume:number){if(openMenuDialog()||journal.open)return;if(this.musicVolume>0&&volume===0)store.setItem(LAST_MUSIC_VOLUME_KEY,String(this.musicVolume));this.musicVolume=saveMusicVolume(volume);if(this.musicVolume>0)store.setItem(LAST_MUSIC_VOLUME_KEY,String(this.musicVolume));setMusicVolume(this.musicVolume);resumeMusic();this.updateVolumeLabel()}
  changeVolume(delta:number){this.setVolume(adjustVolume(this.musicVolume,delta))}
  updateVolumeLabel(){this.volumeLabel?.setText(`${Math.round(this.musicVolume*100)}%`)}
  update(time:number,delta:number){
    if(!this.menuMotion.matches){for(const {star,speed} of this.menuStars){star.x-=speed*Math.min(delta,50)/1000;if(star.x< -4)star.x+=GAME_WIDTH+8;}}
    this.avatarSprites.forEach((sprite,i)=>{const key=AVATARS[i].key;const pose=i===this.avatar&&!this.menuMotion.matches?`run${Math.floor(time/120)%4}`:undefined;const frame=avatarTextureKey(key, pose, currentGraphicsMode(), k => this.textures.exists(k));if(sprite.texture.key!==frame){sprite.setTexture(frame);if(frame.startsWith('hd-avatar-'))this.textures.get(frame).setFilter(Phaser.Textures.FilterMode.LINEAR);}});
    const pad=firstConnected(this.input.gamepad?.gamepads), x=Boolean(pad?.X), lb=Boolean(pad?.L1), rb=Boolean(pad?.R1), a=Boolean(pad?.A);
    const scanPressed=x&&!this.prevAvatarX, previous=lb&&!this.prevAvatarLB, next=rb&&!this.prevAvatarRB, launchPressed=a&&!this.prevMenuA;
    this.prevAvatarX=x;this.prevAvatarLB=lb;this.prevAvatarRB=rb;this.prevMenuA=a;
    if(journal.open){if(pad?.B)journal.close();return}
    const modal=openMenuDialog();if(modal){if(modal===this.profileDialog)this.updateProfilePortrait(time);if(pad?.B||(modal===this.profileDialog&&scanPressed)||(modal.id==='first-launch-tip'&&launchPressed))modal.close();return}
    if(!pad)return;
    const axis=pad.axes[0]?.getValue()??0,dy=pad.axes[1]?.getValue()??0;
    const direction=axis>.5||pad.right?1:axis<-.5||pad.left?-1:0,vertical=dy>.65||pad.down?1:dy<-.65||pad.up?-1:0;
    if(vertical&&vertical!==this.prevMenuY)this.selectWorld(this.world+vertical);if(direction&&direction!==this.prevMenuAxis)this.selectLevel(this.selection+direction);
    this.prevMenuAxis=direction;this.prevMenuY=vertical;
    if(previous||next)this.selectAvatar(this.avatar+(next?1:-1));if(scanPressed){this.openResearcherProfile();return}if(launchPressed)this.launch();}
}

class LevelScene extends Phaser.Scene{
  private discoverySequence = new DiscoverySequence<Discovery>();
  sampleTypes = new Map<string,number>();
  stationVisited = false;
  secretHatch?: Phaser.GameObjects.Container;
  secretHatchPrompt?: Phaser.GameObjects.Text;
  secretRoom?: {enteredAt:number};
  secretRoomSolved = false;
  secretPortalDrop = false;
  portalGraceUntil = 0;
  get route(){return levelRoutes[this.levelCode]}
  get trapReleaseActive(){return this.levelCode==='CM-2'&&this.speedUntil>this.time.now}
  stationOpen = false;
  stationResolved = false;
  stationDirection = 0;
  stationMarkers: Phaser.GameObjects.Text[] = [];
  stationVisual?: HTMLElement;
  discoveryTimer?: number;
  private messageTimer?: Phaser.Time.TimerEvent;
  private pausedAt?: number;
  private orientationPaused=false;
  private manualPaused=false;
  private orientationFrozen=false;
  private inputKind:'keyboard'|'gamepad'|'touch'='keyboard';
  private resultDirection=0;
  evidenceArmed=false;
  private aboveScreenMarker!: Phaser.GameObjects.Graphics;
  researchHazards:Array<{sprite:Phaser.Physics.Arcade.Image;kind:RayKind;motion:EnemyMotion;name:string;x:number;y:number;phaseOffset:number;gfx:Phaser.GameObjects.Graphics;label:Phaser.GameObjects.Text;pedestal:Phaser.GameObjects.Rectangle|Phaser.GameObjects.Image}>=[];slowUntil=0;
  private volleys:Array<{enemy:Phaser.Physics.Arcade.Image; graphics:Phaser.GameObjects.Graphics; seed:number; offset:number; cycle:number; angles:number[]; distance:number; origin?:ShotOrigin; kind?:RayKind; index:number}>=[];
  readonly hazardClock=new HazardClock();
  cameraDirection=1;
  cameraTurnSince:number|undefined;
  exitPortal!: Phaser.GameObjects.Image;
  insideExitPortal=false;
  avatarKey: typeof AVATARS[number]['key'] = 'cub';
  abilities=AVATAR_ABILITIES.cub;
  hurtPoseUntil = 0;
  private landingDust = new LandingDust();
  reducedArtMotion = matchMedia('(prefers-reduced-motion: reduce)');
  layoutRun=0;layoutRandom=seededRandom(0);evidenceUntil=0;activeJump:PowerKind='gravity';activeShield:PowerKind='shield';activeSpeed:PowerKind='speed';
  secrets:Array<{x:number;y:number;sample:Phaser.Physics.Arcade.Image;marker:Phaser.GameObjects.Text;ledge:Phaser.Physics.Arcade.Image;revealed:boolean;route?:Phaser.Physics.Arcade.Image[];beacon?:Phaser.GameObjects.Graphics;steps?:Phaser.GameObjects.Text[]}>=[];
  easterEggs:EasterEgg[]=[];
  scanReady=0;scanUntil=0;bonus=0;prevPadX=false;scannerHud!:Phaser.GameObjects.Text;scanRing!:Phaser.GameObjects.Arc;visitedCheckpoints=new Set<number>();quakeUntil=0;quakeWarned=false;zoneVisited=new Set<string>();
  player!:Phaser.Physics.Arcade.Sprite;cursors!:Phaser.Types.Input.Keyboard.CursorKeys;keys!:Record<string,Phaser.Input.Keyboard.Key>;platforms!:Phaser.Physics.Arcade.StaticGroup;moving:Phaser.Physics.Arcade.Image[]=[];tokens!:Phaser.Physics.Arcade.Group;powerups!:Phaser.Physics.Arcade.Group;antagonists!:Phaser.Physics.Arcade.Group;hazards:Phaser.GameObjects.Graphics[]=[];checkpointPoints:Array<{x:number;y:number;respawnY:number;banner:Phaser.GameObjects.Image}>=[];health=MAX_HEALTH;collected=0;score=0;levelStart=0;levelCode='EXO-1';introDiscovery='binary';missionLabel='EXOPLANET EXPEDITION';checkpoint={x:160,y:520};hud!:Phaser.GameObjects.Text;message!:Phaser.GameObjects.Text;paused=false;complete=false;boostUntil=0;shieldUntil=0;speedUntil=0;jumpControl=new JumpControl();keyboardJumpPressed=false;prevPadA=false;prevPadB=false;lastHurt=0;beamTimer=0;beamActive=false;discoverySeen=new Set<string>();scienceMilestones:Array<{x:number;key:string}>=[];music?:Phaser.Sound.BaseSound;
  constructor(key='level'){super(key)}
  preload(){
    const mode=currentGraphicsMode();preloadResearchArt(this,this.levelCode,mode);
    if(mode==='enhanced')for(const key of Object.keys(FOREGROUND_DIMENSIONS)){
      const enhanced=enhancedForegroundKey(key);
      if(!this.textures.exists(enhanced))this.load.image(enhanced,`${import.meta.env.BASE_URL}assets/enhanced/foreground/${key}.webp`);
    }
  }
  art(key:string){const chosen=foregroundTexture(key,currentGraphicsMode(),k=>this.textures.exists(k));if(chosen!==key)this.textures.get(chosen).setFilter(Phaser.Textures.FilterMode.LINEAR);return chosen;}
  pickupArt(key:string){const chosen=this.art(key);if(chosen!==key)this.textures.get(chosen+'-glint').setFilter(Phaser.Textures.FilterMode.LINEAR);return chosen;}
  dataHud!:Phaser.GameObjects.Text;
  timeHud!:Phaser.GameObjects.Text;
  healthIcons!:Phaser.GameObjects.Graphics;
  timerMeters!:Phaser.GameObjects.Graphics;
  powerCues!:Phaser.GameObjects.Graphics;
  powerLabels:Phaser.GameObjects.Text[]=[];
  drawnHealth=-1;

  create(){
    shell.classList.add('playing');
    this.drawnHealth=-1;this.pausedAt=undefined;this.messageTimer=undefined;this.orientationPaused=false;this.orientationFrozen=false;this.manualPaused=false;this.inputKind=isTouchLayout()?'touch':'keyboard';this.resultDirection=0;this.evidenceArmed=false;
    this.sampleTypes.clear();
    this.stationVisited=false;
    this.secretHatch=undefined;
    this.secretHatchPrompt=undefined;
    this.secretRoom=undefined;
    this.input.enabled=true;
    if(this.input.keyboard)this.input.keyboard.enabled=true;
    this.secretRoomSolved=false;
    this.landingDust.reset();
    this.secretPortalDrop=false;
    this.portalGraceUntil=0;
    this.stationOpen=false;
    this.stationResolved=false;
    this.stationDirection=0;
    this.stationMarkers=[];
    this.stationVisual=undefined;
    playMusic(this.levelCode);this.events.once(Phaser.Scenes.Events.SHUTDOWN,stopMusic);
    this.moving=[];this.hazards=[];this.checkpointPoints=[];this.scienceMilestones=[];this.secrets=[];this.easterEggs=[];this.visitedCheckpoints.clear();this.zoneVisited.clear();this.discoverySeen.clear();this.health=MAX_HEALTH;this.collected=0;this.score=0;this.checkpoint={x:160,y:520};this.paused=false;this.complete=false;this.boostUntil=0;this.shieldUntil=0;this.speedUntil=0;this.jumpControl.reset();this.keyboardJumpPressed=false;this.lastHurt=0;this.prevPadA=false;this.prevPadB=false;this.prevPadX=false;this.scanReady=0;this.scanUntil=0;this.bonus=0;this.quakeUntil=0;this.quakeWarned=false;this.physics.resume();this.layoutRun=runNumber(this.levelCode);this.layoutRandom=seededRandom(layoutSeed(this.levelCode,this.layoutRun));this.evidenceUntil=0;this.activeJump=powerKind(this.levelCode,'gravity');this.activeShield=powerKind(this.levelCode,'shield');this.activeSpeed=powerKind(this.levelCode,'speed');this.discoverySequence.reset();this.discoveryTimer=undefined;this.researchHazards=[];this.slowUntil=0;
    // Keep the side and bottom walls, but let jumps travel above the fixed camera.
    this.physics.world.setBounds(0,0,WORLD_WIDTH,GAME_HEIGHT,true,true,false,true);this.cameras.main.setBounds(0,0,WORLD_WIDTH,GAME_HEIGHT);this.cameras.main.setBackgroundColor('#050a20');
    this.createBackground();this.platforms=this.physics.add.staticGroup();this.tokens=this.physics.add.group({allowGravity:false});this.powerups=this.physics.add.group({allowGravity:false,immovable:true});this.antagonists=this.physics.add.group({allowGravity:false,immovable:true});this.buildLevel();
    this.exitPortal=this.add.image(9020,520,this.art(this.levelCode==='CM-2'?'goal-solar':'goal'));
    this.insideExitPortal=false;
    this.varyLayout();this.setupResearchHazards();this.setupVolleys();this.createScienceFeatures();this.createEasterEggs();this.ensurePlatformClearance();this.createSecrets();this.createScienceStation();this.createSecretHatch();
    this.avatarKey=AVATARS[readAvatar()].key;this.abilities=AVATAR_ABILITIES[this.avatarKey];this.health=avatarHealth(this.abilities);
    this.hurtPoseUntil=0;
    const avatarFrame=avatarTextureKey(this.avatarKey, undefined, currentGraphicsMode(), key => this.textures.exists(key));
    this.player=this.physics.add.sprite(160,500,avatarFrame).setCollideWorldBounds(true).setDepth(10);if(avatarFrame.startsWith('hd-avatar-'))this.textures.get(avatarFrame).setFilter(Phaser.Textures.FilterMode.LINEAR);this.player.body?.setSize(30,54).setOffset(7,3);this.player.setMaxVelocity(avatarSpeed(this.abilities),900).setDragX(1500);
    this.aboveScreenMarker=this.add.graphics({x:0,y:4}).setScrollFactor(1,0).setDepth(99).setVisible(false);
    this.aboveScreenMarker.fillStyle(0x1c1731).fillRect(-3,0,6,2).fillRect(-5,2,10,2).fillRect(-7,4,14,2).fillRect(-9,6,18,8);
    this.aboveScreenMarker.fillStyle(0xffd166).fillRect(-2,2,4,2).fillRect(-4,4,8,2).fillRect(-6,6,12,2).fillRect(-7,8,14,4);
    this.physics.add.collider(this.player,this.platforms);this.moving.forEach(p=>this.addMovingPlatformCollider(p));this.physics.add.overlap(this.player,this.tokens,(_,o)=>this.collect(o as Phaser.Physics.Arcade.Image));this.physics.add.overlap(this.player,this.powerups,(_,o)=>this.collectPowerup(o as Phaser.Physics.Arcade.Image));this.physics.add.overlap(this.player,this.antagonists,(_,o)=>this.hitAntagonist(o as Phaser.Physics.Arcade.Image));
    this.cameraDirection=1;
    this.cameraTurnSince=undefined;
    this.cameras.main.startFollow(this.player,true,.09,.09,-CAMERA_LOOK_AHEAD,30);this.cursors=this.input.keyboard!.createCursorKeys();this.keys=this.input.keyboard!.addKeys('A,D,W,E,P,Q,R,F,ESC') as Record<string,Phaser.Input.Keyboard.Key>;
    for(const key of ['UP','SPACE','W']){
      this.input.keyboard?.on('keydown-'+key,(event:KeyboardEvent)=>{
        if(!event.repeat&&!this.paused&&!this.complete)this.keyboardJumpPressed=true;
      });
    }
    this.hud=this.add.text(24,22,'',{fontFamily:RETRO_FONT,fontSize:'21px',fontStyle:'bold',color:'#fff',stroke:'#1c1731',strokeThickness:5,shadow:{offsetX:2,offsetY:2,color:'#1c1731',blur:0,fill:true}}).setScrollFactor(0).setDepth(100);
    const counterStyle={fontFamily:RETRO_FONT,fontSize:'22px',fontStyle:'bold',color:'#fff',stroke:'#1c1731',strokeThickness:5,shadow:{offsetX:2,offsetY:2,color:'#1c1731',blur:0,fill:true}};
    this.dataHud=this.add.text(229,23,'',counterStyle).setScrollFactor(0).setDepth(100);
    this.timeHud=this.add.text(this.abilities.extraHealth?478:446,23,'',counterStyle).setScrollFactor(0).setDepth(100);
    this.healthIcons=this.add.graphics({x:348,y:28}).setScrollFactor(0).setDepth(101);
    this.timerMeters=this.add.graphics().setScrollFactor(0).setDepth(101);
    this.powerCues=this.add.graphics().setDepth(11);
    this.powerLabels=Array.from({length:4},()=>this.add.text(0,POWER_HUD_LABEL_Y,'',{fontFamily:RETRO_FONT,fontSize:'13px',fontStyle:'bold',color:'#fff1d6',backgroundColor:'#07152f',stroke:'#1c1731',strokeThickness:3,padding:{x:5,y:3}}).setScrollFactor(0).setDepth(101));
    this.add.image(211,37,this.art(this.levelCode.startsWith('EXO')?'token':'sample')).setDisplaySize(24,24).setScrollFactor(0).setDepth(101);
    this.scannerHud=this.add.text(92,55,'',{fontFamily:RETRO_FONT,fontSize:'15px',fontStyle:'900',color:'#8deeff',stroke:'#07152f',strokeThickness:5,shadow:{offsetX:2,offsetY:2,color:'#1c1731',blur:0,fill:true}}).setScrollFactor(0).setDepth(100);this.scanRing=this.add.circle(0,0,20,0x5ce1e6,.08).setStrokeStyle(3,0x5ce1e6,.8).setDepth(9).setVisible(false);
    this.message=this.add.text(GAME_WIDTH/2,105,'',{fontFamily:RETRO_FONT,fontSize:'20px',fontStyle:'900',color:'#07152f',backgroundColor:'#ffd166',stroke:'#fff1d6',strokeThickness:1,padding:{x:18,y:10}}).setOrigin(.5).setScrollFactor(0).setDepth(100).setAlpha(0);
    const quit=this.add.text(GAME_WIDTH-24,24,'ESC / Q / B  MAIN MENU',{fontFamily:RETRO_FONT,fontSize:'15px',fontStyle:'900',color:'#07152f',backgroundColor:'#ffd166',stroke:'#fff1d6',strokeThickness:1,padding:{x:12,y:7}}).setOrigin(1,0).setScrollFactor(0).setDepth(400).setInteractive({useHandCursor:true});const quitHint=this.add.text(GAME_WIDTH-24,68,'P  PAUSE     F  FULLSCREEN',{fontFamily:RETRO_FONT,fontSize:'14px',color:'#bad2ec',stroke:'#07152f',strokeThickness:5,shadow:{offsetX:2,offsetY:2,color:'#1c1731',blur:0,fill:true}}).setOrigin(1,0).setScrollFactor(0).setDepth(100);
    const updateTouchLayout=()=>{quit.setVisible(!isTouchLayout());quitHint.setVisible(!isTouchLayout());};
    updateTouchLayout();
    const touchLayoutObserver = new MutationObserver(updateTouchLayout);
    touchLayoutObserver.observe(document.documentElement, {attributes:true,attributeFilter:['class']});
    this.events.once(Phaser.Scenes.Events.SHUTDOWN,()=>touchLayoutObserver.disconnect());
    quit.on('pointerdown',()=>this.returnToMenu());this.input.keyboard!.on('keydown-P',()=>this.togglePause());this.input.keyboard!.on('keydown-ESC',()=>this.stationOpen?this.closeScienceStation():!this.secretPortalDrop&&this.returnToMenu());this.input.keyboard!.on('keydown-Q',()=>{if(!this.secretPortalDrop)this.returnToMenu()});this.input.keyboard!.on('keydown-R',()=>{if(!this.secretRoom&&!this.secretPortalDrop)this.scene.restart()});this.input.keyboard!.on('keydown-F',()=>void toggleFullscreen());
    touchControls.attach(() => this.togglePause(), () => this.returnToMenu());
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      if(this.secretRoom)this.scene.stop(SECRET_ROOM_SCENE);
      hideCard();
      this.clearDiscovery();
      touchControls.detach();
      shell.classList.remove('playing');
    });
    const orientation=()=>{
      const upright=isPortraitTouch();
      if(upright&&!this.orientationFrozen){
        this.orientationFrozen=true;
        if(!this.paused&&!this.complete){this.orientationPaused=true;this.setGameplayPaused(true);}
        this.time.paused=true;this.tweens.pauseAll();
      }else if(!upright&&this.orientationFrozen){
        this.orientationFrozen=false;this.time.paused=this.manualPaused;if(!this.manualPaused)this.tweens.resumeAll();
        if(this.orientationPaused){this.orientationPaused=false;this.setGameplayPaused(false);}
      }
    };
    const portrait=matchMedia('(orientation: portrait)');
    portrait.addEventListener('change',orientation);
    window.addEventListener('resize',orientation);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN,()=>{portrait.removeEventListener('change',orientation);window.removeEventListener('resize',orientation);this.time.paused=false;});
    this.time.paused=false;
    this.levelStart=this.game.loop.time;
    this.hazardClock.reset(this.levelStart);orientation();this.showMessage(`${this.missionLabel} — collect ${this.route.sampleGoal} data samples!`,2200);this.showDiscovery(this.introDiscovery);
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
        const next=variedPlatformX(x,y,move,random,reserved,occupied,this.route.ground);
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
      const x=spacedGroundX(actor.x,exclusions,clearance,this.layoutRun?random:undefined,this.route.ground);
      actor.setPosition(x,y);
      (actor.body as Phaser.Physics.Arcade.Body).reset(x,y);
      occupied.push(x);
      if(enemies.includes(actor))actor.setData('baseY',y);
      else this.floatPowerup(actor,y);
    }
  }

  setupResearchHazards(){
    const patterns=RESEARCH_ENEMIES[this.levelCode];if(!patterns)return;const enemies=this.antagonists.getChildren() as Phaser.Physics.Arcade.Image[];
    enemies.forEach((sprite,i)=>{const p=patterns[i%patterns.length];const x=sprite.x,y=sprite.y;this.tweens.killTweensOf(sprite);sprite.setAngle(0).setTint(RAYS[p.kind].color).setData('ray',p.kind).setData('motion',p.motion);const base=this.art('emitter-base');const pedestal=base==='emitter-base'?this.add.rectangle(x,570,56,14,0x26344f).setStrokeStyle(2,RAYS[p.kind].color,.7).setDepth(4):this.add.image(x,570,base).setDepth(-1);const gfx=this.add.graphics().setDepth(8);const label=this.add.text(x,y-45,'',{fontFamily:'Arial, sans-serif',fontSize:'15px',fontStyle:'900',color:'#fff',stroke:'#07152f',strokeThickness:5,align:'center'}).setOrigin(.5).setDepth(9);this.researchHazards.push({sprite,kind:p.kind,motion:p.motion,name:p.name,x,y,phaseOffset:i*1300,gfx,label,pedestal})});
  }
  updateResearchHazards(time:number){
    for(const h of this.researchHazards){const {sprite,gfx,label,pedestal}=h;gfx.clear();if(!sprite.active){label.setVisible(false);pedestal.setVisible(false);continue}const ray=RAYS[h.kind],elapsed=this.hazardClock.elapsed(time),timing=emitterTiming(h.kind),phase=rayPhase(elapsed,h.phaseOffset,timing);const active=phase==='active',warning=phase==='warning';let x=h.x,y=h.y;const ground=this.route.ground.find(([a,b])=>h.x>=a&&h.x<=b);const minX=(ground?.[0]??h.x-100)+80,maxX=(ground?.[1]??h.x+100)-80;let tangible=true;
      if(h.motion==='patrol'){x=Phaser.Math.Clamp(h.x+Math.sin(elapsed/1250+h.phaseOffset/3000)*55,minX,maxX)}else if(h.motion==='oscillate'){y=h.y-45*(1+Math.sin(elapsed/750+h.phaseOffset/3000))}else if(h.motion==='emerge'||h.motion==='trap'){y=active?h.y-15:warning?h.y+16:580;tangible=active}else if(h.motion==='blink'){tangible=active;sprite.setAlpha(active?1:warning?.45:.13)}
      sprite.setPosition(x,y);const body=sprite.body as Phaser.Physics.Arcade.Body;body.reset(x,y);body.enable=tangible;const scanned=time<this.scanUntil&&Math.abs(x-this.player.x)<370*this.abilities.scanRange;sprite.setTint(warning?0xffd166:ray.color);if(h.motion!=='blink')sprite.setAlpha(tangible?1:.4);pedestal.setPosition(x,570);label.setPosition(x,y-(warning?78:39)).setVisible(scanned).setText(ray.label);
      this.playHazardWarning(gfx,warning&&Math.abs(x-this.player.x)<300,360);
      if(warning){
        gfx.lineStyle(3,0xffd166,.85).strokeCircle(x,y,35);
        drawWarning(gfx,x,y-43);
        continue;
      }
    }
  }
  private setupVolleys(){
    const enemies=this.antagonists.getChildren() as Phaser.Physics.Arcade.Image[];
    this.volleys=enemies.map((enemy,index)=>({enemy,index,graphics:this.add.graphics().setDepth(8),seed:layoutSeed(this.levelCode,this.layoutRun+index*991),offset:index*(enemy.getData('ray')?1300:1350),cycle:-1,angles:[],distance:0,kind:enemy.getData('ray') as RayKind|undefined}));
  }
  private updateVolleys(time:number){
    const elapsed=this.hazardClock.elapsed(time),player=this.player.body as Phaser.Physics.Arcade.Body;
    const playerArea=new Phaser.Geom.Rectangle(player.left-TRANSIT_SHOT_RADIUS,player.top-TRANSIT_SHOT_RADIUS,player.width+2*TRANSIT_SHOT_RADIUS,player.height+2*TRANSIT_SHOT_RADIUS);
    const protectedPlayer=this.checkpointPoints.some(c=>Math.abs(c.x-this.player.x)<85&&Math.abs(c.respawnY-this.player.y)<80)||protectedXs(this.levelCode).some(x=>Math.abs(x-this.player.x)<75&&this.player.y>465);
    for(const volley of this.volleys){
      const {enemy,graphics,kind}=volley;graphics.clear();
      if(!enemy.active){volley.origin=undefined;continue;}
      const phase=antagonistPhase(elapsed,volley.offset,kind);
      if(phase.cycle!==volley.cycle){volley.cycle=phase.cycle;volley.origin=undefined;volley.angles=[];volley.distance=0;}
      // Warning communicates WHEN, never WHERE. Radiation emitters already have a local warning ring.
      if(!kind){this.playHazardWarning(graphics,phase.warning&&Math.abs(enemy.x-this.player.x)<620,330);if(phase.warning)drawWarning(graphics,enemy.x,enemy.y-43);}
      if(!phase.firing)continue;
      if(!volley.origin){volley.origin={x:enemy.x,y:enemy.y-12};volley.angles=antagonistAngles(volley.seed,phase.cycle,antagonistPattern(this.levelCode,volley.index,kind));}
      const origin=volley.origin,distance=shotDistance(phase.flightTime),color=kind?RAYS[kind].color:0xff7796;
      for(const angle of volley.angles){
        const point=transitShotPoint(origin.x,origin.y,angle,distance),previous=transitShotPoint(origin.x,origin.y,angle,volley.distance);
        if(point.y>=-20&&point.y<=GAME_HEIGHT+20){graphics.fillStyle(0x1c1731).fillCircle(point.x,point.y,TRANSIT_SHOT_RADIUS+3);graphics.fillStyle(color).fillCircle(point.x,point.y,TRANSIT_SHOT_RADIUS);if(kind&&RAYS[kind].shape==='wave'){graphics.lineStyle(2,0xfff5da);graphics.beginPath();for(let j=0;j<=8;j++){const x=point.x-8+j*2,y=point.y+Math.sin(j*Math.PI/2)*3;if(j)graphics.lineTo(x,y);else graphics.moveTo(x,y);}graphics.strokePath();}else if(kind&&RAYS[kind].shape==='pulse')graphics.fillStyle(0xfff5da).fillRect(point.x-5,point.y-2,10,4);else graphics.fillStyle(0xfff5da).fillCircle(point.x-2,point.y-2,3);}
        if(!protectedPlayer&&Phaser.Geom.Intersects.LineToRectangle(new Phaser.Geom.Line(previous.x,previous.y,point.x,point.y),playerArea))this.hurt(previous.x);
        if(this.complete)break;
      }
      volley.distance=distance;if(this.complete)break;
    }
  }
  private ensurePlatformClearance(){
    const ledges=[...(this.platforms.getChildren() as Phaser.Physics.Arcade.Image[]).filter(p=>p.getData('regularLedge')),...this.moving];
    const protectedPoints=protectedXs(this.levelCode);
    const envelopes:LedgeEnvelope[]=ledges.map(p=>({x:p.x,y:p.y,width:p.displayWidth,height:p.displayHeight,sweep:Math.max(0,Number(p.getData('maxX')??p.x)-p.x),lockX:protectedPoints.some(x=>Math.abs(x-p.x)<100)}));
    const reserved=reservedScannerLedges(this.levelCode);
    const corrected=clearLedgeLayout(envelopes,this.route.ground,reserved);
    const tokens=this.tokens.getChildren() as Phaser.Physics.Arcade.Image[];const shifted=new Set<Phaser.Physics.Arcade.Image>();
    ledges.forEach((p,i)=>{const dx=corrected[i].x-p.x,dy=corrected[i].y-p.y;if(!dx&&!dy)return;
      const sample=tokens.filter(t=>!shifted.has(t)&&Math.abs(t.x-p.x)<=90&&Math.abs(t.y-(p.y-55))<=12).sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x))[0];
      if(sample){const y=sample.y+dy;(sample.body as Phaser.Physics.Arcade.Body).reset(sample.x+dx,y);sample.setData('baseY',y);shifted.add(sample);}
      p.setPosition(corrected[i].x,corrected[i].y);
      if(this.moving.includes(p)){p.setData('minX',Number(p.getData('minX'))+dx).setData('maxX',Number(p.getData('maxX'))+dx);const b=p.body as Phaser.Physics.Arcade.Body;b.reset(p.x,p.y);p.setVelocityX(70*p.getData('direction'));}else p.refreshBody();
      const caption=p.getData('platformCaption') as Phaser.GameObjects.Text|undefined;if(caption)caption.setPosition(caption.x+dx,caption.y+dy);
    });
  }

  private registerEasterEgg(egg:EasterEgg){
    this.easterEggs.push(egg);
    return egg;
  }

  createEasterEggs(){
    if(this.levelCode==='EXO-1')this.createVoyagerEgg();
    if(this.levelCode==='EXO-2')this.createAlienEgg();
    if(this.levelCode==='NS-1')this.createPastaPlateEgg();
    if(this.levelCode==='NS-2')this.createLighthouseEgg();
    if(this.levelCode==='CM-1')this.createLionMoleculeEgg();
    if(this.levelCode==='CM-2')this.createThinFilmEgg();
    if(this.levelCode==='PER-1')this.createSphericalCowEgg();
    if(this.levelCode==='PER-2')this.createGravityBoardEgg();
  }

  private createVoyagerEgg(){
    const c=this.add.container(1680,162).setDepth(-7);
    const g=this.add.graphics();
    g.lineStyle(3,0x1c1731,1);
    g.fillStyle(0xe2c88f).fillRect(-12,-8,24,16).strokeRect(-12,-8,24,16);
    g.fillStyle(0x6f86c9).fillRect(-40,-12,22,24).strokeRect(-40,-12,22,24).fillRect(18,-12,22,24).strokeRect(18,-12,22,24);
    g.fillStyle(0xcfd8e8).fillCircle(0,-17,7).strokeCircle(0,-17,7);
    g.lineBetween(0,-8,0,-30).lineBetween(0,-17,13,-26).lineBetween(0,-17,-9,-27);
    g.fillStyle(0xffd166).fillRect(-3,8,6,10).strokeRect(-3,8,6,10);
    c.add(g);
    if(!this.reducedArtMotion.matches)this.tweens.add({targets:c,x:c.x+82,y:c.y+12,angle:3,duration:9600,yoyo:true,repeat:-1,ease:'Sine.InOut'});
    this.registerEasterEgg({key:'voyager',x:1680,radius:360,discovered:false});
  }

  private createAlienEgg(){
    const c=this.add.container(8520,516).setDepth(3);
    const g=this.add.graphics();
    g.fillStyle(0x1b273f,.9).fillEllipse(0,18,34,12);
    g.fillStyle(0x6ad28a).fillEllipse(0,-4,20,24).fillRect(-8,6,16,16);
    g.fillStyle(0x1c1731).fillRect(-2,20,4,10).fillRect(-8,18,4,8).fillRect(4,18,4,8);
    g.fillStyle(0x1c1731).fillCircle(-4,-6,2).fillCircle(4,-6,2);
    g.lineStyle(2,0x1c1731,1).lineBetween(-3,-16,-8,-26).lineBetween(3,-16,8,-26);
    g.fillStyle(0x9cf4ff).fillCircle(-8,-27,2).fillCircle(8,-27,2);
    c.add(g);
    if(!this.reducedArtMotion.matches)this.tweens.add({targets:c,y:c.y-6,duration:1200,yoyo:true,repeat:-1,ease:'Sine.InOut'});
    this.registerEasterEgg({key:'littleAlien',x:8520,radius:300,discovered:false});
  }

  private createPastaPlateEgg(){
    const c=this.add.container(8125,272).setDepth(-4).setAlpha(.42);
    const g=this.add.graphics();
    g.lineStyle(4,0x1c1731,.5);
    g.fillStyle(0xe7ebf4,.68).fillEllipse(0,0,94,70).strokeEllipse(0,0,94,70);
    g.fillStyle(0xf5f8fc,.55).fillEllipse(0,0,64,44).strokeEllipse(0,0,64,44);
    g.lineStyle(3,0xf5c56b,.72);
    const pasta=[[-18,-6,-8,-2,4,-6,14,-1,22,-5],[-22,7,-10,11,2,7,15,11,25,7],[-12,-16,-2,-12,10,-16,21,-12],[-14,18,-3,22,10,18,20,23],[-26,-2,-16,2,-4,-2,8,2,20,-1]];
    for(const pts of pasta){
      const line=[] as {x:number;y:number}[];
      for(let i=0;i<pts.length;i+=2)line.push({x:pts[i],y:pts[i+1]});
      g.strokePoints(line,false,false);
    }
    g.fillStyle(0xc95a52,.76).fillCircle(-10,-1,3).fillCircle(5,3,3).fillCircle(16,-8,3).fillCircle(-1,12,3).fillCircle(12,13,3);
    g.fillStyle(0x67a864,.72).fillCircle(7,-12,2).fillCircle(-16,10,2).fillCircle(20,2,2);
    c.add(g);
    if(!this.reducedArtMotion.matches)this.tweens.add({targets:c,angle:{from:-1.2,to:1.2},duration:4200,yoyo:true,repeat:-1,ease:'Sine.InOut'});
    this.registerEasterEgg({key:'pastaPlate',x:8125,radius:380,discovered:false});
  }

  private createLighthouseEgg(){
    const tower=this.add.container(1746,550).setDepth(3);
    const g=this.add.graphics();
    g.lineStyle(3,0x1c1731,1);
    g.fillStyle(0x2b3658).fillRect(-22,12,44,10).strokeRect(-22,12,44,10);
    g.fillStyle(0x9ec0df).fillRect(-9,-32,18,44).strokeRect(-9,-32,18,44);
    g.fillStyle(0xd95a52).fillRect(-11,-20,22,6).fillRect(-11,-8,22,6).fillRect(-11,4,22,6);
    g.fillStyle(0xffe6a6).fillRect(-7,-46,14,14).strokeRect(-7,-46,14,14);
    g.fillStyle(0x5b4d78).fillTriangle(-10,-46,10,-46,0,-58);
    g.fillStyle(0x24355a).fillRect(-13,10,26,6);
    tower.add(g);
    const beam=this.add.triangle(1756,502,0,0,72,-14,72,14,0xfff4b0,.2).setOrigin(0,.5).setDepth(2);
    if(!this.reducedArtMotion.matches)this.tweens.add({targets:beam,angle:{from:-10,to:10},duration:1900,yoyo:true,repeat:-1,ease:'Sine.InOut'});
    this.registerEasterEgg({
      key:'tinyLighthouse',x:1746,radius:330,discovered:false,
      update:(_scene,active,near)=>beam.setAlpha(active&&near ? .30 : .16),
    });
  }

  private createLionMoleculeEgg(){
    const g=this.add.graphics().setDepth(1);
    const ox=1450,oy=248;
    const nodes:[[number,number],...Array<[number,number]>]=[[0,0],[22,-24],[48,-30],[72,-20],[79,0],[58,12],[42,32],[88,18],[118,26],[150,40],[178,54],[164,82],[132,92],[120,64]];
    const links:[[number,number],...Array<[number,number]>]=[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[3,7],[7,8],[8,9],[9,10],[10,11],[11,12],[12,13]];
    g.fillStyle(0x102b34,.8).fillRoundedRect(ox-64,oy-58,264,138,18);
    g.lineStyle(4,0x1c1731,.95).strokeRoundedRect(ox-64,oy-58,264,138,18);
    g.fillStyle(0x7be4b1).fillRect(ox-46,oy-42,36,10);
    const label=this.add.text(ox-28,oy-37,'LEO',{fontFamily:RETRO_FONT,fontSize:'12px',fontStyle:'900',color:'#07152f'}).setDepth(2).setOrigin(.5);
    g.lineStyle(4,0x7be4b1,.85);
    for(const [a,b] of links){const [ax,ay]=nodes[a],[bx,by]=nodes[b];g.lineBetween(ox+ax,oy+ay,ox+bx,oy+by);}
    for(const [x,y] of nodes){g.fillStyle(0xb9ffe0).fillCircle(ox+x,oy+y,7).lineStyle(3,0x1c1731,1).strokeCircle(ox+x,oy+y,7);}
    label.setData('eggDecor',true);
    this.registerEasterEgg({key:'lionMolecule',x:1510,radius:360,discovered:false});
  }

  private createThinFilmEgg(){
    const c=this.add.container(7600,550).setDepth(3);
    const g=this.add.graphics();
    g.lineStyle(3,0x1c1731,1);
    g.fillStyle(0x30415b).fillRect(-54,14,108,12).strokeRect(-54,14,108,12);
    g.fillStyle(0x42506f).fillRect(-6,-6,12,20).strokeRect(-6,-6,12,20);
    g.fillStyle(0x17283f).fillRoundedRect(-38,-44,76,42,8).strokeRoundedRect(-38,-44,76,42,8);
    g.fillStyle(0x0b1327).fillRect(-30,-36,60,26);
    g.lineStyle(2,0x5ce1e6,.8).strokeRect(-30,-36,60,26);
    g.fillStyle(0x9cf4ff).fillCircle(-18,-23,4).fillCircle(-6,-23,4);
    g.fillStyle(0xff6fb4).fillCircle(6,-23,4).fillCircle(18,-23,4);
    g.fillStyle(0x84ffb6).fillRect(-19,-16,38,3).fillRect(-10,-27,3,14).fillRect(9,-27,3,14);
    g.fillStyle(0xffd166).fillRect(-23,-33,7,4).fillRect(16,-33,7,4);
    c.add(g);
    if(!this.reducedArtMotion.matches)this.tweens.add({targets:c,alpha:{from:.92,to:1},duration:900,yoyo:true,repeat:-1,ease:'Sine.InOut'});
    this.registerEasterEgg({key:'thinFilm',x:7600,radius:340,discovered:false});
  }

  private createSphericalCowEgg(){
    const c=this.add.container(3220,160).setDepth(-4).setAlpha(.38);
    const g=this.add.graphics();
    g.lineStyle(3,0x1c1731,.55);
    g.fillStyle(0xf7f7f7,.7).fillCircle(0,0,24).strokeCircle(0,0,24);
    g.fillStyle(0x111111,.72).fillEllipse(-8,-8,12,10).fillEllipse(9,-6,12,9).fillEllipse(2,8,18,12);
    g.fillStyle(0xefdcc8,.72).fillEllipse(-19,-7,18,16).strokeEllipse(-19,-7,18,16);
    g.fillStyle(0x1c1731,.75).fillCircle(-22,-9,2).fillCircle(-16,-9,2);
    g.lineBetween(-10,-18,-5,-28).lineBetween(-26,-18,-31,-28);
    g.fillStyle(0xd89d52,.72).fillCircle(-21,-23,6).fillCircle(-13,-21,5).fillCircle(-28,-20,5);
    g.fillStyle(0x1c1731,.8).fillRect(-13,19,4,10).fillRect(-2,20,4,10).fillRect(8,18,4,10).fillRect(17,17,4,10);
    g.lineBetween(21,6,31,15);
    g.fillStyle(0x2a1b11,.76).fillRoundedRect(-4,-3,18,14,6);
    const t=this.add.text(5,1,'SPS',{fontFamily:RETRO_FONT,fontSize:'10px',fontStyle:'900',color:'#ffffff'}).setOrigin(.5).setDepth(-3).setAlpha(.72);
    c.add(g);c.add(t);
    if(!this.reducedArtMotion.matches)this.tweens.add({targets:c,x:c.x+18,y:c.y+4,duration:4200,yoyo:true,repeat:-1,ease:'Sine.InOut'});
    this.registerEasterEgg({key:'sphericalCow',x:3220,radius:380,discovered:false});
  }

  private createGravityBoardEgg(){
    const frame=this.add.rectangle(7820,320,240,128,0x183227,.92).setStrokeStyle(4,0x8deeff).setDepth(2);
    const title=this.add.text(7820,274,'GRAVITY BOARD',{fontFamily:RETRO_FONT,fontSize:'16px',fontStyle:'900',color:'#ffd166',stroke:'#1c1731',strokeThickness:4}).setOrigin(.5).setDepth(3);
    const newton=this.add.text(7820,316,'F = G m₁m₂ / r²',{fontFamily:'Arial, sans-serif',fontSize:'22px',fontStyle:'bold',color:'#edf8ff',stroke:'#07152f',strokeThickness:4}).setOrigin(.5).setDepth(3);
    const einstein=this.add.text(7820,312,`Gμν + Λgμν =
(8πG / c⁴) Tμν`,{fontFamily:'Arial, sans-serif',fontSize:'18px',fontStyle:'bold',color:'#b6ffe3',align:'center',stroke:'#07152f',strokeThickness:4}).setOrigin(.5).setDepth(3).setVisible(false);
    const caption=this.add.text(7820,355,'SCAN TO COMPARE',{fontFamily:RETRO_FONT,fontSize:'12px',fontStyle:'900',color:'#8deeff',stroke:'#1c1731',strokeThickness:4}).setOrigin(.5).setDepth(3);
    this.registerEasterEgg({
      key:'gravityBoard',x:7820,radius:330,discovered:false,
      update:(_scene,active,near)=>{
        const show=active&&near;
        newton.setVisible(!show);
        einstein.setVisible(show);
        caption.setText(show?'EINSTEIN FIELD EQUATION':'SCAN TO COMPARE');
        frame.setStrokeStyle(4,show?0xffd166:0x8deeff);
      },
    });
  }

  updateEasterEggs(active:boolean,time:number){
    for(const egg of this.easterEggs){
      const near=Math.abs(this.player.x-egg.x)<egg.radius;
      egg.update?.(this,active,near,time);
      if(active&&near&&!egg.discovered){
        egg.discovered=true;
        egg.activate?.(this);
        this.showDiscovery(egg.key);
        this.soundFeedback(690);
      }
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
        left:min-platform.displayWidth/2-2,right:max+platform.displayWidth/2+2,
        top:platform.y-platform.displayHeight/2,bottom:platform.y+platform.displayHeight/2,
      }];
    });
    const actorXs=[...this.powerups.getChildren(),...this.antagonists.getChildren()]
      .map(actor=>(actor as Phaser.Physics.Arcade.Image).x);
    for(const baseX of this.route.bonusSites){
      const occupied=this.secrets.map(secret=>secret.x);
      const reserved=[...protectedXs(this.levelCode),...occupied];
      const variation=this.layoutRun?Math.floor(this.layoutRandom()*401)-200:0;
      const target=baseX+variation;
      const x=findBonusLedgeX(target,obstacles,[...reserved,...actorXs],this.route.ground)
        ??findBonusLedgeX(target,obstacles,reserved,this.route.ground);
      if(x===undefined)continue;
      const y=BONUS_LEDGE_Y;
      const ledge=this.platform(x,y).setAlpha(0);if(ledge.body)ledge.body.enable=secretCollisionEnabled(false);const sample=this.token(x,y-52).setTint(0xffd166);sample.setData('bonus',true);sample.disableBody(true,true);
      const marker=this.add.text(x,y+38,'',{fontFamily:'Arial, sans-serif',fontSize:'17px',fontStyle:'900',color:'#94f6ff',stroke:'#07152f',strokeThickness:5}).setOrigin(.5).setDepth(5);
      const beacon=this.scannerGlint(x,y);
      this.secrets.push({x,y,sample,marker,ledge,revealed:false,beacon});
    }
  }
  scannerGlint(x:number,y:number){
    const clue=this.add.graphics({x,y}).setDepth(5);
    clue.fillStyle(0xa0e4ef).fillRect(-9,3,2,2).fillRect(-1,-4,3,3).fillRect(9,1,2,2);
    return clue.setAlpha(.48);
  }
  addPastaScannerRoute(){
    const route=PASTA_SCANNER_ROUTE.map(({x,y,kind})=>{
      const ledge=this.platform(x,y).setTexture(this.art(`pasta-${kind}`)).setAlpha(0);
      if(ledge.body)ledge.body.enable=false;
      return ledge;
    });
    const first=PASTA_SCANNER_ROUTE[0];
    const last=PASTA_SCANNER_ROUTE[2];
    const sample=this.token(last.x,last.y-52).setTint(0xffd166).setData('bonus',true);
    sample.disableBody(true,true);
    const beacon=this.scannerGlint(first.x,first.y);
    const steps=route.map((ledge,i)=>this.add.text(ledge.x,ledge.y+28,String(i+1),{fontFamily:'system-ui, sans-serif',fontSize:'18px',fontStyle:'bold',color:'#ffe08f',backgroundColor:'#07152f',padding:{x:6,y:3}}).setOrigin(.5).setDepth(6).setVisible(false));
    const marker=this.add.text(first.x,525,'',{fontFamily:'Arial, sans-serif',fontSize:'17px',fontStyle:'900',color:'#ffe08f',stroke:'#07152f',strokeThickness:5}).setOrigin(.5).setDepth(5);
    this.secrets.push({x:first.x,y:first.y,sample,marker,ledge:route[0],revealed:false,route,beacon,steps});
  }

  scan(time:number){if(time<this.scanUntil){this.scanUntil=0;this.scanRing.setVisible(false);this.showMessage('SCANNER OFF',800);return}this.recallDiscovery();if(time<this.scanReady)return;this.scanReady=time+this.abilities.scanReadyMs;this.scanUntil=time+this.abilities.scanMs;this.soundFeedback(940);this.showMessage('RESEARCH SCANNER ACTIVE — LOOK FOR HIDDEN DATA',1400)}
  updateScanner(time:number){
    const active=time<this.scanUntil;
    for(const {x,beacon,revealed} of this.secrets){
      if(!beacon||revealed)continue;
      const near=Math.abs(x-this.player.x)<310*this.abilities.scanRange;
      const shimmer=this.reducedArtMotion.matches?.59:.48+.18*Math.sin(time/250+x);
      beacon.setAlpha(near?shimmer:.24);
    }
    this.scanRing.setVisible(active);
    if(active){
      this.scanRing.setPosition(this.player.x,this.player.y).setRadius((150+(this.reducedArtMotion.matches?0:20*Math.sin(time/120)))*this.abilities.scanRange);
      for(const secret of this.secrets){
        if(secret.revealed||Math.abs(this.player.x-secret.x)>=370*this.abilities.scanRange)continue;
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
    this.updateEasterEggs(active,time);
    let identified='';for(const obj of this.antagonists.getChildren()){const a=obj as Phaser.Physics.Arcade.Image;if(!a.active)continue;if(active&&Math.abs(a.x-this.player.x)<370*this.abilities.scanRange){a.setTint(0xffd166);identified=a.getData('ray')?RAYS[a.getData('ray') as RayKind].label+' RADIATION':String(a.getData('type')).replaceAll('-',' ').toUpperCase();const kind=a.getData('ray') as RayKind|undefined;if(kind&&!this.zoneVisited.has('ray:'+kind)){this.zoneVisited.add('ray:'+kind);this.showMessage(RAYS[kind].description+' (game signal)',2200)}}else a.clearTint()}
    this.scannerHud.setText(`${this.inputKind==='touch'?'SCAN':this.inputKind==='gamepad'?'X SCAN':'E SCAN'}: ${active?'ACTIVE':time<this.scanReady?`${Math.ceil((this.scanReady-time)/1000)}s`:'READY'}   •   HIDDEN DATA ${this.bonus}/${this.secrets.length}${this.levelCode==='EXO-2'?`   •   TRANSITS ${(this as unknown as TransitScene).evidence}/3`:''}${identified?`   •   ${identified}`:''}`);
  }
  backgroundSign(x:number,y:number,label:string,color='#ffe08f',size=18){
    return this.add.text(x,y,label,{
      fontFamily:RETRO_FONT,fontSize:`${size}px`,fontStyle:'bold',
      color,align:'center',stroke:'#1c1731',strokeThickness:5,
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
    if(this.levelCode==='NS-1'){this.scienceZone(3900,700,'CRUSTQUAKE • LEDGES SPEED UP',0xffb678);this.scienceZone(7600,650,'NUCLEAR PASTA • LEDGES SPEED UP',0xff7bc7);for(const [x,y,w,label] of PASTA_FEATURES){const p=this.platform(x,y);p.setTexture(this.art(`pasta-${label.toLowerCase()}`)).setDisplaySize(w,32).refreshBody();const caption=this.add.text(x,y-25,label,{fontFamily:'Arial, sans-serif',fontSize:'13px',fontStyle:'900',color:'#ffd166',stroke:'#07152f',strokeThickness:4}).setOrigin(.5).setDepth(4);p.setData('platformCaption',caption)}}
    if(this.levelCode==='NS-2'){for(const [x,w] of [[2700,600],[4800,700],[7500,650]]){this.scienceZone(x,w,'SUPERFLUID FLOW • AIRBORNE PUSH',0x5ce1e6,'flow')}}
  }
  updateScienceFeatures(time:number){
    const x=this.player.x,body=this.player.body as Phaser.Physics.Arcade.Body;body.setGravityY(0);
    if(this.levelCode==='EXO-1'){if(x>2415&&x<3065)body.setGravityY(90);if(x>5410&&x<6090&&!body.blocked.down)body.setAccelerationX(body.acceleration.x+90);if(x>7525&&x<8175&&!this.zoneVisited.has('assist')){this.zoneVisited.add('assist');this.speedUntil=time+5500;this.soundFeedback(760)}}
    if(this.levelCode==='NS-2'&&((x>2400&&x<3000)||(x>4450&&x<5150)||(x>7175&&x<7825))&&!body.blocked.down)body.setAccelerationX(body.acceleration.x+130);
    if(this.levelCode==='NS-1'){const inZone=(x>3550&&x<4250)||(x>7275&&x<7925);const hazardTime=this.hazardClock.elapsed(time);const cycle=hazardTime%8500;if(inZone&&cycle>5500&&cycle<6500&&!this.quakeWarned){this.quakeWarned=true;this.showMessage('CRUSTQUAKE WARNING',1400)}if(inZone&&cycle>=6500&&this.quakeWarned){this.quakeWarned=false;this.quakeUntil=hazardTime+1300;if(!this.reducedArtMotion.matches)this.cameras.main.shake(500,.003);this.showMessage('CRUSTQUAKE',1100)}if(cycle<5500)this.quakeWarned=false}
  }
  starfieldBackground(){
    const far=this.add.container(0,0).setScrollFactor(.08);for(let i=0;i<220;i++)far.add(this.add.circle(Phaser.Math.Between(0,WORLD_WIDTH*.18+GAME_WIDTH),Phaser.Math.Between(20,610),Phaser.Math.Between(1,3),0xffffff,Phaser.Math.FloatBetween(.2,.8)));
    for(let i=0;i<25;i++){const x=Phaser.Math.Between(100,WORLD_WIDTH);const y=Phaser.Math.Between(70,430);const c=Phaser.Math.RND.pick([0x54d6ff,0xff7bc7,0xffd166,0x7d8cff]);this.add.circle(x,y,Phaser.Math.Between(16,48),c,.25).setScrollFactor(.25).setStrokeStyle(4,0xffffff,.1)}
    const sunA=this.add.circle(1030,150,84,0xffc247).setScrollFactor(.12).setStrokeStyle(18,0xff713f,.25);const sunB=this.add.circle(1190,245,52,0x74dcff).setScrollFactor(.12).setStrokeStyle(12,0xffffff,.18);if(!this.reducedArtMotion.matches)this.tweens.add({targets:[sunA,sunB],alpha:{from:.75,to:1},duration:1200,yoyo:true,repeat:-1});
  }
  createBackground(){
    if(useEnhancedBackground(this.levelCode,currentGraphicsMode(),key=>this.textures.exists(key))){
      drawEnhancedExoBackground(this);
      this.regionSign(0,'TERRESTRIAL','ROCKY WORLDS');
      this.regionSign(2300,'SUPER-EARTH','LARGER THAN EARTH');
      this.regionSign(4600,'NEPTUNE-LIKE','ICY GIANTS');
      this.regionSign(6900,'GAS GIANT','DEEP ATMOSPHERES');
      return;
    }
    this.starfieldBackground();const zones:[[number,number,number,string,string],...Array<[number,number,number,string,string]>]=[[0,2300,0x814a37,'TERRESTRIAL','ROCKY WORLDS'],[2300,4600,0x67436f,'SUPER-EARTH','LARGER THAN EARTH'],[4600,6900,0x255a78,'NEPTUNE-LIKE','ICY GIANTS'],[6900,9200,0x6d5231,'GAS GIANT','DEEP ATMOSPHERES']];zones.forEach(([x0,x1,color,title,sub])=>{this.add.rectangle((x0+x1)/2,375,x1-x0,470,color,.13).setDepth(-1);this.regionSign(x0,title,sub)});[[1130,315,68,0xd56b45],[3450,300,94,0x9b6dc7],[5750,320,110,0x45a6c8],[8050,285,145,0xd39a4c]].forEach(([x,y,r,c])=>this.add.circle(x,y,r,c,.45).setStrokeStyle(8,0xffffff,.12).setDepth(0))}
  ground(x:number,y:number,w:number){
    const count=Math.ceil(w/64);
    for(let tile=0;tile<count;tile++){
      const width=Math.min(64,w-tile*64);
      const edge=count===1?'both':tile===0?'left':tile===count-1?'right':'middle';
      this.platforms.create(x+tile*64+width/2,y,this.art(`floor-${biomeFor(this.levelCode)}-${edge}`))
        .setDisplaySize(width,64).refreshBody();
    }
  }
  platform(x:number,y:number,move=0){
    const texture=this.art(`ledge-${biomeFor(this.levelCode)}`);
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
  token(x:number,y:number){const t=this.tokens.create(x,y,this.pickupArt('token')) as Phaser.Physics.Arcade.Image;t.setData('baseY',y);t.setData('phase',Phaser.Math.FloatBetween(0,6.28));t.setData('artKey',t.texture.key);return t}
  powerup(x:number,y:number,key:string,type:string){const kind=powerKind(this.levelCode,type);const p=this.powerups.create(x,y,this.art(POWERUPS[kind]?.texture??key)) as Phaser.Physics.Arcade.Image;p.setData('type',kind);return p}
  floatPowerup(power:Phaser.Physics.Arcade.Image,y:number){
    this.tweens.add({targets:power,y:y-10,duration:850,yoyo:true,repeat:-1,ease:'Sine.inOut'});
  }
  checkpointFlag(x:number,y:number,respawnY:number){
    this.add.image(x-15,y,this.art('checkpoint-pole')).setDepth(6);
    const banner=this.add.image(x+5,y+15,this.art('checkpoint-banner')).setDepth(6).setTint(0x5ce1e6);
    this.checkpointPoints.push({x,y,respawnY,banner});
  }
  antagonist(x:number,y:number,key:string,type:string,range=70){const a=this.antagonists.create(x,y,this.art(key)) as Phaser.Physics.Arcade.Image;a.setData('type',type);a.setData('baseY',y);a.setData('phase',Phaser.Math.FloatBetween(0,6.28));a.setData('range',range);a.body?.setSize(52,40);if(!this.reducedArtMotion.matches)this.tweens.add({targets:a,angle:key==='binaryEnemy'?360:8,duration:2600,yoyo:key!=='binaryEnemy',repeat:-1});return a}
  hitAntagonist(a:Phaser.Physics.Arcade.Image){if(this.paused||this.complete||this.time.now<this.portalGraceUntil)return;const body=this.player.body as Phaser.Physics.Arcade.Body;const enemy=a.body as Phaser.Physics.Arcade.Body;if(!canStomp(a.getData('motion') as EnemyMotion|undefined)){if(a.getData('motion')==='trap'&&!this.trapReleaseActive)this.slowUntil=this.hazardClock.elapsed(this.game.loop.time)+2200;this.hurt(a.x);return}if(body.velocity.y>this.abilities.stompSpeed&&body.bottom<=enemy.top+this.abilities.stompTolerance){a.disableBody(true,true);pixelBurst(this,a.x,a.y,'impact');this.score+=200;scorePopup(this,a.x,a.y,200);this.player.setVelocityY(-440);this.jumpControl.afterBounce();this.soundFeedback(850);this.showMessage('HAZARD NEUTRALIZED   +200',1100);return}if(this.time.now-this.lastHurt<this.abilities.hurtMs)return;this.score=Math.max(0,this.score-75);this.hurt(a.x)}
  buildLevel(){
    this.route.ground.forEach(([start,end])=>this.ground(start,610,end-start));
    EXO1_LEDGES.forEach(v=>this.platform(...v));
    [[430,475],[650,435],[860,390],[1210,540],[1490,375],[1740,300],[2170,540],[2420,365],[3150,350],[3570,270],[4030,540],[4300,375],[4660,280],[5080,425],[5780,540],[6270,350],[6660,275],[7040,540],[7520,335],[7910,245],[8500,540],[8790,540]].forEach(v=>this.token(...v as [number,number]));
    this.route.checkpoints.forEach(([x,y,respawnY])=>this.checkpointFlag(x,y,respawnY));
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
    const star=this.add.image(x,190,this.art('pulsar')).setDepth(4);
    const beam=this.add.graphics({x,y:190}).setDepth(3);
    beam.setData('pattern',pattern);
    beam.setData('length',pattern?.length??730);
    this.hazards.push(beam);
    if(!this.reducedArtMotion.matches)this.tweens.add({targets:star,angle:360,duration:2800+index*500,repeat:-1});
  }
  collect(t:Phaser.Physics.Arcade.Image){if(!t.active||this.paused||this.complete)return;pixelBurst(this,t.x,t.y,'sparkle');t.disableBody(true,true);if(t.getData('bonus')){const secret=this.secrets.find(s=>s.sample===t);secret?.marker.setText('DATA FOUND ✓');secret?.steps?.forEach(step=>step.setVisible(false));this.bonus++;this.score+=750;scorePopup(this,t.x,t.y,750);this.soundFeedback(880);this.showMessage('HIDDEN DATA SAMPLE   +750',1500);return}
    this.collected++;
    const sampleType=t.getData('sampleType') as string|undefined;
    if(sampleType)this.sampleTypes.set(sampleType,(this.sampleTypes.get(sampleType)??0)+1);
    const reward=this.levelCode==='PER-1'&&this.time.now<this.evidenceUntil?500:250;if(reward===500)this.evidenceUntil=0;this.score+=reward;scorePopup(this,t.x,t.y,reward);this.soundFeedback(620);if(this.collected===this.route.sampleGoal)this.showMessage('SAMPLE GOAL REACHED!',1100);if(this.collected===1&&this.levelCode==='EXO-1')this.showDiscovery('exoplanet')}
  collectPowerup(p:Phaser.Physics.Arcade.Image){const type=p.getData('type') as PowerKind;const info=powerDetails(this.levelCode,type);pixelBurst(this,p.x,p.y,'sparkle',0x7ce9ff);p.disableBody(true,true);this.score+=150;scorePopup(this,p.x,p.y,150);this.soundFeedback(760);if(type==='gravity'||type==='energy'||type==='spring'){this.activeJump=type;this.boostUntil=this.time.now+avatarPowerMs(this.abilities,info.duration);if(type==='gravity')this.showDiscovery('gravity')}if(type==='shield'||type==='exciton'){this.activeShield=type;this.shieldUntil=this.time.now+avatarPowerMs(this.abilities,info.duration)}if(type==='speed'||type==='mobility'||type==='motion'){this.activeSpeed=type;this.speedUntil=this.time.now+avatarPowerMs(this.abilities,info.duration)}if(type==='evidence'){if(this.levelCode==='PER-2')this.evidenceArmed=true;else this.evidenceUntil=this.time.now+avatarPowerMs(this.abilities,info.duration);}this.showMessage(`${info.name.toUpperCase()} — ${(type==='evidence'&&this.levelCode==='PER-2'?'DOUBLE NEXT CORRECT LAB EXPLANATION':info.effect.replace(/\d+s/g,`${avatarPowerMs(this.abilities,info.duration)/1000}s`).toUpperCase())}  +150`,1800)}
  playHazardWarning(cue:Phaser.GameObjects.Graphics,audible:boolean,frequency:number){
    if(audible&&!cue.getData('warningAudible'))this.soundFeedback(frequency);
    if(audible!==cue.getData('warningAudible'))cue.setData('warningAudible',audible);
  }
  soundFeedback(freq:number){try{feedbackContext=feedbackContext??new AudioContext();const ac=feedbackContext;if(ac.state==='suspended')void ac.resume();const o=ac.createOscillator();const gain=ac.createGain();o.frequency.value=freq;o.connect(gain);gain.connect(ac.destination);gain.gain.setValueAtTime(.06,ac.currentTime);gain.gain.exponentialRampToValueAtTime(.001,ac.currentTime+.12);o.start();o.stop(ac.currentTime+.12)}catch{}}
  showMessage(text:string,ms=1200){this.messageTimer?.remove(false);this.messageTimer=undefined;this.message.setText(text).setAlpha(1);if(Number.isFinite(ms))this.messageTimer=this.time.delayedCall(ms,()=>{this.message.setAlpha(0);this.messageTimer=undefined;})}
  showDiscovery(key: string) {
    if (this.complete || this.discoverySeen.has(key)) return;
    const discovery = DISCOVERIES[key] ?? RESEARCH_LESSONS[key];
    if (!discovery) return;
    this.discoverySeen.add(key);
    recordDiscovery(key);
    if (this.discoverySequence.enqueue(discovery)) this.clearDiscovery();
    this.presentNextDiscovery();
  }

  presentNextDiscovery() {
    if (this.complete || this.discoveryTimer !== undefined || this.paused) return;
    const discovery = this.discoverySequence.next(performance.now());
    if (discovery) this.displayDiscovery(discovery);
  }

  recallDiscovery() {
    if (this.complete || this.paused || this.discoveryTimer !== undefined) return;
    const discovery = this.discoverySequence.recall();
    if (discovery) this.displayDiscovery(discovery, true);
  }

  private displayDiscovery(discovery: Discovery, recalled = false) {
    const duration = animateDiscovery(discovery, recalled);
    this.discoveryTimer = window.setTimeout(() => this.clearDiscovery(), duration);
  }

  clearDiscovery() {
    window.clearTimeout(this.discoveryTimer);
    this.discoveryTimer = undefined;
    this.discoverySequence.finish(performance.now());
    hideDiscovery();
  }
  setGameplayPaused(paused:boolean){
    if(!paused&&isPortraitTouch()){this.orientationPaused=true;return;}
    if(this.paused===paused)return;
    this.paused=paused;
    const now=this.game.loop.time;
    if(paused){
      this.pausedAt=now;
      this.hazardClock.pause(this.game.loop.time);
      this.physics.pause();
      this.clearDiscovery();
    }else{
      const start=this.pausedAt??now;
      for(const key of ['scanUntil','scanReady','boostUntil','shieldUntil','speedUntil','evidenceUntil','hurtPoseUntil','portalGraceUntil'] as const)this[key]=shiftDeadline(this[key],start,now);
      if(this.lastHurt>0)this.lastHurt+=Math.max(0,now-start);
      this.pausedAt=undefined;
      this.hazardClock.resume(this.game.loop.time);
      this.physics.resume();
      this.jumpControl.clearBuffer();
    }
  }

  togglePause(){
    if(isPortraitTouch()||this.complete||this.secretRoom||this.secretPortalDrop||this.stationOpen||(this as unknown as LearningScene).experimentOpen)return;
    this.setGameplayPaused(!this.paused);
    this.manualPaused=this.paused;this.time.paused=this.paused;
    if(this.paused)this.tweens.pauseAll();else this.tweens.resumeAll();
    this.jumpControl.clearBuffer();
    this.keyboardJumpPressed=false;
    touchControls.show(true,this.paused);
    if(this.paused)this.showMessage('PAUSED — SELECT RESUME OR PRESS P',Infinity);
    else {this.messageTimer?.remove(false);this.messageTimer=undefined;this.message.setAlpha(0);}
  }
  returnToMenu(){this.scene.start('menu',{level:this.levelCode})}
  hurt(sourceX=this.player.x){
    if(this.paused||this.complete||this.time.now<this.portalGraceUntil||this.time.now-this.lastHurt<this.abilities.hurtMs)return;
    this.lastHurt=this.time.now;
    if(this.time.now<this.shieldUntil){
      this.shieldUntil=0;
      if(!this.reducedArtMotion.matches)this.cameras.main.flash(140,67,217,255);
      this.showMessage('SHIELD ABSORBED THE HIT!',1200);
      return;
    }
    this.health--;
    if(this.health===0){
      this.endFailedRun();
      return;
    }
    this.hurtPoseUntil=this.time.now+280;
    if(!this.reducedArtMotion.matches)this.cameras.main.shake(180,.012);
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
    const obstacles=[...this.platforms.getChildren(),...this.moving,...this.secrets.flatMap(secret=>secret.route??[secret.ledge])].map(p=>(p as Phaser.Physics.Arcade.Image).body).filter((b): b is Phaser.Physics.Arcade.Body|Phaser.Physics.Arcade.StaticBody=>Boolean(b?.enable));
    const body=this.player.body as Phaser.Physics.Arcade.Body;
    body.reset(this.checkpoint.x,safeRespawnY(this.checkpoint.x,this.checkpoint.y,obstacles));
    this.resetCameraAtCheckpoint();
    if(!this.reducedArtMotion.matches)this.cameras.main.flash(180,92,225,230);
    this.showMessage('RETURNED TO LAST CHECKPOINT   −100',1400);
  }

  endFailedRun(){
    this.complete=true;
    this.aboveScreenMarker.setVisible(false);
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
    if(this.collected<this.route.sampleGoal){
      this.showMessage(`RESEARCH STATION NEEDS ${this.route.sampleGoal-this.collected} MORE DATA SAMPLES`,1800);
      return;
    }
    this.complete=true;
    this.aboveScreenMarker.setVisible(false);
    this.clearDiscovery();
    touchControls.show(false);
    store.setItem('physicsQuestRun:'+this.levelCode,String(this.layoutRun+1));
    this.physics.pause();
    const seconds=Math.max(1,Math.floor(this.hazardClock.elapsed(this.game.loop.time)/1000));
    const bonuses=missionBonuses(this.health,seconds);
    this.score+=bonuses.completion+bonuses.health+bonuses.time;
    saveLevelScore(store,this.levelCode,{
      score:this.score,tokens:this.collected,seconds,date:new Date().toISOString(),level:this.levelCode,
    });
    const samples=[...this.sampleTypes].map(([type,count])=>`${count} ${type}${count===1?'':'s'}`).join('  •  ');
    const recap=this.stationResolved ? scienceChallenges[this.levelCode]?.recap : undefined;
    const summary=[
      `${this.levelCode}  •  ${formatTime(seconds)}  •  ${sampleSummary(this.collected,this.bonus,this.secrets.length)}`,
      samples,
      recap,
      this.secretRoomSolved ? `Secret room cleared  •  +${ROOM_REWARD} research points` : 'Secret room not cleared',
    ].filter(Boolean).join('\n');
    const detail=`Final score ${this.score.toLocaleString()}\nHealth bonus ${bonuses.health.toLocaleString()}  •  Time bonus ${bonuses.time.toLocaleString()}`;
    showCard('Mission complete!', summary, detail, [
      { label: 'Play again', run: () => this.scene.restart() },
      { label: 'Main menu', run: () => this.returnToMenu() },
    ]);

  }
  update(time:number,delta=16.67){
    const pad=firstConnected(this.input.gamepad?.gamepads);
    const padB=Boolean(pad?.B),freshB=padB&&!this.prevPadB;
    const padA=Boolean(pad?.A),freshA=padA&&!this.prevPadA;
    this.prevPadB=padB;
    this.prevPadA=padA;
    const padX=Boolean(pad?.X),freshX=padX&&!this.prevPadX;
    this.prevPadX=padX;
    if(this.secretRoom||this.secretPortalDrop||isPortraitTouch())return;
    if(this.complete){
      const axis=pad?.axes[0]?.getValue()??0;
      const direction=axis<-.5||pad?.left?-1:axis>.5||pad?.right?1:0;
      if(direction&&direction!==this.resultDirection)moveCardSelection(direction);
      this.resultDirection=direction;
      if(freshA)activateCardSelection();
      return;
    }
    if(this.stationOpen){
      if(freshB)this.closeScienceStation();
      else if(pad){
        const axis=pad.axes[0]?.getValue()??0;
        const direction=axis<-.5||pad.left?-1:axis>.5||pad.right?1:0;
        if(direction&&direction!==this.stationDirection)moveCardSelection(direction);
        this.stationDirection=direction;
        if(freshA)activateCardSelection();
      }
      return;
    }
    if(freshB){this.returnToMenu();return}
    if(this.paused||this.complete||!this.player)return;this.presentNextDiscovery();const axis=pad?.axes[0]?.getValue()??0;const touchJump=touchControls.consume('jump');const touchScan=touchControls.consume('scan');const left=touchControls.isHeld('left')||this.cursors.left.isDown||this.keys.A.isDown||axis<-.25||Boolean(pad?.left);const right=touchControls.isHeld('right')||this.cursors.right.isDown||this.keys.D.isDown||axis>.25||Boolean(pad?.right);const jumpPressed=this.keyboardJumpPressed||freshA||touchJump;
    this.keyboardJumpPressed=false;
    const jumpHeld=this.cursors.up.isDown||this.cursors.space.isDown||this.keys.W.isDown||padA||touchControls.isHeld('jump');
    const keyScan=Phaser.Input.Keyboard.JustDown(this.keys.E);
    if(keyScan||this.cursors.left.isDown||this.cursors.right.isDown||this.keys.A.isDown||this.keys.D.isDown||this.cursors.space.isDown||this.cursors.up.isDown||this.keys.W.isDown)this.inputKind='keyboard';
    else if(touchScan||touchJump||touchControls.isHeld('left')||touchControls.isHeld('right'))this.inputKind='touch';
    else if(freshX||freshA||Math.abs(axis)>.25||pad?.left||pad?.right)this.inputKind='gamepad';
    const canEnter=this.updateSecretHatch(time);
    if(keyScan||freshX||touchScan){
      if(canEnter){this.enterSecretRoom();return}
      this.scan(time);
    }
    const speedActive=time<this.speedUntil&&!this.trapReleaseActive;
    const body=this.player.body as Phaser.Physics.Arcade.Body;
    const acceleration=(speedActive?1750:1300)*(body.blocked.down||body.touching.down?1:this.abilities.airControl);
    this.player.setMaxVelocity(avatarSpeed(this.abilities,speedActive),900);if(left){this.player.setAccelerationX(-acceleration).setFlipX(true)}else if(right){this.player.setAccelerationX(acceleration).setFlipX(false)}else this.player.setAccelerationX(0);
    this.landingDust.update(this,body);
    const boosted=time<this.boostUntil;
    const jump=this.jumpControl.step(time,body.blocked.down||body.touching.down,body.velocity.y,jumpPressed,jumpHeld,boosted,this.abilities.doubleJumpHeight);
    if(jump){
      this.player.setVelocityY(jump.velocity);
      // A release cuts the ascent without replaying the launch cue.
      if(jump.launched){
        pixelBurst(this,body.center.x,body.bottom,'dust');
        const doubleJump=this.jumpControl.used===MAX_JUMPS;
        this.soundFeedback(doubleJump?650:boosted?520:420);
        if(doubleJump)this.showMessage('DOUBLE JUMP!',500);
      }
    }
    const hazardTime=this.hazardClock.elapsed(time);
    if(this.player.y>675){this.respawnFromGap();if(this.complete)return}this.updateScienceFeatures(time);if(hazardTime<this.slowUntil&&!this.trapReleaseActive)this.player.setMaxVelocity(195*this.abilities.speed,900);this.updateScanner(time);
    this.moving.forEach(p=>{const minX=p.getData('minX');const maxX=p.getData('maxX');let direction=p.getData('direction');if(p.x<=minX)direction=1;if(p.x>=maxX)direction=-1;p.setData('direction',direction);p.setVelocityX(movingLedgeSpeed(this.levelCode,p.x,hazardTime,hazardTime<this.quakeUntil)*direction)});
    this.tokens.getChildren().forEach(o=>{const t=o as Phaser.Physics.Arcade.Image;if(!t.active)return;
      if(this.abilities.sampleReach>1&&t.body?.enable&&t.visible){const sample=t.body as Phaser.Physics.Arcade.Body;if(sampleInReach(this.abilities,body.center.x-sample.center.x,body.center.y-sample.center.y,(body.width+sample.width)/2,(body.height+sample.height)/2)){this.collect(t);return}}
      const phase=t.getData('phase') as number;
      t.y=t.getData('baseY')+Math.sin(time/350+phase)*7;
      const art=t.getData('artKey') as string;
      const glint=!this.reducedArtMotion.matches && (time+phase*200)%1750<155;
      const texture=glint?`${art}-glint`:art;
      if(t.texture.key!==texture)t.setTexture(texture);});
    this.antagonists.getChildren().forEach(o=>{const a=o as Phaser.Physics.Arcade.Image;if(a.active&&!a.getData('ray'))a.y=a.getData('baseY')+Math.sin(hazardTime/500+a.getData('phase'))*Math.min(22,a.getData('range'))});this.updateResearchHazards(time);this.updateVolleys(time);if(this.complete)return;
    this.updateCameraLookAhead(time,delta);
    this.updateAvatarArt(time);
    this.updateAboveScreenMarker();
    this.updateInteractions();
    if(this.paused||this.complete)return;
    this.updateBeams(time);
    this.updatePlayHud(time);
  }

  private updateAboveScreenMarker(){
    // The marker follows world X (including camera scrolling), but stays at the top of the viewport.
    const above=this.player.y+this.player.displayHeight/2<=0;
    this.aboveScreenMarker.setVisible(above);
    if(above)this.aboveScreenMarker.setX(Math.round(this.player.x/2)*2);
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
    camera.followOffset.x=cameraOffset(camera.followOffset.x,this.cameraDirection,velocity,delta);
  }

  resetCameraAtCheckpoint(x=this.checkpoint.x){
    this.cameraDirection=1;
    this.cameraTurnSince=undefined;
    const camera=this.cameras.main;
    camera.followOffset.x=-CAMERA_LOOK_AHEAD;
    camera.setScroll(Phaser.Math.Clamp(x-GAME_WIDTH/2+CAMERA_LOOK_AHEAD,0,WORLD_WIDTH-GAME_WIDTH),0);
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
    const texture=avatarTextureKey(this.avatarKey, pose || undefined, currentGraphicsMode(), key => this.textures.exists(key));
    if(this.player.texture.key!==texture){this.player.setTexture(texture);if(texture.startsWith('hd-avatar-'))this.textures.get(texture).setFilter(Phaser.Textures.FilterMode.LINEAR);}
  }

  updatePlayHud(time:number){
    const elapsed=Math.floor(this.hazardClock.elapsed(time)/1000);
    this.hud.setText(`SCORE ${this.score.toLocaleString()}`);
    this.dataHud.setText(sampleProgress(this.collected,this.route.sampleGoal)).setScale(1);if(this.dataHud.width>110)this.dataHud.setScale(110/this.dataHud.width,1);
    this.timeHud.setText(`${Math.floor(elapsed/60)}:${String(elapsed%60).padStart(2,'0')}`);
    if(this.drawnHealth!==this.health){
      drawHealth(this.healthIcons,this.health,avatarHealth(this.abilities));
      this.drawnHealth=this.health;
    }
    const scanActive=time<this.scanUntil;
    this.timerMeters.clear();
    drawTimer(this.timerMeters,25,63,scanActive?(this.scanUntil-time)/this.abilities.scanMs:time<this.scanReady?(this.scanReady-time)/this.abilities.scanReadyMs:1,scanActive?0x8deeff:0x5ce1e6);

    const jump=time<this.boostUntil;
    const shield=time<this.shieldUntil;
    const speed=time<this.speedUntil;
    const powers=[
      ...(jump?[{label:POWERUPS[this.activeJump].hud,fraction:(this.boostUntil-time)/avatarPowerMs(this.abilities,POWERUPS[this.activeJump].duration),color:0xccadff}]:[]),
      ...(shield?[{label:POWERUPS[this.activeShield].hud,fraction:(this.shieldUntil-time)/avatarPowerMs(this.abilities,POWERUPS[this.activeShield].duration),color:0x8deeff}]:[]),
      ...(speed?[{label:powerDetails(this.levelCode,this.activeSpeed).hud,fraction:(this.speedUntil-time)/avatarPowerMs(this.abilities,POWERUPS[this.activeSpeed].duration),color:0xffd166}]:[]),
      ...(this.evidenceArmed||this.time.now<this.evidenceUntil?[{label:this.evidenceArmed?'2× NEXT LAB':'2× EVIDENCE',fraction:this.evidenceArmed?1:(this.evidenceUntil-time)/avatarPowerMs(this.abilities,POWERUPS.evidence.duration),color:0xb9f58e}]:[]),
    ];
    this.powerLabels.forEach((label,i)=>{
      const power=powers[i];
      label.setVisible(Boolean(power));
      if(power)label.setText(power.label);
    });
    if(powers.length){
      // Reserve the actual touch-control area on small landscape displays.
      let right=POWER_HUD_RIGHT;
      if(isTouchLayout()){
        const controls=document.querySelector<HTMLElement>('#touch-controls .top-actions')?.getBoundingClientRect();
        const canvas=this.game.canvas.getBoundingClientRect();
        if(controls&&controls.width>0&&canvas.width>0)right=Math.min(right,(controls.left-canvas.left)*GAME_WIDTH/canvas.width-12);
      }
      const slots=powerHudLayout(this.timeHud.x+this.timeHud.displayWidth,this.powerLabels.slice(0,powers.length).map(label=>label.width),right);
      powers.forEach((power,i)=>{
        const {x,scale}=slots[i];
        this.powerLabels[i].setX(x).setScale(scale,1);
        drawTimer(this.timerMeters,x+3*scale,POWER_HUD_METER_Y,power.fraction,power.color,scale);
      });
    }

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
    if(this.evidenceArmed||this.time.now<this.evidenceUntil)cues.fillStyle(0xb9f58e).fillRect(x-3,y-40,6,6);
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
    if(!hatch)return false;
    const distance=Math.abs(this.player.x-hatch.x);
    const near=distance<=38&&Math.abs(this.player.y-ROOM_LAND_Y)<46;
    const revealed=time<this.scanUntil&&distance<240*this.abilities.scanRange;
    hatch.getAt<Phaser.GameObjects.Rectangle>(1).setVisible(near||revealed);
    this.secretHatchPrompt?.setText(near?(this.inputKind==='touch'?'Hidden hatch':this.inputKind==='gamepad'?'X  Enter':'E  Enter'):'Hidden hatch')
      .setVisible(near||revealed);
    touchControls.setEnter(near);
    return near;
  }

  enterSecretRoom(){
    const site=secretRoomSites[this.levelCode];
    if(!site||this.secretRoom)return;
    this.setGameplayPaused(true);
    this.jumpControl.reset();
    this.keyboardJumpPressed=false;
    this.clearDiscovery();
    this.secretRoom={enteredAt:this.time.now};
    this.scene.setVisible(false);
    this.input.enabled=false;
    if(this.input.keyboard)this.input.keyboard.enabled=false;
    this.scene.launch(SECRET_ROOM_SCENE,{
      level:this.levelCode,avatar:this.avatarKey,accent:site.accent,completed:this.secretRoomSolved,
      cue:(frequency:number)=>this.soundFeedback(frequency),
      award:()=>{
        if(this.secretRoomSolved)return;
        this.secretRoomSolved=true;
        this.score+=ROOM_REWARD;
        try{store.setItem('physicsQuestSecret:'+this.levelCode,'1');}catch{/* progress badge is optional if storage is unavailable */}
        this.soundFeedback(850);
      },
      leave:(portal:boolean)=>this.leaveSecretRoom(portal),
    });
  }

  leaveSecretRoom(portal:boolean){
    const room=this.secretRoom;
    const site=secretRoomSites[this.levelCode];
    if(!room||!site)return;
    this.scene.stop(SECRET_ROOM_SCENE);
    this.scene.setVisible(true);
    this.secretRoom=undefined;
    touchControls.setEnter(false);
    touchControls.show(false);
    const body=this.player.body as Phaser.Physics.Arcade.Body;
    const completeReturn=()=>{
      this.secretPortalDrop=false;
      this.setGameplayPaused(false);
      this.input.enabled=true;
      if(this.input.keyboard)this.input.keyboard.enabled=true;
      touchControls.attach(()=>this.togglePause(),()=>this.returnToMenu());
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
      completeReturn();
      this.portalGraceUntil=this.time.now+1100;
      this.showMessage('SKY PORTAL SHORTCUT',1450);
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
    const station=this.art(`station-${biomeFor(this.levelCode)}`);if(station.startsWith('hd-main-'))for(const y of heights)this.add.image(challenge.x,y-48,station).setDepth(-1);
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

  showScienceStation(){
    const challenge=scienceChallenges[this.levelCode];
    if(!challenge)return;
    const actions=challenge.options.map((label,index)=>({label,run:()=>{
      if(this.stationVisual?.classList.contains('carrier-comparison')&&!this.stationVisual.dataset.ready){
        setCardNote('Run the comparison first and watch where the carriers finish.');
        return;
      }
      if(index!==challenge.answer){
        setCardNote(challenge.hint);
        return;
      }
      if(this.stationResolved)return;
      this.stationResolved=true;
      this.score+=SCIENCE_REWARD;
      this.showDiscovery(challenge.lesson);
      this.stationMarkers.forEach(mark=>mark.setText('RESEARCH COMPLETE').setColor('#abf5d5'));
      showCard('Evidence found',challenge.result,
        `+${SCIENCE_REWARD} research points`,[{label:'Continue',run:()=>this.closeScienceStation()}]);
    }}));
    showCard(challenge.title,challenge.prompt,'',
      [...actions,{label:'Skip lab',run:()=>this.closeScienceStation()}],this.stationVisual);
  }

  closeScienceStation(){
    this.stationOpen=false;
    this.stationVisual=undefined;
    if(!this.stationResolved)this.stationMarkers.forEach(mark=>mark.setVisible(false));
    hideCard();
    this.setGameplayPaused(false);
    touchControls.show(true);
  }

  updateBeams(time:number){
    const body=this.player.body as Phaser.Physics.Arcade.Body;
    const player=new Phaser.Geom.Rectangle(body.left,body.top,body.width,body.height);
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
      if(pattern&&this.route.checkpoints.some(([x])=>Math.abs(this.player.x-x)<100))return;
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
  create(){
    this.transitMilestones=[false,false,false];
    this.evidence=0;
    super.create();
    this.curveHud=this.add.graphics().setScrollFactor(0).setDepth(101);
    this.drawCurve();
    shell.classList.add('transit-monitor-visible');
    this.events.once(Phaser.Scenes.Events.SHUTDOWN,()=>shell.classList.remove('transit-monitor-visible'));
  }
  drawCurve(){const g=this.curveHud;g.clear();g.fillStyle(0x07152f,.9).fillRoundedRect(24,110,216,60,8);for(let i=0;i<3;i++){const x=35+i*65;g.lineStyle(3,this.transitMilestones[i]?0x5ce1e6:0x7695b5);g.beginPath().moveTo(x,126).lineTo(x+15,126).lineTo(x+22,152).lineTo(x+42,152).lineTo(x+50,126).lineTo(x+60,126).strokePath()}}
  createBackground(){const enhanced=useEnhancedBackground(this.levelCode,currentGraphicsMode(),key=>this.textures.exists(key));if(enhanced)drawEnhancedTransitBackground(this);else this.starfieldBackground();const g=this.add.graphics().setDepth(1);g.lineStyle(8,0x5ce1e6,.38);const points=[[200,300],[1500,300],[1800,499],[2700,499],[3150,300],[4100,300],[4400,499],[5500,499],[5900,300],[6800,300],[7100,499],[8200,499],[8600,300],[9100,300]];g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.strokePath();[[2250,'TRANSIT 1'],[4950,'TRANSIT 2'],[7650,'TRANSIT 3']].forEach(([x,label])=>{const sx=x as number;if(enhanced)drawEnhancedTransitMarker(this,sx);else{this.add.circle(sx,330,330,0xffb13b,.34).setStrokeStyle(24,0xff6b35,.18).setDepth(-10);this.add.circle(sx-85,260,74,0x2a2444,.82).setDepth(-9);}this.add.text(sx,165,label as string,{fontFamily:'Arial, sans-serif',fontSize:'30px',fontStyle:'900',color:'#ffd166',stroke:'#07152f',strokeThickness:8}).setOrigin(.5).setDepth(2)});[[700,'OUT OF TRANSIT: FULL STARLIGHT'],[3500,'OUT OF TRANSIT'],[6200,'OUT OF TRANSIT'],[8750,'OUT OF TRANSIT']].forEach(([x,label])=>this.add.text(x as number,230,label as string,{fontFamily:'Arial, sans-serif',fontSize:'18px',fontStyle:'900',color:'#8deeff',stroke:'#07152f',strokeThickness:6}).setOrigin(.5).setDepth(2))}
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
  photonClimb(x:number){transitClimbLedges(x).forEach(([px,y])=>{this.platform(px,y,0);for(let p=0;p<4;p++)this.add.circle(px,540-p*55,5,0xfff3a5,.7).setDepth(2)})}
  buildLevel(){this.route.ground.forEach(([start,end])=>this.ground(start,610,end-start));const upper=TRANSIT_UPPER;const lower=TRANSIT_LOWER;upper.forEach(([x,y])=>{this.platform(x,y);this.token(x,y-55).setData('sampleType','full-starlight reading')});lower.forEach(([x,y])=>{this.platform(x,y);this.token(x,y-55).setData('sampleType','in-transit reading')});TRANSIT_CLIMBS.forEach(x=>this.photonClimb(x));this.addLandingMarkers();this.route.checkpoints.forEach(([x,y,respawnY])=>this.checkpointFlag(x,y,respawnY));this.powerup(3650,245,'shield','shield');this.powerup(6350,245,'boost','gravity');this.powerup(7750,445,'speed','speed');this.antagonist(2580,535,'binaryEnemy','background-binary');this.antagonist(6040,535,'noiseEnemy','stellar-noise');this.antagonist(7920,535,'glitchEnemy','systematic-noise')}
  addEvidence(key:string,label:string){this.evidence++;this.drawCurve();this.showMessage(`OBSERVATION ${this.evidence}/3: ${label}`,1800);if(key!=='transitThree')this.showDiscovery(key)}
  updateInteractions(){super.updateInteractions();if(this.complete||this.paused)return;const x=this.player.x;if(x>1850&&x<2800&&this.player.y>365&&!this.transitMilestones[0]){this.transitMilestones[0]=true;this.addEvidence('transit','STARLIGHT DIP')}if(x>4500&&x<5550&&this.player.y>365&&!this.transitMilestones[1]){this.transitMilestones[1]=true;this.addEvidence('transitTwo','SECOND STARLIGHT DIP')}if(x>7200&&x<8250&&this.player.y>365&&!this.transitMilestones[2]){this.transitMilestones[2]=true;this.addEvidence('transitThree','THIRD STARLIGHT DIP')}}
}

class NeutronScene extends LevelScene{
  levelCode='NS-1';introDiscovery='crust';missionLabel='SURFACE & CRUST DESCENT';
  constructor(){super('neutron')}
  createBackground(){
    if(drawEnhancedResearchBackground(this,this.levelCode,currentGraphicsMode())){
      const zones:[[number,number,number,string,string],...Array<[number,number,number,string,string]>]=[[0,2100,0x364d73,'ATMOSPHERE','MAGNETIC FIELD + HOT PLASMA'],[2100,4400,0x5c6077,'OUTER CRUST','IRON-RICH NUCLEI + ELECTRONS'],[4400,7000,0x65415f,'INNER CRUST','NEUTRON DRIP'],[7000,9200,0x513246,'NUCLEAR PASTA','RODS, SLABS, AND TUBES']];
      zones.forEach(([x0,x1,color,title,sub])=>{this.add.rectangle((x0+x1)/2,GAME_HEIGHT/2,x1-x0,GAME_HEIGHT,color,.10).setDepth(-10);this.regionSign(x0,title,sub)});
      return;
    }
    this.cameras.main.setBackgroundColor('#090818');const strata=this.add.graphics().setScrollFactor(.32).setDepth(1);
    for(let x=110;x<4100;x+=274){
      const y=270+Math.round(50*Math.sin(x/300));
      strata.fillStyle(0x29223e,.68).fillPoints([{x:x-55,y:y+29},{x:x-33,y:y+7},{x:x+14,y},{x:x+49,y:y+24},{x:x+39,y:y+34}],true);
      strata.lineStyle(3,0xa080ab,.2).lineBetween(x-34,y+16,x+31,y+11);
    }const zones:[[number,number,number,string,string],...Array<[number,number,number,string,string]>]=[[0,2100,0x364d73,'ATMOSPHERE','MAGNETIC FIELD + HOT PLASMA'],[2100,4400,0x5c6077,'OUTER CRUST','IRON-RICH NUCLEI + ELECTRONS'],[4400,7000,0x65415f,'INNER CRUST','NEUTRON DRIP'],[7000,9200,0x513246,'NUCLEAR PASTA','RODS, SLABS, AND TUBES']];zones.forEach(([x0,x1,color,title,sub])=>{this.add.rectangle((x0+x1)/2,GAME_HEIGHT/2,x1-x0,GAME_HEIGHT,color,.48).setDepth(0);this.regionSign(x0,title,sub)});for(let i=0;i<180;i++)this.add.circle(Phaser.Math.Between(0,WORLD_WIDTH),Phaser.Math.Between(230,560),Phaser.Math.Between(3,9),Phaser.Math.RND.pick([0xffffff,0x7ce9ff,0xff7bc7]),.32).setDepth(1)}
  token(x:number,y:number){const t=this.tokens.create(x,y,this.pickupArt('sample')) as Phaser.Physics.Arcade.Image;t.setData('baseY',y);t.setData('phase',Phaser.Math.FloatBetween(0,6.28));t.setData('artKey',t.texture.key);return t}
  buildLevel(){this.route.ground.forEach(([start,end])=>this.ground(start,610,end-start));const ledges=NS1_LEDGES;ledges.forEach(([x,y,m])=>{this.platform(x,y,m);this.token(x,y-55)});this.route.checkpoints.forEach(([x,y,respawnY])=>this.checkpointFlag(x,y,respawnY));this.powerup(3250,540,'shield','shield');this.powerup(6350,540,'speed','speed');this.powerup(8050,540,'boost','gravity');this.addNeutronEncounters('NS-1','crustEnemy')}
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
  createBackground(){
    this.cameras.main.setBackgroundColor('#050a18');
    const enhanced=drawEnhancedResearchBackground(this,this.levelCode,currentGraphicsMode());
    if(!enhanced)drawMainParallax(this,'core',0x7ce9ff,WORLD_WIDTH,GAME_WIDTH);
    const zones:Array<[number,number,number,string,string]>=[[0,2300,0x203d68,'OUTER CORE','SUPERFLUID NEUTRONS'],[2300,4600,0x1c4966,'QUANTIZED VORTICES','ROTATION IN A SUPERFLUID'],[4600,6900,0x3c285d,'INNER CORE','EXTREME-DENSITY MATTER'],[6900,9200,0x5a214e,'OPEN QUESTION','HYPERONS OR QUARKS?']];
    zones.forEach(([x0,x1,color,title,sub])=>{this.add.rectangle((x0+x1)/2,GAME_HEIGHT/2,x1-x0,GAME_HEIGHT,color,enhanced ? .10 : .23).setDepth(enhanced?-10:0);this.regionSign(x0,title,sub)});
  }
  token(x:number,y:number){const t=this.tokens.create(x,y,this.pickupArt('sample')) as Phaser.Physics.Arcade.Image;t.setData('baseY',y);t.setData('phase',Phaser.Math.FloatBetween(0,6.28));t.setData('artKey',t.texture.key);return t}
  buildLevel(){this.route.ground.forEach(([start,end])=>this.ground(start,610,end-start));const ledges=NS2_LEDGES;ledges.forEach(([x,y,m])=>{this.platform(x,y,m);this.token(x,y-55)});this.route.checkpoints.forEach(([x,y,respawnY])=>this.checkpointFlag(x,y,respawnY));this.powerup(3250,540,'shield','shield');this.powerup(5850,540,'boost','gravity');this.powerup(8050,540,'speed','speed');this.addNeutronEncounters('NS-2','vortexEnemy')}
  updateInteractions(){super.updateInteractions();const x=this.player.x;if(x>2600)this.showDiscovery('pulsar');if(x>2500)this.showDiscovery('superfluid');if(x>4850)this.showDiscovery('innerCore');if(x>7200)this.showDiscovery('coreUncertainty')}
}

class ResearchScene extends LevelScene{
  zones:ResearchZone[]=[];palette=0x5ce1e6;variant=0;lab=false;
  createBackground(){
    this.cameras.main.setBackgroundColor(this.lab?'#11152d':'#071f25');
    const enhanced=drawEnhancedResearchBackground(this,this.levelCode,currentGraphicsMode());
    if(!enhanced)drawMainParallax(this,this.lab?'lab':'molecule',this.palette,WORLD_WIDTH,GAME_WIDTH);
    const g=this.add.graphics().setDepth(enhanced?-10:0);for(const z of this.zones){g.fillStyle(z.color,enhanced ? .10 : .23).fillRect(z.start,0,z.end-z.start,GAME_HEIGHT);this.regionSign(z.start,z.title,z.subtitle);}
  }
  token(x:number,y:number){const t=this.tokens.create(x,y,this.pickupArt('sample')) as Phaser.Physics.Arcade.Image;t.setTint(this.palette).setData('baseY',y).setData('phase',Phaser.Math.FloatBetween(0,6.28));t.setData('artKey',t.texture.key);return t}
  buildLevel(){
    this.route.ground.forEach(([a,b])=>this.ground(a,610,b-a));makeResearchLedges(this.variant).forEach(([x,y,m],i)=>{this.platform(x,y,m);const t=this.token(x,y-55);if(this.levelCode==='CM-2')t.setTint(i%2?0xff8bcf:0x7ce9ff);
      const zone=this.zones.find(zone=>x>=zone.start&&x<zone.end);
      if(this.levelCode==='CM-1'&&zone?.lesson==='packing')t.setData('sampleType','ordered-packing reading');
      if(this.levelCode==='CM-1'&&zone?.lesson==='disorder')t.setData('sampleType','disorder reading');
      if(this.levelCode==='CM-2'&&zone?.lesson==='hopping')t.setData('sampleType','hopping reading');
      if(this.levelCode==='CM-2'&&zone?.lesson==='disorder')t.setData('sampleType','charge-trap reading');});
    for(const [x,y,m] of researchRouteLedges[this.levelCode]??[]){
      this.platform(x,y,m);
      this.token(x,y-55);
    }
    if(this.levelCode==='PER-1')this.token(5110,535);
    this.route.checkpoints.forEach(([x,y,respawnY])=>this.checkpointFlag(x,y,respawnY));this.powerup(1550,535,'shield','shield');this.powerup(4100,535,'boost','gravity');this.powerup(this.levelCode==='CM-2'?4665:6000,535,'speed','speed');
    const type=this.levelCode==='CM-1'?'molecular-disorder':this.levelCode==='CM-2'?'charge-trap':this.levelCode==='PER-1'?'measurement-noise':'misconception';[1650,3300,5000,7850].forEach((x,i)=>this.antagonist(x,535,i%2?'noiseEnemy':'glitchEnemy',type,14));
    this.scienceMilestones=this.zones.slice(1).filter(z=>z.lesson).map(z=>({x:z.start+180,key:z.lesson}));this.add.text(9020,438,this.levelCode==='CM-2'?'ORGANIC SOLAR CELL':'RESEARCH STATION',{fontFamily:'Arial, sans-serif',fontSize:'16px',fontStyle:'900',color:'#ffd166',stroke:'#07152f',strokeThickness:5}).setOrigin(.5);
  }
}
class MolecularScene extends ResearchScene{
  levelCode='CM-1';introDiscovery='conjugation';missionLabel='MOLECULAR MATERIALS';variant=0;palette=0x7be4b1;
  zones=[{start:0,end:2300,title:'CONJUGATED CHAINS',subtitle:'ELECTRONIC STATES IN ORGANIC MOLECULES',color:0x173c39,lesson:'conjugation'},{start:2300,end:4600,title:'ORDERED PACKING',subtitle:'MOLECULAR ALIGNMENT • EASIER TRANSPORT',color:0x295c43,lesson:'packing'},{start:4600,end:6900,title:'DISORDERED PACKING',subtitle:'STRUCTURAL DEFECTS • LOWER MOBILITY',color:0x403956,lesson:'disorder'},{start:6900,end:9200,title:'MATERIAL DESIGN',subtitle:'CONNECT STRUCTURE TO PROPERTIES',color:0x225451,lesson:''}];
  constructor(){super('molecules')}
  createScienceFeatures(){this.scienceZone(3150,850,'HIGH MOBILITY • RUN FASTER',0x7be4b1);this.scienceZone(4900,700,'LOW MOBILITY • RUN SLOWER',0xff8bcf);this.scienceZone(7650,700,'ORDERED PATH • RUN FASTER',0x7be4b1)}
  updateScienceFeatures(time:number){super.updateScienceFeatures(time);const x=this.player.x;if(x>2725&&x<3575||x>7300&&x<8000)this.player.setMaxVelocity((time<this.speedUntil?410:340)*this.abilities.speed,900);if(x>4550&&x<5250)this.player.setMaxVelocity((time<this.speedUntil?410:250)*this.abilities.speed,900)}
}
class ChargeScene extends ResearchScene{
  levelCode='CM-2';introDiscovery='field';missionLabel='CHARGE TRANSPORT';variant=1;palette=0x73caff;
  zones=[{start:0,end:2300,title:'ELECTRIC FIELD',subtitle:'POSITIVE AND NEGATIVE CHARGE',color:0x183b59,lesson:'field'},{start:2300,end:4600,title:'HOPPING TRANSPORT',subtitle:'LOCALIZED ELECTRONIC STATES',color:0x26464d,lesson:'hopping'},{start:4600,end:6900,title:'CHARGE TRAPS',subtitle:'DISORDER CAN LOWER MOBILITY',color:0x493758,lesson:'disorder'},{start:6900,end:9200,title:'DONOR–ACCEPTOR',subtitle:'CHARGE SEPARATION AND COLLECTION',color:0x274e68,lesson:'interface'}];
  constructor(){super('charge')}
  createScienceFeatures(){this.scienceZone(1540,600,'ELECTRIC FIELD • PUSHES YOU RIGHT',0x7ce9ff,'field');this.scienceZone(3300,650,'ENERGY LEDGES • JUMP BETWEEN STATES',0xffd166);this.scienceZone(5050,650,'CHARGE TRAPS • RUN SLOWER',0xff8bcf);this.scienceZone(7750,700,'FIELD ASSIST • RUN FASTER',0x7ce9ff)}
  updateScienceFeatures(time:number){super.updateScienceFeatures(time);const x=this.player.x,b=this.player.body as Phaser.Physics.Arcade.Body;if((x>1240&&x<1840)||(x>7400&&x<8100)){this.player.setMaxVelocity(345*this.abilities.speed,900);if(!b.blocked.down)b.setAccelerationX(b.acceleration.x+120)}if(x>4725&&x<5375&&!this.trapReleaseActive)this.player.setMaxVelocity(245*this.abilities.speed,900)}
}
class MotionScene extends ResearchScene{
  levelCode='PER-1';introDiscovery='motion';missionLabel='MOTION LABORATORY';variant=2;palette=0xffd166;lab=true;graph!:Phaser.GameObjects.Graphics;graphLabel!:Phaser.GameObjects.Text;history:number[]=[];nextSample=0;
  zones=[{start:0,end:2300,title:'POSITION & TIME',subtitle:'MEASURE WHERE YOU ARE',color:0x263450,lesson:'motion'},{start:2300,end:4600,title:'CONSTANT VELOCITY',subtitle:'EQUAL DISTANCES IN EQUAL TIMES',color:0x2f4761,lesson:''},{start:4600,end:6900,title:'ACCELERATION',subtitle:'VELOCITY CHANGES WITH TIME',color:0x4a385b,lesson:'acceleration'},{start:6900,end:9200,title:'PROJECTILE MOTION',subtitle:'JUMP AND STUDY THE TRAJECTORY',color:0x3c4c54,lesson:'projectile'}];
  constructor(){super('motion')}
  create(){this.history=[];this.nextSample=0;super.create();this.graph=this.add.graphics().setPosition(990,0).setScrollFactor(0).setDepth(101);this.graphLabel=this.add.text(1022,116,'POSITION vs TIME',{fontFamily:'Arial, sans-serif',fontSize:'13px',fontStyle:'900',color:'#d8f8ff'}).setScrollFactor(0).setDepth(102)}
  createScienceFeatures(){this.scienceZone(3150,800,'CONSTANT VELOCITY • STEADY LEDGES',0xffd166);this.scienceZone(5300,750,'ACCELERATION • LEDGES CHANGE SPEED',0xffd166);this.scienceZone(7650,750,'PROJECTILE MOTION • FOLLOW YOUR JUMP ARC',0x7ce9ff)}
  update(time:number,delta:number){super.update(time,delta);if(this.paused||this.complete||!this.graph||time<this.nextSample)return;this.nextSample=time+160;const b=this.player.body as Phaser.Physics.Arcade.Body;this.history.push(this.player.x);if(this.history.length>45)this.history.shift();const g=this.graph;g.clear();g.fillStyle(0x07152f,.9).fillRoundedRect(24,109,240,115,8);g.lineStyle(1,0x7695b5).lineBetween(39,204,251,204).lineBetween(39,204,39,144);const lo=Math.min(...this.history),hi=Math.max(lo+300,...this.history);g.lineStyle(2,0xffd166);g.beginPath();this.history.forEach((x,i)=>{const px=40+i*210/44,py=203-(x-lo)/(hi-lo)*58;if(i)g.lineTo(px,py);else g.moveTo(px,py)});g.strokePath();this.graphLabel.setText(`POSITION vs TIME  •  v = ${Math.round(b.velocity.x)} px/s`);}
}
class LearningScene extends ResearchScene{
  levelCode='PER-2';introDiscovery='evidence';missionLabel='LEARNING THROUGH DISCOVERY';variant=3;palette=0xe6a5ff;lab=true;completedExperiments=new Set<number>();experimentPanel?:Phaser.GameObjects.Container;experimentOpen=false;experimentIndex=-1;pendingExperiment=-1;experimentPhase=0;prevChoiceA=false;prevChoiceAxis=0;
  zones=[{start:0,end:2300,title:'PREDICT',subtitle:'WHAT DO YOU THINK WILL HAPPEN?',color:0x443554,lesson:'evidence'},{start:2300,end:4600,title:'OBSERVE',subtitle:'TEST YOUR MODEL AGAINST EVIDENCE',color:0x34526a,lesson:''},{start:4600,end:6900,title:'EXPLAIN',subtitle:'CONNECT EVIDENCE TO PHYSICS',color:0x4d365d,lesson:''},{start:6900,end:9200,title:'REVISE & REFLECT',subtitle:'GOOD SCIENCE WELCOMES NEW EVIDENCE',color:0x334e58,lesson:''}];
  constructor(){super('discovery')}
  create(){this.completedExperiments.clear();this.experimentPanel=undefined;this.experimentOpen=false;this.experimentIndex=-1;this.pendingExperiment=-1;this.experimentPhase=0;super.create();this.input.keyboard?.on('keydown-ONE',()=>this.answer(0));this.input.keyboard?.on('keydown-TWO',()=>this.answer(1));this.input.keyboard?.on('keydown-ENTER',(event:KeyboardEvent)=>{if(!event.repeat&&!(event.target instanceof HTMLButtonElement))activateCardSelection()})}
  createScienceFeatures(){EXPERIMENTS.forEach((e,i)=>{const station=this.art('station-lab');if(station.startsWith('hd-main-'))this.add.image(e.x,490,station).setDepth(-1);else this.add.rectangle(e.x,490,120,110,0x253956,.9).setStrokeStyle(3,0xe6a5ff).setDepth(3);this.add.text(e.x,465,`LAB ${i+1}`,{fontFamily:'Arial, sans-serif',fontSize:'18px',fontStyle:'900',color:'#ffd166'}).setOrigin(.5).setDepth(4);this.add.text(e.x,500,'PREDICT & TEST',{fontFamily:'Arial, sans-serif',fontSize:'12px',color:'#fff'}).setOrigin(.5).setDepth(4)})}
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
    showCard(experiment.title, prompt, predict ? '' : experiment.observation, options.map((label, i) => ({ label, run: () => this.answer(i) })));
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
      const reward=this.evidenceArmed?1000:500;
      this.evidenceArmed=false;this.evidenceUntil=0;
      this.score+=reward;
      scorePopup(this,this.player.x,this.player.y,reward);
      this.showMessage(`EVIDENCE-BASED EXPLANATION  +${reward}`,1600);
      this.soundFeedback(850);
    }else{
      this.showMessage(`CORRECT EXPLANATION: ${experiment.explanations[experiment.answer]}`,2500);
    }
  }
  update(time:number,delta:number){const pad=firstConnected(this.input.gamepad?.gamepads);if(!isPortraitTouch()&&this.experimentOpen&&this.experimentPhase!==2){const axis=pad?.axes[0]?.getValue()??0;const direction=axis>.5||pad?.right?1:axis<-.5||pad?.left?-1:0;const a=Boolean(pad?.A);if(direction&&direction!==this.prevChoiceAxis)moveCardSelection(direction);if(a&&!this.prevChoiceA)activateCardSelection();this.prevChoiceA=a;this.prevChoiceAxis=direction}super.update(time,delta)}
}
const config:Phaser.Types.Core.GameConfig={type:Phaser.AUTO,parent:'game',width:GAME_WIDTH,height:GAME_HEIGHT,backgroundColor:'#050a20',pixelArt:true,roundPixels:true,audio:{disableWebAudio:true},physics:{default:'arcade',arcade:{gravity:{x:0,y:1450},debug:false}},scale:{mode:Phaser.Scale.FIT,autoCenter:Phaser.Scale.CENTER_BOTH},scene:[BootScene,MenuScene,LevelScene,TransitScene,NeutronScene,CoreScene,MolecularScene,ChargeScene,MotionScene,LearningScene,SecretRoomScene],input:{gamepad:true,windowEvents:false}};
const game = new Phaser.Game(config);
const playfield = document.querySelector<HTMLElement>('#game')!;
game.events.once(Phaser.Core.Events.READY, () => {
  const observer = new ResizeObserver(() => {
    if (game.scale.getParentBounds()) game.scale.refresh();
  });
  observer.observe(playfield);
  game.events.once(Phaser.Core.Events.DESTROY, () => observer.disconnect());
});
