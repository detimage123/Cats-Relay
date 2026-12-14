// Optional read-only integration check for a VS Code Remote SSH workspace with both providers.
const { chromium } = require('playwright-core'),
  { spawn } = require('child_process'),
  assert = require('assert')
const host = process.argv[2]
if (!host) throw Error('Expected an explicit SSH alias')
const proc = spawn(process.execPath, ['server.js', '--test'], { cwd: __dirname })
proc.stderr.on('data', (s) => console.error(s.toString()))
proc.stdout.once('data', async (data) => {
  let browser
  try {
    browser = await chromium.launch({ executablePath: process.env.RELAY_BROWSER })
    const page = await browser.newPage({ viewport: { width: 1140, height: 850 } })
    page.on('pageerror', console.error)
    await page.route('**/api', async (route) => {
      const q = route.request().postDataJSON()
      if (!['init', 'status', 'scan', 'docs'].includes(q.op)) return route.abort()
      if (host && q.op === 'init')
        return route.fulfill({
          json: { data: { hosts: [{ name: host, folders: ['/example'], active: true }], prefs: {} } },
        })
      const res = await route.fetch()
      if (q.op === 'scan') {
        const body = await res.json()
        console.log(q.host ? 'SSH' : 'Local', body.data?.rows.length, body.error || '')
      }
      await route.fulfill({ response: res })
    })
    const done = page.waitForResponse(
      (r) =>
        r.url().endsWith('/api') &&
        r.request().postDataJSON().op === 'scan' &&
        !!r.request().postDataJSON().host,
    )
    await page.goto(data.toString().trim())
    for (const k of ['A', 'B']) {
      await page.click('#' + k + ' button')
      if (k === 'A') {
        await page.selectOption('#host', host)
        await page.click('#scan')
        await done
      }
      const options = page.locator('.choice').filter({ hasText: k === 'A' ? 'Antigravity' : 'Codex' })
      await options.first().waitFor({ timeout: 7000 })
      console.log(k, 'matches', await options.count())
      if (k === 'A' && host) assert.equal(await page.inputValue('#folder'), '')
      await options.first().click()
    }
    await page.click('#events')
    assert(await page.isVisible('#assist'))
    await page.click('#events')
    await page.click('#lang')
    assert.equal(await page.innerText('#go'), 'Take over')
    assert.equal(await page.innerText('#preview'), 'Preview')
    console.log('PASS read-only SSH session picker, automatic relay hints and English interface')
  } catch (e) {
    console.error(e)
    process.exitCode = 1
  } finally {
    if (browser) await browser.close()
    proc.kill()
  }
})
