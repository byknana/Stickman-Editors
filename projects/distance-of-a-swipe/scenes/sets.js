'use strict';
// Sets (environments) for THE DISTANCE OF A SWIPE.
const E = require('../../../engine/render');
const { INK, box, circle, ellipse, poly, line, rrect, shape, text, glow, vgrad, withCamera, parallax } = E.draw;
const { clamp, TAU, rng, lerp, wobble } = E.math;
const { buildings, carSide, busSide, carTop, trafficLight, lampPost, hedge, tree, bird } = E.street;
const { bedSide, bedTop } = E.home;
const { pose, drawFigure } = E.rig;
const { PAL } = require('./art');
const C = require('./characters');

const W = 1920, H = 1080;

// ---------- Jonah in bed (side view) ----------
// mode: 'lie' (head on pillow, left) | 'sit' (sitting up). p: pose overrides. Returns joints.
function personInBed(ctx, st, x, y, { s = 1, mode = 'sit', p = {}, bed = {} } = {}) {
  let J = null;
  bedSide(ctx, x, y, {
    s, ...bed,
    sleeper: c => {
      if (mode === 'lie') J = drawFigure(c, st, pose({ x: -100, y: -92, rot: -Math.PI / 2 + 0.04, facing: 1, hideLegs: true, headTurn: 0, ...p }));
      else J = drawFigure(c, st, pose({ x: -96, y: -70, facing: 1, hideLegs: true, lean: -0.08, headTurn: 0.25, ...p }));
    },
  });
  return J;
}

// ---------- street-level roundabout (side view) ----------
// cam in world coords. opts: { t, palette:'dawn'|'day', traffic: fn(ctx), island: fn(ctx), seed, signs }
function streetSide(ctx, cam, { t = 0, palette = 'dawn', seed = 3, foreground = null, island = null, traffic = null, lightState = 'amber', farSide = false } = {}) {
  const day = palette === 'day';
  vgrad(ctx, 0, 0, W, H, day ? [[0, PAL.dayTop], [0.6, PAL.dayBot]] : [[0, PAL.dawnTop], [0.62, PAL.dawnBot]]);
  // drifting clouds (far)
  parallax(ctx, cam, 0.15, W, H, c => {
    for (let i = 0; i < 5; i++) { const x = ((i * 520 + t * 8) % 2800) - 400; ellipse(c, x, 170 + i * 26, 130, 26, day ? 'rgba(255,255,255,0.8)' : 'rgba(255,240,230,0.55)', null, 0); }
  });
  parallax(ctx, cam, 0.35, W, H, c => buildings(c, -900, 2900, 590, { seed, colors: day ? PAL.dayCity : PAL.dawnCity, hMin: 200, hMax: 420, window: day ? '#e3ecf3' : '#aab6c6', lit: day ? 0 : 0.18, outline: true }));
  parallax(ctx, cam, 0.6, W, H, c => { buildings(c, -900, 2900, 640, { seed: seed + 7, colors: day ? ['#d8cfc2', '#c7bfb3', '#e0d6c8'] : ['#9aa0aa', '#a7a9b0', '#8f96a2'], hMin: 120, hMax: 260, wMin: 160, wMax: 260, window: day ? '#eef3f6' : '#b7c1cf', lit: day ? 0 : 0.12 }); for (let i = 0; i < 6; i++) tree(c, -600 + i * 640 + (seed % 3) * 80, 650, { s: 0.7, color: day ? '#7fae68' : '#6f8f73', sway: wobble(t, 0.4, i) }); });
  withCamera(ctx, cam, W, H, c => {
    // island (grass) + kerb + road
    c.fillStyle = farSide ? PAL.pavement : PAL.grass; c.fillRect(-2000, 640, 6000, 130);
    if (!farSide) { c.fillStyle = 'rgba(0,0,0,0.06)'; for (let i = -40; i < 120; i++) c.fillRect(i * 50 + 10, 650 + (i % 3) * 30, 28, 4); }
    box(c, -2000, 768, 6000, 18, '#d2d0ca', 0, INK, 2.5);
    c.fillStyle = PAL.road; c.fillRect(-2000, 786, 6000, 600);
    for (let i = -40; i < 120; i++) box(c, i * 120, 918, 64, 8, '#e9e7df', 2, null, 0);
    if (island) island(c);
    if (!farSide) trafficLight(c, 1540, 300, { s: 0.85, state: lightState, pole: 380 });
    if (traffic) traffic(c);
  });
  if (foreground) foreground(ctx);
}

// Cars looping past on the near (lane 2, y≈1010) and inner (lane 1, y≈860) lanes. Deterministic.
function laneTraffic(c, t, { lanes = [[860, -1, 0.9], [1010, 1, 1.05]], seed = 5, density = 1, skip = null } = {}) {
  const cols = ['#d24b3e', '#3f6fb5', '#e6e2d8', '#4f8f6a', '#2f3038', '#c9a227'];
  lanes.forEach(([y, dir, s], li) => {
    const r = rng(seed + li * 11), period = 26 / density;
    for (let k = 0; k < 4; k++) {
      const off = r() * period, speed = 380 + r() * 160, type = r() < 0.15 ? 'van' : 'hatch', col = cols[Math.floor(r() * cols.length)];
      const ph = ((t + off) % period) * speed, x = dir > 0 ? -700 + ph : 2700 - ph;
      if (skip && skip(li, k)) continue;
      if (x > -500 && x < 2500) carSide(c, x, y, { type, color: col, facing: dir, wheel: (dir * ph) / 26, s });
    }
  });
}

// ---------- roundabout from above ----------
// Centre (0,0). Island radius 420, road ring to 640, pavement beyond. Bed on the island at bedPos.
function roundaboutTop(ctx, cam, { t = 0, bed = null, cars = true, seed = 2, palette = 'dawn', bedPos = [-60, 60], bedAng = -0.25, sleeper = null, extra = null } = {}) {
  const day = palette === 'day';
  ctx.fillStyle = day ? '#cfc9bd' : '#a9aaa8'; ctx.fillRect(0, 0, W, H);
  withCamera(ctx, cam, W, H, c => {
    // blocks + roofs around
    const r = rng(seed);
    for (let gx = -6; gx <= 6; gx++) for (let gy = -5; gy <= 5; gy++) {
      const x = gx * 520, y = gy * 520; if (Math.hypot(x, y) < 1050) continue;
      const roof = ['#8d7e74', '#9a8f86', '#7d8a96', '#a3a19b', '#b07a62'][Math.floor(r() * 5)];
      box(c, x - 200, y - 200, 400, 400, roof, 6, INK, 2.5);
      line(c, x - 200, y, x + 200, y, 'rgba(0,0,0,0.25)', 3);
      if (r() < 0.5) box(c, x - 60, y - 140, 60, 50, '#c8c2b8', 3, INK, 1.5);
    }
    // radial roads out of the roundabout
    for (let k = 0; k < 4; k++) { c.save(); c.rotate(k * Math.PI / 2 + 0.35); c.fillStyle = PAL.road; c.fillRect(560, -150, 3000, 300); for (let i = 0; i < 30; i++) box(c, 700 + i * 120, -4, 60, 8, '#e9e7df', 2, null, 0); c.restore(); }
    circle(c, 0, 0, 700, PAL.pavement, INK, 3);
    for (let k = 0; k < 4; k++) { c.save(); c.rotate(k * Math.PI / 2 + 0.35); c.fillStyle = PAL.road; c.fillRect(560, -150, 300, 300); c.restore(); }
    circle(c, 0, 0, 660, PAL.road, null, 0);
    c.setLineDash([46, 40]); c.strokeStyle = '#e9e7df'; c.lineWidth = 7; c.beginPath(); c.arc(0, 0, 540, 0, TAU); c.stroke(); c.setLineDash([]);
    circle(c, 0, 0, 440, '#d2d0ca', INK, 3);
    circle(c, 0, 0, 420, PAL.grass, INK, 2);
    for (let i = 0; i < 40; i++) { const a = i * 2.4, rr = 80 + (i * 37) % 300; c.fillStyle = 'rgba(0,0,0,0.07)'; c.fillRect(Math.cos(a) * rr, Math.sin(a) * rr, 26, 5); }
    // CARVER ROAD sign at the island edge
    c.save(); c.translate(250, -300); box(c, -110, -34, 220, 68, '#ffffff', 6, INK, 3); text(c, 'CARVER ROAD', 0, 0, { size: 30, color: INK, weight: 800 }); c.restore();
    // traffic light posts from above
    for (const a of [0.9, 2.4, 4.0, 5.5]) circle(c, Math.cos(a) * 452, Math.sin(a) * 452, 16, '#2b2d33');
    if (bed !== false) bedTop(c, bedPos[0], bedPos[1], bedAng, { s: 1, sleeper, rumple: 0.6 });
    if (extra) extra(c);
    if (cars) {
      const list = [[0, '#f2c64a', 'taxi'], [0.9, '#c8352b', 'bus'], [1.9, '#3f6fb5', 'car'], [2.9, '#e6e2d8', 'van'], [3.8, '#4f8f6a', 'car'], [4.9, '#2f3038', 'car']];
      list.forEach(([a0, col, type], i) => {
        const lane = i % 2 ? 600 : 490, a = a0 + t * (i % 2 ? 0.34 : 0.4);
        carTop(c, Math.cos(a) * lane, Math.sin(a) * lane, a + Math.PI / 2, { color: col, type });
      });
    }
  });
}

module.exports = { W, H, personInBed, streetSide, laneTraffic, roundaboutTop };
