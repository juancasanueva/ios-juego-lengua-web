#!/bin/zsh
# Rebuilds everything this site borrows from the game repository, which is only read.
# usage: tools/build-assets.sh <path to the game repo>   (macOS, needs Blender 5)
set -e
here=${0:a:h}; root=${here:h}; game=${1:?path to the game repository}
art=$game/Ene/Resources/Assets.xcassets; sounds=$game/Ene/Resources/Audio
work=$(mktemp -d); trap 'rm -rf $work' EXIT
mkdir -p $root/public/models $root/public/audio $root/src/assets/islands $root/src/assets/characters

blender -b --python-exit-code 1 -P $here/export_models.py -- $game $work > $work/blender.log 2>&1 || { tail -20 $work/blender.log; exit 1 }

# Independent conversions, a few at a time; xargs fails if any of them fails.
# Keeps the names of the animated parts; solid colours become one tiny palette texture.
print -l $work/*.glb(:t) | xargs -P 4 -I{} $root/node_modules/.bin/gltf-transform optimize $work/{} $root/public/models/{} \
  --compress meshopt --simplify false --flatten false --join-named false --texture-compress false > /dev/null &
models=$!
print -l drum thunder correct wrong slice stamp place click win page ink star map | xargs -P 4 -I{} \
  afconvert -f m4af -d aac -b 80000 $sounds/{}.caf $root/public/audio/{}.m4a &
audio=$!
wait $models; wait $audio

for png in $art/island_*.imageset/*.png; do cp $png $root/src/assets/islands/${${png:t}#island_}; done
for png in $art/borron_angry.imageset/*.png $art/ene_{happy,hero,sad,think}_none.imageset/*.png $art/ene_idle_*.imageset/*.png $art/ene_happy_*.imageset/*.png; do
  cp $png $root/src/assets/characters/${png:t}
done
blender -b --python-exit-code 1 -P $here/render_logo.py -- $game $work > $work/logo.log 2>&1 || { tail -20 $work/logo.log; exit 1 }
cp $work/logo_{body,tilde}.png $root/src/assets/characters/
cp $art/AppIcon.appiconset/icon.png $root/src/assets/icon.png

# Real screenshots, taken while the game was being verified.
shots=$game/build/shots; mkdir -p $root/src/assets/shots
for pair in map0:map ok_factory:factory clock.1:clock theater.1:theater n2:notebook b3:battle; do
  if [[ -f $shots/${pair%:*}.png ]]; then cp $shots/${pair%:*}.png $root/src/assets/shots/${pair#*:}.png; else echo "skipped screenshot ${pair%:*} (not in build/shots)"; fi
done
echo "OK $(print -l $root/public/models/*.glb | wc -l) models, $(print -l $root/public/audio/*.m4a | wc -l) sounds"
