"""Painted backgrounds, foreground borders, and moving light."""

from ink import *

SETS = [
    "bakery",
    "terrace",
    "table",
    "festival",
    "glade",
    "stars",
    "garden",
    "tide",
    "foyer",
    "park",
    "nook",
    "porch",
    "pond",
    "post",
    "hill",
    "shop",
    "squash",
    "porch",
    "witch",
    "way",
    "stars",
    "isle",
    "pond",
    "snow",
]


def leaf(c, x, y, s, ang, hue):
    apply(c, x, y, ang, s)
    shape(c, [(0, 0), (-7, -10, -2, -20, 7, -23), (15, -8, 10, -4, 0, 0)], hue)
    curve(c, [(0, 0), (6, -8, 6, -18)], alpha("ffdb77", 0.31), 1.05)
    c.restore()


def pine(c, x, y, h, a, b):
    line(c, x, y, x, y - h, "795147", h / 21)
    for i in range(4):
        w = (0.29 - 0.04 * i) * h
        z = y - h * (0.08 + 0.19 * i)
        shape(c, [(x - w, z), (x, z - h * 0.35), (x + w, z), (x, z + 8)], mix(a, b, 0.24 * i))


def house(c, x, y, s, night=False):
    apply(c, x, y, 0, s)
    box(c, -122, -142, 244, 142, 5, "ab5960" if night else "e2a86f")
    shape(c, [(-150, -130), (0, -252), (152, -130)], "924a57")
    for k in range(4):
        curve(
            c, [(-145 + k * 28, -131 - k * 23), (0, -128 - k * 23, 145 - k * 28, -131 - k * 23)], "c66c5e", 4
        )
    for k in (-1, 1):
        box(c, k * 72 - 23, -98, 46, 53, 3, "ffd274", "884647", 4)
        line(c, k * 72, -96, k * 72, -48, "9e5e50", 3)
        if night:
            glow(c, k * 72, -76, 78, "ffbf31")
    box(c, -22, -88, 44, 88, 15, "4e465a")
    dot(c, 14, -42, 5, "ffdf72")
    c.restore()


def tree(c, x, y, r, colors, R):
    apply(c, x, y, 0, r)
    shape(
        c,
        [(-45, 13), (-5, -92, -49, -212, -31, -378), (11, -403), (23, -260, -10, -80, 49, 7)],
        grad(-33, 0, 19, 0, "573142", "84403b", "af6349"),
    )
    for i in range(9):
        x = R.uniform(-164, 164)
        y = R.uniform(-325, -228)
        curve(c, [(0, -136), (x * 0.38, -249, x, y)], "744140", 14)
        dot(c, x, y, R.randint(42, 97), colors[i % 3])
    for i in range(184):
        x = R.randint(-199, 199)
        y = R.randint(-385, -206) + abs(x) * 0.08
        dot(c, x, y, R.randint(4, 28), colors[i % len(colors)])
    c.restore()


def plate(c, x, y, r, color):
    oval(c, x, y, r, r * 0.19, "623b49")
    oval(c, x, y - 3, r, r * 0.19, color)


def skyroom(c, R, night, autumn, scene, cat):
    if night:
        hues = ["181a42", "52366b", "bd6176", "ffae78"]
        sun = "ffefbd"
    elif scene in ("tide", "hill", "post", "terrace") or autumn:
        hues = ["685181", "eb7e6c", "ffcb79", "f7c987"]
        sun = "fff2a3"
    elif cat:
        hues = ["267f96", "79c0bc", "ffe09f", "ffbf73"]
        sun = "fff6b5"
    else:
        hues = ["5995bc", "a7d3dd", "ffefa5", "ffcb77"]
        sun = "fffbd5"
    fill(c, grad(0, -85, 0, 576, *hues))
    if night:
        for j in range(231):
            x = R.uniform(-90, 670)
            y = R.uniform(-10, 430)
            dot(c, x, y, R.uniform(0.46, 1.87), alpha("ffe9ad", R.uniform(0.4, 0.94)))
            if j % 15 == 1:
                twinkle(c, x, y, 7)
    sx = 122 if cat else 415
    if scene == "tide":
        sx = 303
    sy = 185 if night else 309
    if scene == "stars":
        sy = 130
    if not night:
        for j in range(7):
            x = R.uniform(-60, 600)
            y = R.uniform(38, 315)
            for i in range(9):
                oval(
                    c,
                    x + R.uniform(-86, 95),
                    y + R.uniform(-13, 14),
                    R.randint(28, 78),
                    R.randint(9, 32),
                    alpha("fff7d1", 0.26),
                )
    glow(c, sx, sy, 254, sun, 0.64)
    dot(c, sx, sy, 59 if night else 69, sun)
    if night:
        for x, y, w in ((-29, 15, 9), (18, -26, 13), (27, -8, 5), (-14, -3, 6)):
            dot(c, sx + x, sy + y, w, "f7dcaa")
    for i in range(3):
        y = 355 + 56 * i
        hue = (
            ["82426e", "593465", "322850"]
            if night
            else ["d8a179", "b69e76", "788362"] if autumn else ["a7a894", "7e9b86", "427b71"]
        )[i]
        for j in range(5):
            oval(c, j * 229 - 152, y + R.randint(40, 93), R.randint(151, 278), R.randint(60, 116), hue)
        box(c, -255, y + 66, 1052, 268, 0, hue)
        if i == 1:
            for j in range(40):
                x = R.uniform(-96, 660)
                pine(c, x, 509, R.uniform(60, 128), hue, mix(hue, "fbe3a7", 0.13))
    if scene in ["squash", "way", "porch", "hill", "festival"]:
        for j in range(5):
            house(c, 147 * j - 32, 501 + R.uniform(-17, 19), R.uniform(0.38, 0.76), night)
    if scene in ["tide", "isle", "pond"]:
        box(
            c,
            -202,
            428,
            992,
            217,
            0,
            grad(0, 421, 0, 615, "fff1a6" if scene == "tide" else "84c9bf", "317d89", "95d4b4"),
        )
        for j in range(300):
            x = R.uniform(-90, 609)
            y = R.uniform(435, 609)
            oval(
                c,
                x,
                y,
                R.uniform(4, 28),
                R.uniform(0.5, 2.3),
                alpha("fff3ac", 0.52 if abs(x - sx) < 80 else 0.29),
            )
        if scene != "pond":
            for j in range(3):
                x = 55 + 210 * j
                y = R.randint(449, 492)
                shape(c, [(x, y), (x, y - 46), (x + 28, y)], "fff6de")
                box(c, x - 6, y, 44, 7, 3, "b7613c")
    if scene not in ("tide", "isle", "snow", "stars"):
        pal = (
            ["5e3054", "983655", "cf5545", "f59536", "ffb53e"]
            if autumn
            else ["164944", "236052", "6e9339", "9fbc51", "f7d56a"]
        )
        if night and not autumn:
            pal = ["242249", "2e3457", "2f4760", "496274", "7ea387"]
        if scene == "garden":
            pal = ["823d4f", "b84c55", "da6273", "ff947e", "ffc695"]
        for x in [-21, 592]:
            tree(c, x, 573, R.uniform(0.96, 1.47), pal, R)
            for i in range(31):
                cx = x + R.uniform(-118, 116)
                cy = R.uniform(472, 598)
                dot(c, cx, cy, R.uniform(18, 59), pal[i % 4])
                if i % 3:
                    flower(c, cx, cy, 7, R.choice(["ffef95", "ffb99a", "ffbd65"]))
    if scene in ("snow", "stars"):
        for j in range(15):
            pine(
                c,
                R.choice([R.uniform(-112, 140), R.uniform(390, 670)]),
                617,
                R.uniform(160, 410),
                "284862" if night else "3a6a69",
                "4c667b" if night else "d1e3da",
            )
    if not night:
        glow(c, sx, sy, 354, "ffd77c", 0.49)


def interior(c, R, night, scene, cat):
    floor = "bd6b4c"
    wall = "507469" if cat else "995558"
    box(c, -160, -152, 866, 790, 0, grad(-100, 200, 653, 336, wall, "ffc37c", wall))
    for j in range(-4, 22):
        x = 35 * j
        line(c, x, 0, x, 557, alpha("743a3a", 0.12), 2)
        for i in range(3):
            star(c, x + 17, 186 + 84 * i, 6, alpha("ffecaa", 0.31), 4)
    box(c, -100, 502, 780, 98, 2, "77373a")
    box(c, -100, 498, 780, 12, 5, "944c3c")
    # Deep arched sash and garden beyond
    x = 265 if scene != "foyer" else 70
    y = 99
    apply(c, x, y)
    box(c, -194, -8, 388, 419, 149, "713a39")
    box(c, -189, 146, 380, 266, 0, "713a39")
    box(c, -170, 10, 340, 364, 155, "ffce77")
    box(c, -170, 99, 340, 274, 0, grad(0, 85, 0, 350, "ffce77", "fff0af", "ffcd72"))
    for i in range(129):
        xx = R.uniform(-150, 150)
        yy = R.uniform(213, 352)
        if abs(xx) < 60 and yy < 312:
            continue
        dot(
            c,
            xx,
            yy,
            R.uniform(7, 28),
            alpha(R.choice(["d58731", "92a546", "617845", "dba440", "fff976"]), 0.65),
        )
    line(c, -170, 159, 170, 159, "a35e40", 12)
    line(c, 0, 11, 0, 382, "985137", 17)
    for k in (-1, 1):
        line(c, k * 100, 45, k * 100, 382, "ab6042", 10)
        apply(c, 0, 0, 0, k, 1)
        shape(
            c,
            [
                (66, -54),
                (114, 63, 100, 164, 197, 232),
                (145, 300, 154, 342, 146, 421),
                (249, 433),
                (269, -55),
            ],
            grad(134, 211, 243, 207, "e87742", "ac3b37", "7d2d3b"),
        )
        curve(c, [(117, -46), (201, 73, 103, 130, 207, 245)], "f39e55", 5)
        line(c, 173, 219, 230, 213, "efb859", 15)
        c.restore()
    box(c, -216, 366, 432, 31, 9, grad(0, 366, 0, 397, "ffb760", "94412d"))
    glow(c, -51, 208, 270, "ffe38a", 0.46)
    c.restore()
    if scene == "foyer":
        box(c, 235, 42, 341, 601, 48, "6b3a30")
        box(c, 251, 56, 310, 562, 40, "245157")
        for j in (0, 1):
            for i in (0, 1):
                box(c, 272 + 128 * i, 98 + 258 * j, 116, 209, 18, "326261", "174449", 4)
        dot(c, 303, 314, 23, "915035")
        dot(c, 303, 309, 18, "f6c667")
        dot(c, 299, 303, 6, "fff9af")
    if scene in ("bakery", "table", "shop", "nook"):
        for k in [51, 498]:
            box(c, k - 54, 490, 124, 13, 6, "663539")
            box(c, k - 45, 447, 89, 46, 7, "ac5941")
            for i in range(10):
                x = k + R.uniform(-59, 59)
                y = R.uniform(310, 426)
                line(c, k, 461, x, y, "557533", 4)
                leaf(c, x, y + 37, 1.31, R.uniform(-45, 43), "46663a")
                flower(c, x, y, 19, R.choice(["ffede1", "fb7e72", "ffc32d", "dd454a"]))


def bunting(c, R, night):
    curve(c, [(-100, 33), (233, 292, 690, 34)], "582e32", 3)
    hues = ["e6413e", "e89527", "ffe5a0", "42898c", "dc574a"]
    for j in range(14):
        t = (j + 1) / 16
        x = lerp(lerp(-100, 233, t), lerp(233, 690, t), t)
        y = 33 + t * (1 - t) * 518
        apply(c, x, y, (0.5 - t) * 72)
        if night:
            line(c, 0, 0, 0, 21, "392343")
            glow(c, 0, 30, 63, "ffb64a", 0.69)
            oval(c, 0, 28, 8, 12, "ffef92")
        else:
            shape(c, [(-17, 0), (18, 0), (0, 51)], hues[j % 5])
            star(c, 0, 14, 8, "fff7c4")
        c.restore()


def paint(index, cat):
    R = random.Random(384 + index * 17 + int(cat) * 59)
    scene = SETS[index]
    inside = scene in ("bakery", "table", "shop", "foyer", "nook")
    night = scene in ("glade", "stars", "squash", "witch", "way", "porch")
    autumn = index in (11, 16, 17, 18, 19)
    snow = scene == "snow"
    s = sk.Surface(1260, 1800)
    c = s.getCanvas()
    c.scale(1.5, 1.5)
    c.translate(150, 150)
    skyroom(c, R, night, autumn, scene, cat)
    if inside:
        interior(c, R, night, scene, cat)
    if index in [0, 1, 2, 3, 11, 16, 17, 18, 19]:
        bunting(c, R, night)
    shore = scene in ("isle", "tide")
    hues = (
        ["46253c", "a2493b", "5c2741"]
        if autumn
        else (
            ["233554", "576680", "1a1c37"]
            if night
            else (
                ["ffdda0", "faba71", "d4835c"]
                if shore
                else ["ddecec", "fffbee", "88a9ba"] if snow else ["6b8b34", "b4b145", "416233"]
            )
        )
    )
    floor = 546 if inside else 564
    if inside:
        box(c, -170, floor, 900, 556, 0, grad(0, 557, 0, 950, "934239", "d8804b", "ea9353", "943d36"))
        for k in range(12):
            line(c, -153, floor + k * 44, 712, floor + k * 44, alpha("662338", 0.38), 2)
        for k in range(-8, 9):
            line(c, 270 + 57 * k, floor, 270 + 157 * k, 1040, alpha("6b2f31", 0.41), 2)
        for k in range(154):
            oval(
                c,
                R.uniform(-84, 632),
                R.uniform(560, 1022),
                R.uniform(1, 45),
                R.uniform(0.5, 2),
                alpha("fde096", 0.14),
            )
        rug = "a3393e" if cat else "33746d"
        oval(c, 224, 744, 361, 115, rug)
        oval(c, 224, 744, 339, 104, mix(rug, "ffbc60", 0.06), "f6c87b", 4)
        oval(c, 224, 744, 321, 95, mix(rug, "191731", 0.05), "ffe19e", 2)
    else:
        box(c, -155, 589, 900, 445, 0, grad(0, 575, 0, 975, *hues))
        for i in range(74):
            x = R.uniform(-162, 730)
            oval(c, x, 590, R.randint(8, 56), R.randint(7, 26), hues[0])
        for i in range(1285):
            x, y = R.uniform(-132, 664), R.uniform(583, 973)
            r = R.uniform(1, 21)
            oval(c, x, y, r, R.uniform(1, 3), alpha(R.choice(["fff695", hues[0], hues[2]]), 0.54))
        pathHue = "a54d40" if autumn else "82708b" if night else "fff9f4" if snow else "f4be72"
        oval(
            c,
            240,
            739,
            401,
            114,
            grad(0, 630, 0, 864, alpha(pathHue, 0.38), alpha(pathHue, 0.91), alpha(pathHue, 0.47)),
        )
        for i in range(133):
            x, y = R.uniform(-100, 608), R.uniform(668, 809)
            oval(c, x, y, R.uniform(1, 10), R.uniform(0.45, 1.94), alpha(R.choice([hues[0], "fff6aa"]), 0.38))
        if not snow and not shore:
            for i in range(132):
                x = R.uniform(-146, 715)
                y = R.uniform(583, 645)
                line(c, x, y, x + 2, y - 15, hues[0], 2)
                flower(
                    c,
                    x,
                    y - 15,
                    R.uniform(2, 9),
                    (
                        R.choice(["fff5ab", "ffb927", "fa7572", "eccda1"])
                        if not night
                        else R.choice(["db6183", "fe8d37", "bcb1e4"])
                    ),
                )
    if not night:
        for x in [-37, 15, 67, 179, 207]:
            shape(
                c,
                [(x, 37), (x + 54, 55), (x + 551, 864), (x + 424, 901)],
                grad(0, 60, 0, 905, alpha("fff1a0", 0), alpha("ffea97", 0.132), alpha("ffe697", 0.033)),
            )
        glow(c, 79, 221, 364, "ffdd7b", 0.33)
    fg = sk.Surface(840, 1056)
    a = fg.getCanvas()
    a.translate(150, 44)
    if not inside:
        for j in range(270):
            x = R.uniform(-120, 660)
            y = R.uniform(867, 1150) - 0.00094 * (x - 270) ** 2
            cl = R.choice(["183d44", "36603f", "95a93d"] if not night else ["261c36", "422345", "633149"])
            if snow:
                cl = R.choice(["a4c5dd", "e6f5f5"])
            if shore:
                cl = R.choice(["ae5e56", "edaf63"])
            leaf(a, x, y, R.uniform(1, 4), R.uniform(-60, 52), cl)
            if j % 4 == 0 and not snow:
                flower(a, x, y - 46, R.uniform(6, 24), R.choice(["fff7db", "ffbf37", "e75c52", "efa653"]))

    # atmospheric depth
    def softened(surface, sigma):
        out = sk.Surface(surface.width(), surface.height())
        p = sk.Paint(ImageFilter=sk.ImageFilters.Blur(sigma, sigma))
        out.getCanvas().drawImage(img(surface), 0, 0, sk.SamplingOptions(), p)
        return img(out)

    glow(c, 0 if not cat else 500, 295, 456, "ffde83", 0.12 if night else 0.20)
    return softened(s, 1.72), softened(fg, 2.12), night, scene


def floaters(c, t, ix, night, front=False):
    for j in range(19 if front else 42):
        x = (ix * 87 + j * 157.35 + 21 * sin(j + t * 0.83) + 14 * t) % 680 - 70
        y = (j * 63.58 + ix * 17 - t * (15 + 3 * cos(j)) * (1 if ix != 23 else -1)) % 1010 - 28
        r = 0.56 + 0.44 * cos(t * 2.9 + j * 3)
        if ix == 23:
            dot(c, x, y, 2.9 if front else 4.82, alpha("ffffff", 0.33 + r * 0.67))
        elif night:
            if not front:
                glow(c, x, y, 13 + 8 * r, "ffcc48", 0.28 * r)
            dot(c, x, y, 1.2 + 1.48 * r, alpha("ffe36a", r))
        elif front:
            dot(c, x, y, 2.1 * r, alpha("ffeca9", 0.7 * r))
        else:
            dot(c, x, y, 2.5 + 2 * r, alpha("fffadb", 0.49 * r))
