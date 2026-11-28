import { describe, expect, it } from 'vitest';
import { RESEARCH_WORLDS } from './gameData';
import { isStomp, relayIsOpen, roomPuzzles } from './secretRoomPuzzles';

describe('walk-in room puzzles', () => {
  it('defines a climb, clue and valid stomp sequence for every expedition', () => {
    for (const { code } of RESEARCH_WORLDS.flatMap(world => world.levels)) {
      const puzzle = roomPuzzles[code];
      expect(puzzle.climb).toHaveLength(3);
      expect(puzzle.clue).toBeTruthy();
      expect(puzzle.stages.length).toBeGreaterThanOrEqual(2);
      for (const stage of puzzle.stages) expect(stage.pads[stage.answer]).toBeTruthy();
    }
  });

  it('requires descending onto the top of a switch', () => {
    expect(isStomp(0, 554, 554)).toBe(false);
    expect(isStomp(-300, 555, 554)).toBe(false);
    expect(isStomp(240, 553, 554)).toBe(false);
    expect(isStomp(240, 578, 554)).toBe(false);
    expect(isStomp(240, 558, 554)).toBe(true);
  });

  it('cycles the relay through a distinct dip window', () => {
    expect(relayIsOpen(849)).toBe(false);
    expect(relayIsOpen(850)).toBe(true);
    expect(relayIsOpen(1700)).toBe(false);
    expect(relayIsOpen(3400)).toBe(true);
  });
});
