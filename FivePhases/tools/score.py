"""Original Five Phases battle score and effect bank.

Offline authoring only. Use Python 3, NumPy and FFmpeg built with libmp3lame.
Run python FivePhases/tools/score.py [--ffmpeg path] to rebuild the four MP3s.
The cue module is printed to stdout for review when changing cue lengths.
All voices are generated here. There are no samples or sound fonts.
"""

import argparse
from functools import lru_cache
from pathlib import Path
import subprocess

import numpy as np


RATE = 44100
TAU = 2 * np.pi
TARGET = Path(__file__).resolve().parents[1] / "assets" / "audio"


# D, F, G, A, C. Degrees continue through the octaves in either direction.
def hz(degree):
    octave, step = divmod(degree, 5)
    return 293.664768 * 2 ** (octave + (0, 3, 5, 7, 10)[step] / 12)


def time(seconds):
    return np.arange(round(seconds * RATE)) / RATE


def envelope(t, attack, tail):
    return np.minimum(1, t / attack) * np.minimum(1, (t[-1] - t) / tail)


def band(rng, t, low, high):
    # Smooth band limits keep transients soft on small speakers.
    spectrum = np.fft.rfft(rng.standard_normal(len(t)))
    f = np.fft.rfftfreq(len(t), 1 / RATE)
    spectrum *= np.exp(-(f / high) ** 2) - np.exp(-(f / low) ** 2)
    noise = np.fft.irfft(spectrum, n=len(t))
    return noise / np.std(noise)


def ring(t, freq, decay, partials, bend=0):
    # Pitch bend in octaves at the start of a strike, returning to pitch.
    phase = TAU * freq * (t + (2**bend - 1) * .024 * (1 - np.exp(-t / .024)))
    y = np.zeros_like(t)
    for ratio, weight in partials:
        if ratio * freq < 16000:
            y += weight * np.sin(ratio * phase) * np.exp(-t * ratio**.6 / decay)
    return y * envelope(t, .002, .028)


@lru_cache(maxsize=96)
def pluck(degree):
    t = time(1.45)
    partials = [(i * (1 + .00013 * i**2), np.sin(.55 * i) / i**1.16)
                for i in range(1, 13)]
    string = ring(t, hz(degree), .39, partials, .034)
    pick = band(np.random.default_rng(121 + degree), t, 750, 6200)
    return string + .072 * pick * np.exp(-t / .009) * envelope(t, .001, .02)


def reed(rng, degree, length):
    t = time(length)
    vibrato = .005 * np.sin(TAU * 5.4 * t) * np.minimum(t / .38, 1)
    phase = TAU * hz(degree) * np.cumsum(1 + vibrato - .074 * np.exp(-t / .017)) / RATE
    y = np.sin(phase) + .21 * np.sin(phase * 2) + .09 * np.sin(phase * 3)
    y += band(rng, t, 900, 4200) * (.035 + .07 * np.exp(-t / .07))
    return y * envelope(t, .058, min(.19, length / 2))


def pad(degree, length):
    t = time(length)
    phase = TAU * hz(degree) * t + .12 * np.sin(TAU * 4.3 * t)
    y = np.sin(phase) + .45 * np.sin(phase * 2.005) + .23 * np.sin(phase * 2.994)
    return y * envelope(t, .39, .56)


def drum(rng, freq):
    t = time(.86)
    y = ring(t, freq, .19, [(1, 1), (1.53, .43), (2.17, .3), (3.12, .17)], .69)
    skin = band(rng, t, 180, 1900) * np.exp(-t / .022)
    return np.tanh(1.42 * y + .54 * skin * envelope(t, .001, .04))


class Mix:
    def __init__(self, seconds, seed, loop=False):
        self.loop = loop
        self.out = np.zeros((round(seconds * RATE), 2))
        self.rng = np.random.default_rng(seed)

    def add(self, when, voice, gain, pan=0):
        # Wrap sustained parts so bar 32 carries naturally into bar 1.
        at = round(when * RATE)
        if self.loop:
            at %= len(self.out)
        voice = voice[:, None] * gain * np.sqrt([1 - pan, 1 + pan])
        first = min(len(voice), len(self.out) - at)
        self.out[at:at + first] += voice[:first]
        if self.loop:
            self.out[:len(voice) - first] += voice[first:]

    def master(self, rms):
        # Circular room response on music, short one-way reflections on effects.
        if self.loop:
            t = time(1.8)
            for channel in self.out.T:
                impulse = band(self.rng, t, 220, 5000) * np.exp(-t / .29)
                impulse[:int(.026 * RATE)] = 0
                impulse *= .12 / np.linalg.norm(impulse)
                spec = np.fft.rfft(channel) * (1 + np.fft.rfft(impulse, n=len(channel)))
                f = np.fft.rfftfreq(len(channel), 1 / RATE)
                channel[:] = np.fft.irfft(spec * (1 - np.exp(-(f / 38)**4)), n=len(channel))
        else:
            for delay, amount in ((1725, .17), (3108, .13), (5550, .08)):
                self.out[delay:] += amount * self.out[:-delay, ::-1]
            self.out *= envelope(time(len(self.out) / RATE), .001, .058)[:, None]
        self.out *= rms / np.sqrt(np.mean(self.out**2))
        return .84 * np.tanh(self.out / .84)


def encode(ffmpeg, name, pcm, bitrate):
    subprocess.run([ffmpeg, "-v", "error", "-y", "-f", "f32le", "-ar", str(RATE),
                    "-ac", "2", "-i", "-", "-map_metadata", "-1", "-c:a", "libmp3lame",
                    "-b:a", bitrate, "-write_xing", "1", str(TARGET / (name + ".mp3"))],
                   input=pcm.astype("<f4").tobytes(), check=True)


# Root, two inner voices and the top string, all as pentatonic degrees.
VOICINGS = {
    "d": (-5, -4, -2, 0), "f": (-4, -2, -1, 1), "a": (-7, -4, -1, 0),
    "g": (-8, -5, -4, -2), "c": (-6, -5, -3, -1),
}

# Eighth-note leads. A dash sustains, a dot rests. The third section answers
# the opening melody over a lighter accompaniment before the closing refrain.
BATTLES = {
    "shanjiao": (105, "ddcfgfca", "dfcgdfga", (0, 3, 6), (
        "0--.2-31 0---..03 4-32.0-2 3-----.. .235-32- 1-30-1.. 2043.2-1 0----...",
        "3-.35-65 4-32.10- 2-34-320 2-----.. 5--.76-5 6345.3-1 2-31.02- 3---..21",
        ".03.51-0 1-3-4-65 42.32-0- 2---...3 5-65.321 3-45-6.. 7543.2-1 0-----..",
    )),
    "chijiao": (126, "dgcfdfca", "gcdfgcda", (0, 2.5, 3.5), (
        ".350-2.3 2-04-3.2 .423-2.0 1--.0312 3-5.6-53 1-3.4-65 42-3.20- 3---.023",
        "75.2-30- 42-3.254 5-03-5.0 1-34-3.. 2-57-5.7 8-74-2.4 53.203-1 0---..23",
        "2.573-2- 4-57-854 5-32.1-0 1-34-1.3 7-52-3.5 4--.23-4 53.20-31 0-----..",
    )),
    "hundun": (144, "dadgfcga", "dgcadgfa", (0, 1.5, 2, 3), (
        "0-0.3-05 3-.31-.. 0-0.53-0 2---.023 6-6.5-31 4-4.72-4 2-354-20 3---.310",
        "5-3.01-3 2-2.7-53 4-3.42-0 3-10.1-3 53.56-80 7-5.72-3 6-53.4-5 3---.310",
        "0.035-03 2.027-52 4.247-54 3---.310 5-65.8-3 7-52.3-5 6-54.3-1 0-----..",
    )),
}


def battle(name):
    bpm, opening, refrain, hits, phrases = BATTLES[name]
    beat = 60 / bpm
    mix = Mix(128 * beat, bpm, loop=True)
    rng = mix.rng
    toms = [drum(rng, freq) for freq in (70, 101, 141)]
    t = time(.21)
    brush = band(rng, t, 2600, 6300) * np.exp(-t / .048) * envelope(t, .005, .02)
    block = ring(t, 512, .039, [(1, 1), (1.72, .51), (2.38, .26)], .09)

    for bar in range(32):
        section, line = divmod(bar, 8)
        start = bar * 4 * beat
        chord = VOICINGS[(opening if section % 2 == 0 else refrain)[line]]
        root = chord[0]
        lead = phrases[(0, 1, 0, 2)[section]].split()[line]
        assert len(lead) == 8
        spare = section == 2 and line < 4
        # Bowed bed and a quiet octave below the pedal.
        for note, pan in zip(chord, (-.13, .51, -.62, .32)):
            mix.add(start - .14, pad(note, beat * 4 + .41), .117, pan)
        mix.add(start, pad(root - 5, beat * 4 + .16), .21)

        for i, mark in enumerate(lead):
            if not mark.isdigit():
                continue
            steps = 1
            while i + steps < 8 and lead[i + steps] == "-":
                steps += 1
            degree = int(mark)
            pos = start + beat * i / 2
            if (section == 0 and name != "chijiao") or spare:
                mix.add(pos, pluck(degree), .64, -.18)
                if steps >= 3:
                    mix.add(pos + beat * .72, pluck(degree + 5), .15, .66)
            else:
                mix.add(pos, reed(rng, degree, beat * steps / 2), .237, .14)
                if section == 3 or steps >= 2:
                    mix.add(pos + .013, pluck(degree), .37, -.25)

        # Split accompaniment: a low string on the beat and a high answer.
        pattern = {"shanjiao": "0..2.1.3", "chijiao": "0.321.32", "hundun": "02030123"}[name]
        for i, digit in enumerate(pattern):
            if digit == "." or (spare and i % 4):
                continue
            pos = start + beat * i / 2 + rng.uniform(-.009, .009)
            mix.add(pos, pluck(chord[int(digit)]), .33 if i else .48, .39 if i % 2 else -.49)
            if name == "chijiao" and i in (3, 7) and not spare:
                mix.add(pos + beat / 4, pluck(chord[3]), .16, .55)

        for i, offset in enumerate(hits):
            if spare and i:
                break
            mix.add(start + offset * beat, toms[i % 2], .59 if i == 0 else .38, -.09)
        if not spare:
            for i in range(4):
                pos = start + (i + .5) * beat
                if i % 2 == bar % 2 or section == 3:
                    mix.add(pos, brush, .03 if i % 2 else .045, .53)
                if i % 2 == 1:
                    mix.add(pos - beat / 2, block, .083, -.46)
        if line in (0, 4):
            t = time(2.2)
            bronze = ring(t, hz(-5), .78, [(1, 1), (2.03, .42), (3.27, .36), (5.42, .17)], -.065)
            mix.add(start, bronze, .21, -.31)
        if line in (3, 7):
            for i in range(4 if line == 7 else 2):
                mix.add(start + (3 + i * .25) * beat, toms[(i + 1) % 3], .22 + .055 * i, i * .24 - .4)
        if line == 7:
            t = time(beat * 2)
            mix.add(start + 2 * beat, band(rng, t, 300, 3400) * envelope(t, beat * 2, .03)**2, .09)

    # Quarter-second handles keep encoder delay and padding outside the loop.
    return np.pad(mix.master(.126), ((RATE // 4, RATE // 4), (0, 0)), mode="wrap")


# Short, dry transients are mixed with longer tuned layers before encoding.
# Every clear costs one playback voice, plus at most one optional accent.
GLASS = [(1, 1), (2.01, .33), (2.99, .14), (4.12, .13), (5.31, .09)]
BODY = [(1, 1), (1.49, .47), (2.01, .27)]


def chime(mix, at, degree, weight=1, decay=.18, pan=0):
    t = time(decay * 4)
    mix.add(at, ring(t, hz(degree), decay, GLASS, -.04), weight, pan)


def sweep(mix, at, length, start, end, weight=1, pan=0):
    t = time(length)
    phase = TAU * start * np.cumsum((end / start)**(t / length)) / RATE
    mix.add(at, np.sin(phase) * np.sin(np.pi * t / length)**1.5, weight, pan)


def rush(mix, at, length, weight, high=5100, rising=False, pan=0):
    t = time(length)
    shape = (.03 + t / length)**2 if rising else np.exp(-5 * t / length)
    mix.add(at, band(mix.rng, t, high / 9, high) * shape * envelope(t, .001, .012), weight, pan)


def impact(mix, freq, weight=1, decay=.085):
    t = time(decay * 5)
    mix.add(0, ring(t, freq, decay, BODY, 1.19), weight)
    rush(mix, 0, .079, weight * .57, 6400)


def clear(mix, step):
    # The body drops in pitch while the pitched attack climbs the scale.
    impact(mix, 147 - 6 * step, 1.16 + .04 * step)
    chime(mix, .006, step + 4, .91, .128)
    rush(mix, .014, .085, .37, 8100, pan=-.29)
    rush(mix, .049, .073, .22, 6600, pan=.31)
    chime(mix, .042, step + 7, .43, .082, .34)
    if step >= 2:
        chime(mix, .086, step + 9, .29, .069, -.47)
    if step >= 3:
        chime(mix, .014, step - 1, .52, .206)
        chime(mix, .135, step + 5, .33, .117, .46)
    if step >= 5:
        mix.add(0, drum(mix.rng, 78), .75)
        rush(mix, .032, .29, .14, 8400)
    if step >= 7:
        chime(mix, .185, step + 7, .27, .126, -.42)
    for i in range(6 + step):
        pos = .024 + i * .016
        freq = mix.rng.uniform(1050, 3310)
        sweep(mix, pos, .029, freq, freq * 1.26, .26, (-1)**i * .58)


def effects():
    chunks = []
    gap = np.zeros((round(.08 * RATE), 2))
    print("// Generated by tools/score.py. Offsets and durations are in seconds.")
    print("export const CUES = Object.freeze({")

    def cue(name, length, rms, *parts):
        mix = Mix(length, 163 + len(chunks))
        for instrument, *params in parts:
            instrument(mix, *params)
        chunks.append(gap)
        print(f"  '{name}': [{sum(map(len, chunks)) / RATE:.3f}, {length:.3f}],")
        chunks.append(mix.master(rms))

    cue("swap", .18, .082, (rush, 0, .102, .47, 3800), (sweep, 0, .067, 420, 795),
        (sweep, .036, .072, 310, 520, .62))
    cue("refuse", .24, .119, (sweep, 0, .091, 258, 170), (sweep, .089, .116, 177, 115))
    for step in range(1, 10):
        cue(f"clear-{step}", .59, .133 + .005 * step, (clear, step))

    # Accent layers are deliberately quieter than the clear's pitch.
    cue("fire", .35, .044, (rush, 0, .21, .7, 2700),
        (rush, .054, .06, .52, 8400), (rush, .117, .07, .33, 8100))
    cue("earth", .38, .073, (impact, 84, 1, .14))
    cue("metal", .43, .056, (chime, .02, 13), (chime, .086, 15, .39))
    cue("water", .37, .059, (sweep, 0, .078, 425, 870), (sweep, .072, .093, 720, 1260, .62))
    cue("wood", .36, .061, (chime, .009, 1, 1, .048), (chime, .053, 3, .56, .065, -.29))
    cue("spawn", .56, .087, (chime, .092, 8), (chime, .162, 10), (chime, .231, 13, .65))
    cue("burst", .62, .127, (impact, 76, 1, .19), (rush, .009, .48, .54, 3200),
        (sweep, .018, .186, 282, 77, .59), (chime, .118, 5, .48))
    # A 91 ms windup ends at the full-board flash. Detonation is a separate
    # sample triggered by the animation, so a late frame never pre-fires it.
    cue("combo", .13, .139, (rush, 0, .104, .56, 5100, True), (sweep, 0, .104, 176, 1258))
    cue("detonate", 1.24, .163, (impact, 65, 1.41, .27), (rush, .009, .53, .92, 2800),
        (rush, .038, .26, .48, 7100), (sweep, .012, .23, 186, 51, 1.06),
        (chime, .004, 5, .89, .24), (chime, .012, 8, .78, .22),
        (chime, .028, 10, .72, .19), (rush, .116, .67, .15, 8300),
        *((chime, .074 + .045 * i, note, .54, .19, .6 * (-1)**i)
          for i, note in enumerate((3, 5, 6, 8, 9, 10, 13, 15))))
    cue("boom", .63, .148, (impact, 87, 1.1, .168), (rush, .015, .41, .52, 2100),
        (chime, .044, 0, .54), (chime, .112, 3, .51))

    cue("cast", .43, .089, (rush, 0, .24, .51, 3000, True), (sweep, 0, .279, 189, 720),
        (chime, .133, 5, .65))
    cue("ultimate", .86, .146, (impact, 110), (rush, 0, .264, .5, 4800, True),
        (sweep, .05, .365, 155, 510), (chime, .163, 3), (chime, .19, 5), (chime, .236, 8))
    cue("hit", .35, .147, (impact, 130), (rush, .016, .09, .6, 7300))
    cue("enemy-hit", .48, .161, (impact, 82, 1, .136), (rush, 0, .25, .73, 2100))
    cue("guard", .42, .115, (impact, 195), (chime, .019, 8, .54), (chime, .024, 11, .37))
    cue("draw", .19, .061, (rush, 0, .091, .4, 4500, True), (rush, .08, .082, .46, 3000))
    cue("ui", .21, .081, (chime, 0, 8, 1, .062))
    cue("heal", .74, .093, (chime, 0, 3), (chime, .093, 5), (chime, .216, 8))
    cue("reward", .86, .109, (chime, 0, 5), (chime, .088, 8), (chime, .153, 10),
        (chime, .287, 13, .58))
    cue("win", 1.67, .137, (impact, 98), (chime, 0, 0), (chime, .133, 3), (chime, .27, 5),
        (chime, .498, 8, .84, .34), (chime, .515, 10, .79, .31), (chime, .53, 0, .87, .36))
    cue("lose", 1.49, .12, (impact, 73, .7, .24), (chime, 0, 1), (chime, .216, 0),
        (chime, .512, -2, .92, .37), (chime, .571, -5, .94, .39))
    print("});")
    return np.concatenate([*chunks, gap])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--ffmpeg", default="ffmpeg")
    parser.add_argument("--only", choices=[*BATTLES, "effects"])
    args = parser.parse_args()
    for name in BATTLES:
        if args.only is None or args.only == name:
            encode(args.ffmpeg, name, battle(name), "80k")
    if args.only in (None, "effects"):
        encode(args.ffmpeg, "effects", effects(), "112k")


if __name__ == "__main__":
    main()
