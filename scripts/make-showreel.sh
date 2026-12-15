#!/bin/sh
# Web previews and posters from the original showreel, which is only read.
#   sh scripts/make-showreel.sh "public/videos/Zorx media-showreel.mp4" <seconds before the closing black>
# site/showreel: landscape, for the hero. Three complete 9:16 panels, a third of the reel apart.
# site/showreel-portrait: the reel as shot, for the studio section.
set -e
IN=$1; L=$2; OUT=public/media/site/showreel; TALL=$OUT-portrait; mkdir -p "$OUT" "$TALL"
A=$(python3 -c "print(round($L/3*25)/25)"); B=$(python3 -c "print(round($L*2/3*25)/25)")
X="-an -c:v libx264 -preset slow -pix_fmt yuv420p -movflags +faststart"
roll() { echo "[$1]split[$1a][$1b];[$1a]trim=start=$2,setpts=PTS-STARTPTS[$1c];[$1b]trim=end=$2,setpts=PTS-STARTPTS[$1d];[$1c][$1d]concat=n=2[$1o]"; }
ffmpeg -v error -y -i "$IN" -filter_complex "[0:v]trim=end=$L,setpts=PTS-STARTPTS,scale=540:960:flags=lanczos,split=3[l][m][r];$(roll l $B);$(roll r $A);[lo]pad=546:960:0:0:white[l2];[m]pad=552:960:6:0:white[m2];[ro]pad=546:960:6:0:white[r2];[l2][m2][r2]hstack=3[o]" -map "[o]" $X -crf 26 -maxrate 4M -bufsize 8M "$OUT/loop.mp4"
ffmpeg -v error -y -i "$IN" -t "$L" -vf scale=540:960:flags=lanczos $X -crf 26 -maxrate 1800k -bufsize 3600k "$TALL/loop-phone.mp4"
ffmpeg -v error -y -i "$IN" -t "$L" -vf scale=810:1440:flags=lanczos $X -crf 24 -maxrate 3M -bufsize 6M "$TALL/loop.mp4"
# The whole film for the player: same size, frames and sound, at a bitrate that streams.
ffmpeg -v error -y -i "$IN" -map 0:v:0 -map 0:a:0 -map_metadata -1 -c:v libx264 -preset veryslow -profile:v high -level 4.1 -crf 21 -maxrate 4500k -bufsize 6000k -pix_fmt yuv420p -g 50 -c:a copy -movflags +faststart "$TALL/film.mp4"
# Posters are the first frames, so nothing jumps when playback starts.
python3 - "$IN" "$OUT" "$TALL" <<'P'
import subprocess, sys
from io import BytesIO
from PIL import Image
for src, out, size in [(f"{sys.argv[2]}/loop.mp4", sys.argv[2], None), (sys.argv[1], sys.argv[3], (810, 1440))]:
    png = subprocess.run(["ffmpeg", "-v", "error", "-i", src, "-frames:v", "1", "-f", "image2pipe", "-c:v", "png", "-"], check=True, capture_output=True).stdout
    im = Image.open(BytesIO(png)).convert("RGB")
    (im.resize(size, Image.LANCZOS) if size else im).save(f"{out}/01.webp", quality=84, method=6)
P
ls -la "$OUT" "$TALL"
