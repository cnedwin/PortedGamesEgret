"""Build the table's Traditional Chinese subset from a pinned OFL distribution."""
from hashlib import sha256
from pathlib import Path
from shutil import copyfile
from sys import argv

from fontTools.subset import Options, Subsetter
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont


def pinned(path, digest):
    source = Path(path)
    if sha256(source.read_bytes()).hexdigest() != digest:
        raise SystemExit(f"Wrong upstream bytes: {source.name}")
    return source


if len(argv) != 3:
    raise SystemExit("Usage: python tools/table-font.py <NotoSansTC[wght].ttf> <OFL.txt>")

root = Path(__file__).resolve().parents[1]
source = pinned(argv[1], "864727d210d54f2537bbe23b3a839436c3992af72de9322af5270897246bd44f")
license_file = pinned(argv[2], "1c05c68c34f9708415aada51f17e1b0092d2cea709bf4a94cd38114f9e73d7d9")
font = TTFont(source, recalcTimestamp=False)
palette = {
    ord(c) for line in (root / "src" / "i18n.mjs").read_text(encoding="utf-8-sig").splitlines()
    if not line.lstrip().startswith("//")
    for c in line
    if 0x3000 <= ord(c) <= 0x9FFF or 0xFF00 <= ord(c) <= 0xFFEF
}
absent = palette - font.getBestCmap().keys()
if absent:
    raise SystemExit(f"Source characters missing: {sorted(map(chr, absent))}")

# A distinct family avoids a collision with the installed full font.
for record in list(font["name"].names):
    if record.nameID in (1, 3, 4, 6, 16, 25):
        record.string = "IslandTC".encode(record.getEncoding())
opt = Options()
opt.name_IDs = list(range(26))
reduce_font = Subsetter(options=opt)
reduce_font.populate(unicodes=palette)
reduce_font.subset(font)
instantiateVariableFont(font, {"wght": (400, 400, 700)}, inplace=True)
font.flavor = "woff2"
out = root / "assets" / "fonts"
out.mkdir(exist_ok=True)
file = out / "island-tc.woff2"
font.save(file)
copyfile(license_file, out / "OFL.txt")
if palette - TTFont(file).getBestCmap().keys():
    raise SystemExit("The saved font lacks required characters.")
print(f"{len(palette)} codepoints, {file.stat().st_size} bytes")
