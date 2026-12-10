const API_BASE = (process.env.HOGWARTS_API_URL || 'https://hogwarts-api.com/api').replace(/\/+$/, '')
const CHARACTER_PAGE_SIZE = 100

async function requestJson(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: {
      Accept: 'application/json',
      ...options.headers
    },
    signal: AbortSignal.timeout(30000)
  })

  if (!response.ok) {
    const error = new Error(`Hogwarts API returned HTTP ${response.status}`)
    error.status = response.status
    throw error
  }
  return response.json()
}

async function fetchCharacters({ onPage } = {}) {
  const characters = []
  let totalPages
  let totalRecords

  for (let page = 1; totalPages == null || page <= totalPages; page++) {
    const url = new URL(`${API_BASE}/characters`)
    url.searchParams.set('page', String(page))
    url.searchParams.set('page_size', String(CHARACTER_PAGE_SIZE))
    const body = await requestJson(url)

    if (!Array.isArray(body.data) ||
      !Number.isInteger(body.meta?.total_pages) ||
      body.meta.total_pages < 1 ||
      !Number.isInteger(body.meta?.total_records)) {
      throw new Error(`Hogwarts API returned an invalid character page (${page})`)
    }
    if (totalPages == null) {
      totalPages = body.meta.total_pages
      totalRecords = body.meta.total_records
    }
    if (body.meta.page !== page ||
      body.meta.total_pages !== totalPages ||
      body.meta.total_records !== totalRecords) {
      throw new Error(`Hogwarts API returned inconsistent pagination metadata on page ${page}`)
    }

    characters.push(...body.data)
    onPage?.(page, totalPages)
  }

  const ids = new Set()
  for (const character of characters) {
    if (typeof character.id !== 'string' || typeof character.name !== 'string') {
      throw new Error('Hogwarts API returned a character without an ID or name')
    }
    if (ids.has(character.id)) throw new Error(`Hogwarts API returned duplicate character ID ${character.id}`)
    ids.add(character.id)
  }
  if (characters.length !== totalRecords) {
    throw new Error(`Hogwarts API returned ${characters.length} characters, expected ${totalRecords}`)
  }

  return characters
}

async function fetchBooks() {
  const body = await requestJson(`${API_BASE}/books`)
  if (!Array.isArray(body.data) || body.data.length === 0) {
    throw new Error('Hogwarts API returned an invalid books response')
  }

  for (const book of body.data) {
    if (typeof book.id !== 'string' || typeof book.title !== 'string') {
      throw new Error('Hogwarts API returned a book without an ID or title')
    }
  }
  return body.data
}

async function fetchCharacter(slug) {
  const body = await requestJson(`${API_BASE}/characters/${encodeURIComponent(slug)}`)
  if (!body.data || typeof body.data.name !== 'string') throw new Error('Hogwarts API returned an invalid character')
  return body.data
}

module.exports = { requestJson, fetchCharacters, fetchCharacter, fetchBooks }
