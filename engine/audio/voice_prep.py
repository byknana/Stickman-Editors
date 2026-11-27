"""Reusable voice post-processing.

Inputs : cues.json (cues + takes), raw take WAVs, a post config:
         {"speaker": {"N": {"tempo": 0.95, "pitch_semitones": 0}}, "cue_tempo": {"<cue id>": 0.8}}
Outputs: one processed WAV per cue (trimmed, levelled, tempo/pitch adjusted, short fades),
         voice_index.json with each cue's duration and a 24 fps mouth-openness envelope.

Multi-line takes are split at the pauses closest to where each line should end
(estimated from character counts), so each script line becomes its own clip.
"""
import json, os, subprocess, sys, wave
import numpy as np

SR = 48000

def read(path):
    with wave.open(path) as w:
        sr, n, ch, sw = w.getframerate(), w.getnframes(), w.getnchannels(), w.getsampwidth()
        x = np.frombuffer(w.readframes(n), {2: np.int16, 4: np.int32}[sw]).astype(np.float32)
    x /= {2: 32768.0, 4: 2147483648.0}[sw]
    if ch > 1: x = x.reshape(-1, ch).mean(1)
    if sr != SR: raise SystemExit(f'{path}: expected {SR} Hz, got {sr}')
    return x

def write(path, x):
    y = np.clip(x, -1, 1)
    with wave.open(path, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((y * 32767).astype(np.int16).tobytes())

def envelope(x, win=0.015):
    k = max(1, int(win * SR))
    return np.sqrt(np.convolve(x * x, np.ones(k) / k, 'same'))

def silences(x, min_len=0.12, rel=0.04):
    e = envelope(x, 0.02); thr = rel * e.max()
    quiet = e < thr
    out, i, n = [], 0, len(x)
    while i < n:
        if quiet[i]:
            j = i
            while j < n and quiet[j]: j += 1
            if (j - i) / SR >= min_len: out.append((i, j))
            i = j
        else:
            i += 1
    return out

def trim(x, rel=0.02, pad=0.03):
    e = envelope(x, 0.01); idx = np.where(e > rel * e.max())[0]
    if not len(idx): return x
    a = max(0, idx[0] - int(pad * SR)); b = min(len(x), idx[-1] + int(pad * SR))
    return x[a:b]

def fades(x, fi=0.01, fo=0.04):
    y = x.copy(); a, b = int(fi * SR), int(fo * SR)
    if len(y) > a + b:
        y[:a] *= np.linspace(0, 1, a); y[-b:] *= np.linspace(1, 0, b)
    return y

def split_take(x, texts):
    """Cut x into len(texts) parts at pauses nearest the char-proportional boundaries."""
    if len(texts) == 1: return [x], [0.0]
    gaps = [((a + b) // 2, b - a) for a, b in silences(x)]
    lens = np.array([len(t) for t in texts], float)
    expect = np.cumsum(lens)[:-1] / lens.sum() * len(x)
    cuts, errs, used, lo = [], [], set(), 0
    for e in expect:
        cand = [(abs(c - e) - 0.5 * w, c) for c, w in gaps if c > lo and c not in used]
        if not cand: raise SystemExit('not enough pauses to split take: ' + ' / '.join(texts))
        _, c = min(cand)
        used.add(c); cuts.append(c); errs.append(abs(c - e) / SR); lo = c
    bounds = [0] + cuts + [len(x)]
    return [x[bounds[i]:bounds[i + 1]] for i in range(len(texts))], errs

def rubberband(x, tempo, semis, tmp):
    if abs(tempo - 1) < 1e-3 and abs(semis) < 1e-3: return x
    a, b = tmp + '_in.wav', tmp + '_out.wav'
    write(a, x)
    f = f'rubberband=tempo={tempo:.4f}:pitch={2 ** (semis / 12):.5f}:formant=preserved:transients=smooth:window=standard'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', a, '-af', f, '-ar', str(SR), '-ac', '1', b], check=True)
    y = read(b); os.remove(a); os.remove(b)
    return y

def cap_pauses(x, max_pause):
    """Shorten any internal pause longer than max_pause (keeps delivery, removes dead air)."""
    if not max_pause: return x
    keep, last = [], 0
    for a, b in silences(x, min_len=max_pause + 0.02, rel=0.035):
        if a == 0 or b >= len(x): continue
        half = int(max_pause * SR / 2)
        keep.append(x[last:a + half]); last = b - half
    keep.append(x[last:])
    out = keep[0]
    for seg in keep[1:]:  # 10 ms crossfade at each join
        n = min(480, len(out), len(seg))
        if n: out = np.concatenate([out[:-n], out[-n:] * np.linspace(1, 0, n) + seg[:n] * np.linspace(0, 1, n), seg[n:]])
        else: out = np.concatenate([out, seg])
    return out

def level(x, target_rms_db=-20.0):
    e = envelope(x, 0.05); active = e[e > 0.1 * e.max()]
    rms = np.sqrt((active ** 2).mean()) if len(active) else 1e-4
    y = x * (10 ** (target_rms_db / 20) / rms)
    pk = np.abs(y).max()
    return y * (0.89 / pk) if pk > 0.89 else y

def phrases(x, min_gap=0.13):
    """Start times (s) of each spoken phrase, split at pauses — lets scenes sync to words like 'Sky. Pigeons.'"""
    starts = [0.0] + [b / SR for a, b in silences(x, min_len=min_gap, rel=0.05) if a > 0 and b < len(x)]
    return [round(s, 3) for s in starts]

def mouth_track(x, fps=24):
    hop = SR // fps; e = envelope(x, 0.03)
    v = np.array([e[i:i + hop].mean() for i in range(0, len(e), hop)])
    v = v / (np.percentile(v, 95) + 1e-9)
    return [round(float(min(1, max(0, (a - 0.08) / 0.8))), 3) for a in v]

def main(cues_json, raw_dir, post_json, out_dir, index_json):
    d = json.load(open(cues_json)); post = json.load(open(post_json))
    cues = {c['id']: c for c in d['cues']}
    os.makedirs(out_dir, exist_ok=True)
    index, report = {}, []
    for t in d['takes']:
        x = trim(read(os.path.join(raw_dir, f"take_{t['take']:03d}.wav")))
        parts, errs = split_take(x, [cues[i]['tts'] for i in t['cues']])
        sp = post['speaker'][t['speaker']]
        for cid, part, err in zip(t['cues'], parts, errs + [0.0]):
            tempo = post.get('cue_tempo', {}).get(str(cid), sp.get('tempo', 1.0))
            y = rubberband(trim(part), tempo, sp.get('pitch_semitones', 0), os.path.join(out_dir, f'tmp{cid}'))
            y = fades(level(cap_pauses(trim(y), sp.get('max_pause', 0)), sp.get('rms_db', -20)))
            p = os.path.join(out_dir, f'cue_{cid:03d}.wav'); write(p, y)
            index[cid] = {'file': os.path.basename(p), 'speaker': t['speaker'], 'beat': t['beat'],
                          'dur': round(len(y) / SR, 3), 'phrases': phrases(y), 'mouth': mouth_track(y)}
            if err > 0.6: report.append(f'cue {cid}: split point {err:.2f}s from estimate, check "{cues[cid]["text"][:40]}"')
    json.dump(index, open(index_json, 'w'))
    print(f'{len(index)} cue clips written, total speech {sum(v["dur"] for v in index.values()):.1f}s')
    for r in report: print('WARN', r)

if __name__ == '__main__':
    main(*sys.argv[1:6])
