import os
import sys
import wave
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'public', 'audio')
os.makedirs(OUT, exist_ok=True)

SR = 44100
BPM = 120.0
BEAT = 60.0 / BPM
DURATION = float(sys.argv[1]) if len(sys.argv) > 1 else 55.0
OUTPUT_NAME = sys.argv[2] if len(sys.argv) > 2 else 'bgm.wav'
N = int(SR * DURATION)
rng = np.random.default_rng(7)


def midi(note):
    return 440.0 * (2 ** ((note - 69) / 12.0))


def env_adsr(n, a=0.01, d=0.1, s=0.7, r=0.1):
    t = np.arange(n) / SR
    total = n / SR
    out = np.ones(n) * s
    attack = np.minimum(t / max(a, 1e-4), 1.0)
    out = out * attack
    release_start = max(total - r, 0)
    rel = np.clip((total - t) / max(r, 1e-4), 0, 1)
    out = out * np.where(t > release_start, rel, 1.0)
    return out


def add(buf, start, sig, gain=1.0):
    start_idx = int(start * SR)
    if start_idx >= len(buf):
        return
    end = min(len(buf), start_idx + len(sig))
    if end <= start_idx:
        return
    buf[start_idx:end] += sig[: end - start_idx] * gain


def sine(freq, dur, phase=0.0):
    t = np.arange(int(SR * dur)) / SR
    return np.sin(2 * np.pi * freq * t + phase)


def saw(freq, dur):
    t = np.arange(int(SR * dur)) / SR
    x = (freq * t) % 1.0
    return 2.0 * x - 1.0


def soft_clip(x):
    return np.tanh(x * 1.4) / 1.4


def lowpass(x, alpha):
    # 一阶低通
    y = np.empty_like(x)
    acc = 0.0
    for i in range(len(x)):
        acc += alpha * (x[i] - acc)
        y[i] = acc
    return y


def make_kick():
    dur = 0.32
    n = int(SR * dur)
    t = np.arange(n) / SR
    freq = 150 * np.exp(-t * 26) + 48
    phase = 2 * np.pi * np.cumsum(freq) / SR
    body = np.sin(phase) * np.exp(-t * 11)
    click = rng.normal(0, 1, n) * np.exp(-t * 160) * 0.25
    return np.tanh((body + click) * 1.3)


def make_clap():
    dur = 0.22
    n = int(SR * dur)
    t = np.arange(n) / SR
    noise = rng.normal(0, 1, n)
    # 三个短脉冲模拟拍手
    env = np.zeros(n)
    for offset in (0.0, 0.012, 0.026):
        idx = int(offset * SR)
        env[idx:] += np.exp(-np.arange(n - idx) / SR * 28)
    env *= np.exp(-t * 9)
    band = noise - lowpass(noise, 0.25)
    return band * env * 0.9


def make_hat(open_hat=False):
    dur = 0.18 if open_hat else 0.055
    n = int(SR * dur)
    t = np.arange(n) / SR
    noise = rng.normal(0, 1, n)
    high = noise - lowpass(noise, 0.35)
    return high * np.exp(-t * (18 if open_hat else 70)) * 0.5


def make_snare_roll():
    dur = 0.6
    n = int(SR * dur)
    t = np.arange(n) / SR
    noise = rng.normal(0, 1, n)
    env = (0.5 + 0.5 * np.sin(2 * np.pi * 16 * t)) * np.exp(-t * 4)
    return (noise - lowpass(noise, 0.2)) * env * 0.35


kick = make_kick()
clap = make_clap()
hat = make_hat(False)
ohat = make_hat(True)

# 和弦进行（C 大调明亮进行）：C - G - Am - F
chords = [
    [48, 52, 55, 60, 64],   # C
    [43, 47, 50, 55, 59],   # G
    [45, 48, 52, 57, 60],   # Am
    [41, 45, 48, 53, 57],   # F
]
bass_roots = [36, 31, 33, 29]  # C2, G1, A1, F1
arps = [
    [72, 76, 79, 84, 79, 76, 72, 76],
    [67, 71, 74, 79, 74, 71, 67, 71],
    [69, 72, 76, 81, 76, 72, 69, 72],
    [65, 69, 72, 77, 72, 69, 65, 69],
]

pad = np.zeros(N)
bass = np.zeros(N)
arp = np.zeros(N)
drums = np.zeros(N)
riser = np.zeros(N)

total_beats = int(DURATION / BEAT) + 1
for beat in range(total_beats):
    t0 = beat * BEAT
    bar = beat // 4
    chord_idx = bar % 4
    beat_in_bar = beat % 4
    # 鼓：四拍底鼓、2/4 拍手、8 分 hi-hat
    add(drums, t0, kick, 0.85 if beat_in_bar in (0, 2) else 0.72)
    if beat_in_bar in (1, 3):
        add(drums, t0, clap, 0.55)
    add(drums, t0, hat, 0.38)
    add(drums, t0 + BEAT / 2, ohat if beat_in_bar == 3 else hat, 0.24)
    # 低音：8 分音符律动
    root = bass_roots[chord_idx]
    for half in (0, 0.5):
        freq = midi(root + (12 if half == 0 else 12))
        dur = BEAT * 0.48
        sig = saw(freq, dur) * 0.45 + sine(freq, dur) * 0.55
        sig = lowpass(sig, 0.12) * env_adsr(len(sig), 0.005, 0.08, 0.75, 0.05)
        add(bass, t0 + half * BEAT, sig, 0.55)
    # 和弦 pad：每小节开始触发
    if beat_in_bar == 0:
        for note in chords[chord_idx]:
            freq = midi(note)
            dur = BEAT * 4
            sig = (saw(freq, dur) * 0.35 + sine(freq, dur) * 0.65)
            sig = lowpass(sig, 0.05) * env_adsr(len(sig), 0.18, 0.3, 0.65, 0.35)
            add(pad, t0, sig, 0.11)
    # 琶音：16 分音符
    arp_notes = arps[chord_idx]
    for step in range(4):
        note = arp_notes[(beat_in_bar * 4 + step) % len(arp_notes)]
        freq = midi(note)
        dur = BEAT / 4 * 0.9
        sig = (sine(freq, dur) * 0.6 + saw(freq, dur) * 0.25)
        sig = sig * env_adsr(len(sig), 0.004, 0.05, 0.35, 0.05)
        add(arp, t0 + step * BEAT / 4, sig, 0.16)

# 每段结尾加入上升 riser
for scene_end in [7.6, 15.567, 21.433, 30.4, 40.067, 44.967, DURATION]:
    start = max(0, scene_end - 1.1)
    dur = 1.05
    n = int(SR * dur)
    t = np.arange(n) / SR
    noise = rng.normal(0, 1, n)
    env = (t / dur) ** 2
    sig = (noise - lowpass(noise, 0.05)) * env * 0.18
    add(riser, start, sig, 0.6)

# 结尾淡出
mix = pad + bass + arp + drums + riser
t_all = np.arange(N) / SR
fade_in = np.clip(t_all / 0.4, 0, 1)
fade_out = np.clip((DURATION - t_all) / 2.0, 0, 1)
mix *= fade_in * fade_out
mix = soft_clip(mix * 0.75)

# 简单立体声宽度
left = mix + np.roll(arp, 220) * 0.25
right = mix - np.roll(arp, 220) * 0.12
stereo = np.stack([left, right], axis=1)
stereo = np.clip(stereo, -0.98, 0.98)
pcm = (stereo * 32767).astype(np.int16)
with wave.open(os.path.join(OUT, OUTPUT_NAME), 'wb') as f:
    f.setnchannels(2)
    f.setsampwidth(2)
    f.setframerate(SR)
    f.writeframes(pcm.tobytes())
print(OUTPUT_NAME, round(DURATION, 2), 's')

# ---- 音效 ----
def write_mono(name, samples):
    pcm = (np.clip(samples, -0.98, 0.98) * 32767).astype(np.int16)
    with wave.open(os.path.join(OUT, name), 'wb') as f:
        f.setnchannels(1)
        f.setsampwidth(2)
        f.setframerate(SR)
        f.writeframes(pcm.tobytes())

# pop：短促上扬
n = int(SR * 0.12)
t = np.arange(n) / SR
freq = 620 + 700 * (t / 0.12)
pop = np.sin(2 * np.pi * np.cumsum(freq) / SR) * np.exp(-t * 26)
write_mono('sfx-pop.wav', pop * 0.7)

# ding：双音提示
n = int(SR * 0.55)
t = np.arange(n) / SR
ding = (np.sin(2 * np.pi * 880 * t) * 0.5 + np.sin(2 * np.pi * 1320 * t) * 0.35) * np.exp(-t * 6)
write_mono('sfx-ding.wav', ding * 0.6)

# whoosh：扫频噪声
n = int(SR * 0.35)
t = np.arange(n) / SR
noise = rng.normal(0, 1, n)
whoosh = (noise - lowpass(noise, 0.08)) * np.sin(np.pi * t / 0.35) ** 2
write_mono('sfx-whoosh.wav', whoosh * 0.35)

# click：键盘点击
n = int(SR * 0.05)
t = np.arange(n) / SR
click = rng.normal(0, 1, n) * np.exp(-t * 140)
write_mono('sfx-click.wav', click * 0.5)
print('sfx generated')
