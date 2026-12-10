/*
 * HogwartsCharacterProfile iFlow – step 1 (after the HTTPS sender)
 * Input: ?slug=<character slug>, e.g. ?slug=harry-potter
 * Output properties: slug (used in the next Request-Reply address)
 */
import com.sap.gateway.ip.core.customdev.util.Message

def Message processData(Message message) {
    String raw = message.getHeaders().get('CamelHttpQuery') as String
    String slug = null
    (raw ?: '').split('&').each { pair ->
        int i = pair.indexOf('=')
        if (i > 0 && URLDecoder.decode(pair.substring(0, i), 'UTF-8') == 'slug')
            slug = URLDecoder.decode(pair.substring(i + 1), 'UTF-8').trim()
    }
    if (!slug || !(slug ==~ /[a-z0-9][a-z0-9-]{0,199}/)) {
        message.setProperty('httpStatus', '400')
        throw new IllegalArgumentException('Query parameter slug is missing or invalid')
    }
    message.setProperty('slug', slug)
    ['CamelHttpQuery', 'CamelHttpPath', 'CamelHttpUri'].each { message.getHeaders().remove(it) }
    message.setBody('')
    return message
}
