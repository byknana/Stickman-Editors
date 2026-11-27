'use strict';
// Reusable motion: walk/jog cycles, breathing, idle sway, speech-driven mouth and gestures.
const { wobble, blinkAt, clamp, lerp } = require('../core/math');

// Walk cycle. phase in cycles (1 = two steps). Returns pose fragments + vertical bob.
function walk(phase, { stride = 0.42, arm = 0.35, hunch = 0, bounce = 3 } = {}) {
  const a = phase * Math.PI * 2, s = Math.sin(a), c = Math.cos(a);
  const knee = x => Math.max(0, Math.sin(x)) * 0.75 + 0.06;
  return {
    legs: { F: { h: s * stride, k: knee(a + Math.PI * 0.5) }, B: { h: -s * stride, k: knee(a - Math.PI * 0.5) } },
    arms: { F: { s: -s * arm + hunch * 0.5, e: 0.25 + hunch * 0.6 }, B: { s: s * arm + hunch * 0.3, e: 0.25 + hunch * 0.5 } },
    bob: -Math.abs(c) * bounce,
    lean: 0.05 + hunch * 0.35,
  };
}
function jog(phase, opts = {}) {
  const w = walk(phase, { stride: 0.6, arm: 0.7, bounce: 7, ...opts });
  w.arms.F.e = 1.3; w.arms.B.e = 1.3; w.lean = 0.16 + (opts.hunch || 0) * 0.3;
  return w;
}

// Idle life: breathing, small sway, blinking.
function idle(t, seed = 1, amt = 1) {
  return {
    breathe: Math.sin(t * 1.6 + seed) * 1.2 * amt,
    sway: wobble(t, 0.35, seed) * 0.025 * amt,
    headTilt: wobble(t, 0.27, seed + 4) * 0.05 * amt,
    blink: blinkAt(t, seed),
  };
}

// Mouth openness from a cue's 24 fps envelope. clips: [{start, mouth:[...]}] in shot-local seconds.
function mouthAt(clips, t, fps = 24) {
  for (const c of clips) {
    const i = Math.floor((t - c.start) * fps);
    if (i >= 0 && i < c.mouth.length) {
      const a = c.mouth[i], b = c.mouth[Math.min(i + 1, c.mouth.length - 1)], u = (t - c.start) * fps - i;
      return lerp(a, b, u);
    }
  }
  return 0;
}
// Is the character speaking at time t (with a little tail)?
function speaking(clips, t, tail = 0.15) {
  return clips.some(c => t >= c.start && t <= c.start + c.dur + tail);
}
// Speech energy: head beats and hand gestures that follow the voice.
function talkBeat(clips, t) {
  const m = mouthAt(clips, t), on = speaking(clips, t) ? 1 : 0;
  return { nod: (m - 0.3) * 0.06 * on, gesture: on * (0.5 + 0.5 * Math.sin(t * 3.1)) * m };
}

module.exports = { walk, jog, idle, mouthAt, speaking, talkBeat };
