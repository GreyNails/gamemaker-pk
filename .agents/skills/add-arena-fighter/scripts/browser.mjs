// Optional end-to-end checks. Use the installed game dependencies, even from a skill directory.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

export async function checkBrowser(arena, fighters, acts) {
  const { chromium } = createRequire(join(arena, 'package.json'))('playwright')
  const site = new URL(process.env.GAME_URL || pathToFileURL(join(arena, 'Rift-Rumble.html')))
  const browser = await chromium.launch({
    executablePath: process.env.PW_BIN || undefined,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
  })
  try {
    for (const { id, name } of fighters) {
      const errors = []
      const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
      page.setDefaultTimeout(45000)
      page.on('pageerror', e => errors.push(e.message))
      page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text().slice(0, 180)) })
      const click = selector => page.locator(selector).evaluate(el => el.click())
      const open = async query => {
        await page.goto(new URL(query, site).href)
        const ready = query.startsWith('?preview=') ? 'body[data-ready] #showcase'
          : query.startsWith('?voices=') ? '.recordArt' : '.gates'
        await page.waitForSelector(ready, { state: 'attached' })
      }
      try {
        await open('')
        await click('[data-do="solo"]')
        const tile = page.locator('.faceTile.playable').and(page.getByRole('button', { name, exact: true }))
        assert.equal(await tile.count(), 1, '选人页缺少唯一的可玩席位')
        await tile.evaluate(el => el.querySelector('img').decode())
        for (const i of [0, 1]) {
          if (!await tile.evaluate(el => el.classList.contains('aimed'))) await tile.evaluate(el => el.click())
          assert.equal(await page.locator('.nameplate>b').nth(i).textContent(), name, '选人结果错误')
          await click('[data-do="lock"]')
        }
        await click('[data-do="start"]')
        await page.waitForSelector('body.playing .hud')
        assert.deepEqual(await page.locator('.life').evaluateAll(els => els.map(el => +el.getAttribute('aria-valuenow'))),
          [100, 100], '同角色对战未正确开场')
        const c = acts.find(a => a.id === id).c
        const forms = new Set(acts.filter(a => a.c === c).map(a => a.id))
        for (const form of forms) {
          const list = acts.filter(a => a.id === form)
          await open('?voices=' + encodeURIComponent(form))
          assert(await page.locator('.recordArt').evaluate((el, key) => el.classList.contains(key), form),
            '试听页选择了其他角色 ' + form)
          assert.equal(await page.locator('.recordLine').count(), list.length + (form === id ? 5 : 0), '试听台词数异常')
          for (const k of [6, 13]) {
            const a = list.find(a => a.k === k)
            await open(a.query)
            assert.equal(await page.locator('#performer').inputValue(), form, '检查试演角色下拉框')
            assert.equal(await page.locator('#technique option').count(), list.length, '试演目录数量异常')
            assert.equal(await page.locator('.heading h2').textContent(), a.name, '链接进入了错误的试演')
            await click('#flip')
            await page.waitForSelector('#flip[aria-pressed="true"]', { state: 'attached' })
            await page.waitForSelector('#play:not(:disabled)', { state: 'attached' })
            await page.locator('#seek').evaluate(el => {
              el.value = Math.round(el.max / 2)
              el.dispatchEvent(new Event('input'))
            })
          }
        }
        assert.deepEqual(errors, [], '浏览器发生错误')
        console.log(`✓ ${id}  可选席位、同角色开局、试听、必杀和空中奇招换边`)
      } catch (e) {
        throw Error([id, e.message, ...errors.slice(0, 3)].join(' / '))
      } finally {
        await page.close()
      }
    }
  } finally {
    await browser.close()
  }
}
