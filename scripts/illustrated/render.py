"""Render the Step 4 shorts offline at 24 fps. See README.md for the shot index and CLI."""

import subprocess as sp, time, sys
from stage import *
import imageio_ffmpeg as ff
import numpy as np
import cv2

cv2.setNumThreads(1)


def frame(surf, scene, i, cat, t, width):
    bg, fore, night, place = scene
    c = surf.getCanvas()
    c.clear(col("f8bd72"))
    apply(c, 0, 0, 0, width / 540)
    # A moving camera with separate focal planes and animated foreground flecks.
    d = (i * 5 + cat * 3) % 7
    k = seg(
        t,
        (0, 1.354 + 0.035 * d),
        (4.8, 1.032),
        (9.36, 1.097),
        (12.1, 1.14 + 0.02 * d),
        (16.21, 1.018),
        (20.4, 1.052),
        (24, 1.121),
        (29.96, 1.43 if i not in [5, 7, 13, 18, 20, 22] else 1.16),
    )
    if i in [1, 4, 5, 14, 18, 20]:
        k -= 0.095 * hold(t, 0, 0.5, 5, 6.6) + 0.13 * hold(t, 17, 20, 24, 27)
    k = max(1.0, k)
    focus = 257 + 21 * sin(0.41 * t + d)
    y = 513 + 33 * sin(t * 0.41 + d * 2)
    startx = [
        138,
        116,
        119,
        94,
        118,
        171,
        155,
        72,
        130,
        112,
        125,
        133,
        123,
        132,
        126,
        134,
        139,
        128,
        135,
        110,
        168,
        139,
        107,
        122,
    ][i]
    focus = lerp(startx + 66, focus, ease(0.6, 4.82, t))
    focus = lerp(focus, 254, ease(25, 29, t))
    y = lerp(y, 536, ease(25, 29, t))
    if i >= 8:
        focus = lerp(focus, 385 if i == 10 else (340 if i == 12 else 312), ease(18, 25, t))
        if i in (9, 12, 14, 15, 22):
            k = min(k, 1.18)
    if i in (1, 4, 5, 14, 18, 20):
        y -= 87 * hold(t, 17, 20, 24, 27)
    if mirror(cat, i):
        c.translate(540, 0)
        c.scale(-1, 1)
    c.translate(270, 480)
    c.scale(k, k)
    c.translate(-focus, -y)
    stamp(c, bg, -150 + (focus - 270) * 0.78, -150 + (y - 480) * 0.29, 2 / 3)
    floaters(c, t, i, night)
    s = Scene(c, t, i, cat)
    if i < 4:
        party(s)
    elif i < 8:
        memory(s)
    elif i < 12:
        home(s)
    elif i < 16:
        day(s)
    elif i < 20:
        harvest(s)
    else:
        journey(s)
    s.finish()
    stamp(c, fore, -150 + 13 * sin(t * 0.731 + d), -40 + 2 * cos(t * 1.42))
    floaters(c, t, i, night, True)

    c.restore()


def slate(i, cat, width):
    return paint(i, cat), sk.Surface(width, round(width * 16 / 9))


def stills(indexes, width, times, name="sheet"):
    sheet = sk.Surface(width * len(times), round(width * 16 / 9) * len(indexes))
    c = sheet.getCanvas()
    for j, (i, cat) in enumerate(indexes):
        sc, s = slate(i, cat, width)
        for f, t in enumerate(times):
            frame(s, sc, i, cat, float(t), width)
            c.drawImage(img(s), width * f, j * s.height())
    img(sheet).save(str(WORK / (name + ".jpg")), sk.kJPEG, 94)


def movie(i, cat, width, limit, threads, poster_only=False):
    folder = BASE / "public" / "teasers" / ("cat" if cat else "dog") if limit == 720 else WORK
    name = film_id(i, cat)
    which = folder / name
    sc, surf = slate(i, cat, width)
    score = [
        "playful",
        "adventure",
        "playful",
        "disco",
        "gentle",
        "lullaby",
        "gentle",
        "lullaby",
        "gentle",
        "playful",
        "lullaby",
        "lofi",
        "adventure",
        "gentle",
        "playful",
        "lofi",
        "adventure",
        "playful",
        "disco",
        "gentle",
        "adventure",
        "lofi",
        "gentle",
        "lullaby",
    ][i]
    # Choose different musical phrases for each film, then fade and master the existing track.
    start = round((i * 13 + cat * 47) % 121, 2)
    mm = BASE / "public/music" / (score + ".m4a")
    temp = WORK / (name + "-work.mp4")
    cmd = [
        ff.get_ffmpeg_exe(),
        "-nostdin",
        "-v",
        "error",
        "-y",
        "-f",
        "rawvideo",
        "-pixel_format",
        "bgra",
        "-video_size",
        str(width) + "x" + str(surf.height()),
        "-framerate",
        "24",
        "-i",
        "pipe:0",
        "-ss",
        str(start),
        "-t",
        "30",
        "-i",
        str(mm),
        "-map",
        "0:v:0",
        "-map",
        "1:a:0",
        "-filter_threads",
        "1",
        "-vf",
        "scale=out_color_matrix=bt709:flags=bilinear",
        "-colorspace",
        "bt709",
        "-color_primaries",
        "bt709",
        "-color_trc",
        "bt709",
        "-pix_fmt",
        "yuv420p",
        "-c:v",
        "libx264",
        "-crf",
        "21",
        "-preset",
        "veryfast",
        "-threads",
        str(threads),
        "-g",
        "48",
        "-af",
        "afade=t=in:st=0:d=0.48,afade=t=out:st=28.44:d=1.56",
        "-c:a",
        "aac",
        "-b:a",
        "96k",
        "-movflags",
        "+faststart",
        "-t",
        str(limit / 24),
        str(temp),
    ]
    buf = np.empty((surf.height(), width, 4), np.uint8)
    poster = [
        18.24,
        10.24,
        21,
        15.57,
        4,
        22,
        24.31,
        23.6,
        23,
        10.4,
        25,
        20,
        12,
        16,
        9,
        23,
        21,
        9,
        6,
        22,
        15,
        22,
        15,
        24,
    ][i]

    def draw(n):
        frame(surf, sc, i, cat, n / 24, width)
        if not surf.readPixels(sk.ImageInfo.MakeN32Premul(width, surf.height()), buf, buf.strides[0], 0, 0):
            raise RuntimeError("Failed to read pixels for " + name)
        if n == round(24 * poster):
            still = cv2.resize(buf[:, :, :3], (540, 960), interpolation=cv2.INTER_AREA)
            if not cv2.imwrite(str(which) + ".webp", still, [cv2.IMWRITE_WEBP_QUALITY, 89]):
                raise RuntimeError("Failed to save the poster for " + name)

    if poster_only:
        draw(round(24 * poster))
        return
    with sp.Popen(cmd, stdin=sp.PIPE) as proc:
        for n in range(limit):
            draw(n)
            proc.stdin.write(buf.data)
    if proc.returncode:
        raise RuntimeError(proc.returncode)
    temp.replace(str(which) + ".mp4")


if __name__ == "__main__":
    if len(sys.argv) < 4 or sys.argv[1] not in ("films", "posters", "stills"):
        sys.exit("Usage: render.py {films|posters|stills} START STOP [WIDTH TIME ...]")
    mode = sys.argv[1]
    start = int(sys.argv[2])
    end = int(sys.argv[3])
    tic = time.time()
    if not 0 <= start < end <= 48:
        sys.exit("Use an index range from 0 to 48, stop excluded")
    WORK.mkdir(parents=True, exist_ok=True)
    if mode == "stills":
        stills([(k // 2, k % 2) for k in range(start, end)], int(sys.argv[4]), sys.argv[5:])
    else:
        for k in range(start, end):
            before = time.time()
            movie(k // 2, k % 2, 720, 720, 2, mode == "posters")
            print(
                k,
                film_id(k // 2, k % 2),
                round(time.time() - before, 2),
                round(time.time() - tic, 2),
                flush=True,
            )
