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
  const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches
  const api=setup({c,box,circle,line,label,grad,button,canvas,note,listen,clamp,sin,cos,PI,tau,hypot,abs,round,min,max,floor,reduced})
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
const scene=({c,box,circle,line,label,grad,button,clamp,sin,cos,tau,round,reduced})=>{
 const cards=['Activity','Sleep','Focus','Steps','Energy','Heart rate'].map((name,i)=>({name,i,x:360,y:220,u:0,v:0}))
 let active=cards[0],held=null
 const swap=d=>{let i=cards.indexOf(active);cards.splice(i,1);cards.splice(clamp(i+d,0,5),0,active)}
 button('← Move',()=>swap(-1));button('Select next',()=>active=cards[(cards.indexOf(active)+1)%6]);button('Move →',()=>swap(1))
 function index(x,y){return clamp(round((x-132)/228),0,2)+3*clamp(round((y-121)/218),0,1)}
 return {key:swap,down(x,y){held=active=cards[index(x,y)]},drag(x,y){
 if(!held)return
 held.x=clamp(x,105,615);held.y=clamp(y,100,360)
 cards.splice(cards.indexOf(held),1);cards.splice(index(x,y),0,held)
 },up(){held=null},draw(t,dt){
 for(const p of [...cards.filter(a=>a!==held),...(held?[held]:[])]){
 const j=cards.indexOf(p),x=132+j%3*228,y=121+218*Math.floor(j/3),i=p.i
 if(p!==held){
 p.u=(p.u+(x-p.x)*.105*dt)*.69**dt;p.v=(p.v+(y-p.y)*.105*dt)*.69**dt
 p.x=reduced?x:p.x+p.u*dt;p.y=reduced?y:p.y+p.v*dt
 }
 c.save();c.translate(p.x,p.y)
 if(p===held)c.rotate(.06)
 if(p===active)box(-110,-104,220,208,28,'white')
 box(-105,-99,210,198,24,['#d9fe87','#bfaff8','#ffca9b','#f6f2e9','#9fe0cf','#ffa7ab'][i])
 label(p.name,-82,-66,20,'#1a2020','left')
 label(['76%','7h 42','48m','6,541','584','72 bpm'][i],-82,-18,39,'#1a2020','left')
 const pts=[]
 for(let k=0;k<16;k++){
 let a=k*10-75,b=45+sin(k*.65+i)*16+cos(k*1.7)*7
 if(i%2)pts.push([a,b]);else box(a,b,6,76-b,3,'#19201f')
 }
 if(pts.length)line(pts,'#191e20',5)
 c.restore()
 }
 }}
}
function start(root){return mount(root,"Spring Board","Drag a tile to reorder. Select one and use the arrows to move it.","#16181c", scene)}
</script>
