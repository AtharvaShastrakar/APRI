// Three.js r188, bundled locally. Profiles are illustrative sections, in scene units.
(() => {
  const T = window.FurnaceEngine;
  const panel = document.querySelector('.viewer');
  const canvas = panel.querySelector('canvas');
  const context = canvas.getContext('webgl2', {alpha:true,antialias:true});
  if (!context || !T) return;
  const renderer = new T.WebGLRenderer({canvas,context,alpha:true,antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65));
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(34,1,.1,70);
  camera.position.set(0,0,10);
  const rig = new T.Group();
  scene.add(rig,new T.HemisphereLight(0xfff9ed,0x97a8c4,1.8));
  function lamp(color,power,x,y,z){
    const light=new T.DirectionalLight(color,power);
    light.position.set(x,y,z);
    scene.add(light);
  }
  lamp(0xffeedb,3,4,6,5);
  lamp(0xbddaff,3,-4,2,-4);
  lamp(0xffad77,1.2,-5,0,2);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const equipment=document.querySelector('.equipment');
  const layers=[...document.querySelectorAll('.layers button')];
  const tools=panel.querySelectorAll('button');

  // Staggered courses of refractory brick, with a small amount of ceramic grain.
  function brickMap(){
    const tile=document.createElement('canvas');
    tile.width=1024;tile.height=512;
    const c=tile.getContext('2d');
    c.fillStyle='#723415';c.fillRect(0,0,1024,512);
    for(let j=0;j<16;j++)for(let i=-1;i<16;i++){
      const x=i*64+j%2*32, y=j*32;
      c.fillStyle='hsl('+ (20+Math.random()*9)+' 84% '+(53+Math.random()*14)+'%)';
      c.fillRect(x,y,62,30);
      c.fillStyle='#ffc58c';c.fillRect(x,y,62,1);
    }
    for(let i=0;i<46000;i++){
      c.fillStyle=i%2?'#401d112d':'#fff4da38';
      c.fillRect(Math.random()*1024,Math.random()*512,1.7,1.7);
    }
    const texture=new T.CanvasTexture(tile);
    texture.colorSpace=T.SRGBColorSpace;
    texture.wrapS=texture.wrapT=T.RepeatWrapping;
    return texture;
  }
  const ceramic=brickMap();
  const material=(color,metalness=0,roughness=.62)=>new T.MeshStandardMaterial({color,metalness,roughness,side:T.DoubleSide});
  const fire=material(0xffffff);
  fire.map=ceramic;fire.emissive.setHex(0x431100);
  const fiber=material(0xffdfa1), steel=material(0x62778a,.59,.34);
  const edge=material(0xb3bec7,.65,.3),dark=material(0x28343f,.45);
  const hot=new T.MeshBasicMaterial({color:0xff802a});
  const parts=[0,1,2].map(()=>new T.Group());
  const moving=[];
  const PI=Math.PI, gap=.83, sweep=2*(PI-gap);
  function mesh(layer,geometry,mat,x=0,y=0,z=0){
    const m=new T.Mesh(geometry,mat);
    m.userData.layer=layer;
    m.position.set(x,y,z);parts[layer].add(m);
    return m;
  }
  // Revolve a closed wall section, then cap the two exposed faces.
  function shell(layer,profile,inset,gauge,mat){
    const outer=profile.map(([y,r])=>[r-inset,y]);
    const vertices=outer.concat(outer.slice().reverse().map(([r,y])=>[r-gauge,y]));
    const pts=vertices.concat([vertices[0]]).map(p=>new T.Vector2(...p));
    const geo=new T.LatheGeometry(pts,96,gap,sweep);
    const uv=geo.attributes.uv;
    for(let j=0;j<uv.count;j++){
      const point=pts[j%pts.length];
      uv.setXY(j,uv.getX(j)*2,(point.y+3)/3.35+point.x*.09);
    }
    geo.attributes.normal.needsUpdate=true;
    mesh(layer,geo,mat);
    for(const angle of [gap,-gap]){
      const face=new T.LatheGeometry(pts,1,angle,.0001);

      // A strip following the vessel wall in a radial plane.
      const n=outer.length;
      const indices=[];
      for(let i=0;i<n-1;i++){
        const j=n*2-1-i;
        indices.push(i,i+1,j,j,i+1,j-1);
      }
      face.setIndex(indices);
      for(let i=0;i<pts.length;i++)face.attributes.uv.setXY(i,pts[i].x*.32,(pts[i].y+3)/3.35);

      face.computeVertexNormals();
      mesh(layer,face,mat);
    }
  }
  function band(y,r,height=.09,mat=edge){
    shell(2,[[y-height/2,r+.055],[y+height/2,r+.055]],0,.07,mat);
  }
  function ring(y,r,thickness,mat){
    const hoop=mesh(2,new T.TorusGeometry(r,thickness,12,96,sweep),mat,0,y);
    hoop.rotation.set(-PI/2,0,gap-PI/2);
  }
  function pins(y,r,count){
    for(let i=0;i<count;i++){
      const a=gap+.07+(sweep-.14)*i/(count-1);
      const bolt=mesh(2,new T.CylinderGeometry(.044,.044,.085,6),dark,(r+.066)*Math.sin(a),y,(r+.066)*Math.cos(a));
      bolt.rotation.set(PI/2,a,0,'YXZ');
    }
  }
  function disk(layer,y,r,h,mat){
    mesh(layer,new T.CylinderGeometry(r,r,h,80,1,false,gap,sweep),mat,0,y);
  }
  const profiles=[
    [[-2.15,1.22],[-1.2,1.22],[-.54,1.53],[-.12,1.53],[1.65,.94],[1.91,.94],[2.16,.64]],
    [[-2.28,1.14],[2.28,1.14]],
    [[-1.65,1.44],[1.65,1.85]],
    [[-2.1,.77],[-1.12,1.32],[2.1,1.32]]
  ];
  let type=0,yaw=0,pitch=0,zoom=1,spread=0,target=0,active=0,raf=0,visible=false,drag=null;
  const aim=[0,0,0];
  function build(i){
    type=i;
    moving.length=0;
    parts.forEach(group=>{
      group.traverse(obj=>obj.geometry?.dispose());
      group.clear();rig.add(group);
    });
    const profile=profiles[i];
    shell(2,profile,0,.09,steel);
    shell(1,profile,.091,.135,fiber);
    shell(0,profile,.227,.24,fire);
    profile.forEach(([y,r])=>band(y,r));
    if(i===0){
      disk(2,-2.21,1.22,.12,steel);disk(0,-2.075,.79,.21,fire);band(-2.13,1.3,.2,dark);band(.73,1.26);band(1.32,1.06);
      ring(-1.09,1.59,.115,edge);
      for(let j=0;j<10;j++){
        const a=gap+.11+j*(sweep-.22)/9;
        const path=new T.CatmullRomCurve3([[1.59,-1.09],[1.59,-1.39],[1.2,-1.54]].map(([r,y])=>new T.Vector3(r*Math.sin(a),y,r*Math.cos(a))));
        mesh(2,new T.TubeGeometry(path,12,.064,10),steel);
      }
      disk(0,-1.94,.755,.11,hot);pins(-.54,1.53,28);
    }else if(i===1){
      for(const y of [-1.54,1.54]){band(y,1.19,.28,dark);band(y,1.24,.17);pins(y,1.24,20);}
      // A complete drive ring turns independently of the static cutaway.
      const rotor=new T.Group();parts[2].add(rotor);
      for(let j=0;j<48;j++){
        const a=j*PI/24;
        const tooth=mesh(2,new T.BoxGeometry(.092,.22,.14),edge,1.23*Math.sin(a),0,1.23*Math.cos(a));
        tooth.rotation.y=a;rotor.add(tooth);
      }
      const wheel=mesh(2,new T.TorusGeometry(1.15,.065,10,80),dark);
      wheel.rotation.x=PI/2;rotor.add(wheel);moving.push(rotor);
    }else if(i===2){
      band(.25,1.7,.31);band(-.77,1.57,.14,dark);pins(1.65,1.85,30);
      for(const x of [-1,1]){
        mesh(2,new T.BoxGeometry(.18,.88,.74),steel,x*1.72,.21,0);
        for(const [r,h,offset,mat] of [[.37,.16,1.83,edge],[.23,.46,2.06,dark],[.29,.1,2.32,edge]])
          mesh(2,new T.CylinderGeometry(r,r,h,40),mat,x*offset,.2).rotation.z=PI/2;
      }
      disk(2,-1.7,1.44,.14,steel);disk(1,-1.54,1.33,.14,fiber);disk(0,-1.34,1.17,.24,fire);
    }else{
      for(let j=0;j<42;j++){
        const a=gap+.045+(sweep-.09)*j/41;
        mesh(2,new T.CylinderGeometry(.065,.065,3.2,10),edge,1.34*Math.sin(a),.5,1.34*Math.cos(a));
      }
      for(const y of [-1.1,.22,1.98])ring(y,1.39,.10,steel);
      for(let j=0;j<7;j++){
        const curve=new T.CatmullRomCurve3(Array.from({length:9},(_,k)=>new T.Vector3(.32*Math.sin(j+k),-1.78+k*.43,-.1+.31*Math.cos(j+k))));
        const spark=mesh(0,new T.CylinderGeometry(.034,.06,.3,10),hot);
        spark.userData.path=curve;moving.push(spark);
      }
    }
    reset();
  }
  function reset(){
    yaw=type===1?-.55:-.34;pitch=type===2?.44:.2;zoom=1;
    target=type===2?.67:0;
    tools[3].setAttribute('aria-pressed',target>0);
    request();
  }
  function request(){if(visible&&!raf)raf=requestAnimationFrame(draw);}
  let last=0;
  function draw(time){
    raf=0;if(!visible)return;
    const dt=Math.min(.075,(time-last)/1000);last=time;
    const animate=!reduced.matches;
    const blend=animate?1-Math.exp(-9*dt):1;
    spread+=(target-spread)*blend;
    rig.rotation.set(pitch,yaw,type===1?1.48:0,'XYZ');
    rig.scale.setScalar(zoom*(type===1?.86:type===2?.91:1)*(1-spread*.23)*Math.min(1,camera.aspect*.96));
    let settling=Math.abs(target-spread)>.001;
    parts.forEach((part,i)=>{
      aim[i]=spread*(1-i)*1.55+(active===i?.19:0);
      part.position.y+=(aim[i]-part.position.y)*blend;
      if(Math.abs(aim[i]-part.position.y)>.001)settling=true;
    });
    if(type===1 && animate)moving[0].rotation.y+=dt*.16;
    if(type===3)moving.forEach((m,i)=>{
      const t=(i/7+(animate?time*.00037:0))%1;
      const path=m.userData.path;
      m.position.copy(path.getPoint(t));
      m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),path.getTangent(t));
    });
    renderer.render(scene,camera);
    if(settling || (animate&&moving.length))request();
  }
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();request();
  }
  function rotate(dx,dy){
    yaw+=dx;pitch=Math.max(-1.3,Math.min(1.3,pitch+dy));request();
  }
  function magnify(d){zoom=Math.max(.65,Math.min(1.85,zoom+d));request();}
  tools[0].onclick=()=>magnify(-.16);
  tools[1].onclick=()=>magnify(.16);
  tools[2].onclick=reset;
  tools[3].onclick=()=>{target=target?0:1;tools[3].setAttribute('aria-pressed',target>0);request();};
  canvas.onkeydown=e=>{
    const actions={ArrowLeft:()=>rotate(-.18,0),ArrowRight:()=>rotate(.18,0),ArrowUp:()=>rotate(0,-.15),ArrowDown:()=>rotate(0,.15),'+':()=>magnify(.15),'-':()=>magnify(-.15),Home:reset};
    if(actions[e.key]){e.preventDefault();actions[e.key]();}
  };
  canvas.onpointerdown=e=>{
    canvas.setPointerCapture(e.pointerId);
    drag={x:e.clientX,y:e.clientY,distance:0};
  };
  canvas.onpointermove=e=>{
    if(!drag)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    drag.distance+=Math.hypot(dx,dy);drag.x=e.clientX;drag.y=e.clientY;
    rotate(dx*.011,dy*.009);
  };
  canvas.onpointercancel=()=>drag=null;
  canvas.onpointerup=e=>{
    if(drag&&drag.distance<5){
      const r=canvas.getBoundingClientRect(),ray=new T.Raycaster();
      ray.setFromCamera({x:2*(e.clientX-r.left)/r.width-1,y:1-2*(e.clientY-r.top)/r.height},camera);
      const hit=ray.intersectObject(rig)[0];
      if(hit)layers[hit.object.userData.layer].click();
    }
    drag=null;
  };
  layers.forEach((el,i)=>el.addEventListener('click',()=>{active=i;
    [fire,fiber,steel].forEach((mat,k)=>{
      mat.emissive.setHex(k===active?(k===0?0x531700:0x763810):0);
    });
    request();}));
  const tabs=[...equipment.children];
  tabs.forEach((tab,i)=>tab.onclick=()=>{
    tabs.forEach((el,j)=>el.setAttribute('aria-pressed',i===j));
    panel.querySelector('.viewer-caption span:last-child').textContent='0'+(i+1)+' / 04';
    build(i);
  });
  build(0);
  active=layers.findIndex(button=>button.getAttribute("aria-pressed")==="true");
  panel.hidden=equipment.hidden=false;
  canvas.addEventListener('webglcontextlost',()=>{
    panel.hidden=equipment.hidden=true;
    panel.parentElement.classList.remove('uses-3d');
  });
  panel.parentElement.classList.add('uses-3d');
  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([e])=>{visible=e.isIntersecting;request();}).observe(canvas);
  reduced.addEventListener('change',request);
})();
