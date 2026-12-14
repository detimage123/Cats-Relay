// Isolated deterministic model adapters. No host connections or real account data.
process.env.RELAY_OFFLINE_TEST = '1'
process.env.RELAY_UNIT_ONLY = '1'
const fs = require('fs'),
  os = require('os'),
  path = require('path'),
  assert = require('assert/strict')
process.env.LOCALAPPDATA = fs.mkdtempSync(path.join(os.tmpdir(), 'cat-desk-'))
const engine = require('./engine')
let count = 0
const rows = Array.from({ length: 16 }, (_, i) => ({
  host: '',
  engine: 'codex',
  id: 'session' + i,
  cwd: '/example/' + i,
  status: 'idle',
}))
const docs = new Map()
async function mock(h, q) {
  await new Promise((r) => setTimeout(r, 1))
  if (q.op === 'scan') return { rows }
  if (q.op === 'check') return { status: 'idle', version: '' }
  const key = q.folder || q.session.cwd
  const d = docs.get(key) || { p: '', n: 0 }
  docs.set(key, d)
  if (q.op === 'docs')
    return {
      'PLAN.md': { text: d.p, hash: d.p },
      'PROGRESS.md': { text: String(d.n), hash: String(d.n) },
    }
  if (q.op === 'plan') {
    d.p = q.plan
    return true
  }
  if (q.op === 'run') {
    if (+q.session.id.slice(7) % 2) {
      count++
      d.n++
      return 'Done'
    }
    return q.prompt.includes('Final review') ? 'COMPLETE' : 'PLAN\nRound ' + count + ' ' + Date.now()
  }
  throw Error('unexpected op')
}
const Job = engine.Job
engine.Job = class extends Job {
  constructor(opts) {
    super(opts, mock, 1)
  }
}
engine.call = mock
const { api } = require('./server')
async function test() {
  await api({ op: 'scan', host: '' })
  const started = Date.now()
  const args = (i) => ({
    op: 'start',
    desk: i + 1,
    limit: 50,
    lang: 'en',
    a: rows[i * 2],
    b: rows[i * 2 + 1],
    mode: 'mentor',
    start: 'auto',
  })
  await api(args(0))
  await assert.rejects(() => api({ ...args(0), desk: 2 }), /occupied/)
  for (let i = 1; i < 8; i++) await api(args(i))
  await api({ op: 'pause', desk: 2 })
  assert((await api({ op: 'status', desk: 2 })).paused)
  await api({ op: 'pause', desk: 2 })
  for (let desk = 1; desk <= 8; desk++) {
    const end = started + 240000
    let state
    do {
      if (Date.now() > end) throw Error('timeout')
      await new Promise((r) => setTimeout(r, 15))
      state = await api({ op: 'status', desk })
    } while (state.running)
    assert.equal(state.phase, 'finished', JSON.stringify(state.logs.slice(0, 3)))
    assert.equal(state.round, 50)
  }
  assert.equal(count, 400)
  for (let desk = 1; desk <= 8; desk++) {
    const [run] = await api({ op: 'history', desk })
    assert.equal(run.round, 50)
    const log = await api({ op: 'events', desk, id: run.id })
    assert.equal(log.filter((x) => x.key === 'sentB').length, 50)
  }
  console.log('Durable journal elapsed ms', Date.now() - started)
  console.log('PASS 8 isolated desks, 400 simulated worker turns, duplicate lock, pause and resume')
}
test().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
