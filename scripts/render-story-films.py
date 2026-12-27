"""Rebuild Step 4 picture and music masters from licensed, unmodified camera files.
Usage: python scripts/render-story-films.py SOURCE_DIR OUTPUT_DIR [film-id ...]
Needs opencv-python, numpy and imageio-ffmpeg. See public/licenses/story-footage.md.
Each input is named by its source ID. Localized voices live on separate tracks.
"""
from pathlib import Path
import subprocess
import sys
import cv2
import imageio_ffmpeg
import numpy as np

FPS = 24
cv2.setNumThreads(1)

# End frame on the 24 fps timeline, take ID, inclusive source frames,
# and start/end framing (relative center x/y, optical scale).
FULL = (.5, .5, 1)
EDITS = {
    "one-more": [
        (128, 1556, 41, 168, (.54, .52, 1.11), FULL),
        (208, 1558, 78, 157, FULL, FULL),
        (387, 1552, 180, 358, (.48, .48, 1.04), (.45, .47, 1.14)),
        (534, 1557, 0, 146, FULL, FULL),
        (720, 1557, 147, 332, FULL, (.54, .624, 1.36)),
    ],
    "pinkie-promise": [
        (180, 1499, 370, 549, (.41, .55, 1.19), FULL),
        (216, 1494, 0, 35, FULL, FULL),
        (374, 1495, 48, 205, (.54, .515, 1.28), FULL),
        (500, 1494, 138, 263, (.49, .45, 1.48), (.49, .49, 1.94)),
        (720, 1496, 10, 242, FULL, (.455, .51, 1.11)),
    ],
    "last-treat": [
        (105, 41691000, 0, 129, (.5, .55, 1), (.50, .61, 1.08)),
        (235, 41691000, 130, 286, (.685, .61, 1.56), (.62, .615, 1.34)),
        (369, 41691000, 287, 456, (.5, .64, 1), (.5, .63, 1.02)),
        (519, 41691000, 457, 652, (.63, .635, 1.33), (.66, .62, 1.55)),
        (637, 41691000, 653, 783, (.5, .60, 1), (.5, .63, 1)),
        (720, 41691000, 784, 863, (.61, .645, 1.32), (.65, .66, 1.5)),
    ],
    "bell": [
        (127, 5478165, 4, 161, (.50, .54, 1.07), (.59, .52, 1.31)),
        (273, 5478165, 178, 356, (.53, .54, 1.17), FULL),
        (366, 5478165, 458, 573, (.53, .56, 1.18), (.60, .55, 1.28)),
        (505, 5478165, 618, 791, (.6, .55, 1.43), (.55, .54, 1.25)),
        (633, 5478165, 836, 993, (.56, .58, 1.2), (.50, .52, 1.08)),
        (720, 5478165, 1068, 1174, (.51, .56, 1.15), (.53, .53, 1.30)),
    ],
    "swing": [
        (48, 5544179, 1, 53, (.5, .51, 1.2), (.5, .53, 1)),
        (118, 5544179, 121, 205, (.50, .48, 1), (.5, .465, 1)),
        (224, 5544179, 206, 337, (.58, .47, 1.33), (.645, .49, 1.61)),
        (366, 5544179, 338, 479, (.60, .495, 1.44), (.56, .50, 1.19)),
        (524, 5544179, 484, 641, (.50, .475, 1.09), (.50, .54, 1)),
        (595, 5544179, 642, 729, (.50, .565, 1.12), (.50, .575, 1.24)),
        (720, 5544179, 730, 872, (.46, .566, 1.49), (.48, .56, 1.56)),
    ],
    "firefly": [
        (144, 3116737, 300, 449, (.47, .49, 1.11), (.445, .475, 1.21)),
        (289, 3116737, 450, 600, (.478, .505, 1.05), (.49, .55, 1.15)),
        (432, 3116737, 601, 749, (.524, .574, 1.30), (.52, .61, 1.42)),
        (573, 3116737, 750, 896, (.5, .525, 1.14), (.5, .50, 1.06)),
        (720, 3116737, 897, 1049, (.465, .47, 1.14), FULL),
    ],
}

# Music stem, cue in, poster frame.
SCORES = {
    "one-more": ("adventure", 36, 238),
    "pinkie-promise": ("gentle", 25, 355),
    "last-treat": ("playful", 7, 63),
    "firefly": ("lullaby", 15, 694),
    "bell": ("playful", 48, 252),
    "swing": ("disco", 58, 571),
}


def tone_curve(take):
    # Separate shadow lifts and highlight roll-off for the shaded river and backlit clearing.
    levels = [0, 25, 64, 128, 193, 239, 255]
    grade = [5, 22, 63, 135, 205, 245, 253]
    if take == 3116737:
        return np.array([np.interp(np.arange(256), levels, c) for c in (
            [16, 41, 76, 137, 210, 244, 253],
            [8, 21, 48, 107, 183, 225, 243],
            [3, 10, 32, 106, 206, 247, 255],
        )], dtype=np.uint8).T.copy()
    if take in (1494, 1495, 1496, 1558):
        grade = [5, 34, 96, 169, 217, 241, 251]
    if take in (1499, 5544179, 1557):
        grade = [5, 29, 77, 149, 211, 242, 250]
    base = np.interp(np.arange(256), levels, grade)
    return np.stack([base * .951 + 4, base, np.minimum(base * 1.04, 255)], 1).astype(np.uint8)


def ease(x):
    x = min(1., max(0., x))
    return x * x * (3 - 2 * x)


def crop(frame, size, view):
    w, h = size
    fh, fw = frame.shape[:2]
    cx, cy, zoom = view
    scale = min(fw / w, fh / h) / zoom
    x = np.clip(fw * cx - scale * w / 2, 0, fw - scale * w)
    y = np.clip(fh * cy - scale * h / 2, 0, fh - scale * h)
    if (fw, fh) == size and zoom == 1:
        return frame, (x, y, scale)
    matrix = np.array([[scale, 0, x], [0, scale, y]])
    return cv2.warpAffine(frame, matrix, size, flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP,
                          borderMode=cv2.BORDER_REPLICATE), (x, y, scale)


def lamp(frame, x, y, energy, radius, core):
    """Gaussian light falloff in a small ROI. Core disappears under the kitten's paws."""
    x, y = int(x), int(y)
    r = int(radius * 2.4)
    x1, x2 = max(0, x-r), min(frame.shape[1], x+r+1)
    y1, y2 = max(0, y-r), min(frame.shape[0], y+r+1)
    if x1 >= x2 or y1 >= y2:
        return
    j, i = np.ogrid[y1-y:y2-y, x1-x:x2-x]
    d = ((i*i + j*j) / (radius * radius)).astype(np.float32)
    glow = np.exp(-d * 1.1) * .32 + np.exp(-d * 8) * .78
    spot = np.exp(-d * 130) * core
    color = (glow[:, :, None] * np.array([.015, .64, 1.15], np.float32) +
             spot[:, :, None] * np.array([1.45, 2.1, 2.1], np.float32))
    roi = frame[y1:y2, x1:x2]
    roi[:] = np.minimum(255, roi + color * energy)


# The insect's route is in camera coordinates, following the actual eyeline, regardless of crop.
PATH = [(0, .226, .72), (2.6, .30, .66), (3.72, .60, .645), (5, .66, .52), (7, .61, .75),
        (9, .57, .66), (11, .61, .715), (13, .55, .79), (17.3, .554, .81),
        (18.1, .48, .73), (19.15, .30, .52), (19.72, .532, .74), (20.54, .735, .546), (21, .76, .48),
        (22.7, .756, .28), (24, .72, .4), (25.8, .82, .21), (27, .68, .33),
        (28, .607, .39), (30, .69, .27)]
LIGHTS = np.random.default_rng(42).uniform(size=(29, 5))


def lanterns(frame, transform, t):
    left, top, scale = transform
    a, b = next((a, b) for a, b in zip(PATH, PATH[1:]) if a[0] <= t <= b[0])
    f = ease((t-a[0])/(b[0]-a[0]))
    visible = 1 - ease((t-12.6)*2) + ease((t-17.55)*2)
    x = (a[1] + f*(b[1]-a[1]) + visible * .009*np.sin(t*6.1))*1920
    y = (a[2] + f*(b[2]-a[2]) + visible * .015*np.cos(t*5.7))*1080
    lamp(frame, (x-left)/scale, (y-top)/scale, (148 + 42*np.cos(5*t)),
         54 + (1-visible)*54, visible)
    if t < 24:
        return
    for u, v, z, phase, delay in LIGHTS:
        px = .05 + u*.91 + .022*np.sin(t+phase*6)
        py = .1 + .78*v - .022*(t-24) + .014*np.cos(t*2+phase*6)
        if px < .49 and py < .6:
            continue
        energy = ease((t-24-delay*3)*1.65) * (100+75*np.sin(t*(2+z)+phase*6))
        lamp(frame, (px*1920-left)/scale, (py*1080-top)/scale, energy, 12+z*24, .77)


def frames(film, raw, size):
    start = 0
    for end, take, first, last, a, b in EDITS[film]:
        cap = cv2.VideoCapture(str(raw / f"{take}.mp4"))
        cap.set(cv2.CAP_PROP_POS_FRAMES, first)
        lut = tone_curve(take).reshape(256, 1, 3)
        pos = first-1
        try:
            for k in range(start, end):
                p = (k-start)/(end-start-1)
                target = round(first + p*(last-first))
                while pos < target:
                    ok, src = cap.read()
                    if not ok:
                        raise RuntimeError(f"Missing {take} frame {pos+1}")
                    pos += 1
                view = [u + (v-u)*ease(p) for u, v in zip(a, b)]
                image, transform = crop(src, size, view)
                image = cv2.LUT(image, lut)
                if take == 1558:
                    image = cv2.flip(image, 1)
                if film == "firefly":
                    lanterns(image, transform, k/FPS)
                yield image
        finally:
            cap.release()
        start = end


def render(film, raw, out):
    track, cue, cover = SCORES[film]
    size = (864, 1080) if film in ("swing", "last-treat") else (1280, 720)
    with subprocess.Popen([
        imageio_ffmpeg.get_ffmpeg_exe(), "-hide_banner", "-loglevel", "error", "-y",
        "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", "%dx%d" % size,
        "-framerate", str(FPS), "-i", "pipe:0", "-ss", str(cue),
        "-t", "30", "-i", f"public/music/{track}.m4a", "-map", "0:v", "-map", "1:a",
        "-af", "volume=-9dB,afade=in:d=0.45,afade=out:st=28.3:d=1.7,apad,atrim=end=30",
        "-c:a", "aac", "-b:a", "128k", "-c:v", "libx264", "-preset", "fast",
        "-threads", "4", "-crf", "19", "-maxrate", "2800k", "-bufsize", "4800k",
        "-pix_fmt", "yuv420p", "-g", "48", "-movflags", "+faststart", str(out/f"{film}.mp4")
    ], stdin=subprocess.PIPE) as encoder:
        for number, frame in enumerate(frames(film, raw, size)):
            if number == cover:
                cv2.imwrite(str(out/f"{film}.webp"), frame, [cv2.IMWRITE_WEBP_QUALITY, 88])
            encoder.stdin.write(frame)
        encoder.stdin.close()
        if encoder.wait() or number != 719:
            raise RuntimeError(f"Encoding failed for {film}")
    print(film, "rendered", flush=True)


if __name__ == "__main__":
    source, destination = map(Path, sys.argv[1:3])
    destination.mkdir(parents=True, exist_ok=True)
    for movie in sys.argv[3:] or EDITS:
        render(movie, source, destination)
