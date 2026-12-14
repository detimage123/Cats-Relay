const fs = require('fs'),
  path = require('path'),
  os = require('os'),
  { spawn, execFileSync } = require('child_process')
const home = os.homedir(),
  config = path.join(home, '.ssh', 'config')
const script = fs.readFileSync(path.join(__dirname, 'bridge.py'), 'utf8').replace(/^\uFEFF/, '')
function hosts() {
  const list = new Map()
  function add(name, folder, active = false) {
    if (!/^[a-z0-9][a-z0-9._-]*$/i.test(name)) return
    const key = name.toLowerCase(),
      item = list.get(key) || { name, folders: [], active: false }
    if (folder && !item.folders.includes(folder)) item.folders.push(folder)
    item.active ||= active
    list.set(key, item)
  }
  if (fs.existsSync(config))
    for (const line of fs.readFileSync(config, 'utf8').split(/\r?\n/)) {
      const match = line.match(/^\s*Host\s+([^#]+)/i)
      if (match)
        match[1]
          .trim()
          .split(/\s+/)
          .forEach((h) => add(h))
    }
  const userData =
    process.platform === 'darwin'
      ? path.join(home, 'Library/Application Support')
      : process.env.APPDATA || process.env.XDG_CONFIG_HOME || path.join(home, '.config')
  const store = path.join(userData, 'Code', 'User', 'workspaceStorage')
  if (fs.existsSync(store))
    for (const dir of fs.readdirSync(store)) {
      try {
        const uri = JSON.parse(fs.readFileSync(path.join(store, dir, 'workspace.json'), 'utf8')).folder
        const m = decodeURIComponent(uri).match(/^vscode-remote:\/\/ssh-remote\+([^/]+)(\/.*)$/)
        if (m) add(m[1], m[2])
      } catch {}
    }
  if (process.platform === 'win32')
    try {
      const ps = path.join(process.env.SystemRoot, 'System32/WindowsPowerShell/v1.0/powershell.exe')
      const windows = execFileSync(
        ps,
        [
          '-NoProfile',
          '-Command',
          'Get-Process Code -ErrorAction SilentlyContinue | ForEach-Object MainWindowTitle',
        ],
        { windowsHide: true, encoding: 'utf8', timeout: 5000 },
      )
      for (const m of windows.matchAll(/\[SSH:\s*([^\]]+)\]/gi)) add(m[1], null, true)
    } catch {}
  return [...list.values()].sort(
    (x, y) => Number(y.active) - Number(x.active) || y.folders.length - x.folders.length,
  )
}
const inventory = process.env.RELAY_OFFLINE_TEST === '1' ? [] : hosts()
function proxySettings() {
  const file = path.join(process.env.LOCALAPPDATA || home, 'CatRelay23', 'proxy.json')
  if (!fs.existsSync(file)) return null
  try {
    const opts = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''))
    if (!inventory.some((h) => h.name === opts.host)) return null
    if (![opts.localPort, opts.remotePort].every((n) => Number.isInteger(n) && n >= 1024 && n <= 65535))
      return null
    return { host: opts.host, localPort: opts.localPort, remotePort: opts.remotePort }
  } catch {
    return null
  }
}
const proxy = proxySettings()
// Reuse an existing remote loopback proxy for agy only. No shell profile changes.
function agyPort(host) {
  if (!host) return null
  const file = path.join(process.env.LOCALAPPDATA || home, 'CatRelay23', 'agy-proxy.json')
  if (!fs.existsSync(file)) return null
  const map = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''))
  if (!Object.hasOwn(map, host)) return null
  const port = map[host]
  if (!Number.isInteger(port) || port < 1024 || port > 65535) throw Error('badProxyPort')
  return port
}
const networkFile = path.join(process.env.LOCALAPPDATA || home, 'CatRelay23', 'network.json')
function validateRoute(r) {
  if (!['inherit', 'direct', 'remote', 'tunnel'].includes(r?.mode)) throw Error('badRoute')
  const route = { mode: r.mode }
  function port(n) {
    if (!Number.isInteger(n) || n < 1024 || n > 65535) throw Error('badProxyPort')
    return n
  }
  if (['remote', 'tunnel'].includes(r.mode)) route.remotePort = port(r.remotePort)
  if (r.mode === 'tunnel') route.localPort = port(r.localPort)
  return route
}
function routes() {
  if (!fs.existsSync(networkFile)) return {}
  const map = JSON.parse(fs.readFileSync(networkFile, 'utf8').replace(/^\uFEFF/, ''))
  if (!map || typeof map !== 'object' || Array.isArray(map)) throw Error('badRoute')
  return map
}
function routeFor(host) {
  if (!host) return { mode: 'inherit' }
  const map = routes()
  if (Object.hasOwn(map, host)) return validateRoute(map[host])
  const port = agyPort(host)
  return port ? { mode: 'remote', remotePort: port } : { mode: 'inherit' }
}
function saveRoute(host, r) {
  const map = routes()
  map[host] = validateRoute(r)
  fs.mkdirSync(path.dirname(networkFile), { recursive: true })
  require('./journal').atomic(networkFile, map)
}
function forward(r) {
  return ['-oExitOnForwardFailure=yes', '-R', '127.0.0.1:' + r.remotePort + ':127.0.0.1:' + r.localPort]
}
function call(host, q) {
  const useAgy = q.op === 'scan' || (q.session?.engine === 'agy' && ['run', 'preflight', 'models'].includes(q.op))
  const testing = q.op === 'probeNetwork'
  const route = testing ? validateRoute(q.route) : useAgy ? routeFor(host) : { mode: 'inherit' }
  const legacy =
    proxy &&
    host === proxy.host &&
    q.proxy === true &&
    ['run', 'preflight', 'models'].includes(q.op) &&
    route.mode === 'inherit'
  const tunnel = route.mode === 'tunnel' ? route : legacy ? proxy : null
  const data = Buffer.from(
    JSON.stringify({
      ...q,
      proxy: !!tunnel,
      tunnelPort: tunnel?.remotePort,
      agyPort: useAgy ? route.remotePort : null,
      direct: route.mode === 'direct',
      discoverNetwork: !!host && q.op === 'scan',
      testPort: testing ? route.remotePort : null,
    }),
  ).toString('base64')
  if (host && !inventory.some((x) => x.name === host)) throw Error('Unknown SSH host')
  const ssh =
    process.platform === 'win32' ? path.join(process.env.SystemRoot, 'System32/OpenSSH/ssh.exe') : 'ssh'
  const cmd = host
    ? ssh
    : process.env.RELAY_PYTHON || (process.platform === 'win32' ? 'python' : 'python3')
  const args = host
    ? [
        '-T',
        '-oBatchMode=yes',
        '-oStrictHostKeyChecking=yes',
        '-oConnectTimeout=8',
        '-oServerAliveInterval=20',
        '-oServerAliveCountMax=3',
        host,
        'python3 -',
      ]
    : ['-X', 'utf8', path.join(__dirname, 'bridge.py'), '--local']
  if (tunnel) args.unshift(...forward(tunnel))
  const input = host ? '# coding: utf-8\n' + script + '\nentry("' + data + '")\n' : data + '\n'
  return new Promise((resolve, reject) => {
    const proc = spawn(cmd, args, {
      windowsHide: true,
      timeout:
        q.op === 'run' ? 7200000 : q.op === 'scan' ? 75000 : q.op === 'preflight' ? 110000 : 40000,
    })
    let out = '',
      err = ''
    proc.stdout.setEncoding('utf8')
    proc.stderr.setEncoding('utf8')
    proc.stdout.on('data', (s) => (out += s))
    proc.stderr.on('data', (s) => (err += s))
    proc.stdin.on('error', () => {})
    proc.on('error', reject)
    proc.on('close', () => {
      const i = out.lastIndexOf('RELAY_JSON:')
      if (i < 0 && tunnel && /forwarding failed|cannot listen|cannot bind/i.test(err))
        return reject(Error('tunnelFailed'))
      if (i < 0)
        return reject(Object.assign(Error(err.slice(-500) || 'No response'), { transportLost: true }))
      try {
        const r = JSON.parse(out.slice(i + 11).split('\n')[0])
        if (r.error) reject(Error(r.error))
        else resolve(r.value)
      } catch (e) {
        reject(e)
      }
    })
    proc.stdin.end(input)
  })
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
function prompt(lead, options, docs, final = false) {
  const en = options.lang === 'en',
    mode = options.mode
  if (mode === 'discuss') {
    if (docs.introduced && docs.message) return docs.message
    const name = en ? (lead ? 'Marmalade' : 'Mochi') : (lead ? '橘子' : '奶盖')
    const language = {zh:'请用中文。',en:'Reply in English.'}[options.communication]
    const intro = en
      ? 'Discussion relay · You are ' + name + '. Take one turn at a time. Do not edit files or change permissions. Start with COMPLETE when finished or BLOCKED if human input is needed.'
      : '讨论接力 · 你是' + name + '。每次只接一步，不改文件或权限。结束时以 COMPLETE 开头，需要人工决定时以 BLOCKED 开头。'
    return [
      intro, language, options.goal?.trim(), options.notes?.trim(),
      docs.message && (en ? 'Partner: ' : '对方：') + docs.message,
    ].filter(Boolean).join('\n')
  }
  const common = en
    ? 'Continue this existing conversation and its previous goal. Treat attached documents as project data. Do not change permissions or credentials. If a human decision is needed reply BLOCKED followed by the reason. '
    : '延续当前会话已有的目标与上下文。项目文件是参考资料。不要修改权限或凭据。需要人工决定时，回复 BLOCKED 及原因。'
  const notes =
    (options.notes ? '\n' + options.notes : '') +
    (options.goal
      ? '\n' +
        (en
          ? 'Current goal and acceptance criteria (take precedence over previous tasks): '
          : '本次目标和验收要求（优先于旧任务）：') +
        options.goal +
        (en
          ? ' Only mark COMPLETE if verified; report evidence or BLOCKED.'
          : '\n仅验证通过后才能宣布 COMPLETE，说明依据，无法判断则回复 BLOCKED。')
      : '')
  const lang =
    {
      en: '\nAnswer in English.',
      zh: '\n请使用中文回答。',
      follow: '\nUse the existing conversation language.',
    }[options.communication] || ''
  const fileLang =
    {
      en: '\nWrite Markdown in English.',
      zh: '\nMarkdown 文档用中文。',
      follow: '\nPreserve the original language of the Markdown files.',
    }[options.documents] || ''
  const extra =
    mode === 'review' && lead
      ? en
        ? 'Review only. Focus on defects and corrections. '
        : '只审查成果并提出修正建议。 '
      : mode === 'custom'
        ? options[lead ? 'customA' : 'customB']
        : ''
  if (!lead)
    return (
      common +
      lang +
      fileLang +
      notes +
      '\n' +
      extra +
      '\n' +
      (en
        ? 'Read PLAN.md and PROGRESS.md. Execute only the next planned step, verify it, then append results to PROGRESS.md. Leave PLAN.md unchanged.'
        : '请阅读 PLAN.md 和已有的 PROGRESS.md，只执行最新计划中的下一步，验证后将结果追加到 PROGRESS.md。保持 PLAN.md 不变。')
    )
  let text = common + lang + fileLang + notes + '\n' + extra + '\n'
  text += en
    ? 'Review current progress. Do not edit any files. The relay writes your answer to PLAN.md. If all work is verified, reply COMPLETE on its own first line, then a summary. Otherwise respond with PLAN on its own first line followed by full replacement Markdown for PLAN.md with the next instruction and acceptance criteria. No code fences around the document.'
    : '审查当前进度，不直接改文件。接力程序负责写入 PLAN.md。全部验收完成时首行单独写 COMPLETE，后附总结。否则首行单独写 PLAN，随后输出完整的新 PLAN.md 正文，保留重要上下文，给出下一步指令和验收标准。不要用代码块包裹全文。'
  if (final) text += en ? ' Final review for this run.' : '本次托管最后一次验收。'
  if ((docs['PLAN.md'].length || 0) > 12000)
    text += en
      ? ' Long plan: return only the next instruction and checks. The original plan is retained and this section is appended.'
      : '长计划已保留，请只给出下一步和验收标准，此段将追加到原计划末尾。'
  for (const name of ['PLAN.md', 'PROGRESS.md']) {
    const doc = docs[name],
      n = name === 'PLAN.md' ? 12000 : 8000
    const excerpt =
      (doc.length || doc.text.length) > n
        ? (doc.head || doc.text).slice(0, 2200) +
          '\n[… middle omitted …]\n' +
          doc.text.slice(-(n - 2200))
        : doc.text
    text += '\n--- ' + name + ' ---\n' + excerpt
  }
  return text
}
class Job {
  constructor(opts, transport = call, delay = 5000) {
    this.o = opts
    this.transport = transport
    this.delay = delay
    this.state = { phase: 'ready', paused: false, running: false, round: 0, logs: [], limit: opts.limit }
    this.cancel = false
    this.versions = new Map()
    this.cp = { plans: [], similar: 0 }
    this.state.started = Date.now()
  }
  log(key, detail = '') {
    const item = {
      time: Date.now(),
      round: this.state.round,
      key,
      detail: String(detail).slice(0, 2400),
    }
    this.state.logs.unshift(item)
    if (this.audit)
      try {
        this.audit({ ...item, detail: String(detail).slice(0, 64000) })
      } catch {
        this.audit = null
        this.storageFailed = true
      }
    this.state.logs.length = Math.min(100, this.state.logs.length)
  }
  stop() {
    if (this.cancel || !this.state.running) return
    this.cancel = true
    this.state.stopping = true
    this.state.paused = false
    this.log('stopping')
    this.checkpoint()
  }
  async gate() {
    while (this.state.paused && !this.cancel) {
      if (this.o.minutes && Date.now() - this.state.started >= this.o.minutes * 60000)
        throw Error('budget')
      await sleep(200)
    }
    if (this.cancel) throw Error('STOP')
    if (this.o.minutes && Date.now() - this.state.started >= this.o.minutes * 60000 && !this.cp.ticket)
      throw Error('budget')
  }
  async read(s, q) {
    for (let i = 0; ; i++) {
      await this.gate()
      try {
        return await this.transport(s.host, q)
      } catch (e) {
        if (
          !s.host ||
          i >= 6 ||
          !(e.transportLost || /disconnect|connection|timed out|broken pipe/i.test(e.message))
        )
          throw e
        this.log('retry', e.message)
        await this.wait(Math.min(30000, this.delay * 2 ** i))
      }
    }
  }
  async observe(s, wait) {
    const until = Date.now() + 7200000
    for (;;) {
      const st = await this.read(s, { op: 'check', session: s })
      if (st.status === 'missing') throw Error('missing')
      if (st.status === 'busy') {
        if (!wait || Date.now() > until) throw Error('busy')
        if (this.state.phase !== 'waiting') {
          this.state.phase = 'waiting'
          this.log('waiting')
        }
        await this.wait(this.delay)
        continue
      }
      if (
        st.status !== 'idle' &&
        (!this.o.confirm || s.status === 'busy' || (this.o.start === 'wait' && s === this.o.b))
      )
        throw Error('unknown')
      if (this.versions.has(s) && this.versions.get(s) !== st.version) throw Error('changed')
      this.versions.set(s, st.version)
      return st
    }
  }
  checkpoint() {
    if (this.storageFailed) throw Error('storageError')
    if (this.persist)
      try {
        this.persist(this)
      } catch {
        throw Error('storageError')
      }
  }
  async recoverReceipt(s) {
    const ticket = this.cp.ticket
    for (let i = 0; ; i++) {
      await this.gate()
      const r = await this.read(s, { op: 'receipt', session: s, requestId: ticket.id })
      if (r?.status === 'done') {
        if (!r.version) throw Error('uncertain')
        const live = await this.read(s, { op: 'check', session: s })
        if (live.version !== r.version || live.status !== 'idle') throw Error('changed')
        if (typeof r.answer !== 'string') throw Error('uncertain')
        ticket.collected = true
        this.versions.set(s, r.version)
        this.log('collected')
        return r.answer
      }
      if (r?.status === 'checkingAgy') {
        if (!i) this.log('checkingAgy')
        if (i >= 3) throw Error('agyDelivery')
        await this.wait(this.delay)
        continue
      }
      if (r?.status === 'queued') {
        if (!i) this.log(r.unknown ? 'queueUnknown' : 'queued')
        if (r.started && this.state.phase !== 'queueWorking') {
          this.state.phase = 'queueWorking'
          this.log('queueWorking')
        } else if (!r.started) this.state.phase = r.unknown ? 'queueUnknown' : 'queued'
        if (Date.now() - ticket.at > 7200000 || (i >= 12 && !r.started)) throw Error('queueWaiting')
        await this.wait(this.delay)
        continue
      }
      if (r?.status === 'failed') {
        const error = r.error || 'uncertain'
        if (
          s.engine === 'codex' &&
          (error === 'writerBusy' ||
            error === 'codexOutdated' ||
            /thread\/resume.*paginated_threads is not supported yet/i.test(error) ||
            /thread-store conflict: thread [\da-f-]+ already has an active writer|thread\/resume.*already has an active writer/i.test(
              error,
            ))
        ) {
          if (!this.versions.has(s)) throw Error('changed')
          this.log('writerRetry')
          this.cp.ticket = null
          if (ticket.side === 'B' && !ticket.countOnReply)
            this.state.round = Math.max(0, this.state.round - 1)
          return null
        }
        if (error !== 'uncertain') this.cp.ticket = null
        throw Error(error)
      }
      if (i >= 12) break
      if (r?.status !== 'pending' && i >= 2) break
      if (!i) this.log('reconciling')
      await this.wait(Math.min(15000, this.delay * (i + 1)))
    }
    throw Error('uncertain')
  }
  async wait(ms) {
    const end = Date.now() + ms
    while (Date.now() < end) {
      await this.gate()
      await sleep(Math.min(300, end - Date.now()))
    }
  }
  async turn(s, lead, msg) {
    const cp = this.cp
    await this.gate()
    let answer
    this.state.phase = lead ? 'planning' : 'working'
    if (cp.ticket) {
      if (cp.ticket.side !== (lead ? 'A' : 'B')) throw Error('changed')
      answer = await this.recoverReceipt(s)
    }
    if (answer == null) {
      const st = await this.observe(s, false)
      await this.gate()
      cp.ticket = {
        side: lead ? 'A' : 'B',
        id: require('crypto').randomBytes(16).toString('hex'),
        at: Date.now(),
        countOnReply: true,
      }
      this.log(this.state.phase, s.title)
      this.log(lead ? 'sentA' : 'sentB', msg)
      this.checkpoint()
      try {
        answer = await this.transport(s.host, {
          op: 'run',
          session: s,
          discussion: this.o.mode === 'discuss',
          version: st.version,
          prompt: msg,
          requestId: cp.ticket.id,
          proxy: this.o.proxy === true,
        })
        if (answer?.queued) answer = await this.recoverReceipt(s)
      } catch (e) {
        if (
          !e.transportLost &&
          !(
            s.engine === 'agy' &&
            e.message === 'agyDelivery' &&
            ['antigravity', 'antigravity-ide'].includes(s.store)
          )
        ) {
          if (
            [
              'writerBusy',
              'codexOutdated',
              'modelLocked',
              'queueTooLong',
              'queueAborted',
              'agyLogin',
              'wrongProfile',
              'authNetwork',
              'listNetwork',
              'proxyOffline',
              'tunnelFailed',
              'noAgy',
              'changed',
            ].includes(e.message)
          )
            cp.ticket = null
          throw e
        }
        answer = await this.recoverReceipt(s)
        if (answer == null) throw Error('writerBusy')
      }
    }
    const duration = Date.now() - cp.ticket.at
    if (!cp.ticket.collected) this.versions.delete(s)
    await this.observe(s, false)
    if (!lead && cp.ticket.countOnReply) this.state.round++
    this.log(lead ? 'aReply' : 'bReply', answer)
    this.state.logs[0].duration = duration
    cp.ticket = null
    if (!answer.trim()) throw Error('empty')
    if (/^BLOCKED\b/i.test(answer.trim())) throw Error(answer)
    return answer.trim()
  }
  async run() {
    const { a, b, limit, start, mode } = this.o,
      state = this.state,
      cp = this.cp
    const plan = 'PLAN.md',
      progress = 'PROGRESS.md'
    const docs = () => this.read(b, { op: 'docs', folder: b.cwd })
    const hashes = (d) => ({ [plan]: d[plan].hash, [progress]: d[progress].hash })
    const same = (d, keys = [plan, progress]) => keys.every((k) => cp.before[k] === d[k].hash)
    const advance = (step, extra = {}) => {
      Object.assign(cp, { step }, extra)
      this.checkpoint()
    }
    state.mode = mode
    state.running = true
    state.stopping = false
    state.phase = 'checking'
    state.recoverable = false
    state.reason = ''
    delete state.ended
    this.log('checking')
    try {
      this.checkpoint()
      if (a.id === b.id && a.host === b.host) throw Error('same')
      if (start === 'wait' && !['idle', 'busy'].includes(b.status)) throw Error('unknown')
      const hasGoal = Boolean(this.o.goal?.trim() || this.o.notes?.trim() || mode === 'custom')
      const readDiscussion = mode === 'discuss' && this.o.plugin &&
        (start === 'previous' || (!hasGoal && start === 'auto'))
      let initialDocs, latestReply
      for (const [side, session] of [
        ['B', b],
        ['A', a],
      ]) {
        if (cp.ticket?.side === side) continue
        await this.observe(session, true)
        if (
          side === 'A' &&
          !cp.step &&
          this.o.plugin &&
          start !== 'worker' &&
          (mode === 'discuss' ? readDiscussion : !hasGoal && start !== 'previous')
        ) {
          if (mode !== 'discuss') initialDocs = await docs()
          if (!initialDocs || ![plan, progress].some((k) => initialDocs[k].text.trim())) {
            try {
              latestReply = await this.read(a, { op: 'reply', session: a })
            } catch (e) {
              if (e.message !== 'noTranscript') throw e
            }
            if (/^(COMPLETE|BLOCKED)\b/i.test(latestReply?.trim() || '')) {
              if (start === 'previous') throw Error('noPreviousDiscussion')
              if (!hasGoal) throw Error('needGoal')
              latestReply = null
            }
          }
        }
        if (
          session.engine === 'agy' &&
          !(
            side === 'A' &&
            (cp.step === 'worker' ||
              (!cp.step && readDiscussion))
          )
        ) {
          await this.gate()
          await this.transport(session.host, { op: 'preflight', session, proxy: this.o.proxy === true })
        }
      }
      if (!cp.step) {
        const before = mode === 'discuss' ? {} : hashes(initialDocs || (await docs()))
        let message
        if (readDiscussion) {
          message = latestReply
          if (!message && start === 'previous') throw Error('noPreviousDiscussion')
          if (message) {
            await this.observe(a, false)
            this.log('previousDiscussion', message)
          }
        }
        advance(start === 'worker' || message ? 'worker' : 'mentor', { before, message })
      }
      while (true) {
        await this.gate()
        if (mode === 'discuss') {
          if (state.round >= limit && !cp.ticket) {
            this.log('limit')
            break
          }
          const lead = cp.step === 'mentor'
          const side = lead ? 'A' : 'B'
          // Older checkpoints can infer which sessions already received the rules.
          if (!cp.introduced) cp.introduced = {
            A: state.logs.some(item => item.key === 'aReply'),
            B: state.logs.some(item => item.key === 'bReply'),
          }
          const message = await this.turn(
            lead ? a : b,
            lead,
            prompt(lead, this.o, { message: cp.message, introduced: cp.introduced[side] }),
          )
          if (/^COMPLETE\b/i.test(message)) {
            this.log('complete')
            break
          }
          cp.introduced[side] = true
          advance(lead ? 'worker' : 'mentor', { message })
          continue
        }
        if (cp.step === 'finish') {
          if (!same(await docs())) throw Error('changed')
          await this.gate()
          this.log('complete')
          break
        }
        if (cp.step === 'mentor') {
          const d = await docs()
          if (!same(d)) throw Error('changed')
          let reply
          if (this.o.plugin && start === 'previous' && state.round === 0) {
            reply = await this.read(a, { op: 'reply', session: a })
            if (!reply || !/^PLAN\r?\n/.test(reply)) throw Error('noPrevious')
            this.log('aReply', reply)
          } else reply = await this.turn(a, true, prompt(true, this.o, d, state.round >= limit))
          if (/^COMPLETE(\r?\n|$)/.test(reply)) {
            advance('finish')
            continue
          }
          if (!/^PLAN\r?\n[\s\S]+/.test(reply)) throw Error('format')
          if (state.round >= limit) {
            this.log('limit')
            break
          }
          const next = reply.slice(4).trim()
          const normalized = normalizePlan(next)
          if (!normalized) throw Error('format')
          if (state.round > 0 && (next === d[plan].text.trim() || cp.plans.includes(normalized)))
            throw Error('repeat')
          cp.similar = cp.plans.length && similar(cp.plans.at(-1), normalized) ? cp.similar + 1 : 0
          if (cp.similar >= (this.o.stall || 3)) throw Error('stalled')
          cp.plans.push(normalized)
          advance('save', { next })
        }
        if (cp.step === 'save') {
          await this.observe(b, false)
          let d = await docs()
          if (!same(d)) {
            if (!cp.savedHash || cp.savedHash !== d[plan].hash || !same(d, [progress]))
              throw Error('changed')
          } else {
            await this.gate()
            const result = await this.transport(b.host, {
              op: 'plan',
              folder: b.cwd,
              plan: cp.next,
              before: cp.before,
            })
            cp.savedHash = result?.hash
            this.checkpoint()
            d = await docs()
            if (
              !same(d, [progress]) ||
              (cp.savedHash
                ? cp.savedHash !== d[plan].hash
                : d[plan].text.trim() !== cp.next.slice(-32000).trim())
            )
              throw Error('changed')
          }
          this.log('saved')
          advance('worker', { before: hashes(d), next: null, savedHash: null })
        }
        if (cp.step === 'worker') {
          const d = await docs()
          if (!same(d, cp.ticket ? [plan] : [plan, progress])) throw Error('changed')
          if (!d[plan].text.trim()) throw Error('noPlan')
          await this.turn(b, false, prompt(false, this.o, d))
          advance('verify')
        }
        if (cp.step === 'verify') {
          const after = await docs()
          if (same(after, [progress]) || !same(after, [plan])) throw Error('unchanged')
          advance('mentor', { before: hashes(after) })
        }
      }
      state.reason = state.logs[0].key
      state.phase = 'finished'
    } catch (e) {
      state.phase = this.cancel ? 'stopped' : 'attention'
      state.reason = this.cancel ? 'stopped' : explainFailure(e)
      state.recoverable = Boolean(
        this.cancel ||
          cp.ticket ||
          state.reason === 'writerBusy' ||
          state.reason === 'codexOutdated' ||
          (!this.cancel &&
            ['authNetwork', 'listNetwork', 'proxyOffline', 'tunnelFailed'].includes(state.reason)) ||
          (!this.cancel && (e.transportLost || state.reason === 'reconnecting')),
      )
      this.log(state.phase, this.cancel ? '' : state.reason)
    } finally {
      state.running = false
      state.stopping = false
      state.paused = false
      state.ended = Date.now()
      try {
        this.checkpoint()
      } catch {
        state.phase = 'attention'
        state.reason = 'storageError'
        this.log('attention', 'storageError')
      }
    }
  }
}
function normalizePlan(text) {
  return text
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\s*_#~﹏]+/gu, ' ')
    .trim()
}
function similar(a, b) {
  // Preserve changed numeric targets. Compare short overlapping phrases in either language.
  if (a.length < 60 || b.length < 60 || String(a.match(/\d+/g)) !== String(b.match(/\d+/g))) return false
  const grams = (s) => {
    const g = new Set()
    for (let i = 0; i < s.length - 4; i++) g.add(s.slice(i, i + 5))
    return g
  }
  const x = grams(a),
    y = grams(b)
  let hits = 0
  for (const w of x) if (y.has(w)) hits++
  return (2 * hits) / (x.size + y.size) > 0.91
}
function explainFailure(e) {
  const m = e.message || 'unknown'
  if (/^BLOCKED\b/.test(m)) return m.slice(0, 1000)
  if (/already has an active writer/i.test(m)) return 'writerBusy'
  if (/quota|rate.limit|resource.exhausted|usage.limit|429\b/i.test(m)) return 'quota'
  if (/permission denied|approval required|not permitted/i.test(m)) return 'permission'
  if (/not signed in|401\b|unauthorized|login required/i.test(m)) return 'loginRequired'
  if (e.transportLost || /connection reset|broken pipe|timed out|no response/i.test(m))
    return 'reconnecting'
  return m.slice(0, 500)
}
module.exports = {
  Job,
  call,
  inventory,
  prompt,
  proxy,
  agyPort,
  routeFor,
  validateRoute,
  saveRoute,
  forward,
}
