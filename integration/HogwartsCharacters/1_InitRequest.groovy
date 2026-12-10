/*
 * HogwartsCharacters iFlow – step 1 (after the HTTPS sender)
 * Reads the query string sent by CAP:
 *   skip   – rows to skip            (default 0)
 *   top    – rows to return          (default 25, max 500)
 *   search – part of the name        (optional, sent to the Hogwarts API as `search`)
 *   houses – comma-separated houses  (optional, e.g. Gryffindor,Slytherin)
 * and prepares the paging loop.
 *
 * The Hogwarts API has no house filter and at most 100 records per page, so:
 *   - without houses: only the 1-2 upstream pages covering [skip, skip+top) are fetched ("range" mode)
 *   - with houses:    every page (of the search result) is fetched and filtered here ("all" mode)
 */
import com.sap.gateway.ip.core.customdev.util.Message

def Message processData(Message message) {
    final int UP_PAGE_SIZE = 100
    Map<String, String> q = parseQuery(message.getHeaders().get('CamelHttpQuery') as String)

    int skip = toInt(q.skip, 0, 0, Integer.MAX_VALUE)
    int top = toInt(q.top, 25, 0, 500)
    String search = (q.search ?: '').trim()
    List<String> houses = (q.houses ?: '').split(',')*.trim().findAll { it }.collect { it.toLowerCase() }.unique()

    String mode = houses ? 'all' : 'range'
    int firstPage = mode == 'range' ? (int) (skip / UP_PAGE_SIZE) + 1 : 1
    // in range mode the last needed page is known now; in all mode it comes from meta.total_pages
    int lastPage = mode == 'range' ? (int) (Math.max(skip + top - 1, skip) / UP_PAGE_SIZE) + 1 : 1

    message.setProperty('skip', skip)
    message.setProperty('top', top)
    message.setProperty('search', search)
    message.setProperty('houses', houses)
    message.setProperty('mode', mode)
    message.setProperty('firstPage', firstPage)
    message.setProperty('currentPage', firstPage)
    message.setProperty('lastPage', lastPage)
    message.setProperty('totalRecords', 0)
    message.setProperty('collected', new ArrayList())
    message.setProperty('done', 'false')
    message.setProperty('upQuery', upstreamQuery(firstPage, UP_PAGE_SIZE, search))

    // the incoming query must not leak into the outgoing HTTP calls
    ['CamelHttpQuery', 'CamelHttpPath', 'CamelHttpUri'].each { message.getHeaders().remove(it) }
    message.setBody('')
    return message
}

static String upstreamQuery(int page, int pageSize, String search) {
    String qs = "page=${page}&page_size=${pageSize}"
    if (search) qs += '&search=' + URLEncoder.encode(search, 'UTF-8')
    return qs
}

static Map<String, String> parseQuery(String raw) {
    Map<String, String> out = [:]
    (raw ?: '').split('&').each { pair ->
        if (!pair) return
        int i = pair.indexOf('=')
        String k = URLDecoder.decode(i < 0 ? pair : pair.substring(0, i), 'UTF-8')
        String v = i < 0 ? '' : URLDecoder.decode(pair.substring(i + 1), 'UTF-8')
        out[k] = v
    }
    return out
}

static int toInt(String v, int dflt, int min, int max) {
    if (v == null || !v.isInteger()) return dflt
    return Math.min(Math.max(v.toInteger(), min), max)
}
