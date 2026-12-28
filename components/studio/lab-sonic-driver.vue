<template><div style="height:clamp(340px,72vh,900px)"><div style="height:100%" ref="stage"></div></div></template>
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
    if(now>liveUntil && !api.running?.()){raf=requestAnimationFrame(frame);return}
    if(now-lastPaint<28){raf=requestAnimationFrame(frame);return}
    lastPaint=now
    const dt=clamp((now-prev)/16.67,0,2);prev=now;t+=dt
    c.clearRect(0,0,720,460);c.save();api.draw(t,dt);c.restore()
    raf=requestAnimationFrame(frame)
  }
  const observer=new IntersectionObserver(([e])=>{
    active=e.isIntersecting;wake();cancelAnimationFrame(raf)
    if(active)raf=requestAnimationFrame(frame)
  })
  observer.observe(canvas)
  return ()=>{api.dispose?.();active=false;size.disconnect();abort.abort();observer.disconnect();cancelAnimationFrame(raf);root.replaceChildren()}
}

function scene({c,box,circle,line,label,grad,button,canvas,note,listen,clamp,sin,cos,PI,tau,hypot,abs,round,min,max,floor,reduced}){
 const index=12,title="Sonic Driver",kind=0
 const [bg,ink,accent,soft]=["#10182b","#e9eeff","#59e1fb","#5065c4"]
 const loop=(n,f)=>{for(let i=0;i<n;i++)f(i)}
 const arr=(n,f)=>Array.from({length:n},(_,i)=>f(i))
 const rand=i=>{const q=sin((i+1)*784.35)*19343;return q-floor(q)}
 const xy=(x,y,r,a)=>[x+r*cos(a),y+r*sin(a)]
 const mod=(n,m)=>(n%m+m)%m
 const wrap=(x,y,a,s,f)=>{c.save();c.translate(x,y);c.rotate(a);c.scale(s,s);f();c.restore()}
 const oval=(x,y,w,h,col)=>{c.beginPath();c.ellipse(x,y,abs(w),abs(h),0,0,tau);c.fillStyle=col;c.fill()}
 const ring=(x,y,r,col,w=2,start=0,end=tau)=>{c.beginPath();c.arc(x,y,max(.01,r),start,end);c.lineWidth=w;c.strokeStyle=col;c.stroke()}
 const poly=(x,y,r,n,col,a=0)=>line(arr(n,i=>xy(x,y,r,a+i*tau/n)),col,1,true)
 const sat=x=>clamp(x,0,1)
 const mix=(a,b,p)=>a+(b-a)*p
 const text=(str,x,y,size,col=ink)=>label(str,x,y,size,col)
 const rect=(x,y,w,h,col,r=0)=>box(x-w/2,y-h/2,w,h,r,col)
 let p=.82,target=p,tilt=.2,auto=!reduced&&kind===1,age=0,pan=0,mode=0,anim
 const go=value=>{auto=false;target=sat(value);if(anim)anim.pause().progress(target)}
 let play
 if(kind===0){
 button('Assemble',()=>go(0));button('Separate',()=>go(1));button('Rotate',()=>tilt+=PI/2)
 }else if(kind===3){
 const obj={v:0}
 anim=gsap.timeline({paused:true,onUpdate:()=>{p=clamp(obj.v,0,1)}}).to(obj,{v:1,duration:2.6,ease:"power2.inOut"})
 anim.progress(.45)
 if(!reduced)anim.play()
 button('Replay',()=>anim.restart());play=button('Pause',b=>{if(anim.paused()||!anim.isActive()){if(anim.progress()===1)anim.restart();else anim.resume();b.textContent='Pause'}else{anim.pause();b.textContent='Play'}});button('Reverse',()=>anim.reverse())
 }else{
 button('Start',()=>go(0));play=button(auto?'Pause':'Play',b=>{auto=!auto;age=Math.acos(1-2*sat(p));b.textContent=auto?'Pause':'Play'});button('End',()=>go(1))
 }
 listen(canvas,'wheel',e=>{
 const next=sat(target+clamp(e.deltaY/700,-.16,.16))
 if(kind!==3&&next!==target){e.preventDefault();go(next)}
 })
 function drag(x,y,dx,dy){
 if(kind===0){tilt+=dx*.008;go(target-dy/250)}
 else if(kind===1){go(x/720);pan=clamp((y-230)/190,-1,1)}
 else go((abs(dx)>abs(dy)?dx:-dy)/350+(anim?anim.progress():target))
 }
 return {dispose:()=>anim?.kill(),key:d=>go((anim?anim.progress():target)+.08*d),
 down(x,y){if(y>410)go(x/720)},drag,hover(x,y){if(kind===1){pan=(y-230)/230;if(!auto)target=sat(x/720);else age=Math.acos(1-2*sat(x/720))}},
 running:()=>auto||anim?.isActive()||(!anim&&abs(p-target)>.001),
 draw(t,dt){
 if(auto){age+=dt*.009;target=.5-.5*cos(age)}
 if(anim){const s=anim.isActive()?'Pause':'Play';if(play.textContent!==s)play.textContent=s}
 else if(play&&play.textContent!==(auto?'Pause':'Play'))play.textContent=auto?'Pause':'Play'
 if(!anim)p+=(target-p)*(reduced?1:1-.81**dt)
 const q=1-p,X=360,Y=230
 const u=(i,n)=>sat(p*1.6-i*.6/n)
 box(0,0,720,460,0,bg)
 c.save()
 const pieces=[["grille",105,11,1],["ring",117,8,3],["coil",67,23,2],["glass",74,7,1],["ring",115,17,2],["grille",114,5,2]]
const a=tilt+.5,sy=.36+.095*cos(tilt)
function disc(r,h,color){
 for(let j=h;j>0;j-=1.5)oval(0,j,r,r*sy,grad(-r,0,r,0,'#111727',color,'#20232f',color,'#080b14'))
 oval(0,0,r,r*sy,grad(-r,-30,r,30,color,'#edf4ff',color,'#697787'))
 oval(0,0,r-3,r*sy-2,color)
}
const metals=['#c1cadd','#444e60','#212735','#7e889c',accent]
const details=(r,type)=>{
 const cut=(r,col)=>circle(0,0,r,col)
 if(type==='gear'||type==='iris'||type==='fan'){
 let n=type==='gear'?24:type==='fan'?7:11
 loop(n,i=>wrap(0,0,i*tau/n+p,1,()=>{
 if(type==='gear')rect(r-3,0,26,16,ink,3)
 else line([[6,0],[r*.61,-r*.25],[r-7,-3],[r*.85,r*.22],[r*.4,r*.18]],i%2?soft:accent,1,true)
 }))
 cut(24,'#121726');cut(13,ink)
 }else if(type==='glass'||type==='crystal'){
 const g=c.createRadialGradient(-r*.3,-r*.2,1,0,0,r)
 g.addColorStop(0,'#ecfffe');g.addColorStop(.26,accent);g.addColorStop(.7,'#192346');g.addColorStop(1,soft)
 cut(r-5,g);ring(0,0,r*.76,'#ffffffad',4,3.3,4.7)
 }else if(type==='dial'){
 cut(r-5,'#151824');loop(60,i=>wrap(0,0,i*tau/60,1,()=>rect(0,-r+15,3,i%5?6:20,ink)))
 line([[0,-r*.62],[0,0],[r*.5,20]],accent,9);cut(8,ink)
 }else if(type==='coil'||type==='grille'||type==='groove'){
 if(type==='grille'){for(let i=-r;i<r;i+=10)for(let j=-r;j<r;j+=10)if(hypot(i,j)<r-6)circle(i,j,3,'#060915')}
 else{for(let j=10;j<r-4;j+=5)ring(0,0,j,type==='coil'?'#f5a164':'#848798',2);cut(r*.3,accent)}
 }else if(type==='core'||type==='valve'){poly(0,0,r*.82,6,accent,a);cut(r*.5,'#191c28');cut(r*.32,soft)}
 else{cut(r*.78,'#121520');ring(0,0,r*.83,accent,3);loop(8,i=>circle(...xy(0,0,r*.91,i*tau/8),3,'#151926'))}
}
const g=c.createRadialGradient(352,200,10,352,200,362)
g.addColorStop(0,soft+'55');g.addColorStop(1,bg);box(0,0,720,460,0,g)
loop(19,i=>line([[0,230+i*16],[720,230+i*16]],'#ffffff09',1))
label('OBJECT   /   '+String(index+1).padStart(2,'0'),18,28,16,accent,'left')
label(title,18,57,24,ink,'left')
label(round(p*100)+'%',700,30,22,ink,'right')
oval(350,393,150,19,'#0004')
const spacing=(115+137*p)/(pieces.length-1)
const pos=i=>[(i-(pieces.length-1)/2)*sin(a)*170*p/(pieces.length-1)+338,218-(i-(pieces.length-1)/2)*spacing]
c.setLineDash([6,7]);line([pos(-.6),pos(pieces.length-.4)],'#fff6');c.setLineDash([])
pieces.forEach(([type,r,h,m],i)=>{
 const [x,y]=pos(i)
 wrap(x,y,0,1,()=>{
 const color=metals[m]
 if(['board','cell','panel','chip','keys','screen','plate','sensor'].includes(type)){
 c.scale(1,sy);c.rotate(a);const w=r*2,b=r*(index%2?1.25:1.68)
 for(let k=h;k>=0;k-=1.5)rect(sin(a)*k/sy,cos(a)*k/sy,w,b,k?grad(-r,0,r,0,color,'#121724',color):color,12)
 if(type==='screen'||type==='sensor'){
 rect(0,0,w-12,b-12,grad(-r,0,r,r,'#120e2f',accent,soft,'#121126'),9)
 loop(7,j=>rect(0,(j-3)*13,w*.62,3,'#ffffff55'))
 }else if(type==='keys'){loop(24,j=>rect((j%6-2.5)*w/7,(floor(j/6)-1.5)*b/5,w/8,b/6,j===5?accent:ink,4))}
 else if(type==='board'||type==='chip'){
 loop(14,j=>{let x=(j-6.5)*w/16;line([[x,-b*.45],[x,0],[0,b*.37]],'#ffd080',2);rect(x,-b*.43,6,11,ink)})
 rect(0,0,w*.36,b*.53,'#0d1219',6);text('X'+(index+1),0,0,24,accent)
 }else if(type==='cell')loop(4,j=>rect((j-1.5)*r*.42,0,r*.37,b*.83,grad(0,-60,0,60,accent,'#333744',accent),9))
 else loop(4,j=>circle((j%2-.5)*(w-26),(floor(j/2)-.5)*(b-26),6,'#171924'))
 }else{disc(r,h,color);c.scale(1,sy);c.rotate(a+(i%2?1:-1)*p*.66);details(r,type)}
 })
 if(p>.31){const side=i%2,tx=side?575:138
 const from=x+(side?1:-1)*r*.78
 line([[from,y],[tx,y]],'#ffffff69',1.4);circle(from,y,3,accent)
 label(type.toUpperCase(),tx+(side?8:-8),y,16,ink,side?'left':'right')
 }
})
 c.restore()
 box(16,443,688,5,2,'#ffffff44');box(16,443,688*sat(anim?anim.progress():p),5,2,accent);circle(16+688*sat(anim?anim.progress():p),445,7,'white')
 }}
}
function start(root){return mount(root,"Sonic Driver","Drag up to separate parts. Drag sideways to rotate.","#10182b",scene)}
</script>
