export type Pos = [number, number];

export const DATA = {
  shipTypes: {
    carrier:     { size: 5, count: 1 },
    battleship:  { size: 4, count: 1 },
    cruiser:     { size: 3, count: 1 },
    submarine:   { size: 3, count: 1 },
    aircraft:   { size: 2, count: 1 },
  },
  layout: [
    { ship: "carrier",    positions: [[2,9],[3,9],[4,9],[5,9],[6,9]] as Pos[] },
    { ship: "battleship", positions: [[5,2],[5,3],[5,4],[5,5]] as Pos[] },
    { ship: "cruiser",    positions: [[8,1],[8,2],[8,3]] as Pos[] },
    { ship: "submarine",  positions: [[3,0],[3,1],[3,2]] as Pos[] },
    { ship: "aircraft",  positions: [[0,0],[1,0]] as Pos[] },
  ]
} as const;