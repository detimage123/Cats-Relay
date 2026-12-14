process.env.RELAY_OFFLINE_TEST = '1'
const assert = require('node:assert/strict')

const { journal } = require('./journal')
const fs = require('fs'),
  path = require('path'),
  os = require('os')
const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'relay-restart-'))
process.env.LOCALAPPDATA = folder
const { Job, prompt, validateRoute, routeFor, saveRoute, forward } = require('./engine')
assert.throws(() => validateRoute({ mode: 'remote', remotePort: '1024;false' }), /badProxyPort/)
assert.throws(
  () => validateRoute({ mode: 'tunnel', remotePort: 18080, localPort: 70000 }),
  /badProxyPort/,
)
const testRoute = { mode: 'tunnel', remotePort: 18080, localPort: 18081 }
saveRoute('test', testRoute)
assert.deepEqual(routeFor('test'), testRoute)
assert.equal(routeFor('other').mode, 'inherit')
assert.equal(forward(testRoute).at(-1), '127.0.0.1:18080:127.0.0.1:18081')
saveRoute('test', { mode: 'inherit' })
const a = { host: 'test', id: 'A', title: 'Mentor', engine: 'codex', status: 'idle', cwd: folder }
const b = { ...a, id: 'B', title: 'Worker' }
const options = { a, b, limit: 5, mode: 'mentor', start: 'auto', lang: 'en', minutes: 20 }
async function scenario(name, desk) {
  const book = journal(folder, desk)
  let plan = '',
    progress = '',
    dispatches = '',
    checks = 0,
    ticket
  const offline = () => Object.assign(Error('disconnected'), { transportLost: true })
  const transport = async (h, q) => {
    if (q.op === 'check') {
      if (name === 'retry' && ++checks === 1) throw offline()
      return { version: 'v', status: 'idle' }
    }
    if (q.op === 'docs')
      return { 'PLAN.md': { text: plan, hash: plan }, 'PROGRESS.md': { text: progress, hash: progress } }
    if (q.op === 'plan') {
      plan = q.plan
      return true
    }
    if (q.op === 'receipt') {
      assert.equal(q.requestId, ticket)
      if (name === 'missing') return { status: 'missing' }
      return { status: 'done', answer: 'accepted', version: 'v' }
    }
    if (q.op !== 'run') throw Error('unexpected')
    dispatches += q.session.id
    if (q.session.id === 'A') {
      if (name === 'cycle') return 'PLAN\n' + ['first', 'second', 'FIRST'][progress.length]
      if (name === 'stall')
        return (
          'PLAN\n' +
          'Implement a small function and test inputs for regression before submitting results. '.repeat(
            3,
          ) +
          'abc'[progress.length]
        )
      return progress ? 'COMPLETE' : 'PLAN\nnew'
    }
    progress += 'x'
    ticket = q.requestId
    if (['network', 'missing'].includes(name)) throw offline()
    if (name === 'restart') throw Error('interrupted execution')
    return 'done'
  }
  let job = book.attach(new Job({ ...options, stall: 1 }, transport, 1))
  if (name === 'budget') job.state.started -= 2000000
  if (name === 'restart') {
    const persist = job.persist
    job.persist = () => {
      if (job.state.running) persist()
    }
  }
  await job.run()
  if (name === 'restart') {
    const old = book.restore(Job)
    assert(old.state.recoverable)
    assert.equal(old.state.reason, 'interrupted')
    old.transport = transport
    old.delay = 1
    await old.run()
    job = old
  }
  const expected =
    { budget: 'budget', missing: 'uncertain', cycle: 'repeat', stall: 'stalled' }[name] || 'complete'
  assert.equal(job.state.reason, expected, name + ' ' + job.state.reason)
  assert.equal(dispatches, { budget: '', missing: 'AB', cycle: 'ABABA' }[name] ?? 'ABA')
  assert.equal(book.list().length, 1)
  assert.equal(
    book.events(job.state.runId).filter((e) => e.key === 'sentB').length,
    (dispatches.match(/B/g) || []).length,
  )
  if (name === 'missing') assert(job.state.recoverable)
  console.log('PASS', name)
}
async function verifyQueue(legacy, delayed, changed = false) {
  const mentor = { ...a, engine: 'agy', store: 'antigravity' }
  let sends = 0,
    reads = 0,
    started = false
  const job = new Job(
    { ...options, a: mentor, plugin: true, mode: 'discuss', limit: 1 },
    async (h, q) => {
      if (q.op === 'check')
        return { status: 'idle', version: changed && q.session === b ? 'different' : 'v' }
      if (q.op === 'reply') return 'first line'
      if (q.op === 'run') {
        assert.equal(q.session, b)
        assert(q.prompt.includes('first line'))
        sends++
        return { queued: true }
      }
      if (q.op === 'receipt') {
        if (q.requestId === 'old')
          return {
            status: 'failed',
            error: 'thread-store conflict: thread abc-123 already has an active writer',
          }
        reads++
        if ((delayed && !started) || reads < 2) return { status: 'queued', started: false }
        return { status: 'done', answer: 'second line', version: 'v' }
      }
      throw Error(q.op)
    },
    1,
  )
  if (legacy) {
    job.state.round = 1
    job.versions.set(b, 'v')
    job.cp = { step: 'worker', message: 'first line', ticket: { id: 'old', side: 'B', at: Date.now() } }
  }
  await job.run()
  if (changed) {
    assert.equal(sends, 0)
    assert.equal(job.state.reason, 'changed')
    return
  }
  if (delayed) {
    assert.equal(job.state.reason, 'queueWaiting')
    assert.equal(job.state.round, 0)
    started = true
    await job.run()
  }
  assert.equal(sends, 1)
  assert.equal(job.state.round, 1)
  assert.equal(job.state.reason, 'limit')
  assert(job.state.logs.some((x) => x.key === 'bReply' && x.detail === 'second line'))
}
async function stopAndRestore(point) {
  const book = journal(folder, 'stop-' + point)
  let plan = '',
    progress = '',
    sends = '',
    writes = 0,
    halted = false,
    receipt
  function halt(where) {
    if (point === where && !halted) {
      halted = true
      job.stop()
      job.stop()
    }
  }
  const transport = async (h, q) => {
    if (q.op === 'check') {
      halt('before')
      return { version: 'v', status: 'idle' }
    }
    if (q.op === 'docs') {
      if (job.cp.step === 'finish') halt('finish')
      if (job.cp.step === 'verify') halt('verify')
      return { 'PLAN.md': { text: plan, hash: plan }, 'PROGRESS.md': { text: progress, hash: progress } }
    }
    if (q.op === 'plan') {
      plan = q.plan
      writes++
      halt('save')
      return { hash: plan }
    }
    if (q.op === 'run') {
      sends += q.session.id
      const answer = q.session.id === 'B' ? 'done' : progress ? 'COMPLETE' : 'PLAN\nfirst'
      if (q.session.id === 'B') progress += 'x'
      receipt = { id: q.requestId, status: 'done', answer, version: 'v' }
      halt(q.session.id)
      return answer
    }
    if (q.op === 'receipt') {
      assert.equal(q.requestId, receipt.id)
      return receipt
    }
    throw Error(q.op)
  }
  let job = book.attach(new Job(options, transport, 1))
  await job.run()
  assert.equal(job.state.reason, 'stopped', point)
  assert.equal(job.state.recoverable, true)
  assert.equal(job.state.logs.filter((x) => x.key === 'stopping').length, 1)
  const id = job.state.runId
  job = book.restore(Job)
  assert.equal(job.state.runId, id)
  assert(!job.state.stopping)
  job.transport = transport
  await job.run()
  assert.equal(job.state.reason, 'complete', point)
  assert.equal(job.state.round, 1)
  assert.equal(writes, 1)
  assert.equal(sends, 'ABA')
  assert.equal(progress, 'x')
  assert.equal(book.restore(Job), undefined)
}
async function compactDiscussion(start) {
  const book = journal(folder, start === 'worker' ? 41 : 42)
  const sent = []
  let job
  const transport = async (_, q) => {
    if (q.op === 'check') return {status:'idle', version:'v'}
    if (q.op === 'receipt') {
      assert.equal(sent.length,2)
      return {status:'done',version:'v',answer:'reply 2'}
    }
    assert.equal(q.op, 'run')
    sent.push(q.prompt)
    if (sent.length === 2) job.stop()
    return 'reply ' + sent.length
  }
  job = book.attach(new Job({...options, start, mode:'discuss', limit:3,
    goal:'test game',notes:'one answer',communication:'zh'},transport,1))
  await job.run()
  assert(job.state.recoverable)
  job = book.restore(Job)
  job.transport = transport
  await job.run()
  assert.equal(job.state.reason,'limit')
  assert.equal(sent.length,start === 'worker'?5:6)
  for (const line of sent.slice(0,2)) {
    assert(line.includes('test game') && line.includes('one answer') && line.includes('请用中文'))
    assert(!line.includes('acceptance criteria'))
  }
  assert(sent[1].includes('reply 1'))
  sent.slice(2).forEach((line,i)=>assert.equal(line,'reply '+(i+2)))
}
;(async () => {
  await compactDiscussion('worker')
  await compactDiscussion('reviewer')
  console.log('PASS discussion rules once per side across restart')
  for (const point of ['before', 'A', 'save', 'B', 'verify', 'finish']) await stopAndRestore(point)
  console.log('PASS stop, restart and resume at six mentor checkpoints')
  await verifyQueue(false, false)
  await verifyQueue(true, false)
  await verifyQueue(false, true)
  await verifyQueue(true, false, true)
  console.log('PASS discussion handoff, legacy writer rejection, queue resume and changed thread')
  const cp = require('child_process'),
    { PassThrough } = require('stream'),
    { EventEmitter } = require('events')
  const original = cp.spawn
  let sent = ''
  cp.spawn = () => {
    const child = new EventEmitter()
    child.stdout = new PassThrough()
    child.stderr = new PassThrough()
    child.stdin = new PassThrough()
    child.stdin.on('data', (data) => (sent += data))
    child.stdin.on('end', () => child.emit('close', 0))
    setImmediate(() =>
      child.stdout.write(
        'https://accounts.google.com/o/oauth2/auth?state=sample&redirect_uri=https%3A%2F%2Fantigravity.google%2Foauth-callback\n',
      ),
    )
    return child
  }
  const login = require('./login')
  cp.spawn = original
  const link = await login.begin(
    1,
    { engine: 'agy', store: 'antigravity', host: 'test' },
    '/bin/agy',
    null,
  )
  assert(link.url.startsWith('https://accounts.google.com/'))
  assert.throws(() => login.finish(1, '123456'), /badCallback/)
  assert.throws(
    () => login.finish(1, 'https://antigravity.google/oauth-callback?state=other&code=sample'),
    /badCallback/,
  )
  assert.equal(sent, '')
  assert(await login.finish(1, 'https://antigravity.google/oauth-callback?state=sample&code=sample'))
  assert(sent.includes('code=sample'))
  const { latest, newer } = require('./updates')
  assert(newer('v2.4.0') && !newer('v2.3.0-beta.9') && !newer('v2.4.0-beta.10'))
  await assert.rejects(() => latest('../foo'), /updateSource/)
  assert(
    (
      await latest('example/demo', async () => ({
        ok: true,
        json: async () => [{ tag_name: 'v2.5.0' }],
      }))
    ).url.endsWith('/tag/v2.5.0'),
  )
  const text = 'original-goal' + 'x'.repeat(40000) + 'latest-result'
  const doc = { length: text.length, head: text.slice(0, 2400), text: text.slice(-32000) }
  const p = prompt(true, options, { 'PLAN.md': doc, 'PROGRESS.md': doc })
  assert(p.includes('original-goal') && p.includes('latest-result') && p.length < 22000)
  let desk = 0
  for (const name of ['restart', 'missing', 'network', 'retry', 'stall', 'cycle', 'budget'])
    await scenario(name, ++desk)
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
