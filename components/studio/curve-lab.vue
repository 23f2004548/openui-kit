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
const scene=({c,box,circle,line,label,button,clamp,hypot,round,copy})=>{
 let handles=[[215,276],[213,62]],i=0,start=performance.now()
 const css=()=> 'cubic-bezier('+handles.flatMap(([x,y])=>[(x-64)/390,(360-y)/300]).map(a=>a.toFixed(2)).join(', ')+')'
 const play=()=>start=performance.now()
 button('Replay',play);button('Linear',()=>{handles=[[64,360],[454,60]];play()})
 button('Copy CSS',b=>copy(css(),b))
 function move(x,y){handles[i]=[clamp(x,64,454),clamp(y,10,402)];play()}
 return {down(x,y){let d=handles.map(([a,b])=>hypot(a-x,b-y));i=d[1]<d[0]?1:0;move(x,y)},drag:move,key:d=>move(handles[i][0]+12*d,handles[i][1]),draw(){
 for(let j=0;j<=10;j++){line([[64+j*39,60],[64+j*39,360]],'#fff2',1);line([[64,60+j*30],[454,60+j*30]],'#fff2',1)}
 const [a,b]=handles
 line([[64,360],a],'#b99aff');line([[454,60],b],'#b99aff')
 c.beginPath();c.moveTo(64,360);c.bezierCurveTo(...a,...b,454,60);c.strokeStyle='#c2fd80';c.lineWidth=6;c.stroke()
 for(const p of handles)circle(...p,13,'#bd98ff')
 const w=clamp((performance.now()-start)/1500,0,1)
 const bez=(t,j)=>[64,360][j]*(1-t)**3+3*a[j]*t*(1-t)**2+3*b[j]*(1-t)*t*t+[454,60][j]*t**3
 let u=0,v=1;for(let j=0;j<14;j++){let k=(u+v)/2;if(bez(k,0)<64+390*w)u=k;else v=k}
 box(563,28,68,364,34,'#fff1');circle(597,bez(u,1),25,'#c2fd80');label(css(),360,430,23)
 }}
}
function start(root){return mount(root,"Curve Lab","Drag either handle to edit the motion curve. Replay the preview.","#17191d", scene)}
</script>
