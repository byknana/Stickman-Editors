'use strict';
// Character bible as code for THE DISTANCE OF A SWIPE. See characters.md for the written bible.
const E = require('../../../engine/render');
const { INK, line, circle, ellipse, poly, limb } = E.draw;

// Jonah: messy hair (three spiky lines), grey T-shirt, striped pyjama bottoms, barefoot. Duvet cape from the hedge on.
const JONAH = {
  name: 'Jonah', height: 1,
  top: { color: '#9a9ca3', width: 30, sleeve: 'short' },
  bottom: { color: '#cfdcef', stripe: '#6f8fc4', barefoot: true },
  hair(ctx, R, f, p) {
    ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.lineCap = 'round';
    const base = [[-10, -R + 2], [0, -R + 0.5], [10, -R + 2]], tips = [[-18, -R - 13], [2, -R - 17], [17, -R - 12]];
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(base[i][0] - 2 * f, base[i][1]); ctx.lineTo(tips[i][0] - 3 * f, tips[i][1]); ctx.stroke(); }
    if (p.debris) { // twig and three leaves after the hedge
      line(ctx, 4, -R - 4, 24, -R - 18, '#6b4a2b', 3);
      for (const [x, y, a] of [[18, -R - 16, -0.6], [10, -R - 10, 0.5], [24, -R - 22, 1.2]]) ellipse(ctx, x, y, 6, 3, '#5f9a4a', INK, 1.5, a);
    }
  },
};

// Mum: slightly shorter, short curly hair, long knitted cardigan, reading glasses on a cord.
const MUM = {
  name: 'Mum', height: 0.92,
  top: {
    color: '#b5785a', width: 32, sleeve: 'long', len: 78,
    detail(ctx, J, p, tw) { // cardigan buttons (buttoned wrong: one hole skipped) + knit texture
      const n = p.wrongButtons ? [8, 22, 30, 48] : [8, 22, 36, 50];
      for (const y of n) circle(ctx, J.shoulder[0] * (1 - y / 70), J.shoulder[1] + y + 8, 2.4, '#efe3c8', INK, 1.2);
    },
  },
  bottom: { color: '#5d5a6e' },
  glasses: false,
  hairBack(ctx, R) { for (let i = -3; i <= 3; i++) circle(ctx, i * 8.5, -R + 3 + Math.abs(i) * 2.5, 9, '#7e7b85', INK, 2); },
  hair(ctx, R, f) { for (let i = -2; i <= 2; i++) circle(ctx, i * 9 - 2 * f, -R - 1 + Math.abs(i) * 3, 7.5, '#8e8b95', INK, 2); },
  extra(ctx, J, p) { // glasses on a cord resting on the chest, unless worn
    if (p.glassesOn) return;
    const c = [J.shoulder[0] + 4 * J.f, J.shoulder[1] + 22];
    ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(J.headC[0] - 18, J.headC[1] + 18); ctx.quadraticCurveTo(c[0] - 10, c[1] + 6, c[0], c[1]); ctx.quadraticCurveTo(c[0] + 10, c[1] + 6, J.headC[0] + 18, J.headC[1] + 18); ctx.stroke();
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(c[0] + s * 7, c[1], 5.5, 0, Math.PI * 2); ctx.stroke(); }
  },
};
const MUM_READING = { ...MUM, glasses: true };

// Roundabout woman: dressing gown, hair wrapped in a towel.
const WOMAN = {
  name: 'Roundabout woman', height: 0.95,
  top: { color: '#d98fa8', width: 32, sleeve: 'long', len: 60 },
  bottom: { color: '#d98fa8' },
  hair(ctx, R, f) {
    poly(ctx, [[-R - 3, -6], [-R + 2, -R - 6], [0, -R - 20], [R - 2, -R - 8], [R + 3, -6], [0, -R + 6]], '#f4efe2', INK, 2.2);
    line(ctx, -R + 4, -R + 2, R - 6, -R - 12, '#d8d0bc', 2);
  },
};

// Extras: drivers, fountain man, back-to-back couple, stranger with tea.
const EXTRA = (color, opts = {}) => ({ name: 'extra', height: opts.height || 1, top: { color, width: 28, sleeve: opts.sleeve || 'short' }, bottom: { color: opts.legs || '#4b4e5c' }, hair: opts.hair });
const capHair = col => (ctx, R, f) => { poly(ctx, [[-R, -8], [-R + 4, -R + 2], [R - 4, -R + 2], [R, -8]], col, INK, 2); line(ctx, 0, -8, R * f + 14 * f, -6, INK, 3); };
const DRIVER = EXTRA('#3e5a7a', { hair: capHair('#2d2f3a') });
const VAN_DRIVER = EXTRA('#c76b2c', { hair: capHair('#c76b2c') });

module.exports = { JONAH, MUM, MUM_READING, WOMAN, DRIVER, VAN_DRIVER, EXTRA, capHair };
