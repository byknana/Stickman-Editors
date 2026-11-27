"""Reusable cue-sheet tools.

A cue sheet is a text file of `beat | speaker | text [| tts text]` lines.
- parse(): returns cue dicts in order.
- verify(): proves every word of the source script is spoken exactly once, in order.
- takes(): groups cues into TTS takes (consecutive narrator lines inside one beat share a take).
"""
import json, re, sys

def parse(path):
    cues = []
    for raw in open(path, encoding='utf-8'):
        line = raw.rstrip('\n')
        if not line.strip() or line.lstrip().startswith('#'):
            continue
        parts = [p.strip() for p in line.split('|')]
        beat, speaker, text = int(parts[0]), parts[1], parts[2]
        tts = parts[3] if len(parts) > 3 and parts[3] else text.strip('"')
        cues.append({'id': len(cues), 'beat': beat, 'speaker': speaker, 'text': text, 'tts': tts})
    return cues

def _norm(s):
    s = s.replace('’', "'").replace('—', ' ')
    return re.sub(r"[^a-z0-9']+", ' ', s.lower()).split()

def verify(cues, script_lines):
    """script_lines: the spoken script, one paragraph per item. Raises on any mismatch."""
    want = _norm(' '.join(script_lines))
    got = _norm(' '.join(c['text'] for c in cues))
    if want != got:
        for i, (a, b) in enumerate(zip(want, got)):
            if a != b:
                ctx = ' '.join(want[max(0, i - 6):i + 6])
                raise SystemExit(f'Cue sheet differs from script at word {i}: script "{a}" vs cues "{b}"\n  …{ctx}…')
        raise SystemExit(f'Cue sheet length differs: script {len(want)} words, cues {len(got)} words')
    return len(want)

def takes(cues, narrator='N'):
    out, cur = [], None
    for c in cues:
        if c['speaker'] == narrator and cur and cur['speaker'] == narrator and cur['beat'] == c['beat']:
            cur['cues'].append(c['id'])
            cur['tts'] += ' ' + c['tts']
            continue
        cur = {'take': len(out), 'beat': c['beat'], 'speaker': c['speaker'], 'cues': [c['id']], 'tts': c['tts']}
        out.append(cur)
    return out

if __name__ == '__main__':
    cue_path, script_path, out_path = sys.argv[1:4]
    cues = parse(cue_path)
    n = verify(cues, [l for l in open(script_path, encoding='utf-8').read().splitlines() if l.strip()])
    t = takes(cues)
    json.dump({'cues': cues, 'takes': t}, open(out_path, 'w'), indent=1, ensure_ascii=False)
    print(f'OK: {len(cues)} cues, {n} words match the script exactly, {len(t)} TTS takes')
