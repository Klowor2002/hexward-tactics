// HEXWARD unit roster: the four Wardens who hold the bridge and the raiders
// who want it. Every unit carries action points, a weapon range, a signature
// ability with a cooldown, and a telegraphed intent the player can read.

export const WARDENS = [
  { kind: 'knight', name: 'Ser Brann', title: 'Bridge Knight', hp: 34, move: 3, range: 1, dmg: 9, hit: 90,
    ability: 'Shield Shove', abilityText: 'Push a foe 1 hex — into the river is lethal', cooldown: 2,
    cloak: '#2e7f86', trim: '#f2c14e', skin: '#e8b08a' },
  { kind: 'archer', name: 'Wren', title: 'Longbow Scout', hp: 22, move: 4, range: 4, dmg: 7, hit: 85,
    ability: 'Pinning Volley', abilityText: 'Shoot two foes, each loses 1 move next turn', cooldown: 3,
    cloak: '#4d8f4a', trim: '#f6e3b4', skin: '#c98a5e' },
  { kind: 'mage', name: 'Odile', title: 'Ember Adept', hp: 20, move: 3, range: 3, dmg: 10, hit: 80,
    ability: 'Cinderburst', abilityText: 'Fireball: splash damage on a hex and neighbours', cooldown: 3,
    cloak: '#8a4fa3', trim: '#ffb35c', skin: '#f0c8a0' },
  { kind: 'medic', name: 'Pell', title: 'Field Medic', hp: 24, move: 4, range: 2, dmg: 4, hit: 85,
    ability: 'Lantern Mend', abilityText: 'Heal an ally for 12 and cleanse pin', cooldown: 2,
    cloak: '#e8e2d2', trim: '#c64b4b', skin: '#a9714b' },
];

export const RAIDERS = [
  { kind: 'raider', name: 'Raider', title: 'Bridge Raider', hp: 20, move: 3, range: 1, dmg: 7, hit: 80,
    cloak: '#7a3b2e', trim: '#d8c9a3', skin: '#c98a5e' },
  { kind: 'raider', name: 'Raider', title: 'Bridge Raider', hp: 20, move: 3, range: 1, dmg: 7, hit: 80,
    cloak: '#6e4436', trim: '#d8c9a3', skin: '#e8b08a' },
  { kind: 'crossbow', name: 'Crossbow', title: 'Raider Crossbow', hp: 16, move: 3, range: 4, dmg: 6, hit: 78,
    cloak: '#5d4a68', trim: '#c9b458', skin: '#a9714b' },
  { kind: 'brute', name: 'Ogrekin Brute', title: 'Gate Brute', hp: 38, move: 2, range: 1, dmg: 12, hit: 75,
    cloak: '#54683c', trim: '#e0d6b8', skin: '#9db27a' },
  { kind: 'raider', name: 'Raider', title: 'Bridge Raider', hp: 20, move: 3, range: 1, dmg: 7, hit: 80,
    cloak: '#7a3b2e', trim: '#d8c9a3', skin: '#8a5a3c' },
  { kind: 'crossbow', name: 'Crossbow', title: 'Raider Crossbow', hp: 16, move: 3, range: 4, dmg: 6, hit: 78,
    cloak: '#5d4a68', trim: '#c9b458', skin: '#e8b08a' },
];

export function makeUnit(def, side, col, row, id) {
  return {
    id, side, col, row,
    kind: def.kind, name: def.name, title: def.title,
    hp: def.hp, maxHp: def.hp, move: def.move, range: def.range,
    dmg: def.dmg, hit: def.hit,
    ability: def.ability || null, abilityText: def.abilityText || '',
    cooldown: 0, cooldownMax: def.cooldown || 0,
    ap: 2, pinned: 0, alive: true,
    cloak: def.cloak, trim: def.trim, skin: def.skin,
    intent: null, flash: 0, bob: Math.random() * 6.28,
  };
}

// The forecast a player reads before confirming an attack: base hit chance
// bent by cover, flanking and high ground, each shown as its own percent.
export function attackForecast(attacker, defender, board) {
  const cover = board.coverAt(defender.col, defender.row);
  const flank = board.isFlanked(defender, attacker.side);
  const high = board.heightAt(attacker.col, attacker.row) > board.heightAt(defender.col, defender.row);
  let hit = attacker.hit;
  const parts = [{ label: 'base', pct: attacker.hit }];
  if (cover > 0) { hit -= cover; parts.push({ label: 'cover', pct: -cover }); }
  if (flank) { hit += 15; parts.push({ label: 'flanking', pct: 15 }); }
  if (high) { hit += 10; parts.push({ label: 'high ground', pct: 10 }); }
  hit = Math.max(5, Math.min(100, hit));
  const crit = flank ? 25 : 10;
  return { hit, dmg: attacker.dmg, crit, parts, cover, flank, high };
}
