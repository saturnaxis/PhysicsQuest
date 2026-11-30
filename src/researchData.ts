import {GROUND_SEGMENTS,type Discovery} from './gameData';

export type ResearchZone={start:number;end:number;title:string;subtitle:string;color:number;lesson:string};
export const RESEARCH_LESSONS:Record<string,Discovery>={
  conjugation:{title:'Conjugated molecules',body:'In organic semiconductors, alternating bonds can allow electronic charge to spread over parts of a molecule. Molecular structure influences electrical properties.',arcade:'The giant connected molecules and platforms represent microscopic structure, not literal tracks for electrons.'},
  packing:{title:'Molecular packing',body:'How molecules pack together can affect how easily charge moves between them. Ordered packing can favor transport, but the details depend on the material.',arcade:'The slow and fast zones model differences in mobility, not a person moving inside a molecule.'},
  disorder:{title:'Disorder and defects',body:'Variations in molecular arrangement and energy can impede charge transport. Researchers study how processing changes this disorder.',arcade:'The obstacles symbolize disruptions to charge transport.'},
  field:{title:'Electric fields',body:'Electric fields exert forces on charged particles. Electrons and positive holes respond in opposite directions.',arcade:'The runner represents a positive carrier in field zones; the directional boost is an exaggerated model.'},
  hopping:{title:'Charge hopping and trapping',body:'In many organic semiconductors, charge can transfer between localized states. A trap can hold a carrier temporarily and reduce mobility.',arcade:'Jumping between energy ledges and slowing near traps are analogies for electronic transport.'},
  interface:{title:'Donor–acceptor interfaces',body:'In an organic solar cell, light can create a bound electron–hole pair. Interfaces can help separate charges, which must then reach electrodes.',arcade:'Collecting electron and hole symbols and arriving at a device represents charge collection.'},
  motion:{title:'Position and velocity',body:'Position tells us where an object is; velocity tells us how position changes with time. A position–time graph has slope equal to velocity.',arcade:'The live graph uses game coordinates and game time, not laboratory meters.'},
  acceleration:{title:'Acceleration',body:'Acceleration describes how velocity changes with time. An object can have nonzero velocity and zero acceleration.',arcade:'Different moving ledges model constant and changing speed.'},
  projectile:{title:'Projectile motion',body:'Ignoring air resistance, horizontal velocity stays constant while gravity changes vertical velocity. A projectile follows a curved path.',arcade:'The lion can steer and double jump, unlike an ordinary ballistic projectile.'},
  evidence:{title:'Prediction, observation, explanation',body:'Physics education researchers study how learners reason. Predicting an outcome, observing evidence, and explaining it can reveal and refine a mental model.',arcade:'The mini experiments are simplified learning activities, not measurements of an individual student’s ability.'}
};
export const makeResearchLedges=(variant:number)=>GROUND_SEGMENTS.flatMap(([start,end],i)=>[[start+205,490-(i%3)*25,0],[end-155,435-((i+variant)%3)*25,(i+variant)%3===1?65:0]] as [number,number,number][]);
// Side routes offer extra samples. The main floor and its checkpoints stay fixed on replays.
export const researchRouteLedges: Readonly<Record<string, readonly (readonly [number, number, number])[]>> = {
  'CM-1': [[2650,514,0],[2790,445,0],[2940,375,0],[3100,345,0]],
  'CM-2': [[1980,492,0],[2130,400,0],[2280,343,0]],
  'PER-1': [[5620,523,0],[5875,407,50],[6090,335,75],[6250,290,0]],
  'PER-2': [[1110,487,0],[1300,385,0],[1550,478,0],[1830,385,0]],
};

export const EXPERIMENTS=[
  {x:650,title:'FALLING OBJECTS',prediction:'Without air resistance, which object reaches the floor first?',options:['Heavier object','Both together'],correct:1,observation:'Both reach the floor together.',explanation:'Why do they arrive together?',explanations:['Same gravitational acceleration','Heavier objects have no gravity'],answer:0},
  {x:4900,title:'CONSTANT VELOCITY',prediction:'A cart rolls at constant velocity. What is its net force?',options:['Zero','Forward push'],correct:0,observation:'The cart covers equal distances in equal times.',explanation:'What does the observation tell us?',explanations:['Velocity is changing','Acceleration is zero'],answer:1},
  {x:7680,title:'ACTION AND REACTION',prediction:'A light and a heavy cart are pushed apart by an ideal massless spring. Which feels the larger spring force?',options:['The heavier cart','Neither; equal magnitude'],correct:1,observation:'The ideal spring exerts equal and opposite forces on the carts.',explanation:'Which two forces form a Newton’s third-law pair?',explanations:['Spring on light cart and light cart on spring','Spring on light cart and spring on heavy cart'],answer:0}
] as const;
