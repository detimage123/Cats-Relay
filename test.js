process.env.RELAY_OFFLINE_TEST = '1'
const { Job, call } = require('./engine'),
  assert = require('node:assert/strict'),
  fs = require('fs'),
  os = require('os'),
  path = require('path')
const options = {
  a: { host: '', engine: 'agy', id: 'A', status: 'unknown' },
  b: { host: 'remote', engine: 'codex', id: 'B', status: 'idle' },
  confirm: true,
  mode: 'mentor',
  start: 'auto',
  limit: 3,
  lang: 'zh',
}
async function simulate(scenario) {
  let plan = 'p',
    progress = 'old',
    messages = '',
    checks = 0,
    writes = 0,
    version = 0
  const q = JSON.parse(JSON.stringify(options))
  if (scenario === 'unknown') q.confirm = false
  if (scenario === 'worker') q.start = 'worker'
  if (scenario === 'limit') q.limit = 1
  if (scenario === 'discussion') q.mode = 'discuss'
  const transport = async (host, v) => {
    if (v.op === 'check') {
      if (!host) return { status: 'unknown', version: '' }
      if (!checks++ && scenario === 'wait') return { status: 'busy', version: '0' }
      return { status: 'idle', version: String(version) }
    }
    if (v.op === 'docs')
      return { 'PLAN.md': { text: plan, hash: plan }, 'PROGRESS.md': { text: progress, hash: progress } }
    if (v.op === 'plan') {
      assert.equal(host, 'remote')
      writes++
      plan = v.plan
      return true
    }
    if (v.op === 'run') {
      messages += v.session.id
      if (scenario === 'cancel') job.stop()
      if (scenario === 'pause' && messages === 'A') {
        job.state.paused = true
        setTimeout(() => {
          assert.equal(messages, 'A')
          job.state.paused = false
        }, 100)
      }
      if (scenario === 'change') version++
      if (scenario === 'blocked') return 'BLOCKED permission'
      if (scenario === 'lost') throw Error('disconnect')
      if (scenario === 'format') return 'no plan'
      if (host) {
        if (scenario !== 'stale') progress += ' update'
        return 'done'
      }
      if (progress === 'old') return 'PLAN\nnew'
      return scenario === 'limit' ? 'PLAN\nnext' : 'COMPLETE'
    }
  }
  const job = new Job(q, transport, 2)
  await job.run()
  const expected = {
    wait: 'ABA',
    worker: 'BA',
    pause: 'ABA',
    limit: 'ABA',
    discussion: 'ABA',
    unknown: '',
    cancel: 'A',
    change: 'A',
    stale: 'AB',
    lost: 'A',
    format: 'A',
    blocked: 'A',
  }
  assert.equal(messages, expected[scenario], scenario)
  assert.equal(
    job.state.phase,
    ['wait', 'worker', 'pause', 'limit', 'discussion'].includes(scenario)
      ? 'finished'
      : scenario === 'cancel'
        ? 'stopped'
        : 'attention',
    scenario,
  )
  if (scenario === 'change' || scenario === 'cancel' || scenario === 'blocked') assert.equal(writes, 0)
  console.log('PASS', scenario)
}
async function files() {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'relay-test-'))
  fs.writeFileSync(path.join(folder, 'PLAN.md'), 'old')
  const docs = await call('', { op: 'docs', folder })
  const q = {
    op: 'plan',
    folder,
    plan: '继续 🐈',
    before: Object.fromEntries(Object.entries(docs).map(([k, d]) => [k, d.hash])),
  }
  await call('', q)
  assert.equal(fs.readFileSync(path.join(folder, 'PLAN.md'), 'utf8'), '继续 🐈\n')
  assert.equal(
    fs.readFileSync(path.join(folder, '.ai-relay-history', docs['PLAN.md'].hash + '.md'), 'utf8'),
    'old',
  )
  await assert.rejects(() => call('', q), /changed/)
  console.log('PASS atomic save, backup and conflict')
}
;(async () => {
  for (const k of [
    'wait',
    'worker',
    'pause',
    'limit',
    'discussion',
    'unknown',
    'cancel',
    'change',
    'stale',
    'lost',
    'format',
    'blocked',
  ])
    await simulate(k)
  await files()
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
async function pluginTests() {
  const a = { ...options.a, status: 'idle', store: 'antigravity' },
    b = options.b
  for (const scenario of ['auto', 'previous', 'agyLogin', 'differentId']) {
    let plan = '',
      progress = '',
      calls = ''
    const transport = async (h, v) => {
      if (v.op === 'check') return { status: 'idle', version: '1' }
      if (v.op === 'preflight') {
        if (scenario === 'agyLogin') throw Error('agyLogin')
        return true
      }
      if (v.op === 'docs')
        return {
          'PLAN.md': { text: plan, hash: plan },
          'PROGRESS.md': { text: progress, hash: progress },
        }
      if (v.op === 'plan') {
        plan = v.plan
        return true
      }
      if (v.op === 'reply') return scenario === 'previous' ? 'PLAN\ntask1' : 'unfinished task'
      assert.equal(v.op, 'run')
      calls += v.session.id
      if (scenario === 'differentId') throw Error('differentId')
      if (v.session === a) {
        assert(v.prompt.includes('PROGRESS.md ---\n' + progress))
        return progress.length === 3 ? 'COMPLETE' : 'PLAN\ntask' + (progress.length + 1)
      }
      assert.equal(plan, 'task' + (progress.length + 1))
      progress += 'x'
      return 'done'
    }
    const job = new Job(
      { ...options, a, b, plugin: true, start: scenario === 'previous' ? 'previous' : 'auto' },
      transport,
      1,
    )
    await job.run()
    assert.equal(
      calls,
      { auto: 'ABABABA', previous: 'BABABA', agyLogin: '', differentId: 'A' }[scenario],
    )
    assert.equal(job.state.phase, ['auto', 'previous'].includes(scenario) ? 'finished' : 'attention')
    assert(!job.state.forward)
  }
  for (const mode of ['mentor', 'discuss']) {
    for (const previous of ['BLOCKED\nNeed task', 'COMPLETE\nOld task finished']) {
      let sent = 0
      const job = new Job(
        { ...options, a, b, mode, plugin: true },
        async (h, q) => {
          if (q.op === 'check') return { status: 'idle', version: '1' }
          if (q.op === 'docs')
            return { 'PLAN.md': { text: '', hash: '' }, 'PROGRESS.md': { text: '', hash: '' } }
          if (q.op === 'reply') return previous
          if (q.op === 'preflight') return true
          assert.equal(q.op, 'run')
          sent++
          assert(q.prompt.includes('new task') && !q.prompt.includes(previous))
          return 'COMPLETE'
        },
        1,
      )
      await job.run()
      assert.equal(job.state.reason, 'needGoal')
      assert.equal(sent, 0)
      job.o.goal = 'new task'
      await job.run()
      assert.equal(job.state.reason, 'complete')
      assert.equal(sent, 1)
    }
  }
  let sends = 0,
    reads = 0
  const interrupted = new Job(
    { ...options, a, b, mode: 'discuss', start: 'reviewer', plugin: true },
    async (h, q) => {
      if (q.op === 'preflight') return true
      if (q.op === 'check') return { status: 'idle', version: '1' }
      if (q.op === 'run') {
        sends++
        throw Error('agyDelivery')
      }
      if (q.op === 'receipt')
        return ++reads > 4
          ? { status: 'done', version: '1', answer: 'COMPLETE' }
          : { status: 'checkingAgy' }
      throw Error(q.op)
    },
    1,
  )
  await interrupted.run()
  assert(interrupted.state.recoverable)
  assert.equal(interrupted.state.reason, 'agyDelivery')
  await interrupted.run()
  assert.equal(interrupted.state.reason, 'complete')
  assert.equal(sends, 1)
  console.log(
    'PASS automatic first turn, goal guard, delivery recovery, three reviews, login and ID failures',
  )
}
pluginTests().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
