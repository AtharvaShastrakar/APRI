# Adithya Power — Website Prototype

Static site, no build step. Open `index.html` in a browser, or serve the folder:

    npx serve .

## Structure
- `index.html` — page templates, routing, translations, and shared styles. Pages are routed by hash:
  `#home` and `#industry-<name>` (e.g. `#industry-cement`).
- `assets/experience.css` — homepage, footer and transition styles.
- `assets/experience.js` — background video and the SVG fallback for the lining viewer.
- `assets/showcase.js` — gallery and lazy loading of WebGL.
- `assets/equipment.js` — illustrative equipment cutaways. Profiles use scene units, not fabrication dimensions.
- `assets/vendor/three.min.js` — a local Three.js 0.188.0 bundle with its MIT license in `three.LICENSE`.
- `assets/` — logo, photos, and `video/hero-pour.mp4` (hero background loop).
- `tools/render-hero-video.py` — regenerates the hero video from `assets/hero-furnace.png`
  (needs Python with numpy + Pillow, and ffmpeg). Run `python3 tools/render-hero-video.py full`,
  then copy `hero.mp4` to `assets/video/hero-pour.mp4`.

## Editing content
- The Industries menu and 12 industry pages come from the `IND` array near the top of
  the `<script>` in `index.html` (group, name, intro, overview, zones, products, challenges).
- Colours are CSS variables at the top of the `<style>` block (`--o` orange, `--n` navy).

Industry content was written for Adithya Power from general refractory practice — have an
engineer confirm product grades before going live.

## Homepage features

Update the project images and routes in `slides` in `assets/showcase.js`.
The Health & Safety certificate links use `CERTS` in `index.html`.
The Global Presence page uses `assets/globe.js` and `GP_PINS` for the WebGL network.
Its coastline data comes from Natural Earth via world-atlas (see `assets/vendor/world-atlas.LICENSE`).
To rebuild the optional vendor assets with Node, run these commands in the repository:

```sh
scratch=$(mktemp -d)
npm install --prefix "$scratch" three@0.188.0 esbuild@0.28.2 world-atlas@2.0.2 topojson-client@3.1.0
NODE_PATH="$scratch/node_modules" node tools/build-globe.cjs
```
