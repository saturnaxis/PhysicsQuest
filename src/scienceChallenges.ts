type Track = { label: string; pauses: readonly number[] };

export const TRANSIT_SIGNALS = [
  { label: 'Signal A', days: [1, 4, 7], depths: [2, 4, 2], durations: [1, 2, 1] },
  { label: 'Signal B', days: [1, 4, 7], depths: [2, 2, 2], durations: [1, 1, 1] },
] as const;

export function carrierDistance(track: Track, ticks = 8) {
  // Each tick advances one site unless the carrier pauses at a defect or trap.
  return ticks - track.pauses.filter(tick => tick <= ticks).length;
}

const ORDERED_TRACKS = [
  { label: 'Ordered', pauses: [] },
  { label: 'Disordered', pauses: [2, 3, 6, 7] },
] as const;

const TRAP_TRACKS = [
  { label: 'With a trap', pauses: [3, 4, 5, 6] },
  { label: 'Without a trap', pauses: [] },
] as const;

type ScienceChallenge = {
  x: number;
  title: string;
  prompt: string;
  visual: () => HTMLElement;
  options: readonly [string, string];
  answer: 0 | 1;
  hint: string;
  result: string;
  recap: string;
  lesson: string;
};

export const scienceChallenges: Record<string, ScienceChallenge | undefined> = {
  'EXO-2': {
    x: 8525,
    title: 'Which signal looks like a planet?',
    prompt: 'Two telescope records show dips every 3 days. Which has dips of matching depth and width?',
    visual: transitComparison,
    options: ['Signal A', 'Signal B'],
    answer: 1,
    hint: 'Look at the middle dip. In A, it is deeper and wider than the others.',
    result: 'B is the stronger planet candidate. A could come from an eclipsing pair of stars. Even B needs follow-up observations.',
    recap: 'Compared repeating dips and identified the stronger planet candidate.',
    lesson: 'transitThree',
  },
  'CM-1': {
    x: 650,
    title: 'How far can a carrier go?',
    prompt: 'Give two carriers eight ticks under the same push. Which track lets its carrier travel farther?',
    visual: () => carrierComparison(ORDERED_TRACKS),
    options: ['Ordered', 'Disordered'],
    answer: 0,
    hint: 'Watch for pauses on the disordered track. Compare where the carriers finish.',
    result: 'The ordered track reaches the farther mark in this model. Disorder can interrupt charge motion and reduce mobility.',
    recap: 'Compared how far charge carriers travel in ordered and disordered tracks.',
    lesson: 'packing',
  },
  'CM-2': {
    x: 650,
    title: 'Can a trapped carrier reach the electrode?',
    prompt: 'Both carriers feel the same electric field. Which moves far enough to reach the electrode in eight ticks?',
    visual: () => carrierComparison(TRAP_TRACKS),
    options: ['With a trap', 'Without a trap'],
    answer: 1,
    hint: 'The trap holds one carrier for several ticks. Look at which one reaches the end.',
    result: 'The carrier without a trap reaches the electrode first. Traps can delay charge collection even when an electric field is present.',
    recap: 'Tested how a trap delays charge collection under the same electric field.',
    lesson: 'hopping',
  },
};

function transitComparison() {
  const figure = document.createElement('div');
  figure.className = 'science-comparison';
  for (const signal of TRANSIT_SIGNALS) {
    const row = document.createElement('div');
    const label = document.createElement('strong');
    label.textContent = signal.label;
    const canvas = document.createElement('canvas');
    canvas.width = 320;
    canvas.height = 40;
    const depths = signal.depths.join(', ');
    const durations = signal.durations.join(', ');
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', `Brightness over time, left to right. Dips at days 1, 4 and 7. Depths ${depths}. Widths ${durations}.`);
    const g = canvas.getContext('2d');
    if (g) {
      g.strokeStyle = '#8deeff';
      g.lineWidth = 2.5;
      g.beginPath();
      g.moveTo(4, 8);
      signal.days.forEach((day, index) => {
        const center = 20 + day * 37;
        const halfWidth = 7 * signal.durations[index];
        const bottom = 8 + signal.depths[index] * 6;
        g.lineTo(center - halfWidth - 5, 8);
        g.lineTo(center - halfWidth, bottom);
        g.lineTo(center + halfWidth, bottom);
        g.lineTo(center + halfWidth + 5, 8);
      });
      g.lineTo(316, 8);
      g.stroke();
    }
    row.append(label, canvas);
    figure.append(row);
  }
  return figure;
}

function carrierComparison(tracks: readonly Track[]) {
  const figure = document.createElement('div');
  figure.className = 'science-comparison carrier-comparison';
  const run = document.createElement('button');
  run.type = 'button';
  run.textContent = 'Run comparison';
  for (const type of ['keydown', 'keyup']) {
    run.addEventListener(type, event => event.stopPropagation());
  }
  const results = document.createElement('p');
  results.setAttribute('aria-live', 'polite');
  const dots = tracks.map(track => {
    const row = document.createElement('div');
    const label = document.createElement('strong');
    label.textContent = track.label;
    const lane = document.createElement('div');
    lane.className = 'carrier-lane';
    lane.setAttribute('aria-hidden', 'true');
    const dot = document.createElement('span');
    lane.append(dot);
    const starts = track.pauses.filter(tick => !track.pauses.includes(tick - 1));
    for (const tick of starts) {
      const defect = document.createElement('i');
      defect.style.left = `${carrierDistance(track, tick - 1) * 12.5}%`;
      lane.append(defect);
    }
    row.append(label, lane);
    figure.append(row);
    return dot;
  });
  let animations: Animation[] = [];
  run.addEventListener('click', () => {
    animations.forEach(animation => animation.cancel());
    const frames = (track: Track) => Array.from({ length: 9 }, (_, tick) => ({
      left: `${carrierDistance(track, tick) * 12.5}%`,
    }));
    const duration = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1600;
    animations = tracks.map((track, index) => dots[index].animate(frames(track), { duration, fill: 'forwards' }));
    const attempt = animations;
    void Promise.allSettled(attempt.map(animation => animation.finished)).then(() => {
      if (attempt !== animations) return;
      figure.dataset.ready = 'true';
      results.textContent = tracks.map(track => `${track.label} moved ${carrierDistance(track)} of 8 steps.`).join(' ');
    });
    delete figure.dataset.ready;
    results.textContent = '';
    run.textContent = 'Run again';
  });
  figure.append(run, results);
  return figure;
}
