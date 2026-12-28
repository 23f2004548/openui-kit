<template><div style="height:clamp(340px,72vh,900px)"><div style="height:100%" ref="stage"></div></div></template>
<script setup>
import {ref,onMounted,onBeforeUnmount} from 'vue'

const stage=ref(null)
let stopScene
onMounted(()=>{stopScene=start(stage.value)})
onBeforeUnmount(()=>stopScene?.())
function start(root){
 const title="Step Yard",index=15,accent="#ff7860"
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
 note.textContent="Program four drum lanes. The sequencer starts empty."
 let ctx,bus,vol=.48,oct=0,held=new Map(),midi,voices=new Set()
const oscNames=['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B']
const meters=el('div',main,'','meters')
const bars=list(38,i=>{let b=el('i',meters);b.style.height=8+Math.abs(24*Math.sin(i*.37))*Math.sin(i*.082)+'px';return b})
let analyser
function begin(){
 if(!ctx){
 ctx=new AudioContext()
 const comp=ctx.createDynamicsCompressor()
 bus=ctx.createGain();bus.gain.value=vol
 analyser=ctx.createAnalyser();analyser.fftSize=128
 bus.connect(comp).connect(analyser).connect(ctx.destination)
 const buf=new Uint8Array(64)
 every(()=>{if(ctx.state!=='running')return;analyser.getByteFrequencyData(buf);bars.forEach((b,i)=>b.style.height=(3+buf[i]*.17)+'px')},52)
 }
 if(ctx.state==='suspended')ctx.resume()
}
function stop(id){
 let v=held.get(id);if(!v)return
 held.delete(id);v.end()
}
function noise(length){
 let b=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*length),ctx.sampleRate),s=b.getChannelData(0)
 for(let i=0;i<s.length;i++)s[i]=2*Math.random()-1
 let n=ctx.createBufferSource();n.buffer=b;return n
}
function strike(key,id,vel=.82,absolute=false){
 begin();stop(id)
 const now=ctx.currentTime,n=absolute?key:clamp(60+oct*12+key,12,110)
 const f=440*2**((n-69)/12)
 const gain=ctx.createGain();gain.connect(bus);gain.gain.value=.5*vel
 let nodes=[],done=false,sustain=false
 function end(){
 if(done)return;done=true;voices.delete(end)
 const t=ctx.currentTime
 gain.gain.setTargetAtTime(.0001,t,.022)
 for(let o of nodes)try{o.stop(t+.15)}catch{}
 setTimeout(()=>gain.disconnect(),250)
 }
 voices.add(end)
 if(voices.size>36)voices.values().next().value()
 function source(o,dur,level,attack=.004,filter){
 const g=ctx.createGain()
 g.gain.setValueAtTime(.0001,now)
 g.gain.linearRampToValueAtTime(level,now+attack)
 if(!sustain)g.gain.exponentialRampToValueAtTime(.0001,now+dur)
 if(filter)o.connect(filter).connect(g);else o.connect(g)
 g.connect(gain);o.start(now);o.stop(now+dur+.1);nodes.push(o)
 }
 function tone(freq,dur,level,type='sine',attack=.005,fall){
 if(freq>ctx.sampleRate*.44||freq<12)return
 const o=ctx.createOscillator();o.type=type;o.frequency.value=freq
 if(fall)o.frequency.exponentialRampToValueAtTime(fall,now+Math.min(.18,dur*.46))
 source(o,dur,level,attack);return o
 }
 function hiss(hz,dur,l,type='highpass'){
 let filt=ctx.createBiquadFilter();filt.type=type;filt.frequency.value=hz;source(noise(dur),dur,l,.003,filt)
 }
 function partials(ratios,levels,dur=3,attack=.005){
 ratios.forEach((r,i)=>tone(f*r,sustain?60:dur/(1+i*.21),levels[i],'sine',attack))
 }
 function string(freq,damp){
 const count=Math.max(3,Math.round(ctx.sampleRate/freq)),b=ctx.createBuffer(1,ctx.sampleRate*4,ctx.sampleRate),a=b.getChannelData(0)
 for(let i=0;i<count;i++)a[i]=Math.random()*2-1
 for(let i=count;i<a.length;i++)a[i]=damp*(a[i-count]+a[i-count+1])*.5
 const o=ctx.createBufferSource();o.buffer=b;source(o,4,.83)
 }
 switch(key%8){
 case 0:tone(159,1.1,1.5,'sine',.002,44);hiss(500,.04,.09);break
 case 1:hiss(1650,.41,.83);tone(190,.32,.47);break
 case 2:hiss(6900,.13,.58);break
 case 3:hiss(5100,.94,.56);break
 case 4:tone(211,.68,.9,'sine',.005,113);break
 case 5:hiss(1230,.38,1.6,'bandpass');hiss(2730,.29,.6,'bandpass');break
 case 6:tone(824,.14,.5,'triangle');tone(567,.12,.38);break
 case 7:hiss(4300,2.5,.56);tone(4212,.64,.15)
}
 const life=sustain?60000:7600
 let v={end};held.set(id,v)
 setTimeout(()=>{if(held.get(id)===v)held.delete(id);end()},life)
 return v
}
function release(id){if(false)stop(id)}
function wire(b,key){
 const down=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);b.classList.add('on');strike(key,'p'+e.pointerId)}
 listen(b,'pointerdown',down)
 listen(b,'lostpointercapture',e=>{b.classList.remove('on');release('p'+e.pointerId)})
 b.onclick=e=>{if(e.detail===0){strike(key,'tap');setTimeout(()=>release('tap'),430)}}
}
function pads(names,cols=4,notes){
 const g=grid(cols)
 return names.map((name,i)=>{let b=el('button',g,name,'pad');b.style.minHeight='64px';wire(b,notes?notes[i]:i);return b})
}
function keyboard(){
 const keys=el('div',main,'','keys')
 for(let n of [0,2,4,5,7,9,11,12])wire(el('button',keys,oscNames[n%12]),n)
 ;[1,3,6,8,10].forEach((n,i)=>{let b=el('button',keys,'','black');b.setAttribute('aria-label',oscNames[n]);b.style.left=((i<2?i+1:i+2)*12.5-4)+'%';wire(b,n)})
}
const keys='awsedftgyhujk'
feedback(note.textContent+'  ·  Keys A W S E D F T G Y H U J K')
listen(window,'keydown',e=>{
 if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||['INPUT','TEXTAREA'].includes(shadow.activeElement?.tagName))return
 const k=keys.indexOf(e.key.toLowerCase());if(k>=0&&e.key.length===1)strike(k,'k'+k)
})
listen(window,'keyup',e=>release('k'+keys.indexOf(e.key.toLowerCase())))
function silence(){[...voices].forEach(f=>f());held.clear()}
listen(window,'blur',silence)
clean.push(()=>{silence();ctx?.close()})
function controls(){
 range('Volume',0,100,48,v=>{vol=v/100;if(bus)bus.gain.setTargetAtTime(vol,ctx.currentTime,.01)})
 btn('Stop',()=>{silence();run=false;beat=0;play.textContent='Play'})
 if(false)btn('Octave 0',b=>{oct=oct===2?-2:oct+1;b.textContent='Octave '+oct})
 btn('MIDI in',async b=>{
 if(midi){midi.onstatechange=null;for(const input of midi.inputs.values())input.onmidimessage=null;midi=null;silence();b.textContent='MIDI in';return}
 if(window.top!==window.self)return feedback('Open Standalone to connect a MIDI keyboard.')
 if(!navigator.requestMIDIAccess)return feedback('Web MIDI is unavailable. Use touch or computer keys.')
 try{
 begin();midi=await navigator.requestMIDIAccess({sysex:false})
 function refresh(){
 if(!midi)return
 for(const input of midi.inputs.values())input.onmidimessage=e=>{
 const [cmd,n,v]=e.data,id=input.id+':'+n
 if((cmd&240)===144&&v)strike(n,id,v/127,true)
 if((cmd&240)===128||((cmd&240)===144&&!v))release(id)
 }
 feedback(midi.inputs.size+' MIDI input(s) connected')
 }
 midi.onstatechange=refresh;refresh();b.textContent='Disconnect'
 clean.push(()=>{if(midi){midi.onstatechange=null;for(const input of midi.inputs.values())input.onmidimessage=null}})
 }catch{feedback('MIDI unavailable. Use the on-screen controls.')}
 })
}
let bpm=100,beat=0,next=0,run=false;const lanes=['K','S','H','O'].map((name,j)=>{const r=grid(8);r.style.gap='3px';return list(8,i=>{let b=btn(name,b=>b.classList.toggle('on'),r);b.setAttribute('aria-label',['Kick','Snare','Hat','Open'][j]+' step '+(i+1));b.style.padding='0';return b})});range('BPM',60,180,bpm,v=>{bpm=v;feedback(v+' BPM')});const play=btn('Play',b=>{begin();run=!run;next=performance.now();b.textContent=run?'Pause':'Play'});every(()=>{if(!run||performance.now()<next)return;next=performance.now()+30000/bpm;lanes.forEach((r,j)=>{r.forEach((b,i)=>b.style.outline=i===beat?'2px solid white':'');if(r[beat].classList.contains('on'))strike(j,'seq'+j)});beat=(beat+1)%8},12);btn('Clear',()=>{lanes.flat().forEach(b=>b.classList.remove('on'));beat=0});listen(window,'blur',()=>{run=false;play.textContent='Play'});controls()
 return ()=>{abort.abort();clean.forEach(f=>f());host.remove()}
}
</script>
