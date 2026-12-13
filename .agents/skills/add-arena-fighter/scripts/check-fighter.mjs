#!/usr/bin/env node
// Read-only checks for the current Rift Rumble rig, roster and simulated inputs.
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const usage = 'node check-fighter.mjs [all | 角色ID] [--browser] 或 node check-fighter.mjs --model 路径.glb'
const filled = s => typeof s === 'string' && s.trim().length > 0
const positive = v => Number.isFinite(v) && v > 0
const moves = [0, 1, 2, 3, 4, 5, 6, 8, 9, 10, 11, 12, 13]

function locateArena() {
  for (const from of [process.cwd(), dirname(fileURLToPath(import.meta.url))]) {
    for (let d = from; ; d = dirname(d)) {
      for (const dir of [d, join(d, 'arena')]) {
        if (existsSync(join(dir, 'src/demonstration.js')) && existsSync(join(dir, 'src/data.js'))) return dir
      }
      if (d === dirname(d)) break
    }
  }
  throw Error('请从项目根目录或 arena/ 运行检查。')
}

// Mirrors actors.js normalName and the IK chains used by rig.js.
function model(file) {
  const b = readFileSync(file)
  assert(b.length >= 28 && b.toString('ascii', 0, 4) === 'glTF' && b.readUInt32LE(4) === 2, '需要 GLB 2.0')
  assert(b.readUInt32LE(8) === b.length, 'GLB 文件长度不符')
  const end = 20 + b.readUInt32LE(12)
  assert(end + 8 <= b.length && b.toString('ascii', 16, 20) === 'JSON', 'JSON 块不完整')
  const g = JSON.parse(b.toString('utf8', 20, end))
  assert(b.readUInt32LE(end + 4) === 0x004e4942 && end + 8 + b.readUInt32LE(end) === b.length, 'BIN 块不完整')
  assert(g.buffers?.length === 1 && !g.buffers[0].uri && g.buffers[0].byteLength <= b.length - end - 8,
    'tools/pack.mjs 需要单个内嵌缓冲区')
  assert(Array.isArray(g.images) && g.images.every(x => g.bufferViews[x.bufferView]),
    '检查贴图，当前打包器读取内嵌 images[].bufferView')
  const bones = new Set()
  let parts = 0, weighted = 0
  for (const node of g.nodes ?? []) {
    if (node.skin == null || node.mesh == null) continue
    const joints = g.skins?.[node.skin]?.joints
    assert(joints?.length, '蒙皮没有关联关节')
    for (const j of joints) {
      assert(g.nodes[j], 'skin 指向不存在的节点')
      bones.add((g.nodes[j].name ?? '').replace(/^(mixamorig|Daiyu|Custom|Robe):?/, ''))
    }
    for (const part of g.meshes[node.mesh].primitives) {
      const attr = key => g.accessors[part.attributes[key]]
      const count = attr('POSITION')?.count
      assert(positive(count), '缺少 POSITION')
      for (const key of ['JOINTS_0', 'WEIGHTS_0']) {
        assert(attr(key)?.type === 'VEC4' && attr(key).count === count, key + ' 与顶点数或维度不匹配')
      }
      if (attr('_GRAVITY_WEIGHT')) {
        assert.equal(attr('_GRAVITY_WEIGHT').count, count, '服装重力权重与顶点数量不匹配')
        weighted++
      }
      parts++
    }
  }
  assert(parts, '没有带蒙皮的网格，请先完成绑骨和蒙皮')
  const limbs = ['Arm', 'ForeArm', 'Hand', 'UpLeg', 'Leg', 'Foot']
  const required = ['Hips', 'Spine2', 'Head', ...['Left', 'Right'].flatMap(side => limbs.map(x => side + x))]
  const missing = required.filter(x => !bones.has(x))
  assert(!missing.length, '当前 rig 缺少骨骼 ' + missing.join(', ') + '，检查 actors.js 的 normalName')
  return `${bones.size} 个骨骼名，${parts} 个蒙皮网格分段，${weighted} 个含重力权重`
}

async function check(id, browser) {
  const arena = locateArena()
  const source = name => import(pathToFileURL(join(arena, 'src', name + '.js')).href)
  const media = name => join(arena, 'dist', 'media', name)
  const { roster, details, specs } = await source('data')
  const { cuts, voiceId, lines } = await source('repertoire')
  const { entrances } = await source('calls')
  const { speechCue, takeLength } = await source('voice')
  const { stances, sampleMove, footwork } = await source('poses')
  const { perform } = await source('perform')
  const { acts, stageAct, getAct } = await source('demonstration')
  const ids = roster.map(r => r.id)
  const finite = values => values.length > 0 && values.every(Number.isFinite)
  function checkPose(p) {
    const cut = perform(p)
    if (cut) {
      assert(finite(cut.body) && Number.isFinite(cut.yaw) && finite(Object.values(cut.feet)), '奇招演出存在无效姿势')
    } else if ((p.move || p.state === 'charge') && p.sceneTime == null) {
      const pose = Float64Array.from(stances[p.c])
      sampleMove(pose, p.c, p)
      assert(finite(pose), '基础招式存在无效姿势')
      if (p.move) assert(finite(Object.values(footwork(p.c, p))), '步法数值异常')
    }
  }
  assert(ids.length && new Set(ids).size === ids.length, 'roster 缺失或 id 重复')
  const keys = cuts.flat().map(x => x.id)
  assert(keys.every(filled) && new Set(keys).size === keys.length, '奇招 id 缺失或重复')
  const targets = id === 'all' ? ids : [id]
  assert(targets.every(key => ids.includes(key)), '请使用可选角色 ID，当前有 ' + ids.join('、'))
  let count = 0, failures = 0
  for (const key of targets) {
    const c = ids.indexOf(key)
    const r = roster[c]
    const tests = acts.filter(a => a.c === c)
    function test(label, fn) {
      try { fn() } catch (e) {
        failures++
        console.error(`✗ ${key} / ${label}  ${e.message}`)
      }
    }
    test('data.js', () => {
      for (const prop of ['id', 'name', 'en', 'role', 'color', 'passive', 'tip']) assert(filled(r[prop]), '缺少 ' + prop)
      for (const prop of ['mass', 'speed', 'jump', 'h']) assert(positive(r[prop]), '无效的 ' + prop)
      for (const row of [r.moves, details[c]]) assert(row?.length === 7 && row.every(filled), '基础招名和说明各需 7 项')
      const spec = specs[c]
      assert(spec?.length === 5 && spec.slice(0, 4).every(Number.isFinite) && filled(spec[4]), '检查 specs[c]')
    })
    test('repertoire.js', () => {
      assert.equal(voiceId(c, 1), key, 'voiceId 映射错误')
      assert.equal(cuts[c]?.length, 6, '每人 6 个奇招')
      cuts[c].forEach((a, j) => {
        assert(a.c === c && a.k === j + 8 && [a.name, a.type, a.tip].every(filled), '奇招槽位或文案错误 ' + a.id)
        assert([a.range, a.span, a.frames].every(positive) && [a.wind, a.damage].every(Number.isFinite),
          '检查距离、帧数和伤害 ' + a.id)
      })
    })
    test('poses.js', () => {
      assert(stances[c]?.length === 12 && finite(stances[c]), '检查 stances[c] 站姿的 12 个参数')
    })
    test('立绘', () => {
      const b = readFileSync(media(key + '.webp'))
      assert(b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP' &&
        b.readUInt32LE(4) + 8 === b.length, '需要完整的 WebP 立绘')
    })
    for (const cue of ['select', 'throw', 'win', 'break', 'parry']) {
      test('calls.js / ' + cue, () => {
        assert(filled(entrances[key]?.[cue]) && takeLength(key + '-' + cue) > 0, '检查场上台词和 calls.json')
      })
    }
    const forms = new Set([key, ...tests.map(a => a.id)])
    if (c === 1) forms.add('star2')
    for (const form of forms) {
      test(form + '.glb', () => console.log(`${form}  ${model(media(form + '.glb'))}`))
      test(form + ' 试演目录', () => {
        const slots = tests.filter(a => a.id === form).map(a => a.k).sort((a, b) => a - b)
        const expected = [...moves]
        if (form === 'star' || tests.some(a => a.id === form && a.entry)) expected.splice(7, 0, 7)
        assert.deepEqual(slots, expected, '检查 demonstration.js 的缺招、重复槽位和变身编号')
      })
    }
    for (const a of tests) {
      test(a.query, () => {
        assert.strictEqual(getAct(new URLSearchParams(a.query)), a, '试演链接解析到了其他招式')
        assert(Number.isSafeInteger(a.frames) && a.frames > 0 && filled(a.name), '时长或招名无效')
        assert(a.entry || (a.k < 7 ? a.name === r.moves[a.k] : a.extra?.id === cuts[c][a.k - 8]?.id),
          '试演与招式表不一致')
        assert(filled(lines[a.id]?.[a.k]) && takeLength(a.id + '-' + a.k) > 0, '缺少招式台词或 voice-takes.json 配音')
      })
      for (const mirror of [false, true]) {
        test(a.query + (mirror ? ' 右起' : ' 左起'), () => {
          assert(Number.isSafeInteger(a.frames) && a.frames > 0, '无效时长')
          const events = []
          const { f, step } = stageAct(a, e => events.push(e), false, mirror)
          const p = f.players[0]
          assert(p.c === c && p.dir === (mirror ? -1 : 1), '角色或朝向错误')
          for (let frame = 0; frame < a.frames; frame++) {
            step(frame)
            for (const x of f.players) {
              checkPose(x)
              assert([x.x, x.y, x.vx, x.vy, x.damage, x.energy, x.total].every(Number.isFinite),
                '位置、速度、伤害或能量异常，帧 ' + frame)
            }
          }
          if (a.powered) assert(p.phase === 2, '强化形态未启用')
          if (a.entry) assert(p.phase === 2, '变身未完成')
          else assert(p.total > 0, '未造成伤害，请检查出招输入、距离和命中窗口')
          assert(events.some(e => e.i === 0 && speechCue(e)?.name === a.id + '-' + a.k), '未触发本招配音')
          count++
        })
      }
    }
  }
  console.log(`已检查 ${targets.length} 位可选角色，完成 ${count} 次试演，${failures} 项失败。`)
  if (failures) process.exitCode = 1
  else if (browser) {
    const { checkBrowser } = await import('./browser.mjs')
    await checkBrowser(arena, roster.filter(r => targets.includes(r.id)), acts)
  }
}

try {
  const args = process.argv.slice(2)
  const browser = args.at(-1) === '--browser'
  if (browser) args.pop()
  if (args[0] === '--help') console.log(usage)
  else if (args[0] === '--model' && args.length === 2 && !browser) console.log(args[1], model(resolve(args[1])))
  else if (args.length <= 1 && !args[0]?.startsWith('-')) await check(args[0] ?? 'all', browser)
  else throw Error(usage)
} catch (e) {
  console.error('✗', e.message)
  process.exitCode = 1
}
