const { chromium } = require('playwright-core'),
  { spawn } = require('child_process'),
  assert = require('assert')
process.env.RELAY_OFFLINE_TEST = '1'
const proc = spawn(process.execPath, ['server.js', '--test'], { cwd: __dirname })
proc.stderr.on('data', (s) => console.error(s.toString()))
proc.stdout.once('data', async (data) => {
  let browser
  try {
    browser = await chromium.launch({ executablePath: process.env.RELAY_BROWSER })
    let scans = 0, modelRequests = 0,
      starts = 0
    let signedIn = false,
      simulation = null,
      resumes = 0
    const page = await browser.newPage({
      viewport: { width: 1200, height: 875 },
      reducedMotion: 'reduce',
    })
    page.on('pageerror', (e) => {
      console.error(e)
      process.exitCode = 1
    })
    await page.route('**/api', async (route) => {
      const q = route.request().postDataJSON()
      if (q.op === 'init')
        return route.fulfill({
          json: {
            data: {
              hosts: [{ name: 'lab-gpu', active: true, folders: ['/home/lab/research'] }],
              prefs: {},
            },
          },
        })
      if (q.op === 'network')
        return route.fulfill({
          json: {
            data: {
              route: { mode: 'inherit' },
              routes: [
                { port: 18181, result: 'ok' },
                { port: 18182, result: 'proxyOffline' },
              ],
            },
          },
        })
      if (q.op === 'testNetwork') return route.fulfill({ json: { data: { result: 'tunnelFailed' } } })
      if (q.op === 'saveNetwork') {
        assert.equal(q.route.remotePort, 18181)
        assert.equal(q.route.mode, 'remote')
        return route.fulfill({ json: { data: { saved: true, result: 'ok' } } })
      }
      if (q.op === 'docs')
        return route.fulfill({
          json: { data: { 'PLAN.md': { text: '' }, 'PROGRESS.md': { text: '' } } },
        })
      if (q.op === 'scan' && q.host) scans++
      if (q.op === 'scan')
        return route.fulfill({
          json: {
            data: {
              codex: 'codex',
              codexModels: ['test-codex'],
              agy: 'agy',
              warnings: [],
              rows: [
                {
                  id: q.host
                    ? '22222222-2222-2222-2222-222222222222'
                    : '11111111-1111-1111-1111-111111111111',
                  engine: q.host ? 'codex' : 'agy',
                  agyAuth: q.host ? undefined : signedIn,
                  outcome: q.host ? undefined : 'blocked',
                  store: q.host ? undefined : 'antigravity',
                  cwd: q.host ? '/home/lab/research' : 'D:\\Research',
                  title: q.host ? '消融实验与结果验证' : '研究计划与实验设计',
                  status: q.host ? 'busy' : 'idle',
                  host: q.host,
                  kind: q.host ? 'vscode' : 'desktop',
                  modelLocked: Boolean(q.host),
                  model: q.host ? 'GPT' : 'Gemini',
                },
              ],
            },
          },
        })
      if (q.op === 'suggest') return route.fulfill({json:{data:[null,{kind:'build',rounds:4}]}})
      if (q.op === 'models') {
        modelRequests++
        return route.fulfill({ json: {data: {ids:['test-model'],locked:q.session.engine==='codex'}} })
      }
      if (q.op === 'lastRequest') return route.fulfill({ json: {data:'成语接龙，领导先说一个成语，员工接下一个'} })
      if (q.op === 'intro') return route.fulfill({ json: { data: true } })
      if (q.op === 'history')
        return route.fulfill({
          json: {
            data: [
              {
                id: 'sample',
                started: Date.now(),
                phase: 'finished',
                reason: 'complete',
                a: 'cat A',
                b: 'cat B',
                round: 3,
              },
            ],
          },
        })
      if (q.op === 'events')
        return route.fulfill({
          json: { data: [{ time: Date.now(), key: 'bReply', detail: 'sample status' }] },
        })
      if (q.op === 'backups')
        return route.fulfill({ json: { data: [{ time: Date.now() / 1000, id: 'backup', size: 100 }] } })
      if (q.op === 'backup') return route.fulfill({ json: { data: { text: 'Original plan' } } })
      if (q.op === 'restore') throw Error('Must not restore a cancelled selection')
      if (q.op === 'status' && simulation) return route.fulfill({ json: { data: simulation } })
      if (q.op === 'stop') {
        simulation = {
          ...simulation,
          running: false,
          recoverable: true,
          phase: 'stopped',
          reason: 'stopped',
        }
        return route.fulfill({ json: { data: simulation } })
      }
      if (q.op === 'recover') {
        assert.equal(q.id, 'restore-demo')
        resumes++
        simulation = { ...simulation, running: true, recoverable: false, phase: 'checking', reason: '' }
        return route.fulfill({ json: { data: simulation } })
      }
      if (q.op === 'start') {
        starts++
        assert.equal(q.modelA,'test-model')
        assert.equal(q.modelB,'')
        assert.equal(q.minutes, 60)
        assert.equal(q.goal, 'Pass all unit tests')
        assert.equal(q.a.engine, 'agy')
        assert.equal(q.b.engine, 'codex')
        assert.equal(q.start, 'auto')
        assert(!('hook' in q))
        simulation = {
          runId: 'restore-demo',
          running: true,
          phase: 'checking',
          limit: 1,
          round: 0,
          logs: [],
        }
        return route.fulfill({ json: { data: simulation } })
      }
      assert.notEqual(q.op, 'run')
      await route.continue()
    })
    await page.goto(data.toString().trim())
    await page.locator('#stats').filter({ hasText: '1 条' }).waitFor({ timeout: 6000 })
    assert.equal(scans, 0)
    assert(await page.isVisible('#welcome'))
    await page.click('#dismiss')
    assert(await page.isHidden('#welcome'))
    assert.equal(await page.innerText('.brand b'), '猫猫接力')
    assert.equal(await page.locator('.brand small').count(), 0)
    assert.equal(await page.innerText('#preview'), '预览')
    assert.equal(await page.innerText('#go'), '接管')
    await page.click('#preview')
    assert.match(await page.innerText('#route'), /创建或更新 PLAN\.md/)
    assert(await page.isHidden('#attach'))
    await page.click('#back')
    for (const k of ['A', 'B']) {
      await page.click('#' + k + ' button')
      if (k === 'B') await page.click('#scan')
      await page.click('.choice')
    }
    assert.equal(scans, 1)
    assert(await page.isVisible('#assist'))
    assert(await page.isVisible('#login'))
    assert.match(await page.innerText('#assist'), /--app_data_dir=antigravity login --no-browser/)
    signedIn = true
    await page.click('#refresh')
    await page.locator('#assist').filter({ hasText: '首条消息' }).waitFor({ timeout: 6000 })
    assert(await page.isHidden('#login'))
    assert.match(await page.innerText('#assist'), /首条消息和后续回复都会自动发送/)
    assert.deepEqual(
      await page.evaluate(() =>
        Array.from(document.querySelectorAll('[data-t]'))
          .filter((e) => e.textContent === e.dataset.t)
          .map((e) => e.dataset.t),
      ),
      [],
    )
    await page.selectOption('#mode', 'discuss')
    assert.match(await page.innerText('#start'), /转发橘子的最新回复/)
    await page.click('#preview')
    assert.match(await page.innerText('#route'), /转发给奶盖/)
    await page.click('#back')
    await page.selectOption('#mode', 'mentor')
    await page.selectOption('#start', 'previous')
    await page.click('#preview')
    assert(await page.isHidden('#attach'))
    assert.match(await page.innerText('#summary'), /研究计划与实验设计/)
    await page.click('#back')
    assert.equal(starts, 0)
    await page.selectOption('#start', 'auto')
    await page.screenshot({ path: 'preview.png', fullPage: true })
    if (process.env.RELAY_DEMO === '1') return await require('./demo')(browser, page)
    const canvasImage = () => page.locator('#A .portrait').evaluate((c) => c.toDataURL())
    const beforeCoat = await canvasImage()
    await page.waitForSelector('#tryDiscussion')
    assert.equal(await page.innerText('#A em'), '规划与验收')
    assert.equal(await page.innerText('#B em'), '执行与汇报')
    assert.equal(await page.innerText('#privacy'), '隐藏隐私信息')
    await page.click('#privacy')
    assert.equal(await page.innerText('#privacy'), '恢复显示')
    assert.doesNotMatch(await page.innerText('body'), /lab-gpu|研究计划与实验设计|research|22222222/)
    assert(await page.isHidden('#feed'))
    assert(await page.isHidden('#goal'))
    await page.click('#privacy')
    assert(await page.isVisible('#goal'))
    const checkFeed = async () => {
      const metrics = await page.evaluate(() => {
        const panel = document.querySelector('.activity'), feed = document.querySelector('#feed')
        const box = panel.getBoundingClientRect()
        const gap = box.bottom - feed.getBoundingClientRect().bottom
        const sample = document.createElement('pre')
        sample.textContent = 'line\n'.repeat(300)
        feed.append(sample)
        const overflow = feed.scrollHeight > feed.clientHeight
        const growth = panel.getBoundingClientRect().height - box.height
        sample.remove()
        return {gap,overflow,growth}
      })
      assert(metrics.gap <= 3 && metrics.overflow && metrics.growth < 1,JSON.stringify(metrics))
    }
    for (const id of ['plan','progress','events']) {
      await page.click('#'+id)
      await checkFeed()
    }
    await page.click('#modeHelp')
    assert.match(await page.innerText('#modeInfo'), /接龙/)
    await page.click('#modeHelp')
    await page.click('#useB')
    await page.waitForFunction(() => document.querySelector('#goal').value.includes('成语'))
    assert.equal(await page.inputValue('#mode'),'discuss')
    assert.equal(await page.inputValue('#start'),'reviewer')
    assert.equal(starts,0)
    await page.fill('#goal','')
    await page.selectOption('#start','auto')
    await page.fill('#limit','1')
    await page.waitForSelector('#adoptSuggestion')
    assert.equal(modelRequests,1)
    assert.match(await page.innerText('#suggestTitle'), /4 轮/)
    assert.equal(await page.inputValue('#limit'),'1')
    await page.click('#adoptSuggestion')
    assert.equal(await page.inputValue('#limit'),'4')
    assert.equal(await page.inputValue('#mode'),'mentor')
    await page.fill('#goal','成语接龙 6 轮')
    assert.match(await page.innerText('#suggestTitle'), /讨论模式.*6 轮/)
    await page.fill('#goal','讨论三轮')
    assert.match(await page.innerText('#suggestTitle'), /讨论模式.*3 轮/)
    await page.fill('#goal','请审查代码')
    assert.match(await page.innerText('#suggestTitle'), /审查模式.*2 轮/)
    await page.fill('#goal','')
    await page.fill('#limit','1')
    await page.click('#modelB')
    await page.waitForSelector('#saveModel:enabled')
    assert(await page.isDisabled('#modelList'))
    await page.click('#cancelModel')
    await page.click('#modelA')
    await page.selectOption('#modelList','test-model')
    assert.equal(modelRequests,1)
    await page.click('#refreshModels')
    await page.waitForSelector('#refreshModels:enabled')
    assert.equal(modelRequests,2)
    await page.selectOption('#modelList','test-model')
    await page.click('#saveModel')
    await page.click('#tryDiscussion')
    assert.equal(await page.inputValue('#mode'), 'discuss')
    assert.equal(await page.inputValue('#start'), 'reviewer')
    assert.match(await page.inputValue('#goal'), /九九乘法表/)
    assert.equal(starts, 0)
    await page.selectOption('#mode', 'mentor')
    await page.selectOption('#start', 'auto')
    await page.click('#budgetPanel summary')
    await page.fill('#minutes', '60')
    await page.fill('#goal', 'Pass all unit tests')
    await page.click('#preview')
    assert.match(await page.innerText('#route'), /Pass all unit tests/)
    await page.click('#back')
    await page.click('#budgetPanel summary')
    await page.click('#history')
    await page.click('#entries button')
    await page.click('#entries summary')
    assert.match(await page.innerText('#entries'), /sample status/)
    await page.click('#backups')
    await page.click('#entries button')
    assert.match(await page.innerText('#entries pre'), /Original plan/)
    page.once('dialog', (d) => d.dismiss())
    await page.click('#entries button')
    await page.click('#closeRecords')
    await page.click('#options')
    await page.locator('#health').filter({ hasText: 'SQLite' }).waitFor({ timeout: 10000 })
    await page.click('#netSettings')
    await page.waitForSelector('#netFound button')
    assert.equal(await page.locator('#netFound button').count(), 1)
    await page.selectOption('#netMode', 'tunnel')
    await page.fill('#netLocal', '18180')
    await page.fill('#netRemote', '18181')
    await page.click('#netTest')
    await page.locator('#netResult').filter({ hasText: '转发失败' }).waitFor()
    await page.click('#netFound button')
    await page.locator('#netResult').filter({ hasText: '已保存' }).waitFor()
    const [download] = await Promise.all([page.waitForEvent('download'), page.click('#netExport')])
    const report = require('fs').readFileSync(await download.path(), 'utf8')
    assert(!/lab-gpu|18181|18182|research|127\.0/.test(report))
    assert.equal(JSON.parse(report).mode, 'remote')
    await page.click('#netClose')
    await page.selectOption('#coatA', 'mist')
    await page.click('#done')
    assert.notEqual(await canvasImage(), beforeCoat)
    const afterCoat = await canvasImage()
    await page.waitForTimeout(400)
    assert.equal(await canvasImage(), afterCoat)
    await page.click('#lang')
    assert.match(await page.innerText('#assist'), /first message automatically/)
    assert.equal(await page.innerText('#preview'), 'Preview')
    assert.equal(await page.innerText('#A em'), 'Mentor')
    assert.equal(await page.innerText('#B em'), 'Worker')
    assert.equal(await page.innerText('#go'), 'Take over')
    assert.equal(await page.innerText('#privacy'),'Hide private info')
    await page.setViewportSize({ width: 390, height: 840 })
    await checkFeed()
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= 390))
    for (const card of ['#A', '#B']) {
      const label = await page.locator(card + ' .name').boundingBox()
      const scene = await page.locator(card + ' .scene').boundingBox()
      assert(label.x + label.width < scene.x + scene.width * 0.46)
    }
    assert.equal(starts, 0)
    await Promise.all([
      page.waitForRequest((r) => r.url().endsWith('/api') && r.postDataJSON().op === 'start'),
      page.click('#go'),
    ])
    await page.waitForSelector('#pause', { state: 'visible' })
    assert.equal(starts, 1)
    assert(await page.isHidden('#review'))
    await page.click('#stop')
    await page.waitForSelector('#recover')
    assert(await page.isEnabled('#recover'))
    assert.match(await page.innerText('#resumeReason'), /Dispatch stopped/)
    await page.click('#recover')
    await page.waitForSelector('#pause')
    assert.equal(resumes, 1)
    assert.equal(starts, 1)
    console.log('PASS stop and resume in the same run')
    console.log('PASS: read-only preview, one-click relay, translation, mobile')
  } catch (e) {
    console.error(e)
    process.exitCode = 1
  } finally {
    if (browser) await browser.close()
    proc.kill()
  }
})
