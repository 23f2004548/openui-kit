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
const scene=({c,box,line,circle,label,button,hypot,round})=>{
 const pts=[[68,125],[210,125],[350,248],[520,248],[640,130],[210,350],[350,350],[590,350],[350,90]]
 const names=['Cove','Mill','Central','Pines','Hill','Port','Lake','Pier','Park']
 const routes=[[0,1,2,3,4],[1,5,6,7,3],[8,2,6]]
 let a=0,b=7,next=0
 function path(){const q=[[a]],seen=new Set([a]);while(q.length){const p=q.shift(),u=p.at(-1);if(u===b)return p
 for(const r of routes){const n=r.indexOf(u);if(n<0)continue
 for(const z of [r[n+1],r[n-1]])if(z!=null&&!seen.has(z)){seen.add(z);q.push([...p,z])}}}}
 function pick(i){if(!next)a=i;else b=i;next=1-next}
 button('Swap',()=>{[a,b]=[b,a]});button('Next stop',()=>pick(((next?b:a)+1)%9))
 return {down(x,y){const i=pts.findIndex(([u,v])=>hypot(x-u,y-v)<48);if(i>=0)pick(i)},key:d=>pick(((next?b:a)+d+9)%9),draw(){
 box(0,0,720,460,26,'#f3eedc');c.lineJoin='round'
 routes.forEach((r,i)=>line(r.map(n=>pts[n]),['#ff643c','#55b697','#7266dd'][i],16))
 const p=path();c.setLineDash([7,6]);line(p.map(n=>pts[n]),'#17273a',5);c.setLineDash([])
 pts.forEach(([x,y],i)=>{circle(x,y,18,'#162336');circle(x,y,12,p.includes(i)?'#ffda4a':'white');label(names[i],x,y-35,21,'#162336')})
 label(names[a]+' → '+names[b],30,419,27,'#162336','left');label((p.length-1)+' stops   /   Pick '+(next?'end':'start'),686,419,21,'#162336','right')
 }}
}
function start(root){return mount(root,"Last Tram","Choose two stops to find the shortest route through the network.","#232534", scene)}
</script>
