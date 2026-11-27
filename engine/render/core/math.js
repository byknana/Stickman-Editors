'use strict';
// Timing, easing, keyframes and deterministic noise shared by every scene.

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const inv = (a, b, x) => clamp((x - a) / (b - a));

const ease = {
  linear: t => t,
  in: t => t * t,
  out: t => 1 - (1 - t) * (1 - t),
  inOut: t => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
  in3: t => t * t * t,
  out3: t => 1 - Math.pow(1 - t, 3),
  inOut3: t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  outBack: t => { const c = 1.6; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); },
  outElastic: t => (t === 0 || t === 1 ? t : Math.pow(2, -9 * t) * Math.sin((t * 10 - 0.75) * (2 * Math.PI) / 3) + 1),
  step: t => (t < 1 ? 0 : 1),
};

// Smoothly go from a to b between times t0 and t1.
function tween(t, t0, t1, a, b, e = ease.inOut) { return lerp(a, b, e(inv(t0, t1, t))); }

// Keyframes: kf(t, [[time, value, easeIntoThisKey?], ...]). Values may be numbers or flat objects/arrays of numbers.
function kf(t, keys) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [t1, v1, e] = keys[i];
    if (t <= t1) {
      const [t0, v0] = keys[i - 1];
      const u = (e || ease.inOut)(inv(t0, t1, t));
      return mix(v0, v1, u);
    }
  }
  return keys[keys.length - 1][1];
}
function mix(a, b, u) {
  if (typeof a === 'number') return lerp(a, b, u);
  if (Array.isArray(a)) return a.map((x, i) => mix(x, b[i], u));
  const o = {};
  for (const k in a) o[k] = k in b ? mix(a[k], b[k], u) : a[k];
  return o;
}

// Deterministic randomness so every render of a frame is identical.
function rng(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}
function hash(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
function noise1(x, seed = 0) {
  const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
  return lerp(hash(i + seed * 57), hash(i + 1 + seed * 57), u) * 2 - 1;
}
// Gentle wobble for handheld camera, breathing and idle sway.
function wobble(t, freq = 1, seed = 0) { return noise1(t * freq, seed) * 0.6 + noise1(t * freq * 2.3, seed + 9) * 0.4; }

// Timed events (blinks, twitches) at pseudo-random intervals.
function blinkAt(t, seed = 1, every = 3.2) {
  let acc = 0, k = 0;
  while (acc < t + 1) {
    acc += every * (0.6 + hash(seed * 31 + k) * 0.8);
    const d = t - acc;
    if (d > -0.001 && d < 0.14) return Math.sin((d / 0.14) * Math.PI);
    k++;
    if (k > 10000) break;
  }
  return 0;
}

const TAU = Math.PI * 2;
module.exports = { clamp, lerp, inv, ease, tween, kf, mix, rng, hash, noise1, wobble, blinkAt, TAU };
