"""Generate original placeholder media for ZORX MEDIA (Phase 1).

Abstract geometry only: no third-party material. Needs Pillow and ffmpeg.
Output: public/placeholder/{stills,loops,objects}
"""
import math, subprocess
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent / "public" / "placeholder"
INK, PAPER = (17, 18, 16), (243, 242, 237)
PALETTES = {
    "orbit": [(11, 122, 75), (233, 196, 60), (243, 242, 237)],
    "fold": [(196, 69, 105), (250, 214, 220), (17, 18, 16)],
    "signal": [(17, 18, 16), (243, 242, 237), (238, 108, 43)],
    "tide": [(27, 94, 117), (190, 226, 224), (233, 196, 60)],
    "stack": [(233, 196, 60), (17, 18, 16), (196, 69, 105)],
    "lens": [(88, 54, 99), (238, 108, 43), (243, 242, 237)],
}
SS = 2  # supersampling


def frame(name, t, w, h):
    """One frame. t runs 0..1 and wraps, so every loop is seamless."""
    a, b, c = PALETTES[name]
    W, H = w * SS, h * SS
    im = Image.new("RGB", (W, H), a)
    d = ImageDraw.Draw(im)
    s, cx, cy, tau = min(W, H), W / 2, H / 2, math.tau * t
    disc = lambda x, y, r, f: d.ellipse([x - r, y - r, x + r, y + r], fill=f)
    if name == "orbit":
        disc(cx, cy, s * .36, b)
        for k in range(3):
            ang = tau + k * math.tau / 3
            disc(cx + math.cos(ang) * s * .36, cy + math.sin(ang) * s * .36, s * .13, c if k else INK)
    elif name == "fold":
        n = 9
        for k in range(-1, n + 1):
            x = (k + t * 2) * W / n
            if k % 2 == 0:
                lean = math.sin(tau + k) * W * .03
                d.polygon([(x, 0), (x + W / n, 0), (x + W / n + lean, H), (x + lean, H)], fill=b)
        disc(cx, cy, s * (.24 + .03 * math.sin(tau)), c)
    elif name == "signal":
        n = 28
        for k in range(n):
            x = (k + .5) * W / n
            amp = H * (.08 + .3 * abs(math.sin(k * .45 + tau)) * abs(math.sin(k * .17 + 1)))
            d.rounded_rectangle([x - W / n * .28, cy - amp, x + W / n * .28, cy + amp], W / n * .28, fill=c if k % 7 == 3 else b)
    elif name == "tide":
        disc(W * .7, H * (.34 + .04 * math.sin(tau)), s * .17, c)
        for k in range(4):
            y0 = H * (.5 + k * .13)
            pts = [(x, y0 + math.sin(x / W * math.tau * (1 + k % 2) + tau * (1 if k % 2 else -1) + k) * H * .05) for x in range(0, W + 40, 40)]
            m = k / 3
            col = tuple(int(b[i] * (1 - m) + a[i] * m * .55) for i in range(3))
            d.polygon(pts + [(W, H), (0, H)], fill=col)
    elif name == "stack":
        for k in range(5):
            size = s * (.78 - k * .14)
            rot = math.radians(12 * k) + math.sin(tau + k * .5) * .22
            pts = [(cx + math.cos(rot + q) * size / 1.6, cy + math.sin(rot + q) * size / 1.6) for q in (math.pi / 4 + i * math.pi / 2 for i in range(4))]
            d.polygon(pts, fill=[b, c, PAPER, b, a][k])
    elif name == "lens":
        for k in range(7, 0, -1):
            r = s * (.07 * k + .012 * math.sin(tau + k))
            off = math.sin(tau) * s * .02 * (7 - k)
            disc(cx + off, cy, r, [a, b, c][k % 3] if k != 7 else b)
    return im.resize((w, h), Image.LANCZOS)


def stills():
    out = ROOT / "stills"; out.mkdir(parents=True, exist_ok=True)
    for n in PALETTES:
        frame(n, 0, 1600, 1000).save(out / f"{n}.webp", quality=82, method=6)
        frame(n, 0, 900, 1200).save(out / f"{n}-tall.webp", quality=82, method=6)


def loop(name, w, h, out, secs=4, fps=24, crf=27):
    cmd = ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{w}x{h}", "-r", str(fps), "-i", "-",
           "-an", "-c:v", "libx264", "-preset", "slow", "-crf", str(crf), "-vf", "scale=out_color_matrix=bt709:out_range=tv", "-x264-params", "colorprim=bt709:transfer=iec61966-2-1:colormatrix=bt709:range=tv",
           "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(out)]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    n = secs * fps
    for i in range(n):
        p.stdin.write(frame(name, i / n, w, h).tobytes())
    p.stdin.close(); p.wait()


def loops():
    out = ROOT / "loops"; out.mkdir(parents=True, exist_ok=True)
    for n in PALETTES:
        loop(n, 960, 600, out / f"{n}.mp4")
        loop(n, 450, 600, out / f"{n}-phone.mp4", crf=29)
    # Film: every composition in turn, with a quiet tone so sound can be tested.
    lst = out / "list.txt"
    for n in PALETTES: loop(n, 1280, 800, out / f"_{n}.mp4")
    lst.write_text("".join(f"file '_{n}.mp4'\n" for n in PALETTES))
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", str(lst), "-f", "lavfi", "-i", "sine=frequency=196:duration=24",
                    "-filter:a", "volume=0.12,tremolo=f=0.5:d=0.6", "-c:v", "copy", "-c:a", "aac", "-b:a", "64k", "-shortest", "-movflags", "+faststart", str(out / "film.mp4")], check=True)
    for n in PALETTES: (out / f"_{n}.mp4").unlink()
    lst.unlink()


def objects():
    """Die-cut tools of the trade: shape once as a fat white edge, once as artwork."""
    G, Y, P, O, T, K, W = "#0B7A4B", "#E9C43C", "#C44569", "#EE6C2B", "#1B5E75", "#111210", "#F3F2ED"
    art = {
        "frame": (240, 180, f'<rect x="20" y="20" width="200" height="140" rx="10" fill="{K}"/><rect x="48" y="38" width="144" height="104" fill="{Y}"/><circle cx="120" cy="90" r="34" fill="{P}"/>' + "".join(f'<rect x="{x}" y="{y}" width="12" height="14" rx="3" fill="{W}"/>' for x in (28, 200) for y in (34, 64, 94, 124))),
        "cursor": (170, 210, f'<path d="M30 22v142l36-32 25 56 30-13-25-54h48z" fill="{G}"/>'),
        "play": (200, 200, f'<circle cx="100" cy="100" r="78" fill="{O}"/><path d="M80 62l62 38-62 38z" fill="{W}"/>'),
        "bars": (230, 170, f'<rect x="20" y="20" width="190" height="130" rx="8" fill="{K}"/>' + "".join(f'<rect x="{32 + i * 28}" y="32" width="28" height="{82 if i % 2 else 106}" fill="{c}"/>' for i, c in enumerate([W, Y, T, G, P, O]))),
        "curve": (240, 190, f'<path d="M34 150C34 40 206 150 206 40" fill="none" stroke="{P}" stroke-width="16" stroke-linecap="round"/><path d="M34 150V60M206 40v90" stroke="{K}" stroke-width="5"/><rect x="20" y="136" width="28" height="28" fill="{K}"/><rect x="192" y="26" width="28" height="28" fill="{K}"/><circle cx="34" cy="58" r="12" fill="{Y}"/><circle cx="206" cy="132" r="12" fill="{Y}"/>'),
        "aperture": (200, 200, f'<circle cx="100" cy="100" r="78" fill="{K}"/>' + "".join(f'<path d="M100 100L{100 + 70 * math.cos(math.radians(a)):.0f} {100 + 70 * math.sin(math.radians(a)):.0f}A70 70 0 0 1 {100 + 70 * math.cos(math.radians(a + 48)):.0f} {100 + 70 * math.sin(math.radians(a + 48)):.0f}Z" fill="{T if i % 2 else Y}"/>' for i, a in enumerate(range(0, 360, 60))) + f'<circle cx="100" cy="100" r="22" fill="{W}"/>'),
        "sheet": (190, 230, f'<rect x="20" y="20" width="150" height="190" rx="8" fill="{K}"/>' + "".join(f'<rect x="{32 + c * 44}" y="{34 + r * 42}" width="38" height="34" fill="{[G, O, W, T, P, Y, W, G, T, Y, P, O][r * 3 + c]}"/>' for r in range(4) for c in range(3))),
        "toggle": (240, 150, f'<rect x="20" y="26" width="200" height="98" rx="49" fill="{G}"/><circle cx="170" cy="75" r="38" fill="{W}"/>'),
        "burst": (210, 210, '<path d="' + "M" + "L".join(f"{105 + (84 if i % 2 else 58) * math.cos(i * math.pi / 14):.0f} {105 + (84 if i % 2 else 58) * math.sin(i * math.pi / 14):.0f}" for i in range(28)) + f'Z" fill="{Y}"/><path d="M70 105h70M105 70v70" stroke="{K}" stroke-width="16" stroke-linecap="round"/>'),
        "wave": (250, 150, f'<rect x="20" y="20" width="210" height="110" rx="55" fill="{P}"/>' + "".join(f'<rect x="{58 + i * 20}" y="{75 - h}" width="10" height="{2 * h}" rx="5" fill="{W}"/>' for i, h in enumerate([12, 26, 38, 20, 34, 24, 10]))),
    }
    out = ROOT / "objects"; out.mkdir(parents=True, exist_ok=True)
    for n, (w, h, a) in art.items():
        edge = f'<filter id="e" x="-10%" y="-10%" width="120%" height="120%"><feMorphology in="SourceAlpha" operator="dilate" radius="9"/><feGaussianBlur stdDeviation="1.6"/><feComponentTransfer><feFuncA type="linear" slope="6" intercept="-2.4"/></feComponentTransfer><feColorMatrix values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 1 0"/></filter>'
        (out / f"{n}.svg").write_text(f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">{edge}<g filter="url(#e)">{a}</g>{a}</svg>')


if __name__ == "__main__":
    stills(); objects(); loops()
