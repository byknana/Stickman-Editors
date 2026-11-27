'use strict';
// ACT 2 — beats 13–20: the prints, the walk, the loops, the launderette, the banner, the memory.
const E = require('../../../engine/render');
const { INK, box, circle, ellipse, poly, line, rrect, shape, text, glow, vgrad, withCamera, parallax, limb, clipRect } = E.draw;
const { clamp, lerp, ease, tween, kf, wobble, blinkAt, TAU, rng, hash } = E.math;
const { carSide, buildings, tree, hedge, bin, lampPost } = E.street;
const { bedSide, phone, flipClock, windowFrame } = E.home;
const { pose, drawFigure } = E.rig;
const M = E.motion;
const { PAL, CLIPS, print, SCREENS } = require('./art');
const C = require('./characters');
const { W, H, personInBed, streetSide, laneTraffic } = require('./sets');

const G = {
  day: { tint: '#fff2dc', tintAmt: 0.06, sat: 0.95, vignette: 0.3 },
  flat: { tint: '#e9eef2', tintAmt: 0.05, sat: 0.9, vignette: 0.3 },
  launder: t => ({ tint: '#2d4f8f', tintAmt: 0.18 + clamp(t / 6) * 0.25, sat: 0.8 - clamp(t / 6) * 0.15, vignette: 0.45 }),
  cold: { tint: '#294a8f', tintAmt: 0.42, sat: 0.7, vignette: 0.55 },
  memory: { tint: '#2a4a95', tintAmt: 0.5, sat: 0.65, vignette: 0.6, lift: -0.08 },
};
const CAPE = { color: '#e8eef8', len: 120, pattern: (ctx, sh, L, f, back) => { ctx.save(); ctx.clip(); ctx.strokeStyle = '#c9d6ea'; ctx.lineWidth = 3; for (let i = -4; i < 6; i++) { ctx.beginPath(); ctx.moveTo(sh[0] + i * 26 - 60, sh[1] + L + 20); ctx.lineTo(sh[0] + i * 26 + 20, sh[1] - 20); ctx.stroke(); } ctx.restore(); } };
function capeFor(t, speed = 1) { return { ...CAPE, flap: 0.4 + Math.sin(t * 5 * speed) * 0.3 }; }

// Shops along a pavement, side view. camX scrolls the street. Returns nothing.
function shopStreet(ctx, camX, t, { palette = 'day', seed = 4, night = 0, groundY = 820, launderette = null } = {}) {
  vgrad(ctx, 0, 0, W, H, [[0, palette === 'day' ? '#b4cfe2' : '#9fb0c4'], [0.55, '#e7ecef']]);
  parallax(ctx, { x: camX, y: 0 }, 0.3, W, H, c => buildings(c, camX * 0.3 - 1400, camX * 0.3 + 1400, 280, { seed: seed + 3, colors: ['#c9cfd3', '#bcc4ca', '#d3d0c8'], hMin: 260, hMax: 480, window: '#e8eef3' }));
  withCamera(ctx, { x: camX, y: H / 2 - 0 }, W, H, c => {
    const r0 = Math.floor((camX - 1400) / 480), r1 = Math.floor((camX + 1400) / 480);
    for (let k = r0; k <= r1; k++) {
      const x = k * 480, r = rng(seed * 100 + k * 7 + 1000);
      const col = ['#d8b98f', '#a9c3b5', '#c99a8f', '#b9b4cf', '#e1d2a8'][Math.floor(r() * 5)];
      box(c, x, groundY - 520, 470, 520, col, 0, INK, 3);
      box(c, x + 20, groundY - 400, 300, 260, '#cfe2ec', 6, INK, 3); // shop window
      line(c, x + 170, groundY - 400, x + 170, groundY - 140, INK, 2);
      box(c, x + 340, groundY - 330, 100, 330, '#5b4636', 4, INK, 3);
      box(c, x + 10, groundY - 500, 450, 70, '#f3efe6', 4, INK, 3);
      const names = ['NEWS', 'BAKERY', 'PHONES', 'FLORIST', 'CAFE', 'KEYS', 'BOOKS'];
      text(c, names[Math.floor(r() * names.length)], x + 235, groundY - 465, { size: 40, weight: 800, color: '#2a2d36', spacing: 3 });
      // window display
      for (let i = 0; i < 3; i++) box(c, x + 40 + i * 92, groundY - 220 - (i % 2) * 40, 60, 80, ['#e2553f', '#7bbf5b', '#f2c14e'][i], 6, INK, 2);
    }
    c.fillStyle = '#d6d2c8'; c.fillRect(camX - 1400, groundY, 2800, 160);
    for (let k = Math.floor((camX - 1400) / 160); k <= (camX + 1400) / 160; k++) line(c, k * 160, groundY, k * 160 - 30, groundY + 160, '#c2beb4', 2);
    line(c, camX - 1400, groundY, camX + 1400, groundY, INK, 3);
    c.fillStyle = '#b9b5ab'; c.fillRect(camX - 1400, groundY + 160, 2800, 16);
    c.fillStyle = PAL.road; c.fillRect(camX - 1400, groundY + 176, 2800, 400);
  });
}

// A trail of prints on a flat ground seen in perspective (camera looking along it). u0..u1 = which part of the trail shows.
function trailPerspective(ctx, t, { horizon = 360, n = 40, spread = 1, glowAmt = 1, wade = 0, cold = 0, seedBase = 3, clipFor = null, drift = 0 } = {}) {
  for (let i = n - 1; i >= 0; i--) {
    const d = (i + drift % 1) / n, z = 1 / (0.12 + d * 1.8);
    const y = horizon + (H - horizon) * (1 / (1 + d * 6)) * 0.98, s = (y - horizon) / (H - horizon);
    const x = W / 2 + Math.sin(i * 0.7 + 1.3) * 260 * s * spread + Math.sin(i * 0.21) * 120 * s;
    if (s < 0.02) continue;
    ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.55);
    print(ctx, 0, 0, { w: 150 * s, h: 240 * s, clip: clipFor ? clipFor(i) : 'generic', seed: seedBase + i, t, glowAmt, cold });
    ctx.restore();
  }
}

const SHOTS = [];
const add = s => SHOTS.push(s);

// ---------------- Beat 13: the prints appear ----------------
add({ name: 'b13_climb', beat: 13, lines: [{ cue: 31, pre: 0.6 }], lead: 0.3, tail: 0.2, transIn: { type: 'black', dur: 0.8 }, grade: G.flat,
  desc: 'Flat daylight. Jonah climbs out of the bed, steps back onto the grass of the island and looks down; the camera tilts down with him.',
  sfx: [{ t: 0.9, name: 'duvet_rustle', gain: -14 }, { t: 1.6, name: 'bare_steps', gain: -14, dur: 2.2 }],
  draw(ctx, t, S) {
    const out = ease.inOut(clamp((t - 0.6) / 1.0)), walkT = clamp((t - 1.6) / 2.0), x = lerp(820, 1120, ease.inOut(walkT));
    const tilt = ease.inOut(clamp((t - S.cue(31).end + 0.4) / 0.8));
    streetSide(ctx, { x: 960 + walkT * 140, y: 700 + tilt * 120, zoom: 1.25 + tilt * 0.25, t }, { t, palette: 'day', seed: 3,
      traffic: c => {
        personInBed(c, C.JONAH, 760, 976, { s: 1.05, mode: 'sit', p: { alpha: out < 0.5 ? 1 : 0 } });
        if (out >= 0.5) {
          const wk = walkT > 0 && walkT < 1 ? M.walk(walkT * 3, { hunch: 0.2 }) : { legs: { F: { h: 0.05, k: 0.02 }, B: { h: -0.05, k: 0.02 } }, arms: { F: { s: 0.1, e: 0.2 }, B: { s: -0.1, e: 0.2 } }, bob: 0, lean: 0.05 };
          drawFigure(c, C.JONAH, pose({ x, y: 915 - 98 + wk.bob - (1 - clamp((out - 0.5) * 2)) * 20, scale: 1.0, facing: 1, ...wk, lean: wk.lean + tilt * 0.25, headTilt: tilt * 0.35, face: { look: [0.6, tilt], blink: blinkAt(t, 31) } }));
        }
      } });
  } });
add({ name: 'b13_trail', beat: 13, lines: [{ cue: 32, pre: 0.2 }, { cue: 33, pre: 0.4 }], lead: 0.2, tail: 0.3, transIn: { type: 'cut' }, grade: G.flat,
  desc: 'High angle: on the pavement a trail of small glowing cyan rectangles stretches away from the roundabout, one after another, like footprints.',
  sfx: [{ t: S => S.cue(32).start + 0.6, name: 'print_shimmer', gain: -14 }, { t: S => S.cue(33).start, name: 'tinny_bed', gain: -24, dur: S => S.dur - S.cue(33).start }],
  draw(ctx, t, S) {
    const rev = ease.inOut(clamp((t - S.cue(32).start - 0.2) / 1.0));
    vgrad(ctx, 0, 0, W, 360, [[0, '#c9d6de'], [1, '#e6e6e0']]);
    parallax(ctx, { x: 0, y: 0 }, 0, W, H, c => buildings(c, -960, 960, -180, { seed: 22, colors: ['#c9cfd3', '#bcc4ca', '#d3d0c8'], hMin: 140, hMax: 240 }));
    ctx.fillStyle = PAL.pavement; ctx.fillRect(0, 360, W, H);
    for (let i = 0; i < 16; i++) { const y = 360 + Math.pow(i / 16, 2) * 720; line(ctx, 0, y, W, y, 'rgba(0,0,0,0.08)', 2); }
    ctx.save(); ctx.globalAlpha = rev; trailPerspective(ctx, t, { n: 34, drift: 0 }); ctx.restore();
    // his bare feet at the bottom of frame
    for (const [x, a] of [[820, -0.1], [1060, 0.1]]) { ctx.save(); ctx.translate(x, H + 30); ctx.rotate(a); limb(ctx, [[0, 200], [0, 40]], 34, '#cfdcef', INK, 3, { pattern: [26, 26], color: '#6f8fc4' }); ellipse(ctx, 0, 20, 44, 26, '#fff', INK, 3); ctx.restore(); }
  } });
add({ name: 'b13_clips', beat: 13, lines: [{ cue: 34, pre: 0.2 }], lead: 0.2, tail: 0.6, transIn: { type: 'cut' }, grade: G.flat,
  desc: 'Push in on three prints: a dog sliding off a sofa; a man taking a bite of a sandwich and giving a thumbs up; a person pointing angrily at the camera.',
  sfx: [{ t: S => S.ph(34, 0), name: 'tinny_dog', gain: -16 }, { t: S => S.ph(34, 1), name: 'tinny_crunch', gain: -16 }, { t: S => S.ph(34, 2), name: 'tinny_rant', gain: -16 }],
  draw(ctx, t, S) {
    const k = t < S.ph(34, 1) - 0.1 ? 0 : t < S.ph(34, 2) - 0.1 ? 1 : 2, st = [0, S.ph(34, 1), S.ph(34, 2)][k], u = t - st;
    ctx.fillStyle = PAL.pavement; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(0,0,0,0.07)'; ctx.lineWidth = 3; for (let i = 0; i < 8; i++) { ctx.beginPath(); ctx.moveTo(i * 300 - 200, 0); ctx.lineTo(i * 300 + 100, H); ctx.stroke(); }
    const z = 1 + u * 0.05;
    ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(z, z); ctx.rotate([-0.05, 0.04, -0.02][k]);
    print(ctx, 0, 0, { w: 420, h: 680, clip: ['dogSofa', 'sandwichMan', 'angryPointer'][k], t: u, glowAmt: 0.9 });
    ctx.restore();
    // neighbouring prints at the frame edges
    print(ctx, 140, 980, { w: 220, h: 340, seed: 40 + k, t, glowAmt: 0.6 }); print(ctx, 1800, 120, { w: 220, h: 340, seed: 50 + k, t, glowAmt: 0.6 });
  } });

// ---------------- Beat 14: he follows it ----------------
add({ name: 'b14_cape', beat: 14, dur: 2.3, transIn: { type: 'cut' }, grade: G.flat,
  desc: 'He pulls the duvet off the bed and wraps it round his shoulders like a cape.',
  sfx: [{ t: 0.3, name: 'duvet_whoosh', gain: -10 }],
  draw(ctx, t) {
    const pull = ease.inOut(clamp((t - 0.2) / 0.9)), wrap = ease.outBack(clamp((t - 1.1) / 0.8));
    streetSide(ctx, { x: 920, y: 760, zoom: 1.9, t }, { t, palette: 'day', seed: 3,
      traffic: c => {
        bedSide(c, 760, 976, { s: 1.05, noDuvet: pull > 0.6, tilt: 0.03 });
        drawFigure(c, C.JONAH, pose({ x: 1030, y: 818, scale: 1.0, facing: -1, lean: -0.05 + pull * 0.1, headTurn: 0.4,
          cape: wrap > 0.3 ? { ...CAPE, flap: 0.8 - wrap * 0.4, len: 120 * clamp(wrap, 0.4, 1) } : null,
          arms: { F: { s: lerp(1.0, 2.6, wrap), e: lerp(0.4, 2.2, wrap) }, B: { s: lerp(0.8, 2.5, wrap), e: lerp(0.3, 2.3, wrap) } }, face: { look: [-0.4, 0.4], blink: blinkAt(t, 41) } }));
        if (pull < 0.95 && pull > 0.05 && wrap < 0.3) { // duvet in his hands
          c.save(); c.globalAlpha = 1; poly(c, [[900, 820 - pull * 40], [1000, 800], [1010, 900], [880, 930 - pull * 20]], CAPE.color, INK, 3); c.restore();
        }
      } });
  } });
add({ name: 'b14_walk', beat: 14, dur: 6.8, transIn: { type: 'cut' }, grade: G.flat,
  desc: 'Side tracking shot, left to right: eyes down on the prints the whole time, hunched like someone looking at a phone. He steps over a fallen bin, walks past a shop window without looking up, and straight through a hedge.',
  music: { cue: 'walk_sparse', at: 0, len: S => S.dur + 10 },
  sfx: [{ t: 0, name: 'bare_steps', gain: -14, dur: 6.8 }, { t: 3.2, name: 'bin_step', gain: -16 }, { t: 6.6, name: 'hedge_rustle', gain: -8 }],
  draw(ctx, t) {
    const speed = 150, x = 200 + t * speed, camX = x + 60;
    shopStreet(ctx, camX, t, { seed: 4 });
    withCamera(ctx, { x: camX, y: H / 2 }, W, H, c => {
      for (let i = 0; i < 40; i++) { const px = 120 + i * 70 + Math.sin(i * 1.7) * 10; print(c, px, 900 + Math.sin(i * 0.9) * 22, { w: 40, h: 64, seed: 60 + i, t, glowAmt: 0.6 }); }
      bin(c, 700, 880, { fallen: true, s: 0.8 });
      const ph = t * speed / 150, wk = M.walk(ph, { hunch: 0.85, stride: 0.38 });
      const hop = x > 620 && x < 760 ? Math.sin(clamp((x - 620) / 140) * Math.PI) * 50 : 0;
      const debris = x > 1260;
      drawFigure(c, C.JONAH, pose({ x, y: 880 - 98 * 1.15 + wk.bob - hop, scale: 1.15, facing: 1, ...wk, lean: 0.3, headTilt: 0.45, headTurn: 0.5, cape: capeFor(t), debris,
        face: { look: [0.5, 1], blink: blinkAt(t, 43) } }));
      hedge(c, 1180, 882, 220, 210, { seed: 7 });
      if (x > 1180 && x < 1420) for (let i = 0; i < 4; i++) { const u = ((t * 2 + i / 4) % 1); ellipse(c, 1300 + i * 20, 700 + u * 180, 9, 4, '#5f9a4a', INK, 1.5, u * 6); }
    });
  } });

// ---------------- Beat 15: he recognises maybe six ----------------
add({ name: 'b15_six', beat: 15, lines: [{ cue: 35, pre: 1.6 }], lead: 0.1, tail: 0.7, transIn: { type: 'cut' }, grade: G.flat,
  desc: 'A fast blur of dozens of prints passing under his feet. Six light up brighter as he passes — a recipe, a rusty knife being restored, a cliff dive. The rest stay dim.',
  sfx: [{ t: 0, name: 'blur_rush', gain: -12 }, { t: 1.0, name: 'ping', gain: -18 }, { t: 1.9, name: 'ping', gain: -18 }, { t: 2.8, name: 'ping', gain: -18 }, { t: 3.6, name: 'ping', gain: -18 }, { t: 4.4, name: 'ping', gain: -18 }, { t: 5.1, name: 'ping', gain: -18 }],
  draw(ctx, t) {
    ctx.fillStyle = PAL.pavement; ctx.fillRect(0, 0, W, H);
    const v = 2200 * (1 - clamp((t - 0.2) / 3) * 0.6), off = t * v;
    const bright = { 3: 'recipe', 8: 'knifeRestore', 13: 'cliffDive', 19: 'recipe', 25: 'knifeRestore', 31: 'cliffDive' };
    for (let i = 0; i < 60; i++) {
      const xx = ((i * 260 - off) % (60 * 260) + 60 * 260) % (60 * 260) - 200;
      const k = Math.floor((off - i * 260 + 60 * 260 * 10) / (60 * 260)) * 60 + i;
      const isB = bright[k % 40];
      print(ctx, xx, 560 + Math.sin(k) * 160, { w: 170, h: 270, clip: isB || 'generic', seed: 100 + k, t, glowAmt: isB ? 1.3 : 0.15, dim: isB ? 0 : 0.75 });
    }
    // motion smear lines
    ctx.globalAlpha = clamp(1 - t / 3) * 0.4; for (let i = 0; i < 12; i++) line(ctx, 0, 100 + i * 80, W, 100 + i * 80, '#ffffff', 2); ctx.globalAlpha = 1;
    // feet passing through the top of frame
    const wk = Math.sin(t * 9);
    for (const s of [-1, 1]) { ctx.save(); ctx.translate(900 + s * 90 + wk * s * 60, -40); limb(ctx, [[0, -100], [0, 120]], 46, '#cfdcef', INK, 3, { pattern: [30, 30], color: '#6f8fc4' }); ellipse(ctx, 18, 140, 54, 30, '#fff', INK, 3); ctx.restore(); }
  } });

// ---------------- Beat 16: the loops ----------------
function cityMap(c, t) {
  c.fillStyle = '#d9d5cb'; c.fillRect(-3000, -3000, 6000, 6000);
  for (let gx = -8; gx <= 8; gx++) for (let gy = -6; gy <= 6; gy++) box(c, gx * 300 - 120, gy * 300 - 120, 240, 240, ['#c8c1b4', '#bdb6a9', '#cfc8bb'][(gx * 7 + gy * 3 + 99) % 3], 8, '#a9a294', 2);
  circle(c, -600, 300, 90, '#9fb7a0', '#a9a294', 2); // the roundabout
}
function loopPath(u) { // tangled loops round the same few blocks; u 0..1
  const a = u * TAU * 7;
  return [-600 + Math.sin(a * 1.0) * 260 + Math.sin(a * 0.37) * 300 + u * 520, 300 + Math.sin(a * 1.3 + 1) * 230 - Math.cos(a * 0.29) * 260 - u * 240];
}
add({ name: 'b16_loops', beat: 16, lines: [{ cue: 36, pre: 0.6 }], lead: 0.3, tail: 1.6, transIn: { type: 'dissolve', dur: 0.5 }, grade: G.flat,
  desc: 'Crane up to a high map view: the glowing trail lights up in tangled loops round the same four blocks, like a toddler\'s drawing. 31 KM TRAVELLED, then a straight dotted line to his flat: 4 KM.',
  sfx: [{ t: 0.2, name: 'whoosh_up', gain: -14 }, { t: S => S.cue(36).end + 0.1, name: 'sad_piano_note', gain: -8 }],
  draw(ctx, t, S) {
    const z = lerp(2.6, 0.62, ease.inOut3(clamp(t / 2.2))), drawU = clamp((t - 0.6) / (S.cue(36).start + S.ph(36, 1) - 0.6));
    const home = [520, -420];
    withCamera(ctx, { x: lerp(-600, -40, ease.inOut(clamp(t / 2.2))), y: lerp(300, -20, ease.inOut(clamp(t / 2.2))), zoom: z }, W, H, c => {
      cityMap(c, t);
      box(c, home[0] - 60, home[1] - 60, 120, 120, '#e6c35c', 10, INK, 3); text(c, 'HOME', home[0], home[1], { size: 30, weight: 800, color: INK });
      c.beginPath(); const N = 900, n = Math.floor(drawU * N);
      for (let i = 0; i <= n; i++) { const [x, y] = loopPath(i / N); i ? c.lineTo(x, y) : c.moveTo(x, y); }
      c.strokeStyle = 'rgba(120,230,250,0.35)'; c.lineWidth = 26; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke();
      c.strokeStyle = PAL.printEdge; c.lineWidth = 9; c.stroke();
      if (n > 0) { const [jx, jy] = loopPath(n / N); drawFigure(c, C.JONAH, pose({ x: jx, y: jy - 30, scale: 0.35, cape: CAPE, ...M.walk(t * 2, { hunch: 0.8 }) })); }
      const dU = clamp((t - (S.cue(36).start + S.cue(36).phrases[1] + 0.3)) / 1.0);
      if (dU > 0) { const [ex, ey] = loopPath(1); c.setLineDash([22, 18]); line(c, ex, ey, lerp(ex, home[0], dU), lerp(ey, home[1], dU), '#d2453b', 8); c.setLineDash([]);
        if (dU > 0.9) { const mx = (ex + home[0]) / 2, my = (ey + home[1]) / 2; box(c, mx - 90, my - 46, 180, 80, '#d2453b', 14, INK, 3); text(c, '4 KM', mx, my - 6, { size: 44, weight: 800, color: '#fff' }); } }
    });
    const km = Math.round(drawU * 31);
    if (drawU > 0) { box(ctx, 60, 60, 520, 110, 'rgba(27,27,31,0.85)', 16, null, 0); text(ctx, `${km} KM TRAVELLED`, 320, 116, { size: 50, weight: 800, color: PAL.printCyan }); }
  } });

// ---------------- Beat 17: the launderette ----------------
function launderette(ctx, t, camX, { night = 0, pile = 1 } = {}) {
  shopStreet(ctx, camX, t, { seed: 9 });
  withCamera(ctx, { x: camX, y: H / 2 }, W, H, c => {
    box(c, 860, 300, 900, 520, '#8fa3b6', 0, INK, 3);
    box(c, 900, 420, 560, 300, '#bcd3e0', 6, INK, 3);
    for (let i = 0; i < 4; i++) { circle(c, 980 + i * 130, 600, 48, '#e9eef2', INK, 3); circle(c, 980 + i * 130, 600, 30, '#5f7d98', INK, 2); }
    box(c, 1520, 480, 180, 340, '#4b5a6a', 4, INK, 3);
    const flick = (Math.floor(t * 7) % 5 === 0 || Math.floor(t * 3.3) % 7 === 3) ? 0.25 : 1;
    box(c, 880, 320, 860, 80, '#2a2d36', 6, INK, 3);
    text(c, 'LAUNDERETTE', 1310, 362, { size: 54, weight: 800, color: `rgba(140,220,255,${flick})`, spacing: 6 });
    if (flick > 0.5) glow(c, 1310, 362, 380, 'rgba(120,200,255,0.5)', 0.6);
    text(c, 'PELL STREET', 640, 420, { size: 26, weight: 800, color: '#fff' }); box(c, 520, 395, 240, 50, null, 6, '#ffffff', 3);
    // drift of prints, stacked deep
    const r = rng(17);
    for (let i = 0; i < 160 * pile; i++) {
      const x = 500 + r() * 1500, y = 900 - Math.pow(r(), 0.6) * 150 * pile - (x > 860 && x < 1700 ? 40 : 0) + r() * 40;
      print(c, x, y, { w: 52, h: 84, seed: 200 + i, t, glowAmt: 0.25, cold: night, dim: 0.2 });
    }
  });
}
add({ name: 'b17_drift', beat: 17, lines: [{ cue: 37, pre: 0.9 }], lead: 0.3, tail: 0.3, transIn: { type: 'cut' }, grade: G.launder,
  desc: 'Ground level. He turns a corner and stops: an old launderette with a flickering sign. Night-blue creeps in though it\'s daytime. The pavement is buried in prints like a snowdrift; he wades in up to his shins.',
  music: { cue: 'drone_cold', at: 0.5, len: S => S.dur + 12 },
  sfx: [{ t: 0.3, name: 'sign_buzz', gain: -20, dur: S => S.dur }, { t: S => S.cue(37).start + 2, name: 'noise_wall', gain: -22, dur: S => S.dur, ramp: true }],
  draw(ctx, t, S) {
    const camX = lerp(900, 1180, ease.inOut(clamp(t / S.dur)));
    launderette(ctx, t, camX, { night: clamp(t / 6) });
    withCamera(ctx, { x: camX, y: H / 2 }, W, H, c => {
      const walk = clamp(t / 2.0), stop = walk >= 1, x = lerp(340, 640, ease.out(walk)) + (t > 4 ? ease.inOut(clamp((t - 4) / 3)) * 220 : 0);
      const wading = t > 4 ? ease.inOut(clamp((t - 4) / 1.5)) : 0;
      const wk = !stop || (t > 4 && t < 7) ? M.walk(t * 0.9, { hunch: 0.4, stride: 0.3 - wading * 0.15 }) : { legs: { F: { h: 0.05, k: 0.03 }, B: { h: -0.05, k: 0.03 } }, arms: { F: { s: 0.15, e: 0.3 }, B: { s: -0.05, e: 0.3 } }, bob: 0, lean: 0.08 };
      drawFigure(c, C.JONAH, pose({ x, y: 880 - 98 * 1.15 + wk.bob + wading * 40, scale: 1.15, facing: 1, ...wk, lean: stop ? 0.0 : 0.2, headTilt: stop ? -0.05 : 0.3, cape: capeFor(t, 0.5), debris: true,
        face: { look: [0.4, stop ? 0 : 0.8], wide: stop && t < 4 ? 0.6 : 0, blink: blinkAt(t, 51) } }));
      // prints in front of his shins
      const r = rng(77); for (let i = 0; i < 26; i++) { const px = x - 140 + r() * 280; print(c, px, 905 - r() * 60, { w: 52, h: 84, seed: 400 + i, t, glowAmt: 0.2, cold: clamp(t / 6), dim: 0.2, alpha: wading }); }
    });
  } });
add({ name: 'b17_dark', beat: 17, lines: [{ cue: 38, pre: 0.2 }], lead: 0.2, tail: 0.5, transIn: { type: 'cut' }, grade: G.cold,
  desc: 'Close-ups of prints, darker and colder: grey floodwater rising past a car, smoke over a skyline, a medical scan.',
  sfx: [{ t: 0, name: 'noise_wall', gain: -16, dur: S => S.dur }],
  draw(ctx, t, S) {
    const third = S.cue(38).dur / 3, st = S.cue(38).start, k = clamp(Math.floor((t - st + 0.15) / third), 0, 2);
    ctx.fillStyle = '#1a2233'; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 14; i++) print(ctx, 120 + (i % 7) * 280, 200 + Math.floor(i / 7) * 700, { w: 160, h: 250, seed: 500 + i, t, glowAmt: 0.15, cold: 1, dim: 0.6 });
    const z = 1 + (t - st - k * third) * 0.06;
    ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(z, z); print(ctx, 0, 0, { w: 440, h: 700, clip: ['flood', 'smoke', 'scan'][k], t, cold: 0.25, glowAmt: 0.6 }); ctx.restore();
  } });

// ---------------- Beat 18: keeping watch ----------------
add({ name: 'b18_still', beat: 18, lines: [{ cue: 39, pre: 0.8 }], lead: 0.3, tail: 1.8, transIn: { type: 'cut' }, grade: G.cold,
  desc: 'He stands still in the pile, duvet round him. People pass behind and give him a wide berth. Slow push in on his face, eyes glassy. The noise drops out on "So he\'d kept scrolling."',
  sfx: [{ t: 0, name: 'noise_wall', gain: -14, dur: S => S.ph(39, 2) + 0.02, cutAtEnd: true }, { t: 0.5, name: 'passers_steps', gain: -20, dur: 4 }],
  draw(ctx, t, S) {
    const pz = lerp(1.0, 2.6, ease.inOut(clamp(t / S.dur)));
    launderette(ctx, t, 1180, { night: 1, pile: 1.1 });
    withCamera(ctx, { x: lerp(1180, 860, ease.inOut(clamp(t / S.dur))), y: lerp(H / 2, 690, ease.inOut(clamp(t / S.dur))), zoom: pz }, W, H, c => {
      // passers-by behind, curving away from him
      for (let k = 0; k < 2; k++) { const u = clamp((t - 0.4 - k * 1.8) / 3.4); if (u > 0 && u < 1) { const px = lerp(1500, 200, u), arc = Math.sin(u * Math.PI) * -40; drawFigure(c, C.EXTRA(['#7a6a9a', '#4f8f6a'][k]), pose({ x: px, y: 700 + arc, scale: 0.85, facing: -1, ...M.walk(u * 6), headTurn: u > 0.35 && u < 0.6 ? 0.9 : 0.3, face: { look: [-1, 0] } })); } }
      const glassy = clamp((t - 2) / 3);
      drawFigure(c, C.JONAH, pose({ x: 860, y: 920 - 98 * 1.15, scale: 1.15, facing: 1, headTurn: 0.15, lean: 0.02, headTilt: 0.05 + wobble(t, 0.3, 5) * 0.03, cape: { ...CAPE, flap: 0.1 }, debris: true,
        arms: { F: { s: 0.5, e: 1.6 }, B: { s: 0.4, e: 1.6 } }, legs: { F: { h: 0.04, k: 0.02 }, B: { h: -0.04, k: 0.02 } },
        face: { look: [0.2, 0.6], worry: 0.5 + glassy * 0.4, blink: blinkAt(t, 61, 4), squint: glassy * 0.15 } }));
      if (glassy > 0) for (const s of [-1, 1]) circle(c, 860 + 10 + s * 11, 920 - 98 * 1.15 - 115 * 1.15 - 2, 2.2, `rgba(220,240,255,${glassy})`, null, 0);
      const r = rng(78); for (let i = 0; i < 30; i++) print(c, 860 - 160 + r() * 320, 935 - r() * 50, { w: 52, h: 84, seed: 450 + i, t, glowAmt: 0.2, cold: 1, dim: 0.2 });
    });
  } });

// ---------------- Beat 19: the banner ----------------
add({ name: 'b19_kneel', beat: 19, lines: [{ cue: 40, pre: 1.2 }], lead: 0.2, tail: 0.2, transIn: { type: 'cut' }, grade: G.cold,
  desc: 'His eyes catch one print that isn\'t moving. He kneels and brushes the others aside with his hand.',
  sfx: [{ t: 1.2, name: 'kneel', gain: -16 }, { t: 2.2, name: 'brush_prints', gain: -12 }, { t: 3.0, name: 'brush_prints', gain: -12 }],
  draw(ctx, t, S) {
    const kneel = ease.inOut(clamp((t - 0.9) / 0.8)), brush = Math.sin(clamp((t - 2) / 1.8) * Math.PI * 3);
    launderette(ctx, t, 1000, { night: 1, pile: 1.1 });
    withCamera(ctx, { x: 900, y: 760, zoom: 2.4 }, W, H, c => {
      drawFigure(c, C.JONAH, pose({ x: 860, y: 920 - 98 * 1.15 + kneel * 52, scale: 1.15, facing: 1, headTurn: 0.4, lean: kneel * 0.45, headTilt: 0.3, cape: { ...CAPE, flap: 0.1, len: 120 - kneel * 50 }, debris: true,
        legs: { F: { h: lerp(0.04, 1.4, kneel), k: lerp(0.02, 1.5, kneel) }, B: { h: lerp(-0.04, -0.2, kneel), k: lerp(0.02, 1.6, kneel) } },
        arms: { F: { s: lerp(0.5, 1.1 + brush * 0.4, kneel), e: 0.3 }, B: { s: 0.3, e: 1.2 } }, face: { look: [0.6, 1], wide: 0.2, blink: blinkAt(t, 71) } }));
      const r = rng(79); for (let i = 0; i < 26; i++) { const sx = 960 - 170 + r() * 340, push = clamp((t - 2) / 2) * Math.sign(sx - 960) * 60; print(c, sx + push, 930 - r() * 40, { w: 52, h: 84, seed: 470 + i, t, glowAmt: 0.25, cold: 1, dim: 0.2 }); }
      print(c, 960, 925, { w: 56, h: 90, clip: 'banner', still: true, glowAmt: 0.3, cold: 0.5 });
    });
  } });
add({ name: 'b19_banner', beat: 19, lines: [{ cue: 41, pre: 0.2 }, { cue: 42, pre: 0.4 }], lead: 0.3, tail: 0.9, transIn: { type: 'cut' }, grade: { tint: '#3b4c6b', tintAmt: 0.2, sat: 0.8, vignette: 0.55 },
  desc: 'Close-up: a plain grey notification banner. Mum: you awake?  1:12 AM.',
  draw(ctx, t, S) {
    ctx.fillStyle = '#20232b'; ctx.fillRect(0, 0, W, H);
    const z = 1 + t * 0.012;
    ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(z, z);
    glow(ctx, 0, 0, 900, 'rgba(160,190,230,0.25)', 1);
    box(ctx, -760, -170, 1520, 340, '#d6d8de', 40, INK, 4);
    box(ctx, -700, -110, 120, 120, '#7d8a9c', 24, INK, 3); text(ctx, 'M', -640, -50, { size: 64, weight: 800, color: '#fff' });
    text(ctx, 'Mum', -540, -62, { size: 70, weight: 800, color: '#1b1d24', align: 'left' });
    text(ctx, '1:12 AM', 700, -62, { size: 52, weight: 600, color: '#5a5e68', align: 'right', alpha: clamp((t - S.ph(41, 1) + 0.3) / 0.3) });
    text(ctx, 'you awake?', -540, 50, { size: 64, weight: 500, color: '#2a2d36', align: 'left', alpha: clamp((t - S.cue(42).start + 0.2) / 0.3) });
    ctx.restore();
  } });

// ---------------- Beat 20: the memory ----------------
function nightBedroom(ctx, t, { who = 'jonah', glowAmt = 1, x0 = 0 } = {}) {
  ctx.fillStyle = who === 'jonah' ? '#141b2e' : '#1a1a2e'; ctx.fillRect(x0, 0, W, H);
  windowFrame(ctx, x0 + (who === 'jonah' ? 1320 : 260), 160, 300, 260, { sky: '#0f1630', draw: (c, x, y) => { for (let i = 0; i < 12; i++) circle(c, x + (i * 73) % 300, y + (i * 41) % 260, 2, '#cfd8ff', null, 0); } });
}
function bedAtNight(ctx, t, st, x, y, s, { lit = 1, mumHair = false, face = {}, thumb = 0, screen = null } = {}) {
  let J = null;
  bedSide(ctx, x, y, { s, duvet: '#2c3657', duvetPattern: '#3b4770', frame: '#3a2e2a', sleeper: c => {
    J = drawFigure(c, st, pose({ x: -110, y: -96, rot: -Math.PI / 2 + 0.25, facing: 1, hideLegs: true, headTurn: 0.1, face, arms: { F: { s: 1.9, e: 1.3 }, B: { s: 0.3, e: 0.8 } },
      light: { color: 'rgba(120,170,255,1)', alpha: 0.9 * lit, dx: 0.6, dy: -0.2, mode: 'multiply' },
      hold: { F: (c2, h) => phone(c2, h[0] + 6, h[1] - 6, { w: 22, h: 44, a: 1.3, screen, lit }) } }));
  } });
  glow(ctx, x - 40 * s, y - 150 * s, 340 * s, 'rgba(110,160,255,0.6)', lit);
  return J;
}
add({ name: 'b20_memory', beat: 20, lines: [{ cue: 43, pre: 0.4 }, { cue: 44, pre: 0.35 }], lead: 0.4, tail: 0.4, transIn: { type: 'flash', dur: 0.5 }, grade: G.memory,
  desc: 'Flashback in cold phone-blue: last night, Jonah in bed, face lit by the screen. The banner drops in from the top; his thumb flicks it away without slowing.',
  sfx: [{ t: 0, name: 'memory_flash', gain: -12 }, { t: S => S.cue(43).start + 0.2, name: 'notif_soft', gain: -16 }, { t: S => S.ph(44, 1) + 0.2, name: 'flick', gain: -14 }],
  draw(ctx, t, S) {
    nightBedroom(ctx, t);
    const bannerIn = clamp((t - S.cue(43).start) / 0.4), flick = clamp((t - S.ph(44, 1) - 0.1) / 0.25);
    withCamera(ctx, { x: 820, y: 620, zoom: 1.9 + t * 0.02 }, W, H, c => bedAtNight(c, t, C.JONAH, 760, 820, 1.1, { face: { look: [1, -0.6], blink: blinkAt(t, 81, 5) } }));
    // inset: his screen
    ctx.save(); ctx.translate(1480, 560); ctx.rotate(0.04);
    phone(ctx, 0, 0, { w: 330, h: 660, screen: SCREENS.banner(ease.outBack(bannerIn), { flick, under: (c2, w, h) => SCREENS.feed(t, { scroll: 3 + t * 0.1 })(c2, w, h) }) });
    ctx.restore();
  } });
add({ name: 'b20_cat', beat: 20, lines: [{ cue: 45, pre: 0.3 }], lead: 0.1, tail: 0.5, transIn: { type: 'cut' }, grade: G.memory,
  desc: 'The cat video starts. He smiles at it.',
  sfx: [{ t: S => S.cue(45).start + 0.6, name: 'tinny_meow', gain: -18 }],
  draw(ctx, t, S) {
    nightBedroom(ctx, t);
    const sm = clamp((t - S.cue(45).start - 0.6) / 0.5);
    withCamera(ctx, { x: 700, y: 640, zoom: 3.1 }, W, H, c => bedAtNight(c, t, C.JONAH, 760, 820, 1.1, { face: { look: [1, -0.6], smile: 0.1 + sm * 0.7, blink: blinkAt(t, 82, 4) }, screen: SCREENS.video('catBox', t) }));
    ctx.save(); ctx.translate(1520, 560); phone(ctx, 0, 0, { w: 300, h: 600, screen: SCREENS.video('catBox', t) }); ctx.restore();
  } });
add({ name: 'b20_catprint', beat: 20, lines: [{ cue: 46, pre: 0.5 }], lead: 0.2, tail: 1.3, transIn: { type: 'flash', dur: 0.35 }, grade: G.cold,
  desc: 'Back on the pavement: the next print, one step on — the cat in the cardboard box, blinking. A cheerful tinny meow. Hold one uncomfortable second.',
  sfx: [{ t: 0.6, name: 'tinny_meow', gain: -14 }],
  draw(ctx, t) {
    ctx.fillStyle = '#26324a'; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 10; i++) print(ctx, 140 + (i % 5) * 410, 180 + Math.floor(i / 5) * 760, { w: 150, h: 240, seed: 600 + i, t, glowAmt: 0.12, cold: 1, dim: 0.6 });
    print(ctx, W / 2, H / 2, { w: 430, h: 690, clip: 'catBox', t, glowAmt: 0.9 });
  } });
add({ name: 'b20_split', beat: 20, lines: [{ cue: 47, pre: 0.6 }], lead: 0.3, tail: 2.2, transIn: { type: 'flash', dur: 0.4 }, grade: G.memory,
  desc: 'Split screen: Jonah in bed, phone glow; Mum in her bed across the city, phone glow on her face. Both clocks read 1:12. Then a wide of the dark city: two tiny lights. Pull out until they\'re two dots. Silence, a faint clock tick.',
  music: { cue: 'silence', at: 0 }, ambience: 'none',
  sfx: [{ t: 0.2, name: 'clock_tick', gain: -20, dur: S => S.dur - 0.3 }],
  draw(ctx, t, S) {
    const wideT = S.cue(47).start + S.ph(47, 3) - S.cue(47).start - 0.2, wu = ease.inOut(clamp((t - wideT) / 1.2)), pull = ease.inOut(clamp((t - wideT - 0.6) / (S.dur - wideT - 0.6)));
    if (wu < 1) {
      ctx.save(); ctx.globalAlpha = 1 - wu;
      const Z = 1.7;
      clipRect(ctx, 0, 0, W / 2 - 5, H, () => { nightBedroom(ctx, t); withCamera(ctx, { x: 700 + 480 / Z, y: 700, zoom: Z }, W, H, c => { bedAtNight(c, t, C.JONAH, 760, 820, 1.1, { face: { look: [1, -0.6], blink: blinkAt(t, 83, 5) }, screen: SCREENS.feed(t, { scroll: 4 }) }); flipClock(c, 470, 760, '1:12', { s: 0.42 }); }); });
      clipRect(ctx, W / 2 + 5, 0, W / 2, H, () => { nightBedroom(ctx, t, { who: 'mum' }); withCamera(ctx, { x: 820 - 480 / Z, y: 700, zoom: Z }, W, H, c => { c.save(); c.translate(1520, 0); c.scale(-1, 1); bedAtNight(c, t, C.MUM, 760, 820, 1.05, { face: { look: [1, -0.6], blink: blinkAt(t, 84, 6) }, screen: SCREENS.video('photoGrad', t) }); c.restore(); flipClock(c, 1050, 760, '1:12', { s: 0.42 }); }); });
      box(ctx, W / 2 - 5, 0, 10, H, '#0b0e18', 0, null, 0);
      ctx.restore();
    }
    if (wu > 0) {
      ctx.save(); ctx.globalAlpha = wu;
      ctx.fillStyle = '#0a0e1c'; ctx.fillRect(0, 0, W, H);
      withCamera(ctx, { x: 960, y: 560, zoom: lerp(1.6, 0.55, pull) }, W, H, c => {
        buildings(c, -1600, 3500, 820, { seed: 91, colors: ['#121a2e', '#16203a', '#101727'], window: '#141c30', lit: 0.0, hMin: 160, hMax: 520, outline: false, roofs: false });
        for (const [x, y] of [[620, 600], [1380, 520]]) { glow(c, x, y, 120, 'rgba(120,170,255,0.9)', 1); circle(c, x, y, 6, '#cfe0ff', null, 0); }
      });
      ctx.restore();
    }
  } });

module.exports = SHOTS;
