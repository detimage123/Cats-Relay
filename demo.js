// Optional demo capture. Only call from visual-test.js with emulated sessions.
const { GIFEncoder, quantize, applyPalette } = require('gifenc')
const fs = require('fs')
module.exports = async (browser, page, locale) => {
  const en = locale === 'en'
  const suffix = en ? '-en' : ''
  const gif = GIFEncoder(),
    decoder = await browser.newPage()
  await page.setViewportSize({ width: 1160, height: 1240 })
  async function frame(delay = 1900) {
    await page.evaluate(() => window.scrollTo(0, 0))
    if (en) {
      const untranslated = (await page.innerText('body'))
        .replace('中文', '')
        .match(/[\u4e00-\u9fff]+/g)
      if (untranslated)
        throw Error('Unexpected Chinese in English demo: ' + untranslated.join(', '))
    }
    const png = await page.screenshot({ fullPage: true })
    const width = png.readUInt32BE(16),
      height = png.readUInt32BE(20)
    if (width !== 2320 || height !== 2480)
      throw Error('Unexpected demo dimensions: ' + width + 'x' + height)
    const b64 = await decoder.evaluate(async (data) => {
      const img = new Image()
      img.src = 'data:image/png;base64,' + data
      await img.decode()
      const c = document.createElement('canvas')
      c.width = img.naturalWidth
      c.height = img.naturalHeight
      const ctx = c.getContext('2d')
      ctx.drawImage(img, 0, 0, c.width, c.height)
      const bytes = ctx.getImageData(0, 0, c.width, c.height).data
      let s = ''
      for (let n = 0; n < bytes.length; n += 16000)
        s += String.fromCharCode(...bytes.subarray(n, n + 16000))
      return btoa(s)
    }, png.toString('base64'))
    const rgba = new Uint8Array(Buffer.from(b64, 'base64'))
    const palette = quantize(rgba, 256)
    gif.writeFrame(applyPalette(rgba, palette), width, height, { palette, delay, repeat: 0 })
  }
  await page.fill('#limit', '1')
  await page.fill(
    '#goal',
    en ? 'Run the control tests and verify the results.' : '运行对照测试，核对实验结果。',
  )
  await page.locator('#goal').blur()
  await page.screenshot({ path: 'preview' + suffix + '.png', fullPage: true })
  await frame()
  await page.click('#preview')
  await frame(2700)
  await page.click('#back')
  let state = {
    running: true,
    phase: 'planning',
    round: 0,
    limit: 1,
    logs: [{ key: 'planning', time: Date.now() }],
  }
  await page.route('**/api', async (route) => {
    const op = route.request().postDataJSON().op
    if (op === 'start' || op === 'status') return route.fulfill({ json: { data: state } })
    return route.fallback()
  })
  await page.click('#go')
  await page.waitForSelector('#pause')
  await frame()
  const log = (key, detail = '') => state.logs.unshift({ key, detail, time: Date.now() })
  state.phase = 'working'
  state.round = 1
  log(
    'aReply',
    en
      ? 'PLAN\nRun the control tests and record the results in PROGRESS.md.'
      : 'PLAN\n运行对照测试，将结果写入 PROGRESS.md。',
  )
  log('saved')
  log('working')
  await page
    .locator('#phase')
    .filter({ hasText: en ? 'Working' : '执行中' })
    .waitFor()
  await frame()
  state.running = false
  state.reason = 'complete'
  state.phase = 'finished'
  log(
    'bReply',
    en ? 'All tests passed. Updated PROGRESS.md.' : '测试全部通过，PROGRESS.md 已更新。',
  )
  log(
    'aReply',
    en
      ? 'COMPLETE\nResults verified. No further changes needed.'
      : 'COMPLETE\n结果已核对，无需继续。',
  )
  log('complete')
  await page
    .locator('#phase')
    .filter({ hasText: en ? 'Completion confirmed' : '已确认完成' })
    .waitFor()
  await frame(2600)
  gif.finish()
  fs.writeFileSync('demo' + suffix + '.gif', gif.bytes())
  await decoder.close()
}
