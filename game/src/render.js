// Pressure Bell renderer: one spherical cabin in a single frame, drawn
// entirely with canvas paths. No images ship with the game.

import { dialBand, grade, locksOpen } from './model.js';

export const W = 1280;
export const H = 720;

export const LAYOUT = {
  chart: { x: 66, y: 104, w: 196, h: 218 },
  toolbox: { x: 84, y: 520, w: 168, h: 74 },
  bunk: { x: 66, y: 420, w: 250, h: 84 },
  porthole: { cx: 468, cy: 322, r: 148 },
  depthGauge: { cx: 468, cy: 118, r: 40 },
  keypad: { x: 692, y: 202, w: 118, h: 168 },
  dial: { cx: 751, cy: 478, r: 72 },
  fuseBox: { x: 838, y: 202, w: 92, h: 132 },
  hatch: { x: 968, y: 128, w: 248, h: 470 },
  wheel: { cx: 1092, cy: 392, r: 74 },
  radio: { x: 352, y: 536, w: 200, h: 70 },
  hintBtn: { x: 1096, y: 14, w: 78, h: 36 },
  muteBtn: { x: 1184, y: 14, w: 82, h: 36 },
};

const INK = '#e8f1f2';
const BRASS = '#d9a441';
const BRASS_DARK = '#9a6f24';
const TEAL = '#123b42';
const RED = '#e4572e';
const GREEN = '#3fbf72';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function plate(ctx, x, y, text, open) {
  ctx.font = 'bold 15px Georgia, serif';
  const w = ctx.measureText(text).width + 22;
  rr(ctx, x, y, w, 26, 13);
  ctx.fillStyle = open ? 'rgba(24,84,48,0.92)' : 'rgba(96,32,24,0.92)';
  ctx.fill();
  ctx.strokeStyle = open ? GREEN : RED;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + w / 2, y + 14);
  return w;
}

function rivets(ctx, x, y, w, h, step = 46) {
  ctx.fillStyle = 'rgba(220,235,238,0.35)';
  for (let px = x + 12; px < x + w - 6; px += step) {
    for (const py of [y + 10, y + h - 10]) {
      ctx.beginPath(); ctx.arc(px, py, 3.2, 0, Math.PI * 2); ctx.fill();
    }
  }
  for (let py = y + 12; py < y + h - 6; py += step) {
    for (const px of [x + 10, x + w - 10]) {
      ctx.beginPath(); ctx.arc(px, py, 3.2, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function gaugeFace(ctx, cx, cy, r, label, needleAngle, opts = {}) {
  const grad = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r);
  grad.addColorStop(0, '#f4ecd8');
  grad.addColorStop(1, '#cbbd97');
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = grad; ctx.fill();
  ctx.lineWidth = Math.max(4, r * 0.09);
  ctx.strokeStyle = BRASS_DARK; ctx.stroke();
  if (opts.band) {
    const half = (opts.band / 100) * Math.PI * 0.75;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.82, -Math.PI / 2 - half, -Math.PI / 2 + half);
    ctx.lineWidth = r * 0.16;
    ctx.strokeStyle = 'rgba(63,191,114,0.85)';
    ctx.stroke();
  }
  ctx.strokeStyle = '#3a3428';
  for (let i = 0; i <= 10; i += 1) {
    const a = Math.PI * 0.75 + (i / 10) * Math.PI * 1.5;
    const inner = i % 5 === 0 ? 0.68 : 0.78;
    ctx.lineWidth = i % 5 === 0 ? 3 : 1.6;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r * inner, cy + Math.sin(a) * r * inner);
    ctx.lineTo(cx + Math.cos(a) * r * 0.9, cy + Math.sin(a) * r * 0.9);
    ctx.stroke();
  }
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(needleAngle);
  ctx.beginPath();
  ctx.moveTo(-r * 0.14, 0);
  ctx.lineTo(r * 0.8, -r * 0.045);
  ctx.lineTo(r * 0.8, r * 0.045);
  ctx.closePath();
  ctx.fillStyle = '#b3372a';
  ctx.fill();
  ctx.restore();
  ctx.beginPath(); ctx.arc(cx, cy, r * 0.11, 0, Math.PI * 2);
  ctx.fillStyle = BRASS_DARK; ctx.fill();
  ctx.fillStyle = '#3a3428';
  ctx.font = `bold ${Math.max(11, r * 0.2)}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, cx, cy + r * 0.52);
}

function drawSea(ctx, cx, cy, r, t, escaped) {
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.clip();
  const grad = ctx.createLinearGradient(cx, cy - r, cx, cy + r);
  if (escaped) {
    grad.addColorStop(0, '#ffd98a');
    grad.addColorStop(0.45, '#7fc4c9');
    grad.addColorStop(1, '#1d6f7a');
  } else {
    grad.addColorStop(0, '#0d3d52');
    grad.addColorStop(0.55, '#082a3d');
    grad.addColorStop(1, '#03141f');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  if (escaped) {
    const sun = ctx.createRadialGradient(cx + 40, cy - 70, 4, cx + 40, cy - 70, 90);
    sun.addColorStop(0, 'rgba(255,244,200,0.95)');
    sun.addColorStop(1, 'rgba(255,244,200,0)');
    ctx.fillStyle = sun;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    ctx.beginPath(); ctx.arc(cx + 40, cy - 70, 26, 0, Math.PI * 2);
    ctx.fillStyle = '#fff3c4'; ctx.fill();
  } else {
    // Light cone from the bell's lamp, marine snow, a watching anglerfish.
    const cone = ctx.createRadialGradient(cx - 30, cy - 20, 6, cx - 30, cy - 20, r * 1.25);
    cone.addColorStop(0, 'rgba(190,230,220,0.30)');
    cone.addColorStop(1, 'rgba(190,230,220,0)');
    ctx.fillStyle = cone;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    ctx.fillStyle = 'rgba(230,245,245,0.55)';
    for (let i = 0; i < 46; i += 1) {
      const px = cx - r + ((i * 67 + Math.sin(t * 0.4 + i) * 9) % (r * 2));
      const py = cy - r + ((i * 41 + t * (6 + (i % 5))) % (r * 2));
      ctx.beginPath(); ctx.arc(px, py, 1 + (i % 3) * 0.7, 0, Math.PI * 2); ctx.fill();
    }
    const fx = cx + 62 + Math.sin(t * 0.5) * 12;
    const fy = cy + 52 + Math.cos(t * 0.7) * 7;
    ctx.fillStyle = 'rgba(6,24,34,0.92)';
    ctx.beginPath();
    ctx.ellipse(fx, fy, 52, 30, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(fx + 44, fy);
    ctx.lineTo(fx + 78, fy - 22);
    ctx.lineTo(fx + 78, fy + 24);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(6,24,34,0.92)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(fx - 18, fy - 26);
    ctx.quadraticCurveTo(fx - 34, fy - 62, fx - 58, fy - 58);
    ctx.stroke();
    const lure = ctx.createRadialGradient(fx - 60, fy - 58, 1, fx - 60, fy - 58, 26);
    lure.addColorStop(0, 'rgba(255,240,170,0.95)');
    lure.addColorStop(1, 'rgba(255,240,170,0)');
    ctx.fillStyle = lure;
    ctx.beginPath(); ctx.arc(fx - 60, fy - 58, 26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffeeb0';
    ctx.beginPath(); ctx.arc(fx - 60, fy - 58, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 7; i += 1) {
      const tx = fx - 48 + i * 7;
      ctx.beginPath();
      ctx.moveTo(tx, fy + 12);
      ctx.lineTo(tx + 3, fy + 24);
      ctx.lineTo(tx + 6, fy + 12);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#cfe8e2';
    ctx.beginPath(); ctx.arc(fx - 30, fy - 8, 3.4, 0, Math.PI * 2); ctx.fill();
  }
  // Bubbles rising past the glass.
  ctx.strokeStyle = 'rgba(220,245,250,0.6)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 12; i += 1) {
    const bx = cx - r + 24 + ((i * 53) % (r * 2 - 48));
    const by = cy + r - ((i * 37 + t * 26) % (r * 2));
    ctx.beginPath(); ctx.arc(bx, by, 2.5 + (i % 4), 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
  // Brass rim with bolts.
  ctx.beginPath(); ctx.arc(cx, cy, r + 13, 0, Math.PI * 2);
  ctx.lineWidth = 26;
  ctx.strokeStyle = BRASS_DARK;
  ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, r + 13, 0, Math.PI * 2);
  ctx.lineWidth = 5;
  ctx.strokeStyle = 'rgba(255,220,150,0.55)';
  ctx.stroke();
  ctx.fillStyle = '#6e4f16';
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * (r + 13), cy + Math.sin(a) * (r + 13), 5.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawChart(ctx, s) {
  const { x, y, w, h } = LAYOUT.chart;
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.rotate(-0.015);
  ctx.translate(-w / 2, -h / 2);
  rr(ctx, 0, 0, w, h, 4);
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#efe3c2');
  grad.addColorStop(1, '#d9c48f');
  ctx.fillStyle = grad; ctx.fill();
  ctx.strokeStyle = '#8a6f3c'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#4a3a1e';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('SOUNDING CHART', w / 2, 24);
  ctx.font = '11px Georgia, serif';
  ctx.fillText('shelf edge · cable route', w / 2, 40);
  // Contour rings of the trench.
  ctx.strokeStyle = 'rgba(70,110,120,0.65)';
  for (let i = 0; i < 6; i += 1) {
    ctx.lineWidth = i === 3 ? 2.4 : 1.2;
    ctx.beginPath();
    ctx.ellipse(w / 2, 118, 26 + i * 15, 15 + i * 10, 0.25, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(70,110,120,0.8)';
  ctx.font = '10px Georgia, serif';
  ctx.fillText('240', 34, 66);
  ctx.fillText('510', 150, 84);
  ctx.fillText('690', 40, 168);
  // The clue, hidden in plain sight: the last sounding, circled in red.
  ctx.strokeStyle = '#b3372a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(w / 2, 118, 44, 27, -0.08, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#b3372a';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText('812', w / 2, 130);
  ctx.font = 'bold 12px Georgia, serif';
  ctx.fillText('LAST SOUNDING', w / 2, h - 34);
  ctx.fillStyle = '#4a3a1e';
  ctx.font = 'italic 11.5px Georgia, serif';
  ctx.fillText('depth first, keeper. then her number.', w / 2, h - 15);
  ctx.restore();
  plate(ctx, x + 18, y + h + 8, s.searched.pillow ? 'CLUE READ' : 'THE CHART', s.searched.pillow);
}

function drawBunkAndToolbox(ctx, s) {
  const b = LAYOUT.bunk;
  // Bunk frame, mattress, blanket, pillow.
  rr(ctx, b.x, b.y + 34, b.w, 16, 5);
  ctx.fillStyle = '#5a4632'; ctx.fill();
  rr(ctx, b.x + 4, b.y + 12, b.w - 8, 28, 9);
  ctx.fillStyle = '#31556b'; ctx.fill();
  rr(ctx, b.x + 96, b.y + 12, b.w - 100, 28, 9);
  ctx.fillStyle = '#7a3b2e'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,220,180,0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i += 1) {
    ctx.beginPath();
    ctx.moveTo(b.x + 116 + i * 34, b.y + 14);
    ctx.lineTo(b.x + 116 + i * 34, b.y + 38);
    ctx.stroke();
  }
  rr(ctx, b.x + 10, b.y, 76, 30, 12);
  ctx.fillStyle = '#e6dcc4'; ctx.fill();
  ctx.strokeStyle = '#b3a37e'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.fillStyle = '#4c3d2c';
  ctx.fillRect(b.x + 12, b.y + 50, 10, 34);
  ctx.fillRect(b.x + b.w - 22, b.y + 50, 10, 34);
  ctx.fillStyle = 'rgba(232,241,242,0.85)';
  ctx.font = 'bold 13px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(s.searched.pillow ? 'BUNK — searched' : 'BUNK — check the pillow', b.x + 4, b.y - 14);

  const tb = LAYOUT.toolbox;
  rr(ctx, tb.x, tb.y + 16, tb.w, tb.h - 16, 8);
  const grad = ctx.createLinearGradient(0, tb.y, 0, tb.y + tb.h);
  grad.addColorStop(0, '#b3372a');
  grad.addColorStop(1, '#7c2318');
  ctx.fillStyle = grad; ctx.fill();
  ctx.strokeStyle = '#57160e'; ctx.lineWidth = 2; ctx.stroke();
  rr(ctx, tb.x, tb.y + 16, tb.w, 14, 7);
  ctx.fillStyle = '#8f2a1f'; ctx.fill();
  ctx.strokeStyle = '#d9c48f'; ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(tb.x + tb.w / 2, tb.y + 16, 30, Math.PI, 0);
  ctx.stroke();
  rr(ctx, tb.x + tb.w / 2 - 16, tb.y + 34, 32, 22, 4);
  ctx.fillStyle = BRASS; ctx.fill();
  ctx.fillStyle = '#fff2d8';
  ctx.font = 'bold 14px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(s.searched.toolbox ? 'TOOLBOX — fuse taken' : 'TOOLBOX', tb.x + tb.w / 2, tb.y + tb.h + 18);
}

function drawKeypad(ctx, s) {
  const k = LAYOUT.keypad;
  rr(ctx, k.x, k.y, k.w, k.h, 12);
  ctx.fillStyle = '#1c2b30'; ctx.fill();
  ctx.strokeStyle = BRASS_DARK; ctx.lineWidth = 3; ctx.stroke();
  rr(ctx, k.x + 12, k.y + 12, k.w - 24, 34, 6);
  ctx.fillStyle = s.locks.fuse ? '#0d2b1c' : '#10181b';
  ctx.fill();
  ctx.font = 'bold 24px "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (s.locks.keypad) {
    ctx.fillStyle = GREEN;
    ctx.fillText('OPEN', k.x + k.w / 2, k.y + 30);
  } else if (s.locks.fuse) {
    ctx.fillStyle = '#8ff0b3';
    const shown = (s.keypadEntry + '····').slice(0, 4);
    ctx.fillText(shown, k.x + k.w / 2, k.y + 30);
  } else {
    ctx.fillStyle = '#43545a';
    ctx.fillText('····', k.x + k.w / 2, k.y + 30);
  }
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '⏎'];
  keys.forEach((key, i) => {
    const kx = k.x + 14 + (i % 3) * 34;
    const ky = k.y + 56 + Math.floor(i / 3) * 27;
    rr(ctx, kx, ky, 28, 22, 5);
    ctx.fillStyle = s.locks.fuse ? '#31454d' : '#232f34';
    ctx.fill();
    ctx.strokeStyle = 'rgba(217,164,65,0.5)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = s.locks.fuse ? INK : '#5c6e74';
    ctx.font = 'bold 14px Georgia, serif';
    ctx.fillText(key, kx + 14, ky + 12);
  });
  plate(ctx, k.x - 8, k.y - 38, s.locks.keypad ? 'LOCK 2 OPEN' : 'LOCK 2 SHUT', s.locks.keypad);
}

function drawFuseBox(ctx, s) {
  const f = LAYOUT.fuseBox;
  rr(ctx, f.x, f.y, f.w, f.h, 10);
  ctx.fillStyle = '#24363d'; ctx.fill();
  ctx.strokeStyle = BRASS_DARK; ctx.lineWidth = 3; ctx.stroke();
  for (let i = 0; i < 3; i += 1) {
    const fy = f.y + 18 + i * 38;
    rr(ctx, f.x + 16, fy, f.w - 32, 26, 13);
    const blown = i === 1 && !s.locks.fuse;
    ctx.fillStyle = blown ? '#2a2a2a' : '#e8ddc0';
    ctx.fill();
    ctx.strokeStyle = blown ? '#000' : BRASS;
    ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = blown ? '#666' : '#7a5a14';
    ctx.font = 'bold 11px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(blown ? 'BLOWN' : i === 1 ? 'NEW' : 'OK', f.x + f.w / 2, fy + 14);
  }
  plate(ctx, f.x - 8, f.y - 38, s.locks.fuse ? 'LOCK 1 OPEN' : 'LOCK 1 SHUT', s.locks.fuse);
}

function drawDial(ctx, s) {
  const d = LAYOUT.dial;
  const angle = -Math.PI / 2 + (s.dialNeedle / 100) * Math.PI * 0.75;
  gaugeFace(ctx, d.cx, d.cy, d.r, 'PRESSURE', angle, { band: s.locks.keypad && !s.locks.dial ? dialBand(s) : 0 });
  // Stop pips.
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.arc(d.cx - 26 + i * 26, d.cy + d.r + 22, 9, 0, Math.PI * 2);
    ctx.fillStyle = i < s.dialStops ? GREEN : 'rgba(232,241,242,0.18)';
    ctx.fill();
    ctx.strokeStyle = BRASS;
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
  plate(ctx, d.cx + 88, d.cy - 13, s.locks.dial ? 'LOCK 3 OPEN' : 'LOCK 3 SHUT', s.locks.dial);
}

function drawHatch(ctx, s, t) {
  const h = LAYOUT.hatch;
  const open = s.phase === 'escaped';
  rr(ctx, h.x, h.y, h.w, h.h, 90);
  const grad = ctx.createLinearGradient(h.x, h.y, h.x + h.w, h.y);
  grad.addColorStop(0, '#2c4a52');
  grad.addColorStop(0.5, '#3d626c');
  grad.addColorStop(1, '#22404a');
  ctx.fillStyle = grad; ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = BRASS_DARK;
  ctx.stroke();
  rr(ctx, h.x + 22, h.y + 22, h.w - 44, h.h - 44, 74);
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = 'rgba(217,164,65,0.55)';
  ctx.stroke();
  rivets(ctx, h.x + 8, h.y + 8, h.w - 16, h.h - 16, 58);
  if (open) {
    rr(ctx, h.x + 34, h.y + 34, h.w - 68, h.h - 68, 64);
    const sky = ctx.createLinearGradient(0, h.y, 0, h.y + h.h);
    sky.addColorStop(0, '#ffe3a1');
    sky.addColorStop(0.55, '#9fd4d2');
    sky.addColorStop(1, '#2b7f8c');
    ctx.fillStyle = sky; ctx.fill();
    ctx.beginPath(); ctx.arc(h.x + h.w / 2, h.y + 150, 44, 0, Math.PI * 2);
    ctx.fillStyle = '#fff6d8'; ctx.fill();
  }
  // Stencil and warning stripes.
  ctx.fillStyle = 'rgba(255,240,210,0.92)';
  ctx.font = 'bold 30px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('HULL No. 7', h.x + h.w / 2, h.y + 66);
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText(open ? 'HATCH OPEN — SHE RISES' : 'ESCAPE HATCH', h.x + h.w / 2, h.y + 92);
  for (let i = 0; i < 8; i += 1) {
    ctx.fillStyle = i % 2 ? '#20262a' : BRASS;
    ctx.save();
    ctx.beginPath();
    ctx.rect(h.x + 30 + i * 24, h.y + h.h - 52, 24, 16);
    ctx.clip();
    ctx.translate(h.x + 42 + i * 24, h.y + h.h - 44);
    ctx.rotate(0.6);
    ctx.fillRect(-16, -16, 32, 32);
    ctx.restore();
  }
  // The wheel, with the crank fitted once the player seats it.
  const wheel = LAYOUT.wheel;
  const turn = s.hatchTurns * 0.78 + (open ? Math.sin(t * 0.8) * 0.05 : 0);
  ctx.save();
  ctx.translate(wheel.cx, wheel.cy);
  ctx.rotate(turn);
  ctx.beginPath(); ctx.arc(0, 0, wheel.r, 0, Math.PI * 2);
  ctx.lineWidth = 13;
  ctx.strokeStyle = '#8f2a1f';
  ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, wheel.r, 0, Math.PI * 2);
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(255,190,160,0.6)';
  ctx.stroke();
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#7c2318';
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * wheel.r, Math.sin(a) * wheel.r);
    ctx.stroke();
  }
  ctx.restore();
  ctx.beginPath(); ctx.arc(wheel.cx, wheel.cy, 20, 0, Math.PI * 2);
  ctx.fillStyle = BRASS_DARK; ctx.fill();
  ctx.strokeStyle = BRASS; ctx.lineWidth = 3; ctx.stroke();
  if (s.crankFitted) {
    ctx.save();
    ctx.translate(wheel.cx, wheel.cy);
    ctx.rotate(turn + 0.9);
    ctx.strokeStyle = BRASS;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(58, 0);
    ctx.lineTo(58, 34);
    ctx.stroke();
    rr(ctx, 48, 30, 20, 30, 8);
    ctx.fillStyle = '#5a4632'; ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = 'rgba(232,241,242,0.9)';
  ctx.font = 'bold 14px Georgia, serif';
  ctx.fillText(
    open ? '' : s.crankFitted ? `WIND THE WHEEL — ${s.hatchTurns}/8` : 'WHEEL NEEDS ITS CRANK',
    wheel.cx, wheel.cy + wheel.r + 34,
  );
}

function drawRadio(ctx, s, t) {
  const r = LAYOUT.radio;
  rr(ctx, r.x, r.y, r.w, r.h, 10);
  ctx.fillStyle = '#2a2118'; ctx.fill();
  ctx.strokeStyle = BRASS_DARK; ctx.lineWidth = 2.4; ctx.stroke();
  for (let i = 0; i < 5; i += 1) {
    ctx.strokeStyle = 'rgba(217,164,65,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(r.x + 16, r.y + 16 + i * 11);
    ctx.lineTo(r.x + 84, r.y + 16 + i * 11);
    ctx.stroke();
  }
  const blink = Math.sin(t * 2.4) > 0;
  ctx.beginPath(); ctx.arc(r.x + r.w - 34, r.y + 26, 8, 0, Math.PI * 2);
  ctx.fillStyle = s.locks.fuse && blink ? GREEN : '#3a4a3a';
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.font = 'bold 13px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('WIRELESS', r.x + 100, r.y + 28);
  ctx.font = 'italic 12px Georgia, serif';
  ctx.fillStyle = 'rgba(232,241,242,0.75)';
  ctx.fillText(s.locks.fuse ? '“bell seven, hold on”' : 'static, then nothing', r.x + 100, r.y + 52);
}

function drawHud(ctx, s, ui) {
  // Top strip.
  ctx.fillStyle = 'rgba(5,22,28,0.92)';
  ctx.fillRect(0, 0, W, 64);
  ctx.fillStyle = BRASS;
  ctx.font = 'bold 27px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('PRESSURE BELL', 22, 26);
  ctx.fillStyle = 'rgba(232,241,242,0.8)';
  ctx.font = 'italic 14.5px Georgia, serif';
  ctx.fillText('escape from 812 metres · 1 room · 3 locks · 1 clue in plain sight', 22, 50);
  // Locks counter.
  ctx.font = 'bold 19px Georgia, serif';
  ctx.fillStyle = INK;
  ctx.textAlign = 'center';
  ctx.fillText(`LOCKS OPEN ${locksOpen(s)}/3`, 640, 24);
  for (let i = 0; i < 3; i += 1) {
    const open = [s.locks.fuse, s.locks.keypad, s.locks.dial][i];
    rr(ctx, 572 + i * 48, 38, 40, 16, 8);
    ctx.fillStyle = open ? GREEN : 'rgba(228,87,46,0.85)';
    ctx.fill();
  }
  // Oxygen.
  const mins = Math.floor(s.oxygen / 60);
  const secs = Math.floor(s.oxygen % 60);
  ctx.textAlign = 'right';
  ctx.font = 'bold 21px "Courier New", monospace';
  ctx.fillStyle = s.oxygen < 90 ? RED : INK;
  ctx.fillText(`O₂ ${mins}:${String(secs).padStart(2, '0')}`, 1076, 24);
  rr(ctx, 876, 40, 200, 13, 6);
  ctx.fillStyle = 'rgba(232,241,242,0.16)';
  ctx.fill();
  rr(ctx, 876, 40, Math.max(0, 200 * (s.oxygen / 600)), 13, 6);
  ctx.fillStyle = s.oxygen < 90 ? RED : '#57b8c9';
  ctx.fill();
  for (const [btn, label] of [[LAYOUT.hintBtn, 'HINT'], [LAYOUT.muteBtn, ui.muted ? 'SOUND OFF' : 'SOUND ON']]) {
    rr(ctx, btn.x, btn.y, btn.w, btn.h, 9);
    ctx.fillStyle = 'rgba(28,66,74,0.95)';
    ctx.fill();
    ctx.strokeStyle = BRASS;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.font = 'bold 13.5px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, btn.x + btn.w / 2, btn.y + btn.h / 2 + 1);
  }
  // Objective banner.
  rr(ctx, 318, 74, 644, 34, 17);
  ctx.fillStyle = 'rgba(8,34,42,0.88)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(217,164,65,0.75)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.fillStyle = '#ffe9b8';
  ctx.font = 'bold 16.5px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(s.objective, 640, 92);
}

const ITEM_LABELS = {
  fuse: ['SPARE FUSE', 'ceramic, unbroken'],
  crank: ['CRANK HANDLE', 'fits the hatch wheel'],
  logbook: ['LOGBOOK', '“depth, then her number”'],
};

function drawBottom(ctx, s) {
  ctx.fillStyle = 'rgba(5,22,28,0.94)';
  ctx.fillRect(0, 640, W, 80);
  ctx.fillStyle = BRASS;
  ctx.font = 'bold 14px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('INVENTORY', 22, 660);
  const slots = ['fuse', 'crank', 'logbook'];
  slots.forEach((item, i) => {
    const x = 22 + i * 196;
    const held = s.inventory.includes(item);
    rr(ctx, x, 674, 184, 38, 9);
    ctx.fillStyle = held ? 'rgba(46,92,104,0.95)' : 'rgba(232,241,242,0.07)';
    ctx.fill();
    ctx.strokeStyle = held ? BRASS : 'rgba(232,241,242,0.22)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.textAlign = 'left';
    if (held) {
      ctx.fillStyle = '#ffe9b8';
      ctx.font = 'bold 15px Georgia, serif';
      ctx.fillText(ITEM_LABELS[item][0], x + 12, 688);
      ctx.fillStyle = 'rgba(232,241,242,0.8)';
      ctx.font = 'italic 12px Georgia, serif';
      ctx.fillText(ITEM_LABELS[item][1], x + 12, 704);
    } else {
      ctx.fillStyle = 'rgba(232,241,242,0.35)';
      ctx.font = 'italic 13px Georgia, serif';
      ctx.fillText('— empty —', x + 12, 694);
    }
  });
  // Message / dialogue bar.
  rr(ctx, 622, 652, 636, 58, 10);
  ctx.fillStyle = 'rgba(16,48,58,0.95)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(217,164,65,0.6)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.font = '16px Georgia, serif';
  ctx.textAlign = 'left';
  wrapText(ctx, s.message, 640, 672, 604, 20, 2);
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
  const words = text.split(' ');
  let line = '';
  let lines = 0;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, y + lines * lineHeight);
      lines += 1;
      if (lines >= maxLines) return;
      line = word;
    } else {
      line = test;
    }
  }
  if (line && lines < maxLines) ctx.fillText(line, x, y + lines * lineHeight);
}

function drawKeypadOverlay(ctx, s) {
  ctx.fillStyle = 'rgba(3,14,19,0.62)';
  ctx.fillRect(0, 64, W, 576);
  const x = 470; const y = 128; const w = 340; const h = 452;
  rr(ctx, x, y, w, h, 22);
  ctx.fillStyle = '#16262c'; ctx.fill();
  ctx.strokeStyle = BRASS; ctx.lineWidth = 4; ctx.stroke();
  ctx.fillStyle = BRASS;
  ctx.font = 'bold 24px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('LOCK 2 · KEYPAD', x + w / 2, y + 36);
  ctx.fillStyle = 'rgba(232,241,242,0.85)';
  ctx.font = 'italic 15.5px Georgia, serif';
  ctx.fillText('“where she rests, then her number”', x + w / 2, y + 64);
  rr(ctx, x + 40, y + 84, w - 80, 58, 10);
  ctx.fillStyle = '#0d2b1c'; ctx.fill();
  ctx.strokeStyle = GREEN; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = s.locks.keypad ? GREEN : '#8ff0b3';
  ctx.font = 'bold 42px "Courier New", monospace';
  ctx.fillText(s.locks.keypad ? 'OPEN' : (s.keypadEntry + '····').slice(0, 4), x + w / 2, y + 114);
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '✕'];
  keys.forEach((key, i) => {
    const kx = x + 44 + (i % 3) * 88;
    const ky = y + 162 + Math.floor(i / 3) * 66;
    rr(ctx, kx, ky, 76, 54, 12);
    ctx.fillStyle = key === '✕' ? '#5a2c22' : '#2c454f';
    ctx.fill();
    ctx.strokeStyle = 'rgba(217,164,65,0.65)';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.font = 'bold 27px Georgia, serif';
    ctx.fillText(key, kx + 38, ky + 28);
  });
  ctx.fillStyle = 'rgba(232,241,242,0.75)';
  ctx.font = '14px Georgia, serif';
  ctx.fillText('type digits, or click · ✕ steps back', x + w / 2, y + h - 20);
}

function drawDialOverlay(ctx, s) {
  ctx.fillStyle = 'rgba(3,14,19,0.55)';
  ctx.fillRect(0, 64, W, 576);
  const cx = 640; const cy = 330; const r = 172;
  rr(ctx, cx - 270, cy - 252, 540, 504, 26);
  ctx.fillStyle = 'rgba(16,38,46,0.96)'; ctx.fill();
  ctx.strokeStyle = BRASS; ctx.lineWidth = 4; ctx.stroke();
  ctx.fillStyle = BRASS;
  ctx.font = 'bold 25px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('LOCK 3 · PRESSURE DIAL', cx, cy - 218);
  const angle = -Math.PI / 2 + (s.dialNeedle / 100) * Math.PI * 0.75;
  gaugeFace(ctx, cx, cy - 8, r, 'EQUALISE', angle, { band: s.locks.dial ? 0 : dialBand(s) });
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.arc(cx - 44 + i * 44, cy + 196, 15, 0, Math.PI * 2);
    ctx.fillStyle = i < s.dialStops ? GREEN : 'rgba(232,241,242,0.16)';
    ctx.fill();
    ctx.strokeStyle = BRASS; ctx.lineWidth = 2; ctx.stroke();
  }
  ctx.fillStyle = INK;
  ctx.font = 'bold 19px Georgia, serif';
  ctx.fillText(
    s.locks.dial ? 'PRESSURE EQUALISED' : `stop the needle in the green — ${s.dialStops}/3 · click or SPACE`,
    cx, cy + 236,
  );
}

function drawEndOverlay(ctx, s) {
  const escaped = s.phase === 'escaped';
  ctx.fillStyle = escaped ? 'rgba(20,60,66,0.42)' : 'rgba(2,8,12,0.78)';
  ctx.fillRect(0, 64, W, 576);
  const x = 330; const y = 188; const w = 620; const h = 322;
  rr(ctx, x, y, w, h, 26);
  ctx.fillStyle = escaped ? 'rgba(12,52,60,0.96)' : 'rgba(10,18,22,0.97)';
  ctx.fill();
  ctx.strokeStyle = escaped ? BRASS : '#5c6e74';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = escaped ? '#ffe9b8' : INK;
  ctx.font = 'bold 52px Georgia, serif';
  ctx.fillText(escaped ? 'YOU ESCAPED' : 'OUT OF AIR', x + w / 2, y + 70);
  ctx.font = 'italic 20px Georgia, serif';
  ctx.fillStyle = 'rgba(232,241,242,0.92)';
  ctx.fillText(
    escaped ? 'The bell rises through black water toward the morning.' : 'The lamp dies. The bell keeps her secret at 812 metres.',
    x + w / 2, y + 122,
  );
  if (escaped) {
    const mins = Math.floor(s.oxygen / 60);
    const secs = Math.floor(s.oxygen % 60);
    ctx.font = 'bold 24px Georgia, serif';
    ctx.fillStyle = INK;
    ctx.fillText(`air left ${mins}:${String(secs).padStart(2, '0')} · hints ${s.hintsUsed} · keypad tries ${s.keypadAttempts}`, x + w / 2, y + 172);
    ctx.font = 'bold 64px Georgia, serif';
    ctx.fillStyle = BRASS;
    ctx.fillText(`GRADE ${grade(s)}`, x + w / 2, y + 226);
  }
  ctx.font = 'bold 19px Georgia, serif';
  ctx.fillStyle = '#8ff0b3';
  ctx.fillText('press R or click to dive again', x + w / 2, y + h - 34);
}

export function draw(ctx, s, ui, t) {
  // Cabin wall: riveted steel plates, teal in lamp light.
  const wall = ctx.createLinearGradient(0, 64, 0, 640);
  wall.addColorStop(0, '#1d454f');
  wall.addColorStop(0.55, TEAL);
  wall.addColorStop(1, '#0a262e');
  ctx.fillStyle = wall;
  ctx.fillRect(0, 64, W, 576);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2;
  for (const px of [300, 640, 950]) {
    ctx.beginPath(); ctx.moveTo(px, 64); ctx.lineTo(px, 640); ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(0, 352); ctx.lineTo(W, 352); ctx.stroke();
  rivets(ctx, 6, 70, W - 12, 564, 84);
  // Floor grating.
  ctx.fillStyle = '#0b1e24';
  ctx.fillRect(0, 606, W, 34);
  ctx.strokeStyle = 'rgba(160,200,205,0.25)';
  for (let x = 10; x < W; x += 34) {
    ctx.beginPath(); ctx.moveTo(x, 610); ctx.lineTo(x + 14, 638); ctx.stroke();
  }
  // Pipes along the ceiling with valve wheels.
  ctx.strokeStyle = '#7a5a2a';
  ctx.lineWidth = 15;
  ctx.beginPath(); ctx.moveTo(0, 92); ctx.lineTo(950, 92); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,220,150,0.4)';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(0, 87); ctx.lineTo(950, 87); ctx.stroke();
  for (const px of [356, 640, 900]) {
    ctx.beginPath(); ctx.arc(px, 92, 17, 0, Math.PI * 2);
    ctx.lineWidth = 6; ctx.strokeStyle = '#8f2a1f'; ctx.stroke();
    ctx.lineWidth = 4;
    for (let i = 0; i < 3; i += 1) {
      const a = (i / 3) * Math.PI;
      ctx.beginPath();
      ctx.moveTo(px - Math.cos(a) * 16, 92 - Math.sin(a) * 16);
      ctx.lineTo(px + Math.cos(a) * 16, 92 + Math.sin(a) * 16);
      ctx.stroke();
    }
  }
  // Hanging lamp, swaying with the swell.
  const sway = Math.sin(t * 0.9) * 14;
  const lampX = 640 + sway;
  const lampY = 168;
  ctx.strokeStyle = '#20262a';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(640, 92); ctx.lineTo(lampX, lampY - 18); ctx.stroke();
  const glow = ctx.createRadialGradient(lampX, lampY, 4, lampX, lampY, 330);
  glow.addColorStop(0, s.locks.fuse || s.phase === 'escaped' ? 'rgba(255,214,140,0.34)' : 'rgba(255,190,120,0.16)');
  glow.addColorStop(1, 'rgba(255,214,140,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(lampX - 330, lampY - 330, 660, 660);
  ctx.beginPath();
  ctx.moveTo(lampX - 34, lampY);
  ctx.lineTo(lampX + 34, lampY);
  ctx.lineTo(lampX + 16, lampY - 26);
  ctx.lineTo(lampX - 16, lampY - 26);
  ctx.closePath();
  ctx.fillStyle = BRASS_DARK; ctx.fill();
  ctx.beginPath(); ctx.arc(lampX, lampY + 4, 11, 0, Math.PI * 2);
  ctx.fillStyle = '#ffe9b8'; ctx.fill();

  drawChart(ctx, s);
  drawBunkAndToolbox(ctx, s);
  const p = LAYOUT.porthole;
  drawSea(ctx, p.cx, p.cy, p.r, t, s.phase === 'escaped');
  const dg = LAYOUT.depthGauge;
  gaugeFace(ctx, dg.cx, dg.cy + 44, dg.r, 'DEPTH m', -Math.PI / 2 + 0.62);
  ctx.fillStyle = '#ffe9b8';
  ctx.font = 'bold 17px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('812', dg.cx, dg.cy + 44 + dg.r + 18);
  drawKeypad(ctx, s);
  drawFuseBox(ctx, s);
  drawDial(ctx, s);
  drawRadio(ctx, s, t);
  drawHatch(ctx, s, t);

  // Vignette.
  const vig = ctx.createRadialGradient(640, 352, 340, 640, 352, 820);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(0,0,0,0.42)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 64, W, 576);

  drawHud(ctx, s, ui);
  drawBottom(ctx, s);

  if (ui.overlay === 'keypad' && s.phase === 'playing') drawKeypadOverlay(ctx, s);
  if (ui.overlay === 'dial' && s.phase === 'playing') drawDialOverlay(ctx, s);
  if (s.phase !== 'playing') drawEndOverlay(ctx, s);
}
