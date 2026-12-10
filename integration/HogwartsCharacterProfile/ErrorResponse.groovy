/*
 * Exception subprocess script (used by both Hogwarts iFlows).
 * Returns a JSON error instead of the default HTML/500 page.
 * Scripts set the property httpStatus before throwing (404 = not found, 502 = upstream failed).
 */
import com.sap.gateway.ip.core.customdev.util.Message
import groovy.json.JsonOutput

def Message processData(Message message) {
    def ex = message.getProperty('CamelExceptionCaught')
    String status = message.getProperty('httpStatus') ?: '500'
    String text = ex?.getMessage() ?: 'Integration flow failed'
    message.setHeader('CamelHttpResponseCode', status)
    message.setHeader('Content-Type', 'application/json; charset=utf-8')
    message.setBody(JsonOutput.toJson([error: [code: status, message: text]]))
    return message
}
