// Reorder the two sign ranges of G.711, then encode adjacent differences.
// No resampling. Check all 148 recordings against the desktop sample stream.
const assert = require('node:assert/strict')
function expandVoice(raw,out,table){
  let value=0
  for(let i=0;i<raw.length;i++){
    const d=raw.charCodeAt(i)
    value=(value+((d>>>1)^-(d&1)))&255
    out[i]=table[value<128?value:383-value]
  }
}
function packVoice(str){
  const raw=Buffer.from(str,'base64')
  let prev=0
  const encoded=raw.map(byte=>{
    const ordered=byte<128?byte:383-byte
    const delta=((ordered-prev)<<24)>>24
    prev=ordered
    return (delta<<1)^(delta>>31)
  })
  const decoded=Buffer.alloc(raw.length)
  expandVoice(encoded.toString('latin1'),decoded,Uint8Array.from({length:256},(_,i)=>i))
  assert.deepEqual(decoded,raw)
  return encoded.toString('base64')
}
module.exports={packVoice,expandVoice}
