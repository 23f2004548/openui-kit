const fs=require('fs'),esbuild=require('esbuild')
const read=f=>fs.readFileSync(f,'utf8'),write=(f,s)=>fs.writeFileSync(f,s)
const lib=esbuild.buildSync({entryPoints:[__dirname+'/original.js'],format:'iife',globalName:'Cutaway',bundle:true,minify:true,write:false,legalComments:'none'}).outputFiles[0].text
const vendor='/*! '+read(__dirname+'/node_modules/three/LICENSE')+read(__dirname+'/./fflate.license')+' */\n'+lib
const kit={...require('./assemblies.json')}

for(const spec of require('./specs.json')){
 const cad=kit[spec.id??spec.kind]
 cad.url=cad.reference
 cad.license='OpenUI Kit. Original design study. Visual reference: '+cad.url
 write(spec.slug+'.html','<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>body{margin:0}#scene{height:100dvh}</style><div id="scene"></div><script>'+vendor+'</script><script>Cutaway.mount(document.getElementById("scene"),'+JSON.stringify({...spec,cad})+')</script>')
}