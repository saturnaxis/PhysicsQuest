// Fictional arcade telegraphs. All lengths and times below are game units,
// not physical radiation ranges, speeds, doses, or shielding requirements.
export type RayKind='alpha'|'beta'|'gamma'|'infrared'|'xray';
export type EnemyMotion='patrol'|'emerge'|'oscillate'|'blink'|'trap';
export const RAYS:Record<RayKind,{label:string;symbol:string;color:number;shape:'particle'|'wave'|'pulse';description:string}>={
  alpha:{label:'ALPHA',symbol:'α',color:0xffd166,shape:'particle',description:'Alpha particles are helium nuclei.'},
  beta:{label:'BETA',symbol:'β',color:0x5ce1e6,shape:'particle',description:'Beta radiation consists of electrons or positrons.'},
  gamma:{label:'GAMMA',symbol:'γ',color:0xc69cff,shape:'wave',description:'Gamma rays are electromagnetic radiation associated with nuclear transitions.'},
  infrared:{label:'INFRARED',symbol:'IR',color:0xff9860,shape:'wave',description:'Infrared light can reveal molecular vibrations.'},
  xray:{label:'X-RAY',symbol:'X',color:0xaeeaff,shape:'pulse',description:'X-rays can probe material structure.'}
};
export const RESEARCH_ENEMIES:Record<string,ReadonlyArray<{kind:RayKind;motion:EnemyMotion;name:string}>>={
  'NS-1':[{kind:'alpha',motion:'emerge',name:'Alpha emitter'},{kind:'beta',motion:'oscillate',name:'Beta emitter'},{kind:'xray',motion:'emerge',name:'X-ray emitter'},{kind:'gamma',motion:'blink',name:'Gamma emitter'}],
  'NS-2':[{kind:'beta',motion:'patrol',name:'Beta emitter'},{kind:'infrared',motion:'oscillate',name:'Infrared emitter'},{kind:'gamma',motion:'emerge',name:'Gamma emitter'},{kind:'xray',motion:'blink',name:'X-ray emitter'}],
  'CM-1':[{kind:'infrared',motion:'emerge',name:'Molecular vibration'},{kind:'xray',motion:'patrol',name:'Molecular defect'},{kind:'infrared',motion:'oscillate',name:'Vibration probe'},{kind:'xray',motion:'emerge',name:'Structure probe'}],
  'CM-2':[{kind:'infrared',motion:'trap',name:'Charge trap'},{kind:'xray',motion:'oscillate',name:'Recombination hazard'},{kind:'infrared',motion:'emerge',name:'Vibration probe'},{kind:'xray',motion:'patrol',name:'Structure probe'}],
  'PER-1':[{kind:'alpha',motion:'patrol',name:'Rolling cart'},{kind:'beta',motion:'oscillate',name:'Oscillator'},{kind:'gamma',motion:'emerge',name:'Pulsing source'},{kind:'infrared',motion:'blink',name:'Thermal signal'}],
  'PER-2':[{kind:'beta',motion:'patrol',name:'Misconception'},{kind:'xray',motion:'blink',name:'Measurement glitch'},{kind:'alpha',motion:'emerge',name:'Particle source'},{kind:'gamma',motion:'oscillate',name:'Wave signal'}]
};
type EmitterTiming = { rest: number; warning: number; active: number; recovery: number };
const DEFAULT_EMITTER_TIMING: EmitterTiming = { rest: 2600, warning: 1100, active: 1000, recovery: 1300 };
const emitterRhythms: Record<RayKind, EmitterTiming> = {
  alpha: { rest: 2450, warning: 1150, active: 850, recovery: 1300 },
  beta: { rest: 2050, warning: 1100, active: 900, recovery: 1300 },
  gamma: { rest: 2800, warning: 1450, active: 1300, recovery: 1550 },
  infrared: { rest: 2250, warning: 1300, active: 1150, recovery: 1300 },
  xray: { rest: 2650, warning: 1250, active: 850, recovery: 1400 },
};

export function emitterTiming(kind: RayKind) {
  return emitterRhythms[kind];
}

function emitterAge(elapsed: number, offset: number, timing: EmitterTiming) {
  const period = timing.rest + timing.warning + timing.active + timing.recovery;
  return ((elapsed + offset) % period + period) % period;
}

export function rayPhase(elapsed: number, offset = 0, timing = DEFAULT_EMITTER_TIMING) {
  const age = emitterAge(elapsed, offset, timing);
  const start = timing.rest + timing.warning;
  return age < timing.rest ? 'rest' : age < start ? 'warning' : age < start + timing.active ? 'active' : 'recovery';
}

export function rayProgress(elapsed: number, offset = 0, timing = DEFAULT_EMITTER_TIMING) {
  return Math.max(0, Math.min(1, (emitterAge(elapsed, offset, timing) - timing.rest - timing.warning) / timing.active));
}
export const secretCollisionEnabled=(revealed:boolean)=>revealed;

// The first descent introduces one hazard at a time. Core sectors put beams
// and emitters in the same stretch as moving ledges, with staggered phases.
export const NEUTRON_ENCOUNTERS = {
  'NS-1': {
    emitters: [1470, 4130, 5720, 7820],
    beams: [
      {x: 3120, length: 470, offset: 0, safeMs: 3400, warningMs: 1650, activeMs: 950},
      {x: 6030, length: 490, offset: 1800, safeMs: 3200, warningMs: 1400, activeMs: 1350},
    ],
  },
  'NS-2': {
    emitters: [1540, 3480, 5960, 7820],
    beams: [
      {x: 3410, length: 520, offset: 1200, safeMs: 2700, warningMs: 1250, activeMs: 1750},
      {x: 5900, length: 530, offset: 2350, safeMs: 2600, warningMs: 1250, activeMs: 1850},
    ],
  },
} as const;

export type NeutronLevel = keyof typeof NEUTRON_ENCOUNTERS;
export type NeutronBeam = (typeof NEUTRON_ENCOUNTERS)[NeutronLevel]['beams'][number];

export function neutronSweep(elapsed: number, beam: NeutronBeam, reverse: boolean) {
  const period = beam.safeMs + beam.warningMs + beam.activeMs;
  const cycle = (Math.max(0, elapsed) + beam.offset) % period;
  const activeTime = cycle - beam.safeMs - beam.warningMs;
  const active = activeTime >= 0;
  const warning = !active && cycle >= beam.safeMs;
  const direction = reverse ? -1 : 1;
  const angle = 90 + direction * (45 - 90 * Math.max(0, activeTime) / beam.activeMs);
  return {active, warning, angle};
}

export const PULSAR_HALO_HALF_ANGLE = 13;
export const PULSAR_CORE_HALF_ANGLE = 5;

export function pulsarCone(x: number, y: number, length: number, angle: number, halfAngle: number) {
  const left = (angle - halfAngle) * Math.PI / 180;
  const right = (angle + halfAngle) * Math.PI / 180;
  return {
    x1:x, y1:y,
    x2:x+Math.cos(left)*length, y2:y+Math.sin(left)*length,
    x3:x+Math.cos(right)*length, y3:y+Math.sin(right)*length,
  };
}

export function canStomp(motion?: EnemyMotion) {
  return motion === undefined || motion === 'patrol' || motion === 'oscillate';
}
