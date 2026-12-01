"""Build the Time Script font with FontTools and its WOFF2 support."""

from math import hypot
from pathlib import Path

from fontTools.feaLib.builder import addOpenTypeFeaturesFromString
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.ttGlyphPen import TTGlyphPen

KAPPA = 0.55228475
STROKE = 36


def polygon(pen, points):
    pen.moveTo(points[0])
    for point in points[1:]:
        pen.lineTo(point)
    pen.closePath()


def oval(pen, x, y, rx, ry, reverse=False):
    dy = ry * (-1 if reverse else 1)
    kx, ky = KAPPA * rx, KAPPA * dy
    pen.moveTo((x + rx, y))
    pen.curveTo((x + rx, y + ky), (x + kx, y + dy), (x, y + dy))
    pen.curveTo((x - kx, y + dy), (x - rx, y + ky), (x - rx, y))
    pen.curveTo((x - rx, y - ky), (x - kx, y - dy), (x, y - dy))
    pen.curveTo((x + kx, y - dy), (x + rx, y - ky), (x + rx, y))
    pen.closePath()


def ring(pen, x=340, y=400, rx=157, ry=157):
    half = STROKE / 2
    oval(pen, x, y, rx + half, ry + half)
    oval(pen, x, y, rx - half, ry - half, reverse=True)


def line(pen, *points):
    radius = STROKE / 2
    for (x1, y1), (x2, y2) in zip(points, points[1:]):
        distance = hypot(x2 - x1, y2 - y1)
        dx, dy = radius * (y2 - y1) / distance, radius * (x1 - x2) / distance
        polygon(pen, [(x1 + dx, y1 + dy), (x2 + dx, y2 + dy), (x2 - dx, y2 - dy), (x1 - dx, y1 - dy)])
    for x, y in points:
        oval(pen, x, y, radius, radius)


def dot(pen, x, y):
    oval(pen, x, y, 31, 31)


def box(pen):
    line(pen, (191, 251), (489, 251), (489, 549), (191, 549), (191, 251))


def diamond(pen):
    line(pen, (340, 586), (526, 400), (340, 214), (154, 400), (340, 586))


def triangle(pen, up=True):
    tip, base = (580, 252) if up else (220, 548)
    line(pen, (340, tip), (522, base), (158, base), (340, tip))


def arc(pen, turn=0):
    from math import cos, radians, sin

    points = []
    for angle in range(25, 326, 10):
        theta = radians(angle + turn)
        points.append((340 + 156 * cos(theta), 400 + 156 * sin(theta)))
    line(pen, *points)


def stroke(*points):
    return lambda pen: line(pen, *points)


def point(x, y):
    return lambda pen: dot(pen, x, y)


letter_shapes = {
    'a': [ring, point(340, 400)],
    'b': [box, stroke((340, 178), (340, 622))],
    'c': [lambda p: arc(p, 0), point(552, 400)],
    'd': [diamond, stroke((214, 400), (466, 400))],
    'e': [ring, stroke((125, 400), (555, 400))],
    'f': [triangle, stroke((340, 465), (340, 215))],
    'g': [lambda p: arc(p, 90), stroke((340, 399), (340, 612))],
    'h': [box, stroke((125, 400), (555, 400))],
    'i': [lambda p: ring(p, 340, 420, 77, 77), point(340, 232)],
    'j': [lambda p: arc(p, 180), stroke((315, 400), (130, 400))],
    'k': [triangle, point(340, 366), stroke((522, 252), (572, 202))],
    'l': [box, point(340, 400)],
    'm': [lambda p: triangle(p, False), stroke((125, 548), (555, 548)), point(340, 391)],
    'n': [diamond, point(340, 400)],
    'o': [ring, stroke((450, 510), (534, 594))],
    'p': [box, stroke((489, 549), (555, 615)), point(340, 400)],
    'q': [lambda p: ring(p, 340, 400, 110, 175), stroke((362, 338), (526, 181))],
    'r': [ring, stroke((340, 590), (340, 220)), stroke((450, 290), (527, 213))],
    's': [lambda p: arc(p, -45), point(484, 259), point(564, 259)],
    't': [triangle, stroke((126, 400), (554, 400))],
    'u': [ring, stroke((340, 400), (340, 620))],
    'v': [lambda p: triangle(p, False), stroke((340, 470), (340, 180))],
    'w': [stroke((144, 511), (246, 275), (340, 440), (434, 275), (536, 511)), point(340, 558)],
    'x': [diamond, stroke((340, 214), (340, 586)), point(340, 400)],
    'y': [lambda p: arc(p, 90), stroke((340, 400), (340, 188))],
    'z': [stroke((160, 550), (506, 550), (175, 250), (520, 250)), point(340, 237)],
}


def make_glyph(shapes):
    pen = TTGlyphPen(None)
    quadratic = Cu2QuPen(pen, max_err=1, reverse_direction=True)
    for shape in shapes:
        shape(quadratic)
    return pen.glyph()


def numeral_shapes(value):
    if value == 0:
        return [stroke((315, 527), (444, 400), (315, 273), (186, 400), (315, 527))]
    shapes = [stroke((120, 330), (510, 330))]
    if value >= 5:
        shapes.append(stroke((120, 225), (510, 225)))
    count = value % 5
    for i in range(count):
        x = 315 + (2 * i - count + 1) * 46
        shapes.append(stroke((x, 330), (x, 540)))
    return shapes


def main():
    glyphs = {'.notdef': make_glyph([])}
    widths = {'.notdef': (640, 0)}
    codepoints = {}
    for i, (letter, shapes) in enumerate(letter_shapes.items()):
        glyphs[letter] = make_glyph(shapes)
        widths[letter] = (650, 0)
        codepoints[0xE000 + i] = letter
    for i, word in enumerate(('past', 'present', 'future')):
        shapes = [lambda pen: ring(pen, 258, 400, 145, 145), stroke((258, 399), (258, 620))]
        shapes.extend(point(495 + 95 * j, 400) for j in range(i + 1))
        glyphs[word] = make_glyph(shapes)
        widths[word] = (592 + 95 * i, 0)
        codepoints[0xE020 + i] = word

    glyphs['repeat'] = make_glyph([stroke((75, 540), (121, 606), (134, 656))])
    widths['repeat'] = (215, 0)
    codepoints[0xE023] = 'repeat'
    for value in range(10):
        name = f'digit{value}'
        glyphs[name] = make_glyph(numeral_shapes(value))
        widths[name] = (630, 0)
        codepoints[0xE030 + value] = name

    builder = FontBuilder(1000, isTTF=True)
    builder.setupGlyphOrder(list(glyphs))
    builder.setupCharacterMap(codepoints)
    builder.setupGlyf(glyphs, calcGlyphBounds=True)
    for name in glyphs:
        if name != '.notdef':
            widths[name] = (widths[name][0], glyphs[name].xMin)
    builder.setupHorizontalMetrics(widths)
    builder.setupHorizontalHeader(ascent=800, descent=-200)
    builder.setupNameTable({
        'familyName': 'Time Script',
        'styleName': 'Regular',
        'uniqueFontIdentifier': 'TimeScript-Regular-1.2',
        'fullName': 'Time Script Regular',
        'psName': 'TimeScript-Regular',
        'version': 'Version 1.2',
    })
    builder.setupOS2(sTypoAscender=800, sTypoDescender=-200, usWinAscent=800, usWinDescent=200)
    builder.setupPost()
    # Opt-in placement for text fields, whose caret follows the line metrics.
    script_glyphs = ' '.join(codepoints.values())
    addOpenTypeFeaturesFromString(builder.font, f"""
        languagesystem DFLT dflt;
        languagesystem latn dflt;
        @TimeScript = [{script_glyphs}];
        feature ss01 {{
            pos @TimeScript <0 -125 0 0>;
        }} ss01;
    """)
    builder.font.flavor = 'woff2'
    builder.save(Path(__file__).resolve().parents[1] / 'public/fonts/time-script.woff2')


if __name__ == '__main__':
    main()
