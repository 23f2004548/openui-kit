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
const scene=({c,line,button,clamp,hypot,sin,cos,abs,min,max,reduced})=>{
 const cols=31,pts=[],edges=[]
 for(let j=0;j<19;j++)for(let i=0;i<cols;i++){
 let x=90+i*18,y=42+j*18
 const p={x,y,u:x,v:y,pin:!j}
 if(i)edges.push([pts.at(-1),p]);if(j)edges.push([pts.at(-cols),p]);pts.push(p)
 }
 let held,wind=reduced?0:1,gust=0
 const blow=()=>gust=20
 button('Gust',blow);button(wind?'Still air':'Breeze',b=>{wind=1-wind;b.textContent=wind?'Still air':'Breeze'})
 button('Reset',()=>{held=null;gust=0;pts.forEach((p,i)=>{p.x=p.u=90+i%cols*18;p.y=p.v=42+Math.floor(i/cols)*18})})
 return {running:()=>!!wind||!!held,down(x,y){held=pts.filter(p=>!p.pin).sort((a,b)=>hypot(a.x-x,a.y-y)-hypot(b.x-x,b.y-y))[0]},
 drag(x,y){if(held){held.u=held.x=clamp(x,0,720);held.v=held.y=clamp(y,0,450)}},up(){held=null},key:blow,draw(t,dt){
 gust*=.91**dt
 for(const p of pts)if(!p.pin&&p!==held){
 let x=p.x,y=p.y
 p.x=clamp(x+(x-p.u)*.98+(.19*wind*sin(y*.026+t*.049)+gust*.11)*dt,4,716)
 p.y=clamp(y+(y-p.v)*.98+(.35+wind*.12*cos(x*.06+t*.04)-gust*.08)*dt,0,454)
 p.u=x;p.v=y
 }
 for(let step=0;step<6;step++)for(const [a,b] of edges){
 let dx=b.x-a.x,dy=b.y-a.y,s=.5*(1-18/max(.01,hypot(dx,dy)))
 if(!a.pin&&a!==held){a.x+=dx*s;a.y+=dy*s}
 if(!b.pin&&b!==held){b.x-=dx*s;b.y-=dy*s}
 }
 for(let j=0;j<18;j++)for(let i=0;i<30;i++){
 let n=j*cols+i,a=pts[n],b=pts[n+1]
 const points=[a,b,pts[n+cols+1],pts[n+cols]].map(p=>[p.x,p.y])
 const l=clamp(55+16*sin(i*.65+t*.025*wind+j*.18)+(b.y-a.y)*2,24,83)
 const color='hsl('+(231+j*2)+' 80% '+l+'%)'
 line(points,color,1,true);line(points,color,1)
 if(i%5===0||j%5===0)line(points.slice(0,3),'#fff3',1)
 }
 line([[74,40],[646,40]],'#d3d2df',6)
 }}
}
function start(root){return mount(root,"Silk Field","Pull a fold of the fabric, release it, or send a gust across the weave.","#191628", scene)}
</script>
