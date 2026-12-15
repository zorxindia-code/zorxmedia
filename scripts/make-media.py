"""
Builds the temporary media library in public/media from CC0 photographs.
Replace any output file with final artwork of the same name and it just works.

  python3 scripts/make-media.py <source-folder> <cutout-folder>

Sources are <id>.jpg, cutouts <id>.png. Needs Pillow and ffmpeg.
"""
import subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from PIL import Image, ImageFilter, ImageOps, ImageChops

SRC, CUT = Path(sys.argv[1]), Path(sys.argv[2])
OUT = Path(__file__).resolve().parent.parent / "public" / "media"

SETS = {
    "projects/amber-stage": [41, 42, 40, 52], "projects/blue-hour": [54, 44, 46, 43],
    "projects/open-water": [332, 168, 325, 334], "projects/street-motion": [206, 211, 202, 213],
    "projects/neon-night": [106, 102, 99, 103], "projects/red-dunes": [263, 269, 270, 262],
    "projects/low-rider": [147, 160, 157, 164], "projects/last-light": [111, 112, 113, 47],
    "projects/glass-city": [130, 141, 250, 252],
    "services/film": [338, 21, 335, 23, 0, 28], "services/photography": [7, 31, 35, 30, 34, 32],
    "services/aerial": [66, 61, 59, 326, 333, 71], "services/social": [48, 27, 107, 52, 202, 212],
    "site/footer": [51], "site/band": [169], "site/bridge": [41], "site/contact": [47], "site/about": [4, 337, 0, 22, 23, 280, 18, 33],
}
REEL = [21, 54, 332, 206, 106, 263, 147, 111]
STICKERS = {"skater": 206, "camera": 21, "lowrider": 147, "drone": 64, "operator": 337, "ball": 190, "stunt": 164, "guitar": 284, "rangefinder": 10, "player": 46}
TAGS = ["-c:v", "libx264", "-preset", "slow", "-pix_fmt", "yuv420p", "-movflags", "+faststart",
        "-x264-params", "colorprim=bt709:transfer=iec61966-2-1:colormatrix=bt709:range=tv"]


def fit(i, w, h):
    im = ImageOps.fit(Image.open(SRC / f"{i}.jpg").convert("RGB"), (w, h), Image.LANCZOS, centering=(0.5, 0.45))
    im = im.filter(ImageFilter.UnsharpMask(1.6, 70, 2))
    grain = Image.effect_noise((w, h), 14).convert("RGB")
    return Image.blend(im, ImageChops.overlay(im, grain), 0.35)


def loop(images, w, h, out, secs, crf):
    """Slow push in and out on each still; one image loops seamlessly."""
    n = int(secs * 24)
    cmd, chain = ["ffmpeg", "-v", "error", "-y"], []
    for k, img in enumerate(images):
        tmp = out.with_name(f"_{out.stem}{k}.png"); fit(img, w, h).save(tmp)
        cmd += ["-i", str(tmp)]
        z = f"1.07-0.06*cos(2*PI*on/{n})" if len(images) == 1 else f"1.02+0.10*on/{n}"
        chain.append(f"[{k}]scale={w*4}:{h*4},zoompan=z='{z}':x='iw/2-iw/zoom/2':y='ih/2-ih/zoom/2':d={n}:s={w}x{h}:fps=24,setsar=1[v{k}]")
    f = ";".join(chain) + ";" + "".join(f"[v{k}]" for k in range(len(images))) + f"concat=n={len(images)},scale=out_color_matrix=bt709:out_range=tv[o]"
    subprocess.run(cmd + ["-filter_complex", f, "-map", "[o]", "-an", "-crf", str(crf), *TAGS, str(out)], check=True)
    for k in range(len(images)): out.with_name(f"_{out.stem}{k}.png").unlink()


def pair(folder, images, secs=6):
    loop(images, 960, 600, folder / "loop.mp4", secs, 29)
    loop(images, 450, 600, folder / "loop-phone.mp4", secs, 31)


def sticker(name, i):
    im = Image.open(CUT / f"{i}.png").convert("RGBA")
    im.thumbnail((440, 440), Image.LANCZOS)
    pad = 16
    base = Image.new("RGBA", (im.width + pad * 2, im.height + pad * 2)); base.paste(im, (pad, pad))
    a = base.getchannel("A").point(lambda v: 255 if v > 110 else 0)
    edge = a.filter(ImageFilter.MaxFilter(17)).filter(ImageFilter.GaussianBlur(3)).point(lambda v: max(0, min(255, (v - 110) * 12)))
    out = Image.new("RGBA", base.size, "white"); out.putalpha(edge); out.alpha_composite(base)
    out = out.crop(edge.getbbox()); (OUT / "stickers").mkdir(parents=True, exist_ok=True)
    out.save(OUT / "stickers" / f"{name}.webp", quality=84, method=6)
    print(f"  {name}: [{out.width}, {out.height}]")


jobs = []
for key, ids in SETS.items():
    d = OUT / key; d.mkdir(parents=True, exist_ok=True)
    for n, i in enumerate(ids, 1):
        fit(i, 1600, 1000).save(d / f"{n:02}.webp", quality=76, method=5)
        fit(i, 900, 1200).save(d / f"{n:02}-tall.webp", quality=74, method=5)
    if key != "site/about": jobs.append((d, ids[:1]))
reel = OUT / "site/reel"; reel.mkdir(parents=True, exist_ok=True)
fit(REEL[0], 1600, 1000).save(reel / "01.webp", quality=76)
fit(REEL[0], 900, 1200).save(reel / "01-tall.webp", quality=74)
with ThreadPoolExecutor(5) as ex:
    list(ex.map(lambda j: pair(*j), jobs)); pair(reel, REEL, 1.5)
loop(REEL, 1280, 800, reel / "film.mp4", 3, 27)
for s in STICKERS.items(): sticker(*s)
