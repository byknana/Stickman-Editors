'use strict';
// Camera and drawing primitives in the clean flat-line style: flat fills, thin dark outlines.
const { wobble, TAU } = require('./math');

const INK = '#1b1b1f';

// cam: { x, y, zoom, rot, shake } — world point (x, y) lands at screen centre.
function withCamera(ctx, cam, W, H, fn) {
  ctx.save();
  const sh = cam.shake || 0, t = cam.t || 0;
  ctx.translate(W / 2 + (sh ? wobble(t, 9, 1) * sh : 0), H / 2 + (sh ? wobble(t, 9, 2) * sh : 0));
  if (cam.rot) ctx.rotate(cam.rot);
  ctx.scale(cam.zoom || 1, cam.zoom || 1);
  ctx.translate(-(cam.x || 0), -(cam.y || 0));
  fn(ctx);
  ctx.restore();
}

// Parallax layer: depth 1 = moves with the world, <1 slower (far), >1 faster (foreground).
function parallax(ctx, cam, depth, W, H, fn) {
  const c = { ...cam, x: (cam.x || 0) * depth, y: (cam.y || 0) * depth, zoom: 1 + ((cam.zoom || 1) - 1) * depth };
  withCamera(ctx, c, W, H, fn);
}

function rrect(ctx, x, y, w, h, r) {
  r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
}

function shape(ctx, fill, stroke = INK, lw = 3) {
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke && lw > 0) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.lineJoin = 'round'; ctx.stroke(); }
}

function box(ctx, x, y, w, h, fill, r = 0, stroke = INK, lw = 3) { rrect(ctx, x, y, w, h, r); shape(ctx, fill, stroke, lw); }
function circle(ctx, x, y, r, fill, stroke = INK, lw = 3) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); shape(ctx, fill, stroke, lw); }
function ellipse(ctx, x, y, rx, ry, fill, stroke = INK, lw = 3, rot = 0) { ctx.beginPath(); ctx.ellipse(x, y, Math.abs(rx), Math.abs(ry), rot, 0, TAU); shape(ctx, fill, stroke, lw); }
function poly(ctx, pts, fill, stroke = INK, lw = 3, close = true) {
  ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  if (close) ctx.closePath();
  shape(ctx, close ? fill : null, stroke, lw);
}
function line(ctx, x1, y1, x2, y2, col = INK, lw = 3, cap = 'round') {
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = cap; ctx.stroke();
}
// A thick limb with an outline: white (or coloured) core with a thin ink edge.
function limb(ctx, pts, w, fill = '#fff', edge = INK, edgeW = 2.5, dash = null) {
  const path = () => { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); };
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  path(); ctx.strokeStyle = edge; ctx.lineWidth = w + edgeW * 2; ctx.stroke();
  path(); ctx.strokeStyle = fill; ctx.lineWidth = w; ctx.stroke();
  if (dash) { path(); ctx.setLineDash(dash.pattern); ctx.lineCap = 'butt'; ctx.strokeStyle = dash.color; ctx.lineWidth = w; ctx.stroke(); ctx.setLineDash([]); ctx.lineCap = 'round'; }
}

function vgrad(ctx, x, y, w, h, stops) {
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  stops.forEach(([o, c]) => g.addColorStop(o, c)); ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
}
function glow(ctx, x, y, r, color, alpha = 1) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save(); ctx.globalAlpha = alpha; ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.restore();
}

// Text. size in px; align: left|center|right; family defaults to Inter.
function text(ctx, str, x, y, { size = 48, color = '#fff', weight = 600, align = 'center', family = 'Inter', alpha = 1, spacing = 0, baseline = 'middle', stroke = null, strokeW = 0 } = {}) {
  ctx.save(); ctx.globalAlpha *= alpha;
  ctx.font = `${weight} ${size}px ${family}`; ctx.textAlign = align; ctx.textBaseline = baseline;
  if (spacing) ctx.letterSpacing = `${spacing}px`;
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = strokeW; ctx.lineJoin = 'round'; ctx.strokeText(str, x, y); }
  ctx.fillStyle = color; ctx.fillText(str, x, y);
  ctx.restore();
}

function clipRect(ctx, x, y, w, h, fn) { ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); fn(); ctx.restore(); }

module.exports = { INK, withCamera, parallax, rrect, shape, box, circle, ellipse, poly, line, limb, vgrad, glow, text, clipRect };
