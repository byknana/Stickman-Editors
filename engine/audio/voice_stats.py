"""Measure median pitch (F0), speaking duration and level of mono/stereo WAV files.
Usage: python3 voice_stats.py file.wav [...]"""
import sys, wave
import numpy as np

def load(path):
    with wave.open(path) as w:
        sr, n, ch, sw = w.getframerate(), w.getnframes(), w.getnchannels(), w.getsampwidth()
        raw = w.readframes(n)
    dt = {2: np.int16, 4: np.int32}[sw]
    x = np.frombuffer(raw, dt).astype(np.float32) / np.iinfo(dt).max
    if ch > 1: x = x.reshape(-1, ch).mean(1)
    return x, sr

def f0_track(x, sr, fmin=60, fmax=400, frame=0.04, hop=0.01):
    N, H = int(frame * sr), int(hop * sr)
    lo, hi = int(sr / fmax), int(sr / fmin)
    out = []
    thr = 0.1 * np.abs(x).max()
    for i in range(0, len(x) - N, H):
        f = x[i:i + N] * np.hanning(N)
        if np.sqrt((f ** 2).mean()) < thr * 0.15: continue
        ac = np.fft.irfft(np.abs(np.fft.rfft(f, 2 * N)) ** 2)[:N]
        if ac[0] <= 0: continue
        seg = ac[lo:hi] / ac[0]
        k = seg.argmax()
        if seg[k] > 0.45: out.append(sr / (lo + k))
    return np.array(out)

def voiced_span(x, sr):
    env = np.convolve(np.abs(x), np.ones(int(0.02 * sr)) / (0.02 * sr), 'same')
    idx = np.where(env > 0.02 * env.max())[0]
    return (idx[-1] - idx[0]) / sr if len(idx) else 0.0

if __name__ == '__main__':
    for p in sys.argv[1:]:
        x, sr = load(p)
        f0 = f0_track(x, sr)
        med = np.median(f0) if len(f0) else float('nan')
        print(f"{p.split('/')[-1]:24s} dur {len(x)/sr:5.2f}s speech {voiced_span(x, sr):5.2f}s  F0 median {med:6.1f} Hz  peak {20*np.log10(np.abs(x).max()+1e-9):6.1f} dBFS")
