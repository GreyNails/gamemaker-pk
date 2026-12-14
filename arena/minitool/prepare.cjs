// Build the offline fighter and texture assets. Only runs on the author's machine.
const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const { execFileSync } = require('node:child_process')
const { deflateRawSync } = require('node:zlib')
const root = path.resolve(__dirname, '..')
const media = name => fs.readFileSync(path.join(root, 'dist/media', name))
const zipBytes = b => deflateRawSync(b, {level:9}).length

function image(input, width, quality) {
  const file = typeof input === 'string'
  const buffer = execFileSync('ffmpeg', [
    '-loglevel','error','-nostdin','-threads','2',
    '-i', file ? input : 'pipe:0',
    '-vf','scale=' + width + ':-2:flags=lanczos+accurate_rnd','-frames:v','1',
    '-c:v','libwebp','-quality',String(quality),'-compression_level','6','-f','webp','pipe:1'
  ], {input:file ? undefined : input, maxBuffer:20e6})
  // ffmpeg 4.x cannot seek back into a pipe to fill long WebP chunk sizes.
  assert.equal(buffer.toString('ascii',8,12), 'WEBP')
  if (!buffer.readUInt32LE(4)) {
    const actual = buffer.readUInt32LE(buffer.length-4)
    assert.equal(actual, buffer.length-12)
    buffer.writeUInt32LE(actual,4)
    return buffer.subarray(0,actual+8)
  }
  assert.equal(buffer.readUInt32LE(4),buffer.length-8)
  return buffer
}

const {mobileIndices,ids}=require('./lod.cjs')
async function pack(id, save) {
  // Preserve skin joints, inverse bind transforms and fabric masks.
  // Store indices in first-use order. Deinterleave channels to help ordinary ZIP deflate.
  const source = media(id + '.glb'), jsonEnd = 20 + source.readUInt32LE(12)
  const g = JSON.parse(source.subarray(20, jsonEnd)), body = source.subarray(jsonEnd + 8)
  const slice = v => body.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength)
  const prim = g.meshes[0].primitives[0], skin = g.skins[0]
  assert.equal(g.meshes.length, 1)
  assert.equal(g.meshes[0].primitives.length, 1)
  assert(g.nodes.every(n => !n.matrix))
  const attr = key => {
    const idx = typeof key === 'string' ? prim.attributes[key] : key
    const a = g.accessors[idx], view = g.bufferViews[a.bufferView]
    const cls = {5126:Float32Array,5123:Uint16Array,5121:Uint8Array}[a.componentType]
    const components = {SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16}[a.type]
    assert(cls && (!view.byteStride || view.byteStride === components * cls.BYTES_PER_ELEMENT) && !a.sparse)
    return new cls(body.buffer, body.byteOffset + (view.byteOffset || 0) + (a.byteOffset || 0), a.count * components)
  }
  const pos = attr('POSITION'), n = pos.length / 3
  const idx = await mobileIndices(id,attr,prim)
  const order = [], map = new Int32Array(n).fill(-1)
  const indices = []
  let prev = 0
  for (const x of idx) {
    if (map[x] < 0) {
      map[x] = order.length
      order.push(x)
      indices.push(0)
    } else {
      const d = map[x] - prev
      let v = 1 + ((d << 1) ^ (d >> 31))
      while (v > 127) { indices.push(128 | (v & 127)); v >>>= 7 }
      indices.push(v)
    }
    prev = map[x]
  }
  const count = order.length, parts = [], bounds = []
  assert(count <= 65535 && count > 0)
  function planar(array, width, wide) {
    for (let c = 0; c < width; c++) {
      const lo = Buffer.alloc(count), hi = wide ? Buffer.alloc(count) : null
      let last = 0
      for (let i = 0; i < count; i++) {
        const a = array[order[i] * width + c]
        const d = a - last
        if (wide) {
          // Wrap the delta before zig-zag to avoid needing a 17th bit.
          const t = (d << 16) >> 16
          const zz = (t << 1) ^ (t >> 31)
          hi[i] = zz >> 8
          lo[i] = zz
        } else lo[i] = a
        last = a
      }
      parts.push(lo)
      if (hi) parts.push(hi)
    }
  }
  function quantize(array, width) {
    const bin = new Uint16Array(array.length)
    for (let j = 0; j < width; j++) {
      let min = Infinity, max = -Infinity
      for (let i = j; i < array.length; i += width) {
        min = Math.min(min, array[i])
        max = Math.max(max, array[i])
      }
      const step = (max - min) / 65535 || 1
      bounds.push(min, step)
      for (let i = j; i < array.length; i += width) bin[i] = Math.round((array[i] - min) / step)
    }
    planar(bin, width, true)
  }
  quantize(pos, 3)
  quantize(attr('TEXCOORD_0'), 2)
  planar(Int8Array.from(attr('NORMAL'), x => Math.round(x * 127)), 3)
  planar(attr('JOINTS_0'), 4)
  const w = attr('WEIGHTS_0'), weights = new Uint8Array(w.length)
  for (let i = 0; i < w.length; i += 4) {
    let max = i, sum = 0
    for (let j = i; j < i + 4; j++) {
      if (w[j] > w[max]) max = j
      sum += weights[j] = Math.round(w[j] * 255)
    }
    weights[max] += 255 - sum
    assert.equal(weights[i] + weights[i+1] + weights[i+2] + weights[i+3], 255)
  }
  planar(weights, 4)
  const cloth = prim.attributes._GRAVITY_WEIGHT !== undefined
  if (cloth) planar(attr('_GRAVITY_WEIGHT'), 4)
  parts.push(Buffer.from(indices))
  const bind = attr(skin.inverseBindMatrices)
  const blob = Buffer.concat(parts)
  const model = { count, bounds, cloth, roots:g.scenes[g.scene].nodes, nodes:g.nodes, joints:skin.joints,
    bind:Buffer.from(bind.buffer, bind.byteOffset, bind.byteLength).toString('base64'),
    length:idx.length, data:blob.toString('base64') }
  const m = g.materials[prim.material], pbr = m.pbrMetallicRoughness
  const big = ['lin','iori','zhuge'].includes(id), bot = id==='cai'||id==='lu'
  for (const [type, spec, size, quality] of [
    ['color',pbr.baseColorTexture, bot ? 128 : big ? 1440 : 864, bot ? 99 : big ? 86 : 82],
    ['surface',pbr.metallicRoughnessTexture, bot ? 16 : big ? 448 : 256, 75],
    ['normal',m.normalTexture,bot ? 16 : big ? 640 : 320, 81]
  ]) {
    const src = g.images[g.textures[spec.index].source]
    const bytes = image(slice(g.bufferViews[src.bufferView]), size, quality)
    save('media/' + id + '-' + type + '.webp', bytes)
  }
  console.log(id, n, 'vertices,', idx.length / 3, 'triangles, compressed bytes', zipBytes(JSON.stringify(model)))
  return model
}

module.exports = async function prepare(out, logo) {
  fs.mkdirSync(path.join(out, 'media'),{recursive:true})
  const save = (name, bytes) => fs.writeFileSync(path.join(out, name), bytes)
  const models = {}
  for (const id of ids) models[id] = await pack(id, save)
  for (const id of ['cai','lu']) save('media/'+id+'-card.webp',image(path.join(root,'dist/media',id+'.webp'),320,87))
  save('fighters.js', 'window.RiftMeshes=' + JSON.stringify(models) + ';\n')
  const local = name => path.join(root,'dist/media',name)
  for (const id of ['stage0','stage1','stage2']) save('media/'+id+'.webp', image(local(id+'.jpg'),560,84))
  for (const id of ['eclipse','reef','overtime','court']) save('media/'+id+'.webp', image(local(id + (id === 'court' ? '.jpg' : '.webp')), id === 'eclipse' ? 1456 : 1248, 83))
  for (const name of ['title.woff2','cinzel.woff2']) save('media/'+name,media(name))
  save('media/emblem.webp', image(logo, 176, 90))
  console.log('All local images and fonts',fs.readdirSync(path.join(out,'media')).reduce((n,k)=>n+fs.statSync(path.join(out,'media',k)).size,0))
}
if (require.main === module) module.exports(process.argv[2], process.argv[3])
