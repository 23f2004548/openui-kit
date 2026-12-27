;(() => {
  const canvas = document.querySelector('.vista canvas')
  const ctx = canvas.getContext('2d')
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

  let w,h,layers,paused = matchMedia('(prefers-reduced-motion: reduce)').matches
  let pointer = 0, pending = false
  function build() {
    const ratio = Math.min(devicePixelRatio,1.5)
    w = canvas.width = canvas.clientWidth * ratio
    h = canvas.height = canvas.clientHeight * ratio
    let seed = 437
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
    layers = ['#fff','#bb6377','#83466d','#512f5c','#2c2043','#15132c','#070810'].map((color,i) => {
      const layer = document.createElement('canvas')
      layer.width = w+100
      layer.height = h+100
      const g = layer.getContext('2d')
      g.fillStyle = color
      if (!i) {
        for(let n=0;n<w/3;n++){
          g.globalAlpha = random()*.85
          const r = random()*2
          g.fillRect(random()*layer.width,random()*h*.66,r,r)
        }
        g.globalAlpha = 1
        g.fillStyle = '#fff0ca'
        g.shadowColor = '#ffbd79'
        g.shadowBlur = 55
        g.beginPath()
        g.arc(layer.width/2,h*.813,h*.057,0,Math.PI*2)
        g.fill()
        return layer
      }
      let noise = 0
      for(let x=0;x<layer.width;x++){
        const t = (x-50)/w-.5
        noise = noise*.96 + (random()-.5)*.004
        const y = h*(.787+i*.038 - Math.abs(t)*(.56-i*.032)
          + .044*Math.sin(14*t+i*4)+.018*Math.sin(39*t+i)+.008*Math.cos(96*t+i)+noise)
        g.fillRect(x,y,1,h)
        if(i>=4 && random()<.18){
          const size = h*(.009+random()**3*.09)*(i-3)/3
          for(let k=0;k<12;k++){
            const radius = size*(k+1)*.013
            g.beginPath()
            g.moveTo(x,y-size+k*size/12)
            g.lineTo(x-radius,y-size+(k+3)*size/12)
            g.lineTo(x+radius,y-size+(k+3)*size/12)
            g.fill()
          }
        }
      }
      return layer
    })
    draw()
  }
  function draw(){
    pending = false
    const progress = paused ? 0 : Math.min(1,scrollY/canvas.clientHeight)
    ctx.clearRect(0,0,w,h)
    layers.forEach((layer,i)=>ctx.drawImage(layer,-50+(paused?0:pointer*i*6),progress*(5-i)*h*.045))
  }
  function update(){
    if(!pending && !paused && scrollY<canvas.clientHeight){
      pending = true
      requestAnimationFrame(draw)
    }
  }
  function setMotion(){
    button.textContent = paused ? '▶  Play parallax' : 'Ⅱ  Pause parallax'
    draw()
  }
  button.onclick = () => { paused = !paused; setMotion() }
  canvas.parentElement.onpointermove = e => { pointer = e.clientX/innerWidth*2-1; update() }
  addEventListener('scroll',update,{passive:true})
  new ResizeObserver(build).observe(canvas)
  build()
  setMotion()
  filters.firstElementChild.click()
})()
