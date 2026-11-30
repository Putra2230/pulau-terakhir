// Pulau Terakhir — all drawing. One canvas, 1280x720 logical pixels.
// The renderer only reads `state`; it never mutates it.

import { FIELD, ISLAND, NIGHT_END, NIGHT_START, PALETTE, FONT } from './config.js';
import { darknessAt } from './world.js';

/** Bottom-bar buttons, in canvas coordinates. main.js uses these for clicks. */
export const BUTTONS = [
  { id: 'campfire', label: 'Api Unggun', cost: '5🪵 3🪨', x: 400, y: 662, w: 150, h: 44 },
  { id: 'shelter', label: 'Shelter', cost: '8🪵 2🪨', x: 565, y: 662, w: 150, h: 44 },
  { id: 'eat', label: 'Makan Berry', cost: '1🫐 +30 lapar', x: 730, y: 662, w: 150, h: 44 },
];

let darkCanvas = null;

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function bar(ctx, x, y, w, h, frac, color, bg) {
  ctx.fillStyle = bg;
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fill();
  ctx.fillStyle = color;
  if (frac > 0.01) {
    roundRect(ctx, x, y, Math.max(h, w * Math.min(1, frac)), h, h / 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.stroke();
}

function drawSea(ctx, t) {
  const g = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  g.addColorStop(0, PALETTE.seaLight);
  g.addColorStop(0.5, PALETTE.sea);
  g.addColorStop(1, PALETTE.seaDeep);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  // Gentle wave arcs.
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 7; i += 1) {
    const y = 60 + i * 96;
    const off = Math.sin(t * 0.7 + i * 1.7) * 14;
    ctx.beginPath();
    for (let x = 0; x <= FIELD.width; x += 24) {
      const yy = y + Math.sin(x / 90 + i + t * 0.6) * 5 + off * 0.2;
      if (x === 0) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
}

function drawIsland(ctx, state, t) {
  // Sand ring, then grass.
  ctx.fillStyle = PALETTE.sand;
  ellipse(ctx, ISLAND.cx, ISLAND.cy, ISLAND.rx, ISLAND.ry);
  ctx.fill();
  ctx.fillStyle = PALETTE.grass;
  ellipse(ctx, ISLAND.cx, ISLAND.cy, ISLAND.rx - 26, ISLAND.ry - 22);
  ctx.fill();
  // Grass texture: darker patches.
  ctx.fillStyle = PALETTE.grassDark;
  for (let i = 0; i < 10; i += 1) {
    const a = (i / 10) * Math.PI * 2;
    ellipse(ctx, ISLAND.cx + Math.cos(a) * ISLAND.rx * 0.45, ISLAND.cy + Math.sin(a) * ISLAND.ry * 0.45, 70, 34);
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.grassLight;
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2 + 0.4;
    ellipse(ctx, ISLAND.cx + Math.cos(a) * ISLAND.rx * 0.6, ISLAND.cy + Math.sin(a) * ISLAND.ry * 0.55, 46, 22);
    ctx.fill();
  }
  // Pond, top-left.
  ctx.fillStyle = PALETTE.pond;
  ellipse(ctx, 380, 225, 74, 42);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2;
  ellipse(ctx, 380, 225, 58, 30);
  ctx.stroke();
  // Decor: flowers and pebbles, seeded with the island.
  for (const d of state.decor) {
    if (d.kind === 'flower') {
      const colors = ['#ff7eb6', '#ffd23f', '#ffffff', '#c58cff'];
      ctx.fillStyle = colors[Math.floor(d.hue * colors.length) % colors.length];
      for (let p = 0; p < 5; p += 1) {
        const a = (p / 5) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(d.x + Math.cos(a) * 4, d.y + Math.sin(a) * 4, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#ff9f2e';
      ctx.beginPath();
      ctx.arc(d.x, d.y, 2.4, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#b9c0a3';
      ctx.beginPath();
      ctx.arc(d.x, d.y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawNode(ctx, n, t) {
  if (n.kind === 'tree') {
    if (!n.alive) {
      ctx.fillStyle = PALETTE.treeTrunk;
      ctx.beginPath();
      ctx.arc(n.x, n.y, 7, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    const sway = Math.sin(t * 1.2 + n.phase) * 2;
    ctx.fillStyle = PALETTE.treeTrunk;
    ctx.fillRect(n.x - 4, n.y - 6, 8, 22);
    ctx.fillStyle = PALETTE.treeLeaf;
    ctx.beginPath();
    ctx.arc(n.x + sway, n.y - 22, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.treeLeafLight;
    ctx.beginPath();
    ctx.arc(n.x + sway - 6, n.y - 28, 11, 0, Math.PI * 2);
    ctx.fill();
  } else if (n.kind === 'rock') {
    if (!n.alive) return;
    ctx.fillStyle = PALETTE.rockDark;
    ctx.beginPath();
    ctx.moveTo(n.x - 18, n.y + 8);
    ctx.lineTo(n.x - 8, n.y - 14);
    ctx.lineTo(n.x + 10, n.y - 12);
    ctx.lineTo(n.x + 18, n.y + 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.rock;
    ctx.beginPath();
    ctx.moveTo(n.x - 12, n.y + 6);
    ctx.lineTo(n.x - 6, n.y - 9);
    ctx.lineTo(n.x + 8, n.y - 8);
    ctx.lineTo(n.x + 12, n.y + 6);
    ctx.closePath();
    ctx.fill();
  } else {
    if (!n.alive) {
      ctx.fillStyle = PALETTE.berryBush;
      ctx.beginPath();
      ctx.arc(n.x, n.y, 10, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    ctx.fillStyle = PALETTE.berryBush;
    ctx.beginPath();
    ctx.arc(n.x - 8, n.y, 12, 0, Math.PI * 2);
    ctx.arc(n.x + 8, n.y, 12, 0, Math.PI * 2);
    ctx.arc(n.x, n.y - 8, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.berry;
    for (const [ox, oy] of [[-8, -2], [6, -10], [10, 2], [-2, 4]]) {
      ctx.beginPath();
      ctx.arc(n.x + ox, n.y + oy, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawStructure(ctx, s, t) {
  if (s.type === 'campfire') {
    // Stone ring.
    ctx.fillStyle = PALETTE.rockDark;
    for (let i = 0; i < 7; i += 1) {
      const a = (i / 7) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(s.x + Math.cos(a) * 16, s.y + Math.sin(a) * 12, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    // Logs.
    ctx.strokeStyle = '#6b4423';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(s.x - 10, s.y + 4);
    ctx.lineTo(s.x + 10, s.y - 4);
    ctx.moveTo(s.x + 10, s.y + 4);
    ctx.lineTo(s.x - 10, s.y - 4);
    ctx.stroke();
    // Flickering flame.
    const f = 1 + Math.sin(t * 9 + s.x) * 0.12 + Math.sin(t * 23) * 0.08;
    ctx.fillStyle = PALETTE.fireOuter;
    ctx.beginPath();
    ctx.moveTo(s.x - 10 * f, s.y + 2);
    ctx.quadraticCurveTo(s.x - 6 * f, s.y - 22 * f, s.x, s.y - 28 * f);
    ctx.quadraticCurveTo(s.x + 6 * f, s.y - 22 * f, s.x + 10 * f, s.y + 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.fireMid;
    ctx.beginPath();
    ctx.moveTo(s.x - 6 * f, s.y + 2);
    ctx.quadraticCurveTo(s.x - 3 * f, s.y - 14 * f, s.x, s.y - 19 * f);
    ctx.quadraticCurveTo(s.x + 3 * f, s.y - 14 * f, s.x + 6 * f, s.y + 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.fireCore;
    ctx.beginPath();
    ctx.arc(s.x, s.y - 2, 4 * f, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Shelter: A-frame tent.
    ctx.fillStyle = PALETTE.shelterDark;
    ctx.beginPath();
    ctx.moveTo(s.x - 34, s.y + 16);
    ctx.lineTo(s.x, s.y - 30);
    ctx.lineTo(s.x + 34, s.y + 16);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.shelter;
    ctx.beginPath();
    ctx.moveTo(s.x - 26, s.y + 16);
    ctx.lineTo(s.x, s.y - 22);
    ctx.lineTo(s.x + 26, s.y + 16);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#2b1d12';
    ctx.beginPath();
    ctx.moveTo(s.x - 10, s.y + 16);
    ctx.lineTo(s.x, s.y - 4);
    ctx.lineTo(s.x + 10, s.y + 16);
    ctx.closePath();
    ctx.fill();
  }
}

function drawPlayer(ctx, state, t) {
  const p = state.player;
  if (p.invuln > 0 && Math.floor(t * 12) % 2 === 0) return; // blink while hurt
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ellipse(ctx, p.x, p.y + 14, 14, 5);
  ctx.fill();
  // Backpack.
  ctx.fillStyle = PALETTE.playerPack;
  roundRect(ctx, p.x - 16, p.y - 8, 10, 16, 4);
  ctx.fill();
  // Body.
  ctx.fillStyle = PALETTE.playerShirt;
  ctx.beginPath();
  ctx.arc(p.x, p.y, 13, 0, Math.PI * 2);
  ctx.fill();
  // Head + straw hat.
  ctx.fillStyle = PALETTE.playerSkin;
  ctx.beginPath();
  ctx.arc(p.x, p.y - 14, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.playerHat;
  ellipse(ctx, p.x, p.y - 19, 15, 5);
  ctx.fill();
  ctx.fillStyle = PALETTE.playerHat;
  ctx.beginPath();
  ctx.arc(p.x, p.y - 21, 7, Math.PI, 0);
  ctx.fill();
  // Swing arc.
  if (p.swing > 0) {
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 34, -0.6 + (0.28 - p.swing) * 8, 0.9 + (0.28 - p.swing) * 8);
    ctx.stroke();
  }
  // Gather progress ring above the head.
  if (state.gather.node && state.gather.progress > 0) {
    ctx.strokeStyle = 'rgba(0,0,0,0.4)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(p.x, p.y - 34, 12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(p.x, p.y - 34, 12, -Math.PI / 2, -Math.PI / 2 + state.gather.progress * Math.PI * 2);
    ctx.stroke();
  }
}

function drawWolf(ctx, w, t, night) {
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ellipse(ctx, w.x, w.y + 12, 16, 5);
  ctx.fill();
  ctx.fillStyle = PALETTE.wolf;
  ellipse(ctx, w.x, w.y, 20, 12);
  ctx.fill();
  // Head, ears, snout.
  ctx.beginPath();
  ctx.arc(w.x + 18, w.y - 4, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.wolfDark;
  ctx.beginPath();
  ctx.moveTo(w.x + 12, w.y - 11);
  ctx.lineTo(w.x + 15, w.y - 19);
  ctx.lineTo(w.x + 19, w.y - 11);
  ctx.closePath();
  ctx.fill();
  // Tail.
  ctx.strokeStyle = PALETTE.wolfDark;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(w.x - 19, w.y - 2);
  ctx.quadraticCurveTo(w.x - 28, w.y - 8 + Math.sin(t * 6 + w.phase) * 3, w.x - 26, w.y + 4);
  ctx.stroke();
  // Eyes: yellow at night, dark by day.
  ctx.fillStyle = night ? PALETTE.wolfEye : '#1c1c1c';
  ctx.beginPath();
  ctx.arc(w.x + 20, w.y - 6, 2.2, 0, Math.PI * 2);
  ctx.fill();
  if (w.scared > 0) {
    ctx.fillStyle = '#fff';
    ctx.font = `bold 16px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('!', w.x, w.y - 22);
  }
}

function drawDarkness(ctx, state) {
  const dark = darknessAt(state.time);
  if (dark <= 0.02) return;
  if (!darkCanvas) {
    darkCanvas = document.createElement('canvas');
    darkCanvas.width = FIELD.width;
    darkCanvas.height = FIELD.height;
  }
  const dctx = darkCanvas.getContext('2d');
  dctx.clearRect(0, 0, FIELD.width, FIELD.height);
  dctx.globalCompositeOperation = 'source-over';
  dctx.fillStyle = `rgba(6, 10, 34, ${0.82 * dark})`;
  dctx.fillRect(0, 0, FIELD.width, FIELD.height);
  dctx.globalCompositeOperation = 'destination-out';
  const hole = (x, y, r) => {
    const g = dctx.createRadialGradient(x, y, r * 0.25, x, y, r);
    g.addColorStop(0, 'rgba(0,0,0,1)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    dctx.fillStyle = g;
    dctx.beginPath();
    dctx.arc(x, y, r, 0, Math.PI * 2);
    dctx.fill();
  };
  hole(state.player.x, state.player.y, 150);
  for (const s of state.structures) {
    if (s.type === 'campfire') hole(s.x, s.y, 190);
  }
  ctx.drawImage(darkCanvas, 0, 0);
}

function phaseLabel(time) {
  if (time < 0.45) return 'Siang';
  if (time < NIGHT_START) return 'Sore';
  if (time < NIGHT_END) return 'Malam';
  return 'Subuh';
}

function drawHud(ctx, state) {
  const night = state.time >= 0.62 && state.time < 0.97;
  // Left panel.
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, 14, 14, 300, 118, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelBorder;
  ctx.lineWidth = 1;
  roundRect(ctx, 14, 14, 300, 118, 12);
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 17px ${FONT}`;
  ctx.fillText('♥', 28, 36);
  bar(ctx, 52, 26, 150, 16, state.health / 100, state.health < 30 ? PALETTE.healthLow : PALETTE.health, 'rgba(0,0,0,0.5)');
  ctx.font = `13px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText(`${Math.ceil(state.health)}`, 210, 35);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 17px ${FONT}`;
  ctx.fillText('🍖', 28, 64);
  bar(ctx, 52, 54, 150, 16, state.hunger / 100, PALETTE.hunger, 'rgba(0,0,0,0.5)');
  ctx.font = `13px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText(`${Math.ceil(state.hunger)}`, 210, 63);
  // Day + sun/moon arc.
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 16px ${FONT}`;
  ctx.fillText(`Hari ${state.day} — ${phaseLabel(state.time)}`, 28, 94);
  ctx.fillText(`Skor ${state.score}`, 28, 116);
  // Sun/moon arc (top centre of the panel).
  const arcX = 268;
  const arcY = 100;
  ctx.strokeStyle = 'rgba(255,255,255,0.4)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(arcX, arcY, 26, Math.PI, 0);
  ctx.stroke();
  const a = Math.PI - state.time * Math.PI;
  const sx = arcX + Math.cos(a) * 26;
  const sy = arcY - Math.sin(a) * 26;
  ctx.fillStyle = night ? '#e8e8f0' : PALETTE.gold;
  ctx.beginPath();
  ctx.arc(sx, sy, 8, 0, Math.PI * 2);
  ctx.fill();

  // Right panel: best + goal.
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, FIELD.width - 314, 14, 300, 64, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelBorder;
  roundRect(ctx, FIELD.width - 314, 14, 300, 64, 12);
  ctx.stroke();
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 16px ${FONT}`;
  ctx.fillText(`Terbaik ${state.best}`, FIELD.width - 300, 36);
  ctx.font = `13px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  const goal = state.built.campfire === 0
    ? 'Tujuan: kumpulkan kayu + batu, bangun api unggun'
    : state.built.shelter === 0
      ? 'Tujuan: bangun shelter sebelum malam'
      : 'Tujuan: bertahan hidup selama mungkin!';
  ctx.fillText(goal, FIELD.width - 300, 60);

  // Bottom bar: inventory + action buttons.
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, 14, 648, 380, 58, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelBorder;
  roundRect(ctx, 14, 648, 380, 58, 12);
  ctx.stroke();
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 20px ${FONT}`;
  ctx.fillText(`🪵 ${state.inv.wood}`, 34, 678);
  ctx.fillText(`🪨 ${state.inv.stone}`, 134, 678);
  ctx.fillText(`🫐 ${state.inv.berry}`, 234, 678);
  ctx.font = `12px ${FONT}`;
  const hint = 'WASD jalan · E kumpul · Spasi ayun · P jeda';
  const hintW = ctx.measureText(hint).width + 20;
  ctx.fillStyle = 'rgba(12, 24, 18, 0.75)';
  roundRect(ctx, 400, 628, hintW, 22, 11);
  ctx.fill();
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText(hint, 410, 640);
  for (const b of BUTTONS) {
    const afford = b.id === 'campfire'
      ? state.inv.wood >= 5 && state.inv.stone >= 3
      : b.id === 'shelter'
        ? state.inv.wood >= 8 && state.inv.stone >= 2
        : state.inv.berry > 0 && state.hunger < 100;
    ctx.fillStyle = afford ? 'rgba(255, 210, 63, 0.9)' : 'rgba(60, 70, 60, 0.9)';
    roundRect(ctx, b.x, b.y, b.w, b.h, 9);
    ctx.fill();
    ctx.strokeStyle = afford ? '#fff2b0' : 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 1.5;
    roundRect(ctx, b.x, b.y, b.w, b.h, 9);
    ctx.stroke();
    ctx.fillStyle = afford ? '#241a00' : '#d8d8c8';
    ctx.font = `bold 14px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(b.label, b.x + b.w / 2, b.y + 17);
    ctx.font = `12px ${FONT}`;
    ctx.fillText(b.cost, b.x + b.w / 2, b.y + 34);
    ctx.textAlign = 'left';
  }

  // Toasts, top centre.
  ctx.textAlign = 'center';
  let ty = 96;
  for (const t of state.toasts) {
    ctx.fillStyle = 'rgba(12, 24, 18, 0.75)';
    const w = ctx.measureText(t.text).width + 28;
    roundRect(ctx, FIELD.width / 2 - w / 2, ty - 15, w, 30, 15);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 15px ${FONT}`;
    ctx.fillText(t.text, FIELD.width / 2, ty + 1);
    ty += 36;
  }
  ctx.textAlign = 'left';
}

function overlay(ctx, title, lines, hint) {
  ctx.fillStyle = 'rgba(6, 16, 12, 0.62)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, 340, 150, 600, 380, 18);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelBorder;
  ctx.lineWidth = 1.5;
  roundRect(ctx, 340, 150, 600, 380, 18);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `bold 44px ${FONT}`;
  ctx.fillText(title, 640, 220);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `20px ${FONT}`;
  let y = 272;
  for (const line of lines) {
    ctx.fillText(line, 640, y);
    y += 32;
  }
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `bold 17px ${FONT}`;
  ctx.fillText(hint, 640, 486);
  ctx.textAlign = 'left';
}

export function draw(ctx, state, t) {
  ctx.clearRect(0, 0, FIELD.width, FIELD.height);
  drawSea(ctx, t);
  drawIsland(ctx, state, t);
  const sorted = [...state.nodes].sort((a, b) => a.y - b.y);
  for (const n of sorted) drawNode(ctx, n, t);
  for (const s of state.structures) drawStructure(ctx, s, t);
  drawPlayer(ctx, state, t);
  const night = state.time >= 0.62 && state.time < 0.97;
  for (const w of state.wolves) {
    if (w.active) drawWolf(ctx, w, t, night);
  }
  drawDarkness(ctx, state);
  if (state.screen !== 'title') drawHud(ctx, state);
  if (state.screen === 'title') {
    overlay(ctx, 'PULAU TERAKHIR', [
      'Kamu terdampar di pulau terpencil.',
      'Kumpulkan kayu, batu, dan berry di siang hari.',
      'Bangun api unggun + shelter sebelum malam.',
      'Usir serigala dengan ayunan tongkatmu.',
    ], 'Tekan ENTER untuk mulai bertahan hidup');
  } else if (state.screen === 'paused') {
    overlay(ctx, 'JEDA', [`Hari ${state.day} · Skor ${state.score}`], 'Tekan P untuk lanjut');
  } else if (state.screen === 'over') {
    overlay(ctx, 'KAMU TIDAK BERTAHAN', [
      `Bertahan ${state.day - 1} hari · Skor ${state.score}`,
      `Terkumpul ${state.gathered.total} bahan · Dibangun ${state.built.campfire + state.built.shelter}`,
      `Serigala diusir ${state.repelled} · Terbaik ${state.best}`,
    ], 'Tekan ENTER untuk mencoba lagi');
  }
}
