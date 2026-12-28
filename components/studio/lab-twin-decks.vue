<template><div style="height:clamp(340px,72vh,900px)"><div style="height:100%" ref="stage"></div></div></template>
<script setup>
import {ref,onMounted,onBeforeUnmount} from 'vue'

const stage=ref(null)
let stopScene
onMounted(()=>{stopScene=start(stage.value)})
onBeforeUnmount(()=>stopScene?.())
function start(root){
 const title="Twin Decks",index=0,accent="#ffc764"
 const host=document.createElement('div')
 root.replaceChildren(host)
 const shadow=host.attachShadow({mode:'open'})
 shadow.innerHTML='<style>*{box-sizing:border-box;min-width:0}input,select,audio{max-width:100%;width:100%}input[type=file]{font-size:12px;padding:6px}input[type=color]{height:48px;padding:4px}input[type=color]::-webkit-color-swatch{border:0;border-radius:7px}input[type=range]{min-height:28px}label{overflow-wrap:anywhere}section{grid-template-columns:minmax(0,1fr);color:#faf9ff;font:15px system-ui;background:radial-gradient(ellipse at top left,var(--a),transparent 105%),#10131b;background-blend-mode:soft-light;min-height:100%;padding:clamp(7px,2vw,24px);display:grid;place-items:center;container-type:inline-size}article{width:min(100%,680px);min-width:0;padding:clamp(12px,4cqw,32px);border-radius:25px;border:1px solid #ffffff29;background:linear-gradient(135deg,#ffffff0d,#0002);box-shadow:0 22px 70px #0003}header,footer,.row{display:flex;align-items:center;gap:9px;flex-wrap:wrap}header{justify-content:space-between;color:var(--a);letter-spacing:-.04em;font-size:clamp(19px,5cqw,30px);font-weight:650}small{font:12px monospace;letter-spacing:.08em;color:#ccc}main{display:grid;gap:12px;margin:17px 0;min-width:0}main>*{min-width:0}button,input,select,textarea{border:1px solid #ffffff30;border-radius:12px;background:#171921;color:white;font:inherit;max-width:100%;padding:10px;min-height:42px;accent-color:var(--a)}button{cursor:pointer;font-weight:600;touch-action:manipulation}button:hover,button:focus-visible{outline:2px solid var(--a)}button.on,button:active,footer button:first-child{background:var(--a);color:#13141c}input[type=range]{width:100%;padding:0}output{display:block;font-size:clamp(22px,7cqw,44px);font-weight:630;letter-spacing:-.04em;color:var(--a);overflow-wrap:anywhere}label{display:grid;gap:4px;color:#efedf8}p{margin:8px 0 0;color:#c2c7d6;font-size:13px;overflow-wrap:anywhere}.grid{display:grid;gap:6px;grid-template-columns:repeat(auto-fit,minmax(54px,1fr))}.keys{display:flex;gap:3px;align-items:start;position:relative;user-select:none;touch-action:none}.keys button{flex:1;min-width:0;padding:2px;font-size:12px;touch-action:none;height:clamp(88px,28cqw,184px);background:linear-gradient(#c0bed5,#fff);color:#191c24;display:flex;align-items:end;justify-content:center;padding-bottom:10px;border-radius:5px;box-shadow:inset 0 -6px #0003}.keys .black{position:absolute;height:58%;width:8%;background:#14141d;color:#fff;z-index:2}.keys button.on,.pad.on{background:var(--a);color:#12151d;box-shadow:0 0 22px var(--a)}.pad{border-bottom:5px solid var(--a);background:#ffffff0d;touch-action:none;font-size:13px}.disc{width:100%;aspect-ratio:1;border-radius:100%;background:radial-gradient(circle,#111 3%,var(--a) 4% 23%,transparent 24%),conic-gradient(transparent,#fff4,transparent 24%,#fff1,transparent 70%),repeating-radial-gradient(#161620 0px 3px,#323340 4px 5px);touch-action:none;cursor:grab}.meters{height:49px;display:flex;align-items:center;gap:3px}.meters i{background:var(--a);flex:1;border-radius:2px}.wide{width:100%}audio{width:100%}@container(max-width:390px){article{padding:11px}main{gap:7px;margin:10px 0}button{font-size:13px}header small{display:none}.row{gap:6px}input{font-size:14px}}@media(max-height:500px){header{font-size:19px}section{padding:7px}article{padding:12px}main{margin:9px 0;gap:6px}label,button,input{font-size:13px}.meters{height:30px;overflow:hidden}.disc{max-width:138px;margin:auto}footer{gap:5px}footer button{padding:7px;min-height:36px}}@container(max-width:310px){.deck-grid{grid-template-columns:minmax(0,1fr)!important}.deck-grid .disc{width:95px;margin:auto}.grid button{padding-inline:2px}}input[type=range]{min-height:28px;padding:0}</style><section><article><header></header><main></main><footer></footer><p></p></article></section>'
 host.style.cssText='display:block;height:100%;overflow:auto;--a:'+accent
 shadow.querySelector('section').style.height='auto'
 const el=(tag,parent,txt='',cls='')=>{const node=document.createElement(tag);parent.append(node);node.textContent=txt;node.className=cls;return node}
 const $=s=>shadow.querySelector(s),head=$('header'),main=$('main'),foot=$('footer'),note=$('p')
 head.textContent=title;el('small',head,'SERIES  /  '+String(index+1).padStart(2,'0'))
 const abort=new AbortController(),signal=abort.signal,clean=[]
 const listen=(node,name,fn)=>node.addEventListener(name,fn,{signal})
 const btn=(name,fn,parent=foot)=>{let b=el('button',parent,name);b.type='button';b.onclick=()=>fn(b);return b}
 const field=(name,value,type='text',parent=main)=>{let l=el('label',parent,name),f=el('input',l);f.type=type;f.value=value;return f}
 const out=()=>el('output',main),row=()=>el('div',main,'','row'),grid=n=>{const b=el('div',main,'','grid');b.style.gridTemplateColumns='repeat('+n+',minmax(0,1fr))';return b}
 const range=(name,a,b,v,fn,parent=main)=>{let f=field(name,v,'range',parent);f.min=a;f.max=b;f.oninput=()=>fn(+f.value);return f}
 const list=(n,f)=>Array.from({length:n},(_,i)=>f(i)),clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
 const feedback=s=>note.textContent=s
 const every=(fn,ms)=>{const t=setInterval(fn,ms);clean.push(()=>clearInterval(t))}
 const copy=async s=>{try{await navigator.clipboard.writeText(s);feedback('Copied')}catch{note.replaceChildren();const f=field('Select and copy',s,'text',note);f.select()}}
 note.textContent="Load two audio files, drag platters to seek and blend using the crossfader."
 let ctx,fade=.5
const decks=grid(2),players=[]
decks.classList.add('deck-grid')
function init(){
 if(!ctx)ctx=new AudioContext()
 if(ctx.state==='suspended')ctx.resume()
}
function mix(){players.forEach((p,i)=>{if(p.gain)p.gain.gain.setTargetAtTime(.67*(i?Math.sin(fade*Math.PI/2):Math.cos(fade*Math.PI/2)),ctx.currentTime,.01)})}
for(const id of ['A','B']){
 const p={buffer:null,gain:null,node:null,pos:0,speed:1,loop:false,started:0,load:0}
 players.push(p)
 const pane=el('div',decks)
 const platter=el('div',pane,'','disc')
 const input=field('Deck '+id,'','file',pane);input.accept='audio/*'
 const clock=el('p',pane,'No audio loaded')
 function position(){
 if(!p.node)return p.pos
 const x=p.pos+(ctx.currentTime-p.started)*p.speed
 return p.loop?x%p.buffer.duration:Math.min(x,p.buffer.duration)
 }
 function pause(){
 if(p.node){p.pos=position();p.node.onended=null;p.node.stop();p.node.disconnect();p.node=null}
 play.textContent='Play'
 }
 function start(){
 if(!p.buffer)return feedback('Load deck '+id+' first.')
 init();pause()
 if(p.pos>=p.buffer.duration-.01)p.pos=0
 p.node=ctx.createBufferSource();p.node.buffer=p.buffer;p.node.loop=p.loop;p.node.playbackRate.value=p.speed
 p.node.connect(p.gain);p.started=ctx.currentTime;p.node.start(0,p.pos)
 p.node.onended=()=>{p.node=null;p.pos=0;play.textContent='Play'}
 play.textContent='Pause'
 }
 function seek(x){const live=!!p.node;pause();p.pos=clamp(x,0,p.buffer.duration);if(live)start()}
 p.start=start;p.pause=pause
 const scrub=range('Position',0,1000,0,x=>{if(p.buffer)seek(x*p.buffer.duration/1000)},pane)
 const r=el('div',pane,'','row')
 const play=btn('Play',()=>p.node?pause():start(),r)
 btn('Cue',()=>{pause();p.pos=0},r)
 btn('Loop',b=>{p.loop=!p.loop;if(p.node)p.node.loop=p.loop;b.classList.toggle('on',p.loop)},r)
 range('Speed '+id,50,150,100,x=>{p.pos=position();p.speed=x/100;if(p.node){p.started=ctx.currentTime;p.node.playbackRate.value=p.speed}},pane)
 input.onchange=async()=>{
 const f=input.files[0];if(!f)return
 init();pause();p.buffer=null;p.pos=0
 if(!p.gain){p.gain=ctx.createGain();p.gain.connect(ctx.destination);mix()}
 clock.textContent='Loading…';const token=++p.load
 try{const data=await ctx.decodeAudioData(await f.arrayBuffer());if(token===p.load)p.buffer=data}
 catch{clock.textContent='Unsupported audio'}
 }
 let last,resume
 platter.onpointerdown=e=>{if(!p.buffer)return input.click();resume=!!p.node;pause();last=e.clientX;platter.setPointerCapture(e.pointerId)}
 platter.onpointermove=e=>{if(platter.hasPointerCapture(e.pointerId)){seek(p.pos+(e.clientX-last)/40);last=e.clientX}}
 platter.onlostpointercapture=()=>{if(resume)start()}
 every(()=>{if(!p.buffer)return;const pos=position();scrub.value=pos*1000/p.buffer.duration;platter.style.transform='rotate('+pos*160+'deg)';clock.textContent=pos.toFixed(1)+' / '+p.buffer.duration.toFixed(1)+' s · '+p.speed.toFixed(2)+'×'},70)
}
range('A    /    Crossfader    /    B',0,100,50,v=>{fade=v/100;mix()})
btn('Play both',()=>{if(players.some(p=>!p.buffer))return feedback('Load both decks first');players.forEach(p=>p.start())})
btn('Stop',()=>players.forEach(p=>p.pause()))
clean.push(()=>{players.forEach(p=>p.pause());ctx?.close()})
 return ()=>{abort.abort();clean.forEach(f=>f());host.remove()}
}
</script>
