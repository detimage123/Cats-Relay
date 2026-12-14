// The CLI owns authentication. Only relay its Google URL and one response, never persist either.
const { spawn } = require('child_process'),
  path = require('path')
const pending = new Map()
function cancel(desk) {
  const p = pending.get(desk)
  if (p) {
    pending.delete(desk)
    clearTimeout(p.timer)
    p.child.kill()
  }
}
function begin(desk, session, binary, route) {
  if (!binary || session.engine !== 'agy') throw Error('noAgy')
  cancel(desk)
  const args = ['login', '--no-browser']
  if (['antigravity', 'antigravity-ide'].includes(session.store))
    args.unshift('--app_data_dir=' + session.store)
  let exe = binary
  if (session.host) {
    if (!/^\/[A-Za-z0-9_./+-]+\/agy$/.test(binary)) throw Error('loginManual')
    const { validateRoute, forward } = require('./engine')
    const r = validateRoute(route || { mode: 'inherit' })
    const proxy =
      r.mode === 'direct'
        ? 'env -u HTTP_PROXY -u HTTPS_PROXY -u ALL_PROXY -u http_proxy -u https_proxy -u all_proxy '
        : r.remotePort
          ? ['HTTP_PROXY', 'HTTPS_PROXY', 'http_proxy', 'https_proxy']
              .map((k) => k + '=http://127.0.0.1:' + r.remotePort + ' ')
              .join('')
          : ''
    const command = proxy + binary + ' ' + args.join(' ')
    exe =
      process.platform === 'win32'
        ? path.join(process.env.SystemRoot, 'System32/OpenSSH/ssh.exe')
        : 'ssh'
    args.splice(
      0,
      args.length,
      '-T',
      '-oBatchMode=yes',
      '-oStrictHostKeyChecking=yes',
      '-oConnectTimeout=8',
      session.host,
      command,
    )
    if (r.mode === 'tunnel') args.unshift(...forward(r))
  }
  return new Promise((resolve, reject) => {
    const child = spawn(exe, args, { windowsHide: true })
    const p = { child }
    pending.set(desk, p)
    p.timer = setTimeout(() => cancel(desk), 180000)
    p.timer.unref()
    let output = ''
    function collect(data) {
      const text = data.toString('utf8')
      if (/forwarding failed|cannot bind|cannot listen/i.test(text)) p.failure = 'tunnelFailed'
      else if (/timeout|timed out|network error|dial tcp|connection refused|proxyconnect/i.test(text))
        p.failure = 'authNetwork'
      if (p.url) return
      output = (output + data.toString('utf8')).slice(-16000)
      const match = output.match(/https:\/\/accounts\.google\.com\/[^\s\x1b]+(?=[\r\n ])/)
      if (!match) return
      try {
        const url = new URL(match[0])
        if (
          url.origin !== 'https://accounts.google.com' ||
          url.searchParams.get('redirect_uri') !== 'https://antigravity.google/oauth-callback' ||
          !url.searchParams.get('state')
        )
          throw Error()
        p.url = url
        output = ''
        resolve({ url: url.href })
      } catch {
        cancel(desk)
        reject(Error('loginManual'))
      }
    }
    child.stdin.on('error', () => {})
    child.stdout.on('data', collect)
    child.stderr.on('data', collect)
    child.once('error', () => {
      cancel(desk)
      reject(Error('loginManual'))
    })
    child.once('close', (code) => {
      clearTimeout(p.timer)
      if (pending.get(desk) === p) pending.delete(desk)
      if (!p.url) reject(Error(p.failure || 'loginManual'))
      if (p.finish) p.finish(code === 0)
    })
  })
}
function finish(desk, input) {
  const p = pending.get(desk)
  if (!p?.url || p.finish) throw Error('loginManual')
  let url
  try {
    url = new URL(input)
  } catch {
    throw Error('badCallback')
  }
  if (
    url.origin !== 'https://antigravity.google' ||
    url.pathname !== '/oauth-callback' ||
    !url.searchParams.get('code') ||
    url.searchParams.get('state') !== p.url.searchParams.get('state')
  )
    throw Error('badCallback')
  return new Promise((resolve, reject) => {
    p.finish = (ok) => (ok ? resolve(true) : reject(Error(p.failure || 'loginManual')))
    p.child.stdin.end(url.href + '\n')
  })
}
module.exports = { begin, finish, cancel }
