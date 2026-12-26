# Adithya Power — Website Prototype

Static site, no build step. Open `index.html` in a browser, or serve the folder:

    npx serve .

## Structure
- `index.html` — page templates, routing, translations, and shared styles. Pages are routed by hash:
  `#home` and `#industry-<name>` (e.g. `#industry-cement`).
- `assets/experience.css` — homepage, footer and transition styles.
- `assets/experience.js` — background video and the SVG fallback for the lining viewer.
- `assets/showcase.js` — gallery, globe, certificates and lazy loading of WebGL.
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

Update the project images and routes in `slides` in `assets/showcase.js`. The globe shares
`GP_MAP`, `GP_PINS`, `GP_META` and `GP_JOBS` with the Global Presence page.
The certificate links use `CERTS` in `index.html`.

The site ships with the WebGL library already built. To recreate just that bundle, install
`three@0.188.0` and `esbuild@0.28.2` in a scratch directory. Use this entry file there as
`engine.js`:

```js
export {WebGLRenderer,Scene,PerspectiveCamera,Group,Mesh,MeshStandardMaterial,MeshBasicMaterial,AmbientLight,DirectionalLight,HemisphereLight,LatheGeometry,CylinderGeometry,TorusGeometry,BoxGeometry,Vector2,Vector3,Raycaster,DoubleSide,CanvasTexture,RepeatWrapping,SRGBColorSpace,TubeGeometry,CatmullRomCurve3,Color} from "three"
```

Run `npx esbuild engine.js --bundle --global-name=FurnaceEngine --minify --outfile=three.min.js`
in that directory, then copy the output and the Three.js license to `assets/vendor/`.
