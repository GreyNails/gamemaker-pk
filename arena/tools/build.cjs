const fs=require('fs'),p=require('path')
require('esbuild').buildSync({nodePaths:[process.env.NODE_PATH].filter(Boolean),entryPoints:['src/main.js'],outfile:'dist/arena.js',bundle:true,target:'es2020',minify:true,legalComments:'inline'})
fs.copyFileSync(p.join(p.dirname(require.resolve('three')),'..','LICENSE'),'dist/three-LICENSE.txt')
