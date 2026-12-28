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
const scene=({c,box,circle,line,label,grad,button,clamp,sin,cos,PI,abs,floor,reduced})=>{
 let page=0,f=0,target=0,dir=1,dragging=false
 const titles=['Dawn','Tides','Bloom','Dunes','Orbit','Frost','Vale','Dusk']
 function turn(d){if(f||page+d<0||page+d>3)return;dir=d;target=1}
 const prev=button('← Previous',()=>turn(-1)),next=button('Next →',()=>turn(1))
 function art(n){
 const a=document.createElement('canvas');a.width=306;a.height=390
 const g=a.getContext('2d')
 g.fillStyle='#f8f4e6';g.fillRect(0,0,306,390)
 g.fillStyle='#2f2922';g.font='italic 54px Georgia';g.fillText(titles[n],24,73)
 g.font='14px system-ui';g.fillText('FIELD NOTES     /     0'+(n+1),24,363)
 g.fillStyle='hsl('+n*42+' 49% 61%)';g.fillRect(23,100,260,232)
 g.save();g.beginPath();g.rect(23,100,260,232);g.clip()
 for(let j=0;j<19;j++){
 g.beginPath();g.arc(146+cos(n)*45,210+sin(n)*40,155-j*8,0,PI*2)
 g.fillStyle=j%2?'#202022':'#f9e8c6';g.fill()
 }
 g.restore();return a
 }
 const pages=titles.map((_,i)=>art(i))
 return {key:turn,down(x){if(target||f)return;dir=x>360?1:-1;dragging=page+dir>=0&&page+dir<=3},
 drag(x){if(dragging)f=clamp(.5+(360-x)*dir/612,0,1)},
 up(){if(dragging){target=f>.35?1:0;dragging=false}},
 draw(t,dt){
 if(!dragging){f+=clamp(target-f,-.047*dt,.047*dt);if(reduced)f=target}
 if(f>=1&&!dragging){page+=dir;target=f=0}
 prev.disabled=!page;next.disabled=page===3
 prev.style.opacity=page?1:.4;next.style.opacity=page<3?1:.4
 box(46,33,628,401,6,'#ac9871')
 c.drawImage(pages[2*page-(f&&dir<0?2:0)],54,35)
 c.drawImage(pages[2*page+1+(f&&dir>0?2:0)],360,35)
 box(321,35,78,390,0,grad(321,0,399,0,'#0000','#25160855','#0000'))
 if(f){
 const front=2*page+(dir>0?1:0)
 for(let i=0;i<306;i+=2){
 const a=PI*f+.28*sin(PI*f)*(i/306-.5)
 const x=360+dir*i*cos(a),lift=sin(a)*i*.12
 const src=cos(a)>0?front:front+dir
 const u=(dir*cos(a)>0)?i:304-i
 c.drawImage(pages[src],u,0,2,390,x-1,35-lift,3.4,390+lift*1.5)
 box(x-1,35-lift,3.4,390+lift*1.5,0,'rgba(40,22,0,'+.14*sin(a)+')')
 }
 }
 }}
}
function start(root){return mount(root,"Folio Turn","Swipe across the paper or turn pages with the buttons.","#393832", scene)}
</script>
