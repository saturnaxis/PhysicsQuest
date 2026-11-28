import { describe, expect, it } from 'vitest';
import { RESEARCH_WORLDS } from './gameData';
import { isStomp, roomPuzzles } from './secretRoomPuzzles';

describe('walk-in room puzzles', () => {
  it('defines a climb, clue and valid stomp sequence for every expedition', () => {
    for (const { code } of RESEARCH_WORLDS.flatMap(world => world.levels)) {
      const puzzle = roomPuzzles[code];
      expect(puzzle.climb).toHaveLength(3);
      expect(puzzle.clue).toBeTruthy();
      expect(puzzle.stages.length).toBeLessThanOrEqual(2);
      expect(puzzle.switches).toHaveLength(2);
      for (const stage of puzzle.stages) expect(stage.pads[stage.answer]).toBeTruthy();
    }
  });

  it('requires a player-initiated jump and descending contact', () => {
    expect(isStomp(false, 240, 558, 554)).toBe(false);
    expect(isStomp(true, 0, 554, 554)).toBe(false);
    expect(isStomp(true, -300, 555, 554)).toBe(false);
    expect(isStomp(true, 240, 553, 554)).toBe(false);
    expect(isStomp(true, 240, 578, 554)).toBe(false);
    expect(isStomp(true, 240, 558, 554)).toBe(true);
  });
});
