import { describe, expect, it } from 'vitest';
import { RESEARCH_WORLDS } from './gameData';
import { isStomp, roomPuzzles, ARCHIVE_DIVIDER, ARCHIVE_GATE, ARCHIVE_LEDGE_LAYOUT, ROOM_SCAN_MS, PASTA_FEEDBACK, archiveRouteContact } from './secretRoomPuzzles';

describe('walk-in room puzzles', () => {
  it('defines a climb, clue and valid stomp sequence for every expedition', () => {
    for (const { code } of RESEARCH_WORLDS.flatMap(world => world.levels)) {
      const puzzle = roomPuzzles[code];
      expect(puzzle.climb).toHaveLength(3);
      expect(puzzle.clue).toBeTruthy();
      expect(puzzle.stages.length).toBeLessThanOrEqual(2);
      expect(puzzle.switches).toHaveLength(code === 'NS-1' ? 3 : 2);
      for (const stage of puzzle.stages) {
        expect(stage.pads).toHaveLength(puzzle.switches.length);
        expect(stage.pads[stage.answer]).toBeTruthy();
      }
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


describe('pilot secret rooms', () => {
  it('ends the lower archive route before the solid divider and keeps the gate spanning the entire room height', () => {
    const lower = ARCHIVE_LEDGE_LAYOUT.filter(([,top]) => top >= 500);
    expect(Math.max(...lower.map(([x,,w]) => x+w/2))).toBeLessThan(ARCHIVE_DIVIDER.x);
    expect(ARCHIVE_DIVIDER.y).toBe(430);
    expect(ARCHIVE_DIVIDER.y+ARCHIVE_DIVIDER.height).toBeGreaterThanOrEqual(598);
    expect(ARCHIVE_GATE.x).toBe(1520);
    expect(ARCHIVE_GATE.y).toBe(0);
    expect(ARCHIVE_GATE.height).toBe(720);
    expect(ARCHIVE_LEDGE_LAYOUT.some(([x])=>Number(x)===1554)).toBe(false);
    expect(ARCHIVE_LEDGE_LAYOUT.some(([x,top])=>x===1437&&top===445)).toBe(true);
  });
  it('offers three physical shapes with only Lasagna fitting the socket', () => {
    const puzzle=roomPuzzles['NS-1'];
    expect(puzzle.stages[0].pads).toEqual(['Gnocchi','Spaghetti','Lasagna']);
    expect(puzzle.stages[0].answer).toBe(2);
    expect(PASTA_FEEDBACK).toHaveLength(2);
    expect(ROOM_SCAN_MS).toBe(6000);
  });
});

it('only accepts an upper-route landing and sends the wrong route back to the fork', () => {
  expect(archiveRouteContact(1280,376,false).action).toBe('none');
  expect(archiveRouteContact(726,377,false).upperRoute).toBe(true);
  expect(archiveRouteContact(1280,376,true).action).toBe('solve');
  expect(archiveRouteContact(918,523,true).upperRoute).toBe(false);
  expect(archiveRouteContact(1280,542,true)).toEqual({upperRoute:false,action:'return'});
});
