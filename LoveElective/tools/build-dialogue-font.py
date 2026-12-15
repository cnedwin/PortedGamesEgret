from pathlib import Path
from shutil import copyfile
import sys

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

if len(sys.argv) != 3:
    raise SystemExit('Usage: python tools/build-dialogue-font.py <upstream-font.ttf> <upstream-OFL.txt>')

root = Path(__file__).resolve().parent.parent
source = [root / 'index.html']
source.extend(path for path in sorted((root / 'src').rglob('*.mjs')) if path.name != 'read-aliases.mjs')
text = ''.join(path.read_text(encoding='utf-8-sig') for path in source)
requested = {ord(char) for char in text if ord(char) >= 32}
requested.update(range(32, 127))

font = TTFont(Path(sys.argv[1]))
coverage = set(font.getBestCmap())
missing_han = sorted(code for code in requested - coverage if 0x4E00 <= code <= 0x9FFF)
if missing_han:
    print(f'{len(missing_han)} source ideographs outside upstream TC coverage; browser fallback retained')
names = {1: 'Love Campus TC', 2: 'Regular', 3: 'Love Campus TC Regular', 4: 'Love Campus TC',
    6: 'LoveCampusTC-Regular', 16: 'Love Campus TC', 17: 'Regular', 25: 'LoveCampusTC'}
for entry in tuple(font['name'].names):
    if entry.nameID in names:
        font['name'].setName(names[entry.nameID], entry.nameID, entry.platformID, entry.platEncID, entry.langID)
options = subset.Options()
options.recalc_timestamp = False
options.name_IDs = list(range(0, 26))
subsetter = subset.Subsetter(options=options)
subsetter.populate(unicodes=requested & coverage)
subsetter.subset(font)
# Subset before trimming the variation axis. Constant glyphs otherwise lose
# their empty gvar records before the subsetter has finished traversing them.
instantiateVariableFont(font, {'wght': (400, 500, 800)}, inplace=True)
font.flavor = 'woff2'
out = root / 'assets' / 'fonts'
out.mkdir(exist_ok=True)
output = out / 'love-campus-tc.woff2'
font.save(output, reorderTables=True)
copyfile(Path(sys.argv[2]), out / 'OFL-NotoSansTC.txt')
saved = set(TTFont(output).getBestCmap())
if not requested & coverage <= saved:
    raise SystemExit('Source glyph coverage was not preserved')
print(f'{output}: {len(saved)} characters, {output.stat().st_size} bytes')
