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
 let yaw=.5,tilt=.38,color=0,mesh=12,moving=!reduced
 const themes=['#66ffe1','#ffa865','#c0a8ff']
 button('Finish',()=>color=(color+1)%3)
 button('Grille',()=>mesh=mesh===12?24:12)
 const spin=button(moving?'Stop':'Rotate',b=>{moving=!moving;b.textContent=moving?'Stop':'Rotate'})
 const stop=()=>{moving=false;spin.textContent='Rotate'}
 return {running:()=>moving,down:stop,drag(a,b,u,v){yaw+=u*.014;tilt=clamp(tilt+v*.006,-1,1)},key(d){stop();yaw+=d*.25},draw(t,dt){
 if(moving)yaw+=dt*.008
 let col=themes[color]
 label('HALO    /    S–01',30,36,19,col,'left')
 label(['Seafoam','Amber','Iris'][color]+'   •   '+mesh+' mm',690,424,19,col,'right')
 for(let j=0;j<13;j++)line([[0,294+j*j],[720,294+j*j]],col+'22',1)
 for(let j=-8;j<9;j++)line([[360+j*60,460],[360+j*20,294]],col+'22',1)
 function project(a,y,r=115){
 let x=r*cos(a+yaw),z=r*sin(a+yaw),d=z*cos(tilt)+y*sin(tilt),s=850/(850-d)
 return [360+x*s,220+(y*cos(tilt)-z*sin(tilt))*s,d]
 }
 const faces=[]
 for(let i=0;i<72;i++){
 let a=i*tau/72,b=a+tau/72
 const points=[project(a,-125),project(b,-125),project(b,125),project(a,125)]
 faces.push([points[0][2],points,i])
 }
 for(const [d,p,i] of faces.sort((a,b)=>a[0]-b[0])){
 line(p,'#092028',1,true);line(p,col+(d>0?'88':'30'),1)
 if(d>0&&i%2===0)for(let y=-98;y<109;y+=mesh){const [a,b]=project(i*tau/72,y);circle(a,b,mesh*.13,col)}
 }
 const top=tilt>0?-125:125
 for(let r=115;r>24;r-=15){
 const pts=Array.from({length:73},(_,i)=>project(i*tau/72,top,r))
 if(r===115)line(pts,'#10242d',1,true)
 line(pts,col,2)
 }
 const [u,v]=project(0,0,117)
 if(cos(yaw-tau/4)>0){box(u-21,v-38,42,76,20,col);label('+',u,v-13,24,'#07151a');label('−',u,v+14,24,'#07151a')}
 }}
}
function start(root){return mount(root,"Halo Configurator","Drag to rotate a holographic speaker. Choose a finish and grille.","#06171c", scene)}
</script>
