;(() => {
  const button = document.querySelector('#motion')
  const groups = {
    'Cutaways': [["lab-headphones-cutaway","Studio Headphones"],["lab-bud-cutaway","Wireless Earbud"],["lab-laptop-cutaway","Ultrabook"],["lab-phone-cutaway","Camera Phone"],["lab-bricks-cutaway","Interlocking Bricks"],["lab-chrono-reserve","Chrono Reserve"]],
    'Parallax': [["lab-lantern-straits","Lantern Straits"],["lab-jelly-garden","Jelly Garden"],["lab-desert-express","Desert Express"],["lab-paper-observatory","Paper Observatory"],["lab-bamboo-passage","Bamboo Passage"]],
    'Scroll': [["lab-concertina","Concertina"],["lab-aperture-story","Aperture Story"],["lab-split-shutter","Split Shutter"],["lab-chromatic-spool","Chromatic Spool"],["lab-calendar-flip","Calendar Flip"]],
    'GSAP': [["lab-comet-burst","Comet Burst"],["lab-elastic-wordmark","Elastic Wordmark"],["lab-cascading-gates","Cascading Gates"],["lab-ticket-pop","Ticket Pop"],["lab-meteor-check","Meteor Check"]],
    'Widgets': [["lab-contrast-bench","Contrast Bench"],["lab-type-scale","Type Scale"],["lab-gradient-path","Gradient Path"],["lab-shadow-forge","Shadow Forge"],["lab-corner-sculptor","Corner Sculptor"]],
    'Sound': [["lab-twin-decks","Twin Decks"],["lab-slice-eight","Slice Eight"],["lab-felt-piano","Felt Piano"],["lab-nylon-six","Nylon Six"],["lab-basement-bass","Basement Bass"]],
    'Worlds': [["koi-post","Koi Post"],["last-tram","Last Tram"],["estuary-chart","Estuary Chart"],["lunar-index","Lunar Index"],["after-hours","After Hours"]],
    'Design tools': [["curve-lab","Curve Lab"],["print-register","Print Register"],["pixel-foundry","Pixel Foundry"],["patchwork-press","Patchwork Press"],["pigment-desk","Pigment Desk"]],
    'Playground': [["pendulum-choir","Pendulum Choir"],["grain-vault","Grain Vault"],["relay-path","Relay Path"],["arc-court","Arc Court"],["fulcrum","Fulcrum"]],
    'Everyday': [["meridian-meet","Meridian Meet"],["matinee-seats","Matinee Seats"],["supper-split","Supper Split"],["habit-weave","Habit Weave"],["ribbon-budget","Ribbon Budget"]],
    'Studio': [["prism-lens","Prism Lens"],["drift-desktop","Drift Desktop"],["pulse-island","Pulse Island"],["tidal-glass","Tidal Glass"],["silk-field","Silk Field"],["lumen-stage","Lumen Stage"],["atlas-infinite","Atlas Infinite"],["halo-configurator","Halo Configurator"],["folio-turn","Folio Turn"],["spring-board","Spring Board"]],
    'Website UI': [
      ['drift-desktop','Drift desktop'],
      ['liquid-glass-control-center','Glass control center'],
      ['pulse-island','Pulse island']
    ],
    Photos: [
      ['spatial-gallery','Spatial gallery'],
      ['atlas-infinite','Atlas infinite'],
      ['3d-cards-carousel','3D cards carousel']
    ],
    Typography: [
      ['coil-type','Coil type'],
      ['forge-text','Forge text'],
      ['halo-gallery','Halo gallery']
    ],
    '3D': [
      ['3d-badge-lanyard','Event badge'],
      ['3d-isometric-stack','Isometric layers'],
      ['3d-vinyl-player','Vinyl player']
    ]
  }
  const samples = document.querySelector('#samples')
  const filters = document.createElement('div')
  filters.className = 'sample-filters'
  filters.setAttribute('role','group')
  filters.setAttribute('aria-label','Showcase category')
  samples.before(filters)
  for (const [name,items] of Object.entries(groups)) {
    const choice = document.createElement('button')
    choice.type = 'button'
    choice.textContent = name
    choice.setAttribute('aria-controls','samples')
    choice.onclick = () => {
      if (choice.getAttribute('aria-pressed') === 'true') return
      for (const option of filters.children) option.setAttribute('aria-pressed',String(option === choice))
      samples.replaceChildren()
      for (const item of items) addSample(item)
      const category = ALL.find(c=>c.slug===items[0][0])?.category
      const all = document.querySelector('#showcase a[href*="explore.html"]')
      if(all){
        const collection = items[0][0].startsWith('lab-')
        all.href = './explore.html'+(collection?'?cat='+encodeURIComponent(category):'')
        all.textContent = collection?'All '+ALL.filter(c=>c.category===category).length+' ↗':'View all ↗'
      }
    }
    filters.append(choice)
  }
  function addSample([slug,title]) {
    const item = ALL.find(c => c.slug === slug)
    if (!item || !SAFE_PATH_RE.test(item.offlinePath)) return
    const card = document.createElement('article')
    card.className = 'sample'
    const stage = document.createElement('section')
    const frame = document.createElement('iframe')
    frame.title = title
    frame.loading = 'lazy'
    frame.sandbox = 'allow-scripts'
    frame.src = ASSET_BASE + item.offlinePath + '?embed=1&photos=1'
    stage.append(frame)
    const link = document.createElement('a')
    link.href = './explore.html#' + slug
    link.append(title,Object.assign(document.createElement('span'),{textContent:'↗'}))
    card.append(stage,link)
    samples.append(card)
  }


  // Hero Parallax: six real links per track, wrapped at the edges.
  const stage = document.querySelector('.vista')
  const picks = [
    [
      { slug: '3d-badge-lanyard' },
      { slug: 'ai-fluid-blob' },
      { slug: '3d-cards-carousel', img: ASSET_BASE + 'components/photos/prism-studio.jpg' },
      { slug: '3d-isometric-stack' },
      { slug: 'aurora-shader' },
      { slug: '3d-vinyl-player' }
    ],
    [
      { slug: 'pulse-island', img: ASSET_BASE + 'components/photos/cobalt-wave.jpg' },
      { slug: '3d-prism-cube' },
      { slug: 'spatial-gallery', img: ASSET_BASE + 'components/photos/nordic-aurora.jpg' },
      { slug: 'plasma-globe' },
      { slug: 'liquid-glass-control-center' },
      { slug: 'planet-system', img: ASSET_BASE + 'components/photos/nebula.jpg' }
    ]
  ]
  const rows = Array.from(stage.querySelectorAll('.hp-row'), (row,i) => {
    for (const pick of picks[i]){
      const slug = pick.slug
      const item = ALL.find(c => c.slug === slug)
      if (!item) continue
      const link = document.createElement('a')
      link.href = './explore.html#'+slug
      link.title = item.title
      const img = new Image()
      img.alt = item.title
      img.src = pick.img || ('./previews/'+slug+'.webp')
      link.append(img)
      row.append(link)
    }
    return row
  })
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let paused = reduced.matches, visible = true, distance = 0, last = 0, raf
  let width, stride, focused = null, held = false
  function draw(){
    const span = 6*stride
    rows.forEach((row,i)=>{
      const offset = (i ? 1 : -1)*(distance + (paused ? 0 : scrollY*.22))
      Array.from(row.children).forEach((link,j)=>{
        const x = (j*stride+offset+stride)%span
        link.style.transform = 'translateX('+((x+span)%span-stride)+'px)'
      })
    })
  }
  function tick(ts){
    if(last) distance += Math.min(ts-last,50)*.024
    last = ts
    draw()
    raf=requestAnimationFrame(tick)
  }
  function sync(){
    cancelAnimationFrame(raf)
    last=0
    button.textContent=paused?'▶  Play motion':'Ⅱ  Pause motion'
    if(visible && !paused && !held && !focused) raf=requestAnimationFrame(tick)
  }
  function measure(){
    width = rows[0].clientWidth
    stride = rows[0].firstElementChild.offsetWidth+12
    draw()
  }
  measure()
  new ResizeObserver(measure).observe(stage)
  for(const [i,row] of rows.entries()){
    row.onpointerenter=e=>{if(e.pointerType==='mouse'){held=true;sync()}}
    row.onpointerleave=()=>{held=false;sync()}
    row.onfocusin=e=>{
      focused=e.target
      sync()
      if(!focused.matches(':focus-visible'))return
      const j=Array.from(row.children).indexOf(focused)
      distance=(i?1:-1)*((width-stride)/2-j*stride)-(paused?0:scrollY*.22)
      draw()
    }
    row.onfocusout=()=>{focused=null;sync()}
  }
  button.onclick=()=>{paused=!paused;sync()}
  reduced.onchange=()=>{paused=reduced.matches;sync()}
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()}).observe(stage)
  sync()
  // Sparkle Cursor and Gradient Text tilt, fine pointers only.
  const word=document.querySelector('.intro em')
  const fine=matchMedia('(hover:hover) and (pointer:fine)')
  let previous=0
  stage.onpointermove=e=>{
    if(paused || !fine.matches || e.timeStamp-previous<45)return
    previous=e.timeStamp
    word.style.transform='perspective(500px) rotateY('+((e.clientX/innerWidth-.5)*28)+'deg)'
    const spark=document.createElement('i')
    spark.className='spark'
    spark.style.left=e.clientX+'px'
    spark.style.top=e.clientY+'px'
    document.body.append(spark)
    spark.animate([{transform:'scale(1)'},{transform:'translateY(24px) rotate(100deg) scale(0)',opacity:0}],450).onfinish=()=>spark.remove()
  }
  stage.onpointerleave=()=>word.style.transform=''
  filters.firstElementChild.click()
})()
