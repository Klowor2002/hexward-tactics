// Rendering HEXWARD: a golden-hour hex bridge, banner posts and watch-towers,
// Warden and raider figures mid-volley, telegraphed enemy intent, damage
// numbers, and a full tactics HUD — initiative bar, unit cards, forecast
// panel, killfeed, minimap and terrain legend.

import { COLS, ROWS, terrainAt, TERRAIN } from './board.js';

export const W = 1280, H = 720;
const OX = 92, OY = 128, DX = 68, DY = 57, HR = 39;
export const END_TURN = { x: 1012, y: 612, w: 232, h: 52 };

export function hexCenter(col, row) {
  return { x: OX + col * DX + (row % 2) * (DX / 2), y: OY + row * DY };
}
export function hexAtPoint(px, py) {
  let best = null, bestD = 1e9;
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const { x, y } = hexCenter(c, r);
    const d = (px - x) ** 2 + (py - y) ** 2;
    if (d < bestD) { bestD = d; best = { col: c, row: r }; }
  }
  return bestD < HR * HR ? best : null;
}

function hexPath(ctx, x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = Math.PI / 3 * i + Math.PI / 6;
    const px = x + r * Math.cos(a), py = y + r * 0.86 * Math.sin(a);
    i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

const TILE_FILL = {
  grass: '#7fae56', bridge: '#c9b18a', river: '#2e8fa3', banner: '#86b25c',
  tower: '#b7a37e', reeds: '#6fae7e', rock: '#8d9a7b',
};

function drawBackdrop(ctx, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#f7c873'); sky.addColorStop(0.35, '#f2a65e');
  sky.addColorStop(0.62, '#7fb069'); sky.addColorStop(1, '#4e7d46');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  // sun and far hills
  const sun = ctx.createRadialGradient(1080, 84, 8, 1080, 84, 190);
  sun.addColorStop(0, 'rgba(255,244,200,0.95)'); sun.addColorStop(1, 'rgba(255,244,200,0)');
  ctx.fillStyle = sun; ctx.fillRect(860, 0, 420, 300);
  ctx.fillStyle = '#fff3c4'; ctx.beginPath(); ctx.arc(1080, 84, 34, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(90,110,70,0.55)';
  ctx.beginPath(); ctx.moveTo(0, 118);
  for (let x = 0; x <= W; x += 80) ctx.lineTo(x, 92 + 26 * Math.sin(x * 0.011 + 2));
  ctx.lineTo(W, 150); ctx.lineTo(0, 150); ctx.fill();
  // the river, flowing under the bridge
  const rx = OX + 4 * DX - 46, rw = 3 * DX + 58;
  const river = ctx.createLinearGradient(rx, 0, rx + rw, 0);
  river.addColorStop(0, '#257d94'); river.addColorStop(0.5, '#3fb3c4'); river.addColorStop(1, '#257d94');
  ctx.fillStyle = river; ctx.fillRect(rx, 96, rw, H - 96);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2;
  for (let i = 0; i < 26; i++) {
    const y = 110 + ((i * 67 + time * 0.03) % 560);
    const x = rx + 14 + (i * 53) % (rw - 60);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 16, y - 5, x + 34, y); ctx.stroke();
  }
  // bridge shadow on the water
  ctx.fillStyle = 'rgba(30,60,70,0.35)';
  ctx.fillRect(rx - 6, OY + 2 * DY - 30, rw + 12, 3 * DY + 34);
}

function drawTile(ctx, col, row, state, time) {
  const { x, y } = hexCenter(col, row);
  const kind = terrainAt(col, row);
  const lift = kind === 'bridge' ? 7 : kind === 'tower' ? 12 : 0;
  if (lift) { // extruded side, the isometric read
    hexPath(ctx, x, y, HR - 2); ctx.fillStyle = kind === 'bridge' ? '#8a7350' : '#7d6a4c'; ctx.fill();
  }
  hexPath(ctx, x, y - lift, HR - 2);
  ctx.fillStyle = TILE_FILL[kind]; ctx.fill();
  ctx.strokeStyle = 'rgba(60,50,30,0.35)'; ctx.lineWidth = 1.5; ctx.stroke();
  // checker warmth so the board reads at thumbnail size
  if ((col + row) % 2 === 0 && kind === 'grass') {
    hexPath(ctx, x, y, HR - 2); ctx.fillStyle = 'rgba(255,240,180,0.13)'; ctx.fill();
  }
  if (kind === 'bridge') {
    ctx.strokeStyle = 'rgba(110,88,58,0.6)'; ctx.lineWidth = 2;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath(); ctx.moveTo(x - 30, y - lift + i * 13); ctx.lineTo(x + 30, y - lift + i * 13); ctx.stroke();
    }
    ctx.fillStyle = '#a68a5f';
    ctx.fillRect(x - 34, y - lift - 30, 68, 5); ctx.fillRect(x - 34, y - lift + 25, 68, 5);
  }
  if (kind === 'banner') {
    ctx.strokeStyle = '#6b4a2f'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x - 18, y + 16); ctx.lineTo(x - 18, y - 42); ctx.stroke();
    const wave = Math.sin(time * 0.004 + col) * 4;
    ctx.fillStyle = '#2e7f86';
    ctx.beginPath(); ctx.moveTo(x - 18, y - 42); ctx.lineTo(x + 16, y - 34 + wave);
    ctx.lineTo(x - 18, y - 22); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f2c14e'; ctx.beginPath(); ctx.arc(x - 6, y - 33 + wave / 2, 4, 0, 7); ctx.fill();
  }
  if (kind === 'tower') {
    ctx.fillStyle = '#9a8663'; ctx.fillRect(x - 20, y - lift - 34, 40, 36);
    ctx.fillStyle = '#b7a37e';
    for (let i = 0; i < 4; i++) ctx.fillRect(x - 20 + i * 11, y - lift - 42, 7, 10);
    ctx.fillStyle = '#5d4a33'; ctx.fillRect(x - 5, y - lift - 22, 10, 14);
  }
  if (kind === 'reeds') {
    ctx.strokeStyle = '#3f7d4e'; ctx.lineWidth = 3;
    for (let i = -2; i <= 2; i++) {
      const sway = Math.sin(time * 0.003 + i + col) * 3;
      ctx.beginPath(); ctx.moveTo(x + i * 9, y + 14);
      ctx.quadraticCurveTo(x + i * 9 + sway, y - 8, x + i * 9 + sway * 2, y - 24); ctx.stroke();
    }
  }
  if (kind === 'rock') {
    ctx.fillStyle = '#8b8f8a';
    ctx.beginPath(); ctx.moveTo(x - 18, y + 16); ctx.lineTo(x - 8, y - 26);
    ctx.lineTo(x + 10, y - 32); ctx.lineTo(x + 20, y + 16); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.moveTo(x - 8, y - 26); ctx.lineTo(x + 10, y - 32); ctx.lineTo(x + 4, y + 16); ctx.lineTo(x - 6, y + 16); ctx.fill();
  }
  // movement / target highlights
  const key = col + ',' + row;
  if (state.reachable && state.reachable.has(key)) {
    hexPath(ctx, x, y - lift, HR - 5);
    ctx.fillStyle = 'rgba(90,200,250,0.26)'; ctx.fill();
    ctx.strokeStyle = '#bdefff'; ctx.lineWidth = 2; ctx.stroke();
  }
  if (state.targetHex && state.targetHex.col === col && state.targetHex.row === row) {
    hexPath(ctx, x, y - lift, HR - 4);
    ctx.strokeStyle = '#ff5a4e'; ctx.lineWidth = 3.5; ctx.stroke();
  }
}

function drawFigure(ctx, u, x, y, time, selected) {
  const bob = Math.sin(time * 0.005 + u.bob) * 1.6;
  y += bob;
  ctx.fillStyle = 'rgba(40,40,30,0.35)';
  ctx.beginPath(); ctx.ellipse(x, y + 22, 17, 6, 0, 0, 7); ctx.fill();
  if (selected) {
    ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(x, y + 22, 24, 9, 0, 0, 7); ctx.stroke();
  }
  const big = u.kind === 'brute' ? 1.35 : 1;
  ctx.save(); ctx.translate(x, y); ctx.scale(big, big);
  if (u.flash > 0) { ctx.globalAlpha = 0.55 + 0.45 * Math.sin(time * 0.05); }
  // cloak / body
  ctx.fillStyle = u.cloak;
  ctx.beginPath(); ctx.moveTo(-13, 22); ctx.quadraticCurveTo(-15, -6, -7, -14);
  ctx.lineTo(7, -14); ctx.quadraticCurveTo(15, -6, 13, 22); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(30,25,20,0.55)'; ctx.lineWidth = 1.6; ctx.stroke();
  // belt and trim
  ctx.fillStyle = u.trim; ctx.fillRect(-10, 6, 20, 4);
  ctx.fillRect(-2, -14, 4, 20);
  // head, hood or helm
  ctx.fillStyle = u.skin; ctx.beginPath(); ctx.arc(0, -22, 8.5, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(30,25,20,0.4)'; ctx.stroke();
  ctx.fillStyle = '#2c2c2c';
  ctx.beginPath(); ctx.arc(-3, -22, 1.3, 0, 7); ctx.arc(3, -22, 1.3, 0, 7); ctx.fill();
  if (u.kind === 'knight' || u.kind === 'raider' || u.kind === 'brute') {
    ctx.fillStyle = u.kind === 'knight' ? '#cfd6da' : '#6e6e6e';
    ctx.beginPath(); ctx.arc(0, -25, 9, Math.PI, 0); ctx.fill();
    ctx.fillRect(-9, -26, 18, 3);
    if (u.kind === 'knight') { ctx.fillStyle = '#c64b4b'; ctx.fillRect(-2, -40, 4, 9); }
    if (u.kind === 'brute') { // horns
      ctx.strokeStyle = '#e8e0c8'; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(-8, -27); ctx.quadraticCurveTo(-16, -34, -13, -42); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(8, -27); ctx.quadraticCurveTo(16, -34, 13, -42); ctx.stroke();
    }
  } else {
    ctx.fillStyle = u.cloak;
    ctx.beginPath(); ctx.arc(0, -24, 10, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-10, -24); ctx.lineTo(0, -38); ctx.lineTo(10, -24); ctx.closePath(); ctx.fill();
  }
  // weapons, each silhouette distinct at thumbnail size
  ctx.lineCap = 'round';
  if (u.kind === 'knight' || u.kind === 'raider' || u.kind === 'brute') {
    ctx.strokeStyle = '#e8edf0'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(13, 2); ctx.lineTo(27, -18); ctx.stroke();
    ctx.strokeStyle = '#8a6a3b'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(10, 5); ctx.lineTo(16, -1); ctx.stroke();
    if (u.kind === 'knight') { // tower shield with the bridge sigil
      ctx.fillStyle = '#2e7f86'; roundRect(ctx, -24, -10, 15, 30, 4); ctx.fill();
      ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#f2c14e'; ctx.fillRect(-19, -2, 5, 14); ctx.fillRect(-22, 2, 11, 4);
    }
  }
  if (u.kind === 'archer') {
    ctx.strokeStyle = '#7a4a26'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(16, -4, 17, -1.25, 1.25); ctx.stroke();
    ctx.strokeStyle = '#f6e3b4'; ctx.lineWidth = 1.4;
    const bx = 16 + 17 * Math.cos(1.25), by = 17 * Math.sin(1.25);
    ctx.beginPath(); ctx.moveTo(bx, -4 - by); ctx.lineTo(bx - 7, -4); ctx.lineTo(bx, -4 + by); ctx.stroke();
    ctx.strokeStyle = '#e8edf0'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(bx - 7, -4); ctx.lineTo(30, -4); ctx.stroke();
  }
  if (u.kind === 'crossbow') {
    ctx.strokeStyle = '#6b4a2f'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(6, -2); ctx.lineTo(26, -2); ctx.stroke();
    ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(24, -13); ctx.lineTo(24, 9); ctx.stroke();
  }
  if (u.kind === 'mage') {
    ctx.strokeStyle = '#6b4a2f'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(14, 20); ctx.lineTo(20, -30); ctx.stroke();
    const glow = ctx.createRadialGradient(20, -34, 1, 20, -34, 15);
    glow.addColorStop(0, '#ffd98a'); glow.addColorStop(0.5, 'rgba(255,140,60,0.85)');
    glow.addColorStop(1, 'rgba(255,120,40,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(20, -34, 15, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff0c0'; ctx.beginPath(); ctx.arc(20, -34, 4.5, 0, 7); ctx.fill();
  }
  if (u.kind === 'medic') {
    ctx.strokeStyle = '#8a6a3b'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(14, 20); ctx.lineTo(17, -16); ctx.stroke();
    const glow = ctx.createRadialGradient(17, -22, 1, 17, -22, 14);
    glow.addColorStop(0, '#fff6d8'); glow.addColorStop(1, 'rgba(255,220,140,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(17, -22, 14, 0, 7); ctx.fill();
    ctx.fillStyle = '#c64b4b';
    ctx.fillRect(14.5, -27, 5, 10); ctx.fillRect(12, -24.5, 10, 5);
  }
  ctx.restore();
  // hp bar + ap pips
  const bw = 40;
  ctx.fillStyle = 'rgba(20,20,20,0.65)'; roundRect(ctx, x - bw / 2, y - 52 * big, bw, 7, 3); ctx.fill();
  ctx.fillStyle = u.side === 'warden' ? '#69d66f' : '#ff7a5c';
  roundRect(ctx, x - bw / 2 + 1, y - 52 * big + 1, (bw - 2) * Math.max(0, u.hp / u.maxHp), 5, 2); ctx.fill();
  if (u.side === 'warden') {
    for (let i = 0; i < 2; i++) {
      ctx.fillStyle = i < u.ap ? '#ffe27a' : 'rgba(255,255,255,0.3)';
      ctx.beginPath(); ctx.arc(x - 7 + i * 14, y - 60 * big, 4, 0, 7); ctx.fill();
    }
  }
  // telegraphed intent: what this raider will do on the enemy phase
  if (u.intent && u.side === 'raider') {
    const iy = y - 74 * big + Math.sin(time * 0.006 + u.bob) * 2;
    ctx.fillStyle = 'rgba(30,20,20,0.82)';
    ctx.beginPath(); ctx.arc(x, iy, 13, 0, 7); ctx.fill();
    ctx.strokeStyle = '#ff8a70'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#ffd9c9'; ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(u.intent.icon, x, iy + 1);
    if (u.intent.targetName) {
      ctx.font = 'bold 10px system-ui, sans-serif'; ctx.fillStyle = '#ffe9dd';
      ctx.fillText(u.intent.targetName, x, iy - 19);
    }
  }
}

function panel(ctx, x, y, w, h, alpha = 0.86) {
  ctx.fillStyle = `rgba(24,34,40,${alpha})`;
  roundRect(ctx, x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(242,193,78,0.55)'; ctx.lineWidth = 1.6; ctx.stroke();
}

function text(ctx, str, x, y, size, color = '#f4ecd8', bold = false, align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${bold ? '700 ' : ''}${size}px system-ui, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function drawTopBar(ctx, state) {
  panel(ctx, 18, 14, 1244, 62, 0.88);
  text(ctx, 'HEXWARD', 36, 38, 30, '#ffe27a', true);
  text(ctx, 'Hold the Last Bridge', 36, 62, 13, '#cfe3d8');
  text(ctx, `⚑ HOLD THE BRIDGE — Round ${state.round} of 6`, 330, 36, 19, '#ffffff', true);
  text(ctx, state.phase === 'player' ? 'Your move: select a Warden, move, strike. Enemy intent is telegraphed.'
    : state.phase === 'enemy' ? 'Enemy phase — the raiders act on their telegraphs!'
    : state.objectiveText, 330, 60, 13.5, '#cfe3d8');
  // initiative bar: every living unit in acting order
  const order = [...state.units].filter(u => u.alive)
    .sort((a, b) => (a.side === b.side ? 0 : a.side === 'warden' ? -1 : 1));
  let ix = 900;
  text(ctx, 'INITIATIVE', ix, 26, 10, '#9fb8ac', true);
  order.slice(0, 9).forEach(u => {
    ctx.fillStyle = u.cloak; ctx.beginPath(); ctx.arc(ix + 11, 52, 11, 0, 7); ctx.fill();
    ctx.strokeStyle = state.selected === u ? '#ffe27a' : 'rgba(255,255,255,0.5)';
    ctx.lineWidth = state.selected === u ? 3 : 1.4; ctx.stroke();
    text(ctx, u.name[0], ix + 11, 53, 11, '#ffffff', true, 'center');
    ix += 27;
  });
  const wave = state.round >= 5 ? 'Final wave on the field' :
    `Reinforcements: round ${state.round < 3 ? 3 : 5} ⏳`;
  text(ctx, wave, 1244, 26, 11.5, '#ffd9a8', true, 'right');
}

function drawUnitCards(ctx, state) {
  const wardens = state.units.filter(u => u.side === 'warden');
  wardens.forEach((u, i) => {
    const x = 18 + i * 228, y = 596, w = 216, h = 108;
    panel(ctx, x, y, w, h, state.selected === u ? 0.95 : 0.82);
    if (state.selected === u) { ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = 3; roundRect(ctx, x, y, w, h, 12); ctx.stroke(); }
    if (!u.alive) ctx.globalAlpha = 0.45;
    ctx.fillStyle = u.cloak; ctx.beginPath(); ctx.arc(x + 30, y + 34, 19, 0, 7); ctx.fill();
    ctx.fillStyle = u.skin; ctx.beginPath(); ctx.arc(x + 30, y + 28, 9, 0, 7); ctx.fill();
    text(ctx, `${i + 1} · ${u.name}`, x + 58, y + 24, 16.5, '#ffffff', true);
    text(ctx, u.title, x + 58, y + 44, 12, '#b9d2c4');
    text(ctx, `HP ${Math.max(0, u.hp)}/${u.maxHp}`, x + 14, y + 68, 13, '#a8e6a1', true);
    ctx.fillStyle = 'rgba(255,255,255,0.18)'; roundRect(ctx, x + 92, y + 62, 110, 10, 5); ctx.fill();
    ctx.fillStyle = '#69d66f'; roundRect(ctx, x + 92, y + 62, 110 * Math.max(0, u.hp / u.maxHp), 10, 5); ctx.fill();
    const ap = '●'.repeat(u.ap) + '○'.repeat(2 - u.ap);
    text(ctx, `AP ${ap}  Move ${u.move}  Rng ${u.range}  Dmg ${u.dmg}`, x + 14, y + 88, 12, '#e8dfc8');
    const cd = u.cooldown > 0 ? ` (${u.cooldown})` : ' ready [Q]';
    text(ctx, `✦ ${u.ability}${cd}`, x + 14, y + 103, 11.5, u.cooldown > 0 ? '#8fa89b' : '#ffd98a', true);
    ctx.globalAlpha = 1;
  });
}

function drawSidePanel(ctx, state) {
  const x = 992, w = 270;
  panel(ctx, x, 88, w, 512, 0.86);
  // minimap
  text(ctx, 'THE CROSSING', x + 16, 108, 11, '#9fb8ac', true);
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const mx = x + 24 + c * 19 + (r % 2) * 9, my = 126 + r * 15;
    ctx.fillStyle = TILE_FILL[terrainAt(c, r)];
    ctx.beginPath(); ctx.arc(mx, my, 7, 0, 7); ctx.fill();
  }
  for (const u of state.units) {
    if (!u.alive) continue;
    const mx = x + 24 + u.col * 19 + (u.row % 2) * 9, my = 126 + u.row * 15;
    ctx.fillStyle = u.side === 'warden' ? '#ffe27a' : '#ff5a4e';
    ctx.beginPath(); ctx.arc(mx, my, 4, 0, 7); ctx.fill();
    ctx.strokeStyle = '#1d2b33'; ctx.lineWidth = 1.2; ctx.stroke();
  }
  // forecast / selected info
  let fy = 252;
  if (state.forecast) {
    const f = state.forecast;
    text(ctx, 'ATTACK FORECAST', x + 16, fy, 11, '#9fb8ac', true); fy += 24;
    text(ctx, `${f.attacker.name} → ${f.defender.name}`, x + 16, fy, 16, '#ffffff', true); fy += 26;
    text(ctx, `${f.hit}%`, x + 16, fy + 8, 34, f.hit >= 75 ? '#a8e6a1' : '#ffd98a', true);
    text(ctx, `to hit · ${f.dmg} dmg`, x + 92, fy, 14, '#e8dfc8');
    text(ctx, `crit ${f.crit}% · foe HP ${f.defender.hp}`, x + 92, fy + 20, 12.5, '#b9d2c4');
    fy += 44;
    for (const p of f.parts) {
      text(ctx, p.label, x + 16, fy, 12.5, '#cfe3d8');
      text(ctx, (p.pct > 0 && p.label !== 'base' ? '+' : '') + p.pct + '%',
        x + w - 16, fy, 12.5, p.pct < 0 ? '#ff9a8a' : '#a8e6a1', true, 'right');
      fy += 19;
    }
    text(ctx, 'Click the foe again to strike', x + 16, fy + 4, 12, '#ffd98a', true);
    fy += 30;
  } else if (state.selected) {
    const u = state.selected;
    text(ctx, 'SELECTED', x + 16, fy, 11, '#9fb8ac', true); fy += 24;
    text(ctx, `${u.name} — ${u.title}`, x + 16, fy, 15.5, '#ffffff', true); fy += 24;
    text(ctx, u.abilityText, x + 16, fy, 12, '#ffd98a'); fy += 22;
    text(ctx, 'Blue hexes: move · Red foe: forecast', x + 16, fy, 12, '#cfe3d8'); fy += 20;
    text(ctx, 'Q ability · E end turn · 1-4 select', x + 16, fy, 12, '#cfe3d8'); fy += 30;
  }
  // killfeed
  text(ctx, 'BATTLE LOG', x + 16, fy, 11, '#9fb8ac', true); fy += 20;
  for (const line of state.log.slice(-6)) {
    text(ctx, line, x + 16, fy, 12, '#e8dfc8'); fy += 18;
  }
  // terrain legend
  fy = Math.max(fy + 6, 486);
  text(ctx, 'TERRAIN', x + 16, fy, 11, '#9fb8ac', true); fy += 19;
  const legend = [['bridge', 'Bridge — high ground'], ['banner', 'Banner — cover −20%'],
    ['tower', 'Tower — cover + height'], ['river', 'River — shove is lethal']];
  for (const [kind, label] of legend) {
    ctx.fillStyle = TILE_FILL[kind]; ctx.beginPath(); ctx.arc(x + 24, fy, 7, 0, 7); ctx.fill();
    text(ctx, label, x + 40, fy, 12, '#cfe3d8'); fy += 19;
  }
  // end turn button
  const b = END_TURN;
  ctx.fillStyle = state.phase === 'player' ? '#c64b4b' : '#5d6a70';
  roundRect(ctx, b.x, b.y, b.w, b.h, 12); ctx.fill();
  ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, state.phase === 'player' ? 'END TURN  [E]' : 'ENEMY PHASE…',
    b.x + b.w / 2, b.y + b.h / 2, 19, '#ffffff', true, 'center');
}

function drawProjectiles(ctx, state) {
  for (const p of state.projectiles) {
    const t = p.t;
    const x = p.x1 + (p.x2 - p.x1) * t;
    const y = p.y1 + (p.y2 - p.y1) * t - Math.sin(t * Math.PI) * 46;
    if (p.kind === 'fire') {
      const g = ctx.createRadialGradient(x, y, 1, x, y, 20);
      g.addColorStop(0, '#fff0c0'); g.addColorStop(0.5, 'rgba(255,140,60,0.9)');
      g.addColorStop(1, 'rgba(255,120,40,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 20, 0, 7); ctx.fill();
    } else if (p.kind === 'heal') {
      ctx.fillStyle = '#a8e6a1'; ctx.font = 'bold 20px system-ui'; ctx.textAlign = 'center';
      ctx.fillText('✚', x, y);
    } else {
      const ang = Math.atan2(p.y2 - p.y1 - Math.cos(t * Math.PI) * 46, p.x2 - p.x1);
      ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
      ctx.strokeStyle = '#f6e3b4'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-16, 0); ctx.lineTo(10, 0); ctx.stroke();
      ctx.fillStyle = '#e8edf0';
      ctx.beginPath(); ctx.moveTo(10, -4); ctx.lineTo(19, 0); ctx.lineTo(10, 4); ctx.fill();
      ctx.restore();
    }
  }
}

function drawFloaters(ctx, state) {
  for (const f of state.floaters) {
    ctx.globalAlpha = Math.max(0, 1 - f.t / 1.4);
    ctx.font = `800 ${f.big ? 34 : 25}px system-ui, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(30,25,20,0.8)';
    const y = f.y - f.t * 44;
    ctx.strokeText(f.text, f.x, y);
    ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, y);
    ctx.globalAlpha = 1;
  }
}

function drawEndScreen(ctx, state) {
  ctx.fillStyle = 'rgba(20,28,34,0.62)'; ctx.fillRect(0, 0, W, H);
  panel(ctx, 340, 150, 600, 400, 0.94);
  const win = state.phase === 'victory';
  text(ctx, win ? '⚑ THE BRIDGE HOLDS' : 'THE BRIDGE FALLS', W / 2, 216, 42,
    win ? '#ffe27a' : '#ff9a8a', true, 'center');
  text(ctx, win ? `Held for ${state.round} rounds · ${state.kills} raiders routed · ${state.wardensAlive} Wardens standing`
    : 'The raiders cross at dusk. The Wardens will regroup.', W / 2, 258, 16, '#e8dfc8', false, 'center');
  if (win) {
    const stars = state.stars;
    for (let i = 0; i < 3; i++) {
      text(ctx, '★', W / 2 - 56 + i * 56, 316, 52, i < stars ? '#f2c14e' : 'rgba(255,255,255,0.25)', true, 'center');
    }
    text(ctx, stars === 3 ? 'Flawless ward — every Warden standing' :
      stars === 2 ? 'A hard-held crossing' : 'Held by a thread', W / 2, 356, 15, '#cfe3d8', false, 'center');
  }
  // campaign strip: the road beyond this bridge
  text(ctx, 'CAMPAIGN — THE THREE CROSSINGS', W / 2, 402, 12, '#9fb8ac', true, 'center');
  const maps = [['1 · Last Bridge', win], ['2 · Sunken Ford', false], ['3 · Ember Gate', false]];
  maps.forEach(([label, done], i) => {
    const x = 420 + i * 160;
    ctx.fillStyle = done ? '#2e7f86' : 'rgba(255,255,255,0.1)';
    roundRect(ctx, x, 422, 140, 54, 10); ctx.fill();
    ctx.strokeStyle = 'rgba(242,193,78,0.6)'; ctx.stroke();
    text(ctx, label, x + 70, 442, 13.5, '#ffffff', true, 'center');
    text(ctx, done ? '✓ held' : 'locked', x + 70, 462, 12, done ? '#a8e6a1' : '#8fa89b', false, 'center');
  });
  text(ctx, 'Press R or click to play again', W / 2, 516, 15, '#ffd98a', true, 'center');
}

export function drawScene(ctx, state, time) {
  drawBackdrop(ctx, time);
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++) drawTile(ctx, c, r, state, time);
  // trees framing the banks
  for (const [tx, ty, s] of [[44, 150, 1], [52, 470, 1.2], [940, 150, 1.1], [952, 500, 0.9], [36, 320, 0.8]]) {
    ctx.fillStyle = '#6b4a2f'; ctx.fillRect(tx - 4, ty, 8, 30 * s);
    ctx.fillStyle = '#3f7d4e';
    ctx.beginPath(); ctx.arc(tx, ty - 18 * s, 30 * s, 0, 7); ctx.fill();
    ctx.fillStyle = '#4d9459';
    ctx.beginPath(); ctx.arc(tx - 14 * s, ty - 6 * s, 20 * s, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(tx + 15 * s, ty - 8 * s, 19 * s, 0, 7); ctx.fill();
  }
  drawProjectiles(ctx, state);
  const sorted = [...state.units].filter(u => u.alive).sort((a, b) => a.row - b.row);
  for (const u of sorted) {
    const { x, y } = hexCenter(u.col, u.row);
    const lift = terrainAt(u.col, u.row) === 'bridge' ? 7 : terrainAt(u.col, u.row) === 'tower' ? 12 : 0;
    drawFigure(ctx, u, x, y - lift, time, state.selected === u);
  }
  drawFloaters(ctx, state);
  drawTopBar(ctx, state);
  drawUnitCards(ctx, state);
  drawSidePanel(ctx, state);
  if (state.phase === 'victory' || state.phase === 'defeat') drawEndScreen(ctx, state);
  if (state.banner) {
    ctx.globalAlpha = Math.min(1, state.banner.t * 2);
    panel(ctx, 250, 300, 480, 64, 0.9);
    text(ctx, state.banner.text, 490, 332, 23, '#ffe27a', true, 'center');
    ctx.globalAlpha = 1;
  }
}

export { TERRAIN };
