// Usage from arena/    node minitool/release.cjs [destination.zip] [--check]
const fs=require('node:fs'),os=require('node:os'),path=require('node:path')
const {execFileSync}=require('node:child_process')
const argv=process.argv.slice(2),dir=fs.mkdtempSync(path.join(os.tmpdir(),'rr-pocket-'))
const file=path.resolve(argv.find(s=>!s.startsWith('--'))||path.join(__dirname,'../../小红书小工具/次元擂台-小红书.zip'))
if(!file.endsWith('.zip'))throw Error('Specify a .zip file')
const env=process.env
const run=(bin,args,overrides={})=>execFileSync(bin,args,{cwd:__dirname,stdio:'inherit',env:{...env,...overrides}})
const node=(name,args,overrides)=>run(process.execPath,[name+'.cjs',...args],overrides)
const pack=path.join(dir,'package'),verify=path.join(dir,'verify')
console.log('Build workspace',dir)
node('build',[dir,'--prepare','--portraits'])
node('portraits',[dir])
node('build',[dir])
node('verify-mesh',[pack])
// Test the bytes to be delivered. A failed run keeps the previous ZIP intact.
const candidate=path.join(dir,'candidate.zip')
run(env.PYTHON3||'python3',['package.py',pack,candidate,'--extract',verify])
if(argv.includes('--check')){
  for(const [mode,screen,options] of [
    ['gallery','390x844',{}],
    ['recruits','390x844',{}],
    ['touch','390x844',{}],
    ['round','390x844',{NATIVE:'1',FAST:'1',RECRUITS:'1'}],
    ['drills','375x667',{}],
    ['round','844x390',{FILE:'1',FAST:'1'}],
    ['gallery','390x844',{CPU_ONLY:'1'}],
    ['touch','320x568',{CPU_ONLY:'1'}],
    ['recruits','375x667',{CPU_ONLY:'1'}],
    ['drills','390x844',{CPU_ONLY:'1'}]
  ]){
    const label=mode+'-'+screen+(options.CPU_ONLY?'-cpu':'')
    node('check-browser',[verify,path.join(dir,label),mode,screen],options)
  }
}
fs.mkdirSync(path.dirname(file),{recursive:true})
const temp=file+'.'+process.pid+'.tmp'
fs.copyFileSync(candidate,temp,fs.constants.COPYFILE_EXCL)
fs.renameSync(temp,file)
console.log('Ready',file,fs.statSync(file).size)
