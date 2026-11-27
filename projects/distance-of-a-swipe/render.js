'use strict';
// Build + render THE DISTANCE OF A SWIPE.
//   node render.js plan                 -> build/timeline.json (shot + cue times) and a printed shot list
//   node render.js stills [shot|all] [n] -> QC frames into build/qc/
//   node render.js video [workers]      -> build/video_noaudio.mp4 (parallel parts + concat)
//   node render.js part <i> <n>         -> (internal) render one slice
const fs = require('fs'), path = require('path'), { spawn, execFileSync } = require('child_process');
const E = require('../../engine/render');
const ROOT = __dirname, BUILD = path.join(ROOT, 'build');
// Editing pace for this film: tight gaps between lines, trimmed holds.
const PACE = { gap: 0.36, preScale: 0.72, leadScale: 0.8, tailScale: 0.7 };

function buildFilm() {
  const voiceRaw = JSON.parse(fs.readFileSync(path.join(BUILD, 'voice_index.json')));
  const cues = JSON.parse(fs.readFileSync(path.join(BUILD, 'cues.json'))).cues;
  const voice = {}; for (const k in voiceRaw) voice[k] = voiceRaw[k];
  const specs = [...require('./scenes/act1'), ...require('./scenes/act2'), ...require('./scenes/act3')];
  const { total, cueAbs } = E.timeline.layout(specs, voice, PACE);
  const film = new E.film.Film({ W: 1920, H: 1080, fps: 24, grain: 0 }); // direction: clean flat style, no film grain
  specs.forEach(s => film.add(s));
  return { film, specs, total, cueAbs, cues };
}

function plan() {
  const { specs, total, cueAbs, cues } = buildFilm();
  // every cue must be placed exactly once
  const placed = Object.keys(cueAbs).map(Number).sort((a, b) => a - b);
  const missing = cues.filter(c => !(c.id in cueAbs)).map(c => c.id);
  if (missing.length) throw new Error('cues not placed in any shot: ' + missing.join(','));
  const fmt = s => `${Math.floor(s / 60)}:${(s % 60).toFixed(2).padStart(5, '0')}`;
  const val = (v, s) => (typeof v === 'function' ? v(s) : v);
  const resolve = (o, s) => { const r = {}; for (const k in o) { const v = val(o[k], s); r[k] = typeof v === 'number' ? +v.toFixed(3) : v; } return r; };
  const shots = specs.map(s => ({ name: s.name, beat: s.beat, start: +s.start.toFixed(3), dur: +s.dur.toFixed(3), transIn: s.transIn ? s.transIn.type : 'cut', transDur: s.transIn && s.transIn.dur || 0, desc: s.desc || '', ambience: s.ambience || null,
    music: s.music ? resolve(s.music, s) : null,
    sfx: (s.sfx || []).map(e => { const r = resolve(e, s); r.t = +(s.start + r.t).toFixed(3); return r; }) }));
  const out = { total: +total.toFixed(3), shots, cues: placed.map(id => ({ id, text: cues[id].text, speaker: cues[id].speaker, start: +cueAbs[id].abs.toFixed(3), dur: cueAbs[id].dur, file: `cue_${String(id).padStart(3, '0')}.wav` })) };
  fs.writeFileSync(path.join(BUILD, 'timeline.json'), JSON.stringify(out, null, 1));
  for (const s of shots) console.log(`${fmt(s.start)}  ${s.dur.toFixed(2).padStart(6)}s  b${String(s.beat).padStart(2)}  ${s.name.padEnd(18)} ${s.transIn}`);
  console.log(`TOTAL ${fmt(total)}  (${specs.length} shots, ${placed.length}/${cues.length} cues placed)`);
}

function stills(which = 'all', n = 3) {
  const { film, specs } = buildFilm();
  fs.mkdirSync(path.join(BUILD, 'qc'), { recursive: true });
  const list = which === 'all' ? specs : specs.filter(s => which.split(',').some(w => s.name.startsWith(w)));
  for (const s of list) for (let k = 0; k < n; k++) {
    const T = s.start + s.dur * (n === 1 ? 0.5 : (0.08 + 0.84 * k / (n - 1)));
    const c = film.drawFrame(Math.round(T * film.fps));
    fs.writeFileSync(path.join(BUILD, 'qc', `${s.name}_${k}.png`), c.toBuffer('image/png'));
  }
  console.log(`wrote ${list.length * n} stills`);
}

async function part(i, n) {
  const { film } = buildFilm();
  const F = film.frames(), a = Math.floor(F * i / n), b = Math.floor(F * (i + 1) / n);
  await film.renderRange(a, b, path.join(BUILD, 'parts', `part_${String(i).padStart(2, '0')}.mp4`), f => { if (f % 480 === 0) console.log(`[part ${i}] frame ${f}/${b}`); });
}

async function video(workers = 4) {
  fs.mkdirSync(path.join(BUILD, 'parts'), { recursive: true });
  const t0 = Date.now();
  await Promise.all(Array.from({ length: workers }, (_, i) => new Promise((res, rej) => {
    const p = spawn(process.execPath, [__filename, 'part', String(i), String(workers)], { stdio: 'inherit' });
    p.on('close', c => (c === 0 ? res() : rej(new Error('part ' + i + ' failed'))));
  })));
  const list = path.join(BUILD, 'parts', 'list.txt');
  fs.writeFileSync(list, Array.from({ length: workers }, (_, i) => `file 'part_${String(i).padStart(2, '0')}.mp4'`).join('\n'));
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', path.join(BUILD, 'video_noaudio.mp4')]);
  console.log(`video rendered in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
}

const [cmd, a1, a2] = process.argv.slice(2);
if (cmd === 'plan') plan();
else if (cmd === 'stills') stills(a1, +(a2 || 3));
else if (cmd === 'part') part(+a1, +a2).catch(e => { console.error(e); process.exit(1); });
else if (cmd === 'video') video(+(a1 || 4)).catch(e => { console.error(e); process.exit(1); });
else console.log('usage: node render.js plan|stills [shot] [n]|video [workers]');
