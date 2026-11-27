"""Build the full soundtrack for THE DISTANCE OF A SWIPE from build/timeline.json, master it, mux with the video,
and write the subtitle file and timed shot list.
Usage: python3 audio/mix.py            (run from the project folder)"""
import json, os, subprocess, sys, zlib
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
sys.path.insert(0, os.path.join(ROOT, '../../engine/audio')); sys.path.insert(0, HERE)
import numpy as np
from synth import SR, sfx, reverb, lowpass, highpass
from mixer import Bus, to_level, duck, write_wav, read_wav, master, rms_db
import score

BUILD = os.path.join(ROOT, 'build'); OUT = os.path.join(BUILD, 'audio'); os.makedirs(OUT, exist_ok=True)
tl = json.load(open(os.path.join(BUILD, 'timeline.json')))
TOTAL = tl['total']; SH = {s['name']: s for s in tl['shots']}
start = lambda n: SH[n]['start']; end = lambda n: SH[n]['start'] + SH[n]['dur']
cue_abs = {c['id']: c for c in tl['cues']}
VOICE_REF = -20.0  # dBFS RMS that every voice clip is levelled to

# ---------------- dialogue + narration ----------------
voice = Bus(TOTAL)
SPECIAL = {42: 'message', 74: 'upstairs', 77: 'upstairs', 14: 'outdoor'}
for c in tl['cues']:
    x = read_wav(os.path.join(ROOT, 'audio', 'voice', c['file']))
    kind = SPECIAL.get(c['id'])
    if kind == 'message': x = reverb(lowpass(x, 5000), 1.6, 0.35) * 0.85
    elif kind == 'upstairs': x = reverb(lowpass(x, 2500), 1.0, 0.32) * 0.6
    elif kind == 'outdoor': x = reverb(x, 0.9, 0.15)
    elif c['speaker'] != 'N': x = reverb(x, 0.55, 0.12)      # small room / street air on dialogue; narrator stays dry
    voice.place(x, c['start'], 0.0, {'WOMAN': -0.12, 'JONAH': 0.06}.get(c['speaker'], 0.0))
print('voice placed')

# ---------------- music ----------------
mus = Bus(TOTAL)
def music_cue(name, t0, t1, level, hard_stop=False):
    d = max(0.5, t1 - t0); y = score.CUES[name](d)
    if hard_stop: y[-int(0.02 * SR):] *= np.linspace(1, 0, int(0.02 * SR))
    mus.place(to_level(y, level), t0)
m10 = SH['b10_rule']['music']
PLAN = [
    ('dawn_pad', start('b02_pov'), end('b05_freeze'), -29),
    ('tense_note', start('b07_test') + 0.1, end('b07_lane'), -26),
    ('plucky', start('b09_montage') + 1.2, end('b09_split') + 0.2, -25),
    ('rule', start('b10_rule'), start('b10_rule') + m10['stopAt'], -25, True),
    ('walk_sparse', start('b14_walk'), end('b16_loops') - 1.4, -27),
    ('drone_cold', start('b17_drift') + 0.5, end('b19_banner'), -29),
    ('warm_melody', start('b21_signpost') + SH['b21_signpost']['music']['at'], end('b23_photos') + 0.3, -25),
    ('warm_melody_return', start('b24_stop') + 0.3, end('b25_pov') - 0.4, -27),
    ('night_soft', start('b27_room') + 0.6, end('b27_bored'), -29),
    ('night_soft', start('b29_talk'), end('b29_later') + 0.6, -29),
]
for p in PLAN: music_cue(*p)
print('music placed')

# ---------------- sound effects ----------------
fx = Bus(TOTAL); unknown = []
for s in tl['shots']:
    for e in s['sfx']:
        d = e.get('dur')
        try: y = sfx(e['name'], d=d, seed=zlib.crc32(f"{e['name']}{e['t']:.2f}".encode()) % 9973)
        except KeyError: unknown.append(e['name']); continue
        if d: y = y[:int(d * SR)]
        y = to_level(y.astype(np.float32), VOICE_REF + e.get('gain', -14))
        if e.get('ramp'): y = y * np.linspace(0, 1, len(y))
        n = min(len(y), int(0.02 * SR))
        if n: y[-n:] *= np.linspace(1, 0, n)
        pan = np.sin(np.linspace(0, 4 * np.pi, len(y))) * 0.7 if e.get('pan') == 'circle' else 0.0
        fx.place(y, e['t'], 0.0, pan)
if unknown: raise SystemExit('missing sfx recipes: ' + ', '.join(sorted(set(unknown))))
print('sfx placed')

# ---------------- ambience beds ----------------
amb = Bus(TOTAL)
BEDS = [('b01_eyes', 'b04_phone', 'traffic_loop', -32), ('b05_taxi', 'b08_facedown', 'traffic_loop', -28), ('b02_pov', 'b08_facedown', 'distant_engines', -33),
        ('b11_screentime', 'b12_dies', 'city_quiet', -34), ('b13_climb', 'b16_loops', 'street_day', -31), ('b17_drift', 'b19_banner', 'street_day', -37),
        ('b21_signpost', 'b26_d', 'street_day', -31), ('b27_room', 'b27_bored', 'fridge_hum_far', -40), ('b28_kitchen', 'b29_later', 'fridge_hum', -37),
        ('b30_morning', 'b30_mugs', 'fridge_hum_far', -41)]
for a, b, name, lvl in BEDS:
    d = end(b) - start(a); y = sfx(name, d=d, seed=len(name) * 7)[:int(d * SR)]
    y = to_level(y, lvl); f = min(len(y) // 2, int(0.8 * SR)); y[:f] *= np.linspace(0, 1, f); y[-f:] *= np.linspace(1, 0, f)
    amb.place(y, start(a), 0.0, 0.0)
print('ambience placed')

# ---------------- mix ----------------
v = voice.mono()
music = duck(mus.x, v, depth_db=7.0); ambience = duck(amb.x, v, depth_db=5.0); effects = duck(fx.x, v, depth_db=5.0, release=0.4)
mix = voice.x + music + effects + ambience
n = int(TOTAL * SR); mix = mix[:n]
for name, bus in (('voice', voice.x), ('music', music), ('sfx', effects), ('ambience', ambience)): write_wav(os.path.join(OUT, f'stem_{name}.wav'), bus[:n])
write_wav(os.path.join(OUT, 'mix_premaster.wav'), mix / max(1.0, np.abs(mix).max() / 0.98))
stats = master(os.path.join(OUT, 'mix_premaster.wav'), os.path.join(OUT, 'master.wav'))
lv = {k: round(rms_db(b.mean(1)), 1) for k, b in (('voice', voice.x), ('music', music), ('sfx', effects), ('ambience', ambience))}
print('master', stats, 'stem RMS dBFS', lv)
json.dump({'master': stats, 'stem_rms_dbfs': lv}, open(os.path.join(OUT, 'levels.json'), 'w'), indent=1)

# ---------------- subtitles + shot list ----------------
def ts(t): h, r = divmod(t, 3600); m, s = divmod(r, 60); return f'{int(h):02d}:{int(m):02d}:{int(s):02d},{int(round((s - int(s)) * 1000)) % 1000:03d}'
def wrap(txt, w=42):
    words, lines, cur = txt.split(), [], ''
    for wd in words:
        if len(cur) + len(wd) + 1 > w and cur: lines.append(cur); cur = wd
        else: cur = (cur + ' ' + wd).strip()
    lines.append(cur)
    if len(lines) > 2: mid = (len(words) + 1) // 2; lines = [' '.join(words[:mid]), ' '.join(words[mid:])]
    return '\n'.join(lines)
cues = json.load(open(os.path.join(BUILD, 'cues.json')))['cues']
with open(os.path.join(BUILD, 'the_distance_of_a_swipe.srt'), 'w') as f:
    for i, c in enumerate(tl['cues'], 1):
        txt = cues[c['id']]['text']
        if c['speaker'] != 'N' and not txt.startswith('"') and c['id'] == 42: txt = '"You awake?"'
        f.write(f"{i}\n{ts(c['start'])} --> {ts(c['start'] + c['dur'] + 0.15)}\n{wrap(txt)}\n\n")
with open(os.path.join(BUILD, 'shot_list.md'), 'w') as f:
    f.write('# THE DISTANCE OF A SWIPE — timed shot list\n\n| # | Start | Dur | Beat | Shot | Transition in | Description |\n|---|---|---|---|---|---|---|\n')
    for i, s in enumerate(tl['shots'], 1):
        m, sec = divmod(s['start'], 60)
        f.write(f"| {i} | {int(m)}:{sec:05.2f} | {s['dur']:.2f}s | {s['beat']} | {s['name']} | {s['transIn']} | {s['desc'].replace('|', '/')} |\n")
print('srt + shot list written')

# ---------------- mux ----------------
vid = os.path.join(BUILD, 'video_noaudio.mp4'); final = os.path.join(BUILD, 'THE_DISTANCE_OF_A_SWIPE.mp4')
if os.path.exists(vid):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', vid, '-i', os.path.join(OUT, 'master.wav'), '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-t', f'{TOTAL:.3f}', '-movflags', '+faststart', final], check=True)
    print('final video:', final)
else:
    print('video not rendered yet; run node render.js video, then re-run this script')
