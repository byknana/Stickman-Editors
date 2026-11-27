'use strict';
// Household props in flat line style: beds (side/top), phone, mugs, kettle, table, chair, lamp, clocks, windows, doors.
const { INK, box, circle, ellipse, poly, line, rrect, shape, text, glow } = require('../core/draw');
const { TAU, rng } = require('../core/math');

// Side-view bed. drawSleeper(ctx) is called between the mattress and the duvet so a character can be "in" the bed.
// opts: { s, frame, duvet, pillows: n on bed, legDrop (0..1 front legs dropped off a kerb), tilt, duvetLift, single }
function bedSide(ctx, x, y, { s = 1, frame = '#9b6b43', duvet = '#e8eef8', duvetPattern = '#c9d6ea', pillows = 1, legDrop = 0, tilt = 0, sleeper = null, duvetLift = 0, single = false, noDuvet = false } = {}) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(tilt); ctx.scale(s, s);
  const L = single ? 300 : 360, top = -96;
  // legs
  box(ctx, -L / 2 + 6, -40, 16, 40, frame, 3, INK, 2.5);
  box(ctx, L / 2 - 22, -40, 16, 40 + legDrop * 34, frame, 3, INK, 2.5);
  // headboard (left) + footboard (right)
  box(ctx, -L / 2 - 8, -200, 26, 200, frame, 8, INK, 3);
  box(ctx, L / 2 - 14, -126, 22, 126 + legDrop * 34, frame, 6, INK, 3);
  box(ctx, -L / 2 + 10, -60, L - 24, 22, frame, 3, INK, 2.5);
  box(ctx, -L / 2 + 12, top + 16, L - 26, 30, '#f7f5f0', 10, INK, 2.5); // mattress
  for (let i = 0; i < pillows; i++) box(ctx, -L / 2 + 20 + i * 8, top - 6 - i * 10, 92, 34, '#fbfbf8', 16, INK, 2.5);
  if (sleeper) sleeper(ctx);
  if (!noDuvet) {
    ctx.beginPath();
    ctx.moveTo(-L / 2 + 70, top + 10 - duvetLift * 20);
    ctx.quadraticCurveTo(-10, top - 30 - duvetLift * 40, L / 2 - 30, top - 4);
    ctx.lineTo(L / 2 - 10, top + 56); ctx.quadraticCurveTo(0, top + 66, -L / 2 + 64, top + 54); ctx.closePath();
    shape(ctx, duvet, INK, 3);
    ctx.save(); ctx.clip(); ctx.strokeStyle = duvetPattern; ctx.lineWidth = 3;
    for (let i = -6; i < 12; i++) { ctx.beginPath(); ctx.moveTo(-L / 2 + i * 36, top + 70); ctx.lineTo(-L / 2 + i * 36 + 60, top - 50); ctx.stroke(); }
    ctx.restore();
  }
  ctx.restore();
}

// Top-down bed. Head end at -x. sleeper(ctx) draws a head on the pillow, between sheet and duvet.
function bedTop(ctx, x, y, a = 0, { s = 1, frame = '#9b6b43', duvet = '#e8eef8', duvetPattern = '#c9d6ea', pillows = 2, sleeper = null, rumple = 0, single = false } = {}) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.scale(s, s);
  const L = 300, Wd = single ? 130 : 200;
  box(ctx, -L / 2 - 16, -Wd / 2 - 8, 22, Wd + 16, frame, 6, INK, 3);
  box(ctx, -L / 2, -Wd / 2, L, Wd, '#f7f5f0', 10, INK, 3);
  const pw = Wd / pillows - 14;
  for (let i = 0; i < pillows; i++) box(ctx, -L / 2 + 12, -Wd / 2 + 8 + i * (pw + 12), 64, pw, '#fbfbf8', 16, INK, 2.5);
  if (sleeper) sleeper(ctx);
  ctx.beginPath(); ctx.moveTo(-L / 2 + 84, -Wd / 2 - 4);
  ctx.quadraticCurveTo(0, -Wd / 2 - 10 - rumple * 12, L / 2 + 8, -Wd / 2 + 4);
  ctx.lineTo(L / 2 + 10, Wd / 2 + 2); ctx.quadraticCurveTo(0, Wd / 2 + 14 + rumple * 10, -L / 2 + 80, Wd / 2 + 6);
  ctx.quadraticCurveTo(-L / 2 + 70 + rumple * 20, 0, -L / 2 + 84, -Wd / 2 - 4);
  shape(ctx, duvet, INK, 3);
  ctx.save(); ctx.clip(); ctx.strokeStyle = duvetPattern; ctx.lineWidth = 3;
  for (let i = -8; i < 14; i++) { ctx.beginPath(); ctx.moveTo(-L / 2 + i * 34, Wd); ctx.lineTo(-L / 2 + i * 34 + 120, -Wd); ctx.stroke(); }
  if (rumple) { ctx.strokeStyle = INK; ctx.lineWidth = 2; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(-40 + i * 40, -40 + (i % 2) * 30); ctx.quadraticCurveTo(-20 + i * 40, -10, -40 + i * 40 + 30, 20 + (i % 3) * 10); ctx.stroke(); } }
  ctx.restore();
  ctx.restore();
}

// Phone: centred at (x,y), size w×h, rotated a. screen(ctx, sw, sh) draws in screen space (0,0 top-left). lit 0..1.
function phone(ctx, x, y, { w = 120, h = 240, a = 0, screen = null, lit = 1, case: caseCol = '#24252b', faceDown = false } = {}) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(a);
  box(ctx, -w / 2, -h / 2, w, h, caseCol, w * 0.16, INK, Math.max(2, w * 0.022));
  if (faceDown) { circle(ctx, -w * 0.22, -h * 0.36, w * 0.09, '#3a3b42', INK, 2); ctx.restore(); return; }
  const m = w * 0.06, sw = w - m * 2, sh = h - m * 2;
  ctx.save(); rrect(ctx, -w / 2 + m, -h / 2 + m, sw, sh, w * 0.11); ctx.clip();
  ctx.translate(-w / 2 + m, -h / 2 + m);
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, sw, sh);
  if (screen && lit > 0) { ctx.globalAlpha = lit; screen(ctx, sw, sh); ctx.globalAlpha = 1; }
  ctx.restore();
  ctx.restore();
}

function mug(ctx, x, y, { s = 1, color = '#e9e4d8', tea = 0, steam = 0, t = 0 } = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.beginPath(); ctx.arc(32, -32, 16, -Math.PI / 2, Math.PI / 2); ctx.strokeStyle = INK; ctx.lineWidth = 9; ctx.stroke(); ctx.strokeStyle = color; ctx.lineWidth = 5; ctx.stroke();
  box(ctx, -30, -64, 60, 64, color, 8, INK, 3);
  if (tea > 0) ellipse(ctx, 0, -60, 26, 5, '#8a5a34', INK, 1.5);
  if (steam > 0) for (let i = 0; i < 3; i++) {
    const ph = t * 0.8 + i * 0.33, u = ph - Math.floor(ph);
    ctx.globalAlpha = steam * Math.sin(u * Math.PI) * 0.7; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; ctx.beginPath();
    ctx.moveTo(-12 + i * 12, -72 - u * 60); ctx.bezierCurveTo(-22 + i * 12, -90 - u * 60, -2 + i * 12, -100 - u * 60, -12 + i * 12, -118 - u * 60); ctx.stroke(); ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function kettle(ctx, x, y, { s = 1, color = '#d9dde3', on = 0 } = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  poly(ctx, [[-50, 0], [50, 0], [40, -110], [-40, -110]], color, INK, 3);
  box(ctx, -56, -6, 112, 10, '#3a3c44', 4, INK, 2.5);
  ctx.beginPath(); ctx.moveTo(-30, -110); ctx.quadraticCurveTo(0, -160, 30, -110); ctx.strokeStyle = INK; ctx.lineWidth = 8; ctx.stroke();
  poly(ctx, [[40, -80], [78, -104], [74, -88], [42, -60]], color, INK, 2.5);
  circle(ctx, -28, -24, 6, on ? '#ff6b4a' : '#6c6f78', INK, 1.5);
  if (on) glow(ctx, -28, -24, 30, 'rgba(255,107,74,0.8)', on);
  ctx.restore();
}

function table(ctx, x, y, { w = 520, h = 190, color = '#a9774c', s = 1 } = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  box(ctx, -w / 2 + 24, -h, 22, h, color, 3, INK, 2.5); box(ctx, w / 2 - 46, -h, 22, h, color, 3, INK, 2.5);
  box(ctx, -w / 2, -h - 22, w, 26, color, 6, INK, 3);
  ctx.restore();
}

function chair(ctx, x, y, { color = '#8d6140', facing = 1, s = 1 } = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s * facing, s);
  box(ctx, -40, -230, 16, 230, color, 4, INK, 2.5);
  box(ctx, 34, -110, 14, 110, color, 3, INK, 2.5);
  box(ctx, -44, -118, 96, 16, color, 4, INK, 2.5);
  box(ctx, -40, -230, 16, 40, color, 4, INK, 2.5);
  ctx.restore();
}

// Hanging pendant / table lamp glow helper
function pendant(ctx, x, y, { cord = 200, s = 1, on = 1, color = '#ffcf8a' } = {}) {
  line(ctx, x, y - cord, x, y - 30 * s, INK, 2);
  poly(ctx, [[x - 50 * s, y], [x + 50 * s, y], [x + 20 * s, y - 34 * s], [x - 20 * s, y - 34 * s]], '#e2a856', INK, 2.5);
  if (on) { glow(ctx, x, y + 20, 520 * s, 'rgba(255,190,110,0.55)', on); circle(ctx, x, y + 2, 10 * s, '#fff2cc', INK, 1.5); }
}

// Digital bedside clock "1:12"
function flipClock(ctx, x, y, str, { s = 1, color = '#ff5a4f', body = '#2a2b31' } = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  box(ctx, -110, -60, 220, 120, body, 18, INK, 3);
  box(ctx, -94, -44, 188, 88, '#111216', 10, INK, 2);
  text(ctx, str, 0, 2, { size: 70, color, weight: 700, family: 'JetBrains Mono' });
  glow(ctx, 0, 0, 120, color + '55', 0.6);
  ctx.restore();
}

function wallClock(ctx, x, y, r, hours, minutes, { face = '#fbf8ef', rim = '#3b3d45' } = {}) {
  circle(ctx, x, y, r + 8, rim); circle(ctx, x, y, r, face, INK, 2);
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; line(ctx, x + Math.sin(a) * r * 0.82, y - Math.cos(a) * r * 0.82, x + Math.sin(a) * r * 0.94, y - Math.cos(a) * r * 0.94, INK, i % 3 ? 2 : 4); }
  const ha = ((hours % 12) + minutes / 60) / 12 * TAU, ma = minutes / 60 * TAU;
  line(ctx, x, y, x + Math.sin(ha) * r * 0.5, y - Math.cos(ha) * r * 0.5, INK, 6);
  line(ctx, x, y, x + Math.sin(ma) * r * 0.78, y - Math.cos(ma) * r * 0.78, INK, 4);
  circle(ctx, x, y, 5, INK, null, 0);
}

function windowFrame(ctx, x, y, w, h, { sky = '#9fb7cf', frame = '#e9e4d8', panes = 2, draw = null } = {}) {
  box(ctx, x - 10, y - 10, w + 20, h + 20, frame, 4, INK, 3);
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); ctx.fillStyle = sky; ctx.fillRect(x, y, w, h); if (draw) draw(ctx, x, y, w, h); ctx.restore();
  ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.strokeRect(x, y, w, h);
  line(ctx, x + w / 2, y, x + w / 2, y + h, frame, 10); line(ctx, x + w / 2, y, x + w / 2, y + h, INK, 2);
  if (panes > 2) { line(ctx, x, y + h / 2, x + w, y + h / 2, frame, 10); line(ctx, x, y + h / 2, x + w, y + h / 2, INK, 2); }
}

function door(ctx, x, base, { w = 170, h = 340, color = '#3a6fb0', open = 0, inside = '#2a2730' } = {}) {
  box(ctx, x - 12, base - h - 12, w + 24, h + 12, '#efe9dc', 4, INK, 3);
  box(ctx, x, base - h, w, h, inside, 0, INK, 2.5);
  const ow = w * (1 - open * 0.85);
  box(ctx, x, base - h, ow, h, color, 2, INK, 3);
  if (open < 0.5) { circle(ctx, x + ow - 26, base - h / 2, 7, '#e6c35c', INK, 2); box(ctx, x + ow / 2 - 30, base - h + 40, 60, 14, '#e6c35c', 3, INK, 1.5); }
}

module.exports = { bedSide, bedTop, phone, mug, kettle, table, chair, pendant, flipClock, wallClock, windowFrame, door };
