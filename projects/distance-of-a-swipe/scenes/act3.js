'use strict';
// ACT 3 — beats 21–31: her house, the photographs, the bus stop, the night kitchen, the morning.
const E = require('../../../engine/render');
const { INK, box, circle, ellipse, poly, line, rrect, shape, text, glow, vgrad, withCamera, parallax, limb, clipRect } = E.draw;
const { clamp, lerp, ease, tween, wobble, blinkAt, TAU, rng } = E.math;
const { buildings, tree, hedge, lampPost, carSide } = E.street;
const { bedSide, phone, mug, kettle, table, chair, pendant, flipClock, wallClock, windowFrame, door } = E.home;
const { pose, drawFigure } = E.rig;
const M = E.motion;
const { PAL, CLIPS, print, SCREENS } = require('./art');
const C = require('./characters');
const { W, H } = require('./sets');

const G = {
  day: { tint: '#fff0d8', tintAmt: 0.08, sat: 0.96, vignette: 0.3 },
  dayWarm: { tint: '#ffd9a8', tintAmt: 0.12, sat: 0.95, vignette: 0.34 },
  photos: { tint: '#ffd9a8', tintAmt: 0.1, sat: 0.9, vignette: 0.5 },
  nightWarm: { tint: '#ff9a4a', tintAmt: 0.14, sat: 0.92, vignette: 0.55 },
  kitchen: { tint: '#ff9a4a', tintAmt: 0.2, sat: 0.96, vignette: 0.6 },
  morning: { tint: '#ffe7c4', tintAmt: 0.12, sat: 0.95, vignette: 0.32, lift: 0.03 },
};
const CAPE = { color: '#e8eef8', len: 120, flap: 0.3 };

const SHOTS = [];
const add = s => SHOTS.push(s);

// ---------------- Beat 21: left or right ----------------
add({ name: 'b21_signpost', beat: 21, lines: [{ cue: 48, pre: 1.6 }], lead: 0.3, tail: 1.8, transIn: { type: 'flash', dur: 0.45 }, grade: G.day,
  desc: 'Back to day. A street corner with a signpost: one arm points left to his street, the other right to hers. He looks left, looks right, turns right and starts jogging, the duvet flapping.',
  music: { cue: 'warm_melody', at: S => S.cue(48).start - 0.2, len: S => S.dur + 30 },
  sfx: [{ t: S => S.cue(48).end + 0.2, name: 'jog_steps', gain: -14, dur: 1.8 }],
  draw(ctx, t, S) {
    vgrad(ctx, 0, 0, W, H, [[0, '#a9cbe3'], [0.6, '#eef3f4']]);
    buildings(ctx, -100, 2000, 640, { seed: 31, colors: ['#e0d6c8', '#d3c8b8', '#c9d3d6'], hMin: 200, hMax: 360, window: '#eef3f6' });
    ctx.fillStyle = '#d6d2c8'; ctx.fillRect(0, 640, W, 440); line(ctx, 0, 640, W, 640, INK, 3);
    ctx.fillStyle = PAL.road; ctx.fillRect(0, 900, W, 200);
    // signpost
    box(ctx, 950, 260, 20, 520, '#5a5d66', 4, INK, 3);
    poly(ctx, [[960, 300], [600, 300], [560, 345], [600, 390], [960, 390]], '#ffffff', INK, 3); text(ctx, 'HOME  4 KM', 770, 346, { size: 40, weight: 800, color: INK });
    poly(ctx, [[960, 420], [1330, 420], [1370, 465], [1330, 510], [960, 510]], '#ffffff', INK, 3); text(ctx, 'MUM  1 KM', 1150, 466, { size: 40, weight: 800, color: INK });
    const st = S.cue(48).start, look = t < st - 1.0 ? [-1, 0] : t < st ? [1, 0] : [1, 0];
    const turnT = S.cue(48).end, go = clamp((t - turnT) / 2.0), x = 960 + ease.in(go) * 1100;
    const facing = t < turnT - 0.1 ? (t < st - 1.0 ? -1 : 1) : 1;
    const wk = go > 0 ? M.jog(t * 1.6) : { legs: { F: { h: 0.06, k: 0.02 }, B: { h: -0.06, k: 0.02 } }, arms: { F: { s: 0.4, e: 1.4 }, B: { s: 0.3, e: 1.5 } }, bob: 0, lean: 0.02 };
    drawFigure(ctx, C.JONAH, pose({ x: x - 60, y: 820 - 98 * 1.3 + wk.bob, scale: 1.3, facing, headTurn: 0.6, ...wk, cape: { ...CAPE, flap: go > 0 ? 1 + Math.sin(t * 9) * 0.3 : 0.15 }, debris: true,
      face: { look, blink: blinkAt(t, 91), worry: go > 0 ? 0.2 : 0.4 } }));
  } });

// ---------------- Beat 22: Mum's house ----------------
function terrace(ctx, t, { open = 1 } = {}) {
  vgrad(ctx, 0, 0, W, H, [[0, '#a9cbe3'], [0.6, '#eef3f4']]);
  for (let i = -1; i < 3; i++) {
    const x = 120 + i * 700, col = ['#c98f74', '#b7826a', '#c98f74', '#d2a083'][i + 1];
    box(ctx, x, 150, 690, 700, col, 0, INK, 3);
    ctx.strokeStyle = 'rgba(0,0,0,0.08)'; ctx.lineWidth = 2; for (let y = 170; y < 850; y += 28) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 690, y); ctx.stroke(); }
    windowFrame(ctx, x + 80, 230, 220, 200, { sky: '#cfe2ec' }); windowFrame(ctx, x + 400, 230, 220, 200, { sky: '#cfe2ec' });
    windowFrame(ctx, x + 400, 540, 220, 200, { sky: '#cfe2ec' });
    if (i !== 0) door(ctx, x + 110, 850, { color: ['#3d6e4a', '', '#7a3b4a', '#2f3b55'][i + 1] || '#555', open: 0 });
  }
  poly(ctx, [[0, 150], [W, 150], [W, 90], [0, 90]], '#6b5a54', INK, 3);
  door(ctx, 930, 850, { color: '#3a6fb0', open });
  ctx.fillStyle = '#d6d2c8'; ctx.fillRect(0, 850, W, 230); line(ctx, 0, 850, W, 850, INK, 3);
  box(ctx, 950, 850, 140, 230, '#c8b9a2', 0, INK, 2); // garden path
  hedge(ctx, 0, 1000, 900, 90, { seed: 4 }); hedge(ctx, 1110, 1000, 900, 90, { seed: 5 });
}
add({ name: 'b22_door', beat: 22, dur: 2.8, transIn: { type: 'cut' }, grade: G.day,
  desc: 'He arrives at a small terraced house with a blue door. The door is wide open. He leans in.',
  sfx: [{ t: 0, name: 'jog_steps', gain: -14, dur: 1.4 }, { t: 1.8, name: 'door_creak', gain: -18 }],
  draw(ctx, t) {
    terrace(ctx, t);
    const arrive = ease.out(clamp(t / 1.4)), lean = ease.inOut(clamp((t - 1.8) / 0.8));
    const wk = arrive < 1 ? M.jog(t * 1.6) : { legs: { F: { h: 0.1, k: 0.05 }, B: { h: -0.12, k: 0.04 } }, arms: { F: { s: 1.2 * lean, e: 0.5 }, B: { s: 0.2, e: 0.4 } }, bob: 0, lean: 0.05 };
    drawFigure(ctx, C.JONAH, pose({ x: lerp(260, 900, arrive), y: 1000 - 98 * 1.25 + wk.bob, scale: 1.25, facing: 1, ...wk, lean: wk.lean + lean * 0.5, headTurn: 0.6, cape: { ...CAPE, flap: arrive < 1 ? 1 : 0.2 }, debris: true, face: { look: [1, 0], blink: blinkAt(t, 92) } }));
  } });
add({ name: 'b22_gone', beat: 22, lines: [{ cue: 49, pre: 0.4 }], lead: 0.2, tail: 0.6, transIn: { type: 'cut' }, grade: G.day,
  desc: 'Through the hall into the bedroom: bare floor where the bed should be, carpet marks from its legs. Outside, very faint prints lead down the garden path; he crouches and cups his hands round one to shade it from the sun.',
  sfx: [{ t: S => S.ph(49, 1) - 0.1, name: 'outdoor_birds', gain: -22, dur: 4 }],
  draw(ctx, t, S) {
    const out = S.ph(49, 1) - 0.2;
    if (t < out) {
      ctx.fillStyle = '#e9dccb'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#b8a08a'; ctx.fillRect(0, 640, W, 440); line(ctx, 0, 640, W, 640, INK, 3);
      windowFrame(ctx, 760, 170, 400, 300, { sky: '#cfe2ec', draw: (c, x, y) => tree(c, x + 300, y + 400, { s: 0.8 }) });
      ctx.fillStyle = 'rgba(255,240,200,0.25)'; poly(ctx, [[760, 470], [1160, 470], [1300, 1080], [600, 1080]], 'rgba(255,240,200,0.28)', null, 0);
      for (const [x, y] of [[640, 900], [1280, 900], [700, 1010], [1220, 1010]]) ellipse(ctx, x, y, 22, 10, '#9c846f', null, 0);
      box(ctx, 600, 720, 720, 320, null, 8, 'rgba(120,100,80,0.35)', 3);
      box(ctx, 1500, 520, 200, 300, '#c7b199', 6, INK, 3); // wardrobe edge
      drawFigure(ctx, C.JONAH, pose({ x: 220, y: 900 - 98 * 1.3, scale: 1.3, facing: 1, lean: 0.25, headTurn: 0.7, cape: CAPE, debris: true, face: { look: [1, 0.5], worry: 0.7, wide: 0.3 } }));
    } else {
      const u = t - out, crouch = ease.inOut(clamp((u - 0.8) / 0.8));
      terrace(ctx, t);
      ctx.save(); ctx.globalAlpha = 0.5; for (let i = 0; i < 6; i++) print(ctx, 1020 + Math.sin(i) * 18, 880 + i * 34, { w: 40, h: 26, seed: 700 + i, clip: ['photoGrad', 'photoBeach', 'photoWedding'][i % 3], glowAmt: 0.15, still: true }); ctx.restore();
      drawFigure(ctx, C.JONAH, pose({ x: 1180, y: 960 - 98 * 1.25 + crouch * 70, scale: 1.25, facing: -1, headTurn: 0.6, lean: crouch * 0.6, headTilt: 0.3 + crouch * 0.2, cape: { ...CAPE, len: 120 - crouch * 60 }, debris: true,
        legs: { F: { h: lerp(0.05, 1.5, crouch), k: lerp(0.02, 2.2, crouch) }, B: { h: lerp(-0.05, 1.1, crouch), k: lerp(0.02, 2.3, crouch) } },
        arms: { F: { s: lerp(0.2, 1.3, crouch), e: 0.3 }, B: { s: lerp(0.1, 1.1, crouch), e: 0.6 } }, face: { look: [-0.4, 1], blink: blinkAt(t, 93) } }));
    }
  } });

// ---------------- Beat 23: her prints ----------------
add({ name: 'b23_photos', beat: 23, lines: [{ cue: 50, pre: 0.5 }, { cue: 51, pre: 0.6 }], lead: 0.3, tail: 0.2, transIn: { type: 'cut' }, grade: G.photos,
  desc: 'Inside his cupped hands: the print shows a photo of Jonah in a graduation cap. Next: Jonah on a beach squinting at the sun. Next: a blurry wedding photo, mid-blink. Next: the graduation photo again.',
  music: { cue: 'warm_melody_soft' },
  sfx: [{ t: S => S.ph(51, 1), name: 'soft_step', gain: -22 }, { t: S => S.ph(51, 2), name: 'soft_step', gain: -22 }, { t: S => S.ph(51, 4), name: 'soft_step', gain: -22 }],
  draw(ctx, t, S) {
    const seq = [0, S.ph(51, 1) - 0.1, S.ph(51, 2) - 0.1, S.ph(51, 4) - 0.1], clips = ['photoGrad', 'photoBeach', 'photoWedding', 'photoGrad'];
    let k = 0; for (let i = 0; i < 4; i++) if (t >= seq[i]) k = i;
    ctx.fillStyle = '#3a2f28'; ctx.fillRect(0, 0, W, H);
    // cupped hands (shadow) around the print
    glow(ctx, W / 2, H / 2, 600, 'rgba(255,220,170,0.35)', 1);
    const slide = clamp((t - seq[k]) / 0.35);
    ctx.save(); ctx.translate(W / 2 + (1 - ease.out(slide)) * 120 * (k ? 1 : 0), H / 2);
    print(ctx, 0, 0, { w: 470, h: 720, clip: clips[k], still: true, glowAmt: 0.6 });
    ctx.restore();
    for (const s of [-1, 1]) { ctx.save(); ctx.translate(W / 2 + s * 470, H / 2 + 60); ctx.scale(s, 1); limb(ctx, [[160, 460], [40, 160], [-20, -260]], 150, '#f4f4f6', INK, 5); ctx.restore(); }
  } });
add({ name: 'b23_face', beat: 23, dur: 3.0, transIn: { type: 'cut' }, grade: G.photos,
  desc: 'His face, lit from below by the soft light of the prints. His expression slowly collapses. Hold. No music.',
  music: { cue: 'silence', at: 0 },
  draw(ctx, t) {
    ctx.fillStyle = '#2f2722'; ctx.fillRect(0, 0, W, H);
    const col = ease.inOut(clamp((t - 0.3) / 2.0));
    drawFigure(ctx, C.JONAH, pose({ x: 960, y: 1150 + 113 * 4.6 - 330, scale: 4.6, hideLegs: true, headTurn: 0.1, lean: 0.05, headTilt: 0.12, debris: true, cape: CAPE,
      face: { look: [0, 1], worry: col, brow: -col * 0.3, smile: -col * 0.6, blink: blinkAt(t, 94, 6), squint: col * 0.3 },
      light: { color: 'rgba(255,214,150,1)', alpha: 0.65, dx: 0, dy: 1.2, mode: 'screen' },
      arms: { F: { s: 0.9, e: 1.2 }, B: { s: 0.8, e: 1.3 } } }));
    glow(ctx, 960, 1080, 600, 'rgba(255,214,150,0.5)', 1);
  } });

// ---------------- Beat 24: the bus stop ----------------
add({ name: 'b24_stop', beat: 24, lines: [{ cue: 52, pre: 1.0 }], lead: 0.3, tail: 0.7, transIn: { type: 'cut' }, grade: G.dayWarm,
  desc: 'He follows her short trail down the road. The last print sits at a bus stop sign: 14. Under the number, a small label: towards his side of town.',
  music: { cue: 'warm_melody_return', at: 0.3, len: S => S.dur + 10 },
  sfx: [{ t: 0, name: 'bare_steps', gain: -16, dur: 2.2 }],
  draw(ctx, t, S) {
    vgrad(ctx, 0, 0, W, H, [[0, '#a9cbe3'], [0.6, '#eef3f4']]);
    buildings(ctx, -100, 2000, 600, { seed: 41, colors: ['#e0d6c8', '#d3c8b8', '#c9d3d6'], hMin: 160, hMax: 300, window: '#eef3f6' });
    ctx.fillStyle = '#d6d2c8'; ctx.fillRect(0, 600, W, 480); line(ctx, 0, 600, W, 600, INK, 3);
    const camz = 1 + ease.inOut(clamp((t - S.cue(52).start) / 2.5)) * 0.5;
    withCamera(ctx, { x: lerp(900, 1360, ease.inOut(clamp((t - S.cue(52).start) / 2.5))), y: lerp(540, 470, ease.inOut(clamp((t - S.cue(52).start) / 2.5))), zoom: camz }, W, H, c => {
      for (let i = 0; i < 8; i++) print(c, 300 + i * 140, 900 - i * 8, { w: 40, h: 26, seed: 720 + i, clip: ['photoGrad', 'photoBeach', 'photoWedding'][i % 3], glowAmt: 0.3, still: true, alpha: 0.7 });
      box(c, 1395, 260, 14, 650, '#5a5d66', 4, INK, 3);
      circle(c, 1402, 250, 70, '#d2453b', INK, 3); circle(c, 1402, 250, 54, '#ffffff', INK, 2);
      text(c, '14', 1402, 252, { size: 64, weight: 800, color: '#d2453b' });
      box(c, 1310, 340, 184, 50, '#ffffff', 6, INK, 2.5); text(c, 'towards CARVER RD', 1402, 366, { size: 20, weight: 700, color: INK });
      print(c, 1402, 900, { w: 40, h: 26, seed: 730, clip: 'photoGrad', glowAmt: 0.5, still: true });
      const walk = clamp(t / 2.4), x = lerp(200, 1180, ease.out(walk));
      const wk = walk < 1 ? M.walk(t * 1.2, { hunch: 0.5 }) : { legs: { F: { h: 0.05, k: 0.02 }, B: { h: -0.05, k: 0.02 } }, arms: { F: { s: 0.2, e: 0.4 }, B: { s: -0.1, e: 0.4 } }, bob: 0, lean: 0.05 };
      drawFigure(c, C.JONAH, pose({ x, y: 900 - 98 * 1.2 + wk.bob, scale: 1.2, facing: 1, ...wk, lean: walk < 1 ? 0.3 : 0.0, headTilt: walk < 1 ? 0.4 : -0.15, headTurn: 0.5, cape: CAPE, debris: true, face: { look: [1, walk < 1 ? 1 : -0.6], blink: blinkAt(t, 95) } }));
    });
  } });

// ---------------- Beat 25: finding her ----------------
function shelter(c, t, { mum = {}, jonah = null, teaSteam = 1, stranger = 0 } = {}) {
  vgrad(c, -500, -200, 2900, 1400, [[0, '#a9cbe3'], [0.55, '#eef3f4']]);
  buildings(c, -500, 2600, 560, { seed: 51, colors: ['#e0d6c8', '#d3c8b8', '#c9d3d6'], hMin: 160, hMax: 300, window: '#eef3f6' });
  c.fillStyle = '#d6d2c8'; c.fillRect(-500, 560, 3200, 700); line(c, -500, 560, 2700, 560, INK, 3);
  // shelter: back glass, roof, posts
  box(c, 500, 300, 1000, 560, 'rgba(200,225,235,0.55)', 0, INK, 3);
  box(c, 470, 270, 1060, 40, '#4b4f5a', 6, INK, 3);
  for (const x of [500, 1490]) box(c, x - 10, 300, 20, 600, '#4b4f5a', 3, INK, 2.5);
  box(c, 1280, 420, 190, 230, '#f6f3ea', 6, INK, 2.5); text(c, 'TIMETABLE', 1375, 445, { size: 18, weight: 800, color: INK });
  for (let i = 0; i < 6; i++) line(c, 1300, 480 + i * 26, 1450, 480 + i * 26, '#9aa0aa', 3);
  box(c, 1270, 650, 210, 18, '#4b4f5a', 3, INK, 2); // ledge
  mug(c, 1380, 650, { s: 0.55, color: '#efe7d6', steam: teaSteam, t, tea: 1 });
  // Mum's bed jammed under the shelter
  bedSide(c, 900, 900, { s: 1.2, duvet: '#f1e6c8', duvetPattern: '#e0cf9f', frame: '#7d5a44',
    sleeper: cc => drawFigure(cc, mum.glassesOn === false ? C.MUM : C.MUM_READING, pose({ x: -96, y: -70, facing: 1, hideLegs: true, lean: -0.06, headTurn: 0.35, glassesOn: mum.glassesOn !== false, wrongButtons: true, ...mum,
      hold: { F: (c2, h) => { box(c2, h[0] - 6, h[1] - 30, 60, 40, '#f4f1e8', 2, INK, 1.5); for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) box(c2, h[0] + j * 12, h[1] - 26 + i * 11, 10, 9, (i + j) % 3 ? '#fff' : '#333', 0, INK, 0.6); }, B: mum.pen ? (c2, h) => line(c2, h[0], h[1], h[0] + 10, h[1] - 18 + Math.sin(t * 12) * 3, '#2f6fe0', 3) : null } })) });
  if (stranger > 0 && stranger < 1) drawFigure(c, C.EXTRA('#6b8f9a'), pose({ x: lerp(1500, 2300, stranger), y: 880 - 98, facing: 1, ...M.walk(stranger * 5), face: { smile: 0.4 } }));
  if (jonah) drawFigure(c, C.JONAH, pose({ cape: CAPE, debris: true, ...jonah }));
}
add({ name: 'b25_reveal', beat: 25, lines: [{ cue: 53, pre: 0.6 }], lead: 0.3, tail: 0.2, transIn: { type: 'cut' }, grade: G.dayWarm,
  desc: 'Reveal: Mum\'s bed jammed under the bus shelter. She sits up in her cardigan, glasses on, newspaper on her knees, pen tapping the crossword. A paper cup of tea steams on the timetable ledge. A stranger walks away.',
  sfx: [{ t: 0.5, name: 'pen_tap', gain: -18, dur: 4 }, { t: 0, name: 'street_day', gain: -24, dur: S => S.dur }],
  draw(ctx, t, S) {
    const z = lerp(1.0, 1.15, clamp(t / S.dur));
    withCamera(ctx, { x: 1000, y: 600, zoom: z }, W, H, c => shelter(c, t, { mum: { pen: true, face: { look: [0.5, 1], blink: blinkAt(t, 96) }, arms: { F: { s: 0.9, e: 0.7 }, B: { s: 1.0, e: 0.9 + Math.sin(t * 12) * 0.05 } } }, stranger: clamp((t - S.ph(53, 1)) / 4) }));
  } });
add({ name: 'b25_pov', beat: 25, lines: [{ cue: 54, pre: 0.1 }], lead: 0.1, tail: 2.6, transIn: { type: 'cut' }, grade: G.dayWarm,
  desc: 'She looks up. Slow pan up Jonah from her POV: bare feet, pyjama bottoms, duvet cape, a twig and three leaves in his hair.',
  draw(ctx, t, S) {
    const u = ease.inOut(clamp((t - 0.6) / 2.6));
    vgrad(ctx, 0, 0, W, H, [[0, '#a9cbe3'], [1, '#eef3f4']]);
    withCamera(ctx, { x: 960, y: lerp(1170, 990, u), zoom: 3.4 }, W, H, c => {
      c.fillStyle = '#d6d2c8'; c.fillRect(0, 1200, W, 600);
      drawFigure(c, C.JONAH, pose({ x: 960, y: 1210 - 98, facing: 1, headTurn: 0, cape: { ...CAPE, flap: 0.15 }, debris: true, legs: { F: { h: 0.06, k: 0.02 }, B: { h: -0.06, k: 0.02 } }, arms: { F: { s: 0.15, e: 0.3 }, B: { s: 0.1, e: 0.3 } }, face: { look: [0, 0.6], smile: -0.1, blink: blinkAt(t, 97) } }));
    });
  } });

// ---------------- Beat 26: the exchange ----------------
function twoShot(ctx, t, S, { sit = 0, pull = 0, glassesOff = 0, look = 0, cam = { x: 920, y: 620, zoom: 2.0 } } = {}) {
  const mumT = M.talkBeat(S.clips('MUM'), t), jT = M.talkBeat(S.clips('JONAH'), t);
  withCamera(ctx, cam, W, H, c => {
    const jx = lerp(1180, 1080, sit), jy = lerp(880 - 98, 880 - 60, sit);
    shelter(c, t, { teaSteam: 1,
      mum: { glassesOn: glassesOff < 0.5, headTurn: lerp(0.45, 0.6, look), headTilt: mumT.nod, face: { mouth: M.mouthAt(S.clips('MUM'), t), look: [lerp(1, 0.3, glassesOff * (1 - look)), lerp(-0.4, 0, sit)], blink: blinkAt(t, 98), smile: 0.1 },
        arms: { F: glassesOff > 0 && glassesOff < 1 ? { s: lerp(0.9, 2.6, Math.sin(glassesOff * Math.PI)), e: 1.2 } : { s: 0.7, e: 0.9 }, B: { s: 0.6, e: 1.0 } } },
      jonah: { x: jx, y: jy, scale: 1.2, facing: -1, headTurn: lerp(0.5, sit ? 0.1 : 0.5, sit), headTilt: jT.nod + (sit ? 0.12 : 0),
        lean: sit * 0.12, debris: pull < 0.5,
        legs: { F: { h: lerp(0.05, 1.5, sit), k: lerp(0.02, 1.5, sit) }, B: { h: lerp(-0.05, 1.4, sit), k: lerp(0.02, 1.5, sit) } },
        arms: { F: pull > 0 && pull < 1 ? { s: 2.9, e: 0.5 } : { s: lerp(0.2, 0.8, sit), e: lerp(0.3, 1.2, sit) }, B: { s: lerp(0.1, 0.6, sit), e: lerp(0.3, 1.2, sit) } },
        hold: pull > 0.5 && pull < 1 ? { F: (c2, h) => { line(c2, h[0], h[1], h[0] - 30, h[1] - 20, '#6b4a2b', 3); ellipse(c2, h[0] - 30, h[1] - 22, 7, 3.5, '#5f9a4a', INK, 1.5); } } : {},
        face: { mouth: M.mouthAt(S.clips('JONAH'), t), look: [sit ? 0.4 : 1, sit ? 0.2 : 0.3], blink: blinkAt(t, 99), worry: 0.2 } } });
  });
}
add({ name: 'b26_a', beat: 26, lines: [{ cue: 55, pre: 0.2 }, { cue: 56, pre: 0.25 }, { cue: 57, pre: 0.1 }, { cue: 58, pre: 0.5 }, { cue: 59, pre: 0.25 }, { cue: 60, pre: 0.3 }], lead: 0.4, tail: 0.6, transIn: { type: 'cut' }, grade: G.dayWarm,
  music: { cue: 'silence', at: 0 },
  desc: 'Close two-shot, no music. "You look terrible." "The hedge," — he pulls a branch from his hair. "Have you eaten?" "No." "Thought so."',
  sfx: [{ t: S => S.cue(57).start + 0.3, name: 'twig_pull', gain: -16 }],
  draw(ctx, t, S) {
    const pull = clamp((t - S.cue(57).start) / 1.6);
    twoShot(ctx, t, S, { pull, cam: { x: 1000, y: 640, zoom: 2.1 } });
  } });
add({ name: 'b26_b', beat: 26, lines: [{ cue: 61, pre: 0.3 }, { cue: 62, pre: 0.6 }, { cue: 63, pre: 0.3 }, { cue: 64, pre: 0.35 }, { cue: 65, pre: 0.3 }, { cue: 66, pre: 0.7 }], lead: 0.2, tail: 0.6, transIn: { type: 'cut' }, grade: G.dayWarm,
  desc: 'He sits down on the edge of her bed. Neither looks at the other. "You messaged me." "I did." "At one." "Mm." "I was awake."',
  sfx: [{ t: S => S.cue(61).start + 0.4, name: 'bed_creak', gain: -14 }],
  draw(ctx, t, S) {
    const sit = ease.inOut(clamp((t - S.cue(61).start) / 1.2));
    twoShot(ctx, t, S, { sit, pull: 1, cam: { x: lerp(1000, 980, sit), y: lerp(640, 680, sit), zoom: lerp(2.1, 2.3, sit) } });
  } });
add({ name: 'b26_c', beat: 26, lines: [{ cue: 67, pre: 0.4 }, { cue: 68, pre: 0.9 }], lead: 0.2, tail: 0.5, transIn: { type: 'cut' }, grade: G.dayWarm,
  desc: 'She takes her glasses off and looks at him. "I know."',
  sfx: [{ t: S => S.cue(67).start + 0.3, name: 'glasses_fold', gain: -18 }],
  draw(ctx, t, S) {
    const off = clamp((t - S.cue(67).start) / 1.3), look = ease.inOut(clamp((t - S.cue(67).start - 0.3) / 0.6));
    twoShot(ctx, t, S, { sit: 1, pull: 1, glassesOff: off, look, cam: { x: 830, y: 640, zoom: 3.2 } });
  } });
add({ name: 'b26_d', beat: 26, lines: [{ cue: 69, pre: 0.5 }], lead: 0.2, tail: 2.6, transIn: { type: 'cut' }, grade: G.dayWarm,
  desc: 'Wide from across the road: the two of them side by side under the shelter, looking ahead. Neither says anything else. Hold the silence.',
  draw(ctx, t, S) {
    withCamera(ctx, { x: 1000, y: 600, zoom: 0.95 }, W, H, c => {
      shelter(c, t, { mum: { glassesOn: false, headTurn: 0.1, face: { look: [0.2, 0], blink: blinkAt(t, 100) }, arms: { F: { s: 0.7, e: 1.0 }, B: { s: 0.6, e: 1.0 } } },
        jonah: { x: 1080, y: 880 - 60, scale: 1.2, facing: -1, headTurn: 0.05, lean: 0.12, legs: { F: { h: 1.5, k: 1.5 }, B: { h: 1.4, k: 1.5 } }, arms: { F: { s: 0.8, e: 1.2 }, B: { s: 0.6, e: 1.2 } }, debris: false, face: { look: [-0.2, 0.1], blink: blinkAt(t, 101) } } });
      c.fillStyle = PAL.road; c.fillRect(-500, 1080, 3200, 300);
    });
  } });

// ---------------- Beat 27: his old room ----------------
function oldRoom(ctx, t, { stars = 1 } = {}) {
  ctx.fillStyle = '#3a2f3a'; ctx.fillRect(0, 0, W, H);
  vgrad(ctx, 0, 0, W, 300, [[0, '#2c2534'], [1, '#3a2f3a']]);
  const r = rng(5);
  for (let i = 0; i < 26; i++) { const x = 100 + r() * 1700, y = 30 + r() * 240, on = r() < 0.55; ctx.save(); ctx.translate(x, y); ctx.rotate(r() * 2); poly(ctx, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(k => { const a = k / 10 * TAU, rr = k % 2 ? 8 : 18; return [Math.cos(a) * rr, Math.sin(a) * rr]; }), on ? '#c8f5b0' : '#6d6a74', null, 0); if (on) glow(ctx, 0, 0, 40, 'rgba(200,255,170,0.5)', stars * 0.8); ctx.restore(); }
  box(ctx, 220, 360, 300, 400, '#8b8fb0', 4, INK, 3); circle(ctx, 370, 520, 70, '#e6e2d8', INK, 3); text(ctx, 'UNITED', 370, 680, { size: 36, weight: 800, color: '#e6e2d8' }); // faded football poster
  ctx.fillStyle = 'rgba(58,47,58,0.45)'; ctx.fillRect(220, 360, 300, 400);
  windowFrame(ctx, 1380, 330, 300, 280, { sky: '#1a2140' });
  ctx.fillStyle = '#4a3c40'; ctx.fillRect(0, 900, W, 180);
}
add({ name: 'b27_room', beat: 27, lines: [{ cue: 70, pre: 0.8 }], lead: 0.4, tail: 0.3, transIn: { type: 'black', dur: 1.0 }, grade: G.nightWarm,
  music: { cue: 'night_soft', at: 0.6, len: S => S.dur + 3 },
  desc: 'Night. Warm interior. Jonah lies in a single bed in his childhood bedroom. A faded football poster. A ceiling of plastic glow-in-the-dark stars, about half glowing.',
  draw(ctx, t, S) {
    const tilt = ease.inOut(clamp(t / S.dur));
    withCamera(ctx, { x: 960, y: lerp(560, 480, tilt), zoom: 1.0 }, W, H, c => {
      oldRoom(c, t);
      bedSide(c, 900, 960, { s: 1.25, single: true, duvet: '#6e5d8a', duvetPattern: '#7d6c99', frame: '#7a5a44', sleeper: cc => drawFigure(cc, C.JONAH, pose({ x: -50, y: -92, rot: -Math.PI / 2 + 0.04, facing: 1, hideLegs: true, headTurn: 0, face: { look: [0, -1], blink: blinkAt(t, 102, 5) }, arms: { F: { s: 2.9, e: 0.2 }, B: { s: 2.9, e: 0.3 } } })) });
      flipClock(c, 1600, 880, '0:58', { s: 0.45 });
    });
  } });
add({ name: 'b27_phone', beat: 27, lines: [{ cue: 71, pre: 0.3 }], lead: 0.2, tail: 0.6, transIn: { type: 'cut' }, grade: G.kitchen,
  desc: 'Downstairs: his phone plugged into a charger on the kitchen counter, screen dark.',
  sfx: [{ t: 0, name: 'fridge_hum', gain: -26, dur: S => S.dur }],
  draw(ctx, t) {
    ctx.fillStyle = '#211a1a'; ctx.fillRect(0, 0, W, H);
    box(ctx, -20, 640, W + 40, 60, '#8a6a52', 4, INK, 3); ctx.fillStyle = '#3a2c26'; ctx.fillRect(0, 700, W, 400);
    box(ctx, 200, 200, 400, 300, '#2c2424', 6, INK, 2);
    phone(ctx, 1000, 626, { w: 120, h: 240, a: Math.PI / 2, screen: SCREENS.black() });
    ctx.beginPath(); ctx.moveTo(1120, 626); ctx.bezierCurveTo(1300, 620, 1350, 500, 1500, 380); ctx.strokeStyle = '#efe9dc'; ctx.lineWidth = 7; ctx.stroke();
    box(ctx, 1480, 330, 70, 70, '#efe9dc', 8, INK, 2);
    glow(ctx, 1000, 640, 300, 'rgba(255,170,90,0.15)', 1);
  } });
add({ name: 'b27_bored', beat: 27, lines: [{ cue: 72, pre: 1.4 }], lead: 0.2, tail: 1.6, transIn: { type: 'cut' }, grade: G.nightWarm,
  desc: 'Back to Jonah, staring at the ceiling, hands folded on his chest. He fidgets. His thumb twitches once — a swipe at nothing. He turns over, checks the clock, considers going down.',
  sfx: [{ t: 0.4, name: 'fridge_hum_far', gain: -30, dur: 3 }, { t: 1.6, name: 'raindrop', gain: -20 }, { t: 2.1, name: 'raindrop', gain: -20 }, { t: 2.9, name: 'raindrop', gain: -20 }, { t: S => S.ph(72, 2), name: 'duvet_rustle', gain: -18 }],
  draw(ctx, t, S) {
    const twitch = t > 1.0 && t < 1.35 ? Math.sin((t - 1.0) / 0.35 * Math.PI) : 0, turn = ease.inOut(clamp((t - S.ph(72, 2)) / 0.7));
    withCamera(ctx, { x: 860, y: 760, zoom: 2.3 }, W, H, c => {
      oldRoom(c, t);
      bedSide(c, 900, 960, { s: 1.25, single: true, duvet: '#6e5d8a', duvetPattern: '#7d6c99', frame: '#7a5a44', sleeper: cc => drawFigure(cc, C.JONAH, pose({ x: -50, y: -92, rot: -Math.PI / 2 + 0.04 + turn * 0.1, facing: 1, hideLegs: true, headTurn: lerp(0, 0.9, turn), face: { look: [lerp(0, 1, turn), lerp(-1, 0, turn)], blink: blinkAt(t, 103, 4) }, arms: { F: { s: 2.9 - twitch * 0.3, e: 0.2 + twitch * 0.6 }, B: { s: 2.9, e: 0.3 } } })) });
      flipClock(c, 1180, 880, '0:58', { s: 0.45 });
    });
    for (const [tt, x, y] of [[1.6, 1500, 360], [2.1, 1560, 460], [2.9, 1450, 520]]) if (t > tt && t < tt + 1.2) circle(ctx, x, y + (t - tt) * 60, 6, 'rgba(200,220,255,0.6)', null, 0);
  } });

// ---------------- Beat 28: the kettle ----------------
add({ name: 'b28_clock', beat: 28, lines: [{ cue: 73, pre: 0.9 }], lead: 0.2, tail: 0.4, transIn: { type: 'cut' }, grade: G.nightWarm,
  desc: 'Close-up on the bedside clock flipping to 1:12. Downstairs, a kettle clicks on and begins to rumble.',
  sfx: [{ t: 0.55, name: 'clock_flip', gain: -14 }, { t: S => S.ph(73, 1) + 0.1, name: 'kettle_click', gain: -12 }, { t: S => S.ph(73, 1) + 0.3, name: 'kettle_rumble', gain: -18, dur: 8 }],
  draw(ctx, t) {
    ctx.fillStyle = '#1b1518'; ctx.fillRect(0, 0, W, H);
    flipClock(ctx, 960, 540, t < 0.55 ? '1:11' : '1:12', { s: 3.2 });
  } });
add({ name: 'b28_call', beat: 28, lines: [{ cue: 74, pre: 0.8 }, { cue: 75, pre: 0.1 }, { cue: 76, pre: 0.4 }, { cue: 77, pre: 0.4 }], lead: 0.2, tail: 2.8, transIn: { type: 'cut' }, grade: G.nightWarm,
  desc: 'Jonah sits up. His mother calls from downstairs. "Yeah." "Come down, then." He walks down the dark stairs, one hand on the rail.',
  sfx: [{ t: 0.3, name: 'duvet_rustle', gain: -16 }, { t: S => S.cue(77).end + 0.6, name: 'stairs_creak', gain: -14, dur: 2.2 }],
  draw(ctx, t, S) {
    const sit = ease.outBack(clamp((t - 0.2) / 0.6)), down = S.cue(77).end + 0.3;
    if (t < down) {
      withCamera(ctx, { x: 880, y: 760, zoom: 2.2 }, W, H, c => {
        oldRoom(c, t);
        bedSide(c, 900, 960, { s: 1.25, single: true, duvet: '#6e5d8a', duvetPattern: '#7d6c99', frame: '#7a5a44', sleeper: cc => drawFigure(cc, C.JONAH, pose({ x: -46, y: -70, facing: 1, hideLegs: true, lean: lerp(-1.3, -0.05, sit), headTurn: 0.5, face: { mouth: M.mouthAt(S.clips('JONAH'), t), look: [1, 0.4], blink: blinkAt(t, 104), brow: 0.3 }, arms: { F: { s: 0.4, e: 0.6 }, B: { s: 0.3, e: 0.6 } } })) });
        flipClock(c, 1180, 880, '1:12', { s: 0.45 });
        // warm light spilling under the door from downstairs
        poly(c, [[300, 900], [520, 900], [600, 960], [220, 960]], 'rgba(255,190,110,0.35)', null, 0);
      });
    } else { // dark stairs, hand on the rail
      const u = clamp((t - down) / 2.6);
      ctx.fillStyle = '#1b1518'; ctx.fillRect(0, 0, W, H);
      for (let i = 0; i < 9; i++) box(ctx, 300 + i * 150, 300 + i * 90, 160, 900, '#3a2c28', 0, INK, 2);
      line(ctx, 280, 150, 1700, 960, '#7a5a44', 14); line(ctx, 280, 150, 1700, 960, INK, 2);
      glow(ctx, 1800, 1000, 600, 'rgba(255,180,100,0.5)', 1);
      const x = lerp(420, 1300, u), y = 260 + (x - 300) / 150 * 90;
      drawFigure(ctx, C.JONAH, pose({ x, y: y - 20, scale: 1.4, facing: 1, ...M.walk(u * 3, { stride: 0.3 }), lean: 0.1, headTurn: 0.4, face: { look: [1, 0.5], blink: blinkAt(t, 105) }, arms: { F: { s: 2.3, e: -0.3 }, B: { s: -0.1, e: 0.3 } } }));
    }
  } });

// ---------------- Beat 28/29: the kitchen ----------------
function kitchen(c, t, { morning = 0, lamp = 1 } = {}) {
  vgrad(c, -400, -200, 2800, 1500, morning ? [[0, '#f3e2c8'], [1, '#e6cfae']] : [[0, '#2a201c'], [1, '#3a2b24']]);
  windowFrame(c, 260, 200, 360, 300, { sky: morning ? '#dbe8f0' : '#121830', draw: morning ? (cc, x, y) => tree(cc, x + 260, y + 400, { s: 0.8 }) : null });
  box(c, 1240, 470, 760, 40, morning ? '#c9a27e' : '#6b5040', 4, INK, 3); c.fillStyle = morning ? '#b98f6a' : '#4a372e'; c.fillRect(1240, 510, 760, 420); // counter
  box(c, 1300, 140, 320, 200, morning ? '#e4d6c2' : '#3a2c28', 6, INK, 2.5); box(c, 1660, 140, 320, 200, morning ? '#e4d6c2' : '#3a2c28', 6, INK, 2.5); // cupboards
  box(c, 1680, 470, 220, 30, '#bfc5cc', 6, INK, 2); // sink
  line(c, 1790, 470, 1790, 400, '#9aa0aa', 8); line(c, 1790, 400, 1740, 400, '#9aa0aa', 8);
  kettle(c, 1390, 470, { s: 0.75, on: morning ? 0 : 0 });
  wallClock(c, 900, 220, 70, morning ? 6 : 1, morning ? 4 : 14);
  c.fillStyle = morning ? '#cdb596' : '#2e231e'; c.fillRect(-400, 930, 2800, 400); line(c, -400, 930, 2400, 930, INK, 3);
  if (!morning) pendant(c, 860, 360, { cord: 400, on: lamp });
  else glow(c, 440, 400, 900, 'rgba(255,240,210,0.35)', 1);
}
function kitchenTable(c, t, { mumAt = true, jonah = null, mugs = true, mumMug = { tea: 1 }, jonahMug = { tea: 1, x: 1000 }, mum = {}, phoneLit = 0 } = {}) {
  phone(c, 1560, 462, { w: 46, h: 92, a: Math.PI / 2, screen: phoneLit > 0 ? SCREENS.banner(1, { text1: 'feed', text2: 'You have new notifications', time: 'now' }) : SCREENS.black(), lit: phoneLit });
  if (phoneLit > 0) glow(c, 1560, 450, 160, 'rgba(150,200,255,0.6)', phoneLit);
  chair(c, 600, 930, { facing: 1 }); chair(c, 1120, 930, { facing: -1 });
  if (mumAt) drawFigure(c, C.MUM, pose({ x: 640, y: 930 - 118, scale: 1.1, facing: 1, headTurn: 0.4, legs: { F: { h: 1.5, k: 1.5 }, B: { h: 1.45, k: 1.5 } }, arms: { F: { s: 1.3, e: 0.6 }, B: { s: 1.2, e: 0.8 } }, ...mum }));
  if (jonah) drawFigure(c, C.JONAH, pose({ scale: 1.15, ...jonah }));
  table(c, 860, 930, { w: 560, h: 190 });
  if (mugs) { mug(c, 760, 718, { s: 0.6, tea: mumMug.tea, steam: mumMug.tea ? 0.8 : 0, t, color: '#e9d8c0' }); mug(c, jonahMug.x, 718, { s: 0.6, tea: jonahMug.tea, steam: jonahMug.tea ? 0.8 : 0, t, color: '#c9dbe9' }); }
}
add({ name: 'b28_kitchen', beat: 28, lines: [{ cue: 78, pre: 0.4 }], lead: 0.2, tail: 0.6, transIn: { type: 'cut' }, grade: G.kitchen,
  desc: 'Kitchen: Mum at the table under a single warm lamp. Two mugs. She slides one across to his side before he sits.',
  sfx: [{ t: S => S.ph(78, 1), name: 'mug_slide', gain: -14 }, { t: 0, name: 'kettle_rumble', gain: -26, dur: 1.5 }],
  draw(ctx, t, S) {
    const slide = ease.inOut(clamp((t - S.ph(78, 1)) / 0.9)), enter = clamp((t - 0.5) / 2.5);
    withCamera(ctx, { x: lerp(1050, 930, ease.inOut(clamp(t / 3))), y: 700, zoom: 1.75 }, W, H, c => {
      kitchen(c, t);
      kitchenTable(c, t, { jonahMug: { tea: 1, x: lerp(820, 980, slide) }, mum: { headTurn: lerp(0.4, 0.7, slide), face: { look: [1, 0], smile: 0.25, blink: blinkAt(t, 106) }, arms: { F: { s: lerp(1.3, 1.6, Math.sin(slide * Math.PI)), e: 0.4 }, B: { s: 1.2, e: 0.8 } } },
        jonah: { x: lerp(1700, 1260, ease.out(enter)), y: 930 - 98 * 1.15, facing: -1, ...(enter < 1 ? M.walk(t * 1.1, { stride: 0.3 }) : {}), headTurn: 0.5, face: { look: [-1, 0.3], blink: blinkAt(t, 107) } } });
    });
  } });
add({ name: 'b29_talk', beat: 29, lines: [{ cue: 79, pre: 0.8 }], lead: 0.2, tail: 0.4, transIn: { type: 'cut' }, grade: G.kitchen,
  music: { cue: 'night_soft', at: 0, len: S => S.dur + 8 },
  desc: 'Wide from the doorway: the kitchen a small warm box in a dark house. Muffled warm murmur, the odd laugh. Thought bubbles: a round fat cat, the number 14 bus, a pharmacy cross.',
  sfx: [{ t: 0, name: 'murmur', gain: -20, dur: S => S.dur + 12 }, { t: S => S.ph(79, 0) + 1.6, name: 'soft_laugh', gain: -22 }],
  draw(ctx, t, S) {
    ctx.fillStyle = '#0f0c0c'; ctx.fillRect(0, 0, W, H);
    withCamera(ctx, { x: 960, y: 620, zoom: 0.82 }, W, H, c => {
      kitchen(c, t);
      kitchenTable(c, t, { mum: { headTurn: 0.7, headTilt: Math.sin(t * 2) * 0.05, face: { mouth: Math.max(0, Math.sin(t * 7)) * 0.4 * (Math.sin(t * 0.9) > 0 ? 1 : 0), smile: 0.4, look: [1, 0] } },
        jonah: { x: 1080, y: 930 - 118, facing: -1, headTurn: 0.7, legs: { F: { h: 1.5, k: 1.5 }, B: { h: 1.45, k: 1.5 } }, arms: { F: { s: 1.3, e: 0.6 }, B: { s: 1.2, e: 0.8 } }, face: { mouth: Math.max(0, Math.sin(t * 6 + 2)) * 0.4 * (Math.sin(t * 0.9) < 0 ? 1 : 0), smile: 0.4, look: [1, 0] } } });
      const bubbles = [[S.ph(79, 0) + 0.4, 'cat'], [S.ph(79, 1), 'bus'], [S.ph(79, 2), 'cross']];
      bubbles.forEach(([bt, kind], i) => {
        const p = ease.outBack(clamp((t - bt) / 0.4)); if (p <= 0) return;
        const bx = 700 + i * 220, by = 420 - (i % 2) * 40;
        c.save(); c.translate(bx, by); c.scale(p, p);
        circle(c, 0, 0, 80, '#fffaf0', INK, 3); circle(c, -40 + i * 30, 110, 14, '#fffaf0', INK, 2); circle(c, -50 + i * 34, 140, 8, '#fffaf0', INK, 2);
        if (kind === 'cat') { circle(c, 0, 8, 46, '#f2a65a', INK, 2.5); poly(c, [[-34, -22], [-26, -56], [-8, -36]], '#f2a65a', INK, 2); poly(c, [[34, -22], [26, -56], [8, -36]], '#f2a65a', INK, 2); circle(c, -14, 0, 4, INK); circle(c, 14, 0, 4, INK); }
        if (kind === 'bus') { box(c, -56, -40, 112, 70, '#c8352b', 8, INK, 2.5); box(c, -44, -30, 40, 24, '#cfe6f2', 3, INK, 1.5); box(c, 4, -30, 40, 24, '#cfe6f2', 3, INK, 1.5); text(c, '14', 0, 14, { size: 26, weight: 800, color: '#ffcf4a' }); }
        if (kind === 'cross') { poly(c, [[-14, -50], [14, -50], [14, -14], [50, -14], [50, 14], [14, 14], [14, 50], [-14, 50], [-14, 14], [-50, 14], [-50, -14], [-14, -14]], '#3fae5a', INK, 2.5); }
        c.restore();
      });
    });
    // the dark house around the warm doorway
    ctx.fillStyle = '#0c0a0a'; ctx.fillRect(0, 0, 330, H); ctx.fillRect(W - 330, 0, 330, H); ctx.fillRect(0, 0, W, 90);
    line(ctx, 330, 90, 330, H, '#2a2220', 10); line(ctx, W - 330, 90, W - 330, H, '#2a2220', 10); line(ctx, 330, 90, W - 330, 90, '#2a2220', 10);
  } });
add({ name: 'b29_buzz', beat: 29, lines: [{ cue: 80, pre: 0.5 }, { cue: 81, pre: 0.6 }], lead: 0.1, tail: 0.5, transIn: { type: 'cut' }, grade: G.kitchen,
  desc: 'On the counter the phone vibrates. Neither of them moves.',
  sfx: [{ t: S => S.cue(80).start - 0.4, name: 'phone_buzz', gain: -10 }],
  draw(ctx, t, S) {
    const bz = S.cue(80).start - 0.4, lit = t > bz ? clamp(1 - (t - bz - 2.2) / 0.8) : 0, jit = t > bz && t < bz + 0.6 ? Math.sin(t * 90) * 3 : 0;
    withCamera(ctx, { x: 1180 + jit, y: 640, zoom: 1.5 }, W, H, c => {
      kitchen(c, t);
      kitchenTable(c, t, { phoneLit: lit, mum: { headTurn: 0.7, face: { look: [1, 0], smile: 0.2, blink: blinkAt(t, 108) } },
        jonah: { x: 1080, y: 930 - 118, facing: -1, headTurn: 0.7, legs: { F: { h: 1.5, k: 1.5 }, B: { h: 1.45, k: 1.5 } }, arms: { F: { s: 1.3, e: 0.6 }, B: { s: 1.2, e: 0.8 } }, face: { look: [1, 0], smile: 0.2, blink: blinkAt(t, 109) } } });
    });
  } });
add({ name: 'b29_later', beat: 29, lines: [{ cue: 82, pre: 0.4 }, { cue: 83, pre: 0.05 }, { cue: 84, pre: 0.4 }, { cue: 85, pre: 0.4 }, { cue: 86, pre: 0.5 }, { cue: 87, pre: 0.4 }, { cue: 88, pre: 0.3 }], lead: 0.2, tail: 2.2, transIn: { type: 'cut' }, grade: G.kitchen,
  desc: '"Your phone," she said. "I know." "You\'re not checking?" "Later." She nods. They carry on talking. Slow push in.',
  draw(ctx, t, S) {
    const z = lerp(1.7, 2.2, clamp(t / S.dur)), nod = t > S.cue(87).start ? Math.sin(clamp((t - S.cue(87).start) / 0.7) * Math.PI * 2) * 0.12 : 0;
    const chat = t > S.cue(88).start;
    withCamera(ctx, { x: 860, y: 640, zoom: z }, W, H, c => {
      kitchen(c, t);
      kitchenTable(c, t, { mum: { headTurn: 0.7, headTilt: nod + M.talkBeat(S.clips('MUM'), t).nod, face: { mouth: M.mouthAt(S.clips('MUM'), t) || (chat ? Math.max(0, Math.sin(t * 7)) * 0.3 : 0), look: [1, 0], smile: 0.25, blink: blinkAt(t, 110) } },
        jonah: { x: 1080, y: 930 - 118, facing: -1, headTurn: 0.7, headTilt: M.talkBeat(S.clips('JONAH'), t).nod, legs: { F: { h: 1.5, k: 1.5 }, B: { h: 1.45, k: 1.5 } }, arms: { F: { s: 1.3, e: 0.6 }, B: { s: 1.2, e: 0.8 } }, face: { mouth: M.mouthAt(S.clips('JONAH'), t) || (chat ? Math.max(0, Math.sin(t * 6 + 2)) * 0.3 : 0), look: [1, 0], smile: 0.3, blink: blinkAt(t, 111) } } });
    });
  } });

// ---------------- Beat 30: morning ----------------
add({ name: 'b30_morning', beat: 30, lines: [{ cue: 89, at: 3.4 }], lead: 0, tail: 0.6, transIn: { type: 'dissolve', dur: 1.6 }, grade: G.morning,
  desc: 'Morning light. Jonah asleep, head on his arm at the kitchen table, a blanket now over his shoulders. Mum\'s chair is empty. On the counter the phone lights up and buzzes once. Nobody moves. The screen dims on its own. Then he wakes: his neck hurts, his mug is empty; hers still has tea in it.',
  music: { cue: 'silence', at: 0 },
  sfx: [{ t: 0, name: 'birdsong', gain: -20, dur: S => S.dur + 12 }, { t: 1.0, name: 'phone_buzz', gain: -12 }],
  draw(ctx, t, S) {
    const lit = t > 1.0 ? clamp(1 - (t - 2.4) / 0.8) : 0, wake = ease.inOut(clamp((t - S.cue(89).start - 0.4) / 1.0));
    const rub = t > S.ph(89, 1) && t < S.ph(89, 1) + 1.6, lookMug = t > S.ph(89, 2) ? (t > S.ph(89, 3) ? [-1, 0.6] : [0.3, 0.8]) : [0, 0.3];
    withCamera(ctx, { x: lerp(1060, 980, clamp(t / S.dur)), y: 600, zoom: lerp(1.25, 1.45, clamp(t / S.dur)) }, W, H, c => {
      kitchen(c, t, { morning: 1 });
      kitchenTable(c, t, { mumAt: false, phoneLit: lit, mumMug: { tea: 1 }, jonahMug: { tea: 0, x: 980 },
        jonah: { x: 1080, y: 930 - 118, facing: -1, headTurn: lerp(0.1, 0.6, wake), lean: lerp(1.05, 0.1, wake), headTilt: lerp(0.6, rub ? -0.25 : 0, wake),
          legs: { F: { h: 1.5, k: 1.5 }, B: { h: 1.45, k: 1.5 } }, arms: { F: rub ? { s: 2.6, e: 1.8 } : { s: lerp(1.6, 1.3, wake), e: lerp(1.5, 0.6, wake) }, B: { s: lerp(1.5, 1.2, wake), e: lerp(1.6, 0.8, wake) } },
          cape: { color: '#c7a86e', len: lerp(90, 110, wake), flap: 0.05 }, face: { blink: wake < 0.3 ? 1 : blinkAt(t, 112), look: lookMug, worry: rub ? 0.6 : 0, squint: rub ? 0.4 : 0 } } });
    });
  } });
add({ name: 'b30_phone', beat: 30, lines: [{ cue: 90, pre: 0.2 }], lead: 0.2, tail: 0.4, transIn: { type: 'cut' }, grade: G.morning,
  desc: 'The phone on the counter, screen dark.',
  draw(ctx, t) {
    withCamera(ctx, { x: 1560, y: 470, zoom: 3.4 }, W, H, c => { kitchen(c, t, { morning: 1 }); phone(c, 1560, 462, { w: 46, h: 92, a: Math.PI / 2, screen: SCREENS.black() }); });
  } });
add({ name: 'b30_mugs', beat: 30, lines: [{ cue: 91, pre: 0.4 }, { cue: 92, pre: 0.6 }], lead: 0.2, tail: 3.2, transIn: { type: 'cut' }, grade: G.morning,
  desc: 'A small smile. He takes both mugs to the sink and washes them.',
  sfx: [{ t: S => S.cue(92).start + 1.0, name: 'tap_water', gain: -16, dur: 4 }, { t: S => S.cue(92).start + 2.0, name: 'mug_clink', gain: -16 }],
  draw(ctx, t, S) {
    const stand = ease.inOut(clamp((t - S.cue(92).start + 0.2) / 0.8)), walk = clamp((t - S.cue(92).start - 0.5) / 1.2), wash = t > S.cue(92).start + 1.7;
    const x = lerp(1080, 1700, ease.inOut(walk));
    withCamera(ctx, { x: lerp(1000, 1400, ease.inOut(walk)), y: 600, zoom: 1.35 }, W, H, c => {
      kitchen(c, t, { morning: 1 });
      kitchenTable(c, t, { mumAt: false, mugs: stand < 0.5, mumMug: { tea: 1 }, jonahMug: { tea: 0, x: 980 },
        jonah: { x, y: 930 - lerp(118, 98 * 1.15, stand), facing: walk > 0 ? 1 : -1, headTurn: 0.5, lean: wash ? 0.2 : 0,
          legs: stand < 0.5 ? { F: { h: 1.5, k: 1.5 }, B: { h: 1.45, k: 1.5 } } : (walk > 0 && walk < 1 ? M.walk(t * 1.1).legs : { F: { h: 0.05, k: 0.02 }, B: { h: -0.05, k: 0.02 } }),
          arms: wash ? { F: { s: 1.3 + Math.sin(t * 6) * 0.15, e: 0.6 }, B: { s: 1.2 - Math.sin(t * 6) * 0.15, e: 0.7 } } : { F: { s: 0.9, e: 1.0 }, B: { s: 0.8, e: 1.0 } },
          hold: stand >= 0.5 && !wash ? { F: (c2, h) => mug(c2, h[0] - 10, h[1] + 22, { s: 0.35, color: '#c9dbe9' }), B: (c2, h) => mug(c2, h[0] - 10, h[1] + 22, { s: 0.35, color: '#e9d8c0' }) } : {},
          cape: { color: '#c7a86e', len: 100, flap: 0.05 }, face: { smile: 0.35, look: [1, 0.3], blink: blinkAt(t, 113) } } });
      if (wash) for (let i = 0; i < 6; i++) { const u = ((t * 1.5 + i / 6) % 1); circle(c, 1790 + Math.sin(i) * 6, 410 + u * 60, 4, 'rgba(170,210,240,0.8)', null, 0); }
    });
  } });

// ---------------- Beat 31: end ----------------
add({ name: 'b31_end', beat: 31, dur: 3.6, transIn: { type: 'cut' }, grade: null, noGrain: true,
  desc: 'Cut to black. Small text: 6:04 AM. No sound.', music: { cue: 'silence', at: 0 }, ambience: 'none',
  draw(ctx, t) {
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    text(ctx, '6:04 AM', W / 2, H / 2, { size: 40, weight: 600, color: '#e8e8e8', spacing: 6, alpha: tween(t, 0.6, 1.4, 0, 1) * (1 - tween(t, 2.9, 3.6, 0, 1)) });
  } });

module.exports = SHOTS;
