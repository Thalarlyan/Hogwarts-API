/*
 * HogwartsCharacters iFlow – step 3 (after the Looping Process Call)
 * Cuts the requested page out of the collected records and returns
 *   { "total": <matching records>, "skip": n, "top": n, "data": [ ...characters ] }
 */
import com.sap.gateway.ip.core.customdev.util.Message
import groovy.json.JsonOutput

def Message processData(Message message) {
    final int UP_PAGE_SIZE = 100
    int skip = message.getProperty('skip') as int
    int top = message.getProperty('top') as int
    List collected = message.getProperty('collected') as List

    List page
    int total
    if (message.getProperty('mode') == 'range') {
        int offset = skip - ((message.getProperty('firstPage') as int) - 1) * UP_PAGE_SIZE
        page = slice(collected, offset, top)
        total = message.getProperty('totalRecords') as int
    } else {
        page = slice(collected, skip, top)
        total = collected.size()
    }

    message.setBody(JsonOutput.toJson([total: total, skip: skip, top: top, data: page]))
    message.setHeader('Content-Type', 'application/json; charset=utf-8')
    message.setProperty('collected', null)   // free memory
    return message
}

static List slice(List list, int from, int count) {
    if (from >= list.size() || count <= 0) return []
    return list.subList(from, Math.min(from + count, list.size()))
}
