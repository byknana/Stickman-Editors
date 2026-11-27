'use strict';
// Project art for THE DISTANCE OF A SWIPE: glowing prints + their tiny looping clips, phone screens, palettes.
const E = require('../../../engine/render');
const { INK, box, circle, ellipse, poly, line, rrect, shape, text, glow, vgrad, limb } = E.draw;
const { clamp, TAU, rng, lerp } = E.math;

// Palette arc: cold phone-blue & grey dawn -> flat daylight -> warm kitchen orange.
const PAL = {
  dawnTop: '#8ea3bb', dawnBot: '#e6d8c9', dawnCity: ['#7f8998', '#8c95a3', '#76808f'], dawnGround: '#a8a9a6',
  dayTop: '#a9cbe3', dayBot: '#e6eef2', dayCity: ['#c2c7c9', '#b3bcc1', '#d1cbc0', '#a9b4ba'], pavement: '#c9c4ba', road: '#62666e', grass: '#86b06e',
  printCyan: '#aef3ff', printEdge: '#5fd7ef', phoneBlue: '#2a3f6b', night: '#1f2440', warm: '#f0a25a', cream: '#f3ead6',
};

// ---------- tiny clip art (drawn inside a w×h box, t in seconds, loops) ----------
const CLIPS = {
  dogSofa(ctx, w, h, t) {
    vgrad(ctx, 0, 0, w, h, [[0, '#f4e3c9'], [1, '#e7cfaa']]);
    box(ctx, w * 0.1, h * 0.55, w * 0.8, h * 0.22, '#b25a4a', 6, INK, 1.5); box(ctx, w * 0.1, h * 0.42, w * 0.8, h * 0.16, '#c26a58', 6, INK, 1.5);
    const u = (t % 2.2) / 2.2, fall = clamp((u - 0.35) / 0.3), x = w * 0.5 + fall * w * 0.25, y = h * 0.42 + fall * fall * h * 0.42;
    ctx.save(); ctx.translate(x, y); ctx.rotate(fall * 1.4);
    ellipse(ctx, 0, 0, w * 0.16, h * 0.06, '#d9a066', INK, 1.5); circle(ctx, w * 0.15, -h * 0.04, w * 0.07, '#d9a066', INK, 1.5);
    ctx.restore();
  },
  sandwichMan(ctx, w, h, t) {
    vgrad(ctx, 0, 0, w, h, [[0, '#dfe8ee'], [1, '#c9d6de']]);
    circle(ctx, w * 0.5, h * 0.36, w * 0.17, '#fff', INK, 1.5);
    limb(ctx, [[w * 0.5, h * 0.52], [w * 0.5, h * 0.95]], w * 0.16, '#5b7fa8', INK, 1.5);
    const u = (t % 2) / 2, bite = u < 0.4, thumbs = u > 0.55;
    box(ctx, w * 0.56, h * (bite ? 0.4 : 0.58), w * 0.3, h * 0.1, '#e8b75e', 3, INK, 1.2);
    if (thumbs) { limb(ctx, [[w * 0.36, h * 0.62], [w * 0.22, h * 0.46]], w * 0.06); line(ctx, w * 0.22, h * 0.46, w * 0.22, h * 0.36, INK, 2.2); }
    ellipse(ctx, w * 0.5, h * 0.42, w * 0.05, h * (bite ? 0.03 : 0.012), INK, null, 0);
  },
  angryPointer(ctx, w, h, t) {
    vgrad(ctx, 0, 0, w, h, [[0, '#f2d7d0'], [1, '#e9c0b5']]);
    const jab = Math.sin(t * 9) * 0.04;
    circle(ctx, w * 0.45, h * 0.38, w * 0.2, '#fff', INK, 1.5);
    line(ctx, w * 0.36, h * 0.3, w * 0.43, h * 0.33, INK, 2); line(ctx, w * 0.54, h * 0.3, w * 0.47, h * 0.33, INK, 2);
    ellipse(ctx, w * 0.45, h * 0.46, w * 0.06, h * 0.03 + Math.abs(Math.sin(t * 12)) * h * 0.02, INK, null, 0);
    limb(ctx, [[w * 0.5, h * 0.7], [w * (0.72 + jab), h * 0.55]], w * 0.08);
    circle(ctx, w * (0.78 + jab), h * 0.53, w * 0.05, '#fff', INK, 1.5);
  },
  recipe(ctx, w, h, t) {
    vgrad(ctx, 0, 0, w, h, [[0, '#f6ecd5'], [1, '#ecdcb9']]);
    ellipse(ctx, w * 0.5, h * 0.62, w * 0.34, h * 0.12, '#cfd3d8', INK, 1.5);
    for (let i = 0; i < 4; i++) circle(ctx, w * (0.34 + i * 0.1), h * (0.58 + (i % 2) * 0.05), w * 0.05, ['#e2553f', '#7bbf5b', '#f2c14e', '#e2553f'][i], INK, 1);
    const y = h * 0.2 + ((t * 0.6) % 1) * h * 0.3; circle(ctx, w * 0.6, y, w * 0.03, '#7bbf5b', INK, 1);
  },
  knifeRestore(ctx, w, h, t) {
    vgrad(ctx, 0, 0, w, h, [[0, '#d9dfe3'], [1, '#c3ccd2']]);
    const shine = (Math.sin(t * 2) + 1) / 2;
    poly(ctx, [[w * 0.15, h * 0.5], [w * 0.8, h * 0.42], [w * 0.88, h * 0.5], [w * 0.15, h * 0.58]], lerpCol('#8a5a3a', '#e4e8ee', shine), INK, 1.5);
    box(ctx, w * 0.02, h * 0.46, w * 0.16, h * 0.14, '#5a3b26', 3, INK, 1.5);
  },
  cliffDive(ctx, w, h, t) {
    vgrad(ctx, 0, 0, w, h, [[0, '#a9d6f0'], [0.6, '#7fc0e6'], [0.61, '#3c86b8'], [1, '#2b6f9e']]);
    poly(ctx, [[0, h * 0.2], [w * 0.3, h * 0.2], [w * 0.32, h], [0, h]], '#9a8a76', INK, 1.5);
    const u = (t % 1.8) / 1.8, x = w * (0.3 + u * 0.35), y = h * (0.16 + u * u * 0.5);
    ctx.save(); ctx.translate(x, y); ctx.rotate(u * 2.6); limb(ctx, [[0, -h * 0.06], [0, h * 0.06]], w * 0.05); circle(ctx, 0, -h * 0.08, w * 0.04, '#fff', INK, 1); ctx.restore();
  },
  flood(ctx, w, h, t) {
    vgrad(ctx, 0, 0, w, h, [[0, '#6f7682'], [1, '#4f5560']]);
    box(ctx, w * 0.2, h * 0.45, w * 0.6, h * 0.2, '#9aa3ae', 6, INK, 1.5);
    const lvl = h * (0.68 - ((t * 0.1) % 0.3));
    ctx.fillStyle = 'rgba(120,120,110,0.92)'; ctx.fillRect(0, lvl, w, h - lvl);
    line(ctx, 0, lvl, w, lvl + Math.sin(t * 3) * 2, '#c9c6b8', 1.5);
  },
  smoke(ctx, w, h, t) {
    vgrad(ctx, 0, 0, w, h, [[0, '#7a6a66'], [1, '#4a4448']]);
    for (let i = 0; i < 5; i++) box(ctx, w * (0.05 + i * 0.19), h * (0.6 - (i % 3) * 0.1), w * 0.15, h, '#2f2c33', 0, null, 0);
    for (let i = 0; i < 6; i++) { const u = ((t * 0.3 + i / 6) % 1); circle(ctx, w * (0.45 + Math.sin(i) * 0.1 + u * 0.15), h * (0.55 - u * 0.55), w * (0.08 + u * 0.12), `rgba(40,38,42,${0.8 - u * 0.6})`, null, 0); }
  },
  scan(ctx, w, h, t) {
    ctx.fillStyle = '#0c0f14'; ctx.fillRect(0, 0, w, h);
    ellipse(ctx, w * 0.5, h * 0.5, w * 0.32, h * 0.26, '#3b4652', '#8fa0b0', 1.5);
    ellipse(ctx, w * 0.45, h * 0.48, w * 0.1, h * 0.08, '#1a2028', null, 0);
    const sy = h * (0.2 + ((t * 0.5) % 1) * 0.6); line(ctx, w * 0.1, sy, w * 0.9, sy, 'rgba(160,220,255,0.6)', 1.5);
  },
  photo(kind) {
    return (ctx, w, h) => {
      const bg = { grad: ['#dfe6ee', '#c7d3df'], beach: ['#9fd4ef', '#f0d9a6'], wedding: ['#f4ece0', '#e7dccb'] }[kind];
      vgrad(ctx, 0, 0, w, h, [[0, bg[0]], [1, bg[1]]]);
      if (kind === 'beach') { ctx.fillStyle = '#e8cf95'; ctx.fillRect(0, h * 0.68, w, h); circle(ctx, w * 0.8, h * 0.18, w * 0.09, '#ffe27a', null, 0); }
      circle(ctx, w * 0.5, h * 0.42, w * 0.17, '#fff', INK, 1.5);
      limb(ctx, [[w * 0.5, h * 0.6], [w * 0.5, h * 1.0]], w * 0.18, kind === 'grad' ? '#2b2d3a' : kind === 'wedding' ? '#4a4f63' : '#9a9ca3', INK, 1.5);
      ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.beginPath(); // Jonah's three spikes
      for (const dx of [-0.06, 0, 0.06]) { ctx.moveTo(w * (0.5 + dx), h * 0.27); ctx.lineTo(w * (0.5 + dx * 1.6), h * 0.2); } ctx.stroke();
      if (kind === 'grad') { poly(ctx, [[w * 0.3, h * 0.26], [w * 0.5, h * 0.18], [w * 0.7, h * 0.26], [w * 0.5, h * 0.32]], '#2b2d3a', INK, 1.2); line(ctx, w * 0.68, h * 0.26, w * 0.72, h * 0.38, '#e6c35c', 1.5); }
      const ey = h * 0.41;
      if (kind === 'wedding') { line(ctx, w * 0.43, ey, w * 0.47, ey, INK, 1.6); line(ctx, w * 0.53, ey, w * 0.57, ey, INK, 1.6); } // mid-blink
      else if (kind === 'beach') { line(ctx, w * 0.42, ey - 1, w * 0.47, ey + 1, INK, 1.6); line(ctx, w * 0.53, ey + 1, w * 0.58, ey - 1, INK, 1.6); } // squinting
      else { circle(ctx, w * 0.45, ey, w * 0.018, INK, null, 0); circle(ctx, w * 0.55, ey, w * 0.018, INK, null, 0); }
      ctx.beginPath(); ctx.arc(w * 0.5, h * 0.47, w * 0.05, 0.2, Math.PI - 0.2); ctx.strokeStyle = INK; ctx.lineWidth = 1.4; ctx.stroke();
    };
  },
  catBox(ctx, w, h, t) {
    vgrad(ctx, 0, 0, w, h, [[0, '#f3e6d0'], [1, '#e4d0b0']]);
    poly(ctx, [[w * 0.18, h * 0.55], [w * 0.82, h * 0.55], [w * 0.78, h * 0.95], [w * 0.22, h * 0.95]], '#c99a62', INK, 1.5);
    circle(ctx, w * 0.5, h * 0.45, w * 0.2, '#f2a65a', INK, 1.5);
    poly(ctx, [[w * 0.35, h * 0.36], [w * 0.36, h * 0.2], [w * 0.46, h * 0.3]], '#f2a65a', INK, 1.5); poly(ctx, [[w * 0.65, h * 0.36], [w * 0.64, h * 0.2], [w * 0.54, h * 0.3]], '#f2a65a', INK, 1.5);
    const blink = (t % 2.4) > 2.2;
    for (const s of [-1, 1]) { if (blink) line(ctx, w * (0.5 + s * 0.08) - 4, h * 0.44, w * (0.5 + s * 0.08) + 4, h * 0.44, INK, 1.6); else ellipse(ctx, w * (0.5 + s * 0.08), h * 0.44, w * 0.025, h * 0.03, INK, null, 0); }
    poly(ctx, [[w * 0.48, h * 0.5], [w * 0.52, h * 0.5], [w * 0.5, h * 0.52]], '#d46a6a', INK, 1);
  },
  banner(ctx, w, h) {
    ctx.fillStyle = '#20232b'; ctx.fillRect(0, 0, w, h);
    box(ctx, w * 0.06, h * 0.3, w * 0.88, h * 0.4, '#d6d8de', 10, INK, 1.5);
    box(ctx, w * 0.1, h * 0.36, w * 0.1, h * 0.1, '#7d8a9c', 3, null, 0);
    box(ctx, w * 0.24, h * 0.38, w * 0.4, h * 0.05, '#5a5e68', 2, null, 0); box(ctx, w * 0.24, h * 0.5, w * 0.55, h * 0.05, '#8a8e98', 2, null, 0);
  },
  generic(seed) {
    return (ctx, w, h, t) => {
      const r = rng(seed), hue = Math.floor(r() * 360);
      vgrad(ctx, 0, 0, w, h, [[0, `hsl(${hue},45%,78%)`], [1, `hsl(${(hue + 40) % 360},40%,62%)`]]);
      const k = Math.floor(r() * 3);
      if (k === 0) circle(ctx, w * 0.5, h * (0.5 + Math.sin(t * 3 + seed) * 0.1), w * 0.18, '#fff', INK, 1.2);
      else if (k === 1) box(ctx, w * 0.2, h * 0.3 + Math.sin(t * 2 + seed) * 4, w * 0.6, h * 0.35, `hsl(${(hue + 180) % 360},50%,60%)`, 4, INK, 1.2);
      else { circle(ctx, w * 0.5, h * 0.4, w * 0.14, '#fff', INK, 1.2); limb(ctx, [[w * 0.5, h * 0.55], [w * 0.5, h * 0.9]], w * 0.12, `hsl(${(hue + 120) % 360},40%,55%)`, INK, 1.2); }
    };
  },
};
CLIPS.photoGrad = CLIPS.photo('grad'); CLIPS.photoBeach = CLIPS.photo('beach'); CLIPS.photoWedding = CLIPS.photo('wedding');

function lerpCol(a, b, u) {
  const p = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const A = p(a), B = p(b); return `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], u))).join(',')})`;
}

// A glowing print on the ground: a small vertical rectangle in pale cyan, playing its clip.
// Drawn upright in screen space; use ctx transforms for perspective. opts.dim/bright/cold adjust mood.
function print(ctx, x, y, { w = 60, h = 96, clip = 'generic', seed = 1, t = 0, glowAmt = 1, dim = 0, cold = 0, still = false, alpha = 1 } = {}) {
  const fn = typeof clip === 'function' ? clip : (clip === 'generic' ? CLIPS.generic(seed) : CLIPS[clip]);
  ctx.save(); ctx.globalAlpha *= alpha;
  if (glowAmt > 0) glow(ctx, x, y, Math.max(w, h) * 1.3, cold ? 'rgba(120,170,255,0.55)' : 'rgba(150,240,255,0.55)', glowAmt * (1 - dim * 0.7));
  box(ctx, x - w / 2 - 3, y - h / 2 - 3, w + 6, h + 6, cold ? '#7fa6d8' : PAL.printCyan, 6, cold ? '#41618f' : PAL.printEdge, 2);
  ctx.save(); rrect(ctx, x - w / 2, y - h / 2, w, h, 4); ctx.clip(); ctx.translate(x - w / 2, y - h / 2);
  fn(ctx, w, h, still ? 0 : t + seed * 0.37);
  if (dim) { ctx.fillStyle = `rgba(10,20,40,${dim * 0.65})`; ctx.fillRect(0, 0, w, h); }
  if (cold) { ctx.fillStyle = `rgba(30,50,110,${cold * 0.35})`; ctx.fillRect(0, 0, w, h); }
  ctx.restore();
  ctx.restore();
}

// ---------- phone screens ----------
const SCREENS = {
  // Social feed. scroll in card units, refresh 0..1 shows spinner, posted shows the new post at top, likes count.
  feed(t, { scroll = 0, refresh = 0, posted = false, likes = 0, postBtn = 0 } = {}) {
    return (ctx, w, h) => {
      ctx.fillStyle = '#f3f4f7'; ctx.fillRect(0, 0, w, h);
      const ch = h * 0.42, top = h * 0.12 + refresh * h * 0.08 - scroll * (ch + 12);
      for (let i = -1; i < 6; i++) {
        const y = top + i * (ch + 12); if (y > h || y + ch < 0) continue;
        box(ctx, w * 0.05, y, w * 0.9, ch, '#ffffff', 10, '#cfd3dc', 1.5);
        ctx.save(); rrect(ctx, w * 0.08, y + ch * 0.18, w * 0.84, ch * 0.6, 6); ctx.clip(); ctx.translate(w * 0.08, y + ch * 0.18);
        if (i === 0 && posted) CLIPS.selfie(ctx, w * 0.84, ch * 0.6); else CLIPS.generic(17 + i * 7 + Math.floor(scroll))(ctx, w * 0.84, ch * 0.6, t);
        ctx.restore();
        circle(ctx, w * 0.14, y + ch * 0.09, ch * 0.05, '#b9c2d3', null, 0);
        box(ctx, w * 0.22, y + ch * 0.07, w * 0.3, ch * 0.04, '#c5cad6', 2, null, 0);
        if (i === 0 && posted) text(ctx, `♡ ${likes}`, w * 0.12, y + ch * 0.88, { size: ch * 0.08, color: '#5a6170', align: 'left', weight: 700 });
      }
      box(ctx, 0, 0, w, h * 0.09, '#ffffff', 0, null, 0); line(ctx, 0, h * 0.09, w, h * 0.09, '#d6d9e0', 1.5);
      text(ctx, 'feed', w * 0.5, h * 0.05, { size: h * 0.04, color: '#2a2f3a', weight: 800 });
      if (refresh > 0) { ctx.save(); ctx.translate(w / 2, h * 0.14); ctx.rotate(t * 8); ctx.strokeStyle = '#7d8596'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, h * 0.022, 0, 4.5); ctx.stroke(); ctx.restore(); }
      if (postBtn > 0) {
        ctx.fillStyle = `rgba(20,24,32,${0.45 * postBtn})`; ctx.fillRect(0, 0, w, h);
        box(ctx, w * 0.08, h * 0.2, w * 0.84, h * 0.5, '#fff', 12, null, 0);
        ctx.save(); rrect(ctx, w * 0.12, h * 0.24, w * 0.76, h * 0.34, 8); ctx.clip(); ctx.translate(w * 0.12, h * 0.24); CLIPS.selfie(ctx, w * 0.76, h * 0.34); ctx.restore();
        box(ctx, w * 0.25, h * 0.61, w * 0.5, h * 0.06, postBtn > 1 ? '#2f6fe0' : '#3d7ff5', 20, null, 0);
        text(ctx, 'POST', w * 0.5, h * 0.64, { size: h * 0.032, weight: 800, color: '#fff' });
      }
    };
  },
  battery(pct, flash = 0) {
    return (ctx, w, h) => {
      vgrad(ctx, 0, 0, w, h, [[0, '#1d2a44'], [1, '#0e1422']]);
      text(ctx, '6:05', w / 2, h * 0.2, { size: h * 0.11, color: '#e8eefc', weight: 300 });
      box(ctx, w * 0.25, h * 0.45, w * 0.46, h * 0.14, null, 10, '#e8eefc', 4); box(ctx, w * 0.71, h * 0.49, w * 0.05, h * 0.06, '#e8eefc', 2, null, 0);
      box(ctx, w * 0.27, h * 0.47, w * 0.42 * pct / 100 + 4, h * 0.1, flash ? '#ff3b30' : '#e0483e', 6, null, 0);
      text(ctx, `${pct}%`, w / 2, h * 0.7, { size: h * 0.07, color: '#ff5a4f', weight: 800 });
    };
  },
  screenTime(morph = 0) {
    return (ctx, w, h) => {
      ctx.fillStyle = '#0f1320'; ctx.fillRect(0, 0, w, h);
      ctx.globalAlpha *= 1 - morph;
      text(ctx, 'SCREEN TIME', w / 2, h * 0.2, { size: h * 0.04, color: '#8b93a7', weight: 700, spacing: 3 });
      text(ctx, '4h 12m', w / 2, h * 0.34, { size: h * 0.1, color: '#ffffff', weight: 800 });
      [0.5, 0.8, 0.35, 0.9, 1, 0.6, 0.75].forEach((v, i) => box(ctx, w * (0.12 + i * 0.11), h * (0.75 - v * 0.25), w * 0.07, h * v * 0.25, '#4f7cff', 3, null, 0));
    };
  },
  banner(slide = 1, { text1 = 'Mum', text2 = 'you awake?', time = '1:12 AM', flick = 0, under = null } = {}) {
    return (ctx, w, h, t) => {
      if (under) under(ctx, w, h, t); else { ctx.fillStyle = '#0f1320'; ctx.fillRect(0, 0, w, h); }
      const y = lerp(-h * 0.2, h * 0.04, slide) - flick * h * 0.3;
      box(ctx, w * 0.04, y, w * 0.92, h * 0.13, 'rgba(214,216,222,0.97)', 14, INK, 1.5);
      box(ctx, w * 0.08, y + h * 0.025, w * 0.1, w * 0.1, '#7d8a9c', 6, null, 0);
      text(ctx, text1, w * 0.22, y + h * 0.04, { size: h * 0.032, color: '#1b1d24', weight: 800, align: 'left' });
      text(ctx, time, w * 0.92, y + h * 0.04, { size: h * 0.026, color: '#5a5e68', weight: 600, align: 'right' });
      text(ctx, text2, w * 0.22, y + h * 0.09, { size: h * 0.03, color: '#2a2d36', weight: 500, align: 'left' });
    };
  },
  video(clip, t) { return (ctx, w, h) => { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h); ctx.save(); ctx.translate(0, h * 0.25); CLIPS[clip](ctx, w, h * 0.5, t); ctx.restore(); }; },
  black() { return (ctx, w, h) => { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h); }; },
};

// The selfie he posts (used in the feed and the freeze-frame).
CLIPS.selfie = (ctx, w, h) => {
  vgrad(ctx, 0, 0, w, h, [[0, '#b6c6d6'], [1, '#e3d6c6']]);
  ctx.fillStyle = '#86b06e'; ctx.fillRect(0, h * 0.72, w, h);
  ctx.fillStyle = '#62666e'; ctx.fillRect(0, h * 0.62, w, h * 0.1);
  box(ctx, w * 0.06, h * 0.42, w * 0.18, h * 0.2, '#c8352b', 3, INK, 1); box(ctx, w * 0.7, h * 0.5, w * 0.16, h * 0.12, '#f2c64a', 3, INK, 1);
  circle(ctx, w * 0.48, h * 0.5, w * 0.17, '#fff', INK, 1.5);
  ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.beginPath(); for (const dx of [-0.07, 0, 0.07]) { ctx.moveTo(w * (0.48 + dx), h * 0.34); ctx.lineTo(w * (0.48 + dx * 1.7), h * 0.24); } ctx.stroke();
  circle(ctx, w * 0.44, h * 0.48, w * 0.014, INK, null, 0); circle(ctx, w * 0.52, h * 0.48, w * 0.014, INK, null, 0);
  line(ctx, w * 0.44, h * 0.57, w * 0.52, h * 0.57, INK, 1.4);
  limb(ctx, [[w * 0.66, h * 0.8], [w * 0.7, h * 0.52]], w * 0.05); line(ctx, w * 0.69, h * 0.5, w * 0.66, h * 0.4, INK, 2); line(ctx, w * 0.71, h * 0.5, w * 0.74, h * 0.4, INK, 2);
};

module.exports = { PAL, CLIPS, print, SCREENS, lerpCol };
