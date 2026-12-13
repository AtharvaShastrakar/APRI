# Adithya Power — Website Prototype

Static site, no build step. Open `index.html` in a browser, or serve the folder:

    npx serve .

## Structure
- `index.html` — the whole site (HTML, CSS and JS in one file). Pages are routed by hash:
  `#home` and `#industry-<name>` (e.g. `#industry-cement`).
- `assets/` — logo, photos, and `video/hero-pour.mp4` (hero background loop).
- `tools/render-hero-video.py` — regenerates the hero video from `assets/hero-furnace.png`
  (needs Python with numpy + Pillow, and ffmpeg). Run `python3 tools/render-hero-video.py full`,
  then copy `hero.mp4` to `assets/video/hero-pour.mp4`.

## Editing content
- Industries menu, home list and all 14 industry pages come from the `IND` array near the top of
  the `<script>` in `index.html` (group, name, intro, overview, zones, products, challenges).
- Colours are CSS variables at the top of the `<style>` block (`--o` orange, `--n` navy).

Industry content was written for Adithya Power from general refractory practice — have an
engineer confirm product grades before going live.
