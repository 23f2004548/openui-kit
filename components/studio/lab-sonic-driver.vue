<template><div ref="stage" style="height:clamp(380px,80vh,1080px)"></div></template>
<script setup>
import {ref,onMounted,onBeforeUnmount} from 'vue'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
function mount(host,spec){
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
 </style><section><header><strong></strong><div><button class="reset">Reset</button> <button class="save">4K PNG</button></div></header>
 <main><aside><button aria-label="Zoom in">+</button><button aria-label="Zoom out">−</button></aside></main>
 <footer><button class="switch">Assemble</button><input aria-label="Layer separation" type="range" min="0" max="100" value="80"><output>80%</output><select aria-label="Inspect part"><option value="-1">All parts</option></select></footer>
 <small>Drag to orbit · Scroll to separate · Select a part to isolate it</small></section>`
 const $=s=>dom.querySelector(s),stage=$('main'),range=$('input'),pick=$('select')
 $('strong').textContent=spec.title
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
 const m=new T.MeshStandardMaterial({color,metalness,roughness,...extras});mats.push(m);return m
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
 function mesh(p,key,geo,m,x,y,z){
 if(!geos.has(key))geos.set(key,geo())
 const obj=new T.Mesh(geos.get(key),m);obj.position.set(x,y,z);p.add(obj);return obj
 }
 function box(p,m,x,y,z,w,h,d,r=0){
 return mesh(p,'b'+[w,h,d,r],()=>r?new RoundedBoxGeometry(w,h,d,3,r):new T.BoxGeometry(w,h,d),m,x,y,z)
 }
 function disk(p,m,x,y,z,r,h,r2=r,n=80){return mesh(p,'d'+[r,h,r2,n],()=>new T.CylinderGeometry(r,r2,h,n),m,x,y,z)}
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
 repeat(8,i=>{let x=-.86+i*.24;box(g,gold,x,.002,.88,.14,.008,.12)
 box(g,copper,x,.001,.639,.013,.006,.42)})
 repeat(4,i=>{
 let x=i%2?.43:-.43,z=i<2?-.46:.33
 box(g,black,x,.044,z,.54,.09,.47,.028)
 box(g,i===0?silver:graphite,x,.092,z,.4,.01,.34)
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
 repeat(4,i=>box(p,graphite,x,.081,z+i*.04-d*.2,w*.52-i*.073,.002,.016))
 }
 function screen(p,w,d,y){
 const t=texture(1024,768,(c,w,h)=>{
 c.fillStyle='#080d19';c.fillRect(0,0,w,h)
 repeat(65,i=>{
 let a=i/64;c.beginPath();c.moveTo(0,h);c.bezierCurveTo(280,-250+900*a,730,1120-1350*a,1024,12+400*a)
 c.lineWidth=17;c.strokeStyle='hsl('+(199+a*82)+' 78% '+(36+30*sin(a*8))+'%)';c.stroke()
 })
 c.fillStyle='white';c.font='500 86px sans-serif';c.fillText('09:41',65,126)
 })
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
 g=layer('Power cell',0,.32,.74,0,-.54,.2);cell(g,0,0,2.19,3.37)
 g=layer('Wireless charging',0,.44,.55,0,.1,0);disk(g,black,0,0,0,1.06,.05)
 repeat(18,i=>ring(g,copper,0,.036,0,.52+i*.026,.009))
 g=layer('Mainboard',0,.3,-1.8,-.4,.11,0);pcb(g,2.3,1.23)
 g=layer('Camera array',0,-.138,-1.86,-2.45,-1.98,-.42);g.rotation.x=pi
 box(g,graphite,0,.013,0,2.42,.15,.92,.074)
 for(let x of [-.77,0,.77]){disk(g,black,x,0,0,.354,.21);ring(g,edge,x,.111,0,.318,.019);disk(g,blue,x,.129,0,.24,.06);ring(g,graphite,x,.154,0,.199,.025)
 disk(g,black,x,.17,0,.135,.01);ring(g,blue,x,.172,0,.115,.012)
 ball(g,glass,x,.173,0,.194,.067,.194);ball(g,edge,x-.045,.232,.051,.014)}
 g=layer('OLED display',0,.68,0,1.9,2.36,.49)
 slab(g,black,2.75,.06,5.55,.41);screen(g,2.51,5.29,.055);box(g,rubber,0,.067,-2.41,.75,.016,.15,.008)
}
function bricks(){
 const colors=[0x185fc9,0xf2ad04,0xe01f14,0x178451,0xf6f2e8].map(v=>material(v,.025,.22))
 const rows=[[0,0,4,2,0],[0,-.5,4,1,1],[0,.5,4,1,2],[-1,0,2,2,3],[1,0,2,2,4],[0,0,2,2,2]]
 rows.forEach(([x,z,w,d,k],i)=>{
 const j=[0,1,1,2,2,3][i],m=colors[k]
 let g=layer(['Foundation','Amber rail','Red rail','Green block','Ivory block','Top block'][i],x,j*1.18,z,x*.55,j*.92,z*1.15)
 box(g,m,0,.51,0,w-.014,.155,d-.014,.035)
 for(let s of [-1,1]){
 box(g,m,0,-.07,s*(d/2-.08),w-.016,1.025,.145,.024)
 box(g,m,s*(w/2-.08),-.07,0,.145,1.025,d-.21,.024)
 }
 repeat(w*d,n=>{let x=n%w-w/2+.5,z=Math.floor(n/w)-d/2+.5
 disk(g,m,x,.685,z,.303,.218)
 ring(g,m,x,.788,z,.29,.012)
 })
 repeat(w-1,n=>pipe(g,m,n+1-w/2,-.07,0,d===1?.17:.393,d===1?.08:.292,.991))
 })
}

function machinery(){
 let y=0
 const accent=[orange,blue,copper,gold,graphite][spec.id%5]
 const dims=spec.id===7?[1.38,2.44]:[2,1.42]
 spec.parts.forEach(([type,size,depth,finish],i)=>{
 const r=size/85,h=depth/78,m=[silver,graphite,dark,edge,accent][finish]
 let g=layer(type[0].toUpperCase()+type.slice(1),0,y+h/2,0,0,i*.69,0)
 y+=h
 // Each section carries its own enclosure lip so the seams close at zero travel.
 const rect=[1,4,5,7,9,11,13,15,17,18,19].includes(spec.id)
 const base=Math.max(...spec.parts.map(a=>a[1]))/85
 const last=i===spec.parts.length-1
 const finishWall=i===0||last?graphite:silver
 const cap=(spec.id===5&&i===3)||last&&['glass','crystal','fan','grille','ring','core','dial','valve','screen','keys','plate'].includes(type)
 if(spec.id===5&&last){ /* label rests on vinyl */ }else if(rect && (spec.id!==19||i<2)){
   const w=base*dims[0]+.09,d=base*([5,17,19].includes(spec.id)?2:dims[1])+.09
   const top=cap?-h/2+.01:h/2
   box(g,finishWall,0,(top-h/2)/2,0,w,top+h/2+.006,d,Math.min(.018,h/4))
   box(g,dark,0,-h/2,0,w-.008,.016,d-.008,.007)
   if(!i)for(const x of [-1,1])for(const z of [-1,1])disk(g,rubber,x*w*.42,-h/2-.02,z*d*.39,.083,.05)
 }else{
   const radius=spec.id===17?base*1.24:base+.049
   const top=cap?-h/2+.009:h/2
   disk(g,finishWall,0,(top-h/2)/2,0,radius,top+h/2+.006)
   ring(g,dark,0,-h/2,0,radius-.006,.012)
   if(last&&['glass','ring','grille','fan'].includes(type)){
     pipe(g,graphite,0,0,0,radius,r*.94,h)
     ring(g,edge,0,h/2,0,radius-.028,.018)
   }
 }
 const housing=g
 const inner=group(housing)
 g=inner
 if(!last && ['board','chip','cell','gear','coil','iris','fan','sensor','grille','ring','case','valve','core','keys'].includes(type)){
   // Seat the component on the carrier in the open view.
   inner.position.y=h/2+(['board','chip','cell','grille'].includes(type)?.065:h/2)
   layers[i].inner=inner
 }
 if(spec.id===9&&last){
   disk(g,rubber,-.56,0,0,.38,h)
   disk(g,edge,-.56,.36,0,.085,.66)
   ball(g,orange,-.56,.8,0,.32)
   repeat(6,j=>disk(g,j%3?graphite:orange,.22+j%3*.39,.12,Math.floor(j/3)*.43-.21,.164,.14))
 }else if(type==='grille')grille(g,r)
 else if(type==='gear'){
 pipe(g,m,0,0,0,r*.89,r*.42,h)
 repeat(28,(i,a)=>{box(g,m,r*.92*cos(a),0,r*.92*sin(a),r*.19,h,r*.119,.014).rotation.y=-a})
 pipe(g,copper,0,0,0,r*.48,r*.28,h+.039);screws(g,6,r*.68,h/2)
 }else if(type==='fan'||type==='iris'){
 const n=type==='fan'?8:15
 pipe(g,graphite,0,0,0,r,r*.925,h)
 repeat(n,(j,a)=>{
 const blade=group(g);blade.rotation.y=a
 const o=box(blade,j%2?m:dark,r*.57,0,0,r*.72,.039,r*(type==='fan'?.31:.18),.017)
 o.rotation.x=.35;o.rotation.y=.23
 })
 pipe(g,edge,0,0,0,.32,.17,h)
 }else if(type==='dial'){
 disk(g,rubber,0,0,0,r,h);ring(g,edge,0,h/2,0,r*.96,.026)
 repeat(60,(j,a)=>{const o=box(g,j%5?silver:gold,0,h/2+.01,0,j%5?.012:.036,.02,j%5?.047:r*.17);o.rotation.y=a;o.translateZ(.836*r)})
 for(const [ang,len,mat] of [[2.1,.61,silver],[-2.36,.45,edge],[.65,.74,orange]]){
 const o=box(g,mat,0,h/2+.034,0,mat===orange?.014:.05,.018,len*r);o.rotation.y=ang;o.translateZ(len*r*.46)
 }
 disk(g,gold,0,h/2+.05,0,.06,.041)
 }else if(type==='glass'||type==='crystal'){
 ring(g,edge,0,0,0,r,.032);ball(g,glass,0,0,0,r,h*.92,r)
 }else if(type==='coil'||type==='groove'){
 disk(g,black,0,0,0,r,h)
 const steps=type==='coil'?20:47
 repeat(steps,j=>ring(g,type==='coil'?copper:dark,0,h/2,0,r*(.28+j*.71/steps),r*.29/steps))
 disk(g,accent,0,h/2,0,r*.26,.034)
 }else if(type==='board'||type==='chip')pcb(g,r*dims[0],r*dims[1])
 else if(type==='keys'){box(g,m,0,0,0,r*2,h,r*1.42,.04);keys(group(g,0,h/2,0),r*1.92,r*1.35,8,4)}
 else if(type==='cell'){repeat(3,j=>cell(g,(j-1)*r*dims[0]/3,0,r*dims[0]/3-.042,r*dims[1]))}
 else if(['plate','panel','screen','sensor'].includes(type)){
 box(g,m,0,0,0,r*dims[0],h,r*dims[1],.03)
 if(spec.id===15&&last)for(let side of [-1,1])repeat(4,(j,a)=>disk(g,side===1&&j===0?orange:dark,side*1.33+.195*cos(a),0,.195*sin(a),.108,.1))
 if(type==='screen'||type==='sensor')screen(g,r*dims[0]*.92,r*dims[1]*.9,h/2+.012)
 else for(let a of [-1,1])for(let b of [-1,1])disk(g,black,a*r*dims[0]*.44,h/2,b*r*dims[1]*.42,.048,.023,.048,6)
 }else if(type==='nozzle'){disk(g,dark,0,0,0,r*.6,h,r);ring(g,copper,0,-h/2,0,r,.033)}
 else if(type==='ring'||type==='case'){pipe(g,m,0,0,0,r,r*.77,h);ring(g,edge,0,h/2,0,r*.96,.018);screws(g,10,r*.86,h/2)}
 else{disk(g,m,0,0,0,r,h,r,12);pipe(g,edge,0,h*.48,0,r*.83,r*.72,.075);disk(g,black,0,h/2,0,r*.59,.071);screws(g,6,r*.915,h/2)}
 })
}
const create={headphones,bud,laptop,phone,bricks}
;(create[spec.kind]||machinery)()
// Collapse repeated hardware into one draw call per finish and layer.
for(const entry of layers){
 const {g}=entry
 g.updateWorldMatrix(true,true)
 const inv=g.matrixWorld.clone().invert(),sets=new Map()
 g.traverse(o=>{if(o.isMesh){
 let parent=o
 while(parent!==g&&parent!==entry.inner)parent=parent.parent
 const key=o.material.uuid+(parent===entry.inner?'inside':'')
 let list=sets.get(key)
 if(!list)sets.set(key,list=[]);list.mat=o.material;list.internal=parent===entry.inner
 let geo=o.geometry.clone()
 geo.applyMatrix4(inv.clone().multiply(o.matrixWorld))
 if(geo.index)geo=geo.toNonIndexed()
 list.push(geo)
 }})
 g.clear()
 for(const list of sets.values()){
 const m=list.mat
 const combined=mergeGeometries(list)
 const o=new T.Mesh(combined,m);o.castShadow=m!==glass;o.receiveShadow=true;o.userData.internal=list.internal;g.add(o)
 list.forEach(v=>v.dispose())
 }
}
geos.forEach(o=>o.dispose());geos.clear()
if(spec.kind==='phone'){
 for(const {g,origin} of layers){
   origin.y*=.44
   for(const o of g.children)o.geometry.scale(1,.44,1)
 }
}
const defaults={headphones:[-.52,.38],bud:[-.64,.38],bricks:[.63,.49],laptop:[.58,.47],phone:[.67,.52]}
const [defaultYaw,defaultPitch]=defaults[spec.kind]||[.59,.43]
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
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.92
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.VSMShadowMap
 const pre=new T.PMREMGenerator(renderer),room=new RoomEnvironment()
 env=pre.fromScene(room,.035);pre.dispose();room.dispose()
 scene.environment=env.texture;scene.environmentIntensity=.51;scene.environmentRotation.set(.22,1.32,.37)
 scene.add(new T.HemisphereLight(0xfffffa,0x9ba2bb,.92))
 const key=new T.DirectionalLight(0xfff7ed,2.05);key.position.set(3,11,3);key.castShadow=true
 key.shadow.mapSize.set(1536,1536)
 Object.assign(key.shadow.camera,{left:-7,right:7,top:8,bottom:-7,near:.1,far:30})
 key.shadow.normalBias=.012;key.shadow.bias=-.00025;key.shadow.radius=13;key.shadow.blurSamples=10
 scene.add(key)
 const rim=new T.DirectionalLight(0xc4dcff,1.8);rim.position.set(-4,2,-5);scene.add(rim)
 ground=new T.Mesh(new T.PlaneGeometry(50,50),new T.ShadowMaterial({opacity:.17}))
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
 g.visible=id===i||(id===-1&&!(closed&&buried[spec.kind]?.includes(i)))
 for(const mesh of g.children)mesh.visible=id!==-1||amount>.01||!mesh.userData.internal;
 if(!g.visible)return
 g.position.copy(origin).addScaledVector(dir,amount)
 for(const pt of corners[i]){v.copy(pt).applyQuaternion(g.quaternion).add(g.position);low=Math.min(low,v.y);bounds.expandByPoint(v.applyQuaternion(rot))}
 })
 bounds.getCenter(v);const width=bounds.max.x-bounds.min.x,height=bounds.max.y-bounds.min.y
 const size=Math.max(height,width*h/w)*.55/zoom
 Object.assign(cam,{left:v.x-size*w/h,right:v.x+size*w/h,top:v.y+size,bottom:v.y-size})
 cam.updateProjectionMatrix()
 ground.visible=pitch>.05&&id<0;ground.position.y=low-.08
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
 canvas.toBlob(blob=>{const a=document.createElement('a');a.download=spec.slug+'-4k.png';a.href=URL.createObjectURL(blob);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),20000)})
}
const resize=new ResizeObserver(update);resize.observe(stage)
const observer=new IntersectionObserver(([e])=>{visible=e.isIntersecting;update()});observer.observe(stage)
return ()=>{dead=true;cancelAnimationFrame(raf);resize.disconnect();observer.disconnect();env?.dispose()
 scene.traverse(o=>{o.geometry?.dispose();o.shadow?.dispose()});ground?.material.dispose()
 mats.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());renderer?.dispose();host.replaceChildren()}
}


const stage=ref(null)
let cleanup
onMounted(()=>{cleanup=mount(stage.value,{"kind":"machine","title":"Sonic Driver","id":12,"slug":"lab-sonic-driver","parts":[["grille",105,11,1],["ring",117,8,3],["coil",67,23,2],["glass",74,7,1],["ring",115,17,2],["grille",114,5,2]]})})
onBeforeUnmount(()=>cleanup?.())
</script>