import { ROOM_REWARD } from './secretRoomSites';

type Solve = (explanation: string) => void;
type Puzzle = { title: string; prompt: string; build: (board: HTMLElement, solve: Solve) => void };

function element<K extends keyof HTMLElementTagNameMap>(tag: K, text = '', className = '') {
  const node = document.createElement(tag);
  node.textContent = text;
  node.className = className;
  return node;
}

function button(label: string, run: () => void) {
  const control = element('button', label);
  control.type = 'button';
  control.addEventListener('click', run);
  return control;
}

function cycle(board: HTMLElement, label: string, options: readonly string[], start = 0, changed?: (index: number) => void) {
  let index = start;
  const control = button('', () => {
    index = (index + 1) % options.length;
    render();
    changed?.(index);
  });
  const render = () => { control.textContent = `${label} · ${options[index]}`; };
  render();
  board.append(control);
  return () => index;
}

function feedback(board: HTMLElement) {
  const status = element('p', '', 'room-feedback');
  status.setAttribute('role', 'status');
  board.append(status);
  return (text: string) => { status.textContent = text; };
}

function chart(label: string, draw: (g: CanvasRenderingContext2D) => void) {
  const canvas = element('canvas');
  canvas.width = 384;
  canvas.height = 112;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', label);
  const g = canvas.getContext('2d');
  if (g) draw(g);
  return canvas;
}

function grid(g: CanvasRenderingContext2D) {
  g.fillStyle = '#101d39';
  g.fillRect(0, 0, 384, 112);
  g.strokeStyle = '#365173';
  g.beginPath();
  for (let x = 16; x < 384; x += 16) { g.moveTo(x, 0); g.lineTo(x, 112); }
  for (let y = 16; y < 112; y += 16) { g.moveTo(0, y); g.lineTo(384, y); }
  g.stroke();
}

function trace(g: CanvasRenderingContext2D, points: readonly (readonly [number, number])[], color: string) {
  g.strokeStyle = color;
  g.lineWidth = 3;
  g.beginPath();
  points.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y));
  g.stroke();
}

function track(board: HTMLElement, symbols: readonly string[]) {
  const lanes = element('div', '', 'room-tracks');
  const markers = symbols.map(symbol => {
    const lane = element('div', '', 'room-track');
    const marker = element('span', symbol);
    lane.append(marker);
    lanes.append(lane);
    return marker;
  });
  lanes.setAttribute('aria-hidden', 'true');
  board.append(lanes);
  let previous: Animation[] = [];
  return (paths: readonly number[][]) => {
    previous.forEach(animation => animation.cancel());
    const duration = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 950;
    previous = paths.map((positions, i) => markers[i].animate(
      positions.map(position => ({ left: `${position}%` })),
      { duration, fill: 'forwards' },
    ));
  };
}

const puzzles: Record<string, Puzzle> = {
  'EXO-1': {
    title: 'Planet Archive',
    prompt: 'Use the grid to compare radii. Set the three display stands from smallest to largest.',
    build(board, solve) {
      board.append(chart('Model A spans four squares across, B spans two, and C spans six.', g => {
        grid(g);
        [32, 16, 48].forEach((radius, i) => {
          const x = 64 + i * 128;
          g.fillStyle = ['#eaaa7a', '#7be4b1', '#80adff'][i];
          g.beginPath();
          g.arc(x, 56, radius, 0, 2 * Math.PI);
          g.fill();
          g.fillStyle = '#101d39';
          g.font = 'bold 15px system-ui';
          g.fillText('ABC'[i], x - 5, 61);
        });
      }));
      const stands = ['Smallest', 'Middle', 'Largest'].map(label => cycle(board, label, ['A', 'B', 'C']));
      const announce = feedback(board);
      board.append(button('Check display', () => {
        const order = stands.map(stand => stand()).join('');
        if (order === '102') solve('B, A, C. Radius is the distance from the center to the edge.');
        else announce('Compare how many grid squares each model spans. Each stand needs a different model.');
      }));
    },
  },
  'EXO-2': {
    title: 'Lost Signal Relay',
    prompt: 'The telescope logged dips on days 2, 6, and 10. Schedule the next two observations.',
    build(board, solve) {
      board.append(chart('Brightness dips repeat at days 2, 6, and 10.', g => {
        grid(g);
        trace(g, [[24,32],[68,32],[76,71],[92,71],[100,32],[164,32],[172,71],[188,71],[196,32],[260,32],[268,71],[284,71],[292,32],[360,32]], '#ffbf77');
        g.fillStyle = '#eef6ff';
        g.font = '15px system-ui';
        ['Day 2', 'Day 6', 'Day 10'].forEach((label, i) => g.fillText(label, 65 + i * 96, 97));
      }));
      const first = cycle(board, 'First', ['Day 12', 'Day 14', 'Day 16']);
      const second = cycle(board, 'Second', ['Day 16', 'Day 18', 'Day 20']);
      const announce = feedback(board);
      board.append(button('Test schedule', () => {
        const hits = [first() === 1, second() === 1];
        if (hits.every(Boolean)) solve('Days 14 and 18 both caught a dip. The observed signal repeats every four days.');
        else announce(`First observation: ${hits[0] ? 'dip' : 'missed'}. Second observation: ${hits[1] ? 'dip' : 'missed'}. Count the days between earlier dips.`);
      }));
    },
  },
  'NS-1': {
    title: 'Pasta Cavern',
    prompt: 'Fit a rod and a sheet into the crust model to complete the crossing.',
    build(board, solve) {
      const placed = [false, false];
      const model = element('div', 'Rod socket: upright │  ·  Sheet slot: right ▰', 'room-model');
      board.append(model);
      const view = element('div');
      board.append(view);
      const drawBridge = () => view.replaceChildren(chart('A vertical socket supports a sheet at the right gap.', g => {
        grid(g);
        g.fillStyle = '#776086';
        g.fillRect(10, 45, 130, 55);
        g.fillRect(250, 45, 124, 55);
        g.strokeStyle = '#ffdcaa';
        g.strokeRect(195, 53, 13, 47);
        g.strokeRect(207, 44, 43, 11);
        g.fillStyle = '#c6a3f8';
        if (placed[0]) g.fillRect(195, 53, 13, 47);
        else if (rod()) g.fillRect(168, 54, 11, 42);
        else g.fillRect(145, 74, 41, 12);
        g.fillStyle = '#7ce1ff';
        g.fillRect(placed[1] ? 207 : 145 + sheet() * 22, placed[1] ? 44 : 24, 43, 11);
        if (placed.every(Boolean)) g.fillRect(138, 46, 69, 7);
      }));
      const rod = cycle(board, 'Rotate rod', ['Horizontal ━', 'Upright │'], 0, () => { placed[0] = false; drawBridge(); });
      const sheet = cycle(board, 'Slide sheet', ['Left', 'Center', 'Right'], 0, () => { placed[1] = false; drawBridge(); });
      drawBridge();
      const announce = feedback(board);
      const place = (piece: number, fits: boolean) => {
        placed[piece] = fits;
        drawBridge();
        if (placed.every(Boolean)) solve('The crossing is complete. Rods and sheets are two proposed shapes of dense nuclear matter.');
        else announce(fits ? 'Piece seated. Fit the other piece.' : 'The piece does not line up with its recess yet.');
      };
      board.append(button('Place rod', () => place(0, rod() === 1)), button('Place sheet', () => place(1, sheet() === 2)));
    },
  },
  'NS-2': {
    title: 'Vortex Chamber',
    prompt: 'Set two equal-sized chambers to different speeds. Run the model and identify the denser vortex pattern.',
    build(board, solve) {
      let tested = false;
      const model = element('div', 'A and B are the same size.', 'room-model');
      const reset = () => { tested = false; model.textContent = 'Run the chambers again to compare the new settings.'; };
      board.append(model);
      const speeds = ['Slow', 'Fast'];
      const a = cycle(board, 'Chamber A', speeds, 0, reset);
      const b = cycle(board, 'Chamber B', speeds, 0, reset);
      const announce = feedback(board);
      board.append(button('Run chambers', () => {
        tested = a() !== b();
        model.textContent = `A  ${'◎ '.repeat(a() ? 6 : 2)}    B  ${'◎ '.repeat(b() ? 6 : 2)}`;
        announce(tested ? 'Which chamber has more vortices in the same area?' : 'Set one chamber to slow and the other to fast.');
      }));
      [a, b].forEach((speed, i) => board.append(button(`Chamber ${'AB'[i]} is denser`, () => {
        if (tested && speed() === 1) solve('The faster-rotating chamber has more vortices in the same area in this model.');
        else announce(tested ? 'Count the rings in each equal-sized chamber.' : 'Run both chambers at different speeds first.');
      })));
    },
  },
  'CM-1': {
    title: 'Molecular Workshop',
    prompt: 'Turn three links to connect the left contact to the right contact. Send a test charge through the model.',
    build(board, solve) {
      const untouched = ['Straight ━', 'Left to down ┓', 'Up to right ┗'];
      board.append(element('div', 'Left contact → upper link → corner ↓ lower link → right contact', 'room-model'));
      const links = [
        cycle(board, 'Upper link', untouched, 1),
        cycle(board, 'Turn down', untouched),
        cycle(board, 'Lower link', untouched),
      ];
      const sendCharge = track(board, ['−']);
      const announce = feedback(board);
      board.append(button('Send test charge', () => {
        const broken = [0, 1, 2].findIndex((alignment, i) => links[i]() !== alignment);
        sendCharge([[7, broken < 0 ? 93 : 25 + broken * 23]]);
        if (broken < 0) solve('The charge reached the contact. In this model, each link needs a connected path to the next one.');
        else announce(`The charge stopped at ${['the upper link', 'the downward turn', 'the lower link'][broken]}. Rotate that piece and test again.`);
      }));
    },
  },
  'CM-2': {
    title: 'Solar Cell Service Bay',
    prompt: 'Send the electron to the left contact and the hole to the right contact. Choose the electric field, then test it.',
    build(board, solve) {
      const model = element('div', 'Electron contact  ⟵  e⁻    h⁺  ⟶  Hole contact', 'room-model');
      board.append(model);
      const field = cycle(board, 'Electric field', ['Left ←', 'Right →']);
      const sendCarriers = track(board, ['e⁻', 'h⁺']);
      const announce = feedback(board);
      board.append(button('Test field', () => {
        sendCarriers(field() === 1 ? [[48, 8], [52, 92]] : [[48, 92], [52, 8]]);
        if (field() === 1) {
          model.textContent = 'e⁻ collected  ✓    ✓  h⁺ collected';
          solve('The electron moves against the electric field. The positive hole moves along it.');
        } else {
          model.textContent = 'e⁻ moves right →    ← h⁺ moves left';
          announce('Both carriers moved away from their contacts. Flip the field and test again.');
        }
      }));
    },
  },
  'PER-1': {
    title: 'Graph Track',
    prompt: 'Match the target position–time trace. Choose the cart’s motion for each interval, then run the cart.',
    build(board, solve) {
      const target = [0, 1, 1, 0];
      const graph = (attempt?: number[]) => chart(
        `Target positions: 0, 1, 1, 0.${attempt ? ` Your cart: ${attempt.join(', ')}.` : ''}`, g => {
          grid(g);
          const points = (history: number[]) => history.map((position, i) => [48 + 96 * i, 54 - 13 * position] as const);
          trace(g, points(target), '#ffd166');
          if (attempt) trace(g, points(attempt), '#80e8ff');
          g.fillStyle = '#eef6ff';
          g.font = '14px system-ui';
          g.fillText('Position', 8, 16);
          g.fillText(attempt ? 'Gold: target · Blue: your cart · Time →' : 'Target trace · Time →', 56, 104);
        });
      const plot = element('div');
      plot.append(graph());
      board.append(plot);
      const driveCart = track(board, ['▣']);
      const steps = [1, 2, 3].map(i => cycle(board, `Interval ${i}`, ['Wait', 'Move', 'Return']));
      const announce = feedback(board);
      board.append(button('Run cart', () => {
        const attempt = [0];
        steps.forEach(step => attempt.push(attempt[attempt.length - 1] + [0, 1, -1][step()]));
        plot.replaceChildren(graph(attempt));
        driveCart([attempt.map(position => 50 + position * 13)]);
        if (attempt.every((position, i) => position === target[i])) solve('The cart moves away, waits, then returns. A flat position trace means the cart is still.');
        else announce('Compare the traces. Rising means move away, flat means wait, and falling means return.');
      }));
    },
  },
  'PER-2': {
    title: 'Fair Test Room',
    prompt: 'Compare a gently sloped ramp with a steep one. Set up trial B so the ramp is the only thing you change.',
    build(board, solve) {
      board.append(element('div', 'Trial A · gentle ramp · cart A · start line', 'room-model'));
      const ramp = cycle(board, 'Trial B ramp', ['Gentle', 'Steep']);
      const cart = cycle(board, 'Trial B cart', ['Cart B', 'Cart A']);
      const release = cycle(board, 'Trial B release', ['Lower mark', 'Start line']);
      const announce = feedback(board);
      const releaseCarts = track(board, ['A', 'B']);
      const result = element('div', '', 'room-model');
      board.append(result);
      board.append(button('Run both trials', () => {
        const distanceA = 3;
        const distanceB = 3 + ramp() * 3 - (cart() === 0 ? 1 : 0) - (release() === 0 ? 2 : 0);
        releaseCarts([[7, 7 + distanceA * 13], [7, 7 + distanceB * 13]]);
        result.textContent = `Distance after 2 seconds · A: ${distanceA} marks · B: ${distanceB} marks`;
        if (ramp() && cart() && release()) solve('The steeper ramp went farther in the same time in this model. Only the slope changed.');
        else announce('Use the same cart and release line. Change only the ramp so you can tell what caused the difference.');
      }));
    },
  },
};

export function buildSecretPuzzle(level: string, solved: (explanation: string) => void) {
  const puzzle = puzzles[level];
  const board = element('div', '', 'secret-puzzle');
  let complete = false;
  puzzle.build(board, explanation => {
    if (complete) return;
    complete = true;
    board.querySelectorAll('button').forEach(control => { control.disabled = true; });
    solved(`${explanation}  +${ROOM_REWARD} points`);
  });
  return { title: puzzle.title, prompt: puzzle.prompt, board };
}
