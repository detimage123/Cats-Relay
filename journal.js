const fs = require('fs'),
  path = require('path'),
  crypto = require('crypto')
function atomic(file, data) {
  const tmp = file + '.' + crypto.randomUUID() + '.tmp'
  let fd
  try {
    fd = fs.openSync(tmp, 'wx', 0o600)
    fs.writeFileSync(fd, JSON.stringify(data))
    fs.fsyncSync(fd)
    fs.closeSync(fd)
    fd = undefined
    fs.renameSync(tmp, file)
  } finally {
    if (fd !== undefined) fs.closeSync(fd)
    if (fs.existsSync(tmp)) fs.unlinkSync(tmp)
  }
}
function journal(settings, desk) {
  const dir = path.join(settings, 'runs', String(desk))
  const file = (id, ext = '.json') => {
    if (!/^\d{13}-[a-f0-9]{12}$/.test(id)) throw Error('invalid')
    return path.join(dir, id + ext)
  }
  const ids = () =>
    fs.existsSync(dir)
      ? fs
          .readdirSync(dir)
          .filter((f) => /^\d{13}-[a-f0-9]{12}\.json$/.test(f))
          .sort()
          .reverse()
          .map((n) => n.slice(0, -5))
      : []
  const read = (id) => JSON.parse(fs.readFileSync(file(id), 'utf8'))
  function remove(id) {
    for (const ext of ['.json', '.jsonl']) fs.rmSync(file(id, ext), { force: true })
  }
  function attach(job) {
    fs.mkdirSync(dir, { recursive: true, mode: 0o700 })
    const state = job.state
    if (!state.runId) {
      state.runId = Date.now() + '-' + crypto.randomBytes(6).toString('hex')
      for (const old of ids().slice(9)) remove(old)
    }
    const id = state.runId
    job.audit = (item) =>
      fs.appendFileSync(file(id, '.jsonl'), JSON.stringify(item) + '\n', { mode: 0o600 })
    job.persist = () => {
      const open = state.running || state.recoverable
      const { a, b, mode, limit } = job.o
      atomic(file(id), {
        options: open ? job.o : { a, b, mode, limit },
        state,
        cp: open ? job.cp : null,
        versions: [job.versions.get(a), job.versions.get(b)],
      })
    }
    return job
  }
  function restore(Job) {
    const id = ids()[0]
    if (!id) return
    const { options, state, cp, versions } = read(id)
    if (!state.running && !state.recoverable) return
    const job = new Job(options)
    job.state = {
      ...state,
      running: false,
      paused: false,
      stopping: false,
      recoverable: true,
      phase: 'attention',
      reason: state.stopping ? 'stopped' : state.running ? 'interrupted' : state.reason,
    }
    job.cp = cp
    for (const [i, s] of [options.a, options.b].entries())
      if (versions[i] != null) job.versions.set(s, versions[i])
    if (state.running) job.log('interrupted')
    return attach(job)
  }
  function list() {
    return ids().map((id) => {
      const { state: s, options: o } = read(id)
      return {
        id,
        started: s.started,
        ended: s.ended,
        phase: s.phase,
        reason: s.reason,
        round: s.round,
        a: o.a.title,
        b: o.b.title,
      }
    })
  }
  function events(id) {
    const f = file(id, '.jsonl')
    return fs.existsSync(f)
      ? fs
          .readFileSync(f, 'utf8')
          .trim()
          .split('\n')
          .flatMap((line) => {
            try {
              return [JSON.parse(line)]
            } catch {
              return []
            }
          })
      : []
  }
  return { restore, attach, list, events, remove }
}
module.exports = { journal, atomic }
