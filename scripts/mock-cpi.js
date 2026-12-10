// Local mock of the two Integration Suite iFlows (fake data), for UI work without a tenant.
// Start: npm run mock:cpi  – see integration/README.md, section 5.
const http = require('http')
const HOUSES = ['Gryffindor', 'Slytherin', 'Hufflepuff', 'Ravenclaw', null]
const ALL = Array.from({ length: 250 }, (_, k) => { const i = k + 1; return { id: `uuid-${i}`, slug: `char-${i}`, name: i % 7 === 0 ? `Ron Weasley ${i}` : `Char ${i}`, house: HOUSES[i % 5], species: 'Human', gender: 'Male', image: `https://img/${i}.png`, born: null, blood_status: 'Pure-blood', nationality: null, patronus: null, wiki: `https://wiki/${i}` } })
const BOOKS = Array.from({ length: 7 }, (_, k) => ({ id: `book-${k + 1}`, title: `Book ${k + 1}`, author: 'J. K. Rowling', release_date: `199${k + 1}-01-01`, pages: 100 * (k + 1), cover: `https://cover/${k + 1}`, summary: `Summary ${k + 1}`, wiki: `https://wiki/book${k + 1}` }))
const stats = { characters: 0, profile: 0, token: 0, lastQuery: null }
http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x')
  const send = (code, body) => { res.writeHead(code, { 'content-type': 'application/json' }); res.end(JSON.stringify(body)) }
  if (url.pathname === '/stats') return send(200, stats)
  if (url.pathname === '/oauth/token') { stats.token++; return req.headers.authorization === 'Basic ' + Buffer.from('cid:secret').toString('base64') ? send(200, { access_token: 'tok', expires_in: 3600 }) : send(401, {}) }
  if (req.headers.authorization !== 'Bearer tok') return send(401, { error: { message: 'unauthorized' } })
  const q = Object.fromEntries(url.searchParams)
  if (url.pathname === '/http/hogwarts/characters') {
    stats.characters++; stats.lastQuery = q
    const skip = +q.skip || 0, top = q.top === undefined ? 25 : +q.top
    const houses = (q.houses || '').split(',').filter(Boolean).map(h => h.toLowerCase())
    const list = ALL.filter(c => !q.search || c.name.toLowerCase().includes(q.search.toLowerCase())).filter(c => !houses.length || houses.includes((c.house || '').toLowerCase()))
    return send(200, { total: list.length, skip, top, data: list.slice(skip, skip + top) })
  }
  if (url.pathname === '/http/hogwarts/profile') {
    stats.profile++
    const c = ALL.find(x => x.slug === q.slug)
    if (!c) return send(404, { error: { code: '404', message: `Character ${q.slug} not found` } })
    if (q.slug === 'char-13') return send(200, { character: c, books: null, booksError: 'Gemini returned HTTP 429: Quota exceeded', model: null })
    const n = +q.slug.split('-')[1]
    return send(200, { character: c, books: BOOKS.filter((b, i) => (n + i) % 3 === 0), model: 'gemini-mock' })
  }
  send(404, { error: { message: 'no such iFlow' } })
}).listen(4100, () => console.log('mock cpi on 4100'))
