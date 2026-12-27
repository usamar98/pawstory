from actors import Actor
from props import *
from sets import paint, floaters, SETS

# Entries are unique to a pet even when the two films share the same set.
DOGS = "icing sky-mail parcel band moon-lights north-star sunflower shells door pass blanket brass pond post kite bouquet pumpkin costume bats trail launch chest boat snow".split()
CATS = "cherry flight yarn rhythm glow constellation rose sea-glass shoes goal basket jingle reed valentine rescue posy grins disguise midnight beacon comet pearl harbor frost".split()


def film_id(i, cat):
    return ("kit-" if cat else "pup-") + (CATS if cat else DOGS)[i]


def tween(t, *keys):
    u = seg(t, *[(a, b) for a, b, y in keys])
    v = seg(t, *[(a, y) for a, b, y in keys])
    return u, v


def mirror(c, index):
    return index in (2, 5, 7, 8, 9, 11, 13, 15, 17, 18, 20, 22) if c else index in (3, 12, 16)


class Scene:
    def __init__(self, c, t, i, cat):
        self.t = t
        self.i = i
        self.cat = cat
        self.c = c
        self.a = Actor(
            "cat" if cat else "dog", ((i * 5 + i // 4 + int(cat) * 2) % 6), t, 185, 716, 0.94 if cat else 1
        )
        self.a.look = 0.73
        self.a.smile = 0.29 + 0.086 * cos(t * 3.3)
        self.a.tilt = 3.6 * sin(t * 1.56) + 2 * cos(t * 2)
        self.a.wag = 0.62 + 0.29 * cos(t * 1.4)
        self.over = []

    def walk(self, *keys):
        a = self.a
        t = self.t
        a.x = seg(t, *keys)
        dx = seg(t + 0.11, *keys) - seg(t - 0.11, *keys)
        a.gait = sat(abs(dx) / 11)
        a.travel = 1.31 * a.x + 9 * sin(t * 3.9) + 23 * t

    def paw(self, x, y, k):
        a = self.a
        if k > 0:
            a.paw = (lerp(a.x + 75 * a.scale, x, k), lerp(a.y - 16 * a.scale - a.jump, y, k))

    def watch(self, x, y):
        a = self.a
        a.look = max(-0.67, min(0.92, (x - a.x - 37) / 122))
        a.glance = max(-1, min(1, (y - 488) / 130))
        a.lift = sat((434 - y) * 0.008)
        a.tilt += 15 * a.glance

    def carried(self, what, x, y, size, pick, end, land, ang=0, hue=red):
        t = self.t

        def draw(c):
            mx, my = self.a.mouth
            if t < pick:
                xx, yy = x, y
            elif t < end:
                xx, yy = mx, my + size * 29
            else:
                p = ease(end, end + 0.68, t)
                xx, yy = lerp(mx, land[0], p), lerp(my + size * 29, land[1], p)
            prop(c, what, xx, yy, size, ang + sin(4 * t) * 7, hue, t)

        self.over.append(draw)

    def front(self, *args):
        self.over.append(lambda c: prop(c, *args))

    def finish(self):
        self.a.pose()
        self.a.draw(self.c)
        for fn in self.over:
            fn(self.c)


def party(s):
    i = s.i
    t = s.t
    a = s.a
    cat = s.cat
    c = s.c
    sw = 1 if cat else -1
    if i == 0:
        # The last topping bounces twice. A paw flick sends it up onto the cake.
        prop(c, "cake", 419, 704, 1.04)
        s.walk((0, 138), (3, 179), (6, 122), (10, 192), (14, 160), (17, 196), (21, 168), (27, 219))
        x, y = tween(
            t,
            (0, 421, 272),
            (2.43, 253, 661),
            (3.21, 282, 524),
            (4.11, 315, 667),
            (5.36, 294, 637),
            (6, 289, 678),
            (9, 289, 678),
            (11.44, 366, 614),
            (14, 296, 684),
            (16.3, 299, 676),
            (17.8, 310, 612),
            (19.41, 369, 386),
            (21.58, 419, 580),
            (22, 419, 554),
            (22.32, 419, 579),
        )
        a.dip = 0.58 * hit(t, 5, 7.2, 9.1) + 0.53 * hit(t, 12, 14.6, 16.6)
        a.jump = (85 if cat else 44) * hit(t, 17, 18.25, 19.42) + 41 * hit(t, 23.3, 24, 24.6)
        s.paw(
            min(x - 19, a.x + 149),
            max(514, y - 9),
            hold(t, 7.73, 9, 10.5, 11.4) + hold(t, 15.38, 16.48, 18.36, 19.22),
        )
        s.watch(x, y)
        a.surprise = hit(t, 1.2, 2.4, 5.2) + hit(t, 18, 20, 22)
        s.front("berry" if cat else "star", x, y, 0.88, (120 * sin(0.7 * t)) * (1 - ease(18, 21, t)))
        burst(c, t - 21.56, 410, 538, 1.2, "confetti")
        if t > 22:
            for j in range(8):
                twinkle(c, 416 + 71 * sin(j * 2.4), 557 + 53 * cos(j * 2.4), 6 + 5 * cos(3 * t + j))
    elif i == 1:
        # A snagged ribbon is the handle for a birthday package.
        x, y = tween(
            t,
            (0, 408, 179),
            (3, 305, 323),
            (6.8, 481, 278),
            (10.23, 361, 463),
            (14, 315, 402),
            (17, 355, 469),
            (19.54, 417, 342),
            (22, 368, 238),
            (28, 386, -91),
        )
        x += 16 * sin(2 * t)
        y += 12 * sin(3 * t)
        s.walk((0, 116), (2.86, 172), (6.5, 269), (9.66, 196), (13, 173), (16, 224), (19, 178), (23, 226))
        a.jump = (134 if cat else 101) * hit(t, 3.59, 4.57, 5.54) + 62 * hit(t, 9, 9.83, 10.63)
        k = hold(t, 7, 9.7, 18.6, 19.5)
        s.paw(a.x + 139, 549 + 42 * sin(t * 0.9), k + 0.89 * hit(t, 3.74, 4.56, 5.31))
        X = lerp(lerp(x + 31 * sin(2 * t), a.x + 139, k), 419, ease(15, 18, t))
        Y = lerp(
            lerp(y + 176, 549 + 42 * sin(t * 0.9), k),
            642 - 159 * ease(18, 21, t) - 436 * ease(21, 27, t),
            ease(15, 18, t),
        )
        curve(c, [(x, y + 40), (x - 36, y + 110, X - 7, Y - 17), (X, Y)], inked, 3)
        prop(c, "balloon", x, y, 1.21, 7 * cos(t), aqua if cat else red)
        prop(c, "parcel", 417, 665, 1, 0, "be4164" if cat else aqua, t, ease(18, 21, t))
        s.watch(x, y if t < 15 or t > 21 else Y)
        if t > 18:
            for j in range(7):
                k = ease(18.8 + j * 0.59, 24.2 + j * 0.61, t)
                if k > 0:
                    prop(
                        c,
                        "butterfly" if cat else "heart",
                        407 + 165 * k * sin(j * 3.9 + t),
                        639 - 697 * k,
                        0.58 * sat(k * 6),
                        20 * sin(t),
                        [gold, red, aqua][j % 3],
                        t + j,
                    )
        burst(c, t - 20.24, 404, 613, 0.81, "confetti")
    elif i == 2:
        # The end of a ribbon is wound around a runaway ball. Carry it back and finish the bow.
        s.walk(
            (0, 119),
            (3, 158),
            (7, 102),
            (10, 202),
            (12.7, 161),
            (15, 167),
            (19.23, 268),
            (23, 176),
            (29, 206),
        )
        a.dip = hold(t, 10.6, 12.45, 13.36, 14.61) + 0.47 * hit(t, 18, 19.4, 20.4)
        x, y = tween(
            t,
            (0, 399, 590),
            (1.2, 366, 658),
            (6, 207, 682),
            (9, 354, 675),
            (12.53, 282, 680),
            (14, 282, 595),
            (16, 296, 559),
            (19.8, 409, 590),
        )
        opt = ease(19, 22, t)
        prop(c, "parcel", 417, 653, 1.15, 0, aqua if cat else red)
        curve(
            c, [(415, 598), (404 + 50 * sin(t), 557 + 112 * (1 - opt), x + 27, y - 8), (x, y)], "7c2034", 11
        )
        curve(c, [(415, 598), (404 + 50 * sin(t), 557 + 112 * (1 - opt), x + 27, y - 8), (x, y)], milk, 7)
        s.watch(x, y)
        s.paw(x - 12, y - 15, hit(t, 4.1, 5.1, 6.17))
        s.carried(
            "ball" if cat else "heart",
            x,
            y,
            0.63 * (1 - opt),
            12.58,
            19.3,
            (412, 597),
            t * 65 * (1 - opt),
            red if cat else gold,
        )
        if opt:
            for j in (-1, 1):
                curve(
                    c,
                    [(416, 581), (416 + j * 99 * opt, 447, 416 + j * 117 * opt, 609, 416, 581)],
                    milk,
                    13 * opt,
                )
            prop(c, "heart" if cat else "star", 415, 576, opt * 0.71)
        burst(c, t - 22, 410, 594, 1, "heart", red)
        a.tilt -= 18 * hit(t, 23, 26, 30)
    else:
        # Rehearse, miss, find the beat and lead a parade.
        s.walk((0, 94), (4, 209), (8.27, 186), (11.23, 210), (18, 190), (26, 221))
        k = 0
        for n, tr in enumerate(
            [4.0, 7.61, 12.1, 13.22, 15.55, 16.69, 17.8, 18.91, 20.05, 21.2, 22.4, 23.41, 24.53, 25.63]
        ):
            k += hit(t, tr - 0.4, tr, tr + 0.41)
            if tr > 10 and 0 < t - tr < 2:
                p = (t - tr) * 0.5
                prop(
                    c,
                    ["star", "heart", "bloom"][n % 3],
                    371 + 71 * sin(n * 4 + p * 3),
                    563 - 250 * p,
                    0.71 * sin(pi * p),
                    p * 50,
                    red if n % 2 else gold,
                )
        a.lift = k * 0.4
        a.jump = 19 * k
        a.glance = 0.7
        s.paw(304, lerp(552, 614, k), hold(t, 2.54, 3.42, 26.06, 27))
        prop(c, "drum", 364, 649, 1.19, k * 6, aqua if cat else red)
        if t > 16:
            for j in range(4):
                x = 589 - (t - 16) * 56 + j * 79
                s.front(
                    "hedge" if cat else "duck",
                    x,
                    775 - 13 * abs(sin(t * 5.5 + j)),
                    0.87,
                    9 * sin(5 * t + j),
                    gold,
                    t,
                )
        burst(c, t - 25.66, 297, 421, 1.8, "confetti")
    a.smile += 0.56 * ease(21, 23.8, t)
    a.look = lerp(a.look, -0.04, ease(25.6, 28.3, t))
    a.shut = hit(t, 24.91, 25.27, 25.82)


def memory(s):
    i = s.i
    t = s.t
    a = s.a
    cat = s.cat
    c = s.c
    a.wag = 0.36
    a.smile = 0.06 + 0.44 * ease(20, 26, t)
    a.shut = hit(t, 25, 26, 27.2)
    if i == 4:
        x, y = tween(
            t,
            (0, 87, 267),
            (4, 415, 416),
            (8.7, 348, 604),
            (12, 292, 679),
            (15, 294, 652),
            (18, 300, 521),
            (21, 424, 397),
            (24, 252, 223),
            (28, 365, 258),
        )
        x += 16 * sin(3 * t)
        y += 10 * sin(t * 5)
        s.walk((0, 118), (4.6, 216), (7, 194), (12, 159), (16, 185), (22, 242), (26, 199))
        a.dip = hold(t, 7.8, 11, 14.52, 17.7) * 0.9
        s.paw(303, 646, hold(t, 10.1, 11.63, 15, 16.84))
        s.watch(x, y)

        def glowfly(c):
            k = ease(15.1, 19.3, t) + 1 - 0.76 * ease(6.9, 11, t)
            glow(c, x, y, 82 * k, "ffe067", 0.7)
            prop(c, "butterfly", x, y, 0.57 * k, 23 * sin(t * 4), gold if not cat else aqua, t)
            for j in range(17):
                p = ease(18 + j * 0.27, 24 + j * 0.27, t)
                if p:
                    X = x + sin(j * 2.37 + t * 0.76) * 216 * p
                    Y = y + cos(j * 2.37 + t * 0.76) * 138 * p
                    glow(c, X, Y, 22, "ffca54", 0.64)
                    dot(c, X, Y, 3.4 * p, "fff7b5")

        s.over.append(glowfly)
    elif i == 5:
        # The last star is below the others. A leap puts it back.
        s.walk((0, 171), (3, 198), (7, 242), (10, 168), (15, 164), (20, 226), (26, 167))
        pts = (
            [(242, 277), (259, 219), (300, 201), (340, 223), (375, 204), (420, 218), (437, 269), (339, 351)]
            if cat
            else [
                (278, 229),
                (314, 182),
                (378, 182),
                (418, 229),
                (414, 303),
                (342, 282),
                (271, 303),
                (342, 335),
            ]
        )
        dest = pts[-1]
        x, y = tween(
            t,
            (0, 329, 211),
            (4, 477, 585),
            (7.5, 310, 676),
            (13.56, 296, 672),
            (15.51, 348, 461),
            (17, 340, 556),
            (20, *dest),
        )
        k = hold(t, 9, 12, 15.15, 15.86)
        a.dip = 0.47 * hit(t, 9, 12, 14)
        a.jump = (139 if cat else 91) * hit(t, 13.6, 15.4, 16.9)
        s.watch(x, y)
        s.paw(min(a.x + 135, x), max(436, y), k)
        for j, (X, Y) in enumerate(pts):
            if j < 7 or t > 20:
                twinkle(c, X, Y, 9 + 3 * cos(t * 3 + j))
            if j < 7 and t >= 20:
                line(
                    c,
                    X,
                    Y,
                    lerp(X, pts[j + 1][0], ease(20 + j * 0.48, 20.48 + j * 0.48, t)),
                    lerp(Y, pts[j + 1][1], ease(20 + j * 0.48, 20.48 + j * 0.48, t)),
                    milk,
                    2.2,
                )
        prop(c, "star", x, y, 0.72 - 0.42 * ease(18, 20, t), t * 19)
        prop(c, "heart" if cat else "paw", 342, 259, 1.96 * ease(23, 25, t), 0, "ffe991")
        burst(c, t - 20, 342, 285, 1)
    elif i == 6:
        # Collect a drop of dew and give it to a wilted sprout.
        s.walk((0, 155), (3, 216), (7, 133), (10, 158), (13, 195), (18.5, 253), (23, 162))
        x, y = tween(
            t,
            (0, 94, 296),
            (6.4, 324, 452),
            (8, 277, 672),
            (12, 277, 672),
            (14, 311, 559),
            (17.5, 399, 558),
            (19, 402, 685),
        )
        k = ease(18.96, 23.32, t)
        a.dip = hold(t, 8.86, 11.21, 12.5, 13.75)
        s.paw(min(a.x + 144, x), y + 19, hold(t, 11, 11.96, 17.6, 18.65))
        s.watch(412 if t > 19 else x, 667 - 151 * k if t > 19 else y)
        if t < 19.73:
            apply(c, x, y, 0, 1 - ease(19.04, 19.7, t))
            shape(
                c,
                [(0, -35), (-71, 53, 71, 53, 0, -35)],
                grad(0, -26, 0, 30, "e9f8f2", "69d8e8", "4390ab"),
                "277a80",
            )
            dot(c, -6, 1, 5, "ffffff")
            c.restore()
        if k < 1:
            leaf(c, 399, 700, 2.3 + 1.8 * k, 68 - 34 * k, "74973a")
        blossom(c, t, 407, 702, 1.29 * k, "fa8177" if cat else gold)
        for j in range(4):
            blossom(
                c,
                t,
                343 + 52 * j,
                717,
                0.58 * ease(21 + j * 0.8, 23 + j * 0.8, t),
                [milk, gold, red, milk][j],
            )
        burst(c, t - 22.5, 405, 540, 0.91)
        a.dip += 0.4 * hit(t, 24, 26, 29)
    else:
        s.walk((0, 72), (5, 247), (10.5, 157), (14, 217), (20, 135), (25, 202))
        a.glance = 0.7
        a.dip = 0.67 * hit(t, 6, 9, 11) + 0.55 * hit(t, 15, 18, 20.5)
        s.paw(325, 713, hit(t, 14.6, 15.7, 17.04))
        for j in range(5):
            prop(
                c,
                "paw",
                62 + j * 75,
                744 + (j % 2) * 27,
                0.56 * hold(t, j * 0.89, j * 0.89 + 0.56, 8 + j * 0.28, 9 + j * 0.28),
                25,
                "995342",
            )
        wave = hold(t, 5.5, 8.96, 9.42, 13)
        if wave:
            xx = 655 - wave * 745
            for j in range(3):
                shape(
                    c,
                    [(xx, 544), (xx - 123, 656, xx + 50, 718, xx - 100, 831), (788, 845), (754, 559)],
                    alpha(["fff4cf", "7bcdd0", "368ea5"][j], 0.82),
                )
                xx += 17
        for j in range(14):
            k = ease(12.1 + j * 0.61, 13.26 + j * 0.61, t)
            v = j * tau / 14
            X = 383 + 91 * sin(v) ** 3
            Y = 704 - 5.3 * (13 * cos(v) - 5 * cos(2 * v) - 2 * cos(3 * v) - cos(4 * v))
            prop(c, "shell" if not cat else "star", lerp(558, X, k), Y, 0.4 * k, v * 57, gold)
        burst(c, t - 21, 376, 676, 0.9, "heart", milk)
        a.look = lerp(0.68, 0, ease(22, 25, t))


def home(s):
    t = s.t
    cat = s.cat
    c = s.c
    i = s.i
    a = s.a
    if i == 8:
        # An empty spot in the entryway. Chase a lost slipper and put the pair together.
        k = ease(15.3, 19.2, t)
        s.walk(
            (0, 129),
            (4.3, 178),
            (7.1, 138),
            (12.4, 158),
            (14, 158),
            (18.2, 232),
            (20, 240),
            (23, 167),
            (27.5, 222),
        )
        a.dip = hit(t, 1, 3, 5) * 0.66 + hold(t, 10.8, 12.46, 13.6, 14.8) + 0.61 * hit(t, 17.1, 18.5, 19.9)
        a.shut = hit(t, 25.54, 26.58, 27.63)
        a.sit = ease(22, 24, t)
        x, y = tween(t, (0, 556, 673), (4, 472, 684), (8.3, 263, 686), (12.5, 285, 680))
        s.watch(x + 127 * k, y - 250 * ease(20, 25, t))
        s.paw(x - 10, 663, hit(t, 6.95, 8.15, 9.22))
        prop(c, "boot", 459, 686, 0.97, 1, red if cat else aqua)
        s.carried("boot", x, y, 0.97, 12.5, 18.65, (358, 685), 0, red if cat else aqua)
        if t > 19.1:
            for j in range(5):
                k = hit(t, 19 + j * 0.81, 20.12 + j * 0.81, 24 + j * 0.8)
                prop(
                    c,
                    "heart",
                    410 + 39 * sin(j * 3 + t),
                    667 - 78 * (t - 19 - j * 0.81),
                    k * 0.53,
                    11 * cos(t),
                    red if not cat else gold,
                )
            glow(c, 312, 496, 373, "ffcd5b", 0.43 * ease(19.2, 23, t))
    elif i == 9:
        # The shy neighbor rolls a ball over. Hold, pass, receive, play again.
        s.walk((0, 112), (4, 184), (8, 124), (11.5, 151), (17.1, 195), (19, 153), (22, 181), (26, 221))
        x = seg(
            t,
            (0, 399),
            (2, 409),
            (6, 253),
            (11, 242),
            (14, 399),
            (16, 387),
            (19.8, 282),
            (21, 285),
            (23.63, 401),
            (27, 335),
        )
        y = 684 - 88 * hit(t, 16, 17.89, 19.75) - 99 * hit(t, 21.2, 22.4, 23.63)
        hed = 475 - 46 * ease(22, 28, t)
        prop(c, "hedge", hed, 679 - 16 * sin(1.9 * t) ** 2, 1.34, 7 * cos(t))
        a.dip = 0.61 * hit(t, 5, 8, 10.74) + 0.48 * hit(t, 22.67, 26, 28)
        a.jump = 62 * hit(t, 16.2, 17.84, 19.3)
        s.watch(x, y)
        s.paw(
            min(x - 21, a.x + 140),
            y - 4,
            hold(t, 8.8, 10.34, 11.8, 12.4) + hold(t, 18.63, 19.76, 21.75, 22.4),
        )
        s.front("ball", x, y, 0.74, x * 0.86, aqua if cat else red)
        burst(c, t - 23.68, 427, 612, 0.64, "heart", red)
        if t > 25:
            prop(c, "heart", 400, 568, 0.69 * ease(25, 26, t), 12 * sin(t * 4), red)
    elif i == 10:
        # The keepsake turns an empty cushion into a home.
        s.walk(
            (0, 115), (3, 185), (6, 123), (9.9, 155), (11, 155), (15.4, 248), (18, 257), (23, 322), (28, 327)
        )
        a.dip = hold(t, 8, 9.8, 10.85, 12.1) + 0.61 * hit(t, 14, 15.84, 17.11) + 0.45 * ease(21, 25, t)
        a.jump = 53 * hit(t, 18, 19.55, 20.54)
        a.sit = ease(20, 22.2, t)
        a.shut = ease(22, 25, t)
        a.wag = 1.0 - 0.86 * a.shut
        a.tilt += 11 * a.shut
        a.look = 0.78 - 0.83 * a.shut
        shade(c, 407, 738, 166, 0.39)
        oval(c, 417, 710, 146, 61, "87404a")
        oval(c, 411, 702, 145, 51, "cb6b51" if cat else "438484", milk, 5)
        oval(c, 405, 691, 123, 37, "ffcd76")
        s.carried(
            "ball" if cat else "heart", 270, 684, 0.83, 10.22, 15.88, (435, 699), 6, aqua if cat else red
        )
        if t > 20:

            def quilt(c):
                k = ease(20, 23.5, t)
                shape(
                    c,
                    [
                        (204, 738),
                        (239, 739 - k * 100, 437, 765 - 164 * k, 540, 735 - k * 80),
                        (560, 792),
                        (304, 807, 212, 757),
                    ],
                    grad(393, 637, 400, 768, "f5b449", "ca5442"),
                    "872c39",
                )
                for j in range(8):
                    star(c, 288 + 29 * j, 731 - 52 * k + 12 * (j % 2), k * 9, milk)
                for j in range(6):
                    twinkle(c, 190 + 44 * j, 372 + 40 * sin(j + t), k * (8 + 6 * cos(3 * t + j)))

            s.over.append(quilt)
    else:
        # A new tag. Searching the leaves, shaking it makes the welcome lights blink on.
        s.walk((0, 133), (5, 197), (7, 133), (11, 166), (16, 216), (20, 227), (27, 174))
        a.dip = 0.64 * hit(t, 3, 6, 8) + hold(t, 9.5, 11, 12, 13.5)
        a.glance = 1 - 1.99 * ease(14, 22, t)
        s.paw(291, 680, hold(t, 6.9, 7.88, 9.15, 9.83))
        switch = ease(12, 15, t)
        a.tilt += 12 * sin(10 * t) * hold(t, 15.2, 16, 18.3, 19.55)
        for j in range(19):
            p = ease(7.78 + j * 0.032, 10 + j * 0.1, t)
            leaf(
                c,
                312 + sin(j * 7) * 38 + p * (130 + 5 * j),
                705 - 24 * abs(sin(j)) - 81 * sin(pi * p),
                1.71,
                j * 21 + 258 * p,
                [gold, red, "a36d31"][j % 3],
            )
        if t > 6:
            x = lerp(292, a.x + 69, switch)
            y = lerp(670, 608, switch)
            s.front(
                "key" if not cat else "heart",
                x,
                y,
                0.83 * ease(7.7, 8.94, t),
                52 * (1 - switch) + 21 * sin(6 * t),
                gold,
            )
        for j in range(11):
            x = 28 + 48 * j
            y = 143 + 62 * sin(pi * j / 10)
            k = ease(16 + j * 0.43, 17 + j * 0.43, t)
            glow(c, x, y, 69, "ffc152", k * 0.81)
            dot(c, x, y, 10 * k, "ffec99")
        if t > 20:
            prop(c, "heart", 288, 307, 1.7 * ease(20, 22, t), 0, milk)
            burst(c, t - 20.7, 280, 316, 1.24)
    a.smile += 0.49 * ease(19, 23, t) * (1 - a.shut)


def day(s):
    i = s.i
    t = s.t
    c = s.c
    cat = s.cat
    a = s.a
    if i == 12:
        # A duckling stops at the edge. Wait, encourage, then meet its family.
        s.walk((0, 124), (4.1, 158), (7, 113), (12, 212), (16, 194), (22, 232), (29, 172))
        x, y = tween(
            t,
            (0, 392, 700),
            (3, 322, 692),
            (6, 302, 691),
            (11.1, 372, 658),
            (14, 374, 662),
            (16.81, 398, 603),
            (17.62, 414, 508),
            (19.4, 424, 546),
            (23, 378, 531),
            (27, 393, 526),
        )
        a.dip = hold(t, 2.4, 4.1, 5.94, 7.16) + 0.81 * hit(t, 12.3, 14, 16.6)
        a.jump = 32 * hit(t, 16.6, 17.6, 18.3)
        s.paw(332, 674, hit(t, 13.2, 14.6, 16.37))
        s.watch(x, y)
        for j in range(4):
            k = (t * 0.62 + 0.25 * j) % 1
            oval(c, 416, 564, 126 * k, 22 * k, 0, alpha(milk, 1 - k), 2)
        if t > 16.6:
            for j in range(18):
                u = sat((t - 17.92) * 0.8)
                dot(
                    c,
                    417 + 76 * sin(2.34 * j) * u,
                    548 - 90 * sin(pi * u) * abs(cos(j)),
                    6 * sin(pi * u),
                    "dbf7ed",
                )
        mom = lerp(622, 459, ease(16.4, 22, t))
        apply(c, mom, 488 + 5 * sin(3 * t), 0, -1, 1)
        prop(c, "duck", 0, 0, 1.46, 0, "cf8640", t)
        c.restore()
        s.front("duck", x, y - 9 * abs(sin(t * 6)), 0.83 if cat else 0.96, 6 * cos(t * 4), gold, t)
        prop(c, "heart", 428, 384, ease(22.1, 24, t), 9 * sin(t * 3), red)
        a.look *= 1 - ease(24.7, 28.2, t)
    elif i == 13:
        # The wind steers the note into the grass. Deliver it on a check blanket.
        s.walk((0, 132), (3.9, 211), (8, 147), (10.94, 169), (13, 169), (19.2, 258), (23, 213), (28.3, 176))
        x, y = tween(t, (0, 57, 250), (3.3, 376, 294), (6.83, 422, 564), (8.14, 298, 675), (12, 298, 675))
        a.dip = hold(t, 9.86, 11.15, 12.12, 13.49) + 0.69 * hit(t, 17.78, 19.61, 20.89)
        a.jump = 61 * hit(t, 3.9, 5.21, 6.46)
        s.paw(304, 688, hold(t, 7.24, 8.24, 11.32, 12.14))
        s.watch(x if t < 11 else 420, y if t < 11 else 560)
        px = 567 - 243 * ease(13, 19, t)
        box(c, px, 655, 310, 117, 10, milk)
        for j in range(9):
            box(c, px + 36 * j, 655, 18, 117, 0, alpha(red, 0.54))
        for j in range(4):
            box(c, px, 655 + 32 * j, 309, 16, 0, alpha(red, 0.46))
        if t < 20.51:
            s.carried("envelope", x, y, 0.96, 11.65, 19.7, (419, 698), -5)
        else:
            prop(c, "envelope", 419, 698, 0.96, 0, red, t, ease(20.51, 22.04, t))
            for j in range(7):
                p = ease(21.67 + 0.68 * j, 26.1 + j * 0.7, t)
                s.front(
                    "heart" if not cat else "butterfly",
                    418 + 85 * sin(3 * p + j) - 130 * p,
                    676 - 414 * p,
                    0.85 * sat(p * 6),
                    j * 5,
                    red if j % 2 else gold,
                    t,
                )
            a.glance = -ease(22, 24, t)
    elif i == 14:
        s.walk((0, 126), (4.3, 219), (7.72, 149), (12.12, 204), (15, 238), (18, 185), (24, 258), (28, 232))
        # A backward tug slides the trapped kite out of its fork.
        line(c, 514, 680, 503, 359, "774439", 22)
        curve(c, [(502, 579), (467, 547, 446, 459, 408, 448)], "714136", 14)
        for j in range(7):
            leaf(c, 503, 426 - j * 12, 2, j * 44 - 130, "68822f")
        x, y = tween(
            t,
            (0, 83, 157),
            (3.2, 421, 348),
            (6.5, 421, 402),
            (12, 407, 432),
            (14.3, 427, 418),
            (17.4, 318, 381),
            (20.7, 354, 225),
            (23.61, 220, 275),
            (27.85, 372, 250),
        )
        X = x + 12 * sin(4 * t)
        Y = y + 11 * cos(3 * t)
        a.jump = (110 if cat else 79) * hit(t, 7, 8, 9) + 67 * hit(t, 12.3, 13, 14)
        a.dip = 0.27 * hit(t, 14.1, 16.7, 18.11)
        k = hold(t, 10.15, 12.7, 24.91, 26.85)
        s.paw(a.x + 121, 577 - a.jump * 0.83, k + hit(t, 7.5, 8, 8.84))
        s.watch(X, Y)
        curve(c, [(X, Y), (398, 492, lerp(421, a.x + 121, k), lerp(626, 577 - a.jump * 0.83, k))], milk, 3)
        prop(c, "kite", X, Y, 1.28, 15 * sin(t * 3.2), aqua if cat else red, t)
        burst(c, t - 17.61, X, Y, 0.83)
    else:
        # Collect the scattered blooms. Each pet gathers a different bouquet.
        s.walk((0, 134), (3, 170), (6.64, 112), (11, 157), (16.1, 213), (21, 260), (25, 204))
        a.glance = 0.81 - 1.17 * ease(20, 24, t)
        box(c, 379, 611, 97, 100, 29, "389897", inked)
        box(c, 369, 592, 117, 36, 12, "59b8a3", inked)
        heart(c, 428, 660, 17, milk)
        for j in range(3):
            z = t - j * 5.56
            u = ease(4.74, 6.76, z)
            X = lerp(226 + j * 52, 391 + 37 * j, u)
            Y = lerp(675, 527 - 38 * (j % 2), u) - 106 * sin(u * pi)
            a.dip += 0.82 * hit(z, 2.8, 4.4, 6.47)
            if 3.5 < z < 7:
                s.paw(lerp(a.x + 76, min(a.x + 138, X), 0.91), max(Y + 28, 561), hit(z, 3.51, 5.28, 7))
            line(c, X, Y, lerp(X + 50, 422, u), lerp(Y, 609, u), "2d7a43", 5)
            s.front(
                "bloom",
                X,
                Y,
                1.04,
                28 * (1 - u) + 3 * cos(t * 3 + j),
                ([gold, red, milk] if not cat else ["ec79a3", "e4476a", "face78"])[j],
            )
        if t > 19:
            u = ease(19.64, 22.82, t)
            for j in [-1, 1]:
                curve(
                    c,
                    [(423, 627), (423 + j * 68 * u, 550, 423 + j * 92 * u, 656, 423, 627)],
                    red,
                    11 * u + 0.01,
                )
            burst(c, t - 22.1, 422, 568, 0.81, "heart", red)
    a.smile += 0.57 * ease(19, 24, t)
    a.shut = hit(t, 24.7, 25.44, 26.45)


def harvest(s):
    i = s.i
    t = s.t
    c = s.c
    cat = s.cat
    a = s.a
    if i == 16:
        # The pumpkin rolls past the porch twice. A paw finally stops it at the light.
        s.walk((0, 139), (3.7, 225), (7.6, 117), (11.36, 204), (15.58, 127), (20, 235), (25, 191))
        x = seg(t, (0, 490), (5.12, 279), (9.1, 456), (13.76, 248), (14.39, 248), (19.84, 427))
        y = 654 - 35 * hit(t, 6, 7, 8) - 27 * hit(t, 15, 16.83, 17.67)
        a.jump = 37 * hit(t, 6.3, 7.1, 7.86)
        a.dip = 0.59 * hit(t, 4.37, 5.54, 6.62) + 0.63 * hold(t, 11, 12.8, 13.76, 16.76)
        s.watch(x, y)
        s.paw(x - 54, y - 14, hit(t, 3.6, 5.28, 6.1) + hold(t, 11.91, 13.33, 14.3, 15))
        k = ease(19.6, 21.36, t)
        glow(c, 427, 643, 154, gold, 0.68 * k)
        s.front("pumpkin", x, y, 1.1, (x - 427) * 0.67, "fff07c", t, k)
        if t > 21.1:
            for j in range(3):
                z = ease(21.13 + j * 1.29, 22.05 + j * 1.29, t)
                X = 473 - 78 * j
                prop(c, "pumpkin", X, 727, 0.55 * z, 0, red, t, z)
                if cat:
                    star(c, X, 658 + 10 * sin(t * 4 + j), 18 * z, milk)
                else:
                    prop(c, "bat", X, 533 - (t - 21.1 - j * 1.29) * 23, 0.47 * z, 11 * sin(t), red, t + j)
        burst(c, t - 20.5, 426, 591, 1.2, "star")
    elif i == 17:
        # A sheet wiggles on the path. Offer a paw and lift it off the small visitor.
        s.walk((0, 128), (3, 171), (5.2, 99), (11, 192), (13.9, 165), (17, 225), (23, 168), (27, 220))
        ghostX = 421 - 39 * ease(5, 9, t) + 14 * sin(t * 3)
        a.jump = 75 * hit(t, 3.1, 3.81, 4.45)
        a.dip = 0.58 * hit(t, 7.2, 10.61, 12.02) + 0.48 * hit(t, 14.78, 16.29, 17.56)
        a.surprise = hold(t, 2.67, 3.37, 6, 10)
        a.glance = 0.45
        s.paw(337, 632, hit(t, 9, 11.52, 12.75) + hold(t, 14.3, 16.1, 17.87, 19.03))
        creature = "duck" if cat else "hedge"
        prop(
            c,
            creature,
            382 - 19 * ease(23, 26, t),
            673 - 23 * abs(sin(4 * t)),
            1.09,
            11 * sin(t * 4),
            gold,
            t,
        )
        k = ease(16.61, 21.56, t)
        s.front("ghost", ghostX + 85 * k, 621 + 8 * sin(6 * t) - 812 * k, 1.73, 6 * cos(t * 4) + 69 * k)
        burst(c, t - 18.53, 382, 582, 1.0)
        if t > 19:
            prop(c, "heart", 362, 488, ease(19, 21, t) * (0.73 + 0.12 * sin(5 * t)), 6, red)
    elif i == 18:
        s.walk((0, 135), (5, 219), (9, 156), (13, 206), (15, 165), (19, 216), (27, 172))
        d = hit(t, 4, 6, 7.4) * 0.41 + hit(t, 9.1, 10.12, 11.33) * 0.62 + hit(t, 14.01, 15.36, 16.74)
        s.paw(319, 643, d)
        a.dip = 0.67 * d
        a.surprise = d
        a.jump = 72 * hit(t, 16.67, 17.37, 18.12)
        a.glance = 1.0 - 2 * ease(16.43, 19.14, t)
        a.tilt += 19 * sin(t * 2) * hold(t, 1, 3, 8, 11)
        a.lift = ease(16, 20, t)
        k = ease(15.47, 17.58, t)
        prop(c, "hat", 387, 665 - 63 * d, 1.4, 22 * d + 360 * k)
        for j in range(7):
            z = ease(16.62 + j * 0.84, 21 + j * 0.91, t)
            if z > 0:
                X = 378 - 189 * z + 163 * z * sin(t * 1.67 + 3 * j)
                Y = 580 - z * (382 + 38 * sin(2 * t + j))
                s.front(
                    "bat" if not cat else "butterfly",
                    X,
                    Y,
                    0.67 * sat(z * 6),
                    14 * sin(5 * t + j),
                    gold,
                    t + j,
                )
        burst(c, t - 16.57, 368, 575, 1.25)
        if t > 24:
            twinkle(c, 415, 524, 22 * ease(24, 26, t))
    else:
        # Carry a single firefly to the darkest bend and watch the way light up.
        s.walk(
            (0, 110),
            (4.22, 217),
            (7.31, 139),
            (10, 168),
            (16.17, 245),
            (18.88, 196),
            (23.4, 253),
            (27.4, 202),
        )
        x, y = tween(
            t,
            (0, 162, 290),
            (3.75, 441, 407),
            (6.7, 319, 442),
            (9, 264, 645),
            (12, 284, 542),
            (16, 366, 552),
            (18, 422, 633),
            (22, 309, 331),
            (28, 131, 270),
        )
        a.dip = 0.79 * hit(t, 6.8, 8.71, 10.85)
        s.watch(x, y)
        s.paw(
            lerp(273, 382, ease(10, 16, t)), lerp(660, 569, ease(9.3, 12, t)), hold(t, 7, 8.51, 16.42, 17.92)
        )
        for j in range(7):
            X = 438 - 64 * j
            Y = 671 - 35 * j - 5 * sin(j)
            k = ease(17.6 + j * 0.83, 18.6 + j * 0.83, t)
            prop(c, "pumpkin", X, Y, 1.0 - j * 0.093, -7, red, t, k)
            glow(c, X, Y, 154, gold, 0.56 * k)
            if k > 0.53:
                twinkle(c, X, Y - 70, 12 * k)
        glow(c, x, y, 108, "ffa620", 0.81)
        s.front("star" if cat else "butterfly", x, y, 0.61, 23 * sin(t * 2), gold, t)
        burst(c, t - 23.8, x, y, 0.89)
    a.smile += 0.55 * ease(18, 22.5, t)
    a.look = lerp(a.look, 0, ease(25, 28, t))
    a.shut = hit(t, 25.6, 26.1, 26.73)


def journey(s):
    i = s.i
    t = s.t
    c = s.c
    cat = s.cat
    a = s.a
    if i == 20:
        s.walk((0, 168), (5, 210), (10, 135), (13, 155), (17, 264), (21, 171), (25, 217))
        # A fallen star fits the round socket of a stranded rocket.
        x, y = tween(
            t,
            (0, 114, 160),
            (3.38, 270, 557),
            (4.7, 304, 416),
            (6.3, 346, 677),
            (11, 269, 687),
            (13.48, 272, 576),
            (17, 418, 611),
        )
        a.dip = 0.97 * hold(t, 8.53, 10.7, 11.3, 13.02)
        a.glance = 1 - 2 * ease(18.32, 22, t)
        s.paw(min(x, 382), max(568, y), hold(t, 10, 11.25, 16.91, 17.7))
        up = ease(19.46, 25.23, t)
        h = 623 - 776 * up + 4 * sin(29 * t) * hold(t, 16, 18, 19.5, 20.5)
        if 17 < t < 25:
            glow(c, 418, h + 104, 99, "fca928", 0.75)
            for j in range(8):
                k = (t * 2.96 + j * 0.117) % 1
                oval(
                    c,
                    418 + 22 * sin(j * 7.2),
                    h + 63 + 125 * k,
                    19 * (1 - k),
                    41 * (1 - k),
                    gold if j % 2 else red,
                )
        prop(c, "rocket", 418, h, 1.36)
        prop(
            c,
            "star" if not cat else "heart",
            x,
            y - 776 * up,
            0.77 - 0.37 * ease(14, 17, t),
            126 * t * (1 - ease(7, 10, t)),
            gold,
        )
        s.watch(x, max(197, y - 776 * up))
        for j in range(13):
            z = sat((t - 22.1 - j * 0.19) / 1.6)
            th = j * tau / 13
            X = 257 + 121 * sin(th) ** 3
            Y = 262 - 7.1 * (13 * cos(th) - 5 * cos(2 * th) - 2 * cos(3 * th) - cos(4 * th))
            twinkle(c, X, Y, z * (14 + 4 * sin(4 * t + j)))
        burst(c, t - 23.2, 283, 277, 1.5)
    elif i == 21:
        s.walk((0, 139), (5, 218), (8.6, 117), (12.3, 199), (16.56, 153), (20.87, 218), (26, 176))
        a.dip = 0.53 * hit(t, 1.34, 3.61, 5.67) + 0.54 * hold(t, 7.3, 9.15, 12, 14.86)
        a.glance = 0.88 - 1.59 * ease(19.2, 21.2, t)
        k = ease(9.12, 14.01, t)
        op = ease(17.66, 19.39, t)
        for j in (-1, 1):
            line(c, 357 + 38 * j, 684, 357 - 38 * j, 727, red, 6)
        prop(c, "shell", 347 - 204 * ease(3, 7, t), 678, 0.82, -157 * ease(3, 7, t))
        if k > 0:
            prop(c, "chest", 397, 685 - 29 * k, k, 0, gold, t, op)
        a.jump = 48 * hit(t, 18, 19.08, 20.42)
        s.paw(
            305 + 12 * sin(12 * t),
            663 + 31 * sin(t * 7),
            hold(t, 6.7, 8, 13.22, 14.61) + hit(t, 16.62, 17.6, 18.71),
        )
        for j in range(7):
            z = (t * 2.1 + j * 0.231) % 1
            if 8 < t < 13:
                dot(c, 339 - 112 * z, 687 - 66 * sin(pi * z), 10 * (1 - z), "f4c26d")
        if op:
            cy = 619 - 151 * ease(19.16, 22.68, t) + 7 * sin(t * 4)
            glow(c, 389, cy, 133, "ffd054", 0.67 * op)
            prop(
                c,
                "heart" if not cat else "ball",
                389,
                cy,
                op * 1.28,
                t * 5,
                "f04a4a" if not cat else "76dbde",
            )
            for j in range(11):
                twinkle(c, 386 + 84 * cos(j * 2.38 + t), cy + 62 * sin(j * 2.38 + t), 12 * op)
        burst(c, t - 20, 392, 573, 1.22)
    elif i == 22:
        s.walk((0, 107), (4.3, 187), (7, 128), (11.95, 190), (15, 229), (19.1, 198), (22, 259), (27, 139))
        k = ease(13, 17.66, t)
        a.dip = 0.66 * hit(t, 2, 4.61, 6.88) + 0.75 * hit(t, 10, 12.65, 15.22)
        a.jump = 42 * hit(t, 18.92, 19.77, 20.49)
        x, y = tween(
            t,
            (0, 392, 695),
            (3.61, 309, 703),
            (8, 364, 690),
            (13, 346, 689),
            (17.31, 413, 554),
            (21, 338, 524),
            (24, 448, 511),
            (29, 357, 488),
        )
        y += 5 * cos(3.81 * t)
        x += 13 * k * sin(t * 1.77)
        s.paw(min(a.x + 151, x - 55), y - 12, hold(t, 9.5, 12.41, 14.55, 16.38))
        s.watch(x, y)
        a.look *= 1 - ease(25, 29, t)
        for j in range(4):
            u = (0.49 * t + j * 0.25) % 1
            oval(c, x, y + 32 + k * 16, 129 * u, 17 * u, 0, alpha("fff6b0", k * (1 - u)), 2)
        prop(c, "boat", x, y, 1.24 - k * 0.41, 7 * sin(3.55 * t), red if not cat else aqua)
        X, Y = tween(t, (0, 137, 353), (6.46, 434, 476), (10.89, 392, 653), (18, 404, 534))
        p = ease(9.3, 11, t)
        prop(
            c,
            "butterfly" if cat else "duck",
            lerp(X, x + 37, p),
            lerp(Y, y - 19, p),
            0.56,
            13 * sin(4 * t),
            gold,
            t,
        )
        burst(c, t - 17.2, 400, 551, 0.61)
        prop(c, "heart", 386, 356, 0.79 * ease(23, 26, t), 9 * sin(2 * t), red)
    else:
        s.walk((0, 122), (4, 167), (9.7, 242), (11.8, 161), (15, 229), (18.4, 183), (22, 242), (25.58, 184))
        k = ease(1, 9.57, t)
        p = ease(11, 15, t)
        a.dip = (
            0.48 * hold(t, 1, 2.6, 6, 8) + 0.67 * hit(t, 10, 11.37, 12.51) + 0.52 * hit(t, 16.83, 17.91, 19)
        )
        a.jump = (126 if cat else 91) * hit(t, 12.1, 13.97, 15.55)
        s.paw(lerp(248, 349, k), 670 - 55 * k, hold(t, 1, 2, 8.55, 10) + hold(t, 11, 12, 13.53, 14.44))
        prop(c, "snowball", 264 + k * 152, 689 - 51 * k, 0.46 + 1.38 * k)
        prop(c, "snowball", lerp(282, 416, p), 657 - p * 139 - 117 * sin(pi * p), 1.36 * ease(9, 10.6, t))
        s.carried("carrot", 277, 678, 0.91, 18.1, 20.5, (412, 523))
        for j in [-1, 1]:
            dot(c, 412 + 18 * j, 505, 6 * ease(15, 16, t), inked)
            if t > 22:
                oval(c, 412 + 33 * j, 527, 11, 5, alpha(red, 0.58 * ease(22, 23, t)))
        if t > 20.75:
            curve(c, [(390, 541), (412, 560, 434, 541)], inked, 3.4 * ease(20.75, 22, t))
            prop(c, "hat" if cat else "star", 416, 434, 0.84 * ease(21.46, 23.82, t), -14)
            burst(c, t - 22.1, 400, 476, 0.8)
        s.watch(405, 519)
    a.smile += 0.56 * ease(20, 24, t)
