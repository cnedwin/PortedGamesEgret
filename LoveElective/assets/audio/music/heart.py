"""Original private-message scores. Render locally with
python heart.py --ffmpeg /path/to/ffmpeg (requires NumPy).
Each part is synthesized offline. Only the requested MP3 loads in-game.
"""
import argparse
import hashlib
import json
from pathlib import Path
import subprocess
import numpy as np

RATE = 44100
TAU = np.pi * 2
# Bass and close upper voicings in C, transposed per character.
CHORDS = {
    'I': (48, 55, 59, 64, 74), 'II': (38, 53, 57, 60, 64),
    'III': (40, 55, 59, 62, 67), 'IV': (41, 53, 57, 60, 64),
    'V': (43, 53, 59, 62, 69), 'VI': (45, 52, 55, 60, 64),
    'Vs': (43, 55, 60, 62, 65), 'Vb': (47, 55, 59, 62, 69),
    'Ib': (40, 55, 60, 64, 67), 'IVm': (41, 53, 56, 60, 62),
    'VI7': (45, 55, 61, 64, 69), 'III7': (40, 56, 59, 62, 64),
}
# Quarter-note tempo, meter, key, lead, support, motion, changes,
# opening melody and answering melody. Each dot extends a note by an eighth.
SCORES = {
    'qingge': (79, 4, 2, 'felt', 'bow', 'lace',
        'IV V III VI II Ib IV Vs',
        '76..74.72.69|71...67...|67.71.74..76|72.....-69|65..69.72.76|79..76.74..|72.69.67.65.|67.....--',
        '69..72.76..|74..71.67..|71..74.67..|69.....--|74.72.69..65|67..72.76..|77.76.72..69|67......-'),
    'linxia': (100, 4, 5, 'nylon', 'tine', 'skip',
        'I Vb VI Ib IV I II V',
        '67.72..76.74|71..67..-67|69.72.76..72|67....-67. |69.72..77.76|74.72.67..64|65.69.72.74.|71.....--',
        '76.79.76.72.|74...67.-67|72..69.67.64|67....-64.|65..72..-69|67.72.74.76.|77.76.74..72|67....---'),
    'wanqing': (82, 3, -2, 'flute', 'felt', 'waltz',
        'IV Ib II V III VI IV IVm',
        '69.72.76.|67...64.|65.69.72.|71...67.|67.71.74.|76...72.|69..67.65|68...--',
        '72..69.65|67..72..|69..65.64|62....-|64..67.71|72..76..|77..76.72|68....-'),
    'xinglan': (76, 4, 1, 'tine', 'steel', 'backbeat',
        'VI IV I Vb VI III IV III7',
        '-64.67.69..|-72.69.67..|64.67..72.76|74....---|72..71.69..|-67.64.62..|65.69..72.69|68.....--',
        '76..72.69..|72..69.65..|67..64..-67|71....74..|72.76..79.76|74..71..-67|69.72.77..76|71..68..--'),
    'zhiwei': (94, 4, 3, 'mallet', 'tine', 'sync',
        'II V I VI II III IV V',
        '69.-72.69.65|67.-71.74..|76.72.-67.64|69....---|65.-69.72.74|71.-67.64..|65.67.69..72|74....---',
        '74..72.69.65|67.71.74..79|76..72..-67|69..64..--|65.-69.72.76|74..71.67..|69.72.76.77.|74..71..--'),
    'tangmi': (93, 3, 4, 'felt', 'mallet', 'waltz',
        'I III IV V III VI II V',
        '76.72..67|71.74..67|69.72.77.|74...--|71.67..64|69.72..76|74.72.69.|67...--',
        '72..76.79|74..71.67|77..76.72|71....-|67..71.74|76..72.69|65.69.72.|74....-'),
    'bailu': (68, 4, -3, 'felt', 'glass', 'still',
        'IV III VI I II Ib IV Vs',
        '69...-72.76|74..67..--|64..69..72.|67.....--|65...-69.72|76..72..--|69..67..65.|67.....--',
        '72.....69.|67....-64.|69...72.76.|79.....--|77..76..72.|67..64..--|65..69..72.|74.....--'),
}


def melody(bar, meter):
    import re
    notes = re.findall(r'(?:[0-9]+|-)\.*', bar.strip())
    if sum(1 + token.count('.') for token in notes) != 2 * meter:
        raise ValueError('Meter mismatch: ' + bar)
    offset = 0
    for token in notes:
        length = .5 * (1 + token.count('.'))
        if not token.startswith('-'):
            yield offset, int(token.rstrip('.')), length
        offset += length


def instrument(kind, pitch, length, rng):
    f = 440 * 2 ** ((pitch - 69) / 12)
    t = np.arange(round((length + 1.4) * RATE), dtype=np.float32) / RATE
    phase = TAU * f * t
    tail = np.maximum(t - length, 0)
    s = np.zeros_like(t)
    if kind in ('bow', 'flute'):
        speed = 5.1 if kind == 'bow' else 5.4
        phase += .19 * np.sin(TAU * speed * t) * (1 - np.exp(-5 * t))
        harmonics = [1, .34, .16, .11, .052, .054] if kind == 'bow' else [1, .31, .06, .02]
        for h, gain in enumerate(harmonics, 1):
            s += gain * np.sin(phase * h + h * .2)
        if kind == 'bow':
            s = .62 * s + .26 * np.sin(phase * .9975) + .24 * np.sin(phase * 1.0027)
        else:
            breath = np.convolve(rng.standard_normal(len(t)), np.ones(23) / 23, mode='same')
            s += .18 * breath * (.15 + np.exp(-10 * t))
        s *= (1 - np.exp(-t / (.28 if kind == 'bow' else .075))) ** 2
        s *= np.exp(-tail / (.31 if kind == 'bow' else .105)) * (.88 + .07 * np.sin(t * 6))
    elif kind in ('tine', 'mallet', 'glass'):
        ratio = {'tine': 2.002, 'mallet': 3.999, 'glass': 2.71}[kind]
        s = np.sin(phase + np.sin(phase * ratio) * .45 * np.exp(-8.5 * t))
        s += .12 * np.sin(phase * 2.004) * np.exp(-4 * t)
        if kind == 'glass':
            s += .14 * np.sin(phase * 2.69) * np.exp(-1.8 * t)
        s *= (1 - np.exp(-t * 240)) * np.exp(-t * (3 if kind == 'mallet' else .96)) * np.exp(-tail / .32)
    elif kind in ('brush', 'rim', 'kick'):
        if kind == 'kick':
            s = np.sin(TAU * (60 * t + 1.24 * (1 - np.exp(-60 * t)))) * np.exp(-20 * t)
        else:
            noise = rng.standard_normal(len(t))
            if kind == 'brush':
                s = (noise - np.roll(noise, 1)) * np.exp(-34 * t)
            else:
                s = (.19 * noise + np.sin(TAU * 376 * t) + .32 * np.sin(TAU * 812 * t)) * np.exp(-60 * t)
        s *= 1 - np.exp(-t * 720)
    else:
        # Paired piano strings drift slowly. Plucked strings have a faster
        # contact transient and the missing harmonics of a displaced string.
        piano, bass = kind == 'felt', kind == 'bass'
        for h in range(1, 10):
            amp = h ** (-1.73 if piano else -1.39)
            if not piano:
                amp *= np.sin(np.pi * (.24 if kind == 'nylon' else .17) * h) * 1.35
            partial = phase * h * (1 + (.000058 if piano else .000012) * h * h)
            mode = np.sin(partial)
            if piano or kind == 'steel':
                mode = .67 * mode + .33 * np.sin(partial * 1.0014)
            decay = (.76 if piano else .95) + h * (.16 if piano else .36)
            s += amp * mode * np.exp(-t * decay)
        s *= (1 - np.exp(-t * (145 if piano else 310))) * np.exp(-tail / (.31 if piano else .13))
        if not bass:
            s += rng.normal(0, .018, len(t)) * np.exp(-95 * t) * (1 - np.exp(-910 * t))
    return s * np.clip((t[-1] - t) * 22, 0, 1)


def render(name, args, output, ffmpeg):
    bpm, meter, key, lead, support, style, changes, a, b = args
    rng = np.random.default_rng(787 + sum(map(ord, name)))
    beat = 60 / bpm
    bars = 24
    frames = round(RATE * beat * bars * meter)
    mix = np.zeros((frames, 2), np.float32)
    cache = {}
    count = 0

    def note(offset, pitch, beats, gain, kind, pan):
        nonlocal count
        param = (kind, pitch + key, beats * beat)
        if param not in cache:
            cache[param] = instrument(*param, rng)
        sound = cache[param]
        start = round(((bar * meter + offset) * beat + rng.uniform(-.012, .012)) * RATE) % frames
        angle = (pan + 1) * np.pi / 4
        stereo = (sound * gain * rng.uniform(.91, 1.03))[:, None] * np.array([np.cos(angle), np.sin(angle)])
        n = min(len(sound), frames - start)
        mix[start:start + n] += stereo[:n]
        if n < len(sound):
            mix[:len(sound) - n] += stereo[n:]
        count += 1

    for bar, phrase in enumerate((a + '|' + b + '|' + a).split('|')):
        section, local = divmod(bar, 8)
        bass, low, third, fifth, high = CHORDS[changes.split()[local]]
        dynamics = [1, .92, 1.05][section] * (.8 if local == 7 else 1)
        lively = style in ('backbeat', 'sync', 'skip')
        note(0, bass, meter * .83, .24, 'bass', -.04)
        if lively:
            note(2.5, bass + (7 if local % 2 else 12), .8, .13, 'bass', .03)
        if style == 'waltz':
            for beat_index in [1, 2]:
                for j, pitch in enumerate([low, third, fifth]):
                    note(beat_index + .018 * j, pitch, .84, .087 if beat_index == 1 else .069, 'nylon', -.3)
        elif style == 'backbeat':
            for off in [0, 1.77, 3.52]:
                for j, pitch in enumerate([low, third, fifth]):
                    note(off + .015 * j, pitch, .96, .078, 'steel', -.36)
        else:
            for j, pitch in enumerate([low, third, fifth, high, fifth, third]):
                off = [0, .5, 1, 1.5, 2.5, 3.5][j]
                if style == 'still' and j in (3, 4) or section == 1 and j == 4:
                    continue
                note(off, pitch, 1.45, [.11, .087, .088, .069, .079, .067][j],
                     'nylon' if lead == 'felt' else 'felt', -.31 + j * .058)
        for off, pitch, length in melody(phrase, meter):
            note(off, pitch, length * .94, dynamics * (.18 if lead == 'flute' else .235), lead, .08)
        if section != 1 and local != 7:
            for j, pitch in enumerate([third, fifth]):
                note(.16 + j * .024, pitch, meter - .38, .047, 'bow', [-.62, .58][j])
        if local % 2 or section == 2:
            for j, pitch in enumerate([fifth, high] if meter == 4 else [third, fifth]):
                note(meter - 1.75 + j * .75, pitch + (12 if support in ('glass', 'mallet') else 0),
                     1.1, .081 if section == 2 else .066, support, .37)
        if lively and bar >= 4 and local != 7:
            for off in [0, 2.5]:
                note(off, 36, .3, .068, 'kick', 0)
            for off in [1, 3]:
                note(off, 48, .2, .033, 'rim', -.26)
            for off in [.5, 1.5, 2.5, 3.5]:
                note(off, 60, .2, .014, 'brush', .43)

    # Reflection taps and a diffuse late field wrap over the bar line too.
    dry = mix.copy()
    for delay, gain in [(37, .11), (71, .095), (127, .066), (193, .044)]:
        mix += gain * np.roll(dry[:, ::-1], round(delay * RATE / 1000), axis=0)
    for j in range(19):
        delay = (.16 + .052 * j + rng.uniform(-.019, .019)) * RATE
        mix += (.042 * np.exp(-j / 7)) * np.roll(dry[:, ::-1 if j % 2 else 1], round(delay), axis=0)
    mix -= mix.mean(axis=0)
    mix *= min(.61 / np.max(np.abs(mix)), .065 / np.sqrt(np.mean(mix ** 2)))
    path = output / ('heart-' + name + '.mp3')
    subprocess.run([ffmpeg, '-v', 'error', '-y', '-f', 'f32le', '-ar', str(RATE), '-ac', '2', '-i', '-',
                    '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', '128k', '-write_xing', '1', str(path)],
                   input=mix.astype('<f4').tobytes(), check=True)
    pcm = subprocess.check_output([ffmpeg, '-v', 'error', '-i', str(path), '-f', 'f32le', '-'])
    decoded = np.frombuffer(pcm, '<f4').reshape(-1, 2)
    peak = float(np.max(np.abs(decoded)))
    seam = float(np.max(np.abs(decoded[-1] - decoded[0])))
    if len(decoded) != frames or peak > .8 or seam > .035:
        raise ValueError((name, len(decoded), frames, peak, seam))
    return dict(id=path.stem, sha256=hashlib.sha256(path.read_bytes()).hexdigest(), bpm=bpm, meter=meter,
                seconds=frames / RATE, bars=bars, notes=count, bytes=path.stat().st_size, decodedPeak=peak,
                rmsDbFS=float(20 * np.log10(np.sqrt(np.mean(decoded ** 2)))), decodedSeamJump=seam)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--ffmpeg', default='ffmpeg')
    args = parser.parse_args()
    directory = Path(__file__).parent
    for spec in SCORES.values():
        for part in spec[-2:]:
            for bar_text in part.split('|'):
                list(melody(bar_text, spec[1]))
    rows = []
    for player, song in SCORES.items():
        row = render(player, song, directory, args.ffmpeg)
        print(row, flush=True)
        rows.append(row)
    (directory / 'heart-manifest.json').write_text(json.dumps(rows, indent=2) + '\n', encoding='utf-8', newline='\n')
