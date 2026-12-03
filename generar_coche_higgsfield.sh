#!/bin/bash
# =====================================================================
#  SEAT 1430 SLN — character set + restauració 360° + porta → interior
#  Genera amb Higgsfield i deixa el vídeo a assets/car/ per al web.
#
#  Una sola vegada:   npm install -g @higgsfield/cli
#                     higgsfield auth login
#  Executar:          bash generar_coche_higgsfield.sh
#  (tarda ~15-25 min; les imatges i vídeos queden a assets/car/gen/)
# =====================================================================
set -u
cd "$(dirname "$0")"
R=assets/car/ref; G=assets/car/gen; mkdir -p "$G"
IMG=${IMG:-gpt_image_2}          # model d'imatge
VID=${VID:-seedance_2_0}         # model de vídeo (frame-lock inici/final)
VOPTS="--mode std --resolution 1080p"

command -v higgsfield >/dev/null || { echo "Falta Higgsfield: npm install -g @higgsfield/cli && higgsfield auth login"; exit 1; }

url_of () { node -e 'const j=JSON.parse(require("fs").readFileSync(process.argv[1]));const a=Array.isArray(j)?j:[j];console.log(a[0].result_url||a[0].url||"")' "$1"; }

img () { # out prompt refs...
  local out="$1" prompt="$2"; shift 2
  local refs=(); for r in "$@"; do refs+=(--image "$r"); done
  [ -s "$G/$out.png" ] && { echo "· $out ja existeix"; return 0; }
  echo "→ imatge $out"
  for try in 1 2 3; do
    higgsfield generate create "$IMG" --prompt "$prompt" "${refs[@]}" --aspect_ratio 16:9 \
      --resolution 2k --quality high --wait --wait-timeout 15m --json > "$G/$out.json" 2> "$G/$out.err" \
      && curl -sL "$(url_of "$G/$out.json")" -o "$G/$out.src" \
      && ffmpeg -loglevel error -y -i "$G/$out.src" "$G/$out.png" && { echo "  ✓ $out"; return 0; }
    echo "  reintent $try ($out)"
  done; echo "  ✗ $out — mira $G/$out.err"; return 1
}

vid () { # out duration prompt start [end]
  local out="$1" dur="$2" prompt="$3" start="$4" end="${5:-}"
  [ -s "$G/$out.mp4" ] && { echo "· $out ja existeix"; return 0; }
  local e=(); [ -n "$end" ] && e=(--end-image "$end")
  echo "→ vídeo $out (${dur}s)"
  for try in 1 2 3; do
    higgsfield generate create "$VID" --prompt "$prompt" --start-image "$start" "${e[@]}" \
      $VOPTS --aspect_ratio 16:9 --duration "$dur" --wait --wait-timeout 20m --json > "$G/$out.json" 2> "$G/$out.err" \
      && curl -sL "$(url_of "$G/$out.json")" -o "$G/$out.mp4" && { echo "  ✓ $out"; return 0; }
    echo "  reintent $try ($out)"
  done; echo "  ✗ $out — mira $G/$out.err"; return 1
}

# ---------- estil comú (idèntic a tot arreu = coherència) ----------
CAR="a white 1970s SEAT 1430 four-door saloon (boxy body, four round headlights, chrome grille and chrome bumpers, black window frames) wearing EXACTLY the Salinas Automoció workshop livery from the reference photos: huge navy-blue italic letters 'SLN' across both side doors with small text 'salinas automoció' underneath, a 'salinas automoció' banner across the top of the windscreen, small 'salinas automoció' lettering on the bonnet, the small sponsor stickers on the front wings and rear wings as in the photos, silver multi-spoke alloy wheels"
STUDIO="Photographed in a seamless dark navy-blue studio (#00195A fading to near black), glossy floor with soft reflection, soft key light, cool blue rim light, ultra realistic automotive photography, sharp, 16:9, car centered with space around it."

# ---------- 1. CHARACTER SET (cotxe restaurat) ----------
img restored_3q "Front three-quarter view from the left of $CAR, perfectly restored, gleaming paint. $STUDIO" \
  "$R/seat1430-base.png" "$R/sln-livery-side.jpg" "$R/sln-livery-crop.png" "$R/sln-livery-3q.jpg" "$R/sln-livery-front.jpg" || exit 1
img restored_side "Exact side profile (left side) of the same car as the first reference image, identical livery and wheels. $STUDIO" \
  "$G/restored_3q.png" "$R/sln-livery-side.jpg" "$R/sln-livery-crop.png"
img restored_rear "Rear three-quarter view from the right of the same car as the first reference image, identical livery. $STUDIO" \
  "$G/restored_3q.png" "$R/sln-livery-side.jpg"
img restored_front "Straight front view of the same car as the first reference image, four round headlights switched on with warm light. $STUDIO" \
  "$G/restored_3q.png" "$R/sln-livery-front.jpg"

# ---------- 2. MATEIX COTXE, ABANDONAT (mateix angle i llum) ----------
img worn_3q "The exact same car, same camera angle, same framing and same studio lighting as the reference image, but neglected for decades: faded yellowed paint with rust patches and bubbling around the wheel arches and sills, dents in the front wing and door, the SLN livery peeling and half missing, cracked and dull headlights, the front bumper hanging loose on one side, the front-left wheel removed and lying flat on the floor next to the car with the car sagging on that corner, a flat rear tyre, dusty dirty windows. Same studio, realistic." \
  "$G/restored_3q.png" || exit 1

# ---------- 3. VÍDEO: gir 360° mentre es restaura ----------
vid restore360 10 "Single continuous shot, no cuts. The camera makes one smooth full 360-degree orbit around the car at a constant speed, ending exactly where it started. As the camera circles, the car is progressively restored: rust disappears, dents smooth out, the loose wheel rolls into place and the car levels, the bumper straightens and the chrome shines, the paint becomes glossy white, the headlights light up, and the navy SLN livery appears on the doors. Dark navy studio, realistic, smooth graceful motion, no people, no text other than the livery." \
  "$G/worn_3q.png" "$G/restored_3q.png" || exit 1

# ---------- 4. VÍDEO: s'obre la porta i la càmera entra ----------
ffmpeg -loglevel error -y -sseof -0.1 -i "$G/restore360.mp4" -frames:v 1 -q:v 2 "$G/restore360_last.png"
vid interior 8 "Single continuous shot, no cuts, continuing the camera move. The driver's door slowly swings open and the camera glides forward through the open door into the cabin of the classic car: red vintage seats, thin steering wheel, chrome dashboard with round gauges glowing softly, a mechanic's diagnostic laptop resting on the passenger seat. The camera settles in a calm slow forward drift looking at the dashboard. Realistic, warm interior light against the navy studio, smooth, no people." \
  "$G/restore360_last.png" || exit 1

# ---------- 5. ENCODE per al scroll + metadades per al web ----------
enc () { ffmpeg -loglevel error -y -i "$1" -an -vf "unsharp=5:5:0.8:5:5:0.0" -c:v libx264 -preset slow -crf 20 -pix_fmt yuv420p -g 8 -keyint_min 8 -sc_threshold 0 -movflags +faststart "$2"; }
enc "$G/restore360.mp4" "$G/a.mp4"; enc "$G/interior.mp4" "$G/b.mp4"
printf "file 'a.mp4'\nfile 'b.mp4'\n" > "$G/list.txt"
ffmpeg -loglevel error -y -f concat -safe 0 -i "$G/list.txt" -c copy assets/car/recorregut.mp4
ffmpeg -loglevel error -y -i "$G/worn_3q.png" -vf scale=1600:-2 -q:v 3 assets/car/poster.jpg
d1=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$G/a.mp4")
d2=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$G/b.mp4")
printf '{"restore": %s, "interior": %s}\n' "$d1" "$d2" > assets/car/recorregut.json
for f in restored_3q restored_side restored_rear restored_front worn_3q; do
  [ -s "$G/$f.png" ] && ffmpeg -loglevel error -y -i "$G/$f.png" -vf scale=1600:-2 -q:v 3 "assets/car/$f.jpg"
done
echo "Fet ✓  El web ja fa servir assets/car/recorregut.mp4 automàticament."
