/*
 * HogwartsCharacters iFlow – step 2 (inside the looped local process, after the
 * Request-Reply to GET https://hogwarts-api.com/api/characters?${property.upQuery})
 * Keeps the records we need, decides whether another page is needed and
 * prepares the query for it. The loop runs while ${property.done} = 'false'.
 */
import com.sap.gateway.ip.core.customdev.util.Message
import groovy.json.JsonSlurper

def Message processData(Message message) {
    final int UP_PAGE_SIZE = 100
    String code = message.getHeaders().get('CamelHttpResponseCode')?.toString()
    if (code && code != '200') {
        message.setProperty('httpStatus', '502')
        throw new IllegalStateException("Hogwarts API returned HTTP ${code}")
    }

    def body = new JsonSlurper().parseText(message.getBody(String) ?: '{}')
    if (!(body.data instanceof List) || !(body.meta?.total_pages instanceof Number)) {
        message.setProperty('httpStatus', '502')
        throw new IllegalStateException('Hogwarts API returned an invalid character page')
    }

    int current = message.getProperty('currentPage') as int
    int totalPages = body.meta.total_pages as int
    String mode = message.getProperty('mode')
    List<String> houses = message.getProperty('houses') as List<String>
    List collected = message.getProperty('collected') as List

    // the API clamps pages past the end to the last page – ignore such duplicates
    boolean pastEnd = (body.meta.page as int) != current
    if (!pastEnd) {
        body.data.each { c ->
            if (mode == 'range' || houses.contains((c.house ?: '').toString().toLowerCase())) collected.add(slim(c))
        }
    }
    if (mode == 'range') message.setProperty('totalRecords', body.meta.total_records as int)
    else message.setProperty('lastPage', totalPages)

    int last = Math.min(message.getProperty('lastPage') as int, totalPages)
    int next = current + 1
    message.setProperty('currentPage', next)
    message.setProperty('done', (pastEnd || next > last) ? 'true' : 'false')
    String search = message.getProperty('search')
    String qs = "page=${next}&page_size=${UP_PAGE_SIZE}"
    if (search) qs += '&search=' + URLEncoder.encode(search, 'UTF-8')
    message.setProperty('upQuery', qs)
    message.setBody('')
    return message
}

// only the fields the UI needs
static Map slim(c) {
    [id: c.id, slug: c.slug, name: c.name, house: c.house, species: c.species, gender: c.gender,
     image: c.image, born: c.born, blood_status: c.blood_status, nationality: c.nationality,
     patronus: c.patronus, wiki: c.wiki]
}
