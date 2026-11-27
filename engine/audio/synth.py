"""Reusable procedural audio: instruments for original scores and a library of synthesized sound effects.
Everything is generated from code (no samples), so every asset is original and license-free.
All functions return mono float32 numpy arrays at SR unless noted."""
import numpy as np

SR = 48000
TAU = 2 * np.pi

def T(d): return np.arange(int(d * SR)) / SR
def rng(seed): return np.random.default_rng(seed)
def noise(d, seed=0): return rng(seed).standard_normal(int(d * SR)).astype(np.float32)
def midi(n): return 440.0 * 2 ** ((n - 69) / 12)

# ---------- filters (FFT based, zero-phase) ----------
def _shape(x, gain_fn):
    n = len(x)
    if n == 0: return x
    N = 1 << int(np.ceil(np.log2(n + 1)))
    X = np.fft.rfft(x, N); f = np.fft.rfftfreq(N, 1 / SR)
    return np.fft.irfft(X * gain_fn(f), N)[:n].astype(np.float32)
def lowpass(x, fc, order=2): return _shape(x, lambda f: 1 / np.sqrt(1 + (f / fc) ** (2 * order)))
def highpass(x, fc, order=2): return _shape(x, lambda f: 1 / np.sqrt(1 + (fc / np.maximum(f, 1e-3)) ** (2 * order)))
def bandpass(x, lo, hi, order=2): return highpass(lowpass(x, hi, order), lo, order)
def peak(x, fc, q=4.0, gain=1.0): return _shape(x, lambda f: 1 + gain / (1 + ((f - fc) / (fc / q)) ** 2))

# ---------- envelopes ----------
def adsr(n, a=0.01, d=0.1, s=0.7, r=0.2):
    e = np.ones(n, np.float32) * s
    A, D, R = int(a * SR), int(d * SR), int(r * SR)
    A = min(A, n); e[:A] = np.linspace(0, 1, A)
    D = min(D, max(0, n - A)); e[A:A + D] = np.linspace(1, s, D)
    R = min(R, n); e[n - R:] *= np.linspace(1, 0, R)
    return e
def expdec(n, tau): return np.exp(-np.arange(n) / SR / tau).astype(np.float32)
def fade(x, fi=0.005, fo=0.02):
    y = x.copy(); a, b = int(fi * SR), int(fo * SR)
    if a: y[:a] *= np.linspace(0, 1, a)
    if b and len(y) > b: y[-b:] *= np.linspace(1, 0, b)
    return y
def norm(x, peak_db=-1.0):
    m = np.abs(x).max() if len(x) else 0
    return x * (10 ** (peak_db / 20) / m) if m > 0 else x

def tone(f, d, phase=0.0):
    f = np.broadcast_to(np.asarray(f, np.float64), (int(d * SR),))
    return np.sin(phase + TAU * np.cumsum(f) / SR).astype(np.float32)

# ---------- instruments ----------
def piano(f, d, vel=0.7, bright=1.0):
    n = int((d + 1.2) * SR); t = np.arange(n) / SR; y = np.zeros(n, np.float32)
    B = 0.00035
    for k in range(1, 10):
        fk = k * f * np.sqrt(1 + B * k * k)
        if fk > 12000: break
        amp = vel / k ** (1.35 - 0.25 * bright)
        tau = 2.8 * (220 / f) ** 0.35 / (1 + 0.55 * k)
        y += (amp * np.sin(TAU * fk * t + k) * np.exp(-t / tau)).astype(np.float32)
    ham = lowpass(noise(0.012, int(f)), 3000) * 0.08 * vel
    y[:len(ham)] += ham
    rel = int(d * SR); y[rel:] *= np.exp(-np.arange(n - rel) / SR / 0.12)
    y[:int(0.002 * SR)] *= np.linspace(0, 1, int(0.002 * SR))
    return y

def pad(f, d, vel=0.5, voices=3, bright=0.5, attack=0.8, release=1.2):
    n = int((d + release) * SR); t = np.arange(n) / SR; y = np.zeros(n, np.float32)
    for v in range(voices):
        det = 1 + (v - (voices - 1) / 2) * 0.004
        vib = 1 + 0.0025 * np.sin(TAU * (4.8 + v * 0.4) * t + v)
        ph = TAU * np.cumsum(f * det * vib) / SR
        for k in range(1, 12):
            if f * k > 6000: break
            y += (np.sin(k * ph + v) / k * np.exp(-k / (2 + 8 * bright))).astype(np.float32)
    env = adsr(n, attack, 0.3, 0.85, release)
    return y * env * vel / voices

def bell(f, d, vel=0.6, ratios=(0.5, 1, 1.19, 1.56, 2, 2.51, 3, 4.17), decay=3.0):
    n = int(d * SR); t = np.arange(n) / SR; y = np.zeros(n, np.float32)
    for i, r in enumerate(ratios):
        y += (np.sin(TAU * f * r * t + i) * np.exp(-t / (decay / (1 + i * 0.35))) / (1 + i * 0.5)).astype(np.float32)
    y[:96] *= np.linspace(0, 1, 96)
    return y * vel

def celesta(f, d=1.6, vel=0.5):
    n = int(d * SR); t = np.arange(n) / SR
    y = np.sin(TAU * f * t) * np.exp(-t / 0.7) + 0.35 * np.sin(TAU * f * 4 * t) * np.exp(-t / 0.15) + 0.2 * np.sin(TAU * f * 2 * t) * np.exp(-t / 0.4)
    y[:48] *= np.linspace(0, 1, 48)
    return (y * vel).astype(np.float32)

def pluck(f, d=0.8, vel=0.6):
    n = int(d * SR); t = np.arange(n) / SR; y = np.zeros(n, np.float32)
    for k in range(1, 8):
        y += (np.sin(TAU * f * k * t) * np.exp(-t * (6 + 5 * k)) / k).astype(np.float32)
    y[:48] *= np.linspace(0, 1, 48)
    return y * vel

def drone(f, d, vel=0.4, seed=0):
    t = T(d); lfo = 0.5 + 0.5 * np.sin(TAU * 0.07 * t)
    y = np.sin(TAU * f * t) + 0.5 * np.sin(TAU * f * 1.5 * t + 1) * lfo + 0.35 * np.sin(TAU * f * 2.003 * t)
    y += lowpass(noise(d, seed), f * 3) * 0.6
    return (y * adsr(len(t), 2.0, 0.5, 1, 2.5) * vel).astype(np.float32)

# ---------- reverb ----------
def reverb(x, t60=1.8, wet=0.25, pre=0.02, seed=7, tone=6000):
    n = int(t60 * SR)
    ir = rng(seed).standard_normal(n) * np.exp(-6.9 * np.arange(n) / n)
    ir = lowpass(ir.astype(np.float32), tone); ir = np.concatenate([np.zeros(int(pre * SR)), ir]); ir /= np.sqrt((ir ** 2).sum())
    N = 1 << int(np.ceil(np.log2(len(x) + len(ir))))
    w = np.fft.irfft(np.fft.rfft(x, N) * np.fft.rfft(ir, N), N)[:len(x) + len(ir)].astype(np.float32)
    out = np.zeros(len(w), np.float32); out[:len(x)] += x * (1 - wet); out += w * wet
    return out

# ---------- speech-like babble (tinny phone videos, murmur) ----------
VOWELS = [(730, 1090, 2440), (530, 1840, 2480), (270, 2290, 3010), (570, 840, 2410), (300, 870, 2240), (640, 1190, 2390)]
def babble(d, seed=0, pitch=(110, 220), rate=5.5, tinny=True, energy=1.0):
    r = rng(seed); n = int(d * SR); out = np.zeros(n, np.float32); t0 = 0.0
    while t0 < d:
        sl = r.uniform(0.07, 0.22); f0 = r.uniform(*pitch); v = VOWELS[r.integers(len(VOWELS))]
        tt = T(sl); f = f0 * (1 + 0.08 * np.sin(TAU * r.uniform(2, 5) * tt))
        src = np.zeros(len(tt), np.float32); ph = TAU * np.cumsum(f) / SR
        for k in range(1, 30):
            if f0 * k > 5000: break
            src += np.sin(k * ph) / k
        syl = sum(bandpass(src, fm * 0.85, fm * 1.15, 1) * g for fm, g in zip(v, (1, 0.6, 0.3)))
        if r.random() < 0.3: syl = syl + bandpass(noise(sl, int(t0 * 1000) + seed), 3000, 7000) * 0.3
        syl = syl * np.hanning(len(syl)).astype(np.float32) * energy
        a = int(t0 * SR); b = min(n, a + len(syl)); out[a:b] += syl[:b - a]
        t0 += sl + (r.uniform(0.15, 0.5) if r.random() < 1 / rate else r.uniform(0.0, 0.05))
    if tinny: out = np.tanh(bandpass(out, 700, 4200, 3) * 3) * 0.5
    return out

# ---------- sound-effects library ----------
def footsteps(d, rate=1.8, seed=0, soft=True, bare=True):
    r = rng(seed); n = int(d * SR); y = np.zeros(n, np.float32); t = 0.05
    while t < d:
        st = lowpass(noise(0.09, int(t * 997) + seed), 900 if bare else 2500) * expdec(int(0.09 * SR), 0.02)
        st += (np.sin(TAU * 80 * T(0.09)) * expdec(int(0.09 * SR), 0.03) * (0.6 if bare else 0.3)).astype(np.float32)
        a = int(t * SR); b = min(n, a + len(st)); y[a:b] += st[:b - a] * r.uniform(0.7, 1.0)
        t += 1 / rate * r.uniform(0.92, 1.08)
    return y

def whoosh(d, lo=300, hi=3000, seed=0, rise=True):
    n = int(d * SR); x = noise(d, seed); env = np.sin(np.linspace(0, np.pi, n)) ** 2
    if rise: env = env * np.linspace(0.6, 1.0, n)
    return bandpass(x, lo, hi) * env

def creak(d, f0=180, seed=0):
    t = T(d); r = rng(seed); f = f0 * (1 + 0.25 * np.sin(TAU * 0.8 * t)) * (1 + 0.05 * r.standard_normal(len(t)).cumsum() / np.sqrt(len(t)))
    pulses = (np.sin(TAU * np.cumsum(f) / SR) > 0.97).astype(np.float32)
    return bandpass(pulses, 200, 3000) * np.sin(np.linspace(0, np.pi, len(t)))

def click(d=0.03, fc=3000, seed=0): return bandpass(noise(d, seed), fc * 0.5, fc * 1.5) * expdec(int(d * SR), d / 5)

def chirps(d, seed=0, density=2.0):
    r = rng(seed); n = int(d * SR); y = np.zeros(n, np.float32); t = r.uniform(0, 0.5)
    while t < d - 0.4:
        cd = r.uniform(0.06, 0.15); f = np.linspace(r.uniform(2800, 4200), r.uniform(3500, 6000), int(cd * SR))
        c = tone(f, cd) * np.hanning(int(cd * SR)).astype(np.float32)
        for k in range(r.integers(1, 4)):
            a = int((t + k * cd * 1.3) * SR); b = min(n, a + len(c)); y[a:b] += c[:b - a] * 0.5
        t += r.exponential(1 / density)
    return y

def sfx(name, d=None, seed=1):
    """Synthesize a named sound effect. d overrides the natural length for loops/beds."""
    s = seed
    if name == 'bus_horn':
        t = T(1.3); y = sum(np.sign(np.sin(TAU * f * t)) * 0.3 for f in (233, 294, 349))
        return lowpass(y.astype(np.float32), 1800) * adsr(len(t), 0.01, 0.1, 0.9, 0.25)
    if name == 'long_horn':
        t = T(1.6); y = (np.sign(np.sin(TAU * 415 * t)) + np.sign(np.sin(TAU * 523 * t))) * 0.3
        return lowpass(y.astype(np.float32), 2500) * adsr(len(t), 0.01, 0.1, 0.9, 0.2)
    if name in ('eyes_snap', 'flick', 'swipe', 'swipe_soft', 'whip', 'duvet_whoosh', 'memory_flash', 'blur_rush', 'whoosh_up'):
        L = {'eyes_snap': 0.25, 'flick': 0.2, 'swipe': 0.3, 'swipe_soft': 0.25, 'whip': 0.45, 'duvet_whoosh': 0.7, 'memory_flash': 0.9, 'blur_rush': 2.6, 'whoosh_up': 1.6}[name]
        lo, hi = {'eyes_snap': (800, 4000), 'flick': (1500, 7000), 'swipe': (1200, 6000), 'swipe_soft': (900, 4000), 'whip': (400, 5000), 'duvet_whoosh': (200, 2500), 'memory_flash': (400, 8000), 'blur_rush': (200, 3000), 'whoosh_up': (200, 2500)}[name]
        y = whoosh(L, lo, hi, s)
        if name == 'memory_flash': y = y[::-1].copy() * 0.8 + bell(1046, L, 0.15)[:len(y)]
        return y
    if name == 'pigeon_wings':
        t = T(1.4); am = (0.5 + 0.5 * np.sin(TAU * 11 * t)) ** 3 * np.sin(np.linspace(0, np.pi, len(t)))
        return bandpass(noise(1.4, s), 400, 3500) * am
    if name in ('distant_engines', 'city_quiet', 'street_day'):
        dd = d or 4; t = T(dd); y = lowpass(noise(dd, s), 220) * (0.6 + 0.4 * np.sin(TAU * 0.13 * t))
        if name != 'distant_engines': y = y + chirps(dd, s, 0.6) * 0.15
        return y * adsr(len(t), 0.6, 0.1, 1, 0.8)
    if name in ('light_click', 'tap', 'phone_facedown', 'glasses_fold', 'kettle_click', 'clock_flip', 'pen_tap1'):
        y = click(0.04, {'light_click': 2200, 'tap': 4000, 'phone_facedown': 1500, 'glasses_fold': 3500, 'kettle_click': 1800, 'clock_flip': 2500}.get(name, 3000), s)
        if name in ('light_click', 'kettle_click', 'clock_flip'): y = np.concatenate([y, np.zeros(int(0.05 * SR), np.float32), click(0.03, 1500, s + 1) * 0.7])
        return y
    if name == 'traffic_loop' or name == 'car_pass':
        dd = d or 2.5; n = int(dd * SR); y = np.zeros(n, np.float32); r = rng(s)
        k = 0
        while True:
            st = r.uniform(-0.5, dd - 0.5) if name == 'traffic_loop' else 0.0
            L = r.uniform(1.4, 2.4); car = lowpass(noise(L, s + k), r.uniform(500, 1200)) * np.sin(np.linspace(0, np.pi, int(L * SR))) ** 2
            car += (np.sin(TAU * r.uniform(60, 110) * T(L)) * 0.3 * np.sin(np.linspace(0, np.pi, int(L * SR)))).astype(np.float32)
            a = max(0, int(st * SR)); b = min(n, a + len(car)); y[a:b] += car[:b - a]; k += 1
            if name == 'car_pass' or k > dd * 1.3: break
        return y
    if name == 'low_battery': return np.concatenate([fade(tone(880, 0.12)) * 0.5, np.zeros(int(0.05 * SR), np.float32), fade(tone(660, 0.18)) * 0.5])
    if name in ('notif_soft', 'refresh', 'text_pop', 'step_pop', 'ping'):
        f = {'notif_soft': (1318, 1760), 'refresh': (988,), 'text_pop': (784, 1175), 'step_pop': (523,), 'ping': (2093,)}[name]
        return np.concatenate([celesta(x, 0.5 if name != 'ping' else 0.9, 0.5) for x in f])
    if name == 'car_approach_brake':
        L = 2.2; t = T(L); eng = lowpass(noise(L, s), 400) * np.linspace(1, 0.2, len(t)) + np.sin(TAU * np.linspace(110, 60, len(t)) * t) * 0.3
        sq = tone(2600 + 80 * np.sin(TAU * 9 * t), L) * 0.12 * np.clip((t - 1.2) * 3, 0, 1) * np.clip((2.0 - t) * 5, 0, 1)
        return (eng + sq).astype(np.float32) * adsr(len(t), 0.3, 0.1, 1, 0.3)
    if name == 'shutter': return np.concatenate([click(0.03, 3000, s), np.zeros(int(0.06 * SR), np.float32), click(0.04, 2000, s + 1) * 0.8])
    if name in ('duvet_rustle', 'brush_prints', 'hedge_rustle', 'twig_pull', 'kneel', 'mug_slide'):
        L = {'duvet_rustle': 0.9, 'brush_prints': 0.6, 'hedge_rustle': 1.4, 'twig_pull': 0.7, 'kneel': 0.5, 'mug_slide': 0.6}[name]
        t = T(L); r = rng(s); am = np.abs(lowpass(r.standard_normal(len(t)).astype(np.float32), 18)) * 6
        band = {'duvet_rustle': (300, 2500), 'brush_prints': (1500, 7000), 'hedge_rustle': (1200, 8000), 'twig_pull': (1000, 6000), 'kneel': (100, 900), 'mug_slide': (600, 3000)}[name]
        y = bandpass(noise(L, s), *band) * am * np.sin(np.linspace(0, np.pi, len(t)))
        if name == 'twig_pull': y[:int(0.03 * SR)] += click(0.03, 2500, s) * 2
        if name == 'brush_prints':
            for i in range(4):
                c = celesta(2600 + i * 300, 0.2, 0.08); a = int(i * 0.1 * SR); m = min(len(c), len(y) - a)
                if m > 0: y[a:a + m] += c[:m]
        return y
    if name == 'bed_scrape':
        L = 0.55; t = T(L); y = bandpass(noise(L, s), 250, 1600) * (0.6 + 0.4 * np.sign(np.sin(TAU * 38 * t))) + creak(L, 140, s) * 0.5
        return y * adsr(len(t), 0.02, 0.1, 0.9, 0.12)
    if name == 'thunk':
        t = T(0.6); return (np.sin(TAU * np.linspace(90, 45, len(t)) * t) * expdec(len(t), 0.12) + lowpass(noise(0.6, s), 600) * expdec(len(t), 0.04)).astype(np.float32)
    if name in ('tyre_screech', 'van_brake'):
        L = 1.1 if name == 'tyre_screech' else 1.3; t = T(L)
        y = tone(1700 + 140 * np.sin(TAU * 13 * t), L) * 0.25 + bandpass(noise(L, s), 1500, 5000) * 0.5
        if name == 'van_brake': y += bandpass(noise(L, s + 3), 3000, 9000) * np.clip((t - 0.9) * 6, 0, 1) * 0.6
        return y.astype(np.float32) * adsr(len(t), 0.02, 0.2, 0.8, 0.3)
    if name in ('phone_drop_duvet', 'bin_step', 'mug_clink'):
        if name == 'phone_drop_duvet': t = T(0.3); return (lowpass(noise(0.3, s), 500) * expdec(len(t), 0.03) + np.sin(TAU * 110 * t) * expdec(len(t), 0.05) * 0.4).astype(np.float32)
        if name == 'bin_step': return bell(420, 0.8, 0.4, (1, 1.7, 2.6, 3.9, 5.1), 0.5) + lowpass(noise(0.8, s), 900) * expdec(int(0.8 * SR), 0.05)
        return bell(2100, 0.6, 0.4, (1, 2.3, 3.7), 0.25)
    if name == 'church_bell': return reverb(bell(392, 4.5, 0.7, decay=3.5), 2.5, 0.35)
    if name == 'fountain':
        dd = d or 2; t = T(dd); return (bandpass(noise(dd, s), 800, 8000) * 0.5 + bandpass(noise(dd, s + 1) * (rng(s).random(len(t)) > 0.995), 2000, 9000) * 2).astype(np.float32) * adsr(len(t), 0.2, 0.1, 1, 0.3)
    if name == 'snore':
        t = T(1.6); env = np.sin(np.linspace(0, np.pi, len(t))) ** 2
        return lowpass(noise(1.6, s) * (1 + np.sign(np.sin(TAU * 28 * t))), 700) * env * 0.6
    if name == 'cow_moo':
        L = 1.4; t = T(L); f = np.interp(t, [0, 0.3, 1.1, L], [150, 135, 118, 100])
        src = sum(np.sin(TAU * k * np.cumsum(f) / SR) / k for k in range(1, 20))
        return (peak(peak(src.astype(np.float32), 600, 4, 3), 1100, 5, 2) * adsr(len(t), 0.1, 0.2, 0.9, 0.3) * 0.3)
    if name == 'map_draw': t = T(2.0); return (tone(np.linspace(600, 1400, len(t)), 2.0) * 0.12 + bandpass(noise(2.0, s), 3000, 9000) * 0.2).astype(np.float32) * adsr(len(t), 0.2, 0.2, 0.8, 0.5)
    if name == 'power_down': t = T(0.9); return tone(np.geomspace(700, 70, len(t)), 0.9) * expdec(len(t), 0.4) * 0.6
    if name in ('bare_steps', 'jog_steps', 'soft_step', 'passers_steps', 'stairs_creak'):
        dd = d or {'soft_step': 0.25, 'stairs_creak': 2.2}.get(name, 2)
        rate = {'jog_steps': 3.2, 'passers_steps': 2.0, 'stairs_creak': 1.6}.get(name, 1.8)
        y = footsteps(dd, rate, s, bare=name != 'passers_steps')
        if name == 'stairs_creak': y = y + creak(dd, 160, s) * 0.5
        return y
    if name == 'print_shimmer':
        y = np.zeros(int(1.6 * SR), np.float32)
        for i, f in enumerate((2093, 2637, 3136, 3951, 4186)): seg = celesta(f, 1.0, 0.25); a = int(i * 0.1 * SR); y[a:a + len(seg)] += seg[:len(y) - a]
        return y
    if name in ('tinny_bed', 'noise_wall', 'tinny_rant', 'murmur'):
        dd = d or 3
        if name == 'murmur':
            a = babble(dd, s, (95, 140), 4, tinny=False); b = babble(dd, s + 1, (180, 240), 4, tinny=False)
            return lowpass(a + b * 0.8, 650)
        if name == 'tinny_rant': return babble(dd or 2.4, s, (140, 260), 9, energy=1.2)
        layers = 2 if name == 'tinny_bed' else 7
        y = sum(babble(dd, s + i, (100 + i * 20, 220 + i * 25), 5 + i) for i in range(layers)) / np.sqrt(layers)
        if name == 'noise_wall': y = y + lowpass(noise(dd, s), 300) * 0.3
        return y.astype(np.float32)
    if name == 'tinny_dog': return np.tanh(bandpass(np.concatenate([lowpass(noise(0.15, s), 500) * 2, tone(np.linspace(900, 1400, int(0.2 * SR)), 0.2)]), 700, 4000) * 3) * 0.5
    if name == 'tinny_crunch': return np.tanh(bandpass(noise(0.4, s) * (rng(s).random(int(0.4 * SR)) > 0.7), 700, 4000) * 3) * 0.5
    if name == 'tinny_meow':
        L = 0.7; t = T(L); f = np.interp(t, [0, 0.25, L], [520, 760, 480])
        src = sum(np.sin(TAU * k * np.cumsum(f) / SR) / k for k in range(1, 12))
        y = peak(src.astype(np.float32), 1200, 3, 4) * np.sin(np.linspace(0, np.pi, len(t)))
        return np.tanh(bandpass(y, 700, 4500) * 2) * 0.5
    if name == 'sign_buzz':
        dd = d or 4; t = T(dd); flick = (rng(s).random(int(dd * 8)) > 0.2).repeat(SR // 8)[:len(t)]
        y = (np.sign(np.sin(TAU * 100 * t)) * 0.2 + np.sin(TAU * 200 * t) * 0.3) * np.pad(flick, (0, max(0, len(t) - len(flick))))[:len(t)]
        return lowpass(y.astype(np.float32), 2000)
    if name == 'clock_tick':
        dd = d or 5; n = int(dd * SR); y = np.zeros(n, np.float32)
        for k in range(int(dd)): seg = click(0.02, 3500 if k % 2 else 2800, k); a = int(k * SR); y[a:a + len(seg)] += seg[:n - a]
        return y
    if name == 'door_creak': return creak(1.4, 220, s) * 0.8
    if name == 'bed_creak': return creak(0.7, 150, s)
    if name == 'outdoor_birds' or name == 'birdsong': return chirps(d or 4, s, 2.5 if name == 'birdsong' else 1.5)
    if name == 'pen_tap':
        dd = d or 3; n = int(dd * SR); y = np.zeros(n, np.float32)
        for k in range(int(dd * 5)):
            if k % 7 in (5, 6): continue
            seg = click(0.02, 4000, k); a = int(k * 0.2 * SR); y[a:a + len(seg)] += seg[:n - a]
        return y
    if name in ('fridge_hum', 'fridge_hum_far'):
        dd = d or 4; t = T(dd); y = np.sin(TAU * 50 * t) * 0.5 + np.sin(TAU * 100 * t) * 0.3 + np.sin(TAU * 150 * t) * 0.1 + lowpass(noise(dd, s), 200) * 0.3
        if name == 'fridge_hum_far': y = lowpass(y.astype(np.float32), 160)
        return y.astype(np.float32) * adsr(len(t), 0.5, 0.1, 1, 0.8)
    if name == 'raindrop':
        y = celesta(rng(s).uniform(1800, 2600), 0.4, 0.4); c = click(0.01, 5000, s) * 0.5; y[:len(c)] += c; return y
    if name == 'kettle_rumble':
        dd = d or 6; t = T(dd); grow = np.clip(t / dd, 0, 1)
        y = lowpass(noise(dd, s), 700) * (0.4 + 0.6 * grow) + bandpass(noise(dd, s + 2) * (rng(s).random(len(t)) > 0.999 - 0.004 * grow), 800, 4000) * 2
        return y.astype(np.float32) * adsr(len(t), 0.4, 0.1, 1, 0.6)
    if name == 'phone_buzz':
        t = T(0.75); gate = (np.sin(TAU * 2.6 * t) > -0.2).astype(np.float32)
        y = (np.sign(np.sin(TAU * 160 * t)) * 0.4 + bandpass(noise(0.75, s), 1500, 5000) * 0.4) * gate
        return lowpass(y.astype(np.float32), 3000) * adsr(len(t), 0.01, 0.05, 1, 0.05)
    if name == 'soft_laugh': return lowpass(babble(1.2, s + 5, (180, 260), 12, tinny=False), 700)
    if name == 'tap_water':
        dd = d or 3; return bandpass(noise(dd, s), 600, 7000) * adsr(int(dd * SR), 0.15, 0.1, 1, 0.4) * 0.7
    if name == 'sad_piano_note': return reverb(piano(midi(52), 2.5, 0.6) + piano(midi(47), 2.5, 0.4), 2.2, 0.3)
    if name == 'ping': return celesta(2093, 0.9, 0.5)
    raise KeyError(f'unknown sfx: {name}')
