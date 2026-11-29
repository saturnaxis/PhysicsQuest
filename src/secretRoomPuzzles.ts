export type RoomStage = {
  task: string;
  pads: readonly string[];
  answer: number;
  hint: string;
};

type RoomPuzzle = {
  title: string;
  climb: readonly (readonly [x: number, top: number, width: number])[];
  switches: readonly (readonly [x: number, top: number])[];
  clue: string;
  stages: readonly RoomStage[];
  complete: string;
};

export const roomPuzzles: Readonly<Record<string, RoomPuzzle>> = {
  'EXO-1': {
    title: 'Planet Archive',
    climb: [[192,490,100],[348,388,112],[497,284,140]],
    switches: [[748,551],[958,551]],
    clue: 'The wall chart shows a small world and a big world.',
    stages: [{task:'Jump onto the SMALL planet switch.', pads:['Big planet','Small planet'], answer:1, hint:'Look for the smaller disk.'}],
    complete: 'Small world archived. Its radius is shorter.',
  },
  'EXO-2': {
    title: 'Lost Signal Relay',
    climb: [[230,498,132],[420,498,132],[595,401,125]],
    switches: [[810,551],[1000,495]],
    clue: 'The log shows dips on days 2 and 4. They repeat every 2 days.',
    stages: [{task:'Jump onto the day of the next dip.', pads:['Day 6','Day 8'], answer:0, hint:'Count two days forward from day 4.'}],
    complete: 'The relay caught the dip on day 6.',
  },
  'NS-1': {
    title: 'Pasta Cavern',
    climb: [[199,490,84],[358,404,95],[207,302,100]],
    switches: [[650,551],[830,551],[1010,551]],
    clue: 'Scan the wide, flat bridge slot.',
    stages: [{task:'Jump onto the piece that fits the flat slot.', pads:['Gnocchi','Spaghetti','Lasagna'], answer:2, hint:'A flat sheet covers the gap.'}],
    complete: 'Bridge fitted. Sheets are one proposed shape of nuclear matter.',
  },
  'NS-2': {
    title: 'Vortex Chamber',
    climb: [[223,494,150],[392,388,105],[558,298,112]],
    switches: [[723,477],[972,551]],
    clue: 'FAST has four rings. SLOW has two rings.',
    stages: [{task:'Jump onto the switch with more rings.', pads:['Four rings','Two rings'], answer:0, hint:'Count the rings on each switch.'}],
    complete: 'Chamber started. The faster model has more vortices.',
  },
  'CM-1': {
    title: 'Molecular Workshop',
    climb: [[234,509,142],[414,435,142],[611,365,142]],
    switches: [[801,497],[1001,551]],
    clue: 'A charge needs an unbroken path to the contact.',
    stages: [{task:'Jump onto the link with no break.', pads:['Broken link','Joined link'], answer:1, hint:'Look for one continuous line.'}],
    complete: 'The charge reached the contact.',
  },
  'CM-2': {
    title: 'Solar Cell Service Bay',
    climb: [[236,510,128],[410,417,108],[575,417,103]],
    switches: [[760,473],[960,473]],
    clue: 'The positive hole h⁺ follows the electric field arrow.',
    stages: [{task:'Send the hole to the LEFT contact.', pads:['Field right →','Field left ←'], answer:1, hint:'Choose the arrow pointing toward the left contact.'}],
    complete: 'The hole reached the left contact. The electron moved the other way.',
  },
  'PER-1': {
    title: 'Graph Track',
    climb: [[233,501,149],[432,397,117],[613,298,130]],
    switches: [[798,475],[990,551]],
    clue: 'The target position graph is flat. The cart stays in one place.',
    stages: [{task:'Jump onto the switch that matches the graph.', pads:['Wait','Move'], answer:0, hint:'A flat position graph means the cart waits.'}],
    complete: 'Trace matched. The cart stayed still.',
  },
  'PER-2': {
    title: 'Fair Test Room',
    climb: [[217,496,114],[368,388,104],[507,337,125]],
    switches: [[729,551],[930,490]],
    clue: 'Trial A used a gentle ramp and Cart A. Change only the ramp.',
    stages: [
      {task:'Choose a steeper ramp.', pads:['Steep ramp','Gentle ramp'], answer:0, hint:'The ramp is the part you want to change.'},
      {task:'Use the SAME cart as trial A.', pads:['Cart B','Cart A'], answer:1, hint:'The trial card shows Cart A.'},
    ],
    complete: 'Fair test ready. Only the ramp changed.',
  },
};

export function isStomp(jumped: boolean, velocityY: number, feet: number, padTop: number) {
  return jumped && velocityY > 90 && feet >= padTop && feet <= padTop + 20;
}

// Shared geometry makes route constraints explicit and regression-testable.
export const ARCHIVE_DIVIDER = { x:1365, y:430, width:40, height:290 } as const;
export const ARCHIVE_GATE = { x:1520, y:0, width:16, height:720 } as const;
export const ARCHIVE_LEDGE_LAYOUT = [
  [273,512,136],[427,446,124],[555,474,134],
  [726,377,128],[905,340,132],[1088,364,136],[1270,376,132],
  [732,535,142],[918,523,136],[1100,540,134],[1280,542,126],[1437,445,142],
] as const;
export const ROOM_SCAN_MS=6000;
export const PASTA_FEEDBACK = ['Lumps roll through the flat slot!', 'Thin rods leave gaps in a wide flat slot!'] as const;

export function archiveRouteContact(x:number,feet:number,upperRoute:boolean) {
  if(x>660&&x<1190&&feet>500)return { upperRoute:false, action:'none' as const };
  if(x>660&&x<1156&&feet<400)return { upperRoute:true, action:'none' as const };
  if(x>1215&&x<1340&&Math.abs(feet-542)<=5)return { upperRoute:false, action:'return' as const };
  if(upperRoute&&x>1215&&x<1340&&Math.abs(feet-376)<=4)return { upperRoute:true, action:'solve' as const };
  return { upperRoute, action:'none' as const };
}
