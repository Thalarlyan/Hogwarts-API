const cds = require('@sap/cds')
const cpi = require('./integration-suite')
const direct = require('./hogwarts-api')
const LOG = cds.log('hogwarts')

const LIST_TTL = 5 * 60 * 1000          // list results (house filters are slow: ~55 upstream calls)
const DIRECT_TTL = 5 * 60 * 1000        // full character list in fallback mode

// ---------- helpers ----------

// collects the values for a field from the $filter that Fiori elements sends
// (house eq 'A' or house eq 'B', house in ('A','B'), nested xpr)
function filterValues(where = [], field) {
  const out = []
  for (let i = 0; i < where.length; i++) {
    const t = where[i]
    if (t.xpr) out.push(...filterValues(t.xpr, field))
    if (t.ref?.[0] === field) {
      const v = where[i + 2]
      if (v?.val != null) out.push(v.val)
      else if (v?.list) out.push(...v.list.map(x => x.val))
    }
  }
  return out
}

const toRow = c => ({
  ID: c.slug,
  name: c.name,
  house: c.house ?? null,
  species: c.species ?? null,
  gender: c.gender ?? null,
  born: c.born ?? null,
  bloodStatus: c.blood_status ?? null,
  nationality: c.nationality ?? null,
  patronus: c.patronus ?? null,
  image: c.image ?? null,
  wiki: c.wiki ?? null
})

const toBookRow = (slug, b, position) => ({
  characterID: slug,
  bookID: b.id,
  position,
  title: b.title,
  author: b.author ?? null,
  releaseDate: b.release_date ?? null,
  pages: Number.isInteger(b.pages) ? b.pages : null,
  cover: b.cover ?? null,
  summary: b.summary ?? null,
  wiki: b.wiki ?? null
})

// small time-based cache with in-flight de-duplication
function cached(ttl) {
  const entries = new Map()
  return (key, load) => {
    const hit = entries.get(key)
    if (hit && Date.now() < hit.expiresAt) return hit.value
    const value = load().catch(e => { entries.delete(key); throw e })
    entries.set(key, { value, expiresAt: Date.now() + ttl })
    if (entries.size > 500) entries.delete(entries.keys().next().value)
    return value
  }
}
const listCache = cached(LIST_TTL)
const directCache = cached(DIRECT_TTL)
const profileCache = cached(60 * 1000)  // one iFlow/Gemini call per character, even for parallel requests

// ---------- data access (Integration Suite, or direct fallback) ----------

async function listCharacters({ skip, top, search, houses }) {
  if (cpi.isConfigured()) {
    const key = JSON.stringify([skip, top, search, [...houses].sort()])
    const res = await listCache(key, () => cpi.getCharacters({ skip, top, search, houses }))
    return { total: res.total, data: res.data }
  }
  // fallback: same contract, computed locally from the full character list
  const all = await directCache('all', () => direct.fetchCharacters())
  const q = search?.toLocaleLowerCase()
  const h = houses.map(x => x.toLocaleLowerCase())
  const matching = all
    .filter(c => !q || c.name?.toLocaleLowerCase().includes(q))
    .filter(c => !h.length || h.includes((c.house || '').toLocaleLowerCase()))
  return { total: matching.length, data: matching.slice(skip, skip + top) }
}

// Returns { character, books } for one slug; books come from the SQLite cache when known,
// otherwise the profile iFlow asks Gemini and the result is stored.
async function loadProfile(slug, req) {
  const { CharacterProfiles, CharacterBooks } = cds.entities('hogwarts')
  // own short transactions: the request's transaction would hold SQLite's only connection
  const fromCache = await cds.db.tx(async tx => {
    const stored = await tx.run(SELECT.one.from(CharacterProfiles).where({ slug }))
    if (!stored?.booksCheckedAt) return null
    const books = await tx.run(SELECT.from(CharacterBooks).where({ characterID: slug }).orderBy('position'))
    return { character: JSON.parse(stored.data), books }
  })
  if (fromCache) return fromCache

  const result = await profileCache(slug, () => fetchAndStoreProfile(slug))
  if (result.booksError) {
    req?.warn(`The books for this character could not be determined right now (${result.booksError}). Reload the page later to try again.`)
  }
  return result
}

async function fetchAndStoreProfile(slug) {
  const { CharacterProfiles, CharacterBooks } = cds.entities('hogwarts')
  let profile
  if (cpi.isConfigured()) {
    profile = await cpi.getProfile(slug)
  } else {
    const character = await direct.fetchCharacter(slug)
    profile = { character, books: null, booksError: 'Integration Suite is not configured, so the books could not be determined' }
  }

  const character = profile.character
  const resolved = Array.isArray(profile.books)
  const books = resolved ? profile.books.map((b, i) => toBookRow(slug, b, i + 1)) : []
  await cds.db.tx(async tx => {
    await tx.run(DELETE.from(CharacterBooks).where({ characterID: slug }))
    if (books.length) await tx.run(INSERT.into(CharacterBooks).entries(books))
    await tx.run(UPSERT.into(CharacterProfiles).entries({
      slug,
      data: JSON.stringify(character),
      booksCheckedAt: resolved ? new Date().toISOString() : null,
      model: profile.model ?? null
    }))
  })
  if (!resolved) LOG.warn(`Books for ${slug} not determined: ${profile.booksError}`)
  return { character, books, booksError: resolved ? undefined : profile.booksError }
}

// creates the cache tables if hogwarts.db is new or was created by an older version of the model
async function ensureTables() {
  const db = await cds.connect.to('db')
  try {
    await db.run(SELECT.one.from('hogwarts.CharacterProfiles').columns('slug'))
    await db.run(SELECT.one.from('hogwarts.CharacterBooks').columns('position'))
  } catch (error) {
    if (!/no such (table|column)/.test(error.message)) throw error
    LOG.info('Creating the local cache tables (hogwarts.db)')
    await cds.deploy(cds.model || '*').to(db)
  }
}

function upstreamError(req, error) {
  const status = [400, 404].includes(error.status) ? error.status : 502
  LOG.error(error.message)
  return req.reject(status, error.message || 'Integration Suite request failed')
}

const wantsBooks = columns => columns?.some(c => c.ref?.[0] === 'books' && c.expand)

// ---------- service ----------

module.exports = class HogwartsService extends cds.ApplicationService {
  async init() {
    const { Characters, CharacterBooks, Houses } = this.entities

    this.on('READ', Houses, () => [
      { house: 'Gryffindor' },
      { house: 'Hufflepuff' },
      { house: 'Ravenclaw' },
      { house: 'Slytherin' }
    ])

    this.on('READ', Characters, async (req) => {
      const { limit, search, where, columns } = req.query.SELECT
      const [key] = req.params
      const ids = key ? [typeof key === 'object' ? key.ID : key] : filterValues(where, 'ID')

      try {
        // single character (object page) or explicit ID filter
        if (ids.length) {
          const rows = []
          for (const id of ids.map(String)) {
            try {
              const { character, books } = await loadProfile(id, req)
              rows.push(wantsBooks(columns) ? { ...toRow(character), books } : toRow(character))
            } catch (error) {
              if (error.status !== 404 || key) throw error
            }
          }
          if (key) return rows[0] ?? req.reject(404, `Character ${ids[0]} not found`)
          rows.$count = rows.length
          return rows
        }

        // list
        const top = Math.min(Math.max(Number(limit?.rows?.val ?? 25) || 0, 0), 500)
        const skip = Math.max(Number(limit?.offset?.val ?? 0) || 0, 0)
        const term = search?.map(t => t.val).filter(Boolean).join(' ').trim()
        const houses = [...new Set(filterValues(where, 'house').map(String))]
        const { total, data } = await listCharacters({ skip, top, search: term, houses })
        const rows = data.map(toRow)
        rows.$count = total
        return rows
      } catch (error) {
        return upstreamError(req, error)
      }
    })

    // books of one character (object page "Books" section and book detail page)
    this.on('READ', CharacterBooks, async (req, next) => {
      const [parent, child] = req.params
      if (!parent) return next()
      const slug = typeof parent === 'object' ? parent.ID : parent
      let books
      try {
        ({ books } = await loadProfile(String(slug), req))
      } catch (error) {
        return upstreamError(req, error)
      }
      if (!child) return books
      const bookID = typeof child === 'object' ? child.bookID : child
      return books.find(b => b.bookID === bookID) ?? req.reject(404, `Book ${bookID ?? ''} not found for ${slug}`)
    })

    await super.init()
    await ensureTables()
    LOG.info(cpi.isConfigured()
      ? 'Using SAP Integration Suite iFlows for characters and books'
      : 'hogwartsCPI is not configured: calling hogwarts-api.com directly, books are not determined (see README)')
    return this
  }
}
