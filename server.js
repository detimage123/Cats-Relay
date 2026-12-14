const http = require('http'),
  fs = require('fs'),
  path = require('path'),
  crypto = require('crypto'),
  { spawn } = require('child_process')
const { latest } = require('./updates')
const { journal, atomic } = require('./journal')
const login = require('./login')
const binaries = new Map()
const earlyModels = new Map()
function preloadModels(host) {
  // A fixed reverse tunnel cannot be opened by two SSH clients simultaneously.
  if (!host || routeFor(host).mode === 'tunnel') return
  const previous = earlyModels.get(host)
  if (previous && Date.now() < previous.until) return
  const entry = {until: Date.now()+300000}
  entry.ready = call(host, {op:'models',session:{engine:'agy'},preload:true})
    .catch(() => null).then(data => {
      if (!data?.ids?.length) entry.until = 0
      return data
    })
  earlyModels.set(host,entry)
}
const { Job, inventory, call, proxy, routeFor, validateRoute, saveRoute } = require('./engine')
const token = crypto.randomBytes(32).toString('hex')
const settings = path.join(process.env.LOCALAPPDATA || require('os').homedir(), 'CatRelay23')
const updatePrefs = path.join(settings, 'updates.json')
const jobs = new Map()
const restoring = new Set()
if (!process.env.RELAY_OFFLINE_TEST)
  for (let i = 1; i <= 8; i++) {
    const old = journal(settings, i).restore(Job)
    if (old) jobs.set(i, old)
  }
function occupied(a, b, except) {
  const dir = (s) =>
    s.host + '|' + (s.host ? path.posix.normalize(s.cwd) : path.resolve(s.cwd).toLowerCase())
  if (restoring.has(dir(b))) return true
  for (const j of jobs.values()) {
    if (j === except || (!j.state.running && !j.state.recoverable)) continue
    if ([j.o.a, j.o.b].some((s) => ref(s) === ref(a) || ref(s) === ref(b)) || dir(j.o.b) === dir(b))
      return true
  }
  return false
}
function launch(job, desk) {
  const notify = (phase) => {
    if (process.env.RELAY_WINDOW)
      console.log('NOTICE ' + desk + ' ' + phase + ' ' + (job.o.lang === 'en' ? 'en' : 'zh'))
  }
  job
    .run()
    .then(() =>
      notify(
        job.state.reason === 'complete'
          ? 'complete'
          : job.state.reason === 'limit'
            ? 'limit'
            : job.state.reason === 'budget'
              ? 'budget'
              : job.state.phase,
      ),
    )
    .catch(() => notify('attention'))
  return job.state
}
const isLive = () => Array.from(jobs.values()).some((j) => j.state.running)
let seen = Date.now(),
  origin
const discovered = new Map()
const ref = (s) => [s.host, s.engine, s.id].join(':')
function load(prefs) {
  try {
    return JSON.parse(fs.readFileSync(prefs, 'utf8'))
  } catch {
    return {}
  }
}
function session(x) {
  if (!x || !['', ...inventory.map((h) => h.name)].includes(x.host)) throw Error('host')
  const s = discovered.get(ref(x))
  if (s) return s
  if (
    x.engine === 'agy' &&
    /^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(x.id) &&
    typeof x.cwd === 'string' &&
    x.cwd.length < 1500
  ) {
    return {
      engine: 'agy',
      kind: ['desktop', 'vscode', 'cli'].includes(x.kind) ? x.kind : 'cli',
      store: ['desktop', 'vscode'].includes(x.kind) ? 'antigravity' : 'antigravity-cli',
      title: x.id,
      id: x.id,
      cwd: x.cwd,
      host: x.host,
      status: 'unknown',
    }
  }
  throw Error('refresh')
}
async function api(q) {
  const desk = q.desk ?? 1
  if (!Number.isInteger(desk) || desk < 1 || desk > 8) throw Error('invalid')
  let job = jobs.get(desk)
  const book = journal(settings, desk)
  const prefs = path.join(settings, desk === 1 ? 'bindings.json' : 'bindings-' + desk + '.json')
  const overview = () =>
    Array.from(jobs, ([i, j]) => ({
      desk: i,
      live: j.state.running,
      phase: j.state.phase,
      paused: j.state.paused,
      round: j.state.round,
    }))
  const status = () => ({ ...job?.state, desks: overview() })
  seen = Date.now()
  switch (q.op) {
    case 'init':
      return {
        hosts: inventory,
        version: require('./updates').version,
        updates: load(updatePrefs),
        prefs: load(prefs),
        proxy,
        desks: overview(),
        intro: fs.existsSync(path.join(settings, 'intro.json')),
      }
    case 'intro':
      fs.mkdirSync(settings, { recursive: true })
      atomic(path.join(settings, 'intro.json'), { dismissed: true })
      return true
    case 'updates': {
      if (q.save && !q.repo) {
        atomic(updatePrefs, {})
        return null
      }
      const result = await latest(q.repo)
      if (q.save) atomic(updatePrefs, { repo: q.repo, auto: q.auto === true })
      return result
    }
    case 'doctor': {
      const py = process.env.RELAY_PYTHON || (process.platform === 'win32' ? 'python' : 'python3')
      function tool(bin, args) {
        try {
          const p = require('child_process').spawnSync(bin, args, {
            timeout: 7000,
            windowsHide: true,
            encoding: 'utf8',
          })
          return p.status === 0 ? (p.stdout || p.stderr).trim().split('\n')[0].slice(0, 100) : null
        } catch {
          return null
        }
      }
      return {
        node: process.version,
        platform: process.platform,
        py: tool(py, [
          '-c',
          'import sys,sqlite3;print(sys.version.split()[0]+" / SQLite "+sqlite3.sqlite_version)',
        ]),
        ssh: tool(
          process.platform === 'win32'
            ? path.join(process.env.SystemRoot, 'System32/OpenSSH/ssh.exe')
            : 'ssh',
          ['-V'],
        ),
      }
    }
    case 'network':
    case 'testNetwork':
    case 'saveNetwork': {
      if (!inventory.some((h) => h.name === q.host)) throw Error('host')
      if (q.op === 'network') {
        let route
        try {
          route = routeFor(q.host)
        } catch {
          return { route: { mode: 'inherit' }, routes: [], error: 'badRoute' }
        }
        try {
          return { route, routes: await call(q.host, { op: 'detectNetwork' }) }
        } catch {
          return { route, routes: [], error: 'sshFailed' }
        }
      }
      const route = validateRoute(q.route)
      if (isLive()) throw Error('busy')
      let result
      try {
        result = await call(q.host, { op: 'probeNetwork', route })
      } catch (e) {
        return { result: e.message === 'tunnelFailed' ? 'tunnelFailed' : 'sshFailed' }
      }
      if (q.op === 'saveNetwork' && (result === 'ok' || route.mode === 'inherit')) {
        if (isLive()) throw Error('busy')
        saveRoute(q.host, route)
        earlyModels.delete(q.host)
        return { result, saved: true }
      }
      return { result }
    }
    case 'scan': {
      preloadModels(q.host)
      const data = await call(q.host, { op: 'scan', folder: q.folder })
      data.route = routeFor(q.host)
      binaries.set(q.host, data.agy)
      for (const [k, s] of discovered) if (s.host === q.host) discovered.delete(k)
      for (const s of data.rows) {
        s.host = q.host
        if (s.engine === 'agy' && !('agyAuth' in s)) s.agyAuth = data.agyAuth
        discovered.set(ref(s), s)
      }
      return data
    }
    case 'loginBegin': {
      const s = session(q.session)
      if (job?.state.running || !discovered.has(ref(s))) throw Error('busy')
      return login.begin(desk, s, binaries.get(s.host), routeFor(s.host))
    }
    case 'loginFinish':
      earlyModels.clear()
      return login.finish(desk, q.callback)
    case 'loginCancel':
      login.cancel(desk)
      return true
    case 'history':
      return book
        .list()
        .map((row) =>
          row.id === job?.state.runId
            ? { ...row, phase: job.state.phase, reason: job.state.reason }
            : row,
        )
    case 'events':
      return book.events(q.id)
    case 'forget':
      if (job?.state.runId === q.id) {
        if (job.state.running || job.state.recoverable) throw Error('busy')
        jobs.delete(desk)
      }
      book.remove(q.id)
      return true
    case 'recover':
    case 'acknowledge': {
      if (!job?.state.recoverable || job.state.running || q.id !== job.state.runId)
        throw Error('changed')
      if (q.op === 'acknowledge') {
        job.state.recoverable = false
        job.state.phase = 'stopped'
        job.state.reason = 'stopped'
        job.state.ended = Date.now()
        job.log('stopped')
        job.checkpoint()
        return status()
      }
      if (occupied(job.o.a, job.o.b, job)) throw Error('occupied')
      if (job.o.minutes && Date.now() - job.state.started >= job.o.minutes * 60000) throw Error('budget')
      job.cancel = false
      job.log('recovered')
      return launch(job, desk)
    }
    case 'backups':
    case 'backup':
    case 'restore': {
      const s = session(q.b)
      if (s.cwd !== q.b.cwd) throw Error('changed')
      const key =
        s.host + '|' + (s.host ? path.posix.normalize(s.cwd) : path.resolve(s.cwd).toLowerCase())
      if (q.op === 'restore') {
        if (occupied(s, s)) throw Error('occupied')
        restoring.add(key)
      }
      try {
        return await call(s.host, { op: q.op, folder: s.cwd, id: q.id, before: q.before })
      } finally {
        if (q.op === 'restore') restoring.delete(key)
      }
    }
    case 'suggest': {
      const pair = [q.a, q.b].map(x => {
        const s = session(x)
        if (!discovered.has(ref(s)) || s.cwd !== x.cwd) throw Error('changed')
        return s
      })
      if (pair[0].host === pair[1].host)
        return call(pair[0].host, { op: 'suggest', sessions: pair })
      return Promise.all(pair.map(async s => {
        try { return (await call(s.host, { op: 'suggest', sessions: [s] }))[0] }
        catch { return null }
      }))
    }
    case 'models':
    case 'lastRequest': {
      const s = session(q.session)
      if (s.cwd !== q.session.cwd || !discovered.has(ref(s))) throw Error('changed')
      if (q.op === 'models' && s.engine === 'agy' && !q.proxy) {
        const early = earlyModels.get(s.host)
        if (q.force) earlyModels.delete(s.host)
        else if (early && early.until > Date.now()) {
          const data = await early.ready
          if (data?.store === (s.store || 'antigravity-cli') && data.ids?.length) return data
        }
      }
      return call(s.host, { op: q.op, session: s, proxy: q.proxy === true })
    }
    case 'docs': {
      let s = session(q.b)
      return call(s.host, { op: 'docs', folder: s.cwd })
    }
    case 'start': {
      if (job?.state.running) throw Error('busy')
      const a = { ...session(q.a) },
        b = { ...session(q.b) }
      for (const [s, id] of [[a,q.modelA],[b,q.modelB]]) {
        if (!id) continue
        if (typeof id !== 'string' || !/^[a-zA-Z0-9][a-zA-Z0-9_.:/-]{0,119}$/.test(id)) throw Error('badModel')
        if (s.engine === 'codex' && (await call(s.host,{op:'models',session:s})).locked) throw Error('modelLocked')
        s.override = id
      }
      if (jobs.get(desk) !== job || job?.state.running) throw Error('busy')
      if (a.cwd !== q.a.cwd || b.cwd !== q.b.cwd) throw Error('changed')
      if (ref(a) === ref(b)) throw Error('same')
      if (job?.state.recoverable || occupied(a, b)) throw Error('occupied')
      if (
        !Number.isInteger(q.minutes ?? 0) ||
        (q.minutes ?? 0) < 0 ||
        q.minutes > 10080 ||
        !Number.isInteger(q.stall ?? 3) ||
        (q.stall ?? 3) < 1 ||
        q.stall > 10 ||
        typeof (q.goal ?? '') !== 'string' ||
        q.goal?.length > 1000
      )
        throw Error('invalid')
      const plugin = a.engine === 'agy' && ['antigravity', 'antigravity-ide'].includes(a.store)
      if (q.start === 'previous' && !plugin) throw Error('invalid')
      if (
        !Number.isInteger(q.limit) ||
        q.limit < 1 ||
        q.limit > 50 ||
        !['auto', 'wait', 'worker', 'reviewer', 'previous'].includes(q.start) ||
        !['mentor', 'review', 'discuss', 'custom'].includes(q.mode)
      )
        throw Error('invalid')
      if (q.start === 'wait' && b.status !== 'busy' && b.status !== 'idle') throw Error('unknown')
      fs.mkdirSync(settings, { recursive: true })
      const brief = (s) => ({ id: s.id, host: s.host, engine: s.engine, kind: s.kind, cwd: s.cwd })
      atomic(prefs, {
        a: brief(a),
        b: brief(b),
        lang: q.lang,
        mode: q.mode,
        limit: q.limit,
        minutes: q.minutes,
        stall: q.stall,
        communication: q.communication,
        documents: q.documents,
      })
      job = book.attach(new Job({ ...q, a, b, plugin }))
      jobs.set(desk, job)
      job.state.attached = { A: a, B: b }
      return launch(job, desk)
    }
    case 'status':
      return job ? status() : { phase: 'ready', logs: [], round: 0, desks: overview() }
    case 'pause':
      if (job?.state.running && !job.cancel) {
        job.state.paused = !job.state.paused
        job.log(job.state.paused ? 'paused' : 'resumed')
        job.checkpoint()
      }
      return job?.state
    case 'stop':
      if (job?.state.running) job.stop()
      return job?.state
    default:
      throw Error('unknown')
  }
}
if (process.env.RELAY_UNIT_ONLY === '1') {
  module.exports = { api }
  return
}
const server = http.createServer(async (req, res) => {
  const send = (status, body, type = 'application/json') => {
    res.writeHead(status, {
      'Content-Type': type + '; charset=utf-8',
      'Cache-Control': 'no-store',
      'Content-Security-Policy':
        "default-src 'self'; frame-ancestors 'none'; base-uri 'none'; object-src 'none'",
      'X-Content-Type-Options': 'nosniff',
    })
    res.end(body)
  }
  if (req.headers.host !== origin.slice(7)) return send(403, '{}')
  const types = {
    '/': 'text/html',
    '/style.css': 'text/css',
    '/ui.js': 'text/javascript',
    '/cats.js': 'text/javascript',
    '/cat.ico': 'image/x-icon',
  }
  if (req.method === 'GET' && Object.hasOwn(types, req.url))
    return send(
      200,
      fs.readFileSync(path.join(__dirname, 'ui', req.url === '/' ? 'index.html' : req.url)),
      types[req.url],
    )
  if (
    req.url !== '/api' ||
    req.method !== 'POST' ||
    req.headers.origin !== origin ||
    req.headers.authorization !== token
  )
    return send(403, '{}')
  try {
    let body = ''
    req.setEncoding('utf8')
    for await (const part of req) {
      body += part
      if (body.length > 60000) throw Error('limit')
    }
    send(200, JSON.stringify({ data: await api(JSON.parse(body)) }))
  } catch (e) {
    send(400, JSON.stringify({ error: e.message }))
  }
})
if (process.env.RELAY_WINDOW) {
  process.stdin.setEncoding('utf8')
  process.stdin.on('data', (s) => {
    if (s.trim() === 'quit') {
      if (isLive()) console.log('NOTICE 0 running zh')
      else process.exit()
    }
  })
  process.stdin.on('end', () => {
    if (!isLive()) process.exit()
  })
}
server.listen(0, '127.0.0.1', () => {
  origin = 'http://127.0.0.1:' + server.address().port
  const url = origin + '/#' + token
  if (process.argv.includes('--test')) return console.log(url)
  const edge = [process.env['ProgramFiles(x86)'], process.env.ProgramFiles, process.env.LOCALAPPDATA]
    .filter(Boolean)
    .map((d) => path.join(d, 'Microsoft/Edge/Application/msedge.exe'))
    .find((f) => fs.existsSync(f))
  if (process.env.RELAY_WINDOW) return console.log(url)
  if (process.platform !== 'win32') {
    if (process.env.RELAY_NO_OPEN === '1') return console.log(url)
    const open = spawn(process.platform === 'darwin' ? 'open' : 'xdg-open', [url], { stdio: 'ignore' })
    open.on('error', () => console.log(url))
    open.on('exit', (code) => {
      if (code) console.log(url)
    })
    return
  }
  if (edge)
    spawn(edge, ['--app=' + url, '--window-size=1220,870'], {
      detached: true,
      stdio: 'ignore',
      windowsHide: false,
    }).unref()
  else spawn('rundll32.exe', ['url.dll,FileProtocolHandler', url], { windowsHide: true })
})
setInterval(() => {
  if (Date.now() - seen > 180000 && !isLive() && !process.env.RELAY_WINDOW) process.exit()
}, 15000).unref()
