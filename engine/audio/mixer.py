"""Reusable mixing tools: stereo buses, placement with panning, sidechain ducking, mastering via ffmpeg loudnorm."""
import json, subprocess, wave
import numpy as np
from synth import SR, lowpass

class Bus:
    def __init__(self, seconds): self.x = np.zeros((int(seconds * SR) + SR, 2), np.float32)
    def place(self, mono, t, gain_db=0.0, pan=0.0):
        """pan: -1..1, or an array (same length as mono) for moving sounds."""
        a = int(round(t * SR))
        if a >= len(self.x) or len(mono) == 0: return
        if a < 0: mono = mono[-a:]; a = 0
        b = min(len(self.x), a + len(mono)); m = mono[:b - a] * (10 ** (gain_db / 20))
        p = np.clip(pan[:b - a] if isinstance(pan, np.ndarray) else pan, -1, 1)
        ang = (p + 1) * np.pi / 4
        self.x[a:b, 0] += m * np.cos(ang); self.x[a:b, 1] += m * np.sin(ang)
    def mono(self): return self.x.mean(1)

def rms_db(x):
    e = np.abs(x); act = x[e > 0.05 * (e.max() + 1e-9)]
    return float(20 * np.log10(np.sqrt((act ** 2).mean()) + 1e-9)) if len(act) else -120.0

def to_level(x, target_db, peak_ceiling_db=-3.0):
    """Scale so the active part sits at target RMS dBFS, never peaking above the ceiling."""
    if len(x) == 0: return x
    y = x * 10 ** ((target_db - rms_db(x)) / 20)
    pk = np.abs(y).max(); ceil = 10 ** (peak_ceiling_db / 20)
    return y * (ceil / pk) if pk > ceil else y

def envelope(x, win=0.05):
    k = int(win * SR); e = np.sqrt(np.convolve(x * x, np.ones(k) / k, 'same'))
    return e

def duck(music, voice, depth_db=6.0, thresh=0.01, attack=0.08, release=0.6):
    """Lower music while voice is active. music: (n,2); voice: mono (n,)."""
    e = envelope(voice, 0.04); on = (e > thresh).astype(np.float32)
    # smooth gate with asymmetric attack/release (downsampled for speed)
    hop = 240; g = on[::hop]; out = np.zeros_like(g); a, r, v = hop / SR / attack, hop / SR / release, 0.0
    for i, x in enumerate(g):
        v += (x - v) * (a if x > v else r); out[i] = v
    gain = 10 ** (-depth_db * np.repeat(out, hop)[:len(music)] / 20)
    return music * gain[:, None]

def write_wav(path, x):
    y = np.clip(x, -1, 1)
    if y.ndim == 1: y = y[:, None]
    with wave.open(path, 'wb') as w:
        w.setnchannels(y.shape[1]); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((y * 32767).astype(np.int16).tobytes())

def read_wav(path):
    with wave.open(path) as w:
        n, ch = w.getnframes(), w.getnchannels()
        x = np.frombuffer(w.readframes(n), np.int16).astype(np.float32) / 32768
    return x.reshape(-1, ch).mean(1) if ch > 1 else x

def master(in_wav, out_wav, lufs=-16.0, tp=-1.5):
    """Two-pass EBU R128 loudness normalisation with true-peak limiting."""
    r = subprocess.run(['ffmpeg', '-hide_banner', '-i', in_wav, '-af', f'loudnorm=I={lufs}:TP={tp}:LRA=11:print_format=json', '-f', 'null', '-'], capture_output=True, text=True)
    js = r.stderr[r.stderr.rindex('{'):r.stderr.rindex('}') + 1]; m = json.loads(js)
    af = (f"loudnorm=I={lufs}:TP={tp}:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}:"
          f"measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true,alimiter=limit={10 ** ((tp - 0.3) / 20):.4f}:level=disabled,aresample=48000")
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', in_wav, '-af', af, '-ar', '48000', out_wav], check=True)
    r = subprocess.run(['ffmpeg', '-hide_banner', '-i', out_wav, '-af', 'loudnorm=print_format=json', '-f', 'null', '-'], capture_output=True, text=True)
    m2 = json.loads(r.stderr[r.stderr.rindex('{'):r.stderr.rindex('}') + 1])
    return {'integrated_lufs': float(m2['input_i']), 'true_peak_dbtp': float(m2['input_tp']), 'lra': float(m2['input_lra'])}
