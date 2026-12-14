const fs=require('fs')
const read=k=>fs.readFileSync('dist/'+k)
const assets=Object.fromEntries(fs.readdirSync('dist/media').filter(f=>/\.(glb|png|webp|jpg|woff2)$/.test(f)&&!/^guest(1|2|9)\.webp$/.test(f)).map(f=>['./media/'+f,read('media/'+f).toString('base64')]))
const code='globalThis.rrMedia={}; for(const [name,v] of Object.entries('+JSON.stringify(assets)+')){ const bytes=Uint8Array.from(atob(v),x=>x.charCodeAt(0)); const type=name.endsWith(".woff2")?"font/woff2":name.endsWith(".glb")?"model/gltf-binary":"image/"+name.split(".").pop().replace("jpg","jpeg"); rrMedia[name]=URL.createObjectURL(new Blob([bytes],{type})) }'
const html=read('index.html').toString().replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+read('style.css')+'</style>').replace('<script defer src="arena.js"></script>','').replace('</body>',()=>'<script>'+code+'\n'+read('arena.js').toString().replace(/<\/script/gi,'<\\/script')+'</script></body>')
fs.writeFileSync('Rift-Rumble.html',html)
console.log('Offline file',Buffer.byteLength(html))
