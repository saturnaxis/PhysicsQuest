export type RoomStage = {
  task: string;
  pads: readonly [string, string, string];
  answer: 0 | 1 | 2;
  hint: string;
  timing?: true;
};

type RoomPuzzle = {
  title: string;
  objective: string;
  climb: readonly [number, number, number];
  clue: string;
  stages: readonly RoomStage[];
  complete: string;
};

export const roomPuzzles: Readonly<Record<string, RoomPuzzle>> = {
  'EXO-1': {
    title: 'Planet Archive', objective: 'Climb to the size chart. Load the planets into the archive from smallest radius to largest.',
    climb: [175, 328, 480], clue: 'ARCHIVE CHART    A: 4 squares across    B: 2 squares    C: 6 squares',
    stages: [
      { task: 'Load the smallest model.', pads: ['Model A', 'Model B', 'Model C'], answer: 1, hint: 'Compare the widths on the size chart.' },
      { task: 'Load the middle model.', pads: ['Model A', 'Model B', 'Model C'], answer: 0, hint: 'Choose the model between the other two in size.' },
      { task: 'Load the largest model.', pads: ['Model A', 'Model B', 'Model C'], answer: 2, hint: 'Choose the model with the widest disk.' },
    ],
    complete: 'Models archived. Radius is the distance from the center to the edge.',
  },
  'EXO-2': {
    title: 'Lost Signal Relay', objective: 'Recover the observation log and schedule two follow-up observations.',
    climb: [213, 383, 547], clue: 'TELESCOPE LOG    Brightness dipped on days 2, 6, and 10.',
    stages: [
      { task: 'Set the first follow-up day.', pads: ['Day 12', 'Day 14', 'Day 16'], answer: 1, hint: 'Start from day 10 and add the interval between dips.' },
      { task: 'Set the second follow-up day.', pads: ['Day 18', 'Day 16', 'Day 20'], answer: 0, hint: 'Add one more full interval between dips.' },
      { task: 'Stomp the relay while it reads DIP.', pads: ['', 'Relay', ''], answer: 1, hint: 'Watch the relay cycle. Jump so you land while it reads DIP.', timing: true },
    ],
    complete: 'Signal recovered. The observed dips repeat every four days.',
  },
  'NS-1': {
    title: 'Pasta Cavern', objective: 'Retrieve the crust survey. Lock two pieces into the crossing mechanism.',
    climb: [156, 315, 466], clue: 'CRUST SURVEY    SUPPORT: upright rod │    DECK: flat sheet ▰',
    stages: [
      { task: 'Set the support beneath the bridge.', pads: ['Flat sheet ▰', 'Round lump ●', 'Upright rod │'], answer: 2, hint: 'The support socket is tall and narrow.' },
      { task: 'Close the gap across the top.', pads: ['Flat sheet ▰', 'Upright rod │', 'Round lump ●'], answer: 0, hint: 'The deck needs a flat piece wide enough to cover the gap.' },
    ],
    complete: 'Crossing assembled. Rods and sheets are proposed nuclear pasta shapes.',
  },
  'NS-2': {
    title: 'Vortex Chamber', objective: 'Climb to the chamber readout. Set the model to match its target.',
    climb: [226, 388, 533], clue: 'VORTEX READOUT    Equal chamber areas    Slow: ◎ ◎    Fast: ◎ ◎ ◎ ◎ ◎ ◎',
    stages: [
      { task: 'Set the chamber to match a dense pattern.', pads: ['Slow', 'Fast', 'Stopped'], answer: 1, hint: 'Compare the vortex counts in the readout.' },
      { task: 'Stomp the count shown for the selected chamber.', pads: ['Two rings', 'Four rings', 'Six rings'], answer: 2, hint: 'Use the count for the faster chamber.' },
    ],
    complete: 'Chamber calibrated. The faster model shows more vortices in the same area.',
  },
  'CM-1': {
    title: 'Molecular Workshop', objective: 'Climb for the wiring sketch, then assemble a path for the test charge.',
    climb: [170, 344, 513], clue: 'WIRING SKETCH    Left contact ━ ┓\n                                             ┗ ━ Right contact',
    stages: [
      { task: 'Connect the left contact to the first corner.', pads: ['Straight ━', 'Left to down ┓', 'Up to right ┗'], answer: 0, hint: 'The charge starts by moving horizontally.' },
      { task: 'Turn the path down.', pads: ['Straight ━', 'Left to down ┓', 'Up to right ┗'], answer: 1, hint: 'Connect the incoming left edge to the lower row.' },
      { task: 'Reconnect to the right contact.', pads: ['Straight ━', 'Left to down ┓', 'Up to right ┗'], answer: 2, hint: 'Link the upper row to the outgoing right edge.' },
    ],
    complete: 'The test charge reached the contact. All three links formed one path.',
  },
  'CM-2': {
    title: 'Solar Cell Service Bay', objective: 'Recover the polarity diagram. Route the carriers and run the collector.',
    climb: [204, 355, 502], clue: 'POLARITY DIAGRAM    Electron: against the field.    Positive hole: along the field.',
    stages: [
      { task: 'Send the electron left and the hole right.', pads: ['Field left ←', 'Field right →', 'Field off'], answer: 1, hint: 'The arrow points in the direction the positive hole moves.' },
      { task: 'Connect the left collector to the carrier headed there.', pads: ['Electron e⁻', 'Positive hole h⁺', 'Neither'], answer: 0, hint: 'Find the negative carrier in the diagram.' },
    ],
    complete: 'Both carriers reached their contacts. They moved in opposite directions.',
  },
  'PER-1': {
    title: 'Graph Track', objective: 'Climb for the position trace. Program the cart one interval at a time.',
    climb: [178, 354, 529], clue: 'TARGET TRACE    Position rises ↗, stays flat →, then falls ↘.',
    stages: [
      { task: 'Set the cart motion for interval 1.', pads: ['Wait', 'Move away', 'Return'], answer: 1, hint: 'A rising position trace means the cart moves away.' },
      { task: 'Set the cart motion for interval 2.', pads: ['Wait', 'Move away', 'Return'], answer: 0, hint: 'A flat trace means position stays constant.' },
      { task: 'Set the cart motion for interval 3.', pads: ['Wait', 'Move away', 'Return'], answer: 2, hint: 'A falling trace brings the cart back toward its start.' },
    ],
    complete: 'Trace matched. The cart moved away, waited, then returned.',
  },
  'PER-2': {
    title: 'Fair Test Room', objective: 'Recover the first trial record. Build a second run that tests ramp steepness.',
    climb: [218, 373, 522], clue: 'TRIAL A    Gentle ramp    Cart A    Start line',
    stages: [
      { task: 'Choose the ramp for trial B.', pads: ['Gentle ramp', 'Steep ramp', 'Flat track'], answer: 1, hint: 'Use the steeper ramp for the comparison.' },
      { task: 'Select the cart for trial B.', pads: ['Cart A', 'Cart B', 'Cart C'], answer: 0, hint: 'Keep the cart the same as in trial A.' },
      { task: 'Set the release position for trial B.', pads: ['Lower mark', 'Upper mark', 'Start line'], answer: 2, hint: 'Release it from the same marked position as in trial A.' },
    ],
    complete: 'Fair test complete. Ramp steepness was the only variable changed.',
  },
};

export function relayIsOpen(elapsed: number) {
  return Math.floor(elapsed / 850) % 3 === 1;
}

export function isStomp(velocityY: number, feet: number, padTop: number) {
  return velocityY > 110 && feet >= padTop && feet <= padTop + 22;
}
