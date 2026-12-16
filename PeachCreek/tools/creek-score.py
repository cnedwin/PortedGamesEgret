"""Ferry at Dawn. Original score for Peach Creek, written in D pentatonic.

Offline authoring only. With NumPy installed, run python creek-score.py [path to ffmpeg].
No recordings, samples, MIDI or sound fonts are used.
"""
from pathlib import Path
import subprocess
import sys

import numpy as np

rate = 24000
beat = 60 / 74
tau = 2 * np.pi
rng = np.random.default_rng(726)
duration = 24 * 4 * beat + 3.0
mix = np.zeros((round(duration * rate), 2))
notes = dict(zip("defabDEFABxy", [50, 52, 54, 57, 59, 62, 64, 66, 69, 71, 74, 76]))


def lay(at, data, pan):
    i = round(at * rate)
    size = min(len(data), len(mix) - i)
    if size > 0:
        mix[i:i + size] += data[:size, None] * np.sqrt([1 - pan, 1 + pan])


def clock(seconds):
    return np.arange(round(rate * seconds)) / rate


def envelope(t, attack, release):
    return np.sin(np.minimum(1, t / attack) * np.pi / 2) * np.sin(
        np.minimum(1, (t[-1] - t) / release) * np.pi / 2)


def noise(t, low, high):
    f = np.fft.rfftfreq(len(t), 1 / rate)
    band = (1 - np.exp(-(f / low) ** 2)) * np.exp(-(f / high) ** 2)
    data = np.fft.irfft(np.fft.rfft(rng.normal(size=len(t))) * band, n=len(t))
    return data / np.std(data)


def play(kind, when, key, beats, strength, slide=0):
    length = beats * beat
    hz = 440 * 2 ** ((notes[key] - 69 + rng.normal(0, .018)) / 12)
    t = clock(length)
    vibrato = np.sin(tau * (rng.uniform(4.1, 5.3) * t + .09 * t**2))
    pitch = slide * np.exp(-t / .066) + .044 * vibrato * np.minimum(t / .38, 1)
    start = .43 + when * beat + rng.uniform(-.014, .014)
    if kind == 'silk':
        # A bright nail transient gives way to a soft string and vibrating bridge.
        phase = tau * hz / rate * np.cumsum(2 ** ((pitch + .07 * np.exp(-32 * t)) / 12))
        data = np.zeros(len(t))
        node = rng.uniform(.165, .244)
        for k in range(1, min(16, int(9000 / hz))):
            harmonic = k * np.sqrt(1 + .000095 * k * k)
            amp = np.sin(k * np.pi * node) / k**1.26
            decay = np.exp(-t * (1.05 + hz / 980 + .175 * k**1.39))
            data += amp * decay * np.sin(harmonic * phase)
        data += .06 * noise(t, 420, 4550) * np.exp(-66 * t)
        data *= envelope(t, .003, .14)
        pan = -.19 if hz > 283 else .11
    elif kind == 'bamboo':
        # A quiet chiff and a curved pitch attack, then a little air around a held note.
        pitch -= .2 * np.exp(-32 * t) + .12 * np.exp(-21 * (length - t))
        phase = tau * hz / rate * np.cumsum(2 ** (pitch / 12))
        tone = np.sin(phase) + .21 * np.sin(2 * phase + .7) + .084 * np.sin(3 * phase)
        air = noise(t, 850, 3800) * (.025 + .095 * np.exp(-20 * t))
        data = (tone + air) * envelope(t, min(.11, length / 3), min(.2, length * .38))
        data *= .84 + .11 * np.sin(t * np.pi / length) + .046 * vibrato
        pan = .16
    else:
        # A pair of distant free reeds under the last two phrases.
        phase = tau * hz * t
        data = (.65 * np.sin(phase) + .35 * np.sin(phase * 1.003) + .14 * np.sin(2 * phase))
        data *= envelope(t, .68, 1.12)
        pan = -.1
    lay(start, strength * data, pan + rng.uniform(-.06, .06))


# Twenty-four measures. Each token is a note followed by its length in eighths.
# A dot leaves a breath. A + or - asks for a portamento from above or below.
head = [
    "D2 E1 F1 A3 F1", "E3 D1 b2 a2",
    "b2 D1 E1 F2 E1 D1", "a5 .1 a1 b1",
    "D2 F2 A1 B2- A1", "F3 E1 D2 b2",
    "a2 b1 D1 E2 D1 b1", "D6- .2",
]
bridge = [
    ".1 F1 A2 B3- A1", "x3 B1 A2 F2",
    "E1 F1 A2 F2 E1 D1", "b5+ .1 a1 b1",
    "D3 E1 F2 A2", "B2 A1 F1 E3+ D1",
    "b2 D1 E1 F1 E1 D1 b1", "a5 .1 b1 D1",
]
returning = [
    "D2 E1 F1 A3- F1", "E3 D1 b2 a2",
    "b2 D1 E1 F3 E1", "A4+ .2 A1 B1",
    "x3- B1 A1 F1 E2", "F2 E1 D1 b3 a1",
    "b2 D1 E1 F2- E1 b1", "D7 .1",
]
# Each open bass is answered by a higher single string.
roots = "d a b a d f e d b a f b d b e a d a b a d f e d".split()
answers = dict(d="aDF", a="EDa", b="fDb", e="baE", f="abF")

for bar, (line, root) in enumerate(zip(head + bridge + returning, roots, strict=True)):
    pos = 0
    for token in line.split():
        key, count = token[0], int(token[1])
        if key != '.':
            bend = {'-': -1.9, '+': 1.8}.get(token[-1], 0)
            at = bar * 4 + pos / 2
            gain = (1 if pos in (0, 4) else .8) * rng.uniform(.94, 1.05)
            if bar < 4 or 12 <= bar < 16 or bar == 22:
                play('silk', at, key, count / 2 + 1.3, .47 * gain, bend)
            else:
                play('bamboo', at, key, count / 2 + .05, .16 * gain, bend)
            if bar in (4, 8, 16, 20, 23) and pos == 0:
                play('silk', at, key, 3.7, .25)
        pos += count
    assert pos == 8
    play('silk', 4 * bar, root, 4, .35 if bar != 23 else .44)
    if bar == 23:
        play('silk', 4 * bar + .115, 'a', 4, .29)
        play('silk', 4 * bar + 1.55, 'x', 4, .13)
        continue
    if 8 <= bar < 22:
        play('reed', 4 * bar - .22, root, 4.58, .065)
    reply = answers[root]
    if bar % 4 == 3:
        pattern = [(1.46, 0), (2, 1), (2.52, 2)]
    elif bar < 4 or 12 <= bar < 16:
        pattern = [(1.03, 0), (2.52, 1)]
    else:
        pattern = [(.53, 0), (1.42, 1), (2.47, 2), (3.09, 0)]
    for at, i in pattern:
        play('silk', 4 * bar + at, reply[i], 2.5, rng.uniform(.14, .21))

# Near-bank ripples, deeper current and two short calls from either bank.
t = np.arange(len(mix)) / rate
for side in (-1, 1):
    water = .006 * noise(t, 170, 900) + .003 * noise(t, 640, 4700)
    lay(0, water * (.8 + .2 * np.sin(.68 * t + side)), .74 * side)
    for _ in range(100):
        u = clock(.13)
        hz = rng.uniform(560, 1850)
        drop = np.sin(tau * hz * u * (1 + .88 * u)) * np.exp(-34 * u)
        lay(rng.uniform(0, duration), .012 * envelope(u, .004, .02) * drop, .64 * side)
for at, pan in [(1.85, -.68), (23.4, .62), (59.0, -.53), (77.4, .51)]:
    for delay, hz, seconds, bend in [(0, 1820, .19, 640), (.25, 2450, .12, -440), (.46, 2160, .23, -680)]:
        u = clock(seconds)
        glide = hz + bend * u / seconds + 115 * np.sin(40 * u)
        lay(at + delay, .019 * np.sin(np.cumsum(glide) * tau / rate) * np.sin(np.pi * u / seconds)**2, pan)

# Early reflections followed by a diffuse stereo tail. All room energy is baked into the master.
send = np.mean(mix, axis=1)
u = clock(2.5)
for side in (0, 1):
    ir = noise(u, 190, 3650) * np.exp(-3.25 * u) * np.clip((u - .03) / .06, 0, 1)
    ir *= .29 / np.linalg.norm(ir)
    for delay, gain in [(.037, .137), (.064, .097), (.098, .075), (.165, .046)]:
        ir[round(rate * (delay + rng.uniform(-.008, .008)))] += gain
    n = 1 << (len(send) + len(ir) - 1).bit_length()
    mix[:, side] += np.fft.irfft(np.fft.rfft(send, n) * np.fft.rfft(ir, n), n)[:len(send)]

mix *= envelope(t, .33, 2.3)[:, None]
master = .8 * np.tanh(mix * .864)
out = Path(__file__).resolve().parents[1] / "assets/audio/ferry-at-dawn.mp3"
subprocess.run([sys.argv[1] if len(sys.argv) > 1 else "ffmpeg", "-v", "error", "-y",
                "-f", "f32le", "-ar", str(rate), "-ac", "2", "-i", "pipe:0",
                "-map_metadata", "-1", "-c:a", "libmp3lame", "-b:a", "80k", str(out)],
               input=master.astype("<f4").tobytes(), check=True)
print(f"{out.name}  {len(master) / rate:.3f}s  {out.stat().st_size} bytes")
