"""原创合成配乐与音效生成器（无外部素材，纯 numpy/scipy 合成）。
输出 16-bit PCM WAV 到 game/assets/audio/。
"""
import os
import wave
import math
import numpy as np
from scipy import signal

OUT = r"D:\AI\NocturneManor\game\assets\audio"
os.makedirs(OUT, exist_ok=True)
RNG = np.random.default_rng(1789)
MUSIC_SR = 32000
SFX_SR = 44100


def write_wav(name, data, sr):
    data = np.asarray(data, dtype=np.float64)
    if data.ndim == 1:
        data = np.stack([data, data], axis=1)
    peak = np.max(np.abs(data)) or 1.0
    data = data / peak * 0.92
    pcm = (np.clip(data, -1, 1) * 32767).astype("<i2")
    path = os.path.join(OUT, name + ".wav")
    with wave.open(path, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(sr)
        w.writeframes(pcm.tobytes())
    print(f"[AUDIO] {name}.wav  {len(data)/sr:.1f}s  {os.path.getsize(path)/1e6:.1f} MB")


def norm(x):
    m = np.max(np.abs(x)) + 1e-9
    return x / m


def lowpass(x, cutoff, sr, order=3):
    sos = signal.butter(order, cutoff / (sr / 2), "lowpass", output="sos")
    return signal.sosfilt(sos, x)


def highpass(x, cutoff, sr, order=2):
    sos = signal.butter(order, cutoff / (sr / 2), "highpass", output="sos")
    return signal.sosfilt(sos, x)


def bandpass(x, f1, f2, sr, order=2):
    sos = signal.butter(order, [f1 / (sr / 2), f2 / (sr / 2)], "bandpass", output="sos")
    return signal.sosfilt(sos, x)


def noise(n, rng=None):
    return (rng or RNG).standard_normal(n)


def reverb_stereo(x, sr, t60=2.4, wet=0.33, predelay=0.02, color=4500, seed=1):
    """x: (n,2). Convolution with generated stereo IR."""
    n = len(x)
    r = np.random.default_rng(seed)
    ir_len = int(sr * t60 * 1.15)
    t = np.arange(ir_len) / sr
    env = np.exp(-t * (6.908 / t60))
    irL = r.normal(size=ir_len) * env
    irR = r.normal(size=ir_len) * env
    irL[:int(0.004 * sr)] = 0
    irR[:int(0.005 * sr)] = 0
    irL = lowpass(irL, color, sr, 2)
    irR = lowpass(irR, color, sr, 2)
    irL /= np.sqrt(np.sum(irL ** 2)) + 1e-9
    irR /= np.sqrt(np.sum(irR ** 2)) + 1e-9
    pd = int(predelay * sr)
    wl = signal.oaconvolve(x[:, 0], irL)[:n]
    wr = signal.oaconvolve(x[:, 1], irR)[:n]
    if pd:
        wl = np.concatenate([np.zeros(pd), wl[:-pd]])
        wr = np.concatenate([np.zeros(pd), wr[:-pd]])
    out = np.stack([x[:, 0] * (1 - wet * 0.45) + wl * wet, x[:, 1] * (1 - wet * 0.45) + wr * wet], axis=1)
    return out


def fade(x, sr, fin=0.02, fout=0.03):
    n = len(x)
    a = int(fin * sr)
    b = int(fout * sr)
    x = x.copy()
    if a > 0:
        if x.ndim == 1:
            x[:a] *= np.linspace(0, 1, a)
        else:
            x[:a] *= np.linspace(0, 1, a)[:, None]
    if b > 0:
        if x.ndim == 1:
            x[-b:] *= np.linspace(1, 0, b)
        else:
            x[-b:] *= np.linspace(1, 0, b)[:, None]
    return x


def fade_in_out(x, sr, fin=0.5, fout=0.5):
    return fade(x, sr, fin, fout)


def midi(n):
    return 440.0 * 2 ** ((n - 69) / 12)


def add(buf, x, start, gain=1.0, pan=0.0):
    """Add mono/stereo signal into stereo buffer at sample start."""
    s = int(start)
    if s >= len(buf):
        return
    e = min(len(buf), s + len(x))
    seg = x[: e - s]
    if seg.ndim == 1:
        l = math.cos((pan + 1) * math.pi / 4)
        r = math.sin((pan + 1) * math.pi / 4)
        buf[s:e, 0] += seg * gain * l
        buf[s:e, 1] += seg * gain * r
    else:
        buf[s:e] += seg * gain


def note_env(n, sr, attack=0.01, decay=0.2, sustain=0.6, release=0.3, dur=None):
    """ADSR envelope length n for a note of length dur or n/sr."""
    t = np.arange(n) / sr
    total = dur if dur else n / sr
    env = np.ones(n)
    a = int(attack * sr)
    d = int(decay * sr)
    r = int(release * sr)
    if a > 0:
        env[:min(a, n)] = np.linspace(0, 1, min(a, n))
    if d > 0:
        end = min(a + d, n)
        if end > a:
            env[a:end] = np.linspace(1, sustain, end - a)
    env[min(a + d, n):] = sustain
    if r > 0:
        start = max(0, n - r)
        env[start:] *= np.linspace(1, 0, n - start)
    return env


def musicbox_tone(freq, dur, sr, ring=0.76, bright=1.0, detune=0.0, seed=None):
    n = int(dur * sr)
    t = np.arange(n) / sr
    f = freq * (1 + detune)
    partials = [(1.0, 1.0, 1.0), (2.01, 0.42 * bright, 0.72), (3.03, 0.24 * bright, 0.55), (4.18, 0.16 * bright, 0.45), (5.75, 0.12 * bright, 0.32), (7.9, 0.06 * bright, 0.25)]
    out = np.zeros(n)
    for mult, amp, dk in partials:
        if f * mult > sr * 0.45:
            continue
        wob = 1 + 0.0009 * np.sin(2 * np.pi * 5.2 * t + (seed or 0))
        out += amp * np.sin(2 * np.pi * f * mult * t * wob + (seed or 0)) * np.exp(-t * dk / max(0.3, ring))
    # tiny mallet click
    click = np.random.default_rng(seed or 1).normal(size=min(n, int(0.006 * sr)))
    click = highpass(click, 1800, sr) * np.exp(-np.linspace(0, 8, len(click)))
    out[: len(click)] += click * 0.38
    return fade(out, sr, 0.002, 0.02)


def string_tone(freq, dur, sr, attack=0.35, release=0.6, vib=0.0035, detunes=(-0.003, 0.0, 0.004), brightness=2200, seed=1):
    n = int(dur * sr)
    t = np.arange(n) / sr
    r = np.random.default_rng(seed)
    out = np.zeros(n)
    for k, dt in enumerate(detunes):
        phase = r.uniform(0, 6.28)
        f = freq * (1 + dt) * (1 + vib * np.sin(2 * np.pi * (4.7 + 0.3 * k) * t + phase))
        ph = 2 * np.pi * np.cumsum(f) / sr
        # bandlimited saw: sum harmonics
        s = np.zeros(n)
        for h in range(1, 13):
            if freq * h > brightness * 2.0:
                break
            s += (np.sin(h * ph + phase * h * 0.13) / h) * np.exp(-h * freq / (brightness * 1.5))
        out += s / len(detunes)
    env = np.ones(n)
    a = int(attack * sr)
    rel = int(release * sr)
    if a > 0:
        env[:min(a, n)] = np.sin(np.linspace(0, np.pi / 2, min(a, n))) ** 2
    if rel > 0:
        env[-min(rel, n):] *= np.linspace(1, 0, min(rel, n)) ** 1.5
    # bow noise
    out += lowpass(r.normal(size=n) * 0.015, 2500, sr)
    return lowpass(out, brightness, sr, 2) * env


def choir_tone(freq, dur, sr, seed=1, vowel="a", attack=0.4, release=0.8, amp=1.0):
    n = int(dur * sr)
    t = np.arange(n) / sr
    r = np.random.default_rng(seed)
    out = np.zeros(n)
    # vowel formants, in Hz
    forms = {"a": [(700, 1.0, 110), (1150, 0.55, 140), (2700, 0.22, 220)],
             "o": [(450, 1.0, 90), (820, 0.6, 120), (2500, 0.15, 200)],
             "e": [(480, 1.0, 100), (1900, 0.5, 160), (2600, 0.25, 220)]}[vowel]
    for v in range(5):
        det = 1 + (v - 2) * 0.0045 + r.uniform(-0.0015, 0.0015)
        vib = 1 + 0.007 * np.sin(2 * np.pi * (4.8 + 0.25 * v) * t + r.uniform(0, 6.28))
        ph = 2 * np.pi * np.cumsum(freq * det * vib) / sr + r.uniform(0, 6.28)
        # glottal-like harmonic source
        src = np.zeros(n)
        for h in range(1, 22):
            if freq * det * h > 5000:
                break
            src += np.sin(h * ph + v) / h ** 1.15
        # formant filtering via resonators (approximate by FFT gaussian filters)
        F = np.fft.rfft(src)
        fr = np.fft.rfftfreq(n, 1 / sr)
        filt = np.zeros_like(fr)
        for fc, g, bw in forms:
            filt += g * np.exp(-0.5 * ((fr - fc) / (bw * 0.6)) ** 2)
        filt += 0.05 * np.exp(-0.5 * ((fr - 3500) / 1200) ** 2)
        voice = np.fft.irfft(F * filt, n=n)
        out += voice / 5
    env = np.ones(n)
    a = int(attack * sr)
    rls = int(release * sr)
    if a > 0:
        env[:min(a, n)] = np.sin(np.linspace(0, np.pi / 2, min(a, n))) ** 2
    if rls > 0:
        env[-min(rls, n):] *= np.linspace(1, 0, min(rls, n)) ** 2
    breath = bandpass(r.normal(size=n), 500, 3500, sr) * 0.035
    return (out + breath) * env * amp


def organ_tone(freq, dur, sr, attack=0.25, release=0.8, bars=((1, 1.0), (2, 0.55), (3, 0.28), (4, 0.32), (6, 0.12), (8, 0.08)), seed=1):
    n = int(dur * sr)
    t = np.arange(n) / sr
    r = np.random.default_rng(seed)
    out = np.zeros(n)
    for mult, a in bars:
        if freq * mult > sr * 0.42:
            continue
        out += a * np.sin(2 * np.pi * freq * mult * t + r.uniform(0, 6.28) + 0.004 * np.sin(2 * np.pi * 0.3 * t + mult))
    # drawbar tremulant
    out *= 1 + 0.035 * np.sin(2 * np.pi * 5.7 * t + r.uniform(0, 6.28))
    env = np.ones(n)
    aa = int(attack * sr)
    rr = int(release * sr)
    if aa > 0:
        env[:min(aa, n)] = np.sin(np.linspace(0, np.pi / 2, min(aa, n))) ** 2
    if rr > 0:
        env[-min(rr, n):] *= np.linspace(1, 0, min(rr, n)) ** 1.5
    return out * env


def kick(sr, f0=105, f1=42, dur=0.42, punch=0.9):
    n = int(dur * sr)
    t = np.arange(n) / sr
    f = f1 + (f0 - f1) * np.exp(-t * 28)
    ph = 2 * np.pi * np.cumsum(f) / sr
    env = np.exp(-t * 10) + 0.2 * np.exp(-t * 38)
    x = np.sin(ph) * env
    click = np.random.default_rng(4).normal(size=n) * np.exp(-t * 260) * 0.35
    return fade(x + click, sr, 0.001, 0.04)


def timpani(sr, f=55, dur=1.5, seed=3):
    n = int(dur * sr)
    t = np.arange(n) / sr
    r = np.random.default_rng(seed)
    out = np.zeros(n)
    for m, a, dk in [(1, 1, 1.3), (1.5, 0.45, 1.8), (1.98, 0.3, 2.5), (2.5, 0.15, 3.4)]:
        out += a * np.sin(2 * np.pi * f * m * t + 0.2 * np.sin(2 * np.pi * f * 0.5 * t)) * np.exp(-t * dk)
    out += lowpass(r.normal(size=n), 350, sr) * np.exp(-t * 20) * 0.8
    return fade(out, sr, 0.004, 0.15)


def snare_drum(sr, dur=0.23, seed=5):
    n = int(dur * sr)
    t = np.arange(n) / sr
    r = np.random.default_rng(seed)
    noise_part = bandpass(r.normal(size=n), 900, 6500, sr) * np.exp(-t * 24)
    body = np.sin(2 * np.pi * 190 * t) * np.exp(-t * 36) * 0.45
    return fade(noise_part + body, sr, 0.001, 0.03)


def heartbeat(sr, dur=1.0, f=55):
    n = int(dur * sr)
    t = np.arange(n) / sr
    out = np.zeros(n)
    for off, amp in [(0.0, 1.0), (0.27, 0.7)]:
        s = int(off * sr)
        tt = np.arange(n - s) / sr
        env = np.exp(-tt * 22) * (1 - np.exp(-tt * 80))
        out[s:] += amp * np.sin(2 * np.pi * f * tt + 0.3 * np.sin(2 * np.pi * f * 0.5 * tt)) * env
    return lowpass(out, 180, sr) * 0.75


def shimmer_pad(dur, sr, freqs, amp=0.2, seed=7):
    n = int(dur * sr)
    t = np.arange(n) / sr
    r = np.random.default_rng(seed)
    out = np.zeros((n, 2))
    for i, f in enumerate(freqs):
        for ch in range(2):
            ph = 2 * np.pi * f * t + r.uniform(0, 6.28) + 0.09 * np.sin(2 * np.pi * (0.07 + 0.011 * i) * t + r.uniform(0, 6.28))
            lfo = 0.55 + 0.45 * np.sin(2 * np.pi * (0.035 + 0.013 * i) * t + r.uniform(0, 6.28))
            # slow breathing swell
            sig = (np.sin(ph) + 0.35 * np.sin(2.0 * ph + 1.3) + 0.15 * np.sin(3.01 * ph)) * lfo
            out[:, ch] += sig * amp / len(freqs)
    return out


def make_theme():
    sr = MUSIC_SR
    total = 96.0
    n = int(total * sr)
    mix = np.zeros((n, 2))
    # --- drone and pads ---
    pad = shimmer_pad(total, sr, [midi(38), midi(45), midi(50), midi(53), midi(57), midi(62)], amp=0.34, seed=11)
    pad = fade_in_out(pad, sr, 2.0, 3.0)
    mix += pad * 0.8
    drone = shimmer_pad(total, sr, [midi(26), midi(38)], amp=0.42, seed=12)
    mix += drone * 0.7
    # low bowed pulse
    for i, t0 in enumerate(np.arange(0, total - 2, 8.0)):
        f = midi([38, 38, 41, 36, 38, 43, 41, 38, 38, 45, 43, 38][i % 12])
        s = string_tone(f, 7.5, sr, attack=1.8, release=2.5, brightness=900, seed=20 + i)
        add(mix, s, t0 * sr, 0.25, -0.1)
    # --- organ chords (slow) ---
    chords = [
        (0, [50, 57, 62, 65], 12.0), (12, [46, 53, 58, 65], 12.0), (24, [43, 50, 55, 58], 12.0), (36, [45, 52, 57, 61], 12.0),
        (48, [50, 57, 62, 65], 12.0), (60, [48, 55, 60, 64], 12.0), (72, [46, 53, 58, 61], 12.0), (84, [45, 52, 57, 64], 12.0),
    ]
    for ci, (t0, notes, dur) in enumerate(chords):
        for j, f in enumerate(notes):
            s = organ_tone(midi(f), dur, sr, attack=2.2, release=2.8, seed=30 + ci * 5 + j)
            add(mix, s, t0 * sr, 0.095, -0.35 + 0.25 * j)
    # --- choir "aah"s ---
    for ci, (t0, notes, dur) in enumerate([(36, [57, 62, 65, 69], 14), (60, [55, 60, 64, 67], 14), (84, [52, 57, 60, 64], 14)]):
        for j, f in enumerate(notes):
            s = choir_tone(midi(f), dur, sr, seed=50 + ci * 4 + j, vowel="a", attack=3.0, release=3.0)
            add(mix, s, t0 * sr, 0.11, -0.3 + 0.2 * j)
    # --- music box lullaby, sparse and distant ---
    # D minor waltz motif: A D F E C D | Bb D G F E D etc (MIDI)
    melody = [
        (0.0, 69, 1.3), (1.0, 74, 1.3), (2.0, 77, 1.3), (3.0, 76, 1.2), (4.0, 72, 1.2), (5.0, 74, 1.6),
        (7.0, 70, 1.2), (8.0, 74, 1.2), (9.0, 79, 1.2), (10.0, 77, 1.6), (12.0, 76, 1.2), (13.0, 72, 1.2), (14.0, 69, 1.9),
        (16.0, 69, 1.3), (17.0, 74, 1.2), (18.0, 77, 1.2), (19.0, 76, 1.3), (20.0, 79, 1.2), (21.0, 81, 1.6),
        (23.0, 79, 1.2), (24.0, 76, 1.2), (25.0, 74, 1.2), (26.0, 76, 1.6), (28.0, 77, 1.2), (29.0, 76, 1.2), (30.0, 74, 2.2),
        (32.0, 74, 1.2), (33.0, 69, 1.2), (34.0, 74, 1.2), (35.0, 77, 1.4), (36.0, 79, 1.2), (37.0, 77, 1.6),
        (39.0, 74, 1.4), (40.0, 72, 1.2), (41.0, 70, 1.3), (42.0, 69, 2.2),
    ]
    for rep, (toff, gain, pan) in enumerate([(0.0, 0.5, -0.25), (48.0, 0.34, 0.3)]):
        for i, (bt, m, dur) in enumerate(melody):
            t0 = toff + bt * 1.0 + (0.02 if rep else 0.0)
            if t0 > total - 2:
                continue
            tone = musicbox_tone(midi(m), 2.4, sr, ring=0.85, bright=0.9, detune=0.0015 * math.sin(i), seed=100 + i + rep * 50)
            add(mix, tone, t0 * sr, gain * 0.28, pan + 0.15 * math.sin(i * 1.7))
    # --- low cello line ---
    cello = [(4, 50, 5), (12, 46, 5), (20, 48, 5), (28, 45, 5), (36, 50, 5), (44, 43, 5), (52, 41, 5), (60, 43, 5), (68, 45, 5), (76, 46, 5), (84, 45, 6)]
    for i, (t0, m, dur) in enumerate(cello):
        s = string_tone(midi(m), dur, sr, attack=1.4, release=2.0, brightness=700, seed=200 + i)
        add(mix, s, t0 * sr, 0.21, 0.1)
    # bell toll at start and at half
    for t0, g in [(1.5, 0.25), (49.0, 0.2), (91.0, 0.1)]:
        s = bell_sound(MUSIC_SR, f=146.83, dur=6.0, seed=22)
        add(mix, s, t0 * sr, g, 0.3)
    # subtle wind / breath
    wind = lowpass(np.random.default_rng(21).normal(size=(n, 2)), 380, sr) * 0.08
    wind *= (0.6 + 0.4 * np.sin(2 * np.pi * 0.045 * np.arange(n) / sr))[:, None]
    mix += wind
    mix = reverb_stereo(mix, sr, t60=3.4, wet=0.38, seed=31)
    mix = fade_in_out(mix, sr, 2.5, 4.0)
    write_wav("theme", mix, sr)


def bell_sound(sr, f=110, dur=6.0, seed=1, bright=1.0):
    n = int(dur * sr)
    t = np.arange(n) / sr
    r = np.random.default_rng(seed)
    ratios = [0.5, 1.0, 1.2, 1.5, 2.0, 2.66, 3.01, 4.1, 5.4, 6.8]
    amps = [0.65, 1.0, 0.45, 0.38, 0.5, 0.25, 0.22, 0.13, 0.08, 0.05]
    dec = [0.55, 0.75, 1.0, 1.15, 1.35, 1.7, 2.0, 2.5, 3.2, 4.2]
    out = np.zeros(n)
    for ra, am, dk in zip(ratios, amps, dec):
        freq = f * ra
        if freq > sr * 0.42:
            continue
        out += am * np.sin(2 * np.pi * freq * t + r.uniform(0, 6.28) + 0.003 * np.sin(2 * np.pi * 0.7 * t)) * np.exp(-t * dk)
    strike = lowpass(r.normal(size=n), 2500, sr) * np.exp(-t * 45) * 0.8
    return fade((out + strike) * bright, sr, 0.002, 0.25)


def make_explore():
    sr = MUSIC_SR
    total = 72.0
    n = int(total * sr)
    mix = np.zeros((n, 2))
    mix += shimmer_pad(total, sr, [midi(26), midi(38), midi(45), midi(50)], amp=0.3, seed=61)
    mix += shimmer_pad(total, sr, [midi(57), midi(60), midi(64)], amp=0.12, seed=62)
    # sparse low piano motif
    for i, (t0, m) in enumerate([(3, 62), (7.5, 65), (12, 69), (17, 64), (21, 62), (28, 58), (33, 61), (39, 64), (44, 62), (50, 57), (55, 60), (61, 62), (66, 57)]):
        tone = musicbox_tone(midi(m), 5.0, sr, ring=2.6, bright=0.45, seed=300 + i)
        add(mix, tone, t0 * sr, 0.24, -0.25 + 0.5 * ((i * 7) % 5) / 4)
    # distant bowed low swells
    for i, (t0, notes) in enumerate([(5, [38, 45]), (24, [41, 48]), (43, [36, 43]), (60, [38, 45])]):
        for f in notes:
            s = string_tone(midi(f), 14, sr, attack=3.5, release=4.0, brightness=500, seed=320 + i)
            add(mix, s, t0 * sr, 0.16, 0.15)
    # soft heartbeat pulse far away
    for i in range(10):
        hb = heartbeat(sr, 1.0, 46)
        add(mix, hb, (4 + i * 6.8) * sr, 0.13, 0.0)
    # wind
    wind = lowpass(np.random.default_rng(66).normal(size=(n, 2)), 300, sr) * 0.1
    t = np.arange(n) / sr
    wind *= (0.5 + 0.5 * np.sin(2 * np.pi * 0.03 * t + 0.8))[:, None]
    mix += wind
    mix = reverb_stereo(mix, sr, t60=3.0, wet=0.35, seed=63)
    mix = fade_in_out(mix, sr, 2.0, 3.5)
    write_wav("explore", mix, sr)


def make_hunt():
    sr = MUSIC_SR
    total = 48.0
    n = int(total * sr)
    mix = np.zeros((n, 2))
    bpm = 148
    beat = 60 / bpm
    # driving low ostinato in D minor: D D F D | D D G D | D D A D ...
    pattern = [38, 38, 41, 38, 38, 38, 43, 38, 38, 38, 45, 38, 38, 41, 43, 45]
    for step in range(int(total / (beat / 4))):
        t0 = step * beat / 4
        m = pattern[step % len(pattern)]
        # play only first 8th of each pair more strongly; still driving
        acc = 1.0 if step % 4 == 0 else (0.7 if step % 2 == 0 else 0.45)
        s = string_tone(midi(m), beat * 0.7, sr, attack=0.02, release=0.09, brightness=950, seed=400 + step % 9)
        add(mix, s, t0 * sr, 0.26 * acc, -0.25)
        if step % 2 == 0:
            s2 = string_tone(midi(m + 12), beat * 0.42, sr, attack=0.015, release=0.06, brightness=1300, seed=410 + step % 5)
            add(mix, s2, t0 * sr, 0.09 * acc, 0.3)
    # percussion: kick every 2 8ths accent, snare on off with build, 4-bar fill
    for step in range(int(total / (beat / 4))):
        t0 = step * beat / 4
        if step % 4 == 0:
            add(mix, kick(sr, 100, 42, 0.38), t0 * sr, 0.62)
        if step % 8 == 4:
            add(mix, kick(sr, 86, 38, 0.34), t0 * sr, 0.45)
        if step % 8 in (2, 6):
            add(mix, snare_drum(sr, 0.23, 100 + step), t0 * sr, 0.20, 0.1)
        if step % 16 == 14:
            add(mix, snare_drum(sr, 0.16, 500 + step), t0 * sr, 0.13, -0.2)
        if step % 32 == 0:
            add(mix, timpani(sr, 55, 1.7, 9 + step), t0 * sr, 0.5, 0.0)
    # dissonant high string slashes / cluster chords
    for i, t0 in enumerate([4.0, 12.4, 20.8, 29.2, 37.6, 44.0]):
        for j, m in enumerate([74, 75, 81, 82]):
            s = string_tone(midi(m), 2.8, sr, attack=0.06, release=0.6, brightness=3600, seed=430 + i * 4 + j)
            add(mix, s, (t0 + 0.06 * j) * sr, 0.16, -0.4 + 0.25 * j)
    # choir horror swell
    for i, t0 in enumerate([15.0, 31.5, 43.0]):
        for j, m in enumerate([50, 57, 62, 65]):
            s = choir_tone(midi(m), 5.5, sr, seed=450 + i * 4 + j, vowel="o", attack=0.5, release=1.8)
            add(mix, s, t0 * sr, 0.17, -0.2 + 0.15 * j)
    # ticking clock 16ths
    for step in range(int(total / (beat / 2))):
        t0 = step * beat / 2
        tick_n = int(0.035 * sr)
        tick = np.random.default_rng(step).normal(size=tick_n) * np.exp(-np.arange(tick_n) / sr * 150)
        tick = highpass(tick, 2200, sr)
        add(mix, tick, t0 * sr, 0.09 if step % 2 == 0 else 0.05, 0.4 if step % 2 == 0 else -0.2)
    # rising noise tension in final third
    riser = np.zeros((int(8 * sr), 2))
    tt = np.arange(len(riser)) / sr
    riser[:, 0] = highpass(np.random.default_rng(77).normal(size=len(riser)), 800, sr) * (tt / 8) ** 2.2
    riser[:, 1] = riser[:, 0]
    add(mix, riser, 38.5 * sr, 0.23, 0.0)
    mix += shimmer_pad(total, sr, [midi(26), midi(38), midi(45)], amp=0.16, seed=71)
    mix = reverb_stereo(mix, sr, t60=1.8, wet=0.23, seed=75)
    mix = fade_in_out(mix, sr, 0.3, 1.2)
    write_wav("hunt", mix, sr)


def make_finale():
    sr = MUSIC_SR
    total = 84.0
    n = int(total * sr)
    mix = np.zeros((n, 2))
    # D major / B minor hopeful-bittersweet progression: D Bm G A | D Bm Em A | G D/F# Em A | D
    chords = [
        (0, [38, 50, 57, 62, 66], 10), (10, [35, 47, 54, 59, 62], 10), (20, [43, 50, 55, 59, 62], 10), (30, [45, 52, 57, 61, 64], 10),
        (40, [38, 50, 57, 62, 66], 10), (50, [46, 53, 58, 62, 65], 10), (60, [40, 52, 59, 64, 67], 10), (70, [45, 52, 57, 61, 64], 8), (78, [38, 50, 57, 62, 66], 6),
    ]
    for ci, (t0, notes, dur) in enumerate(chords):
        for j, m in enumerate(notes):
            s = organ_tone(midi(m), dur, sr, attack=1.2, release=2.0, seed=500 + ci * 6 + j)
            add(mix, s, t0 * sr, 0.12, -0.3 + 0.15 * j)
        for j, m in enumerate(notes[1:]):
            s = choir_tone(midi(m + 12), dur, sr, seed=540 + ci * 4 + j, vowel="a", attack=1.6, release=2.2)
            add(mix, s, t0 * sr, 0.09, -0.3 + 0.2 * j)
        s = string_tone(midi(notes[0]), dur, sr, attack=1.0, release=2.2, brightness=650, seed=570 + ci)
        add(mix, s, t0 * sr, 0.24, 0.05)
    # soaring string melody (D major)
    mel = [(2, 69, 4), (6, 71, 2), (8, 74, 5), (13, 73, 3), (16, 71, 4), (21, 69, 3), (24, 66, 4), (28, 67, 2), (30, 69, 4), (34, 74, 4),
           (40, 78, 4), (44, 76, 2), (46, 74, 4), (50, 73, 3), (54, 71, 3), (58, 74, 4), (62, 76, 3), (66, 78, 3), (70, 74, 3), (73, 76, 3), (78, 74, 5)]
    for i, (t0, m, dur) in enumerate(mel):
        s = string_tone(midi(m), dur, sr, attack=0.45, release=1.1, brightness=1900, seed=600 + i)
        add(mix, s, t0 * sr, 0.15, 0.2 * math.sin(i * 1.3))
    # bells: dawn
    for t0, f, g in [(0.8, 146.83, 0.18), (20.2, 146.83, 0.14), (40.2, 146.83, 0.2), (70.0, 110.0, 0.15), (78.0, 146.83, 0.22)]:
        add(mix, bell_sound(sr, f, 7.0, seed=int(t0 * 10), bright=0.9), t0 * sr, g, 0.35)
    # soft timpani swells
    for t0 in (0.0, 20.0, 40.0, 60.0, 70.0, 78.0):
        add(mix, timpani(sr, 73.4, 2.2, int(t0) + 3), t0 * sr, 0.23, 0.0)
    # music box reprise of lullaby in D major-ish, gentle
    mb = [(4, 69), (5, 74), (6, 78), (7, 76), (8, 74), (9, 73), (11, 71), (12, 74), (13, 79), (14, 78), (15, 76), (17, 74), (18, 71), (19, 69),
          (44, 69), (45, 74), (46, 78), (47, 76), (48, 78), (49, 81), (51, 78), (52, 76), (53, 74), (54, 76), (56, 73), (57, 71), (58, 69)]
    for i, (t0, m) in enumerate(mb):
        tone = musicbox_tone(midi(m), 2.6, sr, ring=1.0, bright=0.75, detune=0.001 * math.sin(i), seed=650 + i)
        add(mix, tone, t0 * sr, 0.18, 0.25 * math.sin(i * 1.7))
    mix += shimmer_pad(total, sr, [midi(38), midi(50), midi(57), midi(62), midi(66)], amp=0.22, seed=81)
    mix = reverb_stereo(mix, sr, t60=3.6, wet=0.4, seed=82)
    mix = fade_in_out(mix, sr, 2.0, 4.0)
    write_wav("finale", mix, sr)


def make_street():
    sr = MUSIC_SR
    total = 56.0
    n = int(total * sr)
    t = np.arange(n) / sr
    r = np.random.default_rng(888)
    # rain: high-passed noise with droplets; stereo decorrelation
    rain = np.stack([highpass(r.normal(size=n), 1200, sr, 2) for _ in range(2)], axis=1)
    rain *= 0.33
    # gusts
    wind = np.stack([lowpass(r.normal(size=n), 350, sr) for _ in range(2)], axis=1)
    wind *= ((0.4 + 0.6 * (0.5 + 0.5 * np.sin(2 * np.pi * 0.02 * t + 0.3))) * 1.1)[:, None]
    mix = rain + wind
    # distant bells
    for t0, f in [(3.0, 110), (27.5, 110), (46.0, 146.83)]:
        add(mix, bell_sound(sr, f, 7.0, seed=int(t0 * 7), bright=0.55), t0 * sr, 0.16, 0.4)
    # low somber drone
    mix += shimmer_pad(total, sr, [midi(26), midi(33), midi(38)], amp=0.25, seed=91)
    # creaks and sign
    for t0 in (10.0, 18.5, 34.0, 41.0):
        ncr = int(1.4 * sr)
        tt = np.arange(ncr) / sr
        cr = np.sin(2 * np.pi * (290 + 60 * np.sin(2 * np.pi * 0.7 * tt)) * tt) * np.exp(-tt * 3) * 0.2
        cr += bandpass(r.normal(size=ncr), 400, 1700, sr) * np.exp(-tt * 6) * 0.15
        add(mix, cr, t0 * sr, 0.22, -0.4 if t0 % 2 == 0 else 0.4)
    mix = reverb_stereo(mix, sr, t60=2.0, wet=0.14, seed=92)
    mix = fade_in_out(mix, sr, 2.0, 3.0)
    write_wav("street", mix, sr)


def make_musicbox():
    sr = MUSIC_SR
    total = 26.0
    n = int(total * sr)
    mix = np.zeros((n, 2))
    beat = 0.62
    # waltz D minor: Dm, Gm, A7, Dm ... melody upper
    bass = [50, 57, 53, 50, 55, 50, 57, 53, 52, 57, 53, 50, 50, 57, 53, 50, 58, 55, 52, 57, 50, 57, 53, 50]
    for i, m in enumerate(bass):
        t0 = i * beat
        if t0 + 1.5 > total:
            break
        add(mix, musicbox_tone(midi(m - 12), 1.6, sr, ring=0.7, bright=0.55, seed=700 + i), t0 * sr, 0.4, -0.2)
        chord_m = [m + 4, m + 7] if i % 3 == 0 else [m + 7, m + 12]
        for j, cm in enumerate(chord_m):
            add(mix, musicbox_tone(midi(cm), 1.1, sr, ring=0.5, bright=0.5, seed=710 + i * 2 + j), (t0 + 0.01 * j) * sr, 0.22, 0.25)
    melody = [(0, 74), (1, 77), (2, 81), (3, 79), (4, 77), (5, 76), (6, 74), (7, 70), (8, 72), (9, 76), (10, 79), (11, 77), (12, 76), (13, 73), (14, 74),
              (16, 74), (17, 79), (18, 81), (19, 84), (20, 82), (21, 81), (22, 79), (23, 77), (24, 76), (25, 77), (26, 79), (27, 81), (28, 79), (29, 77), (30, 74), (31, 73), (32, 74), (36, 77), (37, 74)]
    for i, (b, m) in enumerate(melody):
        t0 = b * beat
        if t0 + 2 > total:
            break
        add(mix, musicbox_tone(midi(m), 2.4, sr, ring=1.0, bright=0.9, detune=0.0014 * math.sin(i * 1.7), seed=730 + i), t0 * sr, 0.5, 0.15 * math.sin(i))
    mix = reverb_stereo(mix, sr, t60=1.6, wet=0.25, seed=93)
    mix = fade_in_out(mix, sr, 0.15, 1.5)
    write_wav("musicbox", mix, sr)


# ───────────── SFX ─────────────

def make_scream_stinger(name, sr=SFX_SR, dur=1.8, seed=1, pitch=1.0, low=True):
    r = np.random.default_rng(seed)
    n = int(dur * sr)
    t = np.arange(n) / sr
    # cluster of high screeching saws with pitch envelope
    out = np.zeros((n, 2))
    for ch in range(2):
        x = np.zeros(n)
        for k, f0 in enumerate([420, 610, 830, 1170, 1620, 2330]):
            f = f0 * pitch * (1 + 0.28 * np.exp(-t * 8)) * (1 + 0.018 * np.sin(2 * np.pi * (7 + k) * t))
            ph = 2 * np.pi * np.cumsum(f) / sr + r.uniform(0, 6.28)
            saw = np.zeros(n)
            for h in range(1, 10):
                saw += np.sin(h * ph) / h * (0.5 + 0.5 * np.sin(2 * np.pi * (3 + h) * t + k)) ** 2
            x += saw * (0.1 + 0.1 * r.random())
        # noise burst
        nz = bandpass(r.normal(size=n), 700, 7500, sr, 2) * np.exp(-t * 5) * 0.9
        x += nz
        # sub impact
        fsub = 70 * np.exp(-t * 2.2) + 28
        sub = np.sin(2 * np.pi * np.cumsum(fsub) / sr) * np.exp(-t * 2.8) * 1.1
        x = x * (1 - np.exp(-t * 190)) * np.exp(-t * 1.6)
        if low:
            x += sub
        out[:, ch] = x
    # screech sweep at 0.25 s
    sp = np.exp(-((t - 0.28) / 0.1) ** 2) * np.sin(2 * np.pi * np.cumsum(900 + 1800 * np.exp(-((t - 0.28) / 0.12) ** 2) + 250 * np.sin(2 * np.pi * 30 * t)) / sr)
    out[:, 0] += sp * 0.4
    out[:, 1] += sp * 0.35
    out = reverb_stereo(out, sr, t60=1.5, wet=0.3, seed=seed + 1)
    out = fade(out, sr, 0.002, 0.2)
    write_wav(name, out, sr)


def make_sfx():
    sr = SFX_SR
    # jumpscares
    make_scream_stinger("jumpscare_1", sr, 1.7, seed=1, pitch=1.0)
    make_scream_stinger("jumpscare_2", sr, 2.1, seed=2, pitch=0.78)
    make_scream_stinger("jumpscare_3", sr, 1.5, seed=3, pitch=1.28)
    # thunder
    r = np.random.default_rng(10)
    n = int(4.0 * sr)
    t = np.arange(n) / sr
    thunder = np.zeros((n, 2))
    for ch in range(2):
        x = lowpass(r.normal(size=n), 180, sr, 2) * np.exp(-t * 1.2) * (1 - np.exp(-t * 18))
        x += lowpass(r.normal(size=n), 500, sr, 2) * np.exp(-np.maximum(t - 0.18, 0) * 2.6) * ((t > 0.18) * 0.6)
        x += r.normal(size=n) * np.exp(-t * 35) * 0.25
        thunder[:, ch] = x
    write_wav("thunder", fade(reverb_stereo(thunder, sr, 2.8, 0.28, seed=4), sr, 0.005, 0.4), sr)
    # bell single (4s)
    write_wav("bell", reverb_stereo(np.stack([bell_sound(sr, 110, 5.0, seed=18)] * 2, axis=1), sr, 2.8, 0.35, seed=3), sr)
    # bell toll dark (8s)
    bd = np.zeros((int(6 * sr), 2))
    for k in range(2):
        b = bell_sound(sr, 82.4, 5.0, seed=20 + k, bright=0.8)
        add(bd, b, k * 1.8 * sr, 0.56, 0.0)
    write_wav("bell_dark", reverb_stereo(bd, sr, 3.0, 0.36, seed=6), sr)
    # door creak
    n = int(1.6 * sr)
    t = np.arange(n) / sr
    r = np.random.default_rng(33)
    f = 140 + 90 * np.sin(2 * np.pi * 0.45 * t) ** 2 + 35 * np.sin(2 * np.pi * 7.2 * t) * (t < 1.0)
    creak = np.sin(2 * np.pi * np.cumsum(f) / sr + 0.8 * np.sin(2 * np.pi * 28 * t)) * (0.6 + 0.4 * np.sin(2 * np.pi * 2.2 * t) ** 2)
    creak *= (t < 1.15) * np.exp(-t * 1.2)
    creak += bandpass(r.normal(size=n), 300, 2400, sr) * (0.25 + 0.35 * np.abs(np.sin(2 * np.pi * 11 * t))) * np.exp(-t * 2.5) * 0.55
    write_wav("door_creak", reverb_stereo(np.stack([creak] * 2, axis=1), sr, 1.2, 0.2, seed=2), sr)
    # unlock
    n = int(0.9 * sr)
    r = np.random.default_rng(44)
    x = np.zeros(n)
    for off in (0.05, 0.22, 0.4, 0.55):
        s = int(off * sr)
        m = int(0.08 * sr)
        tt = np.arange(m) / sr
        click = r.normal(size=m) * np.exp(-tt * 90) * 0.6 + np.sin(2 * np.pi * 1800 * tt) * np.exp(-tt * 50) * 0.4
        x[s:s + m] += click
    x += np.sin(2 * np.pi * 70 * np.arange(n) / sr) * np.exp(-np.arange(n) / sr * 9) * 0.7
    write_wav("unlock", fade(x, sr, 0.002, 0.1), sr)
    # pickup
    n = int(0.45 * sr)
    t = np.arange(n) / sr
    x = np.sin(2 * np.pi * 740 * t) * np.exp(-t * 12) + 0.6 * np.sin(2 * np.pi * 1110 * t) * np.exp(-t * 16) + 0.3 * np.sin(2 * np.pi * 1480 * t) * np.exp(-t * 20)
    write_wav("pickup", reverb_stereo(np.stack([fade(x, sr, 0.003, 0.08)] * 2, axis=1), sr, 0.9, 0.2, seed=5), sr)
    # paper
    n = int(0.55 * sr)
    r = np.random.default_rng(55)
    x = bandpass(r.normal(size=n), 1600, 6500, sr) * (0.4 + 0.6 * np.abs(np.sin(2 * np.pi * 9 * np.arange(n) / sr))) * np.exp(-np.arange(n) / sr * 7)
    write_wav("paper", fade(x, sr, 0.005, 0.08), sr)
    # puzzle success
    n = int(2.0 * sr)
    buf = np.zeros((n, 2))
    for i, m in enumerate([62, 66, 69, 74, 78]):
        tone = musicbox_tone(midi(m), 2.0, sr, ring=1.6, bright=0.8, seed=600 + i)
        add(buf, tone, i * 0.09 * sr, 0.38, -0.3 + 0.15 * i)
    write_wav("puzzle_success", reverb_stereo(buf, sr, 2.0, 0.3, seed=6), sr)
    # puzzle fail (low dull)
    n = int(0.55 * sr)
    t = np.arange(n) / sr
    x = (np.sin(2 * np.pi * 150 * t) + 0.5 * np.sin(2 * np.pi * 155 * t + 1)) * np.exp(-t * 10) * (1 - np.exp(-t * 100))
    write_wav("puzzle_fail", fade(x, sr, 0.01, 0.1), sr)
    # heartbeat (single loop, 4 beats)
    n = int(4.0 * sr)
    hb = np.zeros((n, 2))
    for i in range(4):
        add(hb, heartbeat(sr, 0.9, 52), i * 1.0 * sr, 0.9)
    write_wav("heartbeat", fade(hb, sr, 0.02, 0.2), sr)
    # warden roar
    r = np.random.default_rng(77)
    n = int(2.6 * sr)
    t = np.arange(n) / sr
    f0 = 62 + 28 * np.sin(2 * np.pi * 0.8 * t) + 12 * np.exp(-((t - 0.4) / 0.4) ** 2) * 15
    ph = 2 * np.pi * np.cumsum(f0) / sr
    x = np.zeros(n)
    for h in range(1, 14):
        x += np.sin(h * ph + 0.4 * np.sin(2 * np.pi * 23 * t)) / h ** 0.8
    x = lowpass(x, 1800, sr) * (0.55 + 0.45 * np.sin(2 * np.pi * 7 * t) ** 2) * (1 - np.exp(-t * 25)) * np.exp(-t * 1.3)
    x += bandpass(r.normal(size=n), 300, 2400, sr) * np.exp(-t * 1.5) * 0.4
    x = np.tanh(x * 1.4) * 0.8
    write_wav("warden_roar", reverb_stereo(np.stack([x, np.roll(x, 37)] , axis=1), sr, 2.2, 0.3, seed=9), sr)
    # warden windup
    n = int(1.15 * sr)
    t = np.arange(n) / sr
    f = 90 + 250 * (t / 1.15) ** 2
    ph = 2 * np.pi * np.cumsum(f) / sr
    x = (np.sin(ph) + 0.4 * np.sin(2 * ph + 0.7) + 0.3 * np.sin(3.02 * ph)) * (t / 1.15) ** 1.6 * 0.75
    x += highpass(r.normal(size=n), 1200, sr) * (t / 1.15) ** 2 * 0.35
    write_wav("warden_windup", fade(x, sr, 0.02, 0.04), sr)
    # warden attack / hit
    n = int(0.9 * sr)
    t = np.arange(n) / sr
    x = lowpass(r.normal(size=n), 1600, sr) * np.exp(-t * 12) * 1.0 + np.sin(2 * np.pi * (85 * np.exp(-t * 6) + 35) * t) * np.exp(-t * 8) * 0.9
    x[:int(0.01 * sr)] += r.normal(size=int(0.01 * sr)) * 1.5
    write_wav("warden_attack", reverb_stereo(np.stack([x, np.roll(x, 21)], axis=1), sr, 1.0, 0.22, seed=7), sr)
    # guard clang
    n = int(0.8 * sr)
    t = np.arange(n) / sr
    x = np.zeros(n)
    for f, a, dk in [(420, 1.0, 11), (730, 0.7, 14), (1180, 0.5, 19), (1930, 0.3, 25)]:
        x += a * np.sin(2 * np.pi * f * t) * np.exp(-t * dk)
    x += r.normal(size=n) * np.exp(-t * 100)
    write_wav("guard", reverb_stereo(np.stack([x, x], axis=1), sr, 1.3, 0.22, seed=10), sr)
    # counter stab
    n = int(0.85 * sr)
    t = np.arange(n) / sr
    x = highpass(r.normal(size=n), 900, sr) * np.exp(-t * 13) * 1.0 + np.sin(2 * np.pi * (140 * np.exp(-t * 4) + 45) * t) * np.exp(-t * 9)
    write_wav("counter", reverb_stereo(np.stack([x, np.roll(x, 13)], axis=1), sr, 1.1, 0.22, seed=11), sr)
    # revive (warm bell)
    n = int(1.8 * sr)
    buf = np.zeros((n, 2))
    for i, m in enumerate([62, 69, 74]):
        add(buf, musicbox_tone(midi(m), 1.8, sr, ring=1.4, bright=0.7, seed=40 + i), i * 0.12 * sr, 0.4, -0.2 + 0.2 * i)
    write_wav("revive", reverb_stereo(buf, sr, 1.6, 0.28, seed=12), sr)
    # whisper
    n = int(2.6 * sr)
    t = np.arange(n) / sr
    nz = bandpass(r.normal(size=n), 500, 2600, sr) * (0.35 + 0.65 * np.abs(np.sin(2 * np.pi * (2.1 + 0.7 * np.sin(2 * np.pi * 0.6 * t)) * t)) ** 2)
    nz *= np.sin(np.pi * np.clip(t / 2.6, 0, 1)) ** 2
    nz *= 0.8
    write_wav("whisper", reverb_stereo(np.stack([nz, np.roll(nz, 300) * 0.7], axis=1), sr, 1.8, 0.28, seed=13), sr)
    # footsteps (one step on stone, short)
    n = int(0.22 * sr)
    t = np.arange(n) / sr
    x = lowpass(r.normal(size=n), 550, sr) * np.exp(-t * 30) + np.sin(2 * np.pi * 80 * t) * np.exp(-t * 28) * 0.5 + highpass(r.normal(size=n), 1800, sr) * np.exp(-t * 65) * 0.2
    write_wav("footstep", fade(x, sr, 0.001, 0.04), sr)
    # metal gate / silver chain
    n = int(1.1 * sr)
    t = np.arange(n) / sr
    x = np.zeros(n)
    for f, a, dk in [(540, 0.6, 9), (890, 0.45, 11), (1420, 0.4, 13), (2210, 0.25, 17)]:
        x += a * np.sin(2 * np.pi * f * t + 0.2 * np.sin(2 * np.pi * 8 * t)) * np.exp(-t * dk)
    x += highpass(r.normal(size=n), 1400, sr) * np.exp(-np.arange(n) / sr * 16) * 0.33
    write_wav("chain", reverb_stereo(np.stack([x, np.roll(x, 19)], axis=1), sr, 1.6, 0.3, seed=14), sr)
    # fire loop 8s
    n = int(8.0 * sr)
    t = np.arange(n) / sr
    r2 = np.random.default_rng(101)
    fire = np.zeros((n, 2))
    for ch in range(2):
        f = lowpass(r2.normal(size=n), 280, sr) * (0.5 + 0.5 * np.sin(2 * np.pi * 1.7 * t + ch) ** 2) * 0.6
        f += bandpass(r2.normal(size=n), 600, 2800, sr) * (0.15 + 0.15 * np.abs(np.sin(2 * np.pi * 0.9 * t + ch)))
        # crackles
        for k in range(55):
            s = int(r2.uniform(0, 7.7) * sr)
            m = int(r2.uniform(0.004, 0.018) * sr)
            f[s:s + m] += r2.normal(size=m) * np.exp(-np.arange(m) / m * 5) * r2.uniform(0.2, 0.75)
        fire[:, ch] = f
    write_wav("fire", fade(fire, sr, 0.5, 0.5), sr)
    # reveal swell (for chapter title)
    n = int(3.2 * sr)
    t = np.arange(n) / sr
    buf = np.zeros((n, 2))
    for j, m in enumerate([50, 57, 62, 65]):
        s = choir_tone(midi(m), 3.0, sr, seed=700 + j, vowel="o", attack=0.45, release=1.0)
        add(buf, s, 0.1 * sr, 0.25, -0.2 + 0.15 * j)
    add(buf, timpani(sr, 55, 2.2, 8), 0.02 * sr, 0.5)
    add(buf, np.stack([bell_sound(sr, 110, 3.0, seed=5)] * 2, axis=1), 0.15 * sr, 0.2)
    write_wav("chapter", reverb_stereo(buf, sr, 2.4, 0.34, seed=15), sr)


if __name__ == "__main__":
    make_theme()
    make_explore()
    make_hunt()
    make_finale()
    make_street()
    make_musicbox()
    make_sfx()
    print("AUDIO DONE")
