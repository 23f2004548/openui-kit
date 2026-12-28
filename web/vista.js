;(() => {
  const button = document.querySelector('#motion')
  const groups = {
    'Website UI': [
      ['functional-magnetic-dock','Magnetic dock'],
      ['liquid-glass-control-center','Glass control center'],
      ['functional-app-icon-paddle-wheel','App icon wheel']
    ],
    Photos: [
      ['functional-glass-carousel','Glass carousel'],
      ['functional-photo-card-globe','Photo globe'],
      ['functional-photo-stack-lightbox','Photo stack']
    ],
    Typography: [
      ['functional-bloom-wave-text','Bloom wave'],
      ['gradient-text','Gradient text'],
      ['typewriter','Typewriter']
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

  // Hero Parallax, with local photo tiles and a scroll offset.
  const stage = document.querySelector('.hp-stage')
  const photos = ['neon','alpine-dawn','cobalt-wave','desert-dune','prism-studio','night','nordic-aurora','sunset-lagoon','mist-forest','nebula','arcade','obsidian-arch']
  const rows = [0,1].map(ri => {
    const row = document.createElement('div')
    row.className = 'hp-row'
    for(let i=0;i<8;i++){
      const img = new Image()
      img.alt = ''
      img.src = ASSET_BASE+'components/photos/'+photos[(i+ri*6)%photos.length]+'.jpg'
      row.append(img)
    }
    stage.append(row)
    return row
  })
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let paused = reduced.matches, visible = true, time = 0, last = 0, raf
  function tick(ts){
    if(last) time += Math.min(ts-last,50)*.00045
    last = ts
    const p = .5 + .32*Math.sin(time) + .18*Math.min(1,scrollY/stage.clientHeight)
    stage.style.transform = 'rotateX('+16*(1-p*.7)+'deg) rotateZ('+(-8*(1-p*.7))+'deg)'
    rows[0].style.transform = 'translateX('+(-40-p*220)+'px)'
    rows[1].style.transform = 'translateX('+(-260+p*220)+'px)'
    if(visible && !paused) raf=requestAnimationFrame(tick)
  }
  function sync(){
    cancelAnimationFrame(raf)
    last=0
    button.textContent=paused?'▶  Play motion':'Ⅱ  Pause motion'
    tick(performance.now())
  }
  button.onclick=()=>{paused=!paused;sync()}
  reduced.onchange=()=>{paused=reduced.matches;sync()}
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()}).observe(stage.parentElement)
  sync()
  // Sparkle Cursor and Gradient Text tilt, fine pointers only.
  const word=document.querySelector('.intro em')
  const fine=matchMedia('(hover:hover) and (pointer:fine)')
  let previous=0
  stage.parentElement.onpointermove=e=>{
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
  stage.parentElement.onpointerleave=()=>word.style.transform=''
  filters.firstElementChild.click()
})()
