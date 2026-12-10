// Client for the two SAP Integration Suite iFlows.
//
// Configuration (cds.requires.hogwartsCPI.credentials, e.g. in .cdsrc-private.json):
//   url           – runtime URL of the Process Integration Runtime (service key "url")
//   tokenurl      – OAuth token URL (service key "tokenurl"); leave empty for basic auth
//   clientid      – service key "clientid"
//   clientsecret  – service key "clientsecret"
//   charactersPath – default /http/hogwarts/characters
//   profilePath    – default /http/hogwarts/profile
const cds = require('@sap/cds')
const LOG = cds.log('hogwarts-cpi')

const TIMEOUT_MS = 120000   // the house filter walks ~55 upstream pages

function config() {
  const c = cds.env.requires?.hogwartsCPI?.credentials || {}
  return {
    url: (c.url || process.env.HOGWARTS_CPI_URL || '').replace(/\/+$/, ''),
    tokenurl: c.tokenurl || process.env.HOGWARTS_CPI_TOKEN_URL || '',
    clientid: c.clientid || process.env.HOGWARTS_CPI_CLIENT_ID || '',
    clientsecret: c.clientsecret || process.env.HOGWARTS_CPI_CLIENT_SECRET || '',
    charactersPath: c.charactersPath || '/http/hogwarts/characters',
    profilePath: c.profilePath || '/http/hogwarts/profile'
  }
}

const isConfigured = () => !!config().url

let token
async function authHeader(cfg) {
  if (!cfg.clientid) return {}
  const basic = 'Basic ' + Buffer.from(`${cfg.clientid}:${cfg.clientsecret}`).toString('base64')
  if (!cfg.tokenurl) return { Authorization: basic }

  if (!token || Date.now() > token.expiresAt) {
    const url = cfg.tokenurl.includes('/oauth/token') ? cfg.tokenurl : cfg.tokenurl.replace(/\/+$/, '') + '/oauth/token'
    const res = await fetch(`${url}?grant_type=client_credentials`, {
      method: 'POST',
      headers: { Authorization: basic, Accept: 'application/json' },
      signal: AbortSignal.timeout(30000)
    })
    if (!res.ok) throw Object.assign(new Error(`Integration Suite token request failed (HTTP ${res.status})`), { status: 502 })
    const body = await res.json()
    token = { value: body.access_token, expiresAt: Date.now() + ((body.expires_in || 3600) - 60) * 1000 }
  }
  return { Authorization: `Bearer ${token.value}` }
}

async function call(path, params, retried = false) {
  const cfg = config()
  const url = new URL(cfg.url + path)
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, String(v))

  const started = Date.now()
  const res = await fetch(url, {
    headers: { Accept: 'application/json', ...(await authHeader(cfg)) },
    signal: AbortSignal.timeout(TIMEOUT_MS)
  })
  LOG.debug(`GET ${url.pathname}${url.search} -> ${res.status} in ${Date.now() - started} ms`)

  if (res.status === 401 && token && !retried) { token = undefined; return call(path, params, true) }
  const text = await res.text()
  let body
  try { body = text ? JSON.parse(text) : {} } catch { body = { error: { message: text.slice(0, 300) } } }
  if (!res.ok) {
    const message = body?.error?.message || `iFlow ${path} returned HTTP ${res.status}`
    const status = res.status === 404 ? 404 : res.status === 400 ? 400 : 502
    throw Object.assign(new Error(message), { status })
  }
  return body
}

// -> { total, skip, top, data: [character] }
const getCharacters = ({ skip, top, search, houses }) =>
  call(config().charactersPath, { skip, top, search, houses: houses?.length ? houses.join(',') : undefined })

// -> { character, books: [book] | null, booksError?, model }
const getProfile = slug => call(config().profilePath, { slug })

module.exports = { isConfigured, getCharacters, getProfile }
