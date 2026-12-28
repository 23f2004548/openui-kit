const fs=require('fs')
require('./three-kit/node_modules/occt-import-js')().then(lib=>{
for(let n of process.argv.slice(2)){
const res=lib.ReadStepFile(fs.readFileSync('work/'+n+'.step'),{linearDeflectionType:'absolute_value',linearDeflection:.08,angularDeflection:.32})
let info=res.meshes.map((m,i)=>{let a=m.attributes.position.array,min=[Infinity,Infinity,Infinity],max=min.map(x=>-x);a.forEach((x,j)=>{let k=j%3;min[k]=Math.min(min[k],x);max[k]=Math.max(max[k],x)})
return [i,m.name,Math.round(a.length/3),min.map(Math.round),max.map(Math.round),m.color?.map(v=>v.toFixed(1))]})
console.log(n,info.length,info.reduce((a,b)=>a+b[2],0));fs.writeFileSync('work/'+n+'.info',info.map(JSON.stringify.bind(JSON)).join('\n'));fs.writeFileSync('work/'+n+'.raw',JSON.stringify(res.meshes))
}})
