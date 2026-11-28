export const ROOM_REWARD = 750;
export const ROOM_FLOOR_Y = 578;
export const ROOM_DROP_Y = 294;
export const ROOM_LAND_Y = ROOM_FLOOR_Y - 28;
export const ROOM_DROP_CLEARANCE = 25;

export const secretRoomSites: Record<string, { entrance: number; landing: number; accent: number } | undefined> = {
  'EXO-1': { entrance: 2100, landing: 4160, accent: 0x80adff },
  'EXO-2': { entrance: 1700, landing: 3500, accent: 0xffbf77 },
  'NS-1': { entrance: 2370, landing: 4290, accent: 0xe6a4ff },
  'NS-2': { entrance: 2350, landing: 4190, accent: 0xbb9aff },
  'CM-1': { entrance: 4200, landing: 6000, accent: 0x7be4b1 },
  'CM-2': { entrance: 4330, landing: 5990, accent: 0x7ce1ff },
  'PER-1': { entrance: 3040, landing: 4960, accent: 0xffd166 },
  'PER-2': { entrance: 1500, landing: 3350, accent: 0xe8a2ff },
};
