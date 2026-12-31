# Eñe y el Gran Borrón: website

Landing page for the iPhone and iPad game, built with Astro and three.js. Scrolling flies through the game's real 3D archipelago; every island can be won with a small version of its minigame.

## Run it

```sh
pnpm install
pnpm dev       # http://localhost:4321
pnpm test      # voyage geometry, challenge data and asset scripts
pnpm build     # type check and static site in dist/
```

## Before launch

- `src/data/site.ts`: paste the App Store link in `appStoreUrl`. Until then the page says "Muy pronto en el App Store".
- `astro.config.mjs`: set `site` to the public address, needed by the social card.

## Where things are

| Path | Contents |
| --- | --- |
| `src/data` | Islands, challenges, costumes and story dice, copied from the game's content |
| `src/scripts/world` | The 3D world: camera path, ink shader, clouds, letters |
| `src/scripts/voyage.ts` | Turns the scroll position into camera, sky and ink |
| `src/scripts/games.ts` | The nine minigames |
| `src/components` | Page sections |
| `tools/build-assets.sh` | Rebuilds models, sounds and pictures from the game repository |

```sh
tools/build-assets.sh ~/programming/swiftUI/lengua   # macOS, needs Blender 5
```

Without WebGL the page shows rendered pictures of the islands. With reduced motion the camera jumps between stops instead of flying.
