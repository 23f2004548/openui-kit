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
const scene=({c,box,circle,label,grad,button,clamp,hypot,sin,cos,floor})=>{
 let x=390,y=209,power=.38,theme=0,src
 const lens=document.createElement('canvas');lens.width=lens.height=260
 const ctx=lens.getContext('2d'),pixels=ctx.createImageData(260,260)
 function paint(){
 const surface=document.createElement('canvas');surface.width=720;surface.height=460
 const g=surface.getContext('2d')
 g.fillStyle=theme?'#d8fab0':'#ff552e';g.fillRect(0,0,720,460)
 g.fillStyle=theme?'#214238':'#331477'
 for(let i=0;i<25;i++){g.beginPath();g.arc(560,15,16*i,0,7);g.lineWidth=8;g.strokeStyle=g.fillStyle;g.stroke()}
 g.font='900 150px system-ui';g.fillText('Tide',39,241)
 g.font='600 22px system-ui';g.fillText('STUDY   04     /     REFRACTION',52,405)
 src=g.getImageData(0,0,720,460).data
 return surface
 }
 let bg=paint(),dirty=true
 button('Curvature',()=>{power=power>.5?.2:power+.2;dirty=true})
 button('Palette',()=>{theme=1-theme;bg=paint();dirty=true})
 function move(a,b){x=clamp(a,130,590);y=clamp(b,130,330);dirty=true}
 return {drag:move,down:move,key:(d,k)=>/Up|Down/.test(k)?move(x,y+d*20):move(x+d*20,y),draw(){
 if(dirty){
 for(let j=-130;j<130;j++)for(let i=-130;i<130;i++){
 const r=hypot(i,j)/130;if(r>=1)continue
 const f=1-power*(1-r*r)-.21*r**9
 const a=4*(floor(x+i*f)+720*floor(y+j*f)),b=4*((j+130)*260+i+130)
 const glint=160*r**24+90*Math.exp(-((r-.89)**2)*900)*Math.max(0,-(i+j)/180)
 for(let m=0;m<3;m++)pixels.data[b+m]=src[a+m]+glint+9
 pixels.data[b+3]=255
 }
 ctx.putImageData(pixels,0,0);dirty=false
 }
 c.drawImage(bg,0,0);c.shadowBlur=25;c.shadowOffsetY=14;c.shadowColor='#0006';c.drawImage(lens,x-130,y-130)
 }}
}
function start(root){return mount(root,"Tidal Glass","Drag the optical lens across the print. Change its curvature or color.","#11121b", scene)}
</script>
