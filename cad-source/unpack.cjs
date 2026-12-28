const fs=require('fs'),z=require('zlib')
for(const n of fs.readdirSync('work'))if(n.endsWith('.gz'))fs.writeFileSync('work/'+n.slice(0,-3),z.gunzipSync(fs.readFileSync('work/'+n)))