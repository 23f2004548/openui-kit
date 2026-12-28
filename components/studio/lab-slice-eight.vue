<template><div style="height:clamp(340px,72vh,900px)"><div style="height:100%" ref="stage"></div></div></template>
<script setup>
import {ref,onMounted,onBeforeUnmount} from 'vue'

const stage=ref(null)
let stopScene
onMounted(()=>{stopScene=start(stage.value)})
onBeforeUnmount(()=>stopScene?.())
function start(root){
 const title="Slice Eight",index=1,accent="#aa9cff"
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
 note.textContent="Load your own audio, then trigger slices with the pads or keys 1–8."
 const f=field('Audio file','','file');f.accept='audio/*'
let ctx,sample,speed=1,playing=new Set()
const pads=grid(4)
function stop(){for(const n of playing)n.stop();playing.clear()}
f.onchange=async()=>{
 if(!f.files[0])return
 if(!ctx)ctx=new AudioContext()
 stop();sample=null;feedback('Loading audio…')
 try{sample=await ctx.decodeAudioData(await f.files[0].arrayBuffer());feedback('Eight slices · '+sample.duration.toFixed(2)+' seconds')}catch{feedback('Choose a supported audio file')}
}
function hit(i){
 if(!sample)return feedback('Select an audio file first.')
 ctx.resume()
 const n=ctx.createBufferSource(),g=ctx.createGain()
 n.buffer=sample;n.playbackRate.value=speed
 g.gain.value=.4;n.connect(g).connect(ctx.destination)
 playing.add(n);n.onended=()=>{playing.delete(n);pads.children[i].classList.remove('on')}
 pads.children[i].classList.add('on')
 n.start(0,i*sample.duration/8,sample.duration/8)
}
list(8,i=>{let b=btn('0'+(i+1),()=>hit(i),pads);b.className='pad';b.style.height='72px'})
listen(window,'keydown',e=>{if(!e.repeat&&/^[1-8]$/.test(e.key))hit(+e.key-1)})
range('Playback rate',50,180,100,v=>speed=v/100)
btn('Stop',stop);clean.push(()=>{stop();ctx?.close()})
 return ()=>{abort.abort();clean.forEach(f=>f());host.remove()}
}
</script>
