<template><div style="height:clamp(320px,70vh,760px)"><div ref="stage"></div></div></template>
<script setup>
import {ref,onMounted,onBeforeUnmount} from 'vue'
const stage=ref(null)
let stopScene
onMounted(()=>{stopScene=start(stage.value)})
onBeforeUnmount(()=>stopScene?.())
function mount(root, title, hint, palette, setup){
  const abort=new AbortController(), {signal}=abort
  const el=(tag,parent=root)=>parent.appendChild(document.createElement(tag))
  const listen=(node,event,fn)=>node.addEventListener(event,fn,{signal})
  root.innerHTML=''
  root.style.cssText='display:flex;flex-direction:column;align-items:center;justify-content:center;box-sizing:border-box;width:100%;height:100%;min-height:210px;overflow:auto;gap:10px;padding:10px;background:'+palette+';font:500 14px system-ui;color:white'
  const canvas=el('canvas'), c=canvas.getContext('2d')
  canvas.width=1080;canvas.height=690;c.scale(1.5,1.5)
  canvas.style.cssText='max-width:100%;width:min(100%,1080px);min-height:90px;object-fit:contain;flex:1 1 0;touch-action:none;cursor:grab'
  const size=new ResizeObserver(()=>{canvas.style.maxHeight=Math.max(100,(root.clientWidth-20)*460/720)+'px'})
  size.observe(root)
  canvas.tabIndex=0;canvas.setAttribute('aria-label',title+'. '+hint+'. Arrow keys adjust the scene.')
  const tools=el('div')
  tools.style.cssText='display:flex;align-items:center;justify-content:center;gap:6px;flex-wrap:wrap;max-width:100%'
  const note=el('div');note.textContent=hint;note.style.cssText='text-align:center;font-size:12px;color:#fffd'
  const {sin,cos,PI,hypot,abs,round,min,max,floor}=Math, tau=PI*2
  const clamp=(x,a,b)=>min(b,max(a,x))
  function box(x,y,w,h,r,color){
    c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=color;c.fill()
  }
  function circle(x,y,r,color){
    c.beginPath();c.arc(x,y,max(0,r),0,tau);c.fillStyle=color;c.fill()
  }
  function line(points,color,width=2,fill=false){
    c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y))
    if(fill){c.closePath();c.fillStyle=color;c.fill()}
    else{c.strokeStyle=color;c.lineWidth=width;c.stroke()}
  }
  function label(s,x,y,size=22,color='white',align='center'){
    c.font='600 '+size+'px system-ui';c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';c.fillText(s,x,y)
  }
  function grad(x,y,u,v,...colors){
    const g=c.createLinearGradient(x,y,u,v)
    colors.forEach((z,i)=>g.addColorStop(i/(colors.length-1),z));return g
  }
  function button(s,fn){
    const b=el('button',tools);b.type='button';b.textContent=s
    b.style.cssText='color:white;background:#ffffff15;border:1px solid #fff4;border-radius:24px;padding:8px 13px;font:600 13px system-ui;cursor:pointer;min-height:42px'
    listen(b,'click',()=>fn(b));return b
  }
  async function copy(value,b){
    const name=b.textContent
    try{
      await navigator.clipboard.writeText(value)
      b.textContent='Copied'
      setTimeout(()=>{b.textContent=name},1100)
    }catch{
      note.replaceChildren()
      const field=el('input',note)
      field.readOnly=true;field.value=value;field.setAttribute('aria-label','Select and copy')
      field.style.cssText='width:min(260px,74vw);padding:5px;border:none;border-radius:5px'
      field.focus();field.select()
    }
  }
  const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches
  const api=setup({copy,c,box,circle,line,label,grad,button,canvas,note,listen,clamp,sin,cos,PI,tau,hypot,abs,round,min,max,floor,reduced})
  let last=null,raf,active=true,t=0,prev=0
  function point(e){
    const r=canvas.getBoundingClientRect(),s=min(r.width/720,r.height/460)
    return [(e.clientX-r.left-r.width/2)/s+360,(e.clientY-r.top-r.height/2)/s+230]
  }
  listen(canvas,'pointerdown',e=>{
    if(!e.isPrimary)return
    canvas.setPointerCapture(e.pointerId);last=point(e);api.down?.(...last)
  })
  listen(canvas,'pointermove',e=>{
    if(!e.isPrimary)return
    const [x,y]=point(e)
    if(last){api.drag?.(x,y,x-last[0],y-last[1]);last=[x,y]}
    else api.hover?.(x,y)
  })
  function up(e){if(last&&e.isPrimary){last=null;api.up?.()}}
  for(const event of ['pointerup','lostpointercapture','pointercancel'])listen(canvas,event,up)
  listen(canvas,'keydown',e=>{
    if(e.key.startsWith('Arrow')){e.preventDefault();api.key?.(/Left|Up/.test(e.key)?-1:1,e.key)}
  })
  let lastPaint=-1000,liveUntil=performance.now()+1600
  const wake=()=>{liveUntil=performance.now()+1800}
  for(const event of ['pointerdown','pointermove','click','keydown','wheel','touchmove'])listen(root,event,wake)
  function frame(now){
    if(!active)return
    if(now-lastPaint < (now>liveUntil && !api.running?.() ? 200 : root.clientWidth<850?30:15)){raf=requestAnimationFrame(frame);return}
    lastPaint=now
    const dt=clamp((now-prev)/16.67,0,2);prev=now;t+=dt
    c.clearRect(0,0,720,460);c.save();api.draw(t,dt);c.restore()
    raf=requestAnimationFrame(frame)
  }
  const observer=new IntersectionObserver(([e])=>{
    active=e.isIntersecting;cancelAnimationFrame(raf)
    if(active)raf=requestAnimationFrame(frame)
  })
  observer.observe(canvas)
  return ()=>{active=false;size.disconnect();abort.abort();observer.disconnect();cancelAnimationFrame(raf);root.replaceChildren()}
}
const scene=({c,box,line,label,grad,circle,button,sin,cos,PI,tau,hypot,clamp,reduced})=>{
 let food=[],fish=[],paused=reduced
 for(let i=0;i<9;i++)fish.push({x:340+260*cos(i*2.4),y:235+155*sin(i*2.4),a:i})
 function feed(x,y){for(let i=0;i<7;i++)food.push([x+24*cos(i*2.4),y+20*sin(i*2.4)]);food=food.slice(-35);paused=false;toggle.textContent='Pause'}
 const toss=()=>feed(360,230)
 button('Feed',toss)
 const toggle=button(paused?'Swim':'Pause',b=>{paused=!paused;b.textContent=paused?'Swim':'Pause'})
 let time=0
 return {down:feed,key:toss,running:()=>!paused,draw(t,d){
 if(!paused)time+=d
 box(0,0,720,460,32,grad(0,0,690,460,'#127579','#09343e','#0a5862'))
 for(let j=0;j<32;j++){let x=j*83%720,y=j*j*17%460;circle(x,y,6+j%11,'#88f9d411')}
 for(const [x,y] of food)circle(x,y,4,'#fbe59e')
 fish.forEach((p,i)=>{
 const dist=a=>hypot(a[0]-p.x,a[1]-p.y)
 const aim=food.slice().sort((a,b)=>dist(a)-dist(b))[0]||[360+260*cos(time*.009+i),230+150*sin(time*.012+i*3)]
 let da=Math.atan2(aim[1]-p.y,aim[0]-p.x)-p.a
 if(!paused){
 p.a+=clamp(Math.atan2(sin(da),cos(da)),-.105,.105)*d
 const speed=food.length?2.6:1.45
 p.x=clamp(p.x+speed*cos(p.a)*d,15,705);p.y=clamp(p.y+speed*sin(p.a)*d,15,445)
 if(food.length&&dist(aim)<24)food.splice(food.indexOf(aim),1)
 }
 c.save();c.translate(p.x,p.y);c.rotate(p.a)
 const s=sin(time*.14+i)*10,col=['#ff713d','#fff7df','#ffbf4d'][i%3]
 line([[-21,0],[-54,s-14],[-48,s],[-54,s+14]],col+'aa',1,true)
 for(let k=-33;k<=25;k+=2)circle(k,s*Math.max(0,-k/36)**2,15*Math.sqrt(1-((k+4)/30)**2),k>-5&&k<9?'#f34c26':col)
 for(let j of [-1,1]){circle(16,7*j,2.5,'#171a22');line([[4,9*j],[-14,24*j],[-9,5*j]],'#ffeaca99',1,true)}
 c.restore()
 })
 for(const [x,y,r] of [[70,72,58],[135,121,40],[643,380,65],[558,418,32]]){
 c.beginPath();c.moveTo(x,y);c.arc(x,y,r,.45,tau-.08);c.fillStyle='#70b975';c.fill()
 for(let a=.5;a<6;a+=.7)line([[x,y],[x+r*cos(a),y+r*sin(a)]],'#afdd7955')
 }
 }}
}
function start(root){return mount(root,"Koi Post","Tap the pond to scatter food. The fish follow the nearest pellet.","#063b42", scene)}
</script>
