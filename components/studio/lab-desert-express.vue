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
 const index=2,title="Desert Express",kind=1
 const [bg,ink,accent,soft]=["#161924","#fffbf1","#ffc764","#5783a4"]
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
 let p=.44,target=p,tilt=.2,auto=!reduced&&kind===1,age=0,pan=0,mode=0,anim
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
 
function sky(){
 box(0,0,720,460,0,grad(0,0,0,427,bg,soft,accent))
 circle(195+130*p,116+pan*22,64,ink)
}
function ridge(y,h,l,col){
 line([[0,480],...arr(181,i=>{let a=i*.055+p*l;return [i*4,y+pan*l*5+h*(sin(a)+.32*cos(a*3.4)+.12*sin(a*7.7))]}),[720,480]],col,1,true)
}
function stars(){
 loop(175,i=>circle(mod(rand(i)*720-p*150*rand(i+302),720),rand(i+211)*460,.5+rand(i+41)*1.5,ink+'aa'))
}
function sea(){
 box(0,0,720,460,0,grad(0,0,160,460,soft,bg,'#050d1b'));stars()
 loop(8,i=>line([[i*132,0],[i*132+68,0],[i*132-140+p*92,460]],'#ffffff0c',1,true))
}
function float(n,fn){loop(n,i=>{let s=.3+i/n;fn(mod(rand(i+12)*935+p*431*s,940)-100,mod(rand(i+23)*567+pan*95*s+sin(i+p*4)*26,575)-54,s)})}
sky();ridge(185,39,1,soft);ridge(276,50,3,accent);loop(24,i=>box(mod(i*51-p*560,1190)-40,295,19,180,2,bg));box(0,290,720,20,0,bg);loop(8,i=>{let x=mod(140*i+p*620,1120)-140;box(x,219,136,67,9,ink);box(x,261,136,8,0,soft);loop(5,j=>box(x+9+j*25,230,18,21,4,bg))});ridge(426,41,6,bg)
 c.restore()
 box(16,443,688,5,2,'#ffffff44');box(16,443,688*sat(anim?anim.progress():p),5,2,accent);circle(16+688*sat(anim?anim.progress():p),445,7,'white')
 }}
}
function start(root){return mount(root,"Desert Express","Move across the scene or scroll to shift depth.","#161924",scene)}
</script>
