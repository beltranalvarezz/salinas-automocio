#!/bin/bash
# Genera les 6 fotos del web amb Higgsfield i les desa a assets/
# Requisits (una sola vegada):
#   npm install -g @higgsfield/cli
#   higgsfield auth login
# Execució:  bash generar_fotos_higgsfield.sh
set -u
cd "$(dirname "$0")"
mkdir -p assets tmp_gen
MODEL="${MODEL:-gpt_image_2}"

STYLE="Premium minimalist automotive photography, deep navy blue (#00195A) color grade, cool blue light with a subtle warm amber (#DF9600) accent, photorealistic, sharp, no text, no letters, no logos, no badges."

gen () { # name aspect prompt
  local name="$1" ar="$2" prompt="$3 $STYLE"
  echo "→ $name ($ar)"
  higgsfield generate create "$MODEL" --prompt "$prompt" --aspect_ratio "$ar" \
    --resolution 2k --quality high --wait --wait-timeout 15m --json \
    > "tmp_gen/$name.json" 2> "tmp_gen/$name.err" || { echo "  ✗ $name (mira tmp_gen/$name.err)"; return; }
  url=$(node -e 'const j=JSON.parse(require("fs").readFileSync(process.argv[1]));const a=Array.isArray(j)?j:[j];console.log(a[0].result_url||a[0].url||"")' "tmp_gen/$name.json")
  [ -n "$url" ] && curl -sL "$url" -o "tmp_gen/$name.src" && \
    ffmpeg -loglevel error -y -i "tmp_gen/$name.src" -q:v 3 "assets/$name.jpg" && echo "  ✓ assets/$name.jpg"
}

gen hero-4x4 16:9 "Cinematic studio shot of a classic 1970s American off-road 4x4 with round headlights and slotted grille, dark midnight blue paint, three-quarter front view, dark minimalist studio with navy-to-black gradient, one thin line of blue light reflecting on a glossy floor, rim light on the body, warm amber glow from the headlights, generous empty space on the left." &
gen engine-exploded 16:9 "Technical exploded view of a V8 engine, every component floating separated in perfect axial alignment (pistons, crankshaft, valves, gears, belts, bolts), centered on a plain deep navy background, machined steel and aluminium with blue rim light and tiny amber highlights." &
gen workshop 16:9 "Wide symmetrical shot of a spotless small modern car workshop at night, light grey epoxy floor, white walls, two hydraulic lifts, one raising a classic white 1970s European compact sedan, linear blue LED ceiling lights, tidy tool wall, glowing diagnostic screen, no people." &
wait
gen mechanic 4:5 "Editorial portrait of an experienced Catalan car mechanic in his early fifties, short salt-and-pepper hair, trimmed grey beard, calm confident half smile, plain dark navy work jacket over a white t-shirt, holding a chrome torque wrench, modern workshop softly blurred behind with blue lights, 85mm shallow depth of field." &
gen classic-headlight 4:5 "Macro close-up of a classic car chrome round headlight and polished bumper, white vintage paint, water droplets, reflections of blue workshop lights, deep navy shadows, a thin amber light streak." &
gen facade 16:9 "Exterior of a small modern car workshop on a quiet industrial street in a Catalan town at blue hour, plain white facade with a large open roller door, warm interior light spilling onto wet asphalt, a classic 4x4 parked outside, deep navy sky with negative space, no signs." &
wait
echo "Fet. Obre index.html."
