(() => {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const film = document.querySelector('#heroVid');
  const control = document.querySelector('#playback');
  let enabled = !motion.matches;
  let visible = false;

  function syncFilm() {
    if (visible && enabled && !document.hidden) film.play().catch(() => {});
    else film.pause();
  }
  function updateControl() {
    control.setAttribute('aria-label', film.paused ? 'Play video' : 'Pause video');
    control.querySelector('path').setAttribute('d', film.paused
      ? 'M5 3v14l12-7Z' : 'M5 3h3v14H5zm7 0h3v14h-3z');
  }
  control.onclick = () => { enabled = film.paused; syncFilm(); };
  film.onplay = film.onpause = updateControl;
  updateControl();
  const bar = document.querySelector('.film-track i');
  film.ontimeupdate = () => {
    bar.style.transform = 'scaleX(' + (film.currentTime / film.duration || 0) + ')';
  };
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    syncFilm();
  }).observe(film);
  document.addEventListener('visibilitychange', syncFilm);
  motion.onchange = () => { enabled = !motion.matches; syncFilm(); };

  // Project blocks onto the two diagonals of the isometric grid.
  const model = document.querySelector('.model');
  function block(x,y,w,d,h,top,left,right) {
    return `<g transform="translate(${x+y} ${(x-y)/2})" stroke="#241a13" stroke-width=".8">
      <path fill="${left}" d="M0 0l${w} ${w/2}v${h}l-${w} -${w/2}Z"/>
      <path fill="${right}" d="M${w} ${w/2}l${d} -${d/2}v${h}l-${d} ${d/2}Z"/>
      <path fill="${top}" d="M0 0l${d} -${d/2} ${w} ${w/2} -${d} ${d/2}Z"/>
    </g>`;
  }
  function slab(i,y,blocks) {
    return `<g transform="translate(100 ${y})"><g class="piece" data-piece="${i}">${blocks}
      <g clip-path="url(#surface)" pointer-events="none"><rect y="-90" width="400" height="254" filter="url(#grain)" opacity=".28"/></g>
    </g></g>`;
  }
  let bricks = '', panels = '';
  for (let j=4;j>=0;j--) {
    for (let i=0;i<4;i++) {
      bricks += block(i*55,j*36,55,36,54,['#ffa44c','#fa8c34','#ffb364'][(i+j*2)%3],'#c35c24','#873416');
    }
  }
  for (let i=0;i<2;i++) panels += block(i*110,0,110,180,32,'#ffeed1','#d5bd98','#aa916e');
  model.querySelector('#assembly').innerHTML =
    slab(2,319,block(0,0,220,180,15,'url(#metal)','#435463','#23303a')) +
    slab(1,229,panels) + slab(0,120,bricks);

  const buttons = document.querySelectorAll('.layers button');
  const copy = document.querySelectorAll('.layer-copy p');
  const pieces = model.querySelectorAll('.piece');
  function select(index) {
    buttons.forEach((button,i) => {
      button.setAttribute('aria-pressed',i === index);
      copy[i].hidden = i !== index;
    });
    pieces.forEach(piece => piece.classList.toggle('active',+piece.dataset.piece === index));
  }
  buttons.forEach((button,i) => button.onclick = () => select(i));
  pieces.forEach(piece => piece.onclick = () => select(+piece.dataset.piece));
  select(0);
  model.onpointermove = e => {
    if (motion.matches || e.pointerType !== 'mouse') return;
    const box = model.getBoundingClientRect();
    model.style.setProperty('--rx',(0.5-(e.clientY-box.top)/box.height)*16+'deg');
    model.style.setProperty('--ry',((e.clientX-box.left)/box.width-0.5)*22+'deg');
  };
  model.onpointerleave = () => {
    model.style.removeProperty('--rx');
    model.style.removeProperty('--ry');
  };
})();
