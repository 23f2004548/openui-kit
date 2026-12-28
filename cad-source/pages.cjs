const fs=require('fs'),esbuild=require('./three-kit/node_modules/esbuild'),all=require('./cads.json')
const lib=esbuild.buildSync({entryPoints:['work/viewer.js'],nodePaths:['work/three-kit/node_modules'],format:'iife',globalName:'Cutaway',bundle:true,minify:true,write:false,legalComments:'none'}).outputFiles[0].text
const licenses=fs.readFileSync('work/three-kit/node_modules/three/LICENSE','utf8')+fs.readFileSync('work/fflate.txt','utf8')
for(const spec of require('./specs.json')){
 spec.cad=all[spec.id??spec.kind]
 fs.writeFileSync(spec.slug+'.html','<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}#scene{height:100dvh}</style><div id="scene"></div><script>/*! '+licenses+' */\n'+lib+'</script><script>Cutaway.mount(document.getElementById("scene"),'+JSON.stringify(spec)+')</script>')
}