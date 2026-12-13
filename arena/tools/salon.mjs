import {execFileSync as exec} from 'node:child_process'
import {readdirSync} from 'node:fs'
const output='dist/media/'
function pack(input,name,width,quality=90){
 exec('ffmpeg',['-v','error','-y','-i',input,'-frames:v','1','-vf','scale='+width+':-1:flags=lanczos','-c:v','libwebp','-quality',String(quality),output+name+'.webp'])
}
const directory='../全身图/'
for(const name of readdirSync(directory)){
 const n=Number(name.slice(0,2))
 if([1,2,3,5,6,8,9,11].includes(n))pack(directory+name,'guest'+n,456,87)
}
pack('art/Eclipse.png','eclipse',1672,94)
pack('art/Reef.png','reef',1672,94)
pack('art/Overtime.png','overtime',1672,94)
