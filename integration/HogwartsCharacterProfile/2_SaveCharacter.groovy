/*
 * HogwartsCharacterProfile iFlow – step 2
 * After Request-Reply: GET https://hogwarts-api.com/api/characters/${property.slug}
 * Stores the character (JSON) in the property "character".
 */
import com.sap.gateway.ip.core.customdev.util.Message
import groovy.json.JsonOutput
import groovy.json.JsonSlurper

def Message processData(Message message) {
    String code = message.getHeaders().get('CamelHttpResponseCode')?.toString()
    if (code == '404') {
        message.setProperty('httpStatus', '404')
        throw new IllegalArgumentException("Character ${message.getProperty('slug')} not found")
    }
    if (code && code != '200') {
        message.setProperty('httpStatus', '502')
        throw new IllegalStateException("Hogwarts API returned HTTP ${code} for the character")
    }
    def c = new JsonSlurper().parseText(message.getBody(String) ?: '{}').data
    if (!(c instanceof Map) || !c.name) {
        message.setProperty('httpStatus', '502')
        throw new IllegalStateException('Hogwarts API returned an invalid character')
    }
    Map slim = [id: c.id, slug: c.slug, name: c.name, house: c.house, species: c.species, gender: c.gender,
                image: c.image, born: c.born, died: c.died, blood_status: c.blood_status,
                nationality: c.nationality, patronus: c.patronus, wiki: c.wiki,
                alias_names: (c.alias_names instanceof List ? c.alias_names : [])]
    message.setProperty('character', JsonOutput.toJson(slim))
    message.setBody('')
    return message
}
