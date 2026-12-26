(() => {
  const motion=matchMedia('(prefers-reduced-motion: reduce)');

  // The SVG remains functional while the local WebGL bundle loads.
  const loadScript=(src,done)=>{
    const script=document.createElement('script');
    script.src=src;
    if(done)script.onload=done;
    document.head.append(script);
  };
  new IntersectionObserver(([e],observer)=>{
    if(!e.isIntersecting)return;
    observer.disconnect();
    loadScript('assets/vendor/three.min.js',()=>loadScript('assets/equipment.js'));
  },{rootMargin:'450px'}).observe(document.querySelector('.model'));

  const slides=[
    ['DRI & Pellets','Rotary kiln lining','Featured project · DRI rotary kiln, Chhattisgarh','industries/dri/dri-kiln-row-casting.jpg','industry-dri-and-pellets'],
    ['Cement','Cyclone lining','Anchor layout before casting','industries/cement/cyclone-anchors.jpg','industry-cement'],
    ['Health & Safety','Safety on site','Gunning castable onto an anchored wall from a scaffold','safety/gunning-at-height.jpg','safety'],
    ['DRI & Pellets','Cooler lining','Castable installed','industries/dri/dri-cooler-lining.jpg','industry-dri-and-pellets'],
    ['Iron & Steel','Steel Making','EAF/BOF slag lines, ladles, tundishes','industries/converter.jpg','industry-steel-making']
  ];
  const reel=document.querySelector('#showreel');
  reel.innerHTML=slides.map(([tag,title,detail,file,link])=>`
    <article class="shot">
      <img loading="lazy" src="assets/${file}" alt="">
      <div class="w">
        <div class="kick"><i></i>${tag}</div>
        <h2>${title}</h2>
        <p>${detail}</p>
        <a href="#${link}">All details <span>↗</span></a>
      </div>
    </article>`).join('');
  const shots=[...reel.children];
  let index=0;
  function move(by){
    const next=(index+by+shots.length)%shots.length;
    reel.scrollTo({left:next*reel.clientWidth*(document.dir==='rtl'?-1:1)});
  }
  document.querySelectorAll('[data-step]').forEach(button=>button.onclick=()=>move(+button.dataset.step));
  reel.onkeydown=e=>{
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
      e.preventDefault();move((e.key==='ArrowRight'?1:-1)*(document.dir==='rtl'?-1:1));
    }
  };
  function updateGallery(){
    if(!reel.clientWidth)return;
    const n=Math.round(Math.abs(reel.scrollLeft)/reel.clientWidth);
    if(n>=shots.length)return;
    index=n;
    shots.forEach((shot,i)=>shot.inert=i!==n);
    const label='0'+(n+1)+' / 05';
    const count=document.querySelector('#slide-count');
    if(count.textContent!==label)count.textContent=label;
    document.querySelector('.gallery-rail i').style.transform='scaleX('+((n+1)/shots.length)+')';
  }
  reel.addEventListener('scroll',updateGallery,{passive:true});
  new ResizeObserver(updateGallery).observe(reel);
  updateGallery();
  document.addEventListener('input',e=>{
    if(e.target.matches('.compare input'))e.target.parentElement.style.setProperty('--split',e.target.value+'%');
  });
  document.querySelector('.iso-list').innerHTML=CERTS.map(([std,title,,,name])=>`
    <a href="assets/certificates/${name}.pdf" target="_blank" rel="noopener">
      <img loading="lazy" src="assets/certificates/${name}.jpg" alt="">
      <div><b>${std}</b><span>${title}</span><small>View certificate (PDF) <i>↗</i></small></div>
    </a>`).join('');

  const enquiry=document.querySelector('#hdr .hact .btn');
  enquiry.onpointermove=e=>{
    if(e.pointerType!=='mouse'||motion.matches)return;
    const r=enquiry.getBoundingClientRect();
    enquiry.style.translate=((e.clientX-r.left)/r.width-.5)*9+'px '+((e.clientY-r.top)/r.height-.5)*6+'px';
  };
  enquiry.onpointerleave=()=>enquiry.style.translate='';

  // Orthographic projection of the same geographic grid used by Global Presence.
  const globe=document.querySelector('.earth');
  const cv=globe.querySelector('canvas'),ctx=cv.getContext('2d');
  const pins=GP_PINS.map(p=>({...p}));
  const rad=Math.PI/180;
  const vector=([lon,lat])=>[Math.sin(lon*rad)*Math.cos(lat*rad),Math.sin(lat*rad),Math.cos(lon*rad)*Math.cos(lat*rad)];
  const map=gpData();
  const land=map.xs.map((x,i)=>vector([x+GP_MAP.L0,GP_MAP.T-map.ys[i]]));
  const links=pins.slice(1).map(pin=>{
    const a=vector(pins[0].ll),b=vector(pin.ll);
    return Array.from({length:51},(_,i)=>{
      const t=i/50;
      const v=a.map((n,k)=>n+(b[k]-n)*t);
      return v.map(n=>n*(1+.14*Math.sin(t*Math.PI))/Math.hypot(...v));
    });
  });
  let angle=88,goal=88,selected=0,visible=false,drag=null,frame=0,last=0,stillUntil=0;
  function focusMarket(i){
    selected=i;
    pins.forEach((pin,k)=>pin.dot.classList.toggle('active',k===i));
    angle=((angle+93)%360+360)%360-93;
    const longitude=pins[i]?.ll[0]??87;
    goal=longitude+360*Math.round((angle-longitude)/360);
    stillUntil=performance.now()+4800;
    request();
  }
  pins.forEach((p,i)=>{
    const name=GP_META[p.c].n;
    p.dot=document.createElement('button');p.dot.className='beacon';
    p.dot.title=tr(name,LANG);
    p.dot.dataset.enLabel=name;
    p.dot.setAttribute('aria-label',tr(name,LANG));
    globe.append(p.dot);
    p.dot.onclick=()=>focusMarket(i);
    p.point=vector(p.ll);

  });
  function request(){if(!frame&&visible)frame=requestAnimationFrame(render);}
  function render(now){
    frame=0;
    if(!visible)return;
    if(!motion.matches && !drag && now-last<32){request();return;}
    const dt=Math.min(65,now-last);last=now;
    if(!drag&&now>stillUntil&&!motion.matches)goal=87+Math.sin((now-stillUntil)/6500)*18;
    angle+=(goal-angle)*(motion.matches?1:1-Math.exp(-dt/330));
    const c=Math.cos(angle*rad),s=Math.sin(angle*rad);
    const tilt=.31, ct=Math.cos(tilt),st=Math.sin(tilt);
    function project([x,y,z]){
      const d=z*c+x*s;
      return [300+264*(x*c-z*s),300-264*(y*ct-d*st),d*ct+y*st];
    }
    ctx.setTransform(cv.width/600,0,0,cv.height/600,0,0);
    ctx.clearRect(0,0,600,600);
    ctx.save();
    ctx.beginPath();ctx.arc(300,300,264,0,Math.PI*2);ctx.clip();
    const g=ctx.createRadialGradient(220,155,15,290,292,285);
    g.addColorStop(0,'#25414e');g.addColorStop(.8,'#0a1820');g.addColorStop(.96,'#162e3b');g.addColorStop(1,'#698c98');
    ctx.fillStyle=g;ctx.fillRect(0,0,600,600);
    ctx.strokeStyle='#bcd8e520';ctx.lineWidth=.7;
    ctx.beginPath();
    for(let l=-180;l<180;l+=15){
      for(let k=-90;k<=90;k+=3){
        const [x,y,d]=project(vector([l,k]));
        if(d>0&&k!==-90)ctx.lineTo(x,y);else ctx.moveTo(x,y);
      }
    }
    for(let k=-75;k<=75;k+=15){
      for(let l=-180;l<=180;l+=3){
        const [x,y,d]=project(vector([l,k]));
        if(d>0&&l!==-180)ctx.lineTo(x,y);else ctx.moveTo(x,y);
      }
    }
    ctx.stroke();
    ctx.fillStyle='#96becd';
    ctx.beginPath();
    for(const v of land){
      const [x,y,d]=project(v);
      if(d<=0)continue;
      const r=.55+1.18*d;
      ctx.moveTo(x+r,y);ctx.arc(x,y,r,0,Math.PI*2);
    }
    ctx.fill();
    ctx.restore();
    links.forEach((route,i)=>{
      ctx.beginPath();
      route.forEach((v,j)=>{
        const [x,y,d]=project(v);
        if(!j||d<0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
      });
      ctx.strokeStyle=selected<=0||selected===i+1?'#ff943c':'#ff943c70';
      ctx.lineWidth=1.65;ctx.stroke();
      const [x,y,d]=project(route[Math.floor((now/65+i*11)%51)]);
      if(d>0&&!motion.matches){ctx.fillStyle='#fff0ca';ctx.beginPath();ctx.arc(x,y,2.4,0,Math.PI*2);ctx.fill();}
    });
    pins.forEach(p=>{
      const [x,y,d]=project(p.point);
      p.dot.hidden=d<=0;
      p.dot.style.left=x/6+'%';p.dot.style.top=y/6+'%';
    });
    if(!motion.matches)request();
  }
  cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);drag={x:e.clientX,start:angle};};
  cv.onpointermove=e=>{
    if(!drag)return;
    angle=goal=drag.start+(drag.x-e.clientX)*150/cv.clientWidth;
    request();
  };
  cv.onpointerup=cv.onpointercancel=()=>{
    drag=null;stillUntil=performance.now()+3000;
    angle=goal=((angle+93)%360+360)%360-93;
    request();
  };
  focusMarket(0);
  motion.addEventListener('change',request);
  new ResizeObserver(()=>{
    const size=Math.round(cv.clientWidth*Math.min(devicePixelRatio,2));
    if(size>0){cv.width=cv.height=size;request();}
  }).observe(globe);
  new IntersectionObserver(([e])=>{visible=e.isIntersecting;request();}).observe(globe);
})();
