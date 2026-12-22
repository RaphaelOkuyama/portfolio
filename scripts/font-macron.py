"""Acrescenta às fontes latinas do site as vogais com mácron (ā ē ī ō ū), que nem a Shippori Mincho
nem a Zen Kaku Gothic New trazem: sem elas, "chō" e "kōri" saíam com o "ō" de outra fonte, mais
pesado. O glifo é composto com a vogal e o mácron (U+00AF) da própria fonte, na altura do acento
circunflexo dela. Roda depois de subset-font.mjs (npm run font); precisa de fonttools e brotli."""
import glob
import os

from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont

FONTS = os.path.join(os.path.dirname(__file__), '..', 'src', 'fonts')
# vogal com mácron: (base sem pingo, a mesma vogal com circunflexo)
VOWELS = {'ā': 'aâ', 'ē': 'eê', 'ī': 'ıî', 'ō': 'oô', 'ū': 'uû', 'Ā': 'AÂ', 'Ē': 'EÊ', 'Ī': 'IÎ', 'Ō': 'OÔ', 'Ū': 'UÛ'}


def bounds(glyphs, name):
    pen = BoundsPen(glyphs)
    glyphs[name].draw(pen)
    return pen.bounds


files = [f for f in glob.glob(os.path.join(FONTS, '*.woff2')) if '-jp-' not in f and '-season-' not in f]
for path in files:
    font = TTFont(path)
    cmap = font.getBestCmap()
    glyphs = font.getGlyphSet()
    macron = cmap[0xAF]
    mx0, my0, mx1, my1 = bounds(glyphs, macron)
    added = []
    for char, (base_char, hat_char) in VOWELS.items():
        if ord(char) in cmap or ord(base_char) not in cmap or ord(hat_char) not in cmap:
            continue
        base, hat = cmap[ord(base_char)], cmap[ord(hat_char)]
        x0, _, x1, base_top = bounds(glyphs, base)
        hat_top = bounds(glyphs, hat)[3]
        # No meio do espaço que o circunflexo ocupa, centrado na vogal e nunca mais largo que ela
        scale = min(1, (x1 - x0) * 0.86 / (mx1 - mx0))
        dy = (base_top + hat_top) / 2 - (my0 + my1) / 2
        dx = (x0 + x1) / 2 - (mx0 + mx1) / 2 * scale
        pen = TTGlyphPen(glyphs)
        pen.addComponent(base, (1, 0, 0, 1, 0, 0))
        pen.addComponent(macron, (scale, 0, 0, 1, round(dx), round(dy)))
        name = f'uni{ord(char):04X}'
        font['glyf'][name] = pen.glyph()
        font['hmtx'][name] = font['hmtx'][base]
        if 'vmtx' in font:
            font['vmtx'][name] = font['vmtx'][base]
        for table in font['cmap'].tables:
            if table.isUnicode():
                table.cmap[ord(char)] = name
        added.append(char)
    if added:
        font.flavor = 'woff2'
        font.save(path)
    print(f'{os.path.basename(path)}: +{len(added)}, {os.path.getsize(path) / 1024:.1f} KB')
