"""Small animated cast, hand props and transitions."""

from ink import *
from sets import leaf

red = "dc3b45"
gold = "ffbf36"
aqua = "2babad"
inked = "642c38"
milk = "fff0c1"


def prop(c, what, x, y, size, angle=0, color=red, t=0, k=0):
    if size < 0.005:
        return
    apply(c, x, y, angle, size)
    if what == "star":
        glow(c, 0, 0, 71, "ffb82d", 0.63)
        star(c, 0, 0, 44, "bb4c14")
        star(c, 0, -4, 42, "ffd456")
        star(c, -3, -8, 28, "ffe597")
        twinkle(c, 15, -15, 9)
    elif what == "berry":
        curve(c, [(0, -17), (-2, -48, 24, -62)], "66343d", 5)
        leaf(c, 7, -39, 1.4, 40, "5c873d")
        dot(c, 0, 0, 31, radial(-11, -16, 48, "ffa579", red, "9e1f3f"))
        oval(c, -13, -14, 8, 4, "ffdcaa")
    elif what == "cake":
        plate(c, 0, 0, 111, "ffdf93")
        box(c, -89, -83, 178, 83, 15, grad(0, -91, 0, -3, "e28a41", "fbc773", "984333"), inked)
        box(c, -89, -38, 178, 13, 4, "ffdab2")
        box(c, -92, -86, 184, 21, 8, "fff2cd", inked)
        for i in range(11):
            oval(c, -82 + i * 16.4, -71, 10, 9 + 10 * (i % 2), "fff4cc")
        for k0 in (-1, 1):
            for j in range(3):
                prop(c, "berry", k0 * (47 + 15 * j), -94, 0.34, k0 * 18)
        heart(c, 0, -39, 20, red)
    elif what == "balloon":
        oval(
            c,
            0,
            -4,
            43,
            53,
            radial(-14, -28, 78, mix(color, "fffab6", 0.84), color, mix(color, "4d1831", 0.4)),
            inked,
        )
        oval(c, -18, -28, 7, 15, alpha("ffffff", 0.6))
        star(c, 6, 2, 17, "fff9d4")
        shape(c, [(0, 45), (-8, 57), (8, 57)], color)
    elif what == "parcel":
        box(c, -66, -45, 132, 97, 7, grad(-60, -45, 65, 55, mix(color, "fff7cc", 0.4), color), inked)
        box(c, -11, -44, 22, 96, 2, "ffeabc")
        for i in range(9):
            dot(c, (-49, 30, 50)[i % 3], -23 + 29 * (i // 3), 4, "fbd679")
        if k < 0.995:
            apply(c, 10 + 96 * k, -44 - 122 * sin(k * pi * 0.86), k * 74, 1 - k * 0.92)
            box(c, -83, -12, 146, 24, 5, color, inked)
            for j in (-1, 1):
                curve(c, [(-10, -15), (j * 75, -83, j * 69, 2, -10, -16)], "ffe1a0", 11)
            dot(c, -10, -15, 11, gold)
            c.restore()
    elif what == "ball":
        dot(c, 0, 0, 37, radial(-13, -17, 54, mix(color, milk, 0.75), color, mix(color, inked, 0.56)))
        curve(c, [(-30, -20), (-6, -23, 21, 8, 23, 26)], milk, 5)
        curve(c, [(-28, 21), (-23, -9, 5, -22, 25, -23)], milk, 6)
        oval(c, -13, -20, 7, 4, "fff9e2")
    elif what == "drum":
        box(c, -65, -26, 130, 62, 4, color, inked)
        for j in range(5):
            x = -63 + 25 * j
            line(c, x, -24, x + 13, 36, gold, 5)
            line(c, x + 13, 36, x + 25, -24, gold, 5)
        oval(c, 0, -26, 65, 13, "fff2ce", inked)
        curve(c, [(-64, 36), (0, 55, 64, 36)], inked, 6)
    elif what == "butterfly" or what == "bat":
        for j in (-1, 1):
            apply(c, 0, 0, 0, j * (0.12 + 0.88 * abs(sin(13 * t))), 1)
            if what == "bat":
                shape(
                    c,
                    [
                        (0, -13),
                        (13, -29, 39, -32, 58, -31),
                        (51, -30, 45, -8, 44, 0),
                        (27, -7, 25, 10, 25, 15),
                        (12, 3, 3, 18),
                    ],
                    "382151",
                )
            else:
                shape(
                    c,
                    [
                        (2, 7),
                        (33, 10, 60, -66, 22, -40),
                        (4, -31, 2, -11, 2, 0),
                        (32, -22, 58, 17, 24, 25),
                        (5, 28, 1, 9, 2, 7),
                    ],
                    grad(0, -41, 0, 27, "fff7a9", color, "99433c"),
                    "422240",
                    3,
                )
                oval(c, 23, -18, 6, 10, "fff394")
                dot(c, 22, 12, 4, "eeeaff")
            c.restore()
        if what == "bat":
            oval(c, 0, -1, 20, 23, "442353")
            for j in (-1, 1):
                shape(c, [(j * 6, -18), (j * 21, -33), (j * 19, 0)], "442353")
                dot(c, 8 * j, -6, 4, "ffca5f")
            curve(c, [(-4, 3), (0, 8, 5, 3)], milk, 1.6)
        else:
            oval(c, 0, -4, 4, 18, "482642")
    elif what == "heart":
        heart(c, 0, 0, 33, color)
    elif what == "duck":
        for j in (-1, 1):
            oval(c, j * 12, 25 + 5 * sin(12 * t) * j, 12, 6, "e57926")
        shape(
            c,
            [
                (-37, 3),
                (-53, -28),
                (-28, -14, -18, -22, 8, -19),
                (55, -17, 43, 29, 5, 29),
                (-16, 29, -31, 21, -37, 3),
            ],
            grad(0, -20, 0, 29, "fff3ac", color),
            inked,
            1.9,
        )
        oval(c, -7, 1, 21, 13, "fff5be")
        dot(c, 19, -25, 25, color)
        dot(c, 28, -30, 5, "341835")
        dot(c, 29, -32, 1.5, "ffffff")
        oval(c, 46, -18, 12, 6, "e86b22")
    elif what == "hedge":
        star(c, 0, 0, 44, "873b35", 18, 0, 0.82)
        oval(c, 0, 11, 35, 26, "ffce93")
        for j in (-1, 1):
            dot(c, 15 * j, 4, 4, "301229")
            oval(c, 17 * j, 30, 9, 6, "ba6948")
        dot(c, 0, 12, 6, "5a1c37")
        curve(c, [(-6, 18), (0, 26, 8, 18)], "8f4730", 2)
    elif what == "shell":
        shape(
            c,
            [(0, 27), (-47, -1, -42, -37, 1, -37), (45, -35, 51, -1, 0, 27)],
            grad(0, -30, 0, 30, "ffceb2", "ee7360", "f8b052"),
            "914046",
        )
        for j in range(7):
            line(c, 0, 23, 31 * sin(j * 0.44 - 1.32), -12 - 20 * cos(j * 0.44 - 1.32), "fff2ba", 2)
    elif what == "boot":
        box(c, -36, -35, 55, 64, 6, color, inked)
        box(c, -36, -5, 89, 35, 13, color, inked)
        box(c, -36, 22, 90, 10, 3, "443446")
        box(c, -41, -43, 64, 16, 6, milk)
        heart(c, -6, -13, 9, milk)
    elif what == "paw":
        for j in range(4):
            a = (j - 1.5) * 0.81
            oval(c, 29 * sin(a), -30 * cos(a), 7, 10, color)
        oval(c, 0, 10, 19, 15, color)
    elif what == "key":
        dot(c, 0, 0, 22, "f5a835")
        dot(c, 0, 0, 17, "ffda56")
        heart(c, 0, 0, 10, red)
        line(c, 0, 19, 0, 65, "ffc44a", 12)
        for j in (44, 61):
            line(c, 0, j, 16, j, "ffce4a", 8)
    elif what == "kite":
        shape(c, [(0, -53), (45, -9), (0, 59), (-45, -9)], color, inked)
        shape(c, [(0, 59), (45, -9), (0, -9), (0, -53), (-45, -9), (0, -9)], "ffe899")
        line(c, 0, -53, 0, 59, milk, 2)
        line(c, -45, -9, 45, -9, milk, 2)
        for j in range(4):
            x = 13 * sin(t * 5 + j)
            y = 67 + 17 * j
            line(c, 0 if j == 0 else 13 * sin(t * 5 + j - 1), y - 17, x, y, inked, 2)
            shape(c, [(x - 10, y - 7), (x + 10, y + 7), (x + 10, y - 7), (x - 10, y + 7)], color)
    elif what == "envelope":
        box(c, -54, -38, 108, 76, 5, milk, "a65335", 2)
        shape(c, [(-53, -35), (0, 9 - 89 * k), (53, -35)], "fff6dd", "eaa666")
        heart(c, 0, 6 - 88 * k, 12, red)
        for j in (-1, 1):
            flower(c, 44 * j, 26, 10, "f68c3a")
    elif what == "pumpkin":
        curve(c, [(0, -33), (1, -69, 15, -69)], "586335", 13)
        for j in (-2, 2, -1, 1, 0):
            rx = 31 - abs(j) * 2
            oval(
                c,
                21 * j,
                0,
                rx,
                53 - 4 * abs(j),
                grad(-21 + 21 * j, -15, 21 * j + 24, 26, "ffb535", "f07019", "bb3821"),
                "b74e22",
                1.42,
            )
        if k >= 0:
            light = mix("4e2130", "fff698", k)
            glow(c, 0, 0, 104, gold, k * 0.7)
            for j in (-1, 1):
                shape(c, [(j * 9, 0), (j * 39, 0), (j * 26, -24)], light)
            shape(c, [(-39, 9), (-18, 21, 19, 22, 39, 9), (20, 44, -14, 45, -39, 9)], light)
    elif what == "ghost":
        shape(
            c,
            [
                (-49, 42),
                (-42, -12, -54, -72, 1, -69),
                (58, -69, 31, 7, 56, 41),
                (22, 25, 30, 55, 9, 43),
                (-16, 29, -26, 63, -49, 42),
            ],
            grad(0, -56, 0, 51, "fffde8", "c7ccf1"),
            "553758",
        )
        for j in (-1, 1):
            oval(c, 18 * j, -28, 6, 11, "564062")
        oval(c, 0, -9, 6, 9, "695067")
    elif what == "hat":
        oval(c, 0, 19, 72, 15, "392341")
        shape(
            c,
            [(-47, 16), (-14, -97, 10, -105, 58, -55), (24, -59, 23, -41, 45, 15)],
            grad(0, -83, -20, 22, "7d658e", "452856", "221636"),
        )
        line(c, -39, -4, 35, -4, "ed6f26", 15)
        star(c, 5, -25, 14, gold)
    elif what == "rocket":
        for j in (-1, 1):
            shape(c, [(0, 14), (49 * j, 62), (39 * j, -22), (0, -7)], red)
        shape(
            c,
            [(0, -86), (-43, -53, -32, 29, -22, 48), (20, 48), (38, 24, 42, -58, 0, -86)],
            grad(-34, 0, 30, 0, "d9b3b2", "fff7d6", "e7b79d"),
            inked,
        )
        shape(c, [(-23, -51), (0, -90), (22, -51)], red)
        dot(c, 0, -12, 22, "834634")
        dot(c, 0, -12, 16, "398995")
        dot(c, -5, -19, 6, milk)
        box(c, -22, 34, 44, 14, 4, "a33327")
    elif what == "chest":
        box(c, -76, -27, 152, 81, 12, "9e4f27", inked, 4)
        for j in (-1, 1):
            box(c, 51 * j - 7, -22, 14, 76, 1, gold)
        apply(c, -77, -24, -k * 70)
        box(c, 0, -54, 154, 54, 21, "b5612f", inked, 4)
        box(c, 0, -20, 154, 20, 3, "ed9b34", inked, 3)
        c.restore()
        box(c, -13, -22, 26, 35, 5, "ffe079")
        dot(c, 0, -6, 6, "68313e")
    elif what == "boat":
        shape(c, [(-77, -15), (-41, 33), (47, 33), (76, -16), (0, 0)], color, inked)
        shape(c, [(-41, 7), (0, -69), (50, 7)], milk, inked, 1.6)
        shape(c, [(0, -69), (50, 7), (0, 7)], "eda856")
        line(c, 0, -74, 0, -38, inked, 2)
        shape(c, [(0, -75), (0, -101), (35, -87)], red)
    elif what == "snowball":
        dot(c, 0, 0, 41, radial(-14, -19, 61, "fffffb", "ffeeda", "b0d4eb"))
    elif what == "carrot":
        shape(c, [(0, -12), (-50, 2), (0, 12)], "ee7621")
    elif what == "bloom":
        for j in (-1, 1):
            leaf(c, j * 8, 29, 1.66, j * 52, "3b8656")
        flower(c, 0, 0, 36, color)
    c.restore()


def burst(c, t, x, y, s=1, kind="star", color="ffe188"):
    if t <= 0 or t > 3.0:
        return
    p = t / 3
    for j in range(20):
        a = 2.4 * j
        d = (85 + 22 * (j % 6)) * s * (1 - (1 - p) ** 3)
        X = x + cos(a) * d
        Y = y + sin(a) * d - 81 * p + 220 * p * p
        size = (1 - p) * s * (6 + 5 * abs(sin(j)))
        if kind == "confetti":
            apply(c, X, Y, 460 * p + j * 45)
            box(c, -size / 2, -size, size, 1.6 * size, 1, (gold, aqua, red, "ffd48f")[j % 4])
            c.restore()
        elif kind == "heart":
            heart(c, X, Y, size, color)
        else:
            twinkle(c, X, Y, size)


def blossom(c, t, x, y, k, col1):
    if k <= 0:
        return
    curve(c, [(x, y), (x - 22, y - k * 74, x + 8 * sin(3 * t), y - k * 135)], "456327", 6)
    for j in (-1, 1):
        leaf(c, x - 6, y - k * (69 + j * 16), k * 2.34, j * 56, "74a43c")
    prop(c, "bloom", x + 8 * sin(3 * t), y - 135 * k, k, 8 * cos(t * 2), col1)


def plate(c, x, y, r, color):
    oval(c, x, y, r, r * 0.18, inked)
    oval(c, x, y - 4, r, r * 0.17, color)
