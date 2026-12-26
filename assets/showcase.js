(() => {
  const motion=matchMedia('(prefers-reduced-motion: reduce)');

  // The SVG remains functional while the local WebGL bundle loads.
  new IntersectionObserver(([e],observer)=>{
    if(!e.isIntersecting)return;
    observer.disconnect();
    loadEngine().then(()=>loadAsset('assets/equipment.js')).catch(()=>{/* Keep the SVG fallback. */});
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
  const enquiry=document.querySelector('#hdr .hact .btn');
  enquiry.onpointermove=e=>{
    if(e.pointerType!=='mouse'||motion.matches)return;
    const r=enquiry.getBoundingClientRect();
    enquiry.style.translate=((e.clientX-r.left)/r.width-.5)*9+'px '+((e.clientY-r.top)/r.height-.5)*6+'px';
  };
  enquiry.onpointerleave=()=>enquiry.style.translate='';
})();
