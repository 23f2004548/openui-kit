<template>
  <div ref="stage" style="height:clamp(380px,80vh,1080px);min-width:0">
    <div v-if="failed" role="alert">Unable to load CAD. <button type="button" @click="load">Retry</button></div>
    <span v-else-if="!ready" role="status">Loading Battery Tower…</span>
  </div>
</template>
<script setup>
import { ref, onBeforeUnmount, onMounted, nextTick } from 'vue'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { inflateSync } from 'three/addons/libs/fflate.module.js'
function mount(host,spec){
 let cleanup
 function mode(cad){
 cleanup?.()
 cleanup=display(host,spec,cad,mode)
 }
 mode(!!spec.cad)
 return ()=>cleanup?.()
}
function display(host,spec,cadMode,mode){
 const root=document.createElement('div')
 host.replaceChildren(root)
 root.style.cssText='height:100%;width:100%;overflow:auto;min-height:185px'
 const dom=root.attachShadow({mode:'open'})
 dom.innerHTML=`<style>
 *{box-sizing:border-box}section{position:relative;display:flex;flex-direction:column;height:100%;min-height:185px;container:viewer / size;background:#edece9;color:#1a2028;font:500 14px system-ui;overflow:hidden}
 header,footer,aside{display:flex;align-items:center;gap:8px;padding:14px 18px;flex:none}header{justify-content:space-between}strong{letter-spacing:-.04em;font-size:clamp(16px,3.4cqw,25px)}button,select{font:inherit;border:1px solid #121b2922;color:inherit;background:#ffffffcc;border-radius:30px;padding:10px 15px;cursor:pointer;min-width:0}
 button:hover,select:hover{background:#fff}button:focus-visible,canvas:focus-visible,select:focus-visible{outline:3px solid #126ce5}
 main{flex:1;position:relative;min-height:0}canvas{display:block;width:100%;height:100%;touch-action:none;cursor:grab}canvas:active{cursor:grabbing}
 aside{position:absolute;right:0;bottom:0;flex-direction:column;padding:10px}aside button{width:37px;height:37px;padding:0;font-size:21px}
 footer{justify-content:center;flex-wrap:wrap;padding-top:9px}input{accent-color:#ec551f;min-width:45px;flex:1;max-width:320px;cursor:pointer}
 .switch{background:#18212b;color:white}.switch:hover{background:#384254}select{max-width:190px}
 output{font-size:12px;font-variant-numeric:tabular-nums;min-width:34px}
 small{text-align:center;font-size:12px;color:#464954;padding:0 5px 12px}
 @container (width<590px){header,footer{padding:9px;gap:5px}button,select{font-size:12px;padding:9px 11px}select{max-width:37%}aside{padding:5px;gap:4px}aside button{width:32px;height:32px}small{font-size:11px}}
 @container (height<430px){header,footer{padding:5px 9px}small{display:none}header button,footer button,select{padding:6px 10px;font-size:12px}}
 @container (height<330px){header{display:none}aside{display:none}footer select{max-width:34%}}
 @container (width<360px){output{display:none}}
 .modes{display:flex;align-items:center;gap:5px;justify-content:center;padding:0 4px 4px;font-size:12px;flex-wrap:wrap}
 .modes button{padding:5px 11px}.modes button[aria-pressed=true]{color:white;background:#202934}
 dialog{max-width:min(94%,580px);max-height:84%;border:0;border-radius:16px;padding:16px;color:#18212b}dialog pre{white-space:pre-wrap;overflow-wrap:anywhere;font:12px/1.5 monospace}
 @container (width<500px){header strong{font-size:14px}header div{display:flex;flex-shrink:0;gap:3px}header button{padding:7px 8px}}
 </style><section><header><strong></strong><div><button class="reset">Reset</button> <button class="save">4K PNG</button></div></header>
 <main><aside><button aria-label="Zoom in">+</button><button aria-label="Zoom out">−</button></aside></main>
 <footer><button class="switch">Assemble</button><input aria-label="Layer separation" type="range" min="0" max="100" value="80"><output>80%</output><select aria-label="Inspect part"><option value="-1">All parts</option></select></footer>
 <small>Drag to orbit · Scroll to separate · Select a part to isolate it</small></section>`
 const $=s=>dom.querySelector(s),stage=$('main'),range=$('input'),pick=$('select')
 $('strong').textContent=cadMode?spec.cad.title:spec.title
 if(spec.cad||spec.study){
 const bar=document.createElement('div');bar.className='modes';if(cadMode&&location.protocol==='file:')bar.classList.add('local')
 bar.innerHTML='<button>Studio</button><button>CAD</button><button>Source</button><dialog><form method="dialog"><button>Close</button></form><p><a target="_blank" rel="noopener noreferrer">Design reference ↗</a></p><pre></pre></dialog>'
 stage.before(bar)
 const [studio,cad,info]=bar.children;if(cadMode&&location.protocol==='file:'&&!location.pathname.includes('/cad/'))studio.remove()
 for(const [button,active] of [[studio,false],[cad,true]]){
 button.setAttribute('aria-pressed',String(active===cadMode))
 button.onclick=()=>{
 if(cadMode===active)return
 mode(active)
 }
 }
 if(!spec.cad){info.remove();if(location.protocol==='file:'&&!location.pathname.includes('/components/studio/'))bar.remove()}else{bar.querySelector('a').href=spec.cad.url; if(window.self!==window.top)bar.querySelector('a').remove()
 bar.querySelector('pre').textContent=spec.cad.title+'\n'+spec.cad.license
 info.onclick=()=>bar.querySelector('dialog').showModal();bar.querySelector('form button').onclick=e=>{e.preventDefault();bar.querySelector('dialog').close()}}
 }
 const framed=window.self!==window.top
 if(framed)$('.save').remove()
 const scene=new T.Scene(),model=new T.Group(),cam=new T.OrthographicCamera(-4,4,4,-4,.1,120)
 scene.add(model)
 const layers=[],geos=new Map(),mats=[],textures=[],pi=Math.PI,tau=pi*2,{sin,cos}=Math
 const repeat=(n,fn)=>{for(let i=0;i<n;i++)fn(i,i*tau/n)}
 const group=(p,x=0,y=0,z=0)=>{const g=new T.Group();p.add(g);g.position.set(x,y,z);return g}
 function layer(name,x,y,z,dx,dy,dz){
 const g=group(model,x,y,z)
 layers.push({g,name,origin:g.position.clone(),dir:new T.Vector3(dx,dy,dz)})
 pick.add(new Option(name,layers.length-1));return g
 }
 function material(color,metalness=.1,roughness=.35,extras={}){
 const m=new T.MeshPhysicalMaterial({color,metalness,roughness,...extras});mats.push(m);return m
 }
 function texture(w,h,fn){
 const cv=document.createElement('canvas');cv.width=w;cv.height=h
 fn(cv.getContext('2d'),w,h)
 const t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;textures.push(t);return t
 }
 let seed=11
 const random=()=>((seed=seed*16807%2147483647)/2147483647)
 const weave=texture(256,256,c=>{
 c.fillStyle='#555';c.fillRect(0,0,256,256)
 for(let j=0;j<256;j+=4)for(let i=0;i<256;i+=4){c.fillStyle=(i+j)%8?'#dedede':'#999';c.fillRect(i,j,3,3)}
 })
 weave.wrapS=weave.wrapT=T.RepeatWrapping;weave.repeat.set(5,3)
 const silver=material(0xc1c8ce,.91,.23),edge=material(0xe2e6e9,.95,.13),black=material(0x10131a,.22,.42),dark=material(0x242933,.88,.32),graphite=material(0x505461,.86,.26),white=material(0xe3e1de,.06,.34),rubber=material(0x111319,.02,.62),gold=material(0xf4b650,.86,.22),copper=material(0xe77c42,.94,.22),green=material(0x054134,.12,.49),blue=material(0x101534,.66,.17),fabric=material(0x555761,.06,.74,{map:weave,bumpMap:weave,bumpScale:.02}),orange=material(0xff541a,.32,.3)
 const glass=material(0x4d87bb,.38,.17,{transparent:true,opacity:.36,depthWrite:false})

// Linear microtexture maps. Keep the grain fixed to the machined surface as it rotates.
function surface(kind){
 const n=512,t=texture(n,n,c=>{
 const img=c.createImageData(n,n),a=img.data
 for(let j=0;j<n;j++){
 const line=random()-.5
 for(let i=0;i<n;i++){
 let k=4*(j*n+i),noise=random()-.5
 let v=kind==='mill'?170+line*91+noise*42+9*sin(i*.046+j):
 kind==='wood'?142+19*sin(j*.4+3*sin(i*.018+j*.03))+line*16+noise*18+27*sin(j*.08+2*sin(i*.012)):
 177+noise*125
 a[k]=a[k+1]=a[k+2]=v;a[k+3]=255
 }}
 c.putImageData(img,0,0)
 })
 t.colorSpace=T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping
 t.repeat.set(kind==="wood"?1:2,2);return t
}
const mill=surface('mill'),grain=surface('grain')
function finish(m,t,strength,roughness){
 m.bumpMap=t;m.bumpScale=strength;m.roughnessMap=t;m.roughness=roughness
}
for(const m of [silver,graphite,dark,copper,gold])finish(m,mill,.0018,m.roughness*1.42)
finish(black,grain,.003,.6);finish(rubber,grain,.005,.87)
finish(white,grain,.001,.46)
fabric.sheen=.54;fabric.sheenColor.set(0xc3cee2);fabric.sheenRoughness=.76
for(const m of [white,blue,orange,green]){m.clearcoat=.68;m.clearcoatRoughness=.17}
glass.ior=1.52;glass.clearcoat=1;glass.clearcoatRoughness=.045;glass.side=T.DoubleSide;glass.opacity=.29
const etched=material(0x9babb4,.4,.43)
function stamp(g,text,x,y,z,w,d,col='#e6e8eb'){
 const t=texture(512,128,c=>{c.fillStyle=col;c.font='bold 89px monospace';c.textAlign='center';c.fillText(text,256,97,492)})
 const o=mesh(g,'stamp'+[w,d],()=>new T.PlaneGeometry(w,d),material(0xffffff,0,.58,{map:t,transparent:true,depthWrite:false}),x,y,z);o.rotation.x=-pi/2
}
function fastener(p,x,y,z,size=.055){
 disk(p,graphite,x,y,z,size*1.21,.014,undefined,24)
 disk(p,edge,x,y+.009,z,size,.017,undefined,24)
 for(let angle of [0,pi/2])box(p,dark,x,y+.018,z,size*1.31,.003,size*.26).rotation.y=angle
}
function knurl(p,r,y,h,n=56,m=graphite){
 repeat(n,(i,a)=>{let o=box(p,m,r*sin(a),y,r*cos(a),r*2.3/n,h,.018,.004);o.rotation.y=a})
}
 function mesh(p,key,geo,m,x,y,z){
 if(!geos.has(key))geos.set(key,geo())
 const obj=new T.Mesh(geos.get(key),m);obj.position.set(x,y,z);p.add(obj);return obj
 }
 function box(p,m,x,y,z,w,h,d,r=0){
 return mesh(p,'b'+[w,h,d,r],()=>r?new RoundedBoxGeometry(w,h,d,3,r):new T.BoxGeometry(w,h,d),m,x,y,z)
 }
 function disk(p,m,x,y,z,r,h,r2=r,n=80){
 if(n===80&&r===r2&&r>.12&&h>.047){
 const a=Math.min(.024,h*.18,r*.08),b=h/2
 return mesh(p,'turn'+[r,h],()=>new T.LatheGeometry([[0,-b],[r-a,-b],[r-a*.29,-b+a*.29],[r,-b+a],[r,b-a],[r-a*.29,b-a*.29],[r-a,b],[0,b]].map(([u,v])=>new T.Vector2(u,v)),96),m,x,y,z)
 }
 return mesh(p,'d'+[r,h,r2,n],()=>new T.CylinderGeometry(r,r2,h,n),m,x,y,z)}
 function ball(p,m,x,y,z,w,h=w,d=w){
 const o=mesh(p,'s',()=>new T.SphereGeometry(1,64,40),m,x,y,z);o.scale.set(w,h,d);return o
 }
 function ring(p,m,x,y,z,r,t,s=1){
 const o=mesh(p,'r'+[r,t],()=>new T.TorusGeometry(r,t,22,112),m,x,y,z)
 o.rotation.x=-pi/2;o.scale.y=s;return o
 }
 function wire(p,m,pts,r=.02){
 const curve=new T.CatmullRomCurve3(pts.map(a=>new T.Vector3(...a)))
 return mesh(p,'w'+geos.size,()=>new T.TubeGeometry(curve,80,r,10,false),m,0,0,0)
 }
 function pipe(p,m,x,y,z,r,b,h){
 const shape=new T.Shape();shape.absarc(0,0,r,0,tau,false)
 const hole=new T.Path();hole.absarc(0,0,b,0,tau,true);shape.holes.push(hole)
 const o=mesh(p,'p'+[r,b,h],()=>new T.ExtrudeGeometry(shape,{depth:h,bevelSegments:2,bevelThickness:.009,bevelSize:.009,curveSegments:48}),m,x,y-h/2,z);o.rotation.x=-pi/2;return o
 }
 function screws(p,n,r,y){
 repeat(n,(i,a)=>{const x=cos(a)*r,z=sin(a)*r;disk(p,edge,x,y,z,.043,.021,.043,18);disk(p,black,x,y+.012,z,.022,.004,.022,6)})
 }
 function pcb(p,w,d,h=0){
 box(p,green,0,h,0,w,.055,d,.022)
 const g=group(p,0,h+.035,0);g.scale.set(w/2,1,d/2)
 repeat(15,i=>{
 let x=-.76+i*.104
 box(g,copper,x,.002,-.06,.009,.008,.247)
 box(g,gold,x,.011,.07,.035,.016,.043)
 box(g,graphite,x,.023,-.094,.058,.024,.09)
 for(let t of [-1,1])box(g,edge,x,.024,-.094+t*.04,.059,.028,.018)
 })
 for(let s of [-1,1])for(let t of [-1,1])fastener(g,s*.907,.019,t*.895,.038)
 repeat(8,i=>{let x=-.86+i*.24;box(g,gold,x,.002,.88,.14,.008,.12)
 box(g,copper,x,.001,.639,.013,.006,.42)})
 repeat(4,i=>{
 let x=i%2?.43:-.43,z=i<2?-.46:.33
 box(g,black,x,.044,z,.54,.09,.47,.028)
 box(g,i===0?silver:graphite,x,.092,z,.4,.01,.34)
 stamp(g,'MX '+(300+i),x,.101,z,.32,.12,'#9ba4ae')
 repeat(9,j=>{for(let s of [-1,1])box(g,gold,x-.22+j*.055,.034,z+s*.254,.024,.02,.09)})
 })
 repeat(12,i=>{for(let x of [-.88,.88])box(g,i%3?edge:copper,x,.033,i*.129-.81,.09,.052,.062)})
 }
 function driver(p,r=1){
 const g=group(p);g.scale.setScalar(r)
 disk(g,black,0,0,0,1,.13)
 ring(g,edge,0,.063,0,.96,.026)
 ring(g,rubber,0,.09,0,.8,.089)
 disk(g,graphite,0,.05,0,.73,.12,.25)
 ball(g,dark,0,.09,0,.34,.115,.34)
 repeat(14,i=>ring(g,i%2?dark:graphite,0,.112,0,.37+i*.024,.008))
 screws(g,8,.91,.067)
 }
 function grille(p,r){
 disk(p,black,0,0,0,r,.067)
 ring(p,silver,0,.035,0,r-.024,.022)
 for(let i=-12;i<=12;i++)for(let j=-12;j<=12;j++){
 let x=(i+(j%2)*.5)*r*.078,z=j*r*.074
 if(x*x+z*z<r*r*.86)disk(p,rubber,x,.035,z,r*.028,.007,r*.028,8)
 }
 }
 function cell(p,x,z,w,d){
 box(p,graphite,x,0,z,w,.125,d,.04);box(p,rubber,x,.062,z,w-.055,.034,d-.06,.014)
 box(p,copper,x,.02,z+d/2,.24,.044,.11)
 stamp(p,'Li-ion  +',x,.084,z+d*.18,w*.64,d*.14)
 repeat(8,i=>box(p,etched,x-w*.33+i*w*.091,.084,z-d*.31,w*.029,.004,d*.074))
 repeat(4,i=>box(p,graphite,x,.081,z+i*.04-d*.2,w*.52-i*.073,.002,.016))
 }
 function screen(p,w,d,y,half=0){
 const t=texture(1024,768,(c,w,h)=>{
 c.fillStyle='#080d19';c.fillRect(0,0,w,h)
 repeat(65,i=>{
 let a=i/64;c.beginPath();c.moveTo(0,h);c.bezierCurveTo(280,-250+900*a,730,1120-1350*a,1024,12+400*a)
 c.lineWidth=17;c.strokeStyle='hsl('+(199+a*82)+' 78% '+(36+30*sin(a*8))+'%)';c.stroke()
 })
 c.fillStyle='white';c.font='500 86px sans-serif';c.fillText('09:41',65,126)
 })
 if(half){t.repeat.x=.5;t.offset.x=half>0?.5:0}
 const mat=material(0xffffff,0,.18,{map:t,emissive:0xffffff,emissiveMap:t,emissiveIntensity:.32})
 const o=mesh(p,'screen'+[w,d],()=>new T.PlaneGeometry(w,d),mat,0,y,0);o.rotation.x=-pi/2
 }
 function keys(g,w,d,n=12,rows=5){
 repeat(rows*n,i=>{
 const x=(i%n-(n-1)/2)*w/n,z=(Math.floor(i/n)-(rows-1)/2)*d/rows
 if(i>=n*(rows-1)&&Math.abs(x)<w*.2)return
 box(g,i===n-1?orange:black,x,.05,z,w/n*.89,.09,d/rows*.85,.03)
 box(g,white,x,.096,z,.049,.004,.013)
 })
 box(g,black,0,.05,(rows-1)*.5*d/rows,w*.39,.09,d/rows*.85,.026)
 const letters=texture(1536,768,(c,W,H)=>{
 c.fillStyle='#fff';c.font='500 30px sans-serif';c.textAlign='center'
 const layout=['•1234567890−+',' QWERTYUIOP[]',' ASDFGHJKL;  ',' ZXCVBNM,./  ','             ']
 repeat(n*rows,i=>{let j=Math.floor(i/n),ch=j===0?'•':layout[j-1]?.[i%n]||' '
 c.fillText(ch,(i%n+.5)*W/n,(j+.5)*H/rows+8)})
 })
 const mat=material(0xffffff,0,.4,{map:letters,transparent:true,depthWrite:false})
 const top=mesh(g,'letters'+w,()=>new T.PlaneGeometry(w,d),mat,0,.1,0);top.rotation.x=-pi/2
 }

function headphones(){
 const arch=layer('Headband',0,0,0,0,0,0)
 const path=arr(29,i=>[-2.02*cos(pi*i/28),.46+2.32*sin(pi*i/28),0])
 for(let s of [-1,1])wire(arch,edge,path.map(([x,y])=>[x,y,s*.21]),.049)
 repeat(42,i=>{
 const a=(i+6)/53*pi
 const o=box(arch,fabric,-2.02*cos(a),.46+2.32*sin(a),0,.145,.142,.74,.06);o.rotation.z=pi/2-a
 })
 for(const s of [-1,1]){
 disk(arch,silver,s*2.02,.32,0,.138,.66)
 disk(arch,dark,s*2.02,.35,0,.145,.09)
 wire(arch,graphite,[[s*2.02,.08,0],[s*2.1,-.05,.22],[s*2.12,-.51,.55],[s*2.09,-.97,.6]],.086)
 function cup(name,dist,dx){
 let g=s===-1?group(arch,s*dist,-.98,0):layer(name,s*dist,-.98,0,dx,0,0)
 g.rotation.z=-s*pi/2;g.scale.z=.82;return g
 }
 let pad=cup('Memory foam',1.36,-.5)
 repeat(75,(i,a)=>{let o=box(pad,etched,1.193*cos(a),-.208,1.193*sin(a),.04,.009,.009);o.rotation.y=-a+pi/2})
 ring(pad,fabric,0,0,0,1.02,.275);disk(pad,rubber,0,.19,0,.94,.05)
 const plate=cup('Perforated baffle',1.67,.15);plate.rotation.z+=pi;grille(plate,1.21)
 let trans=cup('Dynamic driver',1.84,1.22);if(s===1)trans.rotation.z+=pi;driver(trans,1.09)
 let coil=cup('Voice coil',2.02,2.05)
 repeat(9,i=>ring(coil,copper,0,-.095+i*.023,0,.64,.015));pipe(coil,dark,0,0,0,.59,.48,.2)
 let shell=cup('Aluminium cup',2.22,3.18)
 pipe(shell,silver,0,-.245,0,1.252,1.145,.65)
 ring(shell,graphite,0,-.52,0,1.248,.017)
 disk(shell,dark,0,-.56,0,1.16,.035)
 ball(shell,silver,0,.1,0,1.27,.42,1.27)
 ring(shell,edge,0,0,0,1.237,.027);disk(shell,graphite,0,-.036,0,1.221,.04)
 disk(shell,dark,0,.52,0,.57,.025);ring(shell,edge,0,.54,0,.545,.018)
 knurl(shell,1.251,-.37,.043,108,graphite)
 screws(shell,6,.493,.535)
 for(let j=0;j<3;j++)box(shell,edge,(j-1)*.13,.54,0,.047,.04,.33-j*.04,.017)
 }
}
function arr(n,fn){return Array.from({length:n},(_,i)=>fn(i))}
function bud(){
 function L(name,x,d){const g=layer(name,x,.45,0,d,0,0);g.rotation.z=-pi/2;return g}
 let p=L('Silicone tip',-1.29,-2.4)
 pipe(p,white,0,0,0,.54,.32,.45);ring(p,white,0,-.23,0,.48,.18)
 let g=L('Acoustic mesh',-.88,-1.7);g.rotation.z+=pi;grille(g,.43)
 g=L('Nozzle',-.54,-1.22);disk(g,white,0,0,0,.96,.69,.45);ring(g,silver,0,.3,0,.95,.035)
 g=L('Speaker',-.11,-.36);g.rotation.z+=pi;driver(g,.84)
 g=L('Coil',.09,.25);repeat(9,i=>ring(g,copper,0,i*.018,0,.5,.012))
 g=L('Control circuit',.32,.93);g.rotation.z+=pi;pcb(g,1,1)
 g=L('Button cell',.58,1.61);disk(g,silver,0,0,0,.67,.3);ring(g,edge,0,.15,0,.625,.03);disk(g,dark,0,.17,0,.56,.028)
 g=L('Outer body',.78,2.72)
 pipe(g,white,0,-.55,0,.966,.891,.936)
 disk(g,white,0,-.066,0,.97,.065)
 ball(g,white,0,.18,0,1.04,.66,1.04);ball(g,black,.14,.82,0,.34,.035,.14)
 for(let j=-3;j<=3;j++)disk(g,dark,1.34,.66,j*.036,.012,.01)
 repeat(22,i=>disk(g,graphite,.14+.221*cos(i*tau/22),.854,.086*sin(i*tau/22),.012,.006,undefined,12))
 repeat(2,i=>disk(g,gold,2.661,.32,(i-.5)*.217,.066,.023).rotation.z=pi/2)
 ring(g,graphite,0,-.019,0,.962,.014)
 box(g,white,1.47,.32,0,2.32,.64,.65,.31);box(g,silver,2.59,.32,0,.13,.56,.57,.06)
 box(g,black,1.8,.62,0,.6,.06,.15,.029)
}
function laptop(){
 let g=layer('Lower shell',0,0,0,0,-2.06,0)
 box(g,silver,0,0,0,5.5,.17,3.54,.08)
 box(g,silver,0,.18,0,5.49,.29,3.53,.035)
 box(g,graphite,0,.292,0,5.496,.022,3.536,.01)
 for(let s of [-1,1])for(let t of [-1,1])disk(g,rubber,2.32*s,-.1,1.45*t,.14,.04)
 for(let x of [-2.54,-1.26,0,1.26,2.54])for(let z of [-1.59,1.59])disk(g,dark,x,-.089,z,.047,.014,undefined,6)
 repeat(48,i=>box(g,black,i*.086-2.04,-.09,-1.46,.045,.014,.16))
 g=layer('Battery bank',0,.18,0,0,-.94,0)
 for(let x of [-1.64,0,1.64])cell(g,x,.68,1.59,1.85)
 g=layer('Logic board',0,.22,0,0,-.16,0);pcb(group(g,0,0,-.97),4.82,1.11)
 g=layer('Keyboard deck',0,.37,0,0,.56,0)
 box(g,silver,0,0,0,5.5,.15,3.54,.07)
 box(g,graphite,0,.075,-.54,4.64,.03,1.93,.014)
 keys(group(g,0,.1,-.54),4.59,1.89,13,6)
 box(g,graphite,0,.077,1.06,1.96,.012,1.13)
 box(g,silver,0,.084,1.06,1.94,.013,1.11)
 for(let s of [-1,1]){
 disk(g,graphite,1.84*s,.092,-1.639,.106,.78).rotation.z=pi/2
 for(let j=0;j<2;j++)box(g,black,2.75*s,0,.37+j*.57,.021,.071,.33,.01)
 repeat(40,i=>box(g,dark,2.5*s,.078,-1.38+i*.041,.19,.007,.012))
 box(g,black,2.75*s,0,-1.15,.02,.07,.32,.008)
 }
 g=layer('Retina panel',0,.46,-1.64,0,.95,-.12)
 g.rotation.x=1.34
 const panel=group(g,0,0,-1.75)
 box(panel,silver,0,0,0,5.47,.13,3.5,.064);box(panel,black,0,.067,0,5.41,.045,3.45,.022)
 screen(panel,5.18,3.16,.093)
 disk(panel,blue,0,.099,-1.642,.035,.01)
}
function phone(){
 let g=layer('Rear enclosure',0,0,0,0,-1.53,0)
 function slab(g,m,w,h,d,r){const shape=new T.Shape();let x=w/2,z=d/2
 shape.moveTo(-x+r,-z);shape.lineTo(x-r,-z);shape.quadraticCurveTo(x,-z,x,-z+r);shape.lineTo(x,z-r);shape.quadraticCurveTo(x,z,x-r,z);shape.lineTo(-x+r,z);shape.quadraticCurveTo(-x,z,-x,z-r);shape.lineTo(-x,-z+r);shape.quadraticCurveTo(-x,-z,-x+r,-z)
 const o=mesh(g,'slab'+[w,h,d,r],()=>new T.ExtrudeGeometry(shape,{depth:h,bevelSize:.018,bevelThickness:.018,bevelSegments:3}),m,0,-h/2,0);o.rotation.x=-pi/2}
 slab(g,graphite,2.74,.132,5.54,.4)
 g=layer('Titanium frame',0,.36,0,0,-1.19,0);slab(g,silver,2.76,.56,5.56,.39)
 for(let s of [-1,1])box(g,dark,s*1.39,0,-.76,.044,.084,.69,.02)
 box(g,black,0,0,2.798,.48,.066,.018,.009)
 repeat(12,i=>disk(g,black,(i<6?-.97:.41)+(i%6)*.106,0,2.8,.025,.021,undefined,12).rotation.x=pi/2)
 for(let t of [-1,1])for(let z of [-1.94,1.93])box(g,rubber,t*1.392,0,z,.019,.542,.055)
 for(let t of [-1,1])disk(g,edge,t*.34,0,2.801,.048,.03,undefined,6).rotation.x=pi/2
 g=layer('Power cell',0,.32,.74,0,-.54,.2);cell(g,0,0,2.19,3.37)
 g=layer('Wireless charging',0,.44,.55,0,.1,0);disk(g,black,0,0,0,1.06,.05)
 repeat(18,i=>ring(g,copper,0,.036,0,.52+i*.026,.009))
 g=layer('Mainboard',0,.3,-1.8,-.4,.11,0);pcb(g,2.3,1.23)
 g=layer('Camera array',0,-.138,-1.86,-4.35,-1.86,1.53);g.rotation.x=pi
 box(g,graphite,0,.013,0,2.42,.15,.92,.074)
 for(let x of [-.77,0,.77]){disk(g,black,x,0,0,.354,.21);ring(g,edge,x,.111,0,.318,.019);disk(g,blue,x,.129,0,.24,.06);ring(g,graphite,x,.154,0,.199,.025)
 disk(g,black,x,.17,0,.135,.01);ring(g,blue,x,.172,0,.115,.012)
 repeat(5,i=>ring(g,graphite,x,.158,0,.208+i*.01,.004))
 ball(g,glass,x,.173,0,.194,.067,.194);ball(g,edge,x-.045,.232,.051,.014)}
 g=layer('OLED display',0,.68,0,1.9,2.36,.49)
 slab(g,black,2.75,.06,5.55,.41);screen(g,2.51,5.29,.055);box(g,rubber,0,.067,-2.41,.75,.016,.15,.008)
}
function bricks(){
 const colors=[0x185fc9,0xf2ad04,0xe01f14,0x178451,0xf6f2e8].map(v=>material(v,.025,.22))
 const rows=[[0,0,4,2,0],[0,-.5,4,1,1],[0,.5,4,1,2],[-1,0,2,2,3],[1,0,2,2,4],[0,0,2,2,2]]
 rows.forEach(([x,z,w,d,k],i)=>{
 const j=[0,1,1,2,2,3][i],m=colors[k]
 m.clearcoat=.72;m.clearcoatRoughness=.178
 let g=layer(['Foundation','Amber rail','Red rail','Green block','Ivory block','Top block'][i],x,j*1.18,z,x*.55,j*.92,z*1.15)
 box(g,m,0,.51,0,w-.014,.155,d-.014,.035)
 for(let s of [-1,1]){
 box(g,m,0,-.07,s*(d/2-.08),w-.016,1.025,.145,.024)
 box(g,m,s*(w/2-.08),-.07,0,.145,1.025,d-.21,.024)
 }
 repeat(w*d,n=>{let x=n%w-w/2+.5,z=Math.floor(n/w)-d/2+.5
 disk(g,m,x,.685,z,.303,.218)
 box(g,m,x,.797,z,.15,.009,.022,.004)
 for(let t of [-1,1])box(g,m,x+t*.075,.797,z,.022,.009,.103,.004)
 ring(g,m,x,.788,z,.29,.012)
 })
 repeat(w-1,n=>{for(let t of [-1,1])box(g,m,n+1-w/2,.005,t*(d/2-.186),.059,.88,.113,.011)})
 repeat(w-1,n=>pipe(g,m,n+1-w/2,-.07,0,d===1?.17:.393,d===1?.08:.292,.991))
 })
}

function machinery(){
 const id=spec.id,red=material(0xbb2420,.32,.24),teal=material(0x007b89,.56,.29),oak=material(0x783415,.15,.4)
 const both=f=>[-1,1].forEach(f)
 const part=(name,y,dy,x=0,z=0,dx=0,dz=0)=>layer(name,x,y,z,dx,dy,dz)
 const wood=surface('wood');oak.map=wood;finish(oak,wood,.004,.52)
 for(const m of [red,teal,oak]){m.clearcoat=.39;m.clearcoatRoughness=.29}
 function inside(...parts){for(const p of parts)layers.find(l=>l.g===p).buried=true}
 function radial(g,n,r,y,fn){repeat(n,(i,a)=>{const o=group(g,r*sin(a),y,r*cos(a));o.rotation.y=a;fn(o,i)})}
 function lathe(g,m,profile){
 const pts=profile.map(([x,y])=>new T.Vector2(x,y))
 mesh(g,'profile'+JSON.stringify(profile),()=>new T.LatheGeometry(pts,96),m,0,0,0)
 }
 function face(angle){
 const q=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),angle)
 layers.forEach(l=>{l.origin.applyQuaternion(q);l.dir.applyQuaternion(q);l.g.quaternion.premultiply(q)})
 }
 function label(g,text,x,y,z,w,d,color='#fff'){
 const t=texture(512,128,c=>{c.fillStyle=color;c.font='bold 95px sans-serif';c.textAlign='center';c.fillText(text,256,99,496)})
 const o=mesh(g,'type'+[w,d],()=>new T.PlaneGeometry(w,d),material(0xffffff,0,.6,{map:t,transparent:true}),x,y,z);o.rotation.x=-pi/2
 }
 function rotor(g,r,n,m){
 disk(g,dark,0,0,0,r*.28,.24)
 radial(g,n,r*.59,0,o=>{let b=box(o,m,0,0,0,r*.31,.065,r*.78,.03);b.rotation.z=.42;b.rotation.y=.31})
 disk(g,edge,0,.13,0,r*.14,.05)
 }
 function dial(g,r){
 disk(g,blue,0,0,0,r,.08)
 radial(g,60,r*.88,.05,(o,i)=>box(o,i%5?silver:gold,0,0,0,i%5?.014:.05,.015,i%5?.055:.18))
 for(const [a,l,m] of [[2.1,.64,gold],[-2.3,.47,white],[.34,.82,red]]){
 let o=group(g,0,.085,0);o.rotation.y=a;box(o,m,0,0,r*l*.43,m===red?.018:.054,.025,r*l)}
 disk(g,gold,0,.11,0,.076,.055)
 }
 let g,b,c,d
 switch(id){
 case 0:{
 g=part('Bracelet and lugs',0,0)
 both(s=>{
 both(t=>box(g,silver,.54*t,0,s*1.13,.2,.31,.58,.08))
 repeat(6,i=>{let o=group(g,0,-i*i*.024,s*(1.4+i*.34));o.rotation.x=s*i*.13
 both(t=>box(o,graphite,.4*t,0,0,.32,.22,.33,.06));box(o,edge,0,0,s*.13,.51,.23,.32,.045)})})
 b=part('Crown and case',0,-.9);disk(b,silver,0,-.13,0,1.23,.29);pipe(b,edge,0,.05,0,1.24,1.07,.38)
 let k=group(b,1.31,0,0);k.rotation.z=-pi/2;disk(k,gold,0,0,0,.18,.19);radial(k,24,.18,0,o=>box(o,gold,0,0,0,.02,.17,.02))
 c=part('Escapement',.04,.42)
 for(const [x,z,r] of [[-.42,0,.48],[.34,.22,.32],[.3,-.42,.28]]){
 let o=group(c,x,0,z);pipe(o,gold,0,0,0,r,r*.8,.07);radial(o,24,r,0,v=>box(v,gold,0,0,0,.045,.08,.072));radial(o,5,r*.43,0,v=>box(v,copper,0,0,0,.04,.05,r*.86));disk(o,edge,0,0,0,.07,.13)}
 inside(c);d=part('Chronograph',.145,1.2);dial(d,1.08);label(d,'MERIDIAN',0,.054,-.38,.68,.12)
 g=part('Sapphire bezel',.28,2);ring(g,graphite,0,0,0,1.15,.098);disk(g,glass,0,.042,0,1.11,.044);
 radial(g,60,1.154,.096,(o,i)=>box(o,i%5?etched:gold,0,0,0,.018,.009,i%5?.041:.087))
 both(s=>{let o=group(d,s*.45,.047,0);disk(o,dark,0,0,0,.205,.012);ring(o,gold,0,.008,0,.203,.009);radial(o,12,.154,.012,v=>box(v,white,0,0,0,.012,.006,.035));box(o,orange,0,.019,.049,.012,.008,.14)})
 break}
 case 1:{
 g=part('Machined chassis',0,-1);box(g,teal,0,0,0,3.52,.46,4.26,.21)
 b=part('Matrix PCB',.12,-.34);pcb(b,3,3.76);inside(b)
 c=part('Switch plate',.24,.22);box(c,dark,0,0,0,3.27,.075,4,.036)
 d=part('Tactile stems',.34,.87);g=part('Double shot caps',.5,1.64)
 ;['C','±','%','÷','7','8','9','×','4','5','6','−','1','2','3','+','0','00','.','='].forEach((v,i)=>{
 let x=(i%4-1.5)*.79,z=(Math.floor(i/4)-2)*.78
 box(d,white,x,0,z,.48,.18,.48,.05);box(d,red,x,.11,z,.17,.14,.17)
 box(g,i%4===3?orange:i<4?graphite:white,x,0,z,.72,.27,.7,.11);label(g,v,x,.139,z,.56,.26,i%4===3||i<4?'white':'#161924')});
 both(x=>both(z=>fastener(c,x*1.545,.039,z*1.91,.046)))
 repeat(20,i=>{let x=(i%4-1.5)*.79,z=(Math.floor(i/4)-2)*.78;both(s=>box(d,copper,x+s*.17,-.127,z,.042,.126,.04));box(d,black,x,-.067,z,.56,.054,.54,.024)})
 break}
 case 2:{
 g=part('Weighted desk stand',0,0);disk(g,dark,0,0,0,1.32,.2,1.44);disk(g,graphite,0,.51,0,.14,.95)
 wire(g,dark,[[-1.06,2.42,0],[-1.06,1.32,0],[-.85,1,0],[0,.93,0],[.85,1,0],[1.06,1.32,0],[1.06,2.42,0]],.106)
 both(s=>disk(g,edge,s*.94,2.31,0,.19,.56).rotation.z=pi/2)
 b=part('Preamp housing',2.02,.44);disk(b,teal,0,0,0,.78,1.64,.66);disk(b,black,0,0,.72,.23,.19).rotation.x=pi/2;box(b,white,0,.09,.82,.026,.105,.021)
 c=part('Condenser capsule',3.16,1.58);disk(c,gold,0,0,0,.52,.25).rotation.x=pi/2;ring(c,copper,0,0,.13,.49,.03).rotation.x=0;inside(c)
 g=part('Woven windscreen',2.82,3.14);ball(g,fabric,0,.54,0,.82,.99,.82);disk(g,fabric,0,.25,0,.82,.52);ring(g,edge,0,0,0,.79,.06)
 repeat(16,i=>ring(g,graphite,0,.08+i*.086,0,.82*Math.sqrt(1-Math.max(0,i*.086-.46)**2),.016))
 both(s=>wire(g,silver,[[.81*s,0,0],[.81*s,.62,0],[.59*s,1.22,0],[0,1.53,0]],.046));
 let knob=group(b,0,0,.72);knob.rotation.x=pi/2;knurl(knob,.231,0,.131,32)
 repeat(22,i=>ring(g,dark,0,.044+i*.018,0,.821,.004))
 let f=group(b,0,.46,.764);f.rotation.x=pi/2;stamp(f,'FIELD',0,.011,0,.57,.14)
 both(s=>disk(g,edge,s*.821,.3,0,.069,.024).rotation.z=pi/2)
 break}
 case 3:{
 g=part('Injector manifold',-.88,-1);disk(g,dark,0,0,0,.75,.72);screws(g,12,.65,.36)
 radial(g,6,.72,0,o=>wire(o,copper,[[0,-.57,-.36],[0,-.46,.11],[0,.2,.14],[0,.4,0]],.063))
 b=part('Magnetic coils',-.16,-.26);repeat(10,i=>ring(b,copper,0,i*.065-.29,0,.76,.039))
 c=part('Accelerator grid',.26,.54);grille(c,.85)
 g=part('Expansion bell',.33,1.47);lathe(g,graphite,[[.81,0],[.67,.26],[.71,.54],[.96,.98],[1.5,1.59],[1.43,1.59],[.89,.98],[.63,.54],[.59,.26],[.73,0],[.81,0]])
 ring(g,edge,0,1.59,0,1.47,.063);radial(g,24,0,0,o=>wire(o,silver,[[0,0,.82],[0,.3,.68],[0,.53,.71],[0,.98,.96],[0,1.58,1.51]],.024));
 radial(g,12,.784,.04,o=>{box(o,dark,0,0,0,.18,.09,.23,.022);fastener(o,0,.046,0,.043)})
 repeat(4,i=>ring(g,copper,0,.28+i*.054,0,.689+i*.008,.017));knurl(b,.79,0,.55,64,copper)
 face(2.38);break}
 case 4:{
 g=part('Threaded probe',0,-1.5);disk(g,edge,0,-.96,0,.45,1.96);repeat(13,i=>ring(g,silver,0,-1.8+i*.097,0,.45,.046));disk(g,graphite,0,-1.92,0,.31,.41)
 b=part('Hex nut',.27,-.65);disk(b,silver,0,0,0,.96,.61,.96,6);ring(b,rubber,0,-.33,0,.68,.053)
 c=part('Quartz resonator',.74,.12);disk(c,gold,0,0,0,.57,.19);ball(c,glass,0,.15,0,.53,.3,.53)
 d=part('Signal amplifier',1.13,.85);pcb(d,1.05,.9);inside(c,d)
 g=part('Connector sleeve',.57,1.82);disk(g,teal,0,.55,0,.78,1.12);pipe(g,black,0,1.42,0,.56,.47,.64);radial(g,4,.26,1.39,o=>disk(o,gold,0,0,0,.053,.57));
 knurl(g,.56,1.34,.29,56,graphite);ring(g,edge,0,1.67,0,.544,.022)
 radial(b,6,.65,.312,o=>disk(o,black,0,0,0,.045,.012));radial(c,4,.31,-.24,o=>disk(o,gold,0,0,0,.031,.37))
 break}
 case 5:{
 g=part('Walnut plinth',0,-.83);box(g,oak,0,0,0,5.8,.56,4.33,.18);both(x=>both(z=>disk(g,rubber,x*2.37,-.33,z*1.68,.26,.23)))
 disk(g,edge,2.31,.32,1.52,.31,.13);box(g,orange,2.31,.39,1.66,.034,.02,.19)
 b=part('Direct drive',.33,-.12,-.73);disk(b,dark,0,0,0,1.44,.16);radial(b,16,1,.08,o=>box(o,copper,0,0,0,.27,.12,.57,.045))
 c=part('Strobe platter',.55,1.04,-.73);disk(c,silver,0,0,0,1.95,.24);radial(c,100,1.95,0,o=>box(o,dark,0,0,0,.05,.083,.01))
 d=part('Vinyl and spindle',.69,2.31,-.73);disk(d,black,0,0,0,1.87,.05);repeat(36,i=>ring(d,dark,0,.026,0,.59+i*.034,.006));disk(d,red,0,.03,0,.55,.02);disk(d,edge,0,.07,0,.058,.16)
 g=part('Tonearm',.29,.94,2,-1.25,1);disk(g,graphite,0,.21,0,.37,.51);wire(g,edge,[[0,.54,-.52],[0,.54,0],[-.1,.54,1.5],[-.82,.54,2.27]],.067);box(g,black,-.89,.49,2.32,.31,.19,.54,.042).rotation.y=-.78;
 let base=layers[0].g
 stamp(base,'D I R E C T   /   33',1.96,.286,.72,1.28,.16)
 box(base,black,1.57,.302,1.48,.21,.05,.87,.024);box(base,silver,1.57,.364,1.39,.34,.091,.15,.026)
 knurl(group(base,2.31,0,1.52),.31,.33,.087)
 disk(g,graphite,0,.55,-.42,.21,.42).rotation.x=pi/2;stamp(d,'SIDE A',0,.044,.29,.5,.1)
 repeat(2,i=>ring(d,graphite,0,.035,0,.462+i*.041,.006))
 break}
 case 6:{
 g=part('Cooling fins and feet',0,0);disk(g,teal,0,0,0,1.14,2.42);radial(g,32,1.18,0,o=>box(o,teal,0,0,0,.084,2.12,.19,.03));both(s=>box(g,dark,s*.86,0,1.12,.63,2.23,.32,.06));box(g,teal,0,0,-1.3,1.2,1.21,.53,.09)
 b=part('Copper stator',0,-3.19);pipe(b,silver,0,0,0,1,.72,1.91);radial(b,12,.8,0,o=>box(o,copper,0,0,0,.32,2.01,.32,.14));inside(b)
 c=part('Armature',0,2.64);disk(c,graphite,0,0,0,.63,1.82);disk(c,silver,0,.45,0,.21,3.91);box(c,black,0,2,.2,.07,.62,.045)
 d=part('Bearing flange',1.35,4.68);disk(d,teal,0,0,0,.87,.34,1.23);pipe(d,edge,0,.19,0,.51,.22,.2);screws(d,8,.78,.16)
 g=part('Cooling fan',-1.4,-5.24);rotor(g,1.09,10,black);
 let shell=layers[0].g
 box(shell,dark,0,0,-1.584,.97,.77,.058,.023);both(s=>both(t=>disk(shell,edge,.44*s,.31*t,-1.62,.041,.028).rotation.x=pi/2))
 radial(d,6,1,-.06,o=>disk(o,silver,0,.064,0,.094,.162,undefined,6))
 repeat(8,i=>ring(c,edge,0,.64-i*.18,0,.632,.009))
 face(1.57);break}
 case 7:{
 both(s=>{
 g=part(s<0?'Rear camera housing':'Hinged cover',0,-.84,s*.945,0,s*.6);box(g,graphite,0,0,0,2.07,.27,4.24,.13)
 if(s<0)repeat(3,i=>{disk(g,black,-.55,-.17,-1.51+i*.62,.29,.15);disk(g,blue,-.55,-.25,-1.51+i*.62,.22,.04)})
 b=part(s<0?'Radio board':'Battery',.09,.18,s*.945,0,s*.6);if(s<0)pcb(b,1.72,3.6);else cell(b,0,0,1.67,3.52);inside(b)
 c=part(s<0?'Left OLED':'Right OLED',.17,1.2,s*.945,0,s*.6);box(c,black,0,0,0,2.06,.12,4.21,.058);screen(c,1.94,3.97,.064,s)
 for(let p of [g,b,c]){p.rotation.z=s*.42;layers.find(l=>l.g===p).origin.x-=s*p.position.y*sin(.42)}
 })
 g=part('Folding spine',-.41,0);repeat(15,i=>disk(g,i%2?edge:dark,0,0,i*.276-1.93,.182,.27).rotation.x=pi/2);
 repeat(15,i=>ring(g,edge,0,0,i*.276-1.81,.18,.009).rotation.x=0)
 for(const l of layers.filter(l=>l.name.includes('OLED'))){disk(l.g,black,0,.071,-1.83,.064,.011);disk(l.g,blue,0,.078,-1.83,.036,.008)}
 box(layers[3].g,edge,1.04,0,-.7,.031,.092,.67,.014)
 break}
 case 8:{
 g=part('Vault body',-.98,-2.61);box(g,dark,0,0,0,4.38,2.46,3.85,.25);box(g,graphite,0,1.22,0,3.98,.22,3.49,.11)
 both(s=>disk(g,edge,-1.99,1.32,s*1.18,.16,.74).rotation.x=pi/2)
 b=part('Deadbolts',.37,-.42);radial(b,4,1.19,0,o=>both(s=>disk(o,edge,.4*s,0,0,.12,1.03).rotation.x=pi/2))
 c=part('Armoured door',.41,1.25);box(c,teal,0,0,0,3.79,.35,3.29,.16)
 d=part('Combination dial',.71,2.86,.92);dial(d,.58)
 g=part('Lock wheel',.85,3.09,-.71);disk(g,edge,0,-.09,0,.23,.46);ring(g,silver,0,0,0,.78,.085);radial(g,3,.39,0,o=>box(o,edge,0,0,0,.12,.12,.79,.045));
 knurl(d,.585,0,.104,86,edge);disk(d,graphite,0,.11,0,.24,.133);knurl(d,.243,.124,.071)
 both(s=>both(t=>fastener(c,1.65*s,.18,1.42*t,.082)))
 stamp(c,'VAULT   08',0,.18,-1.11,1.41,.21);disk(g,black,0,.17,0,.134,.044,undefined,6)
 face(1.57);break}
 case 9:{
 g=part('Arcade enclosure',0,-1);box(g,red,0,0,0,5.41,.74,3.16,.29);box(g,black,0,-.31,0,5.26,.23,3.04,.11)
 b=part('USB encoder',.17,-.16);pcb(b,3.84,2.26);inside(b)
 c=part('Control fascia',.37,.54);box(c,blue,0,0,0,5.29,.16,3.05,.079);label(c,'ARCADE   /   08',0,.455-.37,-1.13,2.43,.29)
 d=part('Ball top joystick',.45,2.03,-1.42);disk(d,rubber,0,0,0,.56,.083);disk(d,edge,0,.56,0,.105,1.12);ball(d,red,0,1.16,0,.44)
 g=part('Action switches',.48,1.97,1);repeat(8,i=>{let x=(i%4-1.5)*.68,z=(i<4?-.24:.52)+.14*x*x;disk(g,edge,x,0,z,.324,.106);disk(g,i%4===3?orange:white,x,.082,z,.27,.14)});
 both(s=>both(t=>fastener(c,s*2.39,.083,t*1.28)))
 repeat(8,i=>{let x=(i%4-1.5)*.68,z=(i<4?-.24:.52)+.14*x*x;disk(g,dark,x,-.106,z,.202,.174);both(s=>box(g,gold,x+s*.071,-.223,z,.047,.127,.031))})
 repeat(4,i=>ring(d,graphite,0,.065+i*.032,0,.39-.055*i,.023))
 break}
 case 10:{
 g=part('Grinder base',0,0);disk(g,black,0,0,0,1.13,.24,1.23);box(g,teal,0,1.44,-.57,1.38,2.89,.78,.32);disk(g,edge,0,2.71,0,.95,.51)
 b=part('Grounds cup',.19,0,0,.39,0,1.83);pipe(b,graphite,0,.69,0,.73,.66,1.35);disk(b,silver,0,0,0,.731,.08)
 c=part('Conical burr',2.84,.74);disk(c,edge,0,0,0,.27,.54,.67);radial(c,22,.48,0,o=>box(o,graphite,0,0,0,.05,.63,.073).rotation.x=-.61)
 d=part('Grind adjustment',3.11,1.38);pipe(d,black,0,0,0,1,.49,.33);radial(d,48,1,0,o=>box(o,silver,0,0,0,.029,.23,.023))
 g=part('Bean hopper',3.27,2.11);disk(g,glass,0,.66,0,1.14,1.33,.58);repeat(42,(i,a)=>{let r=.61*random();ball(g,oak,r*sin(a),.13+random()*.57,r*cos(a),.125,.088,.19).rotation.y=a});disk(g,oak,0,1.39,0,1.18,.16);
 knurl(d,1,0,.26,72);radial(d,36,.895,.171,(o,i)=>box(o,i%6?etched:orange,0,0,0,.019,.012,i%6?.069:.142))
 ring(b,edge,0,1.368,0,.692,.036);disk(g,oak,0,1.56,0,.27,.21,.17);ring(g,graphite,0,1.32,0,1.127,.034)
 break}
 case 11:{
 g=part('Hexagonal heat sink',0,-1.25);disk(g,dark,0,0,0,2,.41,2,6);radial(g,6,1.68,0,o=>repeat(8,i=>box(o,silver,i*.19-.665,0,0,.09,.57,.29,.026)))
 b=part('Induction loop',.31,-.49);repeat(14,i=>ring(b,copper,0,0,0,.44+i*.073,.038))
 c=part('Ceramic insulator',.44,.18);pipe(c,white,0,0,0,1.55,.83,.24)
 d=part('Plasma core',.54,.97);ball(d,teal,0,0,0,.79,.73,.79);ring(d,gold,0,.39,0,.67,.046)
 g=part('Containment claws',.27,1.91);radial(g,6,1.21,0,o=>{box(o,graphite,0,.45,0,.54,.42,1.21,.1).rotation.x=.52;box(o,orange,0,.67,0,.14,.044,.85).rotation.x=.52;disk(o,edge,0,.42,.31,.13,.25,undefined,6)});
 radial(g,6,1.45,.43,o=>{both(s=>fastener(o,.154*s,.041,0,.043));box(o,black,0,.024,-.32,.43,.018,.06)})
 repeat(4,i=>ring(d,copper,0,i*.086,0,.795-i*i*.008,.017))
 screws(c,12,1.39,.124)
 break}
 case 12:{
 g=part('Ferrite magnet',0,-2.51);disk(g,black,0,0,0,.96,.65);disk(g,edge,0,-.31,0,1,.13)
 b=part('Cast basket',.31,-1.11);ring(b,dark,0,1,0,1.94,.154);radial(b,8,1.37,.52,o=>box(o,graphite,0,0,0,.37,1.47,.15,.05).rotation.x=.85)
 c=part('Voice coil',.62,.3);repeat(13,i=>ring(c,copper,0,i*.035-.26,0,.57,.023))
 d=part('Paper diaphragm',.73,1.93);lathe(d,black,[[0,0],[.56,0],[1.79,.68],[1.79,.72],[.56,.04],[0,.04]])
 g=part('Surround and dust cap',1.39,3.63);ring(g,rubber,0,0,0,1.74,.18);ball(g,graphite,0,0,0,.67,.31,.67);radial(g,8,1.99,0,o=>disk(o,silver,0,.052,0,.07,.04));
 radial(b,8,1.91,1,o=>fastener(o,0,.128,0,.049))
 both(s=>{box(b,black,s*.162,.38,1.32,.27,.31,.26,.031);disk(b,s>0?red:edge,s*.162,.52,1.32,.105,.13);wire(b,copper,[[s*.162,.55,1.32],[s*.24,.64,1.04],[s*.27,.44,.58]],.017)})
 repeat(6,i=>ring(d,graphite,0,.19+i*.084,0,.81+i*.15,.009))
 face(1.18);break}
 case 13:{
 g=part('Optical cage',0,-.65);box(g,black,0,-1.36,0,3,.22,3,.074);both(x=>both(z=>box(g,silver,x*1.39,0,z*1.39,.17,2.8,.17,.04)))
 b=part('Beam splitter',0,.51);box(b,glass,0,0,0,3.59,2.44,.075,.025).rotation.y=.785
 both(s=>{c=part(s<0?'Reflector':'Output mirror',0,0,1.38*s,0,s*1.82);box(c,s<0?edge:glass,0,0,0,.048,2.61,2.65)
 d=part(s<0?'Back mirror':'Viewing window',0,0,0,1.39*s,0,s*1.63);box(d,s<0?blue:glass,0,0,0,2.66,2.63,.05)})
 g=part('Infinity frame',1.38,1.61);box(g,glass,0,0,0,2.76,.06,2.76);radial(g,4,1.39,0,o=>{box(o,dark,0,0,0,2.96,.19,.18,.05);repeat(10,i=>box(o,teal,i*.26-1.17,.098,0,.14,.016,.062))});
 both(s=>both(t=>{fastener(g,s*1.39,.11,t*1.39,.067);disk(layers[0].g,rubber,s*1.28,-1.52,t*1.28,.142,.122)}))
 radial(g,4,1.395,0,o=>both(s=>box(o,edge,.96*s,.09,0,.06,.034,.19)))
 break}
 case 14:{
 g=part('Dust bin',0,-1.24);disk(g,glass,0,.68,0,.78,1.36);disk(g,graphite,0,0,0,.82,.16)
 b=part('Vortex cone',1.21,-.36);disk(b,orange,0,0,0,1.16,1.78,.26)
 c=part('Tangential inlet',2.53,.32);disk(c,teal,0,0,0,1.17,.92);disk(c,teal,1.14,0,.76,.38,1.62).rotation.z=pi/2;disk(c,black,1.96,0,.76,.31,.03).rotation.z=pi/2
 d=part('Pleated filter',3.46,1.13);radial(d,40,.74,0,o=>box(o,white,0,0,0,.062,1,.39,.02));pipe(d,dark,0,.51,0,.95,.52,.13)
 g=part('Exhaust impeller',4.13,1.99);rotor(g,.88,10,graphite);
 repeat(6,i=>box(g,edge,0,.17,0,1.78,.033,.029).rotation.y=i*pi/6)
 ring(layers[0].g,edge,0,1.32,0,.79,.042);ring(b,dark,0,.87,0,1.16,.033)
 repeat(3,i=>ring(c,black,1.89-i*.115,0,.76,.385,.026).rotation.y=pi/2)
 break}
 case 15:{
 g=part('Console shell',0,-1);box(g,black,0,0,0,4.51,.49,2.81,.24)
 b=part('Game board',.12,-.15);pcb(b,3.94,2.37);inside(b)
 c=part('Touch display',.23,.85);box(c,graphite,0,0,0,4.35,.15,2.68,.074);screen(c,4.06,2.39,.08)
 both(s=>{let o=part(s<0?'Directional pad':'Action keys',0,.14,s*2.78,0,s*1.55)
 box(o,s<0?teal:red,0,0,0,1.28,.63,2.86,.31)
 let z=s*.61;disk(o,black,0,.4,z,.38,.23);ring(o,graphite,0,.52,z,.29,.041)
 radial(group(o,0,.36,-z),4,.303,0,v=>{if(s<0)box(v,black,0,0,-.088,.25,.15,.43,.048);else disk(v,rubber,0,0,0,.164,.16)})
 box(o,white,0,.33,0,.26,.043,.062,.02)});
 for(const l of layers.slice(-2)){let s=l.name==='Action keys'?1:-1
 repeat(5,i=>box(l.g,black,(i-2)*.082,.316,1.124,.036,.01,.15))
 box(l.g,graphite,0,.074,-1.396,.79,.3,.13,.061)
 if(s===1)radial(group(l.g,0,.443,-.61),4,.303,0,(o,i)=>stamp(o,['B','A','X','Y'][i],0,0,0,.23,.137))
 repeat(4,i=>ring(l.g,graphite,0,.52,s*.61,.153+.029*i,.006))}
 break}
 case 16:{
 g=part('Volute casing',0,-2.05);disk(g,teal,0,0,0,1.41,.94);box(g,graphite,0,0,1.37,2.91,1.4,.25,.07)
 disk(g,teal,1.14,0,-.98,.43,2.12).rotation.z=pi/2
 let o=group(g,2.18,0,-.98);o.rotation.z=-pi/2;disk(o,teal,0,0,0,.71,.23);disk(o,black,0,.12,0,.35,.021);screws(o,8,.55,.129)
 b=part('Helical impeller',.46,.12);rotor(b,1.25,7,copper)
 c=part('Seal',.57,1.49);ring(c,rubber,0,0,0,1.31,.09)
 d=part('Inlet flange',.73,3.01);disk(d,teal,0,0,0,1.48,.25);screws(d,12,1.32,.128);pipe(d,teal,0,.51,0,.61,.48,.87);pipe(d,silver,0,1,0,.86,.48,.17);screws(d,8,.71,1.1);
 radial(d,8,.71,1.13,o=>disk(o,edge,0,0,0,.066,.068,undefined,6))
 both(s=>both(t=>disk(layers[0].g,edge,s*1.22,t*.48,1.2,.092,.14,undefined,6).rotation.x=pi/2))
 repeat(3,i=>ring(d,graphite,0,.21+i*.22,0,.61,.028))
 face(1.57);break}
 case 17:{
 g=part('Bayonet mount',0,-3.2);pipe(g,edge,0,0,0,1.19,.86,.43);radial(g,9,1,.22,o=>disk(o,gold,0,0,0,.046,.061))
 b=part('Rear element',.29,-1.62);ball(b,blue,0,0,0,.98,.34,.98)
 c=part('Aperture blades',.58,.1);radial(c,14,.74,0,o=>box(o,graphite,0,0,0,.48,.047,.95,.02).rotation.y=.55)
 d=part('Focus barrel',1.06,2.11);pipe(d,black,0,0,0,1.47,1.12,1.69);radial(d,76,1.48,.17,o=>box(o,dark,0,0,0,.071,.91,.082,.029));ring(d,red,0,.73,0,1.48,.044);radial(d,12,1.29,.86,o=>box(o,gold,0,0,0,.035,.032,.15))
 g=part('Coated front glass',1.74,4.34);ball(g,blue,0,0,0,1.14,.32,1.14);ball(g,glass,0,.055,0,1.13,.33,1.13);ring(g,edge,0,.14,0,1.1,.026);
 radial(d,12,1.29,.864,(o,i)=>{o.rotation.y=pi;stamp(o,String((i+1)*5),0,.001,.063,.32,.089)})
 ring(d,silver,0,-.58,0,1.467,.021);knurl(d,1.474,-.53,.28,120)
 repeat(6,i=>ring(g,graphite,0,.168-i*.015,0,.999+i*.021,.012));ring(b,edge,0,0,0,.97,.021)
 face(1.16);break}
 case 18:{
 g=part('Power station body',0,-2.47);box(g,graphite,0,0,0,3.66,2.87,2.41,.28)
 box(g,black,0,.17,1.19,3.21,1.76,.16,.08)
 both(s=>{let o=group(g,s*.85,0,1.29);o.rotation.x=pi/2;disk(o,rubber,0,0,0,.55,.12);both(x=>box(o,edge,x*.17,.067,0,.083,.023,.26));disk(o,edge,0,.067,.23,.079,.024);repeat(9,i=>box(g,black,s*1.83,i*.18-.78,0,.027,.081,1.31))})
 b=part('Lithium cells',0,1.61);repeat(24,i=>{let x=(i%6-2.5)*.53,z=(Math.floor(i/6)-1.5)*.52;disk(b,teal,x,0,z,.25,2.31);disk(b,edge,x,1.17,z,.17,.06)})
 c=part('Protection board',1.27,2.79);pcb(c,3.33,2.13);inside(b,c)
 d=part('Carry handle',1.42,4.22);box(d,orange,0,0,0,3.71,.36,2.45,.17);wire(d,black,[[-1.26,0,0],[-1.19,.66,0],[-.89,.79,0],[.89,.79,0],[1.19,.66,0],[1.26,0,0]],.17);
 let body=layers[0].g
 let panel=group(body,0,.69,1.28);panel.rotation.x=pi/2
 box(panel,blue,0,0,0,1.26,.06,.48,.028);stamp(panel,'84%  /  65W',0,.034,0,1.11,.28,'#9fffd3')
 repeat(4,i=>box(panel,edge,i*.46-.69,.018,1.36,.29,.034,.079,.015))
 both(s=>both(t=>fastener(d,s*1.51,.186,t*.87)))
 repeat(6,i=>box(b,copper,(i-2.5)*.53,1.21,0,.114,.017,1.75))
 break}
 case 19:{
 g=part('Avionics bus',0,0);box(g,gold,0,0,0,1.81,1.87,1.74,.1);both(s=>both(t=>box(g,edge,s*.88,0,t*.84,.13,1.96,.13,.038)))
 both(s=>{let o=part(s<0?'Port solar wing':'Starboard solar wing',0,0,3.01*s,0,1.71*s)
 box(o,edge,0,0,0,4.25,.11,.13)
 repeat(3,i=>{let x=(i-1)*1.18;box(o,silver,x,0,0,1.17,.094,2.32);repeat(18,j=>box(o,blue,x+(j%3-1)*.37,.06,(Math.floor(j/3)-2.5)*.373,.352,.036,.355))})})
 b=part('Transceiver',.84,.91);pcb(b,1.62,1.42);inside(b)
 c=part('Dish mount',1.14,1.56);disk(c,graphite,0,0,0,.51,.56)
 g=part('Parabolic reflector',1.39,2.55);g.rotation.x=.71;lathe(g,white,[[0,-.07],[.6,.03],[1.22,.42],[1.47,.7],[1.47,.77],[1.22,.5],[.6,.11],[0,0]])
 radial(g,3,0,0,o=>wire(o,edge,[[0,.66,1.36],[0,1.26,.1]],.036));disk(g,gold,0,1.28,0,.2,.39);
 for(let l of layers.slice(1,3))repeat(3,i=>repeat(8,j=>box(l.g,gold,(i-1)*1.18+(j-3.5)*.133,.082,0,.007,.011,2.194)))
 both(s=>{disk(layers[0].g,edge,.69*s,1.46,-.66,.026,1.54);ball(layers[0].g,red,.69*s,2.24,-.66,.06)})
 ring(g,edge,0,.736,0,1.46,.041);repeat(4,i=>ring(g,graphite,0,1.18+i*.052,0,.204,.012))
 break}
 }
}
function originalView(){
 const a=spec.cad,scale=5.35/a.span
 const palette={graphite,dark,white,orange,gold,copper,silver,edge,blue,black,green,rubber,glass,fabric,
 navy:material(0x0a243e,.64,.26,{clearcoat:.65}),red:material(0xa91414,.33,.29,{clearcoat:.73}),teal:material(0x066876,.58,.27,{clearcoat:.4}),optic:material(0x42b0bf,.64,.14,{transparent:true,opacity:.54,side:T.DoubleSide})}
 const image=texture(512,1024,(c,w,h)=>{
 const gradient=c.createLinearGradient(0,0,w,h)
 ;['#050c24','#092969','#532eb9','#f37452','#141b43'].forEach((v,i)=>gradient.addColorStop(i/4,v))
 c.fillStyle=gradient;c.fillRect(0,0,w,h)
 for(let i=0;i<120;i++){c.beginPath();c.moveTo(-10,490+i*4);c.bezierCurveTo(133,980-i*5,388,100+i*4,530,424-i)
 c.strokeStyle='rgba(220,230,255,'+(.11+.06*sin(i*.08))+')';c.lineWidth=2;c.stroke()}
 })
 palette.display=material(0xffffff,.19,.21,{map:image,clearcoat:.74})
 const raw=inflateSync(Uint8Array.from(atob(a.data),c=>c.charCodeAt(0)))
 const bytes=new DataView(raw.buffer,raw.byteOffset,raw.byteLength)
 let ptr=0
 const q=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),a.pitch)
 for(const element of a.layers){
 const o=layer(element.name,0,0,0,...element.move.map(k=>k*scale))
 layers.at(-1).dir.applyQuaternion(q)
 o.quaternion.copy(q)
 for(const [finish,len] of element.items){
 const pos=new Float32Array(len),uv=new Float32Array(len/3*2)
 for(let j=0;j<len;j+=3){
 const get=()=>{const x=bytes.getInt16(ptr,true);ptr+=2;return x*5.35/32000}
 pos[j]=get();pos[j+2]=-get();pos[j+1]=get()
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.BufferAttribute(pos,3));geo.computeVertexNormals();geo.computeBoundingBox()
 const {min,max}=geo.boundingBox,n=geo.attributes.normal
 for(let j=0;j<len/3;j++){
 const x=Math.abs(n.getX(j)),y=Math.abs(n.getY(j)),z=Math.abs(n.getZ(j))
 const u=x>y&&x>z?2:0,v=y>x&&y>z?2:1
 uv[2*j]=(pos[3*j+u]-min.getComponent(u))/Math.max(.001,max.getComponent(u)-min.getComponent(u))
 const t=(pos[3*j+v]-min.getComponent(v))/Math.max(.001,max.getComponent(v)-min.getComponent(v))
 uv[2*j+1]=v===2?1-t:t
 }
 geo.setAttribute('uv',new T.BufferAttribute(uv,2))
 // Smooth adjacent facets of turned surfaces while retaining tool edges.
 const buckets=new Map(),ns=n.array
 for(let j=0;j<len;j+=3){
 const key=pos[j]+','+pos[j+1]+','+pos[j+2]
 let arr=buckets.get(key)
 if(!arr)buckets.set(key,arr=[])
 let avg=arr.find(r=>r.x*ns[j]+r.y*ns[j+1]+r.z*ns[j+2]>.96)
 if(!avg){avg={x:ns[j],y:ns[j+1],z:ns[j+2],sum:new T.Vector3(),ids:[]};arr.push(avg)}
 avg.ids.push(j/3);avg.sum.add(new T.Vector3().fromArray(ns,j))
 }
 for(const list of buckets.values())for(const r of list){r.sum.normalize();for(const id of r.ids)n.setXYZ(id,r.sum.x,r.sum.y,r.sum.z)}
 o.add(new T.Mesh(geo,palette[finish]));geos.set('native'+geos.size,geo)
 }
 for(const [str,x,y,z,w,h] of element.labels)stamp(o,str,x*scale,z*scale,-y*scale,w*scale,h*scale)
 }
}


function cadView(){
 const cad=spec.cad,key=spec.id??spec.kind
 const bytes=inflateSync(Uint8Array.from(atob(cad.data),c=>c.charCodeAt(0)))
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
 let at=0
 const groups=new Map(),bounds=new T.Box3()
 const oak=material(0x864120,.05,.48,{map:surface('wood')})
 const glaze=material(0x233959,.3,.19,{clearcoat:.88})
 const colors=[orange,tealColor(),white,blue,redColor(),gold]
 function tealColor(){return material(0x008c96,.23,.32,{clearcoat:.6})}
 function redColor(){return material(0xc91f15,.08,.24,{clearcoat:.7})}
 function add(i,geo,name,m,dx=0,dy=0,dz=0){
  if(!groups.has(name))groups.set(name,layer(name,0,0,0,dx,dy,dz))
  geo.computeBoundingBox();bounds.union(geo.boundingBox)
  const o=new T.Mesh(geo,m);groups.get(name).add(o);geos.set('cad'+i+name,geo)
 }
 cad.parts.forEach(([nv,ni],i)=>{
 const p=new Float32Array(nv),indices=new Uint32Array(ni)
 for(let j=0;j<nv;j++,at+=2)p[j]=view.getInt16(at,true)/(key==='bricks'?20000:key===5?64:125)
 for(let j=0;j<ni;j++,at+=4)indices[j]=(indices[j-1]||0)+view.getInt32(at,true)
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.BufferAttribute(p,3));geo.setIndex(new T.BufferAttribute(indices,1))
 if(key!=='headphones'&&key!=='laptop'&&key!==1)geo.rotateX(-pi/2)
 if(key===10)geo.rotateZ(pi/2)
 if(key==='laptop'&&i>=7&&i<85)geo.translate(0,.62,0)
 if(key==='laptop'&&i>=92)geo.rotateX(1.95*-1)
 geo.computeVertexNormals();geo.computeBoundingBox()
 const center=geo.boundingBox.getCenter(new T.Vector3())
 const uv=new Float32Array(nv/3*2)
 for(let j=0;j<nv/3;j++){
 const n=geo.attributes.normal
 const ax=Math.abs(n.getX(j)),ay=Math.abs(n.getY(j)),az=Math.abs(n.getZ(j))
 uv[j*2]=p[j*3+(ax>ay&&ax>az?2:0)]*.022
 uv[j*2+1]=p[j*3+(ay>az&&ay>ax?2:1)]*.022
 }
 geo.setAttribute('uv',new T.BufferAttribute(uv,2))
 const put=(...args)=>add(i,geo,...args)
 if(key==='bricks'){
 const positions=[[0,0],[1,0],[0,1],[1,1],[0,2],[1,2]]
 positions.forEach(([x,y],j)=>add(j,geo.clone().translate(x*1.008,y*1.243,0),'Brick '+(j+1),colors[j],x?1:-1,y*1.36))
 geo.dispose()
 }else if(key==='laptop'){
 if(i<4)put('Expansion cards',graphite,0,-.92,1.45)
 else if(i===4||i===91||i>=97&&i<=99)put('Hinge',dark,0,0,-.85)
 else if(i>=7&&i<85)put('Keycaps',rubber,0,.91,.57)
 else if(i<=6||i===85||i===86||i===87)put('Input cover',i===86?graphite:silver,0,-.12,.34)
 else if(i<92)put('Base',silver,0,-1.39,0)
 else if(i===92||i===104)put('Lid',i===104?dark:silver,0,1.31,-1.77)
 else if(i===93)put('Panel',glaze,0,1.14,-.41)
 else put('Bezel and sensors',i===105?blue:rubber,0,1.01,.98)
 }else if(key===19){
 if(i<4)put('Corner rail '+(i+1),graphite,Math.sign(center.x)*1.21,0,Math.sign(center.z)*1.21)
 else if(i<=6)put(['Lower frame','Upper frame','Mid frame'][i-4],silver,0,Math.sign(center.y)*Number(i!==6)*1.62)
 else if(i>=20&&i<24)put('Tie rods',gold,0,1.05,0)
 else put('Mounting hardware',edge,0,0,1.92)
 }else if(key===2||key===15){
 const pcb=i===cad.parts.length-1
 const high=geo.boundingBox.max.y>5
 if(pcb)put('Circuit board',green)
 else if(key===15&&i<10)put('Switches',graphite,0,2.25,.68)
 else if(high)put('Through-hole parts',graphite,0,1.53,0)
 else if(center.y<0)put('Reverse components',i%3?dark:edge,0,-1.1,-1.5)
 else put('Surface components',i%4?dark:gold,0,1.07,.5)
 }else if(key===1){
 if(i)put('Machined case',oak,0,-.7,0)
 else put('Switch plate',graphite,0,1.15,0)
 }else if(key===10){
 if(i===162||i===163)put(i===162?'Bottom plate':'Top plate',silver,0,0,i===162?1.55:-1.55)
 else if(i>=164)put('Side panels',graphite,1.32,0,0)
 else if(i===3||i===5)put('Motor',dark,0,-1.23,0)
 else if(i===157)put('Chamber',glass,1.96,1.66,0)
 else if(i===7||i===6)put('Mounting plates',i===7?glass:silver,0,.67,0)
 else if(i===140||i===8||i===141||i===142)put('Blade and hub',edge,0,1.74,0)
 else if(i===146||i===147||i===133)put('Cap',i===147?black:edge,0,2.65,0)
 else if(i>=130)put('Fasteners',edge,-1.24,1.13,0)
 else put('Controls',i%3?dark:copper,-1.31,-.84,0)
 }else if(key===5){
 if(i===21||i===20)put('Record',i===21?black:orange,0,1.02,0)
 else if(i===22)put('Record weight',edge,0,1.93,0)
 else if(i===8)put('Base',oak,0,-1.6,0)
 else if(i===13)put('Platter',silver,0,.1,0)
 else if(i>=9&&i<=12)put('Stepper drive',graphite,0,-.73,0)
 else if(i>=14&&i<=18)put('Pivot support',silver,1.05,-.67,0)
 else put('Tonearm',i===3?orange:dark,1.11,1.91,1.31)
 }else if(key==='headphones'){
 if(i===40)put('Display stand',rubber,0,-2.1,-1.41)
 else if(i===15||i===1)put('Cushions',fabric,0,-.68,1.02)
 else if(i===11||i===5||i===7||i===16)put(i<9?'Left housing':'Right housing',i===7||i===16?graphite:dark,i<9?-2.96:2.96,0,0)
 else if(i===8||i===14||i===13||i===4||i===3)put(i<9?'Left grille':'Right grille',i===8||i===14?silver:black,i<9?-1.87:1.87,0,0)
 else if(i<21||i>=36)put(i<9||i>=17&&i<21?'Left driver':'Right driver',i===17||i===36?copper:graphite,center.x<0?-.82:.82,0,0)
 else put('Headband and pivots',i===22||i===28?rubber:graphite,0,1.37,0)
 }
 })
 const scale=5.4/Math.max(...bounds.getSize(new T.Vector3()).toArray())
 const center=bounds.getCenter(new T.Vector3())
 groups.forEach(g=>g.children.forEach(o=>{o.geometry.translate(-center.x,-center.y,-center.z);o.geometry.scale(scale,scale,scale)}))
}



const create={headphones,bud,laptop,phone,bricks}
;if(cadMode){if(spec.cad.layers)originalView();else cadView()}else (create[spec.kind]||machinery)()
// Collapse repeated hardware into one draw call per finish and layer.
for(const entry of layers){
 const {g}=entry
 g.updateWorldMatrix(true,true)
 const inv=g.matrixWorld.clone().invert(),sets=new Map()
 g.traverse(o=>{if(o.isMesh){
 const key=o.material.uuid
 let list=sets.get(key)
 if(!list)sets.set(key,list=[]);list.mat=o.material
 let geo=o.geometry.clone()
 geo.applyMatrix4(inv.clone().multiply(o.matrixWorld))
 if(geo.index)geo=geo.toNonIndexed()
 list.push(geo)
 }})
 g.clear()
 for(const list of sets.values()){
 const m=list.mat
 const combined=mergeGeometries(list)
 const o=new T.Mesh(combined,m);o.castShadow=!m.transparent;o.receiveShadow=!m.transparent;g.add(o)
 list.forEach(v=>v.dispose())
 }
}
geos.forEach(o=>o.dispose());geos.clear()
if(!cadMode&&spec.kind==='phone'){
 for(const {g,origin} of layers){
   origin.y*=.44
   for(const o of g.children)o.geometry.scale(1,.44,1)
 }
}
const defaults={headphones:[-.52,.38],bud:[-.64,.38],bricks:[.63,.49],laptop:[.58,.47],phone:[.67,.52]}
const views={0:[.38,.76],1:[.32,.67],2:[.47,.21],5:[.36,.62],6:[.97,.37],8:[.94,.29],9:[.46,.57],12:[1.05,.19],16:[1.04,.34],17:[1.1,.16],19:[.31,.44]}
const [defaultYaw,defaultPitch]=cadMode?(spec.cad.view||({laptop:[.6,.39],headphones:[-.74,.22],bricks:[.54,.41],1:[.36,.8],2:[.58,.81],5:[.45,.74],10:[.55,.51],15:[.24,.82],19:[.52,.34]}[spec.id??spec.kind])):defaults[spec.kind]||views[spec.id]||[.59,.43]
let yaw=defaultYaw,pitch=defaultPitch,zoom=1,amount=.8,target=.8,raf,dirty=true,visible=false,dead=false,renderer,env,ground
const v=new T.Vector3(),bounds=new T.Box3()
const corners=layers.map(({g})=>{
 const pts=[]
 g.children.forEach(o=>{
 o.geometry.computeBoundingBox()
 const {min,max}=o.geometry.boundingBox
 for(const x of [min.x,max.x])for(const y of [min.y,max.y])for(const z of [min.z,max.z])pts.push(new T.Vector3(x,y,z))
 })
 return pts
})
function init(){
 renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power',preserveDrawingBuffer:true})
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.99
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.VSMShadowMap
 const pre=new T.PMREMGenerator(renderer),room=new T.Scene()
 room.background=new T.Color().setRGB(.055,.066,.087)
 function card(x,y,z,w,h,power,r=1,g=1,b=1){
 const m=new T.MeshBasicMaterial({color:new T.Color().setRGB(r*power,g*power,b*power),side:T.DoubleSide})
 const panel=new T.Mesh(new T.PlaneGeometry(w,h),m)
 panel.position.set(x,y,z);panel.lookAt(0,0,0);room.add(panel)
 }
 // Overhead silk, paired strip lights, warm bounce and a cool rim.
 card(-2,6,1,7,5,3.6,1,.95,.89)
 card(-5,1,2,.91,7,8)
 card(-5,1,.83,.26,7,5)
 card(5,1,-2,1.53,8,5,.77,.88,1)
 card(0,2,-6,8,.84,7)
 card(2,.4,6,5,4,1.04,1,.94,.88)
 card(0,-5,0,25,25,.39)
 env=pre.fromScene(room,.014);pre.dispose()
 room.children.forEach(o=>{o.geometry.dispose();o.material.dispose()})
 scene.environment=env.texture;scene.environmentIntensity=.92;scene.environmentRotation.set(.08,.32,.07)
 scene.add(new T.HemisphereLight(0xfafcff,0xa6afc2,.71))
 const key=new T.DirectionalLight(0xfff7ed,2.08);key.position.set(3,11,3);key.castShadow=true
 key.shadow.mapSize.set(1536,1536)
 Object.assign(key.shadow.camera,{left:-7,right:7,top:8,bottom:-7,near:.1,far:30})
 key.shadow.normalBias=.012;key.shadow.bias=-.00025;key.shadow.radius=21;key.shadow.blurSamples=10
 scene.add(key)
 const rim=new T.DirectionalLight(0xc4dcff,1.8);rim.position.set(-4,2,-5);scene.add(rim)
 ground=new T.Mesh(new T.PlaneGeometry(50,50),new T.ShadowMaterial({opacity:.075}))
 ground.rotation.x=-pi/2;ground.receiveShadow=true;scene.add(ground)
 const cv=renderer.domElement;stage.prepend(cv);cv.tabIndex=0
 cv.setAttribute('aria-label','Orbit '+spec.title+' with arrow keys, or drag')
 cv.addEventListener('webglcontextrestored',update);let last,dist=0;const contacts=new Map()
 cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);contacts.set(e.pointerId,e);last=e}
 cv.onpointermove=e=>{
 if(!contacts.has(e.pointerId))return
 contacts.set(e.pointerId,e)
 if(contacts.size===2){
 const [a,b]=contacts.values(),d=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)
 if(dist)scale(d/dist)
 dist=d
 }else if(last){yaw-=(e.clientX-last.clientX)*.012;pitch+=(e.clientY-last.clientY)*.011;update()}
 last=e
 }
 cv.onlostpointercapture=e=>{contacts.delete(e.pointerId);last=null;dist=0}
 cv.onwheel=e=>{if(range.disabled)return;let n=Math.max(0,Math.min(1,target-e.deltaY*.0013));if(n!==target){e.preventDefault();set(n)}}
 cv.onkeydown=e=>{if(e.key.startsWith('Arrow')){e.preventDefault();if(e.key==='ArrowRight')yaw+=.15;else if(e.key==='ArrowLeft')yaw-=.15;else pitch+=e.key==='ArrowUp'?.13:-.13;update()}}
}

// Project the hardware onto a soft occlusion map, weighting samples by height.
// The map is independent of camera orbit and only changes when parts move.
let occlusion,occlusionKey=-1
function contact(low){
 if(!occlusion){
 const cv=document.createElement('canvas');cv.width=cv.height=384
 const map=new T.CanvasTexture(cv);textures.push(map)
 occlusion=new T.Mesh(new T.PlaneGeometry(20,20),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false}))
 occlusion.rotation.x=-pi/2;scene.add(occlusion)
 }
 occlusion.visible=ground.visible
 if(!occlusion.visible||occlusionKey===amount)return
 occlusionKey=amount
 const map=occlusion.material.map,cv=map.image,ctx=cv.getContext('2d')
 ctx.clearRect(0,0,384,384)
 const buf=document.createElement('canvas');buf.width=buf.height=384
 const ink=buf.getContext('2d')
 ink.fillStyle='#17121a'
 for(const {g} of layers){
 if(!g.visible)continue
 for(const m of g.children){
 if(m.material.transparent)continue
 const pos=m.geometry.attributes.position,step=Math.max(1,Math.ceil(pos.count/950))
 for(let i=0;i<pos.count;i+=step){
 v.fromBufferAttribute(pos,i).applyQuaternion(g.quaternion).add(g.position)
 const h=Math.max(0,v.y-low)
 if(h>3.5)continue
 ink.globalAlpha=.76/(1+4*h*h)
 ink.fillRect(190+v.x*19.2,190+v.z*19.2,4,4)
 }
 }
 }
 for(const [blur,alpha] of [[2,.15],[10,.23]]){
 ctx.filter='blur('+blur+'px)';ctx.globalAlpha=alpha;ctx.drawImage(buf,0,0)
 }
 map.needsUpdate=true;occlusion.position.y=low-.047
}


function render(w,h){
 const id=Number(pick.value)
 pitch=Math.max(-1.48,Math.min(1.48,pitch))
 cam.position.set(sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch)).multiplyScalar(32)
 cam.lookAt(0,0,0);cam.updateMatrixWorld()
 const rot=cam.quaternion.clone().invert()
 bounds.makeEmpty();let low=Infinity
 layers.forEach(({g,origin,dir},i)=>{
 const closed=id===-1&&amount===0
 const buried={laptop:[1,2],phone:[2,3,4],bud:[3,4,5,6],headphones:[3,4]}
 g.visible=id===i||(id===-1&&!(!cadMode&&closed&&(layers[i].buried||buried[spec.kind]?.includes(i))))
 
 if(!g.visible)return
 g.position.copy(origin).addScaledVector(dir,amount)
 for(const pt of corners[i]){v.copy(pt).applyQuaternion(g.quaternion).add(g.position);low=Math.min(low,v.y);bounds.expandByPoint(v.applyQuaternion(rot))}
 })
 bounds.getCenter(v);const width=bounds.max.x-bounds.min.x,height=bounds.max.y-bounds.min.y
 const size=Math.max(height,width*h/w)*.55/zoom
 Object.assign(cam,{left:v.x-size*w/h,right:v.x+size*w/h,top:v.y+size,bottom:v.y-size})
 cam.updateProjectionMatrix()
 ground.visible=pitch>.05&&id<0;ground.position.y=low-.055;contact(low)
 if(renderer.domElement.width!==w||renderer.domElement.height!==h)renderer.setSize(w,h,false);renderer.render(scene,cam)
}
function draw(){
 raf=0;if(!visible||dead)return
 if(!renderer)try{init()}catch(err){dead=true;stage.innerHTML='<div style="padding:20px">This 3D view requires WebGL 2. Enable hardware acceleration and reload.</div>';dom.querySelectorAll('button,input,select').forEach(b=>b.disabled=true);return}
 const diff=target-amount
 amount=Math.abs(diff)<.002||matchMedia('(prefers-reduced-motion: reduce)').matches?target:amount+diff*.2
 const w=stage.clientWidth,h=stage.clientHeight
 const d=Math.min(devicePixelRatio,2,3840/w,2160/h,Math.sqrt((framed&&w<700?700000:8294400)/(w*h)))
 if(w&&h)render(Math.round(w*d),Math.round(h*d))
 if(amount!==target)update()
}
function update(){if(!raf&&visible&&!dead)raf=requestAnimationFrame(draw)}
function scale(n){zoom=Math.min(4,Math.max(.55,zoom*n));update()}
function set(v){
 target=v;range.value=Math.round(v*100);$('output').textContent=range.value+'%'
 $('.switch').textContent=v>.49?'Assemble':'Explode';update()
}
pick.onchange=()=>{zoom=1;range.disabled=$('.switch').disabled=pick.value!=='-1';update()}
range.oninput=()=>set(range.value/100)
$('.switch').onclick=()=>set(target>.49?0:1)
$('.reset').onclick=()=>{pitch=defaultPitch;yaw=defaultYaw;pick.value='-1';pick.onchange();set(.8)}
$('aside button').onclick=()=>scale(1.22);$('aside button:last-child').onclick=()=>scale(1/1.22)
if(!framed)$('.save').onclick=()=>{
 if(!renderer)return
 amount=target
 const canvas=document.createElement('canvas');canvas.width=3840;canvas.height=2160
 const ctx=canvas.getContext('2d')
 ctx.fillStyle='#edece9';ctx.fillRect(0,0,3840,2160)
 render(3840,2160);ctx.drawImage(renderer.domElement,0,0);update()
 canvas.toBlob(blob=>{const a=document.createElement('a');a.download=spec.slug+(cadMode?'-cad':'')+'-4k.png';a.href=URL.createObjectURL(blob);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),20000)})
}
const resize=new ResizeObserver(update);resize.observe(stage)
const observer=new IntersectionObserver(([e])=>{visible=e.isIntersecting;update()});observer.observe(stage)
return ()=>{dead=true;cancelAnimationFrame(raf);resize.disconnect();observer.disconnect();env?.dispose()
 scene.traverse(o=>{o.geometry?.dispose();o.shadow?.dispose()});ground?.material.dispose();occlusion?.material.dispose()
 mats.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());renderer?.dispose();host.replaceChildren()}
}



const props = defineProps({ cadBase: { type: String, default: 'https://23f2004548.github.io/openui-kit/cad' } })
const stage=ref(null),failed=ref(false),ready=ref(false)
const controller=new AbortController()
let cleanup
async function load(){
 failed.value=false
 try {
   const response=await fetch(props.cadBase+'/lab-battery-tower.json',{signal:controller.signal})
   if(!response.ok)throw Error('CAD asset '+response.status)
   const cad=await response.json()
   ready.value=true
   await nextTick()
   if(!controller.signal.aborted)cleanup=mount(stage.value,{...{"kind":"machine","title":"Battery Tower","id":18,"slug":"lab-battery-tower","parts":[["plate",89,16,3],["cell",99,18,2],["cell",99,18,2],["board",100,5,4],["chip",55,6,1],["plate",100,6,2]],"study":true},cad})
 } catch(err){
   if(!controller.signal.aborted){failed.value=true;ready.value=false;console.error(err)}
 }
}
onMounted(load)
onBeforeUnmount(()=>{controller.abort();cleanup?.()})
</script>
