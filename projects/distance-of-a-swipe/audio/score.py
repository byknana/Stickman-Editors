"""Original procedural score for THE DISTANCE OF A SWIPE. Sparse by design: silence carries the second half.
Each cue renders to a mono array of the requested length (with its own fades)."""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '../../../engine/audio'))
import numpy as np
from synth import SR, piano, pad, bell, celesta, pluck, drone, reverb, midi, lowpass, highpass, adsr, noise

def canvas(d): return np.zeros(int((d + 4) * SR), np.float32)
def put(buf, x, t):
    a = int(t * SR); b = min(len(buf), a + len(x))
    if b > a: buf[a:b] += x[:b - a]
def finish(buf, d, fi=0.8, fo=1.5, t60=2.4, wet=0.3):
    y = reverb(buf, t60, wet)[:int(d * SR)]
    n = len(y); a, b = min(n, int(fi * SR)), min(n, int(fo * SR))
    if a: y[:a] *= np.linspace(0, 1, a)
    if b: y[-b:] *= np.linspace(1, 0, b)
    return y

def dawn_pad(d):  # cold, grey morning: Dm(add9) / Bb(add9) slowly alternating
    b = canvas(d)
    chords = [[50, 57, 64, 65], [46, 53, 60, 62]]
    for i, t in enumerate(np.arange(0, d, 6.0)):
        for n in chords[i % 2]: put(b, pad(midi(n), 6.5, 0.12, bright=0.3, attack=2.0, release=2.5), t)
    return finish(b, d, 2.0, 2.5, 3.0, 0.35)

def tense_note(d):  # a single low held string note with a thin high harmonic
    b = canvas(d)
    put(b, pad(midi(45), d, 0.35, bright=0.6, attack=0.6, release=1.0), 0)
    put(b, pad(midi(69), d, 0.05, voices=2, bright=1.0, attack=1.5, release=1.0), 0.3)
    return finish(b, d, 0.3, 1.0, 1.6, 0.2)

PLUCK_MOTIF = [(0, 72), (0.5, 76), (1.0, 79), (1.5, 76), (2.0, 74), (2.5, 77), (3.0, 81), (3.25, 79), (3.5, 77)]
def plucky(d, bpm=112):
    b = canvas(d); beat = 60 / bpm; bar = 4 * beat; bass = [48, 45, 41, 43]
    for k, t0 in enumerate(np.arange(0, d, bar)):
        for off, n in PLUCK_MOTIF: put(b, pluck(midi(n), 0.5, 0.35), t0 + off * beat)
        for i in range(4): put(b, pluck(midi(bass[k % 4]), 0.7, 0.45), t0 + i * beat)
        if k % 2: put(b, celesta(midi(84 + (k % 3) * 2), 1.0, 0.18), t0 + 3.5 * beat)
    return finish(b, d, 0.05, 0.6, 1.2, 0.15)

def rule(d, bpm=100):  # the same pizzicato idea, simplified; it stops dead on "The feed decided."
    b = canvas(d); beat = 60 / bpm
    for k, t0 in enumerate(np.arange(0, d, 4 * beat)):
        for i, n in enumerate([60, 64, 67, 64]): put(b, pluck(midi(n + (k % 2) * 2), 0.5, 0.35), t0 + i * beat)
        put(b, pluck(midi(36 + (k % 2) * 5), 0.8, 0.5), t0)
    return finish(b, d, 0.05, 0.03, 0.6, 0.08)

def walk_sparse(d):  # sparse piano notes over a soft pad: a man not looking up
    b = canvas(d); notes = [64, 67, 71, 69, 67, 64, 62, 64, 67, 74, 71, 69]
    for i, t in enumerate(np.arange(0.2, d, 1.35)): put(b, piano(midi(notes[i % len(notes)]), 1.2, 0.32), t)
    for i, t in enumerate(np.arange(0, d, 5.4)):
        for n in ([40, 47, 55] if i % 2 == 0 else [36, 43, 52]): put(b, pad(midi(n), 5.8, 0.07, bright=0.2, attack=1.5, release=2.0), t)
    return finish(b, d, 0.4, 2.0, 2.4, 0.3)

def drone_cold(d):  # the launderette: a low drone, glassy high tones, unease
    b = canvas(d); put(b, drone(midi(38), d, 0.35, 5), 0)
    for i, t in enumerate(np.arange(1.0, d, 3.1)): put(b, bell(midi([86, 89, 84, 91][i % 4]), 3.5, 0.05, decay=2.0), t)
    put(b, highpass(noise(d, 9), 5000) * 0.015 * adsr(int(d * SR), 3, 0.1, 1, 2), 0)
    return finish(b, d, 2.0, 2.5, 3.5, 0.4)

WARM = [  # (beat, midi, length beats) — a simple, warm theme in F major
    (0, 69, 2), (2, 67, 1), (3, 65, 1), (4, 67, 3), (8, 69, 2), (10, 72, 1), (11, 70, 1), (12, 69, 3),
    (16, 65, 2), (18, 67, 1), (19, 69, 1), (20, 70, 2), (22, 69, 1), (23, 67, 1), (24, 65, 4)]
CHORDS = [[41, 53, 57, 60], [40, 52, 55, 60], [38, 50, 53, 57], [34, 50, 53, 58], [41, 53, 57, 60], [43, 50, 55, 58], [36, 52, 55, 58], [41, 53, 57, 60]]
def warm_melody(d, bpm=70, vel=0.45, melody=True, start_bar=0):
    b = canvas(d); beat = 60 / bpm; cycle = 32 * beat
    for c0 in np.arange(0, d, cycle):
        for i, ch in enumerate(CHORDS):
            t = c0 + i * 4 * beat
            for j, n in enumerate(ch): put(b, piano(midi(n), 3.6 * beat, vel * (0.55 if j else 0.7), 0.6), t + j * 0.04)
        if melody:
            for bt, n, ln in WARM: put(b, piano(midi(n + 12), ln * beat, vel * 0.8, 1.0), c0 + bt * beat)
    return finish(b, d, 0.3, 2.0, 2.6, 0.32)
def warm_melody_soft(d): return warm_melody(d, 64, 0.3, melody=False)
def warm_melody_return(d): return warm_melody(d, 66, 0.32, melody=True)

def night_soft(d):  # warm night kitchen: celesta and low piano, very sparse
    b = canvas(d); notes = [80, 75, 77, 72, 75, 70, 72, 68]
    for i, t in enumerate(np.arange(0.5, d, 2.2)): put(b, celesta(midi(notes[i % len(notes)]), 2.0, 0.22), t)
    for i, t in enumerate(np.arange(0, d, 4.4)):
        for n in ([44, 51, 60] if i % 2 == 0 else [41, 48, 56]): put(b, piano(midi(n), 4.0, 0.18, 0.3), t)
    return finish(b, d, 1.0, 2.5, 2.8, 0.35)

CUES = {f.__name__: f for f in (dawn_pad, tense_note, plucky, rule, walk_sparse, drone_cold, warm_melody, warm_melody_soft, warm_melody_return, night_soft)}
