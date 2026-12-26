// Network on a unit sphere. All longitudes and latitudes below are in degrees.
window.createNetworkGlobe = function createNetworkGlobe(root, locations, initialRegion) {
  const stage = root.querySelector('.gp-stage');
  const canvas = stage.querySelector('canvas');
  const tools = stage.querySelector('.gp-tools');
  const motion = tools.querySelector('.gp-motion');
  const reset = tools.querySelector('.gp-reset');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const T = window.FurnaceEngine;
  const rad = Math.PI / 180;
  const pins = locations.map(pin => {
    const node = document.createElement('button');
    node.type = 'button';
    node.className = 'gp-marker gp-' + pin.id;
    node.innerHTML = `<span>${pin.t}</span>`;
    node.onclick = () => root.closest('main').querySelector('#cty-' + pin.c)?.scrollIntoView({block:'start'});
    stage.querySelector('.gp-pins').append(node);
    return {...pin, node};
  });
  const [hq, ...targets] = pins;
  const land = new Path2D(window.landPath);
  const context = T && canvas.getContext('webgl2',{alpha:true,antialias:true});
  // Keep the country shortcuts usable without WebGL.
  if (!context) {
    const c = canvas.getContext('2d');
    canvas.width = 1100; canvas.height = 1100;
    canvas.removeAttribute('tabindex');
    stage.classList.add('flat');
    const project = ([lon,lat])=>[(lon-36)*10,(66-lat)*10];
    c.translate(-2160,-240);
    c.fillStyle='#21455b';c.strokeStyle='#54869b';c.lineWidth=1;
    c.fill(land,'evenodd');c.stroke(land);
    c.resetTransform();
    const [x,y] = project(hq.ll);
    c.strokeStyle='#ff892e';c.lineWidth=3;
    pins.forEach(p=>{
      const [u,v]=project(p.ll);
      p.node.style.left=u/11+'%';p.node.style.top=v/11+'%';
      c.beginPath();c.moveTo(x,y);c.quadraticCurveTo((x+u)/2,(y+v)/2-110,u,v);c.stroke();
    });
    function focus(region){
      pins.forEach(p=>p.node.classList.toggle('muted',region!=='all' && !p.hq && region!==p.r));
    }
    focus(initialRegion);
    return {focus,dispose(){}};
  }

  const renderer = new T.WebGLRenderer({canvas,context,alpha:true,antialias:true});
  const camera = new T.PerspectiveCamera(39,1,.1,12);
  const scene = new T.Scene();
  const earth = new T.Group();
  scene.add(earth);
  // The canvas supplies only a coastline texture. Lighting and atmospheric
  // scattering are calculated on the GPU as the planet rotates.
  const mask = document.createElement('canvas');
  mask.width=3600;mask.height=1800;
  const brush=mask.getContext('2d');
  brush.fillStyle='black';brush.fillRect(0,0,mask.width,mask.height);
  brush.fillStyle='#ff0000';brush.fill(land,'evenodd');
  brush.strokeStyle='#ffff00';brush.lineWidth=1.8;brush.stroke(land);
  const map=new T.CanvasTexture(mask);
  map.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
  const vertexShader=`
    varying vec3 N, V;
    varying vec2 coords;
    void main(){
      vec4 view=modelViewMatrix*vec4(position,1.);
      N=normalMatrix*normal;
      V=-view.xyz;
      coords=uv;
      gl_Position=projectionMatrix*view;
    }`;
  function surface(radius,fragment,options={}){
    const material=new T.ShaderMaterial({
      vertexShader,fragmentShader:`
        varying vec3 N,V;
        varying vec2 coords;
        ${fragment}`, ...options
    });
    const mesh=new T.Mesh(new T.SphereGeometry(radius,144,96,-Math.PI/2),material);
    earth.add(mesh);
  }
  surface(1,`
    uniform sampler2D land;
    float hash(vec2 p){
      p=fract(p*vec2(123.34,456.21));
      p+=dot(p,p+45.32);
      return fract(p.x*p.y);
    }
    void main(){
      vec3 n=normalize(N), v=normalize(V);
      float light=smoothstep(-.36,.97,dot(n,normalize(vec3(-.65,.75,.45))));
      float rim=1.-max(0.,dot(n,v));
      vec2 mask=texture2D(land,coords).rg;
      vec2 grid=coords*vec2(24.,12.);
      vec2 d=abs(fract(grid-.5)-.5)/max(fwidth(grid),vec2(.0001));
      float rule=1.-smoothstep(.0,.88,min(d.x,d.y));
      vec2 cell=coords*vec2(340.,170.);
      float grain=hash(floor(cell));
      float point=1.-smoothstep(.13,.35,length(fract(cell)-.5));
      vec3 sea=mix(vec3(.018,.051,.099),vec3(.045,.185,.285),light);
      vec3 ground=mix(vec3(.062,.153,.22),vec3(.22,.475,.582),light);
      ground+=vec3(.16,.27,.32)*point*(.45+.55*grain)*(1.-rim);
      vec3 col=mix(sea,ground,mask.r);
      col+=mask.g*vec3(.17,.38,.45)+rule*vec3(.06,.08,.1);
      col+=pow(rim,2.4)*vec3(.12,.43,.69)+pow(rim,7.)*vec3(.67,.88,1.);
      gl_FragColor=vec4(col,1.);
    }`,{uniforms:{land:{value:map}}});
  surface(1.16,`
    void main(){
      float d=length(cross(normalize(N),normalize(V)))*1.16;
      float edge=max(0.,d-1.);
      float intensity=(.46*exp(-edge*24.)+.4*exp(-edge*125.))*(1.-smoothstep(.06,.16,edge));
      gl_FragColor=vec4(.18,.66,1.,intensity);
    }`,{transparent:true,side:T.BackSide,depthWrite:false,blending:T.AdditiveBlending});

  function vector([lon,lat]){
    const phi=lon*rad,theta=lat*rad;
    return new T.Vector3(Math.sin(phi)*Math.cos(theta),Math.sin(theta),Math.cos(phi)*Math.cos(theta));
  }
  pins.forEach(p=>{p.point=vector(p.ll);p.projected=new T.Vector3();});
  const time={value:0};
  const arcs=targets.map((p,i)=>{
    const path=[];
    const distance=hq.point.angleTo(p.point);
    const axis=new T.Vector3().crossVectors(hq.point,p.point).normalize();
    for(let j=0;j<=72;j++){
      const t=j/72, lift=Math.sin(Math.PI*t);
      // A raised great-circle route with a slight lateral bow to separate paths.
      const pt=hq.point.clone().applyAxisAngle(axis,distance*t);
      pt.addScaledVector(axis,lift*(p.bow||0)).normalize();
      path.push(pt.multiplyScalar(1.004+lift*(.08+distance*.17)));
    }
    const curve=new T.CatmullRomCurve3(path);
    const strength={value:1};
    for(const halo of [false,true]){
      const material=new T.ShaderMaterial({
        vertexShader,
        uniforms:{time,strength,offset:{value:i*.29},halo:{value:halo}},
        transparent:true,depthWrite:false,
        ...(halo?{blending:T.AdditiveBlending}:{}),
        fragmentShader:`
          uniform float time,offset,strength;
          uniform bool halo;
          varying vec2 coords;
          void main(){
            float tail=fract(time*.34+offset-coords.x);
            float head=exp(-tail*110.);
            float pulse=exp(-tail*10.);
            vec3 color=mix(vec3(1.,.46,.065),vec3(1.,.91,.61),pulse);
            float alpha=halo?.075+.24*pulse:.89+.11*pulse;
            gl_FragColor=vec4(color+head*.45,strength*alpha);
          }`
      });
      const tube=new T.Mesh(new T.TubeGeometry(curve,88,halo ? .012 : .0034,8,false),material);
      earth.add(tube);
    }
    const spark=new T.Mesh(new T.SphereGeometry(.009,12,8),new T.MeshBasicMaterial({color:0xfff4cb}));
    earth.add(spark);
    return {curve,spark,strength,p,offset:i*.29};
  });

  const views={all:[88,18,3.54],i:[79,21,3.22],m:[61,25,3.25],a:[108,12,3.32]};
  let region=initialRegion,lon=42,lat=9,range=4.35,elapsed=0,phase=0;
  let visible=false,disposed=false,paused=reduced.matches,drag=null,last=0,raf=0,manual=false;
  const rotation=new T.Vector3();
  function request(){
    if(!disposed && visible && !document.hidden && !raf)raf=requestAnimationFrame(draw);
  }
  function focus(key){
    region=key;phase=0;manual=false;
    if(paused)[lon,lat,range]=views[key];
    arcs.forEach(({p,strength,spark})=>{
      const on=key==='all'||key==='i'||key===p.r;
      strength.value=on?1:.16;
      spark.visible=on;
      p.node.classList.toggle('muted',!on);
    });
    request();
  }
  function draw(now){
    raf=0;if(!visible||disposed||document.hidden)return;
    const dt=Math.min(.06,(now-last)*.001);last=now;
    if(!paused&&!drag){
      elapsed+=dt;phase+=dt;
      const [x,y,z]=views[region];
      const wave=region==='all'?24:9;
      const target=x+wave*Math.sin(phase*.19);
      const turn=((target-lon)%360+540)%360-180;
      const easing=1-Math.exp(-dt*(manual ? .55 : 1.52));
      if(!manual||phase>3){
        lon+=turn*easing;
        lat+=(y+4*Math.sin(phase*.29)-lat)*easing;
        range+=(z+.055*Math.sin(phase*.34)-range)*easing;
      }
    }
    earth.rotation.set(lat*rad,-lon*rad,0,'XYZ');
    camera.position.z=range;
    time.value=elapsed;
    for(const a of arcs)a.curve.getPointAt((elapsed*.34+a.offset)%1,a.spark.position);
    renderer.render(scene,camera);
    for(const p of pins){
      rotation.copy(p.point).applyQuaternion(earth.quaternion);
      p.node.hidden=rotation.z<1/range;
      if(p.node.hidden)continue;
      const pos=p.projected.copy(rotation).project(camera);
      p.node.style.left=(pos.x+1)*50+'%';
      p.node.style.top=(1-pos.y)*50+'%';
    }
    if(!paused&&!drag)request();
  }
  function resize(){
    if(!canvas.clientWidth)return;
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.8));
    renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);
    camera.aspect=canvas.clientWidth/canvas.clientHeight;
    camera.updateProjectionMatrix();request();
  }
  function setPaused(value){
    paused=value;motion.dataset.paused=value;
    const label=value?'Play rotation':'Pause rotation';
    motion.setAttribute('aria-label',label);motion.title=label;
    motion.querySelector('path').setAttribute('d',value?'M4 2l10 6-10 6z':'M3 2h3v12H3zm7 0h3v12h-3z');
    if(value && !elapsed)focus(region);
    request();
  }
  tools.hidden=false;
  reset.title=reset.getAttribute('aria-label');
  motion.onclick=()=>setPaused(!paused);
  reset.onclick=()=>{manual=false;phase=0;[lon,lat,range]=views[region];request();};
  canvas.onpointerdown=e=>{
    canvas.setPointerCapture(e.pointerId);
    drag={x:e.clientX,y:e.clientY,lon,lat};
  };
  canvas.onpointermove=e=>{
    if(!drag)return;
    lon=drag.lon-(e.clientX-drag.x)*160/canvas.clientWidth;
    lat=Math.max(-75,Math.min(75,drag.lat+(e.clientY-drag.y)*130/canvas.clientHeight));
    manual=true;phase=0;request();
  };
  canvas.onpointerup=canvas.onpointercancel=()=>{drag=null;request();};
  canvas.onkeydown=e=>{
    const move={ArrowLeft:[-12,0],ArrowRight:[12,0],ArrowUp:[0,9],ArrowDown:[0,-9]}[e.key];
    if(!move)return;
    e.preventDefault();lon+=move[0];lat=Math.max(-75,Math.min(75,lat+move[1]));
    manual=true;phase=0;request();
  };
  const pref=()=>setPaused(reduced.matches);
  const io=new IntersectionObserver(([e])=>{visible=e.isIntersecting;request();});
  const ro=new ResizeObserver(resize);
  reduced.addEventListener('change',pref);
  document.addEventListener('visibilitychange',request);
  io.observe(stage);ro.observe(stage);
  setPaused(paused);focus(region);resize();
  return {focus,dispose(){
    disposed=true;cancelAnimationFrame(raf);io.disconnect();ro.disconnect();
    document.removeEventListener('visibilitychange',request);
    reduced.removeEventListener('change',pref);
    scene.traverse(obj=>{obj.geometry?.dispose();obj.material?.dispose();});
    map.dispose();renderer.dispose();
  }};
};
