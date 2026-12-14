// Explicit release source. Never load executable code from an update response.
const version = '2.4.0-beta.10'
function newer(candidate) {
  const parse = (s) =>
    /^v?(\d+)\.(\d+)\.(\d+)(?:-beta\.(\d+))?$/
      .exec(s)
      ?.slice(1)
      .map((x) => (x === undefined ? Infinity : Number(x)))
  const a = parse(candidate),
    b = parse(version)
  if (!a) return false
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] > b[i]
  return false
}
async function latest(repo, request = fetch) {
  if (typeof repo !== 'string' || !/^[-\w]+\/[-\w][-\w.]*$/.test(repo) || repo.length > 150)
    throw Error('updateSource')
  let releases
  try {
    const res = await request('https://api.github.com/repos/' + repo + '/releases?per_page=20', {
      signal: AbortSignal.timeout(8000),
      redirect: 'error',
    })
    if (!res.ok) throw Error()
    releases = await res.json()
    if (!Array.isArray(releases)) throw Error()
  } catch {
    throw Error('updateFailed')
  }
  const found = releases.find((r) => !r.draft && typeof r.tag_name === 'string' && newer(r.tag_name))
  return found
    ? { tag: found.tag_name, url: 'https://github.com/' + repo + '/releases/tag/' + found.tag_name }
    : null
}
module.exports = { latest, newer, version }
