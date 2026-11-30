#!/usr/bin/env bash
# Render public/video/showreel.mp4 from the client's source videos.
# usage: scripts/render-reel.sh <SOURCE>/video [music.mp3]
# Cut list: scripts/reel-cuts.txt (file, start seconds, duration). Shots were picked so none
# carries burned-in subtitles or name lower-thirds. Two sources have letterbox bars baked in;
# they are cropped before scaling.
set -euo pipefail
VID="${1:?usage: render-reel.sh <video folder> [music.mp3]}"
MUSIC="${2:-}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
CUTS="$ROOT/scripts/reel-cuts.txt"
OUT="$ROOT/public/video/showreel.mp4"

args=(); fc=""; i=0; total=0
while read -r f s d; do
  [ -z "$f" ] && continue
  case $f in
    ccv_M4YB*) pre="crop=996:436:142:62," ;;
    ccv_Qn3i*) pre="crop=1920:864:0:108," ;;
    *) pre="" ;;
  esac
  args+=(-ss "$s" -t "$d" -i "$VID/$f")
  fc+="[$i:v]${pre}scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,fps=24,setsar=1,format=yuv420p[v$i];"
  i=$((i+1)); total=$(python -c "print($total+$d)")
done < "$CUTS"
cat_in=""; for n in $(seq 0 $((i-1))); do cat_in+="[v$n]"; done
fo=$(python -c "print(round($total-0.7,2))")
fc+="${cat_in}concat=n=$i:v=1:a=0,eq=contrast=1.05:saturation=0.94,fade=t=in:st=0:d=0.35,fade=t=out:st=$fo:d=0.7[out]"

if [ -n "$MUSIC" ]; then
  # music bed: fade in/out, loudness-normalised for the web
  args+=(-i "$MUSIC")
  fc+=";[$i:a]atrim=0:$total,asetpts=N/SR/TB,afade=t=in:st=0:d=0.6,afade=t=out:st=$(python -c "print(round($total-1.5,2))"):d=1.5,loudnorm=I=-16:TP=-1.5:LRA=11[aud]"
  ffmpeg -v error -y "${args[@]}" -filter_complex "$fc" -map "[out]" -map "[aud]" \
    -c:v libx264 -preset slow -crf 26 -profile:v high -pix_fmt yuv420p -c:a aac -b:a 128k -movflags +faststart "$OUT"
else
  ffmpeg -v error -y "${args[@]}" -filter_complex "$fc" -map "[out]" -an \
    -c:v libx264 -preset slow -crf 26 -profile:v high -pix_fmt yuv420p -movflags +faststart "$OUT"
fi
ffmpeg -v error -y -ss 4.7 -i "$OUT" -frames:v 1 -c:v libwebp -quality 80 "$ROOT/public/video/showreel-poster.webp"
echo "wrote $OUT ($total s)"
