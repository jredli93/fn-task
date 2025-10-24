import { useMemo, useState } from 'react';
import { DATA, Pos } from './data/layout';
import HitImg from './assets/Hit_small.png';
import MissImg from './assets/Miss_small.png';
import CarrierShape from './assets/Carrier Shape.png';
import BattleshipShape from './assets/Battleship Shape.png';
import CruiserShape from './assets/Cruiser Shape.png';
import SubmarineShape from './assets/Submarine Shape.png';
import AircraftShape from './assets/Aircraft Shape.png';

const SHIP_IMAGES: Record<string, string> = {
  carrier: CarrierShape,
  battleship: BattleshipShape,
  cruiser: CruiserShape,
  submarine: SubmarineShape,
  aircraft: AircraftShape,
};

type ShipId = keyof typeof DATA.shipTypes;
type Key = string;

const BOARD = { cols: 10, rows: 10 };

const keyOf = (x: number, y: number): Key => `${x},${y}`;
const fromKey = (k: Key): Pos => k.split(',').map(n => parseInt(n, 10)) as Pos;

type ShipIndex = {
  byCell: Map<Key, ShipId>;
  cellsByShip: Map<ShipId, Set<Key>>;
};

// 🧭 Generate random valid ship layout
function generateRandomLayout(): ShipIndex {
  const byCell = new Map<Key, ShipId>();
  const cellsByShip = new Map<ShipId, Set<Key>>();

  const shipEntries = Object.entries(DATA.shipTypes) as [
    ShipId,
    { size: number; count: number }
  ][];

  function canPlace(
    x: number,
    y: number,
    size: number,
    horizontal: boolean
  ): boolean {
    for (let i = 0; i < size; i++) {
      const nx = horizontal ? x + i : x;
      const ny = horizontal ? y : y + i;
      if (nx >= BOARD.cols || ny >= BOARD.rows) return false;
      const k = keyOf(nx, ny);
      if (byCell.has(k)) return false;

      // 1-cell buffer zone
      for (let dx = -1; dx <= 1; dx++) {
        for (let dy = -1; dy <= 1; dy++) {
          const px = nx + dx;
          const py = ny + dy;
          if (px < 0 || py < 0 || px >= BOARD.cols || py >= BOARD.rows)
            continue;
          if (byCell.has(keyOf(px, py))) return false;
        }
      }
    }
    return true;
  }

  function placeShip(id: ShipId, size: number) {
    let placed = false;
    while (!placed) {
      const horizontal = Math.random() < 0.5;
      const x = Math.floor(Math.random() * BOARD.cols);
      const y = Math.floor(Math.random() * BOARD.rows);
      if (!canPlace(x, y, size, horizontal)) continue;

      const positions: Key[] = [];
      for (let i = 0; i < size; i++) {
        const nx = horizontal ? x + i : x;
        const ny = horizontal ? y : y + i;
        const k = keyOf(nx, ny);
        byCell.set(k, id);
        positions.push(k);
      }
      cellsByShip.set(id, new Set(positions));
      placed = true;
    }
  }

  for (const [id, spec] of shipEntries) {
    for (let i = 0; i < spec.count; i++) {
      placeShip(id, spec.size);
    }
  }

  return { byCell, cellsByShip };
}

// 🔹 Utility: get surrounding cells
function perimeterAroundShip(shipCells: Set<Key>): Set<Key> {
  const res = new Set<Key>();
  for (const k of shipCells) {
    const [x, y] = fromKey(k);
    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        if (dx === 0 && dy === 0) continue;
        const nx = x + dx,
          ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= BOARD.cols || ny >= BOARD.rows) continue;
        res.add(keyOf(nx, ny));
      }
    }
  }
  for (const c of shipCells) res.delete(c);
  return res;
}

export default function App() {
  const [index, setIndex] = useState(generateRandomLayout);
  const [shots, setShots] = useState<Set<Key>>(new Set());
  const [sunk, setSunk] = useState<Set<ShipId>>(new Set());
  const [message, setMessage] = useState<string>('Take a shot!');

  const remaining = Object.keys(DATA.shipTypes).length - sunk.size;
  const gameOver = remaining === 0;

  function fire(x: number, y: number) {
    if (gameOver) return;
    const k = keyOf(x, y);
    if (shots.has(k)) return;

    const nextShots = new Set(shots);
    nextShots.add(k);

    const hitShip = index.byCell.get(k);
    if (!hitShip) {
      setShots(nextShots);
      setMessage(`Miss at (${x + 1}, ${y + 1}).`);
      return;
    }

    const shipCells = index.cellsByShip.get(hitShip)!;
    const allHit = [...shipCells].every(c => nextShots.has(c));

    if (allHit) {
      const ns = new Set(sunk);
      ns.add(hitShip);
      setSunk(ns);

      // Mark perimeter as miss
      const ring = perimeterAroundShip(shipCells);
      for (const cell of ring) {
        if (index.byCell.has(cell)) continue;
        nextShots.add(cell);
      }
      setShots(nextShots);

      if (ns.size === Object.keys(DATA.shipTypes).length) {
        setMessage(`You sank the ${hitShip} and won! 🏆`);
      } else {
        setMessage(`Hit! You sank the ${hitShip}.`);
      }
    } else {
      setShots(nextShots);
      setMessage(`Hit on ${hitShip}!`);
    }
  }

  function resetGame() {
    setIndex(generateRandomLayout());
    setShots(new Set());
    setSunk(new Set());
    setMessage('Take a shot!');
  }

  function cellClass(x: number, y: number) {
    return `
      aspect-square
      w-[8vw] sm:w-[6vw] md:w-[64px]
      border border-slate-600
      flex items-center justify-center
      cursor-pointer select-none
      bg-slate-800 hover:bg-slate-700
      relative
    `;
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-start gap-6 p-4 text-white md:flex-row-reverse sm:items-start sm:justify-center">
      {/* Board */}
      <div
        className="grid grid-cols-10 grid-rows-10 bg-slate-900/40 p-2 rounded-lg shadow-[0_0_20px_rgba(0,0,0,0.6)] overflow-x-auto"
        role="grid"
        aria-label="Battleship board"
      >
        {Array.from({ length: BOARD.rows }).map((_, y) =>
          Array.from({ length: BOARD.cols }).map((_, x) => (
            <div
              key={keyOf(x, y)}
              role="gridcell"
              aria-label={`Cell ${x + 1},${y + 1}`}
              className={cellClass(x, y)}
              onClick={() => fire(x, y)}
            >
              {shots.has(keyOf(x, y)) && (
                <>
                  {index.byCell.get(keyOf(x, y)) ? (
                    <img
                      src={HitImg}
                      alt="Hit"
                      className={`absolute inset-0 w-full h-full object-contain transition-opacity ${
                        sunk.has(index.byCell.get(keyOf(x, y))!)
                          ? 'opacity-100'
                          : 'opacity-90'
                      }`}
                    />
                  ) : (
                    <img
                      src={MissImg}
                      alt="Miss"
                      className="absolute inset-0 w-full h-full object-contain opacity-80 transition-opacity"
                    />
                  )}
                </>
              )}
            </div>
          ))
        )}
      </div>

      {/* Sidebar / Status */}
      <aside className="w-full max-w-xs bg-slate-800/60 text-slate-100 rounded-lg p-4 shadow-[0_0_20px_rgba(0,0,0,0.6)] flex flex-col gap-4">
        <div className="text-base font-medium bg-slate-700/50 rounded px-3 py-2">
          {message}
        </div>

        <div className="flex flex-col gap-2 text-sm">
          {Object.entries(DATA.shipTypes).map(([id, spec]) => {
            const shipId = id as ShipId;
            const left = spec.count - (sunk.has(shipId) ? 1 : 0);

            return (
              <div
                key={id}
                className="flex items-center justify-between bg-slate-700/30 rounded px-3 py-2"
              >
                <img
                  src={SHIP_IMAGES[shipId]}
                  alt={shipId}
                  className="h-8 w-auto object-contain"
                />

                <div className="flex items-center gap-[2px]">
                  {left === 0 ? (
                    <span className="text-red-400 text-xs font-semibold uppercase">
                      SUNK
                    </span>
                  ) : (
                    [...Array(spec.size)].map((_, i) => (
                      <img
                        key={i}
                        src={HitImg}
                        alt="segment"
                        className="h-3 w-3 object-contain opacity-90"
                      />
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="text-sm font-semibold text-center bg-slate-700/50 rounded px-3 py-2">
          {gameOver
            ? 'All ships sunk — Game over!'
            : `${remaining} ship(s) remaining.`}
        </div>

        {gameOver && (
          <button
            onClick={resetGame}
            className="mt-2 w-full bg-slate-100 text-slate-900 text-sm font-semibold rounded px-3 py-2 hover:bg-white hover:shadow-lg active:scale-[0.98] transition-all"
          >
            Play Again
          </button>
        )}
      </aside>
    </div>
  );
}
