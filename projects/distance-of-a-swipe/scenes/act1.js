'use strict';
// ACT 1 — beats 1–12: the roundabout morning, the swipes, the rule, the phone dies.
const E = require('../../../engine/render');
const { INK, box, circle, ellipse, poly, line, rrect, shape, text, glow, vgrad, withCamera, limb, clipRect } = E.draw;
const { clamp, lerp, ease, tween, kf, wobble, blinkAt, TAU, inv } = E.math;
const { carSide, busSide, carTop, trafficLight, bird, buildings, tree } = E.street;
const { bedSide, bedTop, phone, flipClock, wallClock } = E.home;
const { pose, drawFigure } = E.rig;
const M = E.motion;
const { PAL, CLIPS, print, SCREENS } = require('./art');
const C = require('./characters');
const { W, H, personInBed, streetSide, laneTraffic, roundaboutTop } = require('./sets');

const G = {
  dawn: { tint: '#5f7fae', tintAmt: 0.24, sat: 0.86, vignette: 0.4 },
  dawnDay: { tint: '#9fb3cc', tintAmt: 0.14, sat: 0.92, vignette: 0.34 },
  day: { tint: '#fff2dc', tintAmt: 0.06, sat: 0.97, vignette: 0.28 },
  cream: { vignette: 0.18 },
  blue: { tint: '#2c4f9a', tintAmt: 0.35, sat: 0.8, vignette: 0.5 },
};

// Big head helper: draws only a character's head (and optionally shoulders) centred at (x, y) with radius R.
function head(ctx, st, x, y, R, p = {}) {
  const sc = R / 30, d = 113 * sc * (st.height || 1), r = p.rot || 0;
  return drawFigure(ctx, st, pose({ x: x - d * Math.sin(r), y: y + d * Math.cos(r), scale: sc, hideBody: true, headTurn: 0, ...p }));
}
function bust(ctx, st, x, y, sc, p = {}) { return drawFigure(ctx, st, pose({ x, y, scale: sc, hideLegs: true, ...p })); }

// A thumb (close-up) from below/right reaching to (x, y).
function thumb(ctx, x, y, s = 1, ang = -0.5) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.scale(s, s);
  limb(ctx, [[0, 0], [90, 120], [150, 260]], 70, '#ffffff', INK, 4);
  ellipse(ctx, 8, 14, 22, 30, '#f4f4f6', INK, 2, 0.4);
  ctx.restore();
}

const SHOTS = [];
const add = s => SHOTS.push(s);

// ---------------- Beat 1: the bus horn ----------------
add({ name: 'b01_black', beat: 1, dur: 0.9, desc: 'Black. Deep bus horn, very close.', grade: null,
  sfx: [{ t: 0.08, name: 'bus_horn', gain: 0 }], draw() {} , noGrain: true });
add({ name: 'b01_eyes', beat: 1, lines: [{ cue: 0, pre: 0.55 }], lead: 0, tail: 0.5, transIn: { type: 'cut' },
  desc: 'Smash cut: ECU closed eyes snap open. SUNDAY, 6:04 AM.', grade: G.dawn,
  sfx: [{ t: 0.22, name: 'eyes_snap', gain: -14 }],
  draw(ctx, t, S) {
    ctx.fillStyle = '#eef0f2'; ctx.fillRect(0, 0, W, H);
    // pillow folds
    ctx.strokeStyle = '#cfd5dc'; ctx.lineWidth = 6; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(-100 + i * 380, 0); ctx.quadraticCurveTo(80 + i * 380, 540, -60 + i * 380, H); ctx.stroke(); }
    const snap = t > 0.22, z = tween(t, 0.3, S.dur, 1, 0.86, ease.out);
    const jolt = snap ? Math.max(0, 1 - (t - 0.22) * 5) : 0;
    withCamera(ctx, { x: 0, y: 0, zoom: z, shake: jolt * 18, t }, W, H, c => {
      const look = t < 2.6 ? [0, 0] : t < 3.4 ? [1, -0.3] : t < 4.4 ? [-1, -0.3] : [0, -0.6];
      head(c, C.JONAH, 0, 120, 640, { face: { blink: snap ? blinkAt(t, 4, 3) : 1, wide: snap ? clamp(1 - (t - 0.22) * 0.7, 0.15, 1) : 0, look, mouth: 0, smile: -0.1, brow: snap ? 0.6 : 0 } });
    });
    if (t > 0.9) text(ctx, 'SUNDAY, 6:04 AM.', 90, H - 90, { size: 44, align: 'left', color: '#ffffff', weight: 800, spacing: 4, alpha: tween(t, 0.9, 1.5, 0, 1), stroke: 'rgba(20,24,34,0.65)', strokeW: 10 });
  } });

// ---------------- Beat 2: what he sees (POV) ----------------
add({ name: 'b02_pov', beat: 2, lines: [{ cue: 1, pre: 0.2 }], lead: 0.1, tail: 0.9, transIn: { type: 'cut' }, grade: G.dawn,
  desc: 'POV from the pillow: dawn sky, two pigeons, a traffic light swings in and clicks green to amber.',
  sfx: [{ t: S => S.ph(1, 2) + 0.1, name: 'pigeon_wings', gain: -10 }, { t: S => S.ph(1, 3), name: 'distant_engines', gain: -20 }, { t: S => S.ph(1, 5) - 0.05, name: 'light_click', gain: -8 }],
  draw(ctx, t, S) {
    const wob = { x: wobble(t, 0.5, 2) * 14, y: wobble(t, 0.4, 3) * 10 };
    vgrad(ctx, 0, 0, W, H, [[0, '#7f97b5'], [0.7, '#d8cfc8'], [1, '#ecdccc']]);
    for (let i = 0; i < 4; i++) ellipse(ctx, ((i * 600 + t * 18) % 2600) - 300 + wob.x, 220 + i * 170 + wob.y, 260, 44, 'rgba(255,245,240,0.5)', null, 0);
    // pigeons cross on "Pigeons."
    const tp = S.ph(1, 2) - 0.2;
    for (let k = 0; k < 2; k++) { const u = (t - tp - k * 0.25) / 2.4; if (u > 0 && u < 1) bird(ctx, lerp(-150, W + 150, u), 520 - u * 260 + k * 90 + wob.y, { s: 2.4 - k * 0.4, phase: t * 3.2 + k * 0.4, color: '#454b57' }); }
    // traffic light swings into the top of frame
    const tl = S.ph(1, 3) - 0.15, sw = clamp((t - tl) / 1.1), ang = (1 - ease.outElastic(sw)) * 0.9;
    if (t > tl) trafficLight(ctx, 1320 + wob.x * 1.3, -460 + ease.out(sw) * 330 + wob.y, { s: 2.3, state: t > S.ph(1, 5) - 0.05 ? 'amber' : 'green', ang: 0.12 + ang });
    // eyelid edges / vignette for POV
    const g = ctx.createRadialGradient(W / 2, H / 2, 300, W / 2, H / 2, 1150); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(30,25,30,0.55)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    if (t < 0.35) { ctx.fillStyle = `rgba(0,0,0,${1 - t / 0.35})`; ctx.fillRect(0, 0, W, H); }
  } });

// ---------------- Beat 3: the roundabout reveal ----------------
function sleeperTop(lookUp = 1) {
  return c => { // Jonah's head on the pillow from above
    drawFigure(c, C.JONAH, pose({ x: 30, y: 0, rot: -Math.PI / 2, scale: 0.95, hideLegs: true, headTurn: 0, face: { look: [0, -lookUp], wide: 0.3 }, arms: { F: { s: 0.4, e: 0.2 }, B: { s: -0.2, e: 0.1 } } }));
  };
}
add({ name: 'b03_crane', beat: 3, lines: [{ cue: 2, pre: 0.5 }], lead: 0, tail: 0.6, transIn: { type: 'cut' }, grade: G.dawnDay,
  desc: 'Fast crane up from his face to a high top-down: the bed on the grass circle of a roundabout. CARVER ROAD.',
  sfx: [{ t: 0, name: 'whoosh_up', gain: -12 }, { t: 0, name: 'traffic_loop', gain: -14, dur: S => S.dur, pan: 'circle' }],
  draw(ctx, t, S) {
    const u = ease.inOut3(clamp(t / 2.4));
    const bp = [-60, 60], hx = bp[0] - 120 * Math.cos(-0.25) , hy = bp[1] - 120 * Math.sin(-0.25);
    const cam = { x: lerp(hx, 0, u), y: lerp(hy, 0, u), zoom: Math.exp(lerp(Math.log(5.2), Math.log(0.62), u)), rot: lerp(0.25, 0, u), t };
    roundaboutTop(ctx, cam, { t: t + 3, bedPos: bp, bedAng: -0.25, sleeper: sleeperTop() });
  } });
add({ name: 'b03_inserts', beat: 3, lines: [{ cue: 3, pre: 0.1 }], lead: 0, tail: 1.6, transIn: { type: 'cut' }, grade: G.dawnDay,
  desc: 'Inserts: the rumpled duvet; one pillow in the road; a bedside lamp plugged into nothing.',
  sfx: [{ t: S => S.ph(3, 1) + 0.6, name: 'car_pass', gain: -10 }],
  draw(ctx, t, S) {
    const p1 = S.ph(3, 1) - 0.1, p2 = S.cue(3).end + 0.15;
    if (t < p1) { // duvet close (top-down)
      withCamera(ctx, { x: 40, y: 20, zoom: 2.6 + t * 0.05, rot: 0.3 }, W, H, c => { c.fillStyle = PAL.grass; c.fillRect(-2000, -2000, 4000, 4000); bedTop(c, 0, 0, 0, { rumple: 1 }); });
    } else if (t < p2) { // pillow in the road, a tyre rolls past
      const u = t - p1;
      ctx.fillStyle = PAL.road; ctx.fillRect(0, 0, W, H);
      for (let i = 0; i < 6; i++) box(ctx, -200 + i * 420, 760, 220, 22, '#e9e7df', 4, null, 0);
      box(ctx, 0, 0, W, 170, '#d2d0ca', 0, INK, 3);
      ctx.save(); ctx.translate(900, 560); ctx.rotate(0.12); box(ctx, -230, -110, 460, 220, '#fbfbf8', 70, INK, 5); ctx.strokeStyle = '#d9dde3'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-180, -40); ctx.quadraticCurveTo(0, 20, 170, -50); ctx.stroke(); ctx.restore();
      const tx = lerp(W + 500, -700, clamp((u - 0.5) / 1.1));
      carSide(ctx, tx, 1300, { s: 3.2, color: '#3f6fb5', facing: -1, wheel: -tx / 60 });
    } else { // lamp plugged into nothing
      const u = t - p2;
      ctx.fillStyle = PAL.grass; ctx.fillRect(0, 0, W, H);
      vgrad(ctx, 0, 0, W, 360, [[0, '#a9bfd6'], [1, '#d9d1c8']]);
      box(ctx, 0, 340, W, 30, '#7ea566', 0, null, 0);
      withCamera(ctx, { x: W / 2, y: H / 2, zoom: 1 + u * 0.04 }, W, H, c => {
        box(c, 680, 560, 380, 300, '#9b6b43', 10, INK, 4); box(c, 700, 640, 340, 16, '#7e5534', 3, INK, 2);
        box(c, 840, 380, 28, 190, '#d8cfc0', 6, INK, 3); poly(c, [[740, 400], [970, 400], [920, 250], [790, 250]], '#f2e3c4', INK, 4);
        c.beginPath(); c.moveTo(860, 560); c.bezierCurveTo(880, 900, 1200, 760, 1260, 950); c.strokeStyle = INK; c.lineWidth = 6; c.stroke();
        box(c, 1240, 930, 60, 40, '#f4f4f0', 6, INK, 3); line(c, 1260, 970, 1260, 990, INK, 4); line(c, 1282, 970, 1282, 990, INK, 4);
      });
    }
  } });

// ---------------- Beat 4: three per cent ----------------
add({ name: 'b04_phone', beat: 4, lines: [{ cue: 4, pre: 0.2 }], lead: 0.2, tail: 0.9, transIn: { type: 'cut' }, grade: G.dawnDay,
  desc: 'MCU: phone face-up on his chest, rising and falling. Battery zooms in: red, 3%. Low-battery chime.',
  sfx: [{ t: S => S.ph(4, 1) + 0.5, name: 'low_battery', gain: -12 }],
  draw(ctx, t, S) {
    const zb = S.ph(4, 1) - 0.1, zu = ease.inOut3(clamp((t - zb) / 0.8)), breathe = Math.sin(t * 1.5) * 10;
    withCamera(ctx, { x: lerp(0, 0, zu), y: lerp(0, -40, zu), zoom: lerp(1, 3.1, zu), t }, W, H, c => {
      c.fillStyle = '#9a9ca3'; c.fillRect(-2000, -2000, 4000, 4000); // grey T-shirt chest
      c.strokeStyle = 'rgba(0,0,0,0.12)'; c.lineWidth = 8; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(-1200, -300 + i * 160 + breathe); c.quadraticCurveTo(0, -200 + i * 150 + breathe, 1200, -320 + i * 170 + breathe); c.stroke(); }
      // duvet edge at bottom
      c.beginPath(); c.moveTo(-1200, 330 + breathe * 0.5); c.quadraticCurveTo(0, 280, 1200, 340); c.lineTo(1200, 1200); c.lineTo(-1200, 1200); c.closePath(); shape(c, '#e8eef8', INK, 4);
      phone(c, 0, breathe, { w: 300, h: 600, a: -0.08, screen: SCREENS.battery(3, Math.floor(t * 3) % 2 && t > zb + 0.5) });
    });
  } });

// ---------------- Beat 5: the taxi, the stare, the photo ----------------
function islandBed(opts) { return c => personInBed(c, C.JONAH, 700, 760, { s: 1, ...opts }); }
add({ name: 'b05_taxi', beat: 5, lines: [{ cue: 5, pre: 0.3 }], lead: 0.2, tail: 0.3, transIn: { type: 'cut' }, grade: G.dawnDay,
  desc: 'Street level: a taxi pulls up and stops beside the bed. The driver stares.',
  sfx: [{ t: 0.1, name: 'car_approach_brake', gain: -8 }],
  draw(ctx, t, S) {
    const stopT = S.ph(5, 0) + 1.1, tx = lerp(2300, 1180, ease.out3(clamp((t + 0.2) / (stopT + 0.2))));
    streetSide(ctx, { x: 960, y: 560, zoom: 1.02, t }, { t, palette: 'dawn', lightState: 'amber',
      island: islandBed({ mode: 'lie', p: { face: { blink: blinkAt(t, 3), look: [0.4, -0.5] } } }),
      traffic: c => {
        const d = carSide(c, tx, 875, { type: 'taxi', color: '#f2c64a', facing: -1, wheel: tx / 30, s: 1.05 });
        drawFigure(c, C.DRIVER, pose({ x: d.win[0] + 6, y: d.win[1] + 80, scale: 0.62, hideLegs: true, facing: -1, headTurn: t > stopT + 0.3 ? -0.9 : 0.6, face: { wide: t > stopT + 0.3 ? 0.4 : 0, look: [t > stopT + 0.3 ? -1 : 0, 0] } }));
      } });
  } });
add({ name: 'b05_stare', beat: 5, lines: [{ cue: 6, pre: 0.6 }], lead: 0, tail: 0.6, transIn: { type: 'cut' }, grade: G.dawnDay,
  desc: 'Reaction cuts: the driver stares; Jonah, head on the pillow, stares back.',
  draw(ctx, t, S) {
    if (t < 0.75) { // driver CU through the window
      vgrad(ctx, 0, 0, W, H, [[0, '#f2c64a'], [1, '#d9ab2e']]);
      box(ctx, 300, 140, 1320, 720, '#bfe0f0', 30, INK, 6);
      clipRect(ctx, 300, 140, 1320, 720, () => { vgrad(ctx, 300, 140, 1320, 720, [[0, '#cfe4ef'], [1, '#9fbfd2']]); head(ctx, C.DRIVER, 960, 560, 260, { facing: -1, headTurn: -0.2, face: { wide: 0.4, look: [-0.6, 0.3] } }); });
    } else { // Jonah stares back
      ctx.fillStyle = '#fbfbf8'; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = '#dde2e8'; ctx.lineWidth = 7; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(0, 200 + i * 200); ctx.quadraticCurveTo(900, 120 + i * 210, W, 230 + i * 190); ctx.stroke(); }
      head(ctx, C.JONAH, 920, 520, 270, { rot: -Math.PI / 2 + 0.1, headTurn: 0.6, face: { look: [1, 0], blink: t > S.dur - 0.5 ? blinkAt(t, 2, 0.6) : 0, smile: 0 } });
    }
  } });
add({ name: 'b05_selfie', beat: 5, lines: [{ cue: 7, pre: 0.2 }], lead: 0.1, tail: 0.5, transIn: { type: 'cut' }, grade: G.dawnDay,
  desc: 'He sits up, grabs the phone and in one motion snaps a selfie with the roundabout behind him. Peace sign without thinking.',
  sfx: [{ t: S => S.cue(7).end + 0.1, name: 'shutter', gain: -6 }, { t: 0.3, name: 'duvet_rustle', gain: -16 }],
  draw(ctx, t, S) {
    const sit = ease.outBack(clamp((t - 0.3) / 0.7)), raise = ease.inOut(clamp((t - S.ph(7, 1) + 0.4) / 0.8)), snap = S.cue(7).end + 0.1;
    const peace = ease.out(clamp((t - snap + 0.6) / 0.35));
    streetSide(ctx, { x: 700 + raise * 30, y: 640, zoom: 2.7, t }, { t, palette: 'dawn',
      island: c => personInBed(c, C.JONAH, 700, 760, { mode: sit > 0.5 ? 'sit' : 'lie', p: sit > 0.5 ? {
        lean: lerp(0.3, -0.05, sit), headTurn: lerp(0.3, 0.0, raise), face: { look: [0, -0.2 * raise], smile: 0.15 * peace, blink: blinkAt(t, 5) },
        arms: { F: { s: lerp(0.5, 2.35, raise), e: lerp(1.4, 0.15, raise) }, B: { s: lerp(-0.1, 2.75, peace), e: lerp(0.3, -0.5, peace) } },
        hold: { F: (c2, h) => phone(c2, h[0] + 6, h[1] - 8, { w: 20, h: 40, a: 0.1 + raise * 0.4 }), B: peace > 0.5 ? (c2, h) => { line(c2, h[0], h[1], h[0] - 6, h[1] - 16, INK, 3); line(c2, h[0], h[1], h[0] + 4, h[1] - 17, INK, 3); } : null },
      } : { face: { look: [0, -1] } } }),
      traffic: c => laneTraffic(c, t + 30, { density: 0.7 }) });
    if (t > snap && t < snap + 0.18) { ctx.fillStyle = `rgba(255,255,255,${0.9 - (t - snap) * 5})`; ctx.fillRect(0, 0, W, H); }
  } });
add({ name: 'b05_freeze', beat: 5, dur: 1.6, transIn: { type: 'cut' }, grade: { sat: 0.55, tint: '#7d8fa8', tintAmt: 0.2, vignette: 0.45 },
  desc: 'Freeze-frame on the peace-sign selfie, held one beat, slightly desaturated.',
  draw(ctx, t) {
    ctx.fillStyle = '#1d2027'; ctx.fillRect(0, 0, W, H);
    const s = 1 + t * 0.02;
    ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(s, s); ctx.rotate(-0.025);
    box(ctx, -520, -440, 1040, 880, '#f7f7f4', 10, INK, 5);
    clipRect(ctx, -490, -410, 980, 740, () => { ctx.translate(-490, -410); CLIPS.selfie(ctx, 980, 740); });
    ctx.restore();
  } });

// ---------------- Beat 6: the first swipe ----------------
add({ name: 'b06_post', beat: 6, lines: [{ cue: 8, pre: 0.25 }], lead: 0.1, tail: 0.8, transIn: { type: 'cut' }, grade: G.dawnDay,
  desc: 'Close-up on his thumb: taps POST, refreshes, checks for likes, then swipes up the feed.',
  sfx: [{ t: S => S.ph(8, 0) + 0.25, name: 'tap', gain: -10 }, { t: S => S.ph(8, 1) + 0.1, name: 'refresh', gain: -14 }, { t: S => S.cue(8).end + 0.25, name: 'swipe', gain: -10 }],
  draw(ctx, t, S) {
    vgrad(ctx, 0, 0, W, H, [[0, '#b7c3cf'], [1, '#8d97a3']]);
    const p0 = S.ph(8, 0) + 0.25, p1 = S.ph(8, 1), p2 = S.ph(8, 2), sw = S.cue(8).end + 0.2;
    const postBtn = t < p0 + 0.35 ? (t > p0 ? 2 : 1) : 0, refresh = t > p1 && t < p1 + 1.1 ? 1 : 0;
    const scroll = ease.inOut(clamp((t - sw) / 0.5)) * 1.0;
    const likes = 0;
    phone(ctx, 960, 560, { w: 520, h: 1040, a: -0.04, screen: SCREENS.feed(t, { posted: t > p0 + 0.3, refresh, likes, postBtn, scroll }) });
    // thumb
    let tx = 1080, ty = 1000, ang = -0.55;
    if (t < p0 + 0.3) { const d = Math.max(0, 1 - Math.abs(t - p0) * 5); tx = lerp(1160, 1000, clamp((t + 0.2) / 0.5)); ty = 760 + (1 - d) * 40; }
    else if (t < p1 + 0.6) { const u = clamp((t - p1) / 0.5); tx = 990; ty = lerp(380, 640, ease.inOut(u)); }
    else if (t < sw) { tx = 1040 + Math.sin(t * 2) * 10; ty = 520; }
    else { const u = clamp((t - sw) / 0.5); tx = 1010; ty = lerp(860, 360, ease.inOut(u)); }
    thumb(ctx, tx, ty, 1.5, ang);
  } });
add({ name: 'b06_lurch', beat: 6, lines: [{ cue: 9, pre: 0.5 }, { cue: 10, pre: 0.45 }, { cue: 11, pre: 0.3 }], lead: 0.2, tail: 0.6, transIn: { type: 'cut' }, grade: G.dawnDay,
  desc: 'Wide: the bed lurches forward one stride; its front legs drop off the kerb. A taxi swerves round, horn blaring, driver shaking a fist. Jonah grabs the headboard.',
  sfx: [{ t: S => S.cue(9).start - 0.1, name: 'bed_scrape', gain: -6 }, { t: S => S.cue(10).start + 0.25, name: 'thunk', gain: -4 }, { t: S => S.cue(11).start + 0.1, name: 'tyre_screech', gain: -10 }, { t: S => S.cue(11).start + 0.3, name: 'long_horn', gain: -8 }],
  draw(ctx, t, S) {
    const m1 = S.cue(9).start - 0.1, m2 = S.cue(10).start + 0.1, sx = S.cue(11).start - 0.2;
    const stride = ease.outBack(clamp((t - m1) / 0.45)), drop = ease.out3(clamp((t - m2) / 0.18));
    const by = 760 + stride * 70 + drop * 26, tilt = drop * 0.05, bx = 700 + stride * 20;
    const grab = ease.out(clamp((t - S.ph(11, 1) - 0.2) / 0.3));
    const shake = (t > m1 && t < m1 + 0.35 ? 10 : 0) + (t > m2 && t < m2 + 0.3 ? 16 : 0);
    const u = (t - sx) / 2.0, txs = lerp(2400, -600, clamp(u)), swerve = Math.sin(clamp(u) * Math.PI) * 120;
    streetSide(ctx, { x: 960, y: 600, zoom: 1.05, shake, t }, { t, palette: 'dawn',
      island: c => personInBed(c, C.JONAH, bx, by, { s: 1, mode: 'sit', bed: { legDrop: 0, tilt },
        p: { lean: -0.04 + stride * 0.1 - drop * 0.08, face: { wide: clamp(stride + grab), mouth: drop * 0.4, worry: stride, blink: blinkAt(t, 7) }, headTurn: 0.4,
          arms: { F: { s: lerp(0.6, 2.2, grab), e: lerp(1.4, -1.6, grab) }, B: { s: 0.4, e: 1.4 } },
          hold: { B: (c2, h) => phone(c2, h[0] + 4, h[1] - 6, { w: 20, h: 40, a: 0.5 }) } } }),
      traffic: c => {
        if (u > -0.1 && u < 1.1) {
          const d = carSide(c, txs, 1010 + swerve * 0.3, { type: 'taxi', color: '#f2c64a', facing: -1, wheel: txs / 30, s: 1.15 });
          drawFigure(c, C.DRIVER, pose({ x: d.win[0], y: d.win[1] + 92, scale: 0.68, hideLegs: true, facing: -1, face: { brow: -1, mouth: 0.6 + Math.sin(t * 20) * 0.2 }, arms: { F: { s: 2.5 + Math.sin(t * 18) * 0.3, e: 0.6 } } }));
        }
      } });
  } });

// ---------------- Beat 7: the test swipe ----------------
add({ name: 'b07_test', beat: 7, lines: [{ cue: 12, pre: 1.6 }], lead: 0.2, tail: 0.5, transIn: { type: 'cut' }, grade: G.dawnDay,
  desc: 'Close: his wide eyes go from the phone to the road and back. He holds the phone away; his thumb shakes as it moves up. Swipe.',
  music: { cue: 'tense_note', at: 0.1, len: S => S.dur + 2.2 },
  sfx: [{ t: S => S.cue(12).start + 0.15, name: 'swipe', gain: -12 }],
  draw(ctx, t, S) {
    const sw = S.cue(12).start + 0.1;
    vgrad(ctx, 0, 0, W, H, [[0, '#a8b6c6'], [1, '#d9d2c8']]);
    ctx.fillStyle = '#86b06e'; ctx.fillRect(0, 760, W, 400);
    const look = t < 0.7 ? [0.8, 0.6] : t < 1.3 ? [-1, 0.2] : t < 1.8 ? [0.8, 0.6] : [0.9, 0.5];
    const j = bust(ctx, C.JONAH, 760, 1160, 4.3, { headTurn: 0.25, lean: -0.05, face: { wide: 1, look, worry: 0.8, blink: blinkAt(t, 9, 4) },
      arms: { F: { s: 1.25, e: 0.35 }, B: { s: 0.2, e: 0.3 } } });
    const shake = t < sw ? Math.sin(t * 40) * 4 : 0, up = ease.inOut(clamp((t - 0.6) / (sw - 0.6)));
    const hx = j.handF[0] + 60 + shake, hy = j.handF[1] - 170;
    phone(ctx, hx, hy, { w: 210, h: 420, a: 0.08, screen: SCREENS.feed(t, { scroll: 1 + ease.inOut(clamp((t - sw) / 0.4)) }) });
    thumb(ctx, hx + 80 + shake, hy + lerp(220, 20, up) + (t > sw ? -120 * ease.inOut(clamp((t - sw) / 0.3)) : 0), 0.8, -0.4);
  } });
add({ name: 'b07_lane', beat: 7, lines: [{ cue: 13, pre: 0.4 }, { cue: 14, pre: 0.25 }, { cue: 15, pre: 0.1 }, { cue: 16, pre: 0.35 }], lead: 0.1, tail: 0.9, transIn: { type: 'cut' }, grade: G.dawnDay,
  desc: 'Wide: the bed slides another stride into the next lane. A van brakes hard. The driver leans out: "Stop!" Jonah drops the phone. The bed stops.',
  sfx: [{ t: S => S.cue(13).start - 0.1, name: 'bed_scrape', gain: -6 }, { t: S => S.cue(13).start + 0.4, name: 'van_brake', gain: -6 }, { t: S => S.ph(16, 0) + 0.45, name: 'phone_drop_duvet', gain: -10 }],
  draw(ctx, t, S) {
    const m = S.cue(13).start - 0.1, st = ease.outBack(clamp((t - m) / 0.5)), vb = S.cue(13).start + 0.3;
    const vx = lerp(-800, 420, ease.out3(clamp((t - vb + 0.6) / 1.0)));
    const shout = S.clips('DRIVER'), mo = M.mouthAt(shout, t), drop = clamp((t - S.ph(16, 0) - 0.2) / 0.4);
    const by = 856 + st * 120;
    streetSide(ctx, { x: 960, y: 640, zoom: 1.0, shake: t > m && t < m + 0.3 ? 9 : 0, t }, { t, palette: 'dawn',
      traffic: c => {
        const d = carSide(c, vx, 1030, { type: 'van', color: '#e6e2d8', facing: 1, wheel: vx / 30, s: 1.15, light: true });
        drawFigure(c, C.VAN_DRIVER, pose({ x: d.win[0] + 10, y: d.win[1] + 74, scale: 0.7, hideLegs: true, facing: 1, lean: M.speaking(shout, t) ? 0.25 : 0, face: { brow: -1, mouth: mo, wide: 0.3 }, arms: { F: { s: M.speaking(shout, t) ? 2.0 : 0.5, e: 0.4 } } }));
        personInBed(c, C.JONAH, 760, by, { s: 1.05, mode: 'sit', bed: { tilt: 0.03 },
          p: { lean: 0.05, headTurn: t > vb ? -0.6 : 0.3, face: { wide: 1, worry: 1, mouth: 0.2, look: [t > vb ? -1 : 0.5, 0] },
            arms: { F: { s: lerp(1.3, 0.7, drop), e: lerp(0.2, 0.9, drop) }, B: { s: 2.2, e: -1.6 } },
            hold: { F: drop < 0.2 ? (c2, h) => phone(c2, h[0] + 6, h[1] - 6, { w: 20, h: 40, a: 0.3 }) : null } } });
        if (drop >= 0.2) phone(c, 760 + 40 * 1.05, by - 96 * 1.05 + lerp(-50, 0, ease.in(clamp(drop * 1.4))), { w: 22, h: 44, a: 1.3 });
      } });
  } });

// ---------------- Beat 8: the woman across the roundabout ----------------
function womanBed(c, x, y, s, t, mouth = 0, look = [0, 0], extra = {}) {
  return personInBed(c, C.WOMAN, x, y, { s, mode: 'sit', bed: { duvet: '#f3e4ea', duvetPattern: '#e2c3cf' },
    p: { facing: -1, headTurn: 0.3, lean: -0.08, face: { mouth, worry: 0.6, brow: 0.3, look, blink: blinkAt(t, 11) },
      arms: { F: { s: 0.5, e: 1.3 }, B: { s: -1.45, e: -0.05 } },
      hold: { B: (c2, h) => { phone(c2, h[0] - 2, h[1] + 22, { w: 18, h: 36, a: 0.05 }); line(c2, h[0] - 3, h[1] + 2, h[0] - 3, h[1] + 8, INK, 2); line(c2, h[0] + 3, h[1] + 2, h[0] + 3, h[1] + 8, INK, 2); } }, ...extra } });
}
function passingCars(ctx, t, seed = 1) { // big blurred cars crossing the foreground
  const cols = ['#d24b3e', '#3f6fb5', '#2f3038', '#e6e2d8'];
  for (let k = 0; k < 2; k++) {
    const period = 3.2 + k * 1.3, ph = ((t + seed * 0.7 + k * 1.6) % period) / 0.55;
    if (ph < 1) { const x = lerp(W + 900, -900, ph); ctx.save(); ctx.globalAlpha = 0.95; carSide(ctx, x, H + 260, { s: 3.4, color: cols[(k + seed) % 4], facing: -1, wheel: x / 40 }); ctx.restore(); }
  }
}
add({ name: 'b08_wide', beat: 8, lines: [{ cue: 17, pre: 0.4 }], lead: 0.35, tail: 0.4, transIn: { type: 'whip', dur: 0.4 }, grade: G.dawnDay,
  desc: 'Whip pan across the roundabout: a second bed. A woman in a dressing gown, towel on her head, holds her phone at arm\'s length between two fingers.',
  sfx: [{ t: 0, name: 'whip', gain: -8 }],
  draw(ctx, t, S) {
    streetSide(ctx, { x: 1000 + t * 6, y: 600, zoom: 1.0, t }, { t, palette: 'dawn', seed: 9, farSide: true,
      island: c => womanBed(c, 1080, 760, 1.0, t, 0, [-0.5, 0]),
      traffic: c => laneTraffic(c, t + 12, { seed: 8, density: 1.1 }) });
  } });
add({ name: 'b08_woman1', beat: 8, lines: [{ cue: 18, pre: 0.25 }], lead: 0.2, tail: 0.35, transIn: { type: 'cut' }, grade: G.dawnDay,
  draw(ctx, t, S) {
    streetSide(ctx, { x: 1060, y: 640, zoom: 2.4, t }, { t, palette: 'dawn', seed: 9, farSide: true, island: c => womanBed(c, 1080, 760, 1.0, t, M.mouthAt(S.clips('WOMAN'), t), [-1, 0]) });
    passingCars(ctx, t, 1);
  } });
add({ name: 'b08_jonah1', beat: 8, lines: [{ cue: 19, pre: 0.2 }], lead: 0.2, tail: 0.3, transIn: { type: 'cut' }, grade: G.dawnDay,
  draw(ctx, t, S) {
    const nod = Math.sin(clamp((t - S.cue(19).start) / 0.6) * Math.PI * 2) * 0.18 * (t > S.cue(19).start ? 1 : 0);
    streetSide(ctx, { x: 760, y: 820, zoom: 2.3, t }, { t, palette: 'dawn', seed: 3,
      traffic: c => jonahStranded(c, t, { headTilt: nod, look: [1, 0] }) });
    passingCars(ctx, t, 2);
  } });
add({ name: 'b08_woman2', beat: 8, lines: [{ cue: 20, pre: 0.15 }], lead: 0.15, tail: 0.3, transIn: { type: 'cut' }, grade: G.dawnDay,
  draw(ctx, t, S) {
    streetSide(ctx, { x: 1060, y: 640, zoom: 2.6, t }, { t, palette: 'dawn', seed: 9, farSide: true, island: c => womanBed(c, 1080, 760, 1.0, t, M.mouthAt(S.clips('WOMAN'), t), [-1, 0.3], { lean: 0.05 }) });
    passingCars(ctx, t, 3);
  } });
add({ name: 'b08_jonah2', beat: 8, lines: [{ cue: 21, pre: 0.15 }], lead: 0.15, tail: 0.3, transIn: { type: 'cut' }, grade: G.dawnDay,
  draw(ctx, t, S) {
    streetSide(ctx, { x: 760, y: 820, zoom: 2.5, t }, { t, palette: 'dawn', seed: 3,
      traffic: c => jonahStranded(c, t, { mouth: M.mouthAt(S.clips('JONAH'), t), look: [1, 0], thumbOn: true }) });
  } });
add({ name: 'b08_woman3', beat: 8, lines: [{ cue: 22, pre: 0.2 }], lead: 0.2, tail: 0.25, transIn: { type: 'cut' }, grade: G.dawnDay,
  draw(ctx, t, S) {
    streetSide(ctx, { x: 1060, y: 640, zoom: 2.8, t }, { t, palette: 'dawn', seed: 9, farSide: true, island: c => womanBed(c, 1080, 760, 1.0, t, M.mouthAt(S.clips('WOMAN'), t), [-1, 0.4], { headTilt: -0.12 }) });
  } });
add({ name: 'b08_facedown', beat: 8, dur: 2.6, transIn: { type: 'cut' }, grade: G.dawnDay,
  desc: 'He looks down: his thumb is resting on the screen. He slowly lowers the phone face down on the duvet.',
  sfx: [{ t: 1.9, name: 'phone_facedown', gain: -14 }],
  draw(ctx, t) {
    const look = ease.inOut(clamp((t - 0.2) / 0.5)), flip = ease.inOut(clamp((t - 1.0) / 1.0));
    streetSide(ctx, { x: 790, y: 760, zoom: lerp(2.5, 2.9, t / 3), t }, { t, palette: 'dawn', seed: 3,
      traffic: c => jonahStranded(c, t, { look: [0.6, lerp(0, 1, look)], thumbOn: flip < 0.1, flip }) });
  } });
// Jonah sitting in his bed out in the lane (after the two strides). Phone on the duvet under his hand.
function jonahStranded(c, t, { headTilt = 0, mouth = 0, look = [0, 0], thumbOn = false, flip = 0 } = {}) {
  const x = 760, y = 976, s = 1.05;
  personInBed(c, C.JONAH, x, y, { s, mode: 'sit', bed: { tilt: 0.03 },
    p: { headTilt, lean: 0.12, headTurn: 0.45, face: { mouth, look, worry: 0.4, blink: blinkAt(t, 13) }, arms: { F: { s: 0.75 + flip * 0.1, e: 0.95 - flip * 0.2 }, B: { s: 0.3, e: 0.7 } } } });
  const px = x + 52 * s, py = y - 92 * s;
  phone(c, px, py - flip * 16, { w: 22, h: 44, a: 1.45 + flip * 0.2, faceDown: flip > 0.55, screen: SCREENS.feed(t, { scroll: 2 }) });
  if (thumbOn) circle(c, px + 4, py - 4, 5, '#fff', INK, 1.5);
}

// ---------------- Beat 9: the city montage ----------------
function montageBed(ctx, kind, t) {
  if (kind === 'clock') {
    vgrad(ctx, 0, 0, W, H, [[0, '#b9cde0'], [1, '#e6ddd0']]);
    box(ctx, 700, 120, 520, 1200, '#b8a993', 0, INK, 4); poly(ctx, [[680, 130], [960, -200], [1240, 130]], '#8c7b66', INK, 4);
    const tick = clamp((t - 0.4) / 0.25);
    wallClock(ctx, 960, 470, 190, 6 + tick, lerp(59, 60, tick) % 60);
    for (let i = 0; i < 3; i++) box(ctx, 780 + i * 130, 760, 80, 160, '#6d5f4f', 40, INK, 3);
  } else if (kind === 'fountain') {
    vgrad(ctx, 0, 0, W, H, [[0, '#d9d4cc'], [1, '#c5bfb5']]);
    for (let i = 0; i < 5; i++) box(ctx, i * 420 - 60, 160, 360, 420, ['#e7c9a4', '#cfd8e0', '#e0b6b6', '#d2dcc6', '#e7c9a4'][i], 6, INK, 3);
    ellipse(ctx, 960, 860, 760, 170, '#d7d3cb', INK, 4); ellipse(ctx, 960, 850, 690, 130, '#7fc0e0', INK, 3);
    personInBed(ctx, C.EXTRA('#6a5acd'), 960, 860, { s: 1.4, mode: 'lie', p: { face: { blink: 1, mouth: 0.2 + Math.abs(Math.sin(t * 2.4)) * 0.3 } } });
    for (let i = 0; i < 14; i++) { const u = ((t * 1.3 + i / 14) % 1); circle(ctx, 960 + Math.sin(i * 2.1) * u * 300, 520 - Math.sin(u * Math.PI) * 300 + u * 260, 9, 'rgba(200,235,250,0.85)', null, 0); }
    box(ctx, 945, 400, 30, 300, '#bfc5cc', 8, INK, 3);
    text(ctx, 'z', 1180 + Math.sin(t * 2) * 10, 560 - (t * 40 % 80), { size: 54, color: '#3a3d46', weight: 800 });
  } else if (kind === 'carpark') {
    ctx.fillStyle = '#8d9097'; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 8; i++) { line(ctx, 80 + i * 260, 120, 80 + i * 260, 980, '#f0eee6', 8); }
    carTop(ctx, 470, 340, Math.PI / 2, { color: '#3f6fb5', len: 340, wid: 160 }); carTop(ctx, 1510, 700, Math.PI / 2, { color: '#d24b3e', len: 340, wid: 160 });
    bedTop(ctx, 990, 540, Math.PI / 2 + 0.05, { s: 1.05, sleeper: c => drawFigure(c, C.EXTRA('#c76b2c'), pose({ x: 30, y: 0, rot: -Math.PI / 2, scale: 0.95, hideLegs: true, headTurn: 0, face: { wide: 0.6, look: [0.5, -0.5] } })) });
  } else if (kind === 'pitch') {
    vgrad(ctx, 0, 0, W, H, [[0, '#a9cbe3'], [0.4, '#e6eef2'], [0.41, '#79ac5e'], [1, '#6aa053']]);
    for (let i = 0; i < 6; i++) { ctx.fillStyle = i % 2 ? '#74a85a' : '#6aa053'; ctx.fillRect(i * 340, 445, 340, 640); }
    line(ctx, 0, 700, W, 700, '#f2f2ea', 8); ellipse(ctx, 960, 760, 300, 90, null, '#f2f2ea', 8);
    poly(ctx, [[1600, 460], [1860, 460], [1860, 620], [1600, 620]], null, '#f2f2ea', 8);
    personInBed(ctx, C.EXTRA('#4f8f6a'), 900, 820, { s: 1.15, mode: 'sit', p: { face: { wide: 1, look: [1, -0.3], mouth: 0.4 }, headTurn: 0.5, arms: { F: { s: 0.4, e: 1.4 }, B: { s: 2.4, e: 0.2 } } } });
    circle(ctx, 1260, 860 - Math.abs(Math.sin(t * 4)) * 40, 26, '#fff', INK, 3);
  }
}
add({ name: 'b09_montage', beat: 9, lines: [{ cue: 23, pre: 1.0 }], lead: 0.3, tail: 0.35, transIn: { type: 'black', dur: 0.6 }, grade: G.day,
  music: { cue: 'plucky', at: 1.2, len: S => S.dur },
  desc: 'Church clock hits 7:00, one bell. Quick cuts: a man asleep and snoring in a bed in the shopping-centre fountain; a car park; a football pitch.',
  sfx: [{ t: 0.6, name: 'church_bell', gain: -8 }, { t: S => S.ph(23, 2), name: 'fountain', gain: -14, dur: 1.9 }, { t: S => S.ph(23, 2) + 0.6, name: 'snore', gain: -12 }],
  draw(ctx, t, S) {
    const k = t < S.ph(23, 2) - 0.1 ? 'clock' : t < S.ph(23, 3) - 0.05 ? 'fountain' : t < S.ph(23, 4) - 0.05 ? 'carpark' : 'pitch';
    const local = t - ({ clock: 0, fountain: S.ph(23, 2), carpark: S.ph(23, 3), pitch: S.ph(23, 4) })[k];
    withCamera(ctx, { x: W / 2, y: H / 2, zoom: 1 + local * 0.03 }, W, H, c => montageBed(c, k, local));
  } });
add({ name: 'b09_split', beat: 9, lines: [{ cue: 24, pre: 0.3 }], lead: 0.2, tail: 1.3, transIn: { type: 'cut' }, grade: G.day,
  desc: 'Split screen: she wakes in a field with a cow staring; he wakes outside a petrol station. Both reach for the empty side of the bed, then look at each other\'s half. 11 KM.',
  sfx: [{ t: S => S.cue(24).start + 1.0, name: 'cow_moo', gain: -16 }, { t: S => S.cue(24).end + 0.1, name: 'text_pop', gain: -12 }],
  draw(ctx, t, S) {
    const reach = ease.inOut(clamp((t - 1.0) / 0.8)), look = ease.inOut(clamp((t - 3.0) / 0.5));
    clipRect(ctx, 0, 0, W / 2 - 6, H, () => {
      vgrad(ctx, 0, 0, W / 2, H, [[0, '#a9cbe3'], [0.45, '#e6eef2'], [0.46, '#8ebd6c'], [1, '#79ac5e']]);
      for (let i = 0; i < 4; i++) tree(ctx, 80 + i * 260, 500, { s: 0.6, color: '#6fa15a' });
      // cow
      ctx.save(); ctx.translate(700, 520); box(ctx, -120, -80, 220, 110, '#fbfbf8', 30, INK, 3); circle(ctx, -60, -40, 22, '#2f3038'); circle(ctx, 40, -10, 26, '#2f3038');
      box(ctx, -170, -120, 80, 70, '#fbfbf8', 26, INK, 3); circle(ctx, -150, -95, 6, INK); circle(ctx, -118, -95, 6, INK); for (const lx of [-90, -40, 30, 70]) box(ctx, lx, 20, 18, 70, '#fbfbf8', 4, INK, 2.5); ctx.restore();
      personInBed(ctx, C.EXTRA('#d98fa8'), 420, 900, { s: 1.2, mode: 'sit', p: { headTurn: lerp(0.4, 1, look), face: { wide: 0.5, look: [lerp(-1, 1, look), 0] }, arms: { F: { s: lerp(0.4, 1.5, reach), e: lerp(1.2, 0.1, reach) }, B: { s: 0.2, e: 0.6 } } } });
    });
    clipRect(ctx, W / 2 + 6, 0, W / 2, H, () => {
      vgrad(ctx, W / 2, 0, W / 2, H, [[0, '#a9cbe3'], [0.5, '#e6eef2'], [0.51, '#9b9ea4'], [1, '#85888f']]);
      box(ctx, 1080, 300, 760, 40, '#e64b3c', 4, INK, 3); for (const x of [1140, 1760]) box(ctx, x, 340, 26, 240, '#e6e2d8', 4, INK, 2.5);
      for (const x of [1300, 1560]) { box(ctx, x, 420, 90, 160, '#e6e2d8', 8, INK, 3); box(ctx, x + 16, 440, 58, 40, '#2a2b31', 4, INK, 2); }
      text(ctx, 'FUEL', 1460, 320, { size: 30, color: '#fff', weight: 800 });
      personInBed(ctx, C.EXTRA('#3e5a7a'), 1500, 900, { s: 1.2, mode: 'sit', p: { facing: -1, headTurn: lerp(0.4, 1, look), face: { wide: 0.5, look: [lerp(1, -1, look), 0] }, arms: { F: { s: lerp(0.4, 1.5, reach), e: lerp(1.2, 0.1, reach) }, B: { s: 0.2, e: 0.6 } } } });
    });
    box(ctx, W / 2 - 6, 0, 12, H, '#f3f1ea', 0, INK, 2);
    const pop = ease.outBack(clamp((t - S.cue(24).end + 0.2) / 0.4));
    if (pop > 0) { ctx.save(); ctx.translate(W / 2, 170); ctx.scale(pop, pop); box(ctx, -150, -60, 300, 120, '#1b1b1f', 18, '#f3f1ea', 4); text(ctx, '11 KM', 0, 2, { size: 64, weight: 800, color: '#fff' }); ctx.restore(); }
  } });

// ---------------- Beat 10: the rule ----------------
add({ name: 'b10_rule', beat: 10, lines: [{ cue: 25, pre: 0.4 }, { cue: 26, pre: 0.5 }], lead: 0.2, tail: 1.2, transIn: { type: 'dissolve', dur: 0.5 }, grade: G.cream,
  music: { cue: 'rule', at: 0, stopAt: S => S.ph(26, 1) - 0.05 },
  desc: 'Diagram on cream: a thumb swipes up, a footprint appears, a step. Swipe, step. Then the direction arrow bends, steered by an app icon on a puppeteer\'s string. Music cuts on "The feed decided."',
  sfx: [{ t: S => S.ph(25, 1) + 0.2, name: 'swipe_soft', gain: -14 }, { t: S => S.ph(25, 1) + 0.6, name: 'step_pop', gain: -12 }, { t: S => S.ph(25, 1) + 1.4, name: 'swipe_soft', gain: -14 }, { t: S => S.ph(25, 1) + 1.8, name: 'step_pop', gain: -12 }, { t: S => S.ph(25, 1) + 2.6, name: 'swipe_soft', gain: -14 }, { t: S => S.ph(25, 1) + 3.0, name: 'step_pop', gain: -12 }],
  draw(ctx, t, S) {
    ctx.fillStyle = PAL.cream; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(120,100,70,0.08)'; ctx.lineWidth = 2; for (let x = 0; x < W; x += 60) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); } for (let y = 0; y < H; y += 60) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    const s0 = S.ph(25, 1) + 0.2;
    // swipe -> step, three times
    for (let k = 0; k < 3; k++) {
      const ts = s0 + k * 1.2, u = clamp((t - ts) / 0.4), v = ease.outBack(clamp((t - ts - 0.4) / 0.3));
      if (t > ts - 0.3 && t < ts + 0.8) { // thumb icon swiping up at left
        const y = lerp(760, 520, ease.inOut(u)); limb(ctx, [[300, y + 160], [300, y]], 60, '#fff', INK, 4); line(ctx, 380, 760, 380, 520, 'rgba(27,27,31,0.3)', 6); poly(ctx, [[360, 540], [400, 540], [380, 500]], 'rgba(27,27,31,0.3)', null, 0);
      }
      if (v > 0) { ctx.save(); ctx.translate(720 + k * 280, 860 - k * 60); ctx.scale(v * 0.7, v * 0.7); ellipse(ctx, 0, 0, 40, 64, '#1b1b1f', null, 0); for (let i = 0; i < 5; i++) circle(ctx, -28 + i * 14, -78 - Math.abs(i - 2) * -6, 9, '#1b1b1f', null, 0); ctx.restore(); }
    }
    // stickman stepping along the footprints
    const steps = clamp((t - s0) / 3.6) * 3, ph = Math.floor(steps), fr = steps - ph;
    const sx = 640 + Math.min(steps, 3) * 280, sy = 720 - Math.min(steps, 3) * 60;
    const wk = M.walk(fr * 0.5);
    drawFigure(ctx, C.JONAH, pose({ x: sx, y: sy - 40, scale: 2.0, ...wk, lean: wk.lean, face: { look: [1, 0.2] } }));
    text(ctx, '1 swipe = 1 step', 960, 150, { size: 64, color: '#1b1b1f', weight: 800, alpha: clamp((t - s0 + 0.3) / 0.5) * (1 - clamp((t - S.cue(26).start) / 0.5)) });
    // the direction arrow bends, steered by an app icon on a string
    const b = S.cue(26).start, bu = clamp((t - b) / 1.6), ang = Math.sin(t * 2.2) * 0.9 * ease.inOut(bu);
    if (t > b - 0.2) {
      const ax = 1560, ay = 520;
      ctx.save(); ctx.globalAlpha = clamp((t - b + 0.2) / 0.4); ctx.translate(ax, ay);
      ctx.beginPath(); ctx.moveTo(-300, 120); ctx.quadraticCurveTo(-80, 120 - ang * 200, 60 * Math.cos(ang), -60 + Math.sin(ang) * 120);
      ctx.strokeStyle = '#d2453b'; ctx.lineWidth = 22; ctx.lineCap = 'round'; ctx.stroke();
      ctx.translate(60 * Math.cos(ang), -60 + Math.sin(ang) * 120); ctx.rotate(-0.8 + ang); poly(ctx, [[0, -40], [60, 0], [0, 40]], '#d2453b', null, 0); ctx.restore();
      // app icon puppeteer
      const ix = 1560 + Math.sin(t * 2.2) * 60, iy = 150;
      line(ctx, ix, iy + 60, 1560 + 60 * Math.cos(ang), 520 - 60 + Math.sin(ang) * 120, '#555', 2);
      box(ctx, ix - 60, iy - 60, 120, 120, '#3d7ff5', 28, INK, 4); text(ctx, 'feed', ix, iy, { size: 30, weight: 800, color: '#fff' });
      line(ctx, ix - 90, iy - 90, ix + 90, iy - 90, '#7a5a3c', 10); line(ctx, ix, iy - 90, ix, iy - 60, '#555', 2);
    }
  } });

// ---------------- Beat 11: screen time ----------------
add({ name: 'b11_screentime', beat: 11, lines: [{ cue: 27, pre: 0.3 }, { cue: 28, pre: 0.4 }, { cue: 29, pre: 0.5 }], lead: 0.2, tail: 0.9, transIn: { type: 'cut' }, grade: G.blue,
  desc: 'Close-up on the screen: SCREEN TIME 4h 12m. The number stretches into a road-map line snaking across the city, red pin at the roundabout. His face lit blue.',
  sfx: [{ t: S => S.ph(29, 1), name: 'map_draw', gain: -14 }],
  draw(ctx, t, S) {
    ctx.fillStyle = '#0b0f1a'; ctx.fillRect(0, 0, W, H);
    const m0 = S.ph(29, 1) - 0.2, mu = ease.inOut(clamp((t - m0) / 2.2));
    const zoom = lerp(1, 1.08, clamp((t - S.cue(28).start) / 1.2));
    withCamera(ctx, { x: 960, y: 540, zoom }, W, H, c => {
      phone(c, 960, 540, { w: 540, h: 1080, screen: (c2, w, h) => {
        SCREENS.screenTime(mu)(c2, w, h);
        if (mu > 0) { // map line
          c2.globalAlpha = mu; c2.fillStyle = '#1b2436'; c2.fillRect(0, 0, w, h); c2.strokeStyle = '#2c3954'; c2.lineWidth = 6;
          for (let i = 0; i < 9; i++) { c2.beginPath(); c2.moveTo(0, i * 130); c2.lineTo(w, i * 130 + 60); c2.stroke(); c2.beginPath(); c2.moveTo(i * 70, 0); c2.lineTo(i * 70 - 40, h); c2.stroke(); }
          c2.beginPath(); const n = Math.floor(mu * 120);
          for (let i = 0; i <= n; i++) { const a = i / 120, x = w * (0.5 + Math.sin(a * 17) * 0.3 * Math.cos(a * 5)), y = h * (0.15 + a * 0.7 + Math.sin(a * 23) * 0.05); i ? c2.lineTo(x, y) : c2.moveTo(x, y); }
          c2.strokeStyle = '#ff5a4f'; c2.lineWidth = 8; c2.lineJoin = 'round'; c2.stroke();
          const px = w * 0.5, py = h * 0.15; circle(c2, px, py - 20, 18, '#ff3b30', INK, 3); poly(c2, [[px - 12, py - 10], [px + 12, py - 10], [px, py + 14]], '#ff3b30', INK, 2);
          text(c2, '31 km', w * 0.5, h * 0.93, { size: 54, color: '#fff', weight: 800, alpha: clamp((mu - 0.6) * 3) });
        }
      } });
    });
    glow(ctx, 960, 540, 900, 'rgba(90,140,255,0.25)', 1);
  } });

// ---------------- Beat 12: the phone dies ----------------
add({ name: 'b12_dies', beat: 12, lines: [{ cue: 30, at: 1.0 }], lead: 0, tail: 2.6, transIn: { type: 'cut' }, grade: { tint: '#1e3770', tintAmt: 0.3, vignette: 0.55, sat: 0.85 },
  desc: 'His face lit blue by the screen. The screen flickers and goes black; his face drops into darkness. He looks at it, then shrugs one shoulder, half relieved.',
  sfx: [{ t: 0.55, name: 'power_down', gain: -10 }, { t: 0.9, name: 'city_quiet', gain: -22, dur: 3.2 }],
  draw(ctx, t, S) {
    const off = t > 0.75 ? 1 : (t > 0.45 && Math.floor(t * 30) % 2 ? 0.6 : 0), lit = 1 - off;
    const amb = 0.25 + clamp((t - 1.6) / 1.4) * 0.35; // eyes adjust to morning light again
    vgrad(ctx, 0, 0, W, H, [[0, `rgba(150,165,185,${amb})`], [1, `rgba(120,130,140,${amb})`]]);
    ctx.fillStyle = `rgba(8,10,18,${0.75 - amb * 0.6})`; ctx.fillRect(0, 0, W, H);
    const shrug = Math.sin(clamp((t - 2.0) / 0.7) * Math.PI) * 0.3;
    const j = bust(ctx, C.JONAH, 880, 1240, 4.6, { headTurn: 0.3, lean: -0.02 - shrug * 0.2, headTilt: shrug * 0.3,
      face: { look: [0.6, 0.9], blink: blinkAt(t, 21, 2.5), smile: t > 2.3 ? 0.25 : 0, brow: t > 2.0 ? 0.4 : 0 },
      light: lit > 0.05 ? { color: 'rgba(80,140,255,0.95)', alpha: 0.85 * lit, dx: 0.3, dy: 0.8, mode: 'multiply' } : null,
      arms: { F: { s: 0.9 + shrug, e: 1.4 }, B: { s: 0.2, e: 0.5 } } });
    if (lit > 0) glow(ctx, 1260, 980, 520, 'rgba(110,160,255,0.55)', lit);
  } });

module.exports = SHOTS;
