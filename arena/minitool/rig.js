import * as T from 'three'

// In-memory counterpart of prepare.cjs. The ZIP supplies local image textures
// and a plain script containing bone transforms and quantized vertex streams.
function bytes(text) {
  const bin = atob(text)
  const output = new Uint8Array(bin.length)
  for (let i = 0; i < output.length; i++) output[i] = bin.charCodeAt(i)
  return output
}
export function decode(token) {
  const buf = bytes(token.data), n = token.count
  let offset = 0, bound = 0
  const next = count => {
    const data = buf.subarray(offset, offset + count)
    offset += count
    return data
  }
  function stream(width, wide = false) {
    const data = wide ? new Float32Array(n * width) : new Uint8Array(n * width)
    for (let j = 0; j < width; j++) {
      const l = next(n)
      if (!wide) {
        for (let i = 0; i < n; i++) data[i * width + j] = l[i]
      } else {
        const h = next(n)
        const min = token.bounds[bound++], step = token.bounds[bound++]
        let sum = 0
        for (let i = 0; i < n; i++) {
          const x = (h[i] << 8) | l[i]
          sum = (sum + ((x >>> 1) ^ -(x & 1))) & 0xffff
          data[i * width + j] = min + sum * step
        }
      }
    }
    return data
  }
  const a = new T.BufferGeometry()
  const attrib = (key, data, stride, normalized = false) => a.setAttribute(key, new T.BufferAttribute(data,stride,normalized))
  attrib('position', stream(3,true), 3)
  attrib('uv', stream(2,true), 2)
  attrib('normal', new Int8Array(stream(3).buffer), 3, true)
  attrib('skinIndex', stream(4), 4)
  // The CPU contact solver also reads floating point weights directly.
  attrib('skinWeight', Float32Array.from(stream(4), value => value / 255), 4)
  if (token.cloth) attrib('_gravity_weight',stream(4),4,true)
  const indices = new Uint16Array(token.length)
  let prev = 0, count = 0
  for (let i = 0; i < indices.length; i++) {
    let x = buf[offset++]
    if (x === 0) prev = count++
    else {
      if (x & 128) {
        const y = buf[offset++]
        x = (x & 127) | ((y & 127) << 7)
        if (y & 128) x |= buf[offset++] << 14
      }
      x--
      prev += (x >>> 1) ^ -(x & 1)
    }
    indices[i] = prev
  }
  if (count !== n || offset !== buf.length) throw Error('模型数据不完整')
  a.setIndex(new T.BufferAttribute(indices,1))
  return a
}

export function armature(token, geometry, material) {
  const joints = new Set(token.joints)
  const nodes = token.nodes.map((node,i)=>{
    const target = node.mesh != null ? new T.SkinnedMesh(geometry,material)
      : joints.has(i) ? new T.Bone() : new T.Group()
    target.name = (node.name || '').replace(/:/g,'')
    if (node.translation) target.position.fromArray(node.translation)
    if (node.rotation) target.quaternion.fromArray(node.rotation)
    if (node.scale) target.scale.fromArray(node.scale)
    return target
  })
  token.nodes.forEach((node,i) => node.children?.forEach(j => nodes[i].add(nodes[j])))
  const scene = new T.Group()
  for (const id of token.roots) scene.add(nodes[id])
  scene.updateMatrixWorld(true)
  const matrices = new Float32Array(bytes(token.bind).buffer)
  const skeleton = new T.Skeleton(token.joints.map(j => nodes[j]),
    token.joints.map((_, j) => new T.Matrix4().fromArray(matrices,16*j)))
  const mesh = nodes.find(o=>o.isSkinnedMesh)
  mesh.bind(skeleton, new T.Matrix4())
  mesh.frustumCulled = false
  return {scene}
}

export async function loadRig(id) {
  const record = window.RiftMeshes[id]
  if (!record) throw Error('缺少角色数据')
  const loader = new T.TextureLoader()
  const maps = ['color','surface','normal'].map(type => loader.loadAsync(window.rrMedia['./media/'+id+'-'+type+'.webp']))
  const geometry = decode(record)
  const [map,surface,normalMap] = await Promise.all(maps)
  for (const texture of [map,surface,normalMap]) {
    texture.flipY = false
    texture.wrapS = texture.wrapT = T.RepeatWrapping
    texture.needsUpdate = true
  }
  map.colorSpace = T.SRGBColorSpace
  const material = new T.MeshStandardMaterial({
    map, normalMap, roughnessMap:surface, metalnessMap:surface,
    metalness:1, roughness:1, side:T.DoubleSide
  })
  const model = armature(record, geometry, material)
  delete window.RiftMeshes[id]
  return model
}
