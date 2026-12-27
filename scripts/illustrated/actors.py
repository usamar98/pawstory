"""A frame-by-frame 2D character rig. Action keys target a paw, the muzzle and the gaze."""

from ink import *

# shadow / coat / sunlight / chest / scarf / ear shape / markings
DOG = [
    ("973e29", "e67a2f", "ffbc55", "fff0ce", "c62d36", "point", "blaze"),
    ("ad4c21", "ea933c", "ffcf67", "ffecb6", "226775", "lop", "gold"),
    ("231e3c", "403655", "896a73", "fff3d4", "dc4140", "lop", "blaze"),
    ("683030", "a24b2f", "e89958", "fff0d3", "33867d", "spaniel", "blaze"),
    ("ae5644", "f4b470", "ffdf9e", "fff8dc", "be363c", "lop", "spot"),
    ("34223e", "604548", "cb8957", "ffedc1", "248578", "point", "socks"),
]
CAT = [
    ("a33b25", "ed7c29", "ffbc5b", "fff2c7", "267479", "point", "tabby"),
    ("39304a", "70677a", "b7abaf", "fff4de", "b62744", "point", "tabby"),
    ("933f27", "f79044", "ffeabc", "fff4d8", "258074", "point", "spot"),
    ("1c1936", "3b334d", "786884", "fdf0d5", "db3343", "point", "blaze"),
    ("995c46", "f9d298", "fff2c6", "fffbe4", "27678c", "point", "mask"),
    ("3b253d", "4e3857", "8f6873", "fff0df", "c95134", "point", "socks"),
]


class Actor:
    def __init__(self, species, style, t, x, y=720, scale=1):
        self.cat = species == "cat"
        self.palette = (CAT if self.cat else DOG)[style % 6]
        self.x = x
        self.y = y
        self.scale = scale
        self.t = t
        self.gait = 0
        self.travel = 0
        self.jump = 0
        self.look = 0.64
        self.tilt = 0
        self.glance = 0
        self.lift = 0
        self.dip = 0
        self.shut = 0
        self.smile = 0.45
        self.wag = 1
        self.paw = None
        self.sit = 0
        self.surprise = 0

    def locate(self):
        t = self.t
        g = self.gait
        self.phase = a = self.travel * 0.036
        up = self.jump + self.scale * (g * (7 - 7 * cos(2 * a)) + 1.6 * sin(t * 3))
        self.cx = self.x
        self.cy = self.y - up
        self.hy = -205 - 6 * g + 128 * self.dip + 15 * self.sit - 17 * self.lift
        self.hx = 42 + 22 * self.look + 36 * self.dip - 16 * self.sit
        self.ang = self.tilt + 2.1 * sin(t * 2.7) + g * 4 * sin(2 * a) + self.dip * 23 - 8 * self.lift
        self.f = 1 if not self.cat else 0.943
        self.mx = 50 * self.look
        self.my = 49 if not self.cat else 44
        x, y = self.mx * self.f, self.my * self.f
        th = self.ang * pi / 180
        self.mouth = (
            self.cx + self.scale * (self.hx + x * cos(th) - y * sin(th)),
            self.cy + self.scale * (self.hy + y * cos(th) + x * sin(th)),
        )
        if self.paw is None:
            self.paw = (self.x + 75 * self.scale, self.y - 16 * self.scale)

    def draw(self, c):
        t = self.t
        cat = self.cat
        g = self.gait
        a = self.phase
        dark, base, hi, w, sc, ear, pattern = self.palette
        edge = mix(dark, "3c172c", 0.42)
        wh = "e3a779"
        deep = mix(dark, "31132d", 0.43)
        shade(c, self.x - 11, self.y - 3, 160 * self.scale, 0.41 - 0.25 * sat(self.jump / 160))
        apply(c, self.cx, self.cy, 0, self.scale)
        # A flexible tail follows the weight shift
        ay = -113 + self.sit * 54
        sw = sin(t * 6 + g * 4) * self.wag
        if cat:
            back = [
                (-73, ay),
                (-186, ay + 24, -148 + 24 * sw, -216 + sw * 13, -187 + 29 * sw, -221 + sw * 16),
                (-218 + 18 * sw, -227, -200 + 17 * sw, -189 + sw * 15),
            ]
            curve(c, back, edge, 28)
            curve(c, back, base, 25)
            curve(c, back, alpha(hi, 0.46), 12)
            curve(c, [back[1][-2:], back[2]], dark, 24)
        else:
            apply(c, -75, ay, sw * 23 + 7 * sin(2 * t) - g * 12)
            shape(
                c,
                [
                    (0, 24),
                    (-49, 39, -112, 15, -110, -77),
                    (-84, -36, -55, -41, -47, -28),
                    (-58, -48),
                    (-23, -39, -12, -16, 9, -6),
                ],
                grad(0, -62, 0, 32, hi, base, dark),
                deep,
                2,
            )
            shape(
                c,
                [
                    (-109, -75),
                    (-90, -50, -75, -45, -60, -38),
                    (-81, -31),
                    (-65, -24),
                    (-86, -25),
                    (-78, -14),
                    (-99, -19, -109, -42, -109, -75),
                ],
                w,
            )
            c.restore()

        def leg(front, far):
            direction = -1 if far else 1
            off = (0 if front else 2.0) + (0 if far else pi)
            p = a + off
            h = (42 if front else -65) + direction * (20 if front else 12)
            fx = h + 11 + g * 38 * cos(p)
            fy = -16 - g * 35 * max(-sin(p), 0.0) - self.jump * (0.21 if front else 0.14)
            if self.jump:
                fx += (0.34 if front else -0.33) * self.jump
            if front and not far and self.reach:
                fx = (self.paw[0] - self.cx) / self.scale
                fy = (self.paw[1] - self.cy) / self.scale
            if self.sit and not front:
                fx += 40 * self.sit
            upper = (h, (-107 + self.dip * 41 if front else -108 + self.sit * 48))
            el = lerp(h, fx, 0.61) + (-12 if front else 15)
            ey = lerp(upper[1], fy, 0.57) + 7
            coat = dark if far else base
            pw = wh if far else w
            width = (30 if cat else 39) if front else (38 if cat else 52)
            stroke = [upper, (el, ey, fx - 3, fy)]
            curve(c, stroke, edge, width + 3.4)
            curve(c, stroke, coat, width)
            if not front:
                oval(c, h, upper[1] + 13, width * 0.775, width * 0.96, coat)
            curve(c, [(lerp(el, fx, 0.55), lerp(ey, fy, 0.55)), (fx - 1, fy)], pw, width * 0.84)
            oval(c, fx + 3, fy, 23 if cat else 26, 15.8, pw, edge, 1.4)
            oval(c, fx, fy - 5, 19, 10, pw)
            for u in (6, 15):
                curve(c, [(fx + u, fy + 12), (fx + u - 1, fy + 6, fx + u + 2, fy + 4)], "bd7859", 1.3)

        leg(False, True)
        leg(True, True)
        apply(c, -8, -116 + self.sit * 22 + self.dip * 21, 9 * self.dip - self.sit * 11)
        oval(c, 0, 0, 110, 66 if cat else 73, grad(0, -70, 0, 70, hi, base, dark), edge, 2)
        curve(c, [(-86, -41), (-56, -64, -2, -74, 51, -60)], alpha("ffe5a5", 0.86), 4)
        if pattern == "spot":
            oval(c, -50, -23, 32, 30, dark)
        if pattern == "tabby":
            for j in range(4):
                x = -67 + 22 * j
                shape(c, [(x, -52), (x + 8, -28, x + 2, -14), (x + 22, -45, x + 16, -60)], dark)
        c.restore()
        leg(False, False)
        apply(c, 42, -137 + 41 * self.dip + 7 * self.sit)
        shape(
            c,
            [
                (-68, -15),
                (-73, 7, -68, 17, -49, 33),
                (-50, 22),
                (-44, 57, -8, 84, 15, 94),
                (11, 81),
                (32, 93, 91, 46, 76, -14),
            ],
            grad(0, -20, 0, 94, wh, w, "fff6de"),
        )
        c.restore()
        leg(True, False)
        # Red silk with a gold stitched hem
        apply(c, 38, -150 + self.dip * 63 + self.sit * 10, self.dip * 22)
        apply(c, -65, -6, -3 - 16 * g + 10 * cos(t * 6))
        shape(c, [(6, -3), (-50, -32, -85, -3, -101, -19), (-90, 4), (-94, 17), (-66, 21, -34, 8, 0, 14)], sc)
        c.restore()
        shape(
            c,
            [(-85, -14), (-53, -40, 55, -26, 80, -13), (74, 14, 56, 42, 36, 66), (7, 48, -76, 31, -85, -14)],
            grad(0, -5, 0, 61, mix(sc, "2b1232", 0.33), sc, mix(sc, "ff9649", 0.32)),
            edge,
            2,
        )
        curve(c, [(-72, 4), (-53, 21, 12, 42, 35, 58), (59, 30, 71, 3)], alpha("ffd792", 0.9), 2)
        oval(c, -75, 1, 14, 15, sc)
        c.restore()
        apply(c, self.hx, self.hy, self.ang, self.f)
        self.head(c)
        c.restore()
        c.restore()

    @property
    def reach(self):
        return self._reach

    def pose(self):
        self._reach = self.paw is not None
        self.locate()

    def head(self, c):
        cat = self.cat
        dark, base, hi, w, sc, ear, patt = self.palette
        edge = mix(dark, "3d1625", 0.53)
        t = self.t
        q = self.look
        g = self.gait
        a = self.phase
        closed = max(
            self.shut, hit((t + 1.62) % 3.73, 0, 0.084, 0.188), hit((t + 0.516) % 7.1, 0, 0.092, 0.221)
        )
        for k in (-1, 1):
            apply(
                c,
                k * 58 - q * 12,
                -52,
                k * (5 + 4 * sin(t * 3.45 + k) + g * (11 * sin(2 * a + k * 0.5) + 13) - self.surprise * 9),
                k,
                1,
            )
            if ear == "point":
                h = 85 if cat else 112
                shape(
                    c,
                    [(-38, -13), (-18, -58, 35, -h - 5, 44, -h), (58, -h + 11, 61, -4, 32, 32)],
                    grad(25, -h, 13, 24, edge, base, hi),
                    edge,
                    2,
                )
                shape(
                    c,
                    [(-19, -13), (-7, -47, 32, -h + 16, 38, -h + 13), (46, -h + 26, 45, -20, 21, 10)],
                    grad(20, -h, 20, 10, "ffb291", "bd5550", "742b3b"),
                )
                for j in range(4):
                    u = j * 8
                    shape(c, [(u - 15, 0), (u - 4, -30 - 4 * cos(j * 4)), (u + 4, -6)], w)
                curve(c, [(-37, -15), (-21, -56, 34, -h + 2, 43, -h)], "ffdfa0", 3.1)
            else:
                l = 143 if ear == "spaniel" else 108
                shape(
                    c,
                    [(-14, -20), (13, -60, 58, -27, 64, 1), (82, 74, 72, l, 36, l), (4, l, 16, 11, -14, -20)],
                    grad(59, -24, 31, l, hi, dark, edge),
                    edge,
                    2,
                )
            c.restore()
        # Head silhouette, bounced light, locks
        skull = [
            (-89, -4),
            (-94, -66, -54, -95, -7, -94),
            (55, -98, 96, -57, 92, -5),
            (103, 9),
            (96, 8),
            (111, 30),
            (97, 25),
            (103, 47),
            (94, 42),
            (79, 74, 35, 89, -4, 85),
            (-60, 84, -86, 66, -95, 37),
            (-103, 41),
            (-96, 24),
            (-108, 27),
            (-97, 13),
            (-102, 15),
        ]
        shape(c, skull, radial(-33, -64, 163, hi, base, dark), edge, 2.2)
        if patt == "blaze":
            shape(
                c,
                [
                    (q * 14 - 6, -91),
                    (q * 23 - 12, -52, q * 34 - 4, -2, q * 44 - 34, 23),
                    (q * 44 + 31, 28),
                    (q * 38 + 4, -13, q * 27 + 13, -44, q * 14 + 7, -92),
                ],
                grad(0, -91, 0, 22, "ffe3a1", w),
            )
        if patt == "spot":
            shape(
                c,
                [
                    (-87, -19),
                    (-85, -58, -52, -81, -26, -88),
                    (10, -80, 23, -35, -5, 6),
                    (-29, 34, -65, 33, -87, -19),
                ],
                edge,
            )
        if patt == "mask":
            oval(c, 17 * q, 4, 70, 62, radial(q * 27, 11, 73, dark, alpha(dark, 0)))
        if patt == "tabby":
            for k in (-1, 0, 1):
                x = k * 31 + 15 * q
                shape(
                    c,
                    [
                        (x - 13, -81 + 7 * abs(k)),
                        (x + 11, -86 + 5 * abs(k)),
                        (x + 6, -64, x - 4 * k + 8 * q, -36 - 9 * abs(k)),
                    ],
                    dark,
                )
            for k in (-1, 1):
                for i in range(3):
                    y = 6 + i * 15
                    shape(c, [(90 * k, y - 5), (91 * k, y + 8), (65 * k, y + 7)], dark)
        curve(c, [(-88, -19), (-82, -68, -55, -93, -11, -93)], "ffe48c", 4.5)
        shape(
            c,
            [
                (-49, -81),
                (-33, -97, -10, -101),
                (-19, -92),
                (-1, -106, 14, -102),
                (6, -94),
                (26, -98, 38, -84),
            ],
            hi,
        )
        for j in range(12):
            x = -73 + j * 12
            y = -89 + x * x * 0.0069
            curve(c, [(x, y + 2), (x + 1, y - 4, x + 8, y - 6)], "ffe6a5", 1.7)
        if ear != "point":
            for k in (-1, 1):
                apply(c, k * 74 - 9 * q, -56, k * (3 + sin(t * 5 + k) * 4 + g * sin(a * 2 + k) * 15), k, 1)
                l = 134 if ear == "spaniel" else 90
                shape(
                    c,
                    [
                        (-21, -10),
                        (10, -42, 36, -11, 41, 7),
                        (69, l - 18, 38, l + 8, 19, l),
                        (4, l, 24, 10, -21, -10),
                    ],
                    grad(37, 0, 10, l, mix(hi, base, 0.62), dark, edge),
                    edge,
                    1.7,
                )
                for u in range(3):
                    curve(
                        c,
                        [(3 + u * 8, -11 + 3 * u), (28 + u * 10, 5, 25 + u * 10, l - 42, 26 + u * 6, l - 24)],
                        alpha(hi, 0.45),
                        2.3,
                    )
                c.restore()
        # Velvet under the chin and cream cheek tufts
        oval(c, q * 26, 47, 63 - 7 * q, 36, grad(0, 12, 0, 83, "f6cf9b", w))
        for k in (-1, 1):
            x = 26 * q + k * (43 - 5 * q * q)
            y = -3 + 1.4 * k * q
            s = 1 - k * q * 0.126
            if patt != "mask":
                apply(c, x - 2, y - 35 - self.surprise * 6 + 3 * sin(t * 2 + k * 0.35), k * 13, s)
                shape(
                    c,
                    [(-15, 0), (-11, -11, 8, -11, 16, -1), (3, -5, -4, 2, -15, 0)],
                    w if patt != "gold" else dark,
                )
                c.restore()
            oval(c, x - 3, 21, 16, 5, alpha("ff7865", 0.27))
            if closed > 0.89:
                curve(c, [(x - 17, y + 2), (x, y + 16, x + 17, y)], "472127", 4)
            else:
                apply(
                    c,
                    x,
                    y,
                    0,
                    s * (1 + 0.095 * self.surprise),
                    s * (1 - closed) * (0.98 + 0.125 * self.surprise),
                )
                oval(c, 0, 0, 20, 23, "452031")
                oval(c, 0, 1, 18, 20, "fff0cd")
                iris = "409b8c" if cat else "a95629"
                ex = 3.44 * q
                ey = -1 + 4 * self.glance
                oval(c, ex, ey, 16.45, 19.3, grad(0, -13, 0, 20, "271633", iris, "f7bf5a"))
                oval(c, ex + 0.3, ey - 3, 11.42 if cat else 13.72, 15.86, "251528")
                dot(c, ex - 5, ey - 9, 5.7, "fffbe2")
                dot(c, ex + 7, ey - 4, 2.14, "ffffff")
                curve(c, [(-19, -3), (-20, -27, 11, -33, 20, -6)], "441d23", 3.4)
                c.restore()
        # Smile and nose
        apply(c, self.mx, 30)
        amt = 10 + 16 * self.smile + 0.8 * cos(10 * t)
        if self.smile > 0.12:
            shape(c, [(-23, 6), (0, 12, 21, 5), (14, amt + 12, -12, amt + 13, -23, 6)], "611f30")
            oval(c, 0, amt + 3, 10, 5, "e56668")
            if not cat and self.smile > 0.66:
                box(c, -10, 14, 20, 21 + 3 * sin(12 * t), 10, "f47a7b")
                line(c, 0, 16, 0, 24, "ac4b50", 1.4)
        for k in [-1, 1]:
            oval(c, k * 17, -3, 23, 16, grad(2, -18, 2, 14, "fff5db", w))
            curve(c, [(0, 5), (k * 8, 16, k * 24, 13, k * 29, 7)], "6f392c", 2)
            for j in range(3):
                dot(c, k * (22 + 7 * (j % 2)), -3 + 4 * (j - 1), 1.4, "b48869")
                if cat:
                    curve(
                        c,
                        [(k * 31, -1 + 5 * j), (k * 63, 4 * j - 8, k * (84 - 6 * j), -12 + 15 * j)],
                        "fff1c7",
                        1.3,
                    )
        line(c, 0, -4, 0, 6, "653320", 2)
        apply(c, 0, -7, 0, 0.61 if cat else 1)
        shape(
            c,
            [(-17, -9), (-15, -18, 16, -18, 18, -8), (20, 0, 8, 9, 1, 10), (-8, 9, -21, -1, -17, -9)],
            grad(0, -15, 0, 8, "ed9180" if cat else "663e3b", "a84243" if cat else "251420"),
            "582531",
            1.7,
        )
        oval(c, -4, -10, 6, 2, alpha("ffffff", 0.37))
        c.restore()
        c.restore()
