"""Cuts the two fonts down to the characters the game can show, so they are small enough to keep on a phone.

    pip install fonttools brotli
    python3 deploy/fonts.py <folder with the full fonts>

The full fonts come from https://github.com/google/fonts (ofl/delagothicone and ofl/mplusrounded1c).
Run it again when a kanji is added that the game has not used before. test/offline.js says when that is.
"""
import pathlib
import sys

from fontTools import subset
from fontTools.ttLib import TTFont

SITE = pathlib.Path(__file__).resolve().parent.parent / 'site'
FONTS = ['DelaGothicOne-Regular', 'MPLUSRounded1c-Bold', 'MPLUSRounded1c-ExtraBold']

# all of Latin, punctuation and kana, so that new words rarely need this script again
KEEP = [*range(0x20, 0x7F), *range(0xA0, 0x180), *range(0x2010, 0x2040), 0x2190, 0x2191, 0x2192, 0x2193, 0x2212,
        *range(0x3000, 0x3100), *range(0xFF01, 0xFF60)]


def used():
    text = set()
    for f in [SITE / 'index.html', *SITE.glob('*.js'), *SITE.glob('data/*.js')]:
        text |= set(f.read_text('utf-8'))
    return {ord(c) for c in text}


def main():
    source, chars = pathlib.Path(sys.argv[1]), set(KEEP) | used()
    for name in FONTS:
        font = TTFont(source / f'{name}.ttf')
        options = subset.Options(flavor='woff2', layout_features=['kern', 'palt', 'liga', 'calt', 'ccmp', 'locl', 'mark', 'mkmk'], hinting=False)
        cut = subset.Subsetter(options)
        cut.populate(unicodes=chars)
        cut.subset(font)
        font.flavor = 'woff2'
        out = SITE / 'fonts' / f'{name}.woff2'
        font.save(out)
        print(f'{out.name}: {out.stat().st_size // 1024} KB')


main()
