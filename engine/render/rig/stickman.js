'use strict';
// Reusable stickman rig: white body, thin ink outline, optional clothing, hair and accessories.
// Angles are radians measured from straight down; positive = towards the facing direction.
const { INK, limb, circle, ellipse, line, poly } = require('../core/draw');
const { clamp, lerp } = require('../core/math');

const P = { torso: 78, head: 30, neck: 5, upper: 38, fore: 36, thigh: 50, shin: 48, limbW: 9, edge: 2.4 };

const DEFAULT_POSE = () => ({
  x: 0, y: 0, scale: 1, rot: 0, facing: 1, lean: 0, headTilt: 0, headTurn: 0.35, alpha: 1,
  arms: { F: { s: 0.12, e: 0.18 }, B: { s: -0.08, e: 0.15 } },
  legs: { F: { h: 0.08, k: 0.02 }, B: { h: -0.08, k: 0.02 } },
  face: { blink: 0, look: [0, 0], mouth: 0, smile: 0.1, brow: 0, worry: 0, wide: 0, squint: 0 },
  hideLegs: false, hideBody: false, hold: {}, light: null, cape: null,
});

function pose(over = {}) {
  const p = DEFAULT_POSE();
  for (const k in over) {
    if (over[k] && typeof over[k] === 'object' && !Array.isArray(over[k]) && p[k] && typeof p[k] === 'object' && !Array.isArray(p[k]) && typeof over[k] !== 'function') {
      for (const j in over[k]) p[k][j] = (over[k][j] && typeof over[k][j] === 'object' && !Array.isArray(over[k][j])) ? { ...p[k][j], ...over[k][j] } : over[k][j];
    } else p[k] = over[k];
  }
  return p;
}

const dir = (a, f) => [Math.sin(a) * f, Math.cos(a)];
const add = (p, d, l) => [p[0] + d[0] * l, p[1] + d[1] * l];

// Joint positions in figure space (hip at 0,0, y down).
function solve(p, st = {}) {
  const f = p.facing >= 0 ? 1 : -1, h = st.height || 1, T = P.torso * h * (st.torsoScale || 1);
  const neck = [Math.sin(p.lean) * T * f, -Math.cos(p.lean) * T];
  const shoulder = add(neck, dir(p.lean, f), 7);
  const headC = add(neck, [Math.sin(p.lean + p.headTilt) * f, -Math.cos(p.lean + p.headTilt)], P.neck + P.head * (st.headScale || 1));
  const arm = a => {
    const el = add(shoulder, dir(a.s + p.lean, f), P.upper * h);
    const hand = add(el, dir(a.s + a.e + p.lean, f), P.fore * h);
    return { el, hand, ang: a.s + a.e + p.lean };
  };
  const leg = l => {
    const knee = add([0, 0], dir(l.h, f), P.thigh * h * (st.legScale || 1));
    const foot = add(knee, dir(l.h - l.k, f), P.shin * h * (st.legScale || 1));
    return { knee, foot };
  };
  return { f, neck, shoulder, headC, hip: [0, 0], aF: arm(p.arms.F), aB: arm(p.arms.B), lF: leg(p.legs.F), lB: leg(p.legs.B) };
}

function drawLeg(ctx, L, w, col, bottom, isBack) {
  const dash = bottom && bottom.stripe ? { pattern: [7, 7], color: isBack ? shade(bottom.stripe, -0.12) : bottom.stripe } : null;
  limb(ctx, [[0, 0], L.knee, L.foot], w * (bottom && bottom.width || 1), col, INK, P.edge, dash);
  if (bottom && bottom.barefoot) {
    const fx = L.foot[0], fy = L.foot[1];
    ellipse(ctx, fx + 4 * Math.sign(L.foot[0] - L.knee[0] || 1), fy + 2, 8, 4.5, '#fff', INK, 2);
  }
}

function drawArm(ctx, J, A, w, col, st, isBack) {
  const sleeve = st.top && st.top.sleeve;
  if (sleeve === 'long') limb(ctx, [J.shoulder, A.el, A.hand], w * 1.25, isBack ? shade(st.top.color, -0.12) : st.top.color);
  else {
    limb(ctx, [J.shoulder, A.el, A.hand], w, col);
    if (sleeve === 'short') {
      const mid = [lerp(J.shoulder[0], A.el[0], 0.55), lerp(J.shoulder[1], A.el[1], 0.55)];
      limb(ctx, [J.shoulder, mid], w * 1.5, isBack ? shade(st.top.color, -0.12) : st.top.color);
    }
  }
  // hand
  circle(ctx, A.hand[0], A.hand[1], w * 0.62, isBack ? (st.back || '#dcdce2') : (st.skin || '#fff'), INK, 2);
  const held = isBack ? 'B' : 'F';
  if (J._hold && J._hold[held]) J._hold[held](ctx, A.hand, A.ang);
}

function drawHead(ctx, J, p, st) {
  const [hx, hy] = J.headC, R = P.head * (st.headScale || 1), f = J.f;
  ctx.save(); ctx.translate(hx, hy); ctx.rotate((p.lean + p.headTilt) * f);
  if (st.hairBack) st.hairBack(ctx, R, f, p);
  circle(ctx, 0, 0, R, st.skin || '#fff', INK, P.edge);
  drawFace(ctx, R, f, p.face, p.headTurn, st);
  if (p.light) { // coloured light falling on the face (phone glow, lamp)
    ctx.save(); ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.clip();
    const g = ctx.createRadialGradient(p.light.dx * R, p.light.dy * R, 0, p.light.dx * R, p.light.dy * R, R * 2.2);
    g.addColorStop(0, p.light.color); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = p.light.alpha; ctx.globalCompositeOperation = p.light.mode || 'multiply';
    ctx.fillStyle = g; ctx.fillRect(-R, -R, R * 2, R * 2); ctx.restore();
  }
  if (st.hair) st.hair(ctx, R, f, p);
  ctx.restore();
}

function drawFace(ctx, R, f, fc, turn, st) {
  const t = clamp(turn, -1, 1) * f, cx = t * R * 0.42, sp = 13 * (1 - Math.abs(t) * 0.55);
  const lx = fc.look[0] * 2.2, ly = fc.look[1] * 2.2, open = clamp(1 - fc.blink) * (1 + fc.wide * 0.45) * (1 - fc.squint * 0.45);
  const ey = -3 - fc.brow * 0.5;
  for (const s of [-1, 1]) {
    const ex = cx + s * sp + lx, eyY = ey + ly;
    if (open < 0.15) line(ctx, ex - 4, eyY, ex + 4, eyY, INK, 2.2);
    else ellipse(ctx, ex, eyY, 3.3 * (1 + fc.wide * 0.2), 4.6 * open, INK, null, 0);
    // brows: raise lifts, worry tilts the inner ends up
    const by = eyY - 10 - fc.brow * 4 - fc.wide * 2, inner = s * -1;
    const bx1 = ex - 5, bx2 = ex + 5;
    const y1 = by + (inner < 0 ? -fc.worry * 4 : fc.worry * 1.5), y2 = by + (inner > 0 ? -fc.worry * 4 : fc.worry * 1.5);
    if (fc.brow || fc.worry || fc.wide) line(ctx, bx1, s < 0 ? y2 : y1, bx2, s < 0 ? y1 : y2, INK, 2.2);
  }
  if (st.glasses) {
    ctx.strokeStyle = INK; ctx.lineWidth = 1.8;
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(cx + s * sp, ey, 7.5, 0, Math.PI * 2); ctx.stroke(); }
    line(ctx, cx - sp + 7.5, ey, cx + sp - 7.5, ey, INK, 1.6);
  }
  // mouth
  const mx = cx * 1.05, my = 12, mw = 7 * (1 - Math.abs(t) * 0.25);
  if (fc.mouth > 0.08) {
    ellipse(ctx, mx, my + 1, mw * (0.7 + fc.mouth * 0.25), 1.5 + fc.mouth * 6, INK, null, 0);
  } else {
    ctx.beginPath(); ctx.moveTo(mx - mw, my - fc.smile * 2); ctx.quadraticCurveTo(mx, my + fc.smile * 7, mx + mw, my - fc.smile * 2);
    ctx.strokeStyle = INK; ctx.lineWidth = 2.2; ctx.lineCap = 'round'; ctx.stroke();
  }
}

function drawCape(ctx, J, p, st) {
  const c = p.cape, flap = c.flap || 0, sh = J.shoulder, f = J.f;
  const L = c.len || 120, back = -f * (18 + flap * 30);
  ctx.beginPath();
  ctx.moveTo(sh[0] - 16 * f, sh[1] - 4);
  ctx.quadraticCurveTo(sh[0] + 22 * f, sh[1] - 12, sh[0] + 20 * f, sh[1] + 10);
  ctx.quadraticCurveTo(sh[0] + 14 * f + back * 0.2, sh[1] + L * 0.6, sh[0] + 6 * f + back * 0.4, sh[1] + L);
  ctx.quadraticCurveTo(back * 0.6, sh[1] + L + 10 + Math.sin(flap * 5) * 6, back - 26 * f, sh[1] + L - 6);
  ctx.quadraticCurveTo(back * 0.9 - 22 * f, sh[1] + L * 0.4, sh[0] - 16 * f, sh[1] - 4);
  ctx.closePath();
  ctx.fillStyle = c.color || '#e9edf7'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = P.edge; ctx.stroke();
  if (c.pattern) c.pattern(ctx, sh, L, f, back);
}

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const k = amt < 0 ? 0 : 255, a = Math.abs(amt);
  r = Math.round(r + (k - r) * a); g = Math.round(g + (k - g) * a); b = Math.round(b + (k - b) * a);
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
}

// Draw a character and return world-space joints.
// style: { height, top:{color,width,sleeve:'short'|'long',len,detail}, bottom:{color,stripe,barefoot}, hair, hairBack, glasses, extra, behind, skin, back }
// pose.hold = { F|B: (ctx, handPos, angle) => draw prop in figure space }
function drawFigure(ctx, st, p) {
  const J = solve(p, st); J._hold = p.hold || {};
  return drawFigureJ(ctx, st, p, J);
}
function drawFigureJ(ctx, st, p, J) {
  const w = P.limbW * (st.limbScale || 1);
  ctx.save();
  ctx.translate(p.x, p.y); ctx.rotate(p.rot || 0); ctx.scale(p.scale, p.scale);
  ctx.globalAlpha *= p.alpha;
  const body = st.skin || '#ffffff', back = st.back || '#dcdce2';
  const topC = st.top && st.top.color, botC = st.bottom && st.bottom.color;
  if (st.behind) st.behind(ctx, J, p);
  if (p.cape) drawCape(ctx, J, p, st);
  if (!p.hideBody) {
    if (!p.hideLegs) drawLeg(ctx, J.lB, w, botC ? shade(botC, -0.12) : back, st.bottom, true);
    drawArm(ctx, J, J.aB, w, back, st, true);
    if (st.top) {
      const tw = (st.top.width || 30) * (st.height || 1);
      limb(ctx, [[0, 4], J.shoulder], tw, topC);
      if (st.top.detail) st.top.detail(ctx, J, p, tw);
    } else limb(ctx, [[0, 0], J.neck], w, body);
    if (!p.hideLegs) drawLeg(ctx, J.lF, w, botC || body, st.bottom, false);
    if (st.top && st.top.len) { // long cardigan / gown hangs over the legs
      const tw = (st.top.width || 30) * (st.height || 1), L = st.top.len, sw = tw * 0.6, lx = Math.sin(p.lean) * 8 * J.f;
      poly(ctx, [[J.shoulder[0] - sw, J.shoulder[1] + 4], [J.shoulder[0] + sw, J.shoulder[1] + 4], [sw * 1.35 + lx, L], [-sw * 1.35 + lx, L]], topC, INK, P.edge);
      limb(ctx, [[0, 4], J.shoulder], tw, topC);
      if (st.top.detail) st.top.detail(ctx, J, p, tw);
    }
  }
  drawHead(ctx, J, p, st);
  if (!p.hideBody) drawArm(ctx, J, J.aF, w, body, st, false);
  if (st.extra) st.extra(ctx, J, p);
  ctx.restore();
  const toWorld = q => {
    const c = Math.cos(p.rot || 0), s = Math.sin(p.rot || 0), x = q[0] * p.scale, y = q[1] * p.scale;
    return [p.x + x * c - y * s, p.y + x * s + y * c];
  };
  return { handF: toWorld(J.aF.hand), handB: toWorld(J.aB.hand), head: toWorld(J.headC), neck: toWorld(J.neck), shoulder: toWorld(J.shoulder), footF: toWorld(J.lF.foot), footB: toWorld(J.lB.foot), J };
}

module.exports = { P, pose, solve, drawFigure, shade };
