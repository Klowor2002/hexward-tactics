// HEXWARD — Hold the Last Bridge. A turn-based tactics game: four Wardens
// hold a hex bridge for six rounds against raiders whose intent is always
// telegraphed. Move and strike with action points, read the attack forecast
// (cover, flanking, high ground), shove foes into the river, pin, burn and
// mend with abilities, and survive the reinforcement waves.

import { Board, hexDistance, neighbours, terrainAt } from './board.js';
import { WARDENS, RAIDERS, makeUnit, attackForecast } from './units.js';
import { drawScene, hexAtPoint, hexCenter, END_TURN, W, H } from './render.js';
import { sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = W; canvas.height = H;

let seed = 7;
function rng() { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; }

const state = {
  units: [], board: null, selected: null, reachable: null,
  forecast: null, targetHex: null, abilityMode: false,
  round: 1, phase: 'player', log: [], floaters: [], projectiles: [],
  kills: 0, stars: 0, wardensAlive: 4, banner: null,
  objectiveText: 'Hold the bridge for 6 rounds, or rout every raider.',
};
let nextId = 1;

function logLine(s) { state.log.push(s); if (state.log.length > 30) state.log.shift(); }
function floater(unit, text, color, big = false) {
  const { x, y } = hexCenter(unit.col, unit.row);
  state.floaters.push({ x, y: y - 66, text, color, big, t: 0 });
}
function shoot(from, to, kind) {
  const a = hexCenter(from.col, from.row), b = hexCenter(to.col, to.row);
  state.projectiles.push({ x1: a.x + 14, y1: a.y - 30, x2: b.x, y2: b.y - 24, kind, t: 0 });
}

function setup() {
  state.units = []; nextId = 1;
  const wardenSpots = [[3, 3], [2, 2], [2, 4], [1, 3]];
  WARDENS.forEach((def, i) => state.units.push(makeUnit(def, 'warden', ...wardenSpots[i], nextId++)));
  const raiderSpots = [[7, 2], [7, 4], [9, 2], [8, 3], [8, 5], [10, 4]];
  RAIDERS.forEach((def, i) => state.units.push(makeUnit(def, 'raider', ...raiderSpots[i], nextId++)));
  state.board = new Board(state.units);
  state.round = 1; state.phase = 'player'; state.kills = 0;
  state.log = ['⚑ Raiders sighted east of the bridge.', 'Hold 6 rounds. Read their intent icons.'];
  state.floaters = []; state.projectiles = []; state.forecast = null;
  select(state.units[0]);
  planIntents();
}

function select(u) {
  state.selected = u && u.alive ? u : null;
  state.forecast = null; state.targetHex = null; state.abilityMode = false;
  state.reachable = u && u.ap > 0 && state.phase === 'player' ? state.board.reachable(u) : null;
}

function damage(target, amount, sourceName) {
  target.hp -= amount; target.flash = 1;
  floater(target, '-' + amount, target.side === 'warden' ? '#ff9a8a' : '#ffe27a', amount >= 12);
  if (target.hp <= 0 && target.alive) {
    target.alive = false;
    floater(target, 'ROUTED!', '#ffffff', true);
    logLine(`☠ ${target.name} routed by ${sourceName}`);
    if (target.side === 'raider') state.kills++;
  }
  checkEnd();
}

function strike(attacker, defender) {
  const f = attackForecast(attacker, defender, state.board);
  if (attacker.range > 1) { shoot(attacker, defender, attacker.kind === 'mage' ? 'fire' : 'arrow'); sfx.bow(); }
  else sfx.sword();
  const roll = rng() * 100;
  if (roll > f.hit) {
    floater(defender, 'MISS', '#cfe3d8');
    logLine(`${attacker.name} misses ${defender.name} (${f.hit}%)`);
  } else {
    const crit = rng() * 100 < f.crit;
    const dmg = f.dmg + (crit ? 5 : 0);
    if (crit) floater(defender, 'CRIT!', '#ffb35c', true);
    damage(defender, dmg, attacker.name);
    logLine(`${attacker.name} hits ${defender.name} for ${dmg}${crit ? ' (crit)' : ''}`);
    sfx.hurt();
  }
  attacker.ap = Math.max(0, attacker.ap - 1);
}

function useAbility(u, target) {
  if (u.cooldown > 0 || u.ap < 1) return false;
  if (u.kind === 'knight') {
    if (!target || target.side !== 'raider' || hexDistance(u, target) !== 1) return false;
    const [tc, tr] = state.board.shoveTarget(u, target);
    sfx.sword();
    if (terrainAt(tc, tr) === 'river') {
      floater(target, 'INTO THE RIVER!', '#7ad6f0', true);
      logLine(`🌊 ${u.name} shoves ${target.name} into the river!`);
      sfx.splash();
      target.hp = 0; damage(target, 0, u.name);
    } else if (state.board.passable(tc, tr, target)) {
      target.col = tc; target.row = tr;
      damage(target, 4, u.name);
      logLine(`🛡 ${u.name} shield-shoves ${target.name} back`);
    } else { damage(target, 6, u.name); logLine(`🛡 ${target.name} slammed into stone`); }
  } else if (u.kind === 'archer') {
    const foes = state.units.filter(e => e.alive && e.side === 'raider' && hexDistance(u, e) <= u.range)
      .sort((a, b) => a.hp - b.hp).slice(0, 2);
    if (!foes.length) return false;
    sfx.bow();
    for (const foe of foes) { shoot(u, foe, 'arrow'); foe.pinned = 1; damage(foe, 5, u.name); floater(foe, 'PINNED', '#a8e6a1'); }
    logLine(`🏹 ${u.name}'s pinning volley slows ${foes.length} raiders`);
  } else if (u.kind === 'mage') {
    if (!target || target.side !== 'raider' || hexDistance(u, target) > u.range) return false;
    shoot(u, target, 'fire'); sfx.fire();
    const splash = neighbours(target.col, target.row)
      .map(([c, r]) => state.board.unitAt(c, r)).filter(e => e && e.side === 'raider');
    damage(target, 11, u.name);
    for (const e of splash) damage(e, 5, u.name);
    floater(target, 'CINDERBURST', '#ffb35c', true);
    logLine(`🔥 ${u.name}'s cinderburst scorches ${1 + splash.length} raiders`);
  } else if (u.kind === 'medic') {
    const ally = target && target.side === 'warden' ? target :
      state.units.filter(a => a.alive && a.side === 'warden').sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
    if (!ally) return false;
    shoot(u, ally, 'heal'); sfx.heal();
    ally.hp = Math.min(ally.maxHp, ally.hp + 12); ally.pinned = 0;
    floater(ally, '+12', '#a8e6a1', true);
    logLine(`✚ ${u.name} mends ${ally.name} (+12)`);
  }
  u.ap -= 1; u.cooldown = u.cooldownMax;
  return true;
}

// Enemy intent is planned in the open: each raider shows who it will hit.
function planIntents() {
  for (const e of state.units) {
    if (e.side !== 'raider' || !e.alive) continue;
    const wardens = state.units.filter(w => w.alive && w.side === 'warden');
    const nearest = wardens.sort((a, b) => hexDistance(e, a) - hexDistance(e, b))[0];
    if (!nearest) { e.intent = null; continue; }
    const inRange = hexDistance(e, nearest) <= e.range;
    e.intent = {
      icon: inRange ? (e.range > 1 ? '➶' : '⚔') : '➤',
      targetName: inRange ? nearest.name.split(' ').pop() : '',
      targetId: nearest.id,
    };
  }
}

function enemyPhase() {
  state.phase = 'enemy'; state.reachable = null; state.forecast = null;
  sfx.turn();
  const raiders = state.units.filter(u => u.alive && u.side === 'raider');
  let i = 0;
  const step = () => {
    if (state.phase !== 'enemy') return;
    if (i >= raiders.length) return nextRound();
    const e = raiders[i++];
    if (!e.alive) return step();
    const wardens = state.units.filter(w => w.alive && w.side === 'warden');
    if (!wardens.length) return checkEnd();
    let target = wardens.find(w => w.id === (e.intent && e.intent.targetId)) ||
      wardens.sort((a, b) => hexDistance(e, a) - hexDistance(e, b))[0];
    // advance toward the target (or across the bridge) within move allowance
    if (hexDistance(e, target) > e.range) {
      const reach = state.board.reachable(e);
      let best = null, bestScore = 1e9;
      for (const key of reach.keys()) {
        const [c, r] = key.split(',').map(Number);
        const score = hexDistance({ col: c, row: r }, target) * 10 - (c < e.col ? 3 : 0);
        if (score < bestScore) { bestScore = score; best = [c, r]; }
      }
      if (best) { e.col = best[0]; e.row = best[1]; sfx.move(); }
    }
    setTimeout(() => {
      if (e.alive && target.alive && hexDistance(e, target) <= e.range) strike(e, target);
      e.pinned = 0;
      setTimeout(step, 420);
    }, 380);
  };
  setTimeout(step, 500);
}

function nextRound() {
  state.round++;
  if (state.round > 6) return endGame(true);
  if (state.round === 3 || state.round === 5) {
    const spots = state.round === 3 ? [[10, 1], [10, 5]] : [[10, 3], [9, 0]];
    const defs = state.round === 3 ? [RAIDERS[0], RAIDERS[2]] : [RAIDERS[3], RAIDERS[0]];
    spots.forEach(([c, r], i) => {
      if (!state.board.unitAt(c, r)) {
        const u = makeUnit(defs[i], 'raider', c, r, nextId++);
        state.units.push(u);
        floater(u, 'REINFORCEMENT', '#ff9a8a');
      }
    });
    state.banner = { text: `⚑ Round ${state.round} — reinforcements!`, t: 0 };
    logLine(`⚑ Raider reinforcements arrive (round ${state.round})`);
  } else {
    state.banner = { text: `⚑ Round ${state.round} of 6`, t: 0 };
  }
  for (const u of state.units) {
    if (u.side === 'warden') { u.ap = 2; if (u.cooldown > 0) u.cooldown--; }
  }
  state.phase = 'player';
  planIntents();
  const first = state.units.find(u => u.alive && u.side === 'warden');
  select(first);
  sfx.turn();
}

function checkEnd() {
  const wardens = state.units.filter(u => u.alive && u.side === 'warden');
  const raiders = state.units.filter(u => u.alive && u.side === 'raider');
  state.wardensAlive = wardens.length;
  if (!wardens.length) endGame(false);
  else if (!raiders.length && state.round >= 3) endGame(true);
}

function endGame(win) {
  if (state.phase === 'victory' || state.phase === 'defeat') return;
  state.phase = win ? 'victory' : 'defeat';
  state.stars = !win ? 0 : state.wardensAlive >= 4 ? 3 : state.wardensAlive >= 3 ? 2 : 1;
  state.objectiveText = win ? 'The crossing is held.' : 'The crossing is lost.';
  win ? sfx.victory() : sfx.defeat();
}

function handleClick(px, py) {
  if (state.phase === 'victory' || state.phase === 'defeat') { setup(); return; }
  if (state.phase !== 'player') return;
  if (px >= END_TURN.x && px <= END_TURN.x + END_TURN.w && py >= END_TURN.y && py <= END_TURN.y + END_TURN.h) {
    enemyPhase(); return;
  }
  // unit cards select Wardens
  if (py >= 596 && px < 930) {
    const i = Math.floor((px - 18) / 228);
    const wardens = state.units.filter(u => u.side === 'warden');
    if (wardens[i] && wardens[i].alive) { select(wardens[i]); sfx.select(); }
    return;
  }
  const hex = hexAtPoint(px, py);
  if (!hex) return;
  const clicked = state.board.unitAt(hex.col, hex.row);
  const sel = state.selected;
  if (clicked && clicked.side === 'warden' && !(state.abilityMode && sel && sel.kind === 'medic')) {
    select(clicked); sfx.select(); return;
  }
  if (!sel || sel.ap < 1) return;
  if (state.abilityMode) {
    if (useAbility(sel, clicked)) { state.abilityMode = false; select(sel); planIntents(); }
    return;
  }
  if (clicked && clicked.side === 'raider') {
    if (hexDistance(sel, clicked) > sel.range) {
      logLine(`${clicked.name} is out of ${sel.name}'s range (${sel.range})`);
      return;
    }
    if (state.forecast && state.forecast.defender === clicked) {
      strike(sel, clicked);
      state.forecast = null; state.targetHex = null;
      select(sel); planIntents();
    } else {
      const f = attackForecast(sel, clicked, state.board);
      state.forecast = { ...f, attacker: sel, defender: clicked };
      state.targetHex = { col: clicked.col, row: clicked.row };
      sfx.select();
    }
    return;
  }
  const key = hex.col + ',' + hex.row;
  if (state.reachable && state.reachable.has(key)) {
    sel.col = hex.col; sel.row = hex.row; sel.ap -= 1;
    sfx.move();
    logLine(`${sel.name} moves to ${terrainAt(hex.col, hex.row)}`);
    select(sel); planIntents();
  }
}

canvas.addEventListener('pointerdown', ev => {
  const rect = canvas.getBoundingClientRect();
  handleClick((ev.clientX - rect.left) * W / rect.width, (ev.clientY - rect.top) * H / rect.height);
});

window.addEventListener('keydown', ev => {
  const wardens = state.units.filter(u => u.side === 'warden');
  if (ev.key >= '1' && ev.key <= '4') {
    const u = wardens[Number(ev.key) - 1];
    if (u && u.alive) select(u);
  } else if (ev.key === 'e' || ev.key === 'E' || ev.key === ' ') {
    if (state.phase === 'player') enemyPhase();
  } else if (ev.key === 'q' || ev.key === 'Q') {
    const sel = state.selected;
    if (sel && state.phase === 'player' && sel.cooldown === 0) {
      if (sel.kind === 'archer' || sel.kind === 'medic') {
        if (useAbility(sel, null)) { select(sel); planIntents(); }
      } else {
        state.abilityMode = true;
        logLine(`✦ ${sel.ability}: click a target in range`);
      }
    }
  } else if (ev.key === 'r' || ev.key === 'R') setup();
});

// Staged scenes for screenshots: real game state, posed mid-battle.
function stageShot(name) {
  setup();
  const [knight, archer, mage, medic] = state.units.filter(u => u.side === 'warden');
  const raiders = state.units.filter(u => u.side === 'raider');
  state.round = 3;
  knight.col = 5; knight.row = 3; knight.hp = 26;
  archer.col = 2; archer.row = 3; archer.ap = 1;
  mage.col = 6; mage.row = 4;
  medic.col = 1; medic.row = 3;
  raiders[0].col = 6; raiders[0].row = 3; raiders[0].hp = 13;
  raiders[1].col = 6; raiders[1].row = 2; raiders[1].hp = 17;
  raiders[2].col = 8; raiders[2].row = 2;
  raiders[3].col = 7; raiders[3].row = 3; raiders[3].hp = 29;
  raiders[4].col = 7; raiders[4].row = 5;
  raiders[5].col = 9; raiders[5].row = 4;
  state.log = ['🏹 Wren hits Crossbow for 7', '🛡 Ser Brann holds the bridge hex',
    '🔥 Odile\'s cinderburst scorches 2 raiders', '☠ Raider routed by Ser Brann',
    '⚑ Raider reinforcements arrive (round 3)'];
  state.kills = 1;
  planIntents();
  if (name === 'cover') {
    select(knight);
    const target = raiders[0];
    const f = attackForecast(knight, target, state.board);
    state.forecast = { ...f, attacker: knight, defender: target };
    state.targetHex = { col: target.col, row: target.row };
    shoot(archer, raiders[1], 'arrow');
    state.projectiles[0].t = 0.55;
    shoot(mage, raiders[4], 'fire');
    state.projectiles[1].t = 0.4;
    floater(raiders[0], '-9', '#ffe27a', true);
    floater(knight, '-7', '#ff9a8a');
    floater(raiders[3], 'CRIT!', '#ffb35c', true);
    state.floaters.forEach(f2 => f2.t = 0.25);
  } else if (name === 'forecast') {
    select(archer);
    const target = raiders[1];
    const f = attackForecast(archer, target, state.board);
    state.forecast = { ...f, attacker: archer, defender: target };
    state.targetHex = { col: target.col, row: target.row };
    shoot(archer, target, 'arrow');
    state.projectiles[0].t = 0.55;
    shoot(mage, raiders[4], 'fire');
    state.projectiles[1].t = 0.4;
    floater(raiders[0], '-9', '#ffe27a', true);
    floater(knight, '-7', '#ff9a8a');
    floater(raiders[3], 'CRIT!', '#ffb35c', true);
    state.floaters.forEach(f2 => f2.t = 0.25);
  } else if (name === 'enemy') {
    state.phase = 'enemy';
    state.banner = { text: '⚔ Enemy phase — telegraphs resolve', t: 1 };
    select(knight); state.reachable = null;
    floater(knight, '-12', '#ff9a8a', true);
    floater(medic, '+12', '#a8e6a1', true);
    state.floaters.forEach(f2 => f2.t = 0.3);
    shoot(raiders[2], archer, 'arrow');
    state.projectiles[0].t = 0.6;
  } else if (name === 'victory') {
    state.round = 6; state.kills = 9; state.wardensAlive = 4;
    raiders.forEach(r => r.alive = false);
    state.phase = 'victory'; state.stars = 3;
    select(knight); state.reachable = null;
  }
}

const params = new URLSearchParams(location.search);
if (params.get('seed')) seed = Number(params.get('seed')) || 7;
if (params.get('shot')) stageShot(params.get('shot'));
else setup();

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  for (const f of state.floaters) f.t += dt;
  state.floaters = state.floaters.filter(f => f.t < 1.4);
  for (const p of state.projectiles) p.t += dt * 1.6;
  state.projectiles = state.projectiles.filter(p => p.t < 1);
  for (const u of state.units) if (u.flash > 0) u.flash -= dt * 2;
  if (state.banner) { state.banner.t += dt; if (state.banner.t > 2.2) state.banner = null; }
  drawScene(ctx, state, now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
