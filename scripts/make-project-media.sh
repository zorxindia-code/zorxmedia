#!/bin/sh
# Web film and cover for one project, from a master in public/videos (which is never changed
# and is not committed). Writes public/projects/<slug>/film.mp4 and cover.webp, which
# src/lib/content/projects.ts picks up at build time.
#
#   sh scripts/make-project-media.sh "public/videos/IMG_0334.mp4" urban-crumb 1920 1080 3200k 26
#
# width/height: the delivery size. Keep the master's aspect ratio and never upscale.
#   16:9 master -> 1920 1080      4:3 master -> 1440 1080      9:16 master -> 608 1080
# cap: ceiling on the video bitrate. 3200k suits 1080p 16:9; lower it for quieter footage.
# poster: seconds into the master for the cover frame.
#
# One encode at a time, four threads, niced: this runs on a laptop.
set -e
IN=$1; SLUG=$2; W=$3; H=$4; CAP=$5; AT=$6
OUT=public/projects/$SLUG; mkdir -p "$OUT"

nice -n 10 ffmpeg -v error -stats -threads 4 -i "$IN" \
  -map 0:v:0 -map 0:a:0 -map_metadata -1 \
  -vf "scale=$W:$H:flags=lanczos" \
  -c:v libx264 -preset slow -crf 22 -maxrate "$CAP" -bufsize "$(echo "$CAP" | sed 's/k$//' | awk '{print $1*2"k"}')" \
  -profile:v high -level 4.0 -pix_fmt yuv420p \
  -color_primaries bt709 -color_trc bt709 -colorspace bt709 \
  -g 48 -keyint_min 24 -sc_threshold 0 \
  -c:a aac -b:a 128k -ac 2 -ar 48000 \
  -movflags +faststart -y "$OUT/film.mp4"

# This ffmpeg has no libwebp, so the cover goes through cwebp (brew install webp).
TMP=$(mktemp -t zxcover).png
ffmpeg -v error -threads 2 -ss "$AT" -i "$IN" -frames:v 1 -vf "scale=$W:-2:flags=lanczos" -y "$TMP"
cwebp -quiet -q 84 -m 6 "$TMP" -o "$OUT/cover.webp"
rm -f "$TMP"

ls -la "$OUT"
