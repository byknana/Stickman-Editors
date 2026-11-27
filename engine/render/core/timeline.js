'use strict';
// Reusable timeline layout: turns shot specs + measured voice clips into exact shot durations and cue times.
//
// spec.lines: [cueId | { cue, pre, at }]  — pre: extra pause before this line; at: fixed shot-local start time
// spec.lead (default 0.5): time before the first line; spec.tail (default 0.8): hold after the last line
// opts: gap between lines; preScale/leadScale/tailScale tighten or loosen a whole cut uniformly
// spec.dur: fixed duration (wins if longer than the lines need); spec.min: minimum duration
// Every shot gets S.cue(id) -> {start, end, dur, phrases[]}, S.clips(speaker) for mouth sync, S.ph(id, k) phrase start.

function layout(specs, voice, { gap = 0.45, preScale = 1, leadScale = 1, tailScale = 1 } = {}) {
  let T = 0;
  const cueAbs = {};
  for (const s of specs) {
    const cues = {};
    let t = (s.lead === undefined ? 0.5 : s.lead) * leadScale;
    (s.lines || []).forEach((L, i) => {
      const o = typeof L === 'number' ? { cue: L } : L, v = voice[o.cue];
      if (!v) throw new Error(`shot ${s.name}: no voice clip for cue ${o.cue}`);
      if (o.at !== undefined) t = o.at; else if (i > 0) t += gap + (o.pre || 0) * preScale; else t += (o.pre || 0) * preScale;
      cues[o.cue] = { start: t, dur: v.dur, end: t + v.dur, phrases: v.phrases, mouth: v.mouth, speaker: v.speaker };
      t += v.dur;
    });
    const need = (s.lines && s.lines.length ? t + (s.tail === undefined ? 0.8 : s.tail) * tailScale : 0);
    s.dur = Math.max(s.dur || 0, s.min || 0, need);
    s.cues = cues;
    s.cue = id => { const c = cues[id]; if (!c) throw new Error(`shot ${s.name}: cue ${id} not in this shot`); return c; };
    s.ph = (id, k) => { const c = s.cue(id); return c.start + (c.phrases[Math.min(k, c.phrases.length - 1)] || 0); };
    s.clips = speaker => Object.values(cues).filter(c => c.speaker === speaker);
    for (const id in cues) cueAbs[id] = { ...cues[id], abs: T + cues[id].start, shot: s.name };
    s.startAbs = T; T += s.dur;
  }
  return { total: T, cueAbs };
}

module.exports = { layout };
