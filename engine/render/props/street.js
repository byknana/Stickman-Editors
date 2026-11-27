'use strict';
// Street props in flat line style: buildings, vehicles (side + top views), traffic light, lamp posts, hedges, birds.
const { INK, box, circle, ellipse, poly, line, rrect, shape } = require('../core/draw');
const { rng, TAU } = require('../core/math');

// Row of buildings along a baseline. Deterministic per seed.
function buildings(ctx, x0, x1, base, { seed = 1, hMin = 160, hMax = 420, wMin = 110, wMax = 220, colors = ['#8a93a0', '#9aa2ae', '#7f8896'], window = '#c9d3df', lit = 0, litColor = '#ffd68a', outline = true, roofs = true } = {}) {
  const r = rng(seed); let x = x0;
  while (x < x1) {
    const w = wMin + r() * (wMax - wMin), h = hMin + r() * (hMax - hMin), col = colors[Math.floor(r() * colors.length)];
    box(ctx, x, base - h, w, h, col, 0, outline ? INK : null, outline ? 2.5 : 0);
    if (roofs && r() < 0.4) poly(ctx, [[x - 4, base - h], [x + w / 2, base - h - 30 - r() * 30], [x + w + 4, base - h]], col, outline ? INK : null, 2.5);
    const cols = Math.max(2, Math.floor(w / 46)), rows = Math.max(2, Math.floor(h / 62));
    const ww = w / cols * 0.42, wh = 26;
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      const wx = x + (i + 0.5) * w / cols - ww / 2, wy = base - h + 30 + j * (h - 50) / rows;
      const on = r() < lit;
      box(ctx, wx, wy, ww, wh, on ? litColor : window, 2, outline ? INK : null, 1.5);
    }
    x += w + 6 + r() * 14;
  }
}

// Side-view car. type: 'taxi' | 'van' | 'hatch'. facing: 1 = right. Returns window anchor for a driver.
function carSide(ctx, x, y, { type = 'hatch', color = '#d24b3e', facing = 1, wheel = 0, s = 1, driver = null, light = false } = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s * facing, s);
  const L = type === 'van' ? 300 : 260, H = type === 'van' ? 150 : 110;
  if (type === 'van') {
    rrect(ctx, -L / 2, -H, L, H - 18, 16); shape(ctx, color);
    rrect(ctx, L / 2 - 90, -H + 18, 70, 52, 10); shape(ctx, '#bfe0f0');
  } else {
    ctx.beginPath();
    ctx.moveTo(-L / 2, -24); ctx.lineTo(-L / 2, -58); ctx.quadraticCurveTo(-L / 2 + 4, -68, -L / 2 + 30, -70);
    ctx.lineTo(-62, -72); ctx.quadraticCurveTo(-40, -112, 10, -112); ctx.lineTo(48, -112);
    ctx.quadraticCurveTo(84, -110, 100, -72); ctx.lineTo(L / 2 - 14, -66); ctx.quadraticCurveTo(L / 2, -60, L / 2, -40); ctx.lineTo(L / 2, -24); ctx.closePath();
    shape(ctx, color);
    poly(ctx, [[-50, -74], [-30, -104], [16, -104], [16, -74]], '#bfe0f0', INK, 2.5);
    poly(ctx, [[24, -74], [24, -104], [46, -104], [86, -74]], '#bfe0f0', INK, 2.5);
    line(ctx, 18, -72, 18, -28, INK, 2);
    if (type === 'taxi') { box(ctx, -8, -128, 44, 16, '#fff6c2', 4, INK, 2.2); ctx.font = '700 10px Inter'; ctx.fillStyle = INK; ctx.textAlign = 'center'; ctx.fillText('TAXI', 14, -116); }
  }
  for (const wx of [-L / 2 + 58, L / 2 - 58]) {
    circle(ctx, wx, -20, 26, '#2a2b30'); circle(ctx, wx, -20, 11, '#b8bcc6', INK, 2);
    line(ctx, wx, -20, wx + Math.cos(wheel) * 10, -20 + Math.sin(wheel) * 10, INK, 2);
  }
  if (light) { ellipse(ctx, L / 2 - 4, -48, 6, 9, '#fff3b0', INK, 2); }
  ctx.restore();
  return { win: [x + facing * s * (type === 'van' ? 95 : 32), y - s * (type === 'van' ? 112 : 88)] };
}

// Side-view double-decker bus.
function busSide(ctx, x, y, { color = '#c8352b', facing = 1, wheel = 0, s = 1, number = '14' } = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s * facing, s);
  const L = 520, H = 300;
  rrect(ctx, -L / 2, -H, L, H - 16, 22); shape(ctx, color);
  for (const row of [-H + 30, -H + 160]) for (let i = 0; i < 6; i++) box(ctx, -L / 2 + 24 + i * 80, row, 64, 70, '#cfe6f2', 6, INK, 2);
  box(ctx, -L / 2 - 2, -H + 128, L + 4, 14, '#efe7d6', 2, INK, 2);
  box(ctx, L / 2 - 70, -H + 6, 56, 22, '#1b1b1f', 4, INK, 2);
  ctx.save(); ctx.scale(facing, 1); ctx.font = '700 16px Inter'; ctx.fillStyle = '#ffcf4a'; ctx.textAlign = 'center';
  ctx.fillText(number, facing * (L / 2 - 42), -H + 23); ctx.restore();
  for (const wx of [-L / 2 + 90, L / 2 - 110]) { circle(ctx, wx, -18, 30, '#2a2b30'); circle(ctx, wx, -18, 12, '#b8bcc6', INK, 2); line(ctx, wx, -18, wx + Math.cos(wheel) * 11, -18 + Math.sin(wheel) * 11, INK, 2); }
  ctx.restore();
}

// Top-down vehicle centred at (x, y), heading angle a (radians, 0 = pointing right).
function carTop(ctx, x, y, a, { len = 120, wid = 58, color = '#d24b3e', type = 'car' } = {}) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(a);
  if (type === 'bus') { len = 260; wid = 74; }
  if (type === 'van') { len = 150; wid = 66; }
  box(ctx, -len / 2, -wid / 2, len, wid, color, 14, INK, 2.5);
  if (type === 'bus') { for (let i = 0; i < 5; i++) box(ctx, -len / 2 + 20 + i * 46, -wid / 2 + 10, 36, wid - 20, '#e9e2d0', 4, INK, 1.5); }
  else {
    box(ctx, len * 0.08, -wid / 2 + 6, len * 0.22, wid - 12, '#bfe0f0', 6, INK, 2);
    box(ctx, -len * 0.38, -wid / 2 + 7, len * 0.16, wid - 14, '#bfe0f0', 5, INK, 2);
    if (type === 'taxi') box(ctx, -12, -10, 22, 20, '#fff6c2', 3, INK, 1.5);
  }
  ctx.restore();
}

// Traffic light head (and optional pole). state: 'red' | 'amber' | 'green' | mix via amberT.
function trafficLight(ctx, x, y, { s = 1, state = 'green', pole = 0, ang = 0 } = {}) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.scale(s, s);
  if (pole) box(ctx, -7, 90, 14, pole, '#3c3f47', 3, INK, 2.5);
  box(ctx, -38, -10, 76, 220, '#2b2d33', 14, INK, 3);
  const cols = { red: '#e2453b', amber: '#f4a83a', green: '#49c46b' };
  ['red', 'amber', 'green'].forEach((k, i) => {
    const on = state === k;
    circle(ctx, 0, 30 + i * 66, 24, on ? cols[k] : '#45474f', INK, 2.5);
    if (on) { const g = ctx.createRadialGradient(0, 30 + i * 66, 4, 0, 30 + i * 66, 70); g.addColorStop(0, cols[k] + 'aa'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(-70, -40 + i * 66, 140, 140); }
  });
  ctx.restore();
}

function lampPost(ctx, x, base, { h = 380, s = 1, on = false } = {}) {
  box(ctx, x - 5 * s, base - h * s, 10 * s, h * s, '#3c3f47', 3, INK, 2);
  poly(ctx, [[x - 26 * s, base - h * s], [x + 26 * s, base - h * s], [x + 14 * s, base - h * s - 26 * s], [x - 14 * s, base - h * s - 26 * s]], on ? '#ffe2a0' : '#d8dde4', INK, 2);
}

function hedge(ctx, x, base, w, h, { color = '#5f8f4e', seed = 3 } = {}) {
  const r = rng(seed);
  ctx.beginPath(); ctx.moveTo(x, base);
  for (let i = 0; i <= 10; i++) { const px = x + w * i / 10; ctx.quadraticCurveTo(px - w / 20, base - h - r() * 18, px, base - h + r() * 8); }
  ctx.lineTo(x + w, base); ctx.closePath(); shape(ctx, color, INK, 2.5);
}

function tree(ctx, x, base, { s = 1, color = '#6fa15a', trunk = '#7a5a3c', sway = 0 } = {}) {
  box(ctx, x - 9 * s, base - 120 * s, 18 * s, 120 * s, trunk, 4, INK, 2.5);
  ctx.save(); ctx.translate(x, base - 150 * s); ctx.rotate(sway * 0.03);
  for (const [dx, dy, r] of [[-38, 10, 48], [36, 12, 46], [0, -28, 58]]) circle(ctx, dx * s, dy * s, r * s, color, INK, 2.5);
  ctx.restore();
}

// Bird silhouette with flapping wings (side/top agnostic). phase in cycles.
function bird(ctx, x, y, { s = 1, phase = 0, color = '#3a3d46' } = {}) {
  const f = Math.sin(phase * TAU), wy = -f * 16 * s;
  ctx.beginPath(); ctx.moveTo(x - 26 * s, y + wy); ctx.quadraticCurveTo(x - 12 * s, y - 6 * s + wy * 0.3, x, y);
  ctx.quadraticCurveTo(x + 12 * s, y - 6 * s + wy * 0.3, x + 26 * s, y + wy);
  ctx.strokeStyle = color; ctx.lineWidth = 4 * s; ctx.lineCap = 'round'; ctx.stroke();
  ellipse(ctx, x, y + 2 * s, 7 * s, 5 * s, color, null, 0);
}

function bin(ctx, x, base, { s = 1, fallen = false, color = '#4f6b5a' } = {}) {
  ctx.save(); ctx.translate(x, base); if (fallen) { ctx.rotate(-Math.PI / 2); ctx.translate(-30 * s, -38 * s); }
  poly(ctx, [[-32 * s, 0], [32 * s, 0], [38 * s, -110 * s], [-38 * s, -110 * s]], color, INK, 2.5);
  box(ctx, -42 * s, -124 * s, 84 * s, 16 * s, color, 4, INK, 2.5);
  ctx.restore();
}

module.exports = { buildings, carSide, busSide, carTop, trafficLight, lampPost, hedge, tree, bird, bin };
