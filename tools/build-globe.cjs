// Run with NODE_PATH pointing to a scratch install of the packages in README.
const fs = require('node:fs');
const path = require('node:path');
const atlas = require('world-atlas/land-110m.json');
const {feature} = require('topojson-client');
const dir = path.resolve(__dirname, '../assets/vendor');
const land = feature(atlas, atlas.objects.land).features[0].geometry.coordinates;
// Split the antimeridian seam for a flat equirectangular texture. Natural
// Earth encodes some east coast vertices as -180 instead of +180.
const rings = land.flat().map(ring => {
  const south = ring.every(([,lat])=>lat < -60) && ring.some(([x])=>x===-180);
  const segments = [[]];
  for (let i=0;i<ring.length;i++) {
    const [lon,lat]=ring[i];
    const y=Math.round((90-lat)*10);
    const edge=x=>x>0?3600:0;
    const before=ring[i-1]?.[0], after=ring[i+1]?.[0];
    const seam=Math.abs(lon)===180;
    const x=seam?edge(before??after):Math.round((lon+180)*10);
    segments.at(-1).push([x,y]);
    if(seam && after!==undefined && edge(after)!==x)segments.push([[edge(after),y]]);
  }
  if(south)segments[0].push([3600,1800],[0,1800]);
  return segments.filter(pts=>pts.length>2).map(pts=>'M'+pts.map(p=>p.join(',')).join(' ')+'Z').join('');
});
fs.writeFileSync(path.join(dir,'land.js'), '// Natural Earth via world-atlas 2.0.2. See world-atlas.LICENSE\nwindow.landPath = '+JSON.stringify(rings.join(''))+';\n');
fs.copyFileSync(path.join(path.dirname(require.resolve('world-atlas/land-110m.json')), 'LICENSE'),path.join(dir,'world-atlas.LICENSE'));
const exports3d = 'WebGLRenderer,Scene,PerspectiveCamera,Group,Mesh,MeshStandardMaterial,MeshBasicMaterial,AmbientLight,DirectionalLight,HemisphereLight,LatheGeometry,CylinderGeometry,TorusGeometry,BoxGeometry,Vector2,Vector3,Raycaster,DoubleSide,CanvasTexture,RepeatWrapping,SRGBColorSpace,TubeGeometry,CatmullRomCurve3,Color,SphereGeometry,ShaderMaterial,AdditiveBlending,BackSide';
require('esbuild').buildSync({
  stdin:{contents:'export {'+exports3d+'} from "three"',resolveDir:__dirname},
  nodePaths:require.resolve.paths('three'),bundle:true,globalName:'FurnaceEngine',minify:true,
  outfile:path.join(dir,'three.min.js')
});
