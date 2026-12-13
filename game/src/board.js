// The hex bridge at golden hour: a stone span over a teal river, grassy
// banks, banner posts that grant cover, and two watch-towers for high ground.
// Offset-row hexes keep the maths plain; every tile knows its terrain.

export const COLS = 11;
export const ROWS = 7;

export const TERRAIN = {
  grass:  { label: 'Meadow', cover: 0, height: 0, passable: true },
  bridge: { label: 'Stone bridge', cover: 0, height: 1, passable: true },
  river:  { label: 'River — lethal push', cover: 0, height: -1, passable: false },
  banner: { label: 'Banner post — cover', cover: 20, height: 0, passable: true },
  tower:  { label: 'Watch-tower — high ground', cover: 10, height: 2, passable: true },
  reeds:  { label: 'Reeds — cover', cover: 15, height: 0, passable: true },
  rock:   { label: 'Standing stone — cover', cover: 25, height: 0, passable: false },
};

export function terrainAt(col, row) {
  if (col >= 4 && col <= 6) return row >= 2 && row <= 4 ? 'bridge' : 'river';
  if ((col === 3 || col === 7) && (row === 1 || row === 5)) return 'banner';
  if ((col === 2 && row === 3) || (col === 8 && row === 3)) return 'tower';
  if ((col === 3 && row === 3) || (col === 7 && row === 3)) return 'reeds';
  if ((col === 1 && row === 1) || (col === 9 && row === 5) || (col === 9 && row === 1)) return 'rock';
  if ((col === 4 || col === 6) && (row === 0 || row === 6)) return 'reeds';
  return 'grass';
}

const DIRS_EVEN = [[1, 0], [-1, 0], [0, -1], [-1, -1], [0, 1], [-1, 1]];
const DIRS_ODD = [[1, 0], [-1, 0], [1, -1], [0, -1], [1, 1], [0, 1]];

export function neighbours(col, row) {
  const dirs = row % 2 === 0 ? DIRS_EVEN : DIRS_ODD;
  return dirs.map(([dc, dr]) => [col + dc, row + dr])
    .filter(([c, r]) => c >= 0 && c < COLS && r >= 0 && r < ROWS);
}

export function hexDistance(a, b) {
  const ac = a.col - (a.row - (a.row & 1)) / 2;
  const bc = b.col - (b.row - (b.row & 1)) / 2;
  const dq = ac - bc, dr = a.row - b.row;
  return (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2;
}

export class Board {
  constructor(units) { this.units = units; }
  terrain(col, row) { return TERRAIN[terrainAt(col, row)]; }
  coverAt(col, row) { return this.terrain(col, row).cover; }
  heightAt(col, row) { return this.terrain(col, row).height; }
  unitAt(col, row) { return this.units.find(u => u.alive && u.col === col && u.row === row) || null; }
  passable(col, row, ignore) {
    if (!this.terrain(col, row).passable) return false;
    const u = this.unitAt(col, row);
    return !u || u === ignore;
  }
  // Breadth-first reachable hexes within a unit's move allowance.
  reachable(unit) {
    const seen = new Map([[unit.col + ',' + unit.row, 0]]);
    let frontier = [[unit.col, unit.row]];
    for (let step = 1; step <= unit.move - (unit.pinned ? 1 : 0); step++) {
      const next = [];
      for (const [c, r] of frontier) {
        for (const [nc, nr] of neighbours(c, r)) {
          const key = nc + ',' + nr;
          if (seen.has(key) || !this.passable(nc, nr, unit)) continue;
          seen.set(key, step);
          next.push([nc, nr]);
        }
      }
      frontier = next;
    }
    seen.delete(unit.col + ',' + unit.row);
    return seen;
  }
  // A defender is flanked when an enemy stands on the far side of it from
  // another enemy: two attackers on roughly opposite hexes.
  isFlanked(defender, attackingSide) {
    const around = neighbours(defender.col, defender.row)
      .map(([c, r]) => this.unitAt(c, r))
      .filter(u => u && u.side === attackingSide);
    if (around.length < 2) return false;
    for (let i = 0; i < around.length; i++)
      for (let j = i + 1; j < around.length; j++)
        if (hexDistance(around[i], around[j]) >= 2) return true;
    return false;
  }
  // Where a shove sends its target: one hex directly away from the shover.
  shoveTarget(shover, target) {
    const dc = Math.sign(target.col - shover.col);
    const dr = Math.sign(target.row - shover.row);
    return [target.col + dc, target.row + dr];
  }
}
