/*
 * HogwartsCharacterProfile iFlow – step 4
 * After Request-Reply: POST https://generativelanguage.googleapis.com/v1beta/models/{{GEMINI_MODEL}}:generateContent
 * Reads the book IDs chosen by Gemini, keeps only known IDs and returns
 *   { "character": {...}, "books": [ {id,title,author,release_date,pages,cover,summary,wiki} ], "model": "..." }
 * If Gemini fails (quota, safety block, bad JSON) the character is still returned, with
 *   "books": null and "booksError": "<reason>"  – so the profile page still works.
 */
import com.sap.gateway.ip.core.customdev.util.Message
import groovy.json.JsonOutput
import groovy.json.JsonSlurper

def Message processData(Message message) {
    message.getHeaders().remove('x-goog-api-key')        // never pass the key on
    def character = new JsonSlurper().parseText(message.getProperty('character') as String)
    List books = new JsonSlurper().parseText(message.getProperty('books') as String) as List

    Map result
    try {
        def gemini = readGemini(message)
        Set ids = ((gemini.answer?.bookIds ?: []) as List).collect { it.toString() } as Set
        result = [character: character, books: books.findAll { ids.contains(it.id) }, model: gemini.model]
    } catch (IllegalStateException e) {
        result = [character: character, books: null, booksError: e.getMessage(), model: null]
    }
    message.setBody(JsonOutput.toJson(result))
    message.setHeader('Content-Type', 'application/json; charset=utf-8')
    message.setHeader('CamelHttpResponseCode', '200')
    return message
}

static Map readGemini(Message message) {
    String code = message.getHeaders().get('CamelHttpResponseCode')?.toString()
    String raw = message.getBody(String) ?: '{}'
    if (code && code != '200') {
        String detail = ''
        try { detail = new JsonSlurper().parseText(raw)?.error?.message ?: '' } catch (ignored) { }
        throw new IllegalStateException("Gemini returned HTTP ${code}${detail ? ': ' + detail : ''}")
    }
    def resp
    try { resp = new JsonSlurper().parseText(raw) } catch (e) { throw new IllegalStateException('Gemini returned a non-JSON response') }
    def candidate = resp.candidates ? resp.candidates[0] : null
    String text = candidate?.content?.parts?.collect { it.text ?: '' }?.join('')?.trim()
    if (!text) throw new IllegalStateException("Gemini returned no answer (finish reason: ${candidate?.finishReason ?: 'unknown'})")
    def answer
    try { answer = new JsonSlurper().parseText(text) } catch (e) { throw new IllegalStateException('Gemini returned invalid JSON') }
    return [answer: answer, model: resp.modelVersion ?: null]
}
