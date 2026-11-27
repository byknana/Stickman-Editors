'use strict';
// Film = ordered shots + transitions + grading. Renders frame ranges straight into ffmpeg.
const { createCanvas } = require('@napi-rs/canvas');
const { spawn } = require('child_process');
const { clamp, ease, rng } = require('./math');

class Film {
  constructor({ W = 1920, H = 1080, fps = 24, grain = 0.05 } = {}) {
    Object.assign(this, { W, H, fps, grain, shots: [] });
    this.main = createCanvas(W, H); this.ctx = this.main.getContext('2d');
    this.bufA = createCanvas(W, H); this.bufB = createCanvas(W, H);
    this.grainTex = makeGrain(512);
  }
  // shot: { name, dur, draw(ctx, t, S), grade, transIn: {type, dur} }
  add(shot) { shot.start = this.duration(); this.shots.push(shot); return shot; }
  duration() { return this.shots.reduce((a, s) => a + s.dur, 0); }
  frames() { return Math.round(this.duration() * this.fps); }

  shotAt(T) {
    for (let i = 0; i < this.shots.length; i++) if (T < this.shots[i].start + this.shots[i].dur) return i;
    return this.shots.length - 1;
  }

  // Draws one shot, graded, into a canvas.
  paintShot(canvas, shot, t) {
    const ctx = canvas.getContext('2d');
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.filter = 'none';
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, this.W, this.H);
    shot.draw(ctx, t, shot);
    ctx.restore();
    const g = typeof shot.grade === 'function' ? shot.grade(t) : shot.grade;
    if (g) grade(ctx, this.W, this.H, g);
  }

  drawFrame(f) {
    const T = f / this.fps, i = this.shotAt(T), s = this.shots[i], t = T - s.start;
    const ctx = this.ctx, W = this.W, H = this.H, tr = s.transIn, prev = this.shots[i - 1];
    if (tr && prev && t < tr.dur && tr.type !== 'cut') {
      const u = clamp(t / tr.dur), tp = T - prev.start;
      this.paintShot(this.bufA, prev, tp);
      this.paintShot(this.bufB, s, t);
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      transition(ctx, tr.type, u, this.bufA, this.bufB, W, H);
    } else {
      this.paintShot(this.main, s, t);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (this.grain > 0 && !(s.noGrain)) {
      const r = rng(f * 7919 + 13); ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = this.grain;
      const ox = -Math.floor(r() * 512), oy = -Math.floor(r() * 512);
      for (let y = oy; y < H; y += 512) for (let x = ox; x < W; x += 512) ctx.drawImage(this.grainTex, x, y);
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    }
    return this.main;
  }

  // Render frames [f0, f1) to an H.264 file (high quality intermediate).
  async renderRange(f0, f1, out, onProgress) {
    const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${this.W}x${this.H}`,
      '-r', String(this.fps), '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p',
      '-x264-params', 'keyint=48', out], { stdio: ['pipe', 'inherit', 'inherit'] });
    const done = new Promise((res, rej) => ff.on('close', c => (c === 0 ? res() : rej(new Error('ffmpeg ' + c)))));
    for (let f = f0; f < f1; f++) {
      const c = this.drawFrame(f);
      const buf = Buffer.from(c.data());
      if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
      if (onProgress && f % 48 === 0) onProgress(f);
    }
    ff.stdin.end();
    await done;
  }
}

function transition(ctx, type, u, A, B, W, H) {
  switch (type) {
    case 'dissolve': ctx.drawImage(A, 0, 0); ctx.globalAlpha = ease.inOut(u); ctx.drawImage(B, 0, 0); break;
    case 'black': case 'white': {
      const col = type === 'black' ? '#000' : '#fff';
      if (u < 0.5) { ctx.drawImage(A, 0, 0); ctx.globalAlpha = ease.in(u * 2); }
      else { ctx.drawImage(B, 0, 0); ctx.globalAlpha = 1 - ease.out((u - 0.5) * 2); }
      ctx.fillStyle = col; ctx.fillRect(0, 0, W, H); break;
    }
    case 'flash': { // quick white flash into the new shot
      ctx.drawImage(u < 0.35 ? A : B, 0, 0);
      const a = u < 0.35 ? u / 0.35 : 1 - (u - 0.35) / 0.65;
      ctx.globalAlpha = clamp(a); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H); break;
    }
    case 'whip': case 'whipL': { // fast pan with motion smear
      const dir = type === 'whip' ? -1 : 1, e = ease.inOut3(u), off = e * W * dir;
      const n = 7, blur = Math.sin(u * Math.PI) * 220;
      for (let k = 0; k < n; k++) {
        const d = (k / (n - 1) - 0.5) * blur;
        ctx.globalAlpha = 1 / (k + 1);
        ctx.drawImage(A, off + d, 0); ctx.drawImage(B, off - dir * W + d, 0);
      }
      break;
    }
    default: ctx.drawImage(B, 0, 0);
  }
  ctx.globalAlpha = 1;
}

// Colour grade: { tint:'#rrggbb', tintAmt, sat (1 = unchanged, 0 = grey), lift (+bright/-dark), vignette, contrast }
function grade(ctx, W, H, g) {
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (g.sat !== undefined && g.sat < 1) {
    ctx.globalCompositeOperation = 'saturation'; ctx.globalAlpha = clamp(1 - g.sat);
    ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, W, H);
  }
  if (g.tint && g.tintAmt) {
    ctx.globalCompositeOperation = g.tintMode || 'soft-light'; ctx.globalAlpha = clamp(g.tintAmt);
    ctx.fillStyle = g.tint; ctx.fillRect(0, 0, W, H);
  }
  if (g.lift) {
    ctx.globalCompositeOperation = g.lift > 0 ? 'screen' : 'multiply'; ctx.globalAlpha = Math.abs(g.lift);
    ctx.fillStyle = g.lift > 0 ? '#ffffff' : '#000000'; ctx.fillRect(0, 0, W, H);
  }
  const v = g.vignette === undefined ? 0.35 : g.vignette;
  if (v > 0) {
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    const rg = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 1.0);
    rg.addColorStop(0, 'rgba(0,0,0,0)'); rg.addColorStop(1, `rgba(0,0,0,${v})`);
    ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
  }
  ctx.restore();
}

function makeGrain(n) {
  const c = createCanvas(n, n), x = c.getContext('2d'), img = x.createImageData(n, n), r = rng(99);
  for (let i = 0; i < n * n; i++) { const v = 128 + (r() - 0.5) * 255; img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v; img.data[i * 4 + 3] = 255; }
  x.putImageData(img, 0, 0);
  return c;
}

module.exports = { Film, grade, transition };
