const fs=require('fs'),z=require('zlib')
let out={}
for(let [source,title,n,tag] of [
['headphones','Ploopy · Rev A','headphones','CERN-OHL-S-2.0 · Ploopy · derived geometry under same licence'],
['GameTiger','GameTiger · PCB',15,'MIT'],
['diy-turntable','DIY turntable',5,'GPL-3.0 · DanielJutz · derived geometry under same licence, without warranty'],
['Framework-Laptop-13','Framework 13 · exterior','laptop','CC BY 4.0 · Framework Computer Inc © 2026 · https://creativecommons.org/licenses/by/4.0/'],
['BIRDSX-CAD','BIRDS-X · 2U chassis',19,'MIT'],
['studio_mic','Studio Mic · preamp',2,'MIT'],
['yampad','Yampad · case and plate',1,'MIT'],
['Coffee-Grinder','Fab Lab · grinder V2',10,'CERN-OHL-W-2.0 · satshas · CAD derivative under the same licence. Original source and notices: https://github.com/satshas/Coffee-Grinder/tree/main/cad'],
['brick','1×1 brick · study','bricks','CC0 1.0 · Wikimedia Commons · repeated STL mesh']
]){
let brick=source==='brick',raw
if(brick){
 let b=fs.readFileSync('work/brick.stl'),a=[]
 for(let i=0;i<b.readUInt32LE(80);i++)for(let j=0;j<9;j++)a.push(b.readFloatLE(96+i*50+j*4))
 raw=[{attributes:{position:{array:a}},index:{array:a.map((_,i)=>i).slice(0,a.length/3)}}]
}else raw=JSON.parse(fs.readFileSync('work/'+source+'.raw'))
const license=fs.readFileSync('work/'+source+'.txt','utf8')
const url=license.split('\n').find(line=>line.startsWith('https://'))
const parts=[],bufs=[]
raw.forEach((m,i)=>{
 let a=m.attributes.position.array,b=m.index.array
 let v=Buffer.alloc(a.length*2),idx=Buffer.alloc(b.length*4),scale=brick?20000:n===5?64:125
 a.forEach((x,k)=>v.writeInt16LE(Math.round(x*scale),k*2))
 b.forEach((x,k)=>idx.writeInt32LE(x-(b[k-1]||0),k*4))
 parts.push([a.length,b.length]);bufs.push(v,idx)
})
out[n]={title,url,license,parts,data:z.deflateRawSync(Buffer.concat(bufs),{level:9}).toString('base64')}
console.log(n,out[n].data.length)
}
fs.writeFileSync('work/cads.json',JSON.stringify(out))

