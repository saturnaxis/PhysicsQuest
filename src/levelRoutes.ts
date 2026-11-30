import { TRANSIT_CHECKPOINTS, WORLD_WIDTH } from './gameData';

export type GroundRange = readonly [start: number, end: number];
export type RouteCheckpoint = readonly [x: number, bannerY: number, respawnY: number];
type LevelRoute = {
  ground: readonly GroundRange[];
  checkpoints: readonly RouteCheckpoint[];
  sampleGoal: number;
  bonusSites: readonly number[];
  identity: string;
};

function route(gaps: readonly GroundRange[], flags: readonly number[], sampleGoal: number, bonusSites: readonly number[], identity: string): LevelRoute {
  const ground: GroundRange[] = [];
  let start = 0;
  for (const [left, right] of gaps) {
    ground.push([start, left]);
    start = right;
  }
  ground.push([start, WORLD_WIDTH]);
  return { ground, checkpoints: flags.map(x => [x, 540, x===7140 ? 430 : 500]), sampleGoal, bonusSites, identity };
}

export const levelRoutes: Readonly<Record<string, LevelRoute>> = {
  'EXO-1': route([[920,1080],[1860,2025],[2690,2860],[3660,3860],[4490,4640],[5380,5560],[6340,6500],[7330,7490],[8170,8330]],
    [2280,4680,7140], 14, [1370,4860,6900], 'Planet-hopping jumps'),
  'EXO-2': {
    ...route([[960,1090],[1810,1980],[2720,2940],[3980,4150],[4450,4590],[5400,5530],[6860,7050],[8170,8330]],
      [], 18, [1180,4270,6960], 'High and low transit routes'),
    checkpoints: TRANSIT_CHECKPOINTS,
  },
  'NS-1': route([[1040,1170],[1870,2040],[2760,2930],[3590,3780],[4490,4650],[5450,5610],[7270,7470],[8140,8330]],
    [2210,4990,6950], 14, [1250,4770], 'Crust crossings and narrow shelves'),
  'NS-2': route([[940,1120],[1840,2040],[2740,2920],[3670,3830],[4460,4640],[5490,5670],[6340,6510],[7260,7430],[8180,8330]],
    [2540,4770,7230], 15, [1260,4140,8580], 'Currents and moving ledges'),
  'CM-1': route([[1250,1400],[2210,2340],[3590,3750],[4500,4660],[6450,6570],[7200,7380]],
    [1920,4730,7520], 13, [1210,3790,7910], 'Ordered runs and broken packing'),
  'CM-2': route([[880,1010],[1960,2080],[2810,2950],[3680,3870],[4510,4650],[5520,5660],[7420,7560]],
    [2140,4730,7150], 14, [1320,3900,8020], 'Field corridors and trap banks'),
  'PER-1': route([[1110,1230],[2640,2800],[3580,3730],[4500,4680],[5450,5640],[6340,6520],[7400,7540]],
    [2440,4780,7170], 14, [1350,4150,8140], 'Long motion tracks and moving steps'),
  'PER-2': route([[960,1080],[1930,2050],[2800,2940],[3670,3800],[5460,5620],[7300,7440],[8220,8330]],
    [2200,4440,7550], 12, [1280,3950,8630], 'Lab bays with short crossings'),
};

