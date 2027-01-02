// A small JSON reader and writer, so the engine needs no library. Objects are maps, numbers are Long or Double.
package app.diamotion.engine

object Json {
    fun parse(text: String): Any? = Reader(text).run { value().also { space(); require(at == text.length) { "trailing text at $at" } } }

    fun write(value: Any?): String = when (value) {
        null, is Boolean, is Long, is Int, is Double -> value.toString()
        is String -> quote(value)
        is Map<*, *> -> value.entries.joinToString(",", "{", "}") { quote(it.key as String) + ":" + write(it.value) }
        is List<*> -> value.joinToString(",", "[", "]") { write(it) }
        else -> error("not JSON: $value")
    }

    private fun quote(s: String) = buildString {
        append('"')
        for (c in s) when {
            c == '"' || c == '\\' -> append('\\').append(c)
            c < ' ' -> append("\\u%04x".format(c.code))
            else -> append(c)
        }
        append('"')
    }

    private class Reader(val s: String) {
        var at = 0
        fun space() { while (at < s.length && s[at].isWhitespace()) at++ }
        private fun take(c: Char): Boolean { space(); return (at < s.length && s[at] == c).also { if (it) at++ } }
        private fun need(c: Char) = require(take(c)) { "expected $c at $at" }

        fun value(): Any? {
            space()
            return when (s[at]) {
                '{' -> { at++; buildMap { if (!take('}')) { do { space(); val k = string(); need(':'); put(k, value()) } while (take(',')); need('}') } } }
                '[' -> { at++; buildList { if (!take(']')) { do add(value()) while (take(',')); need(']') } } }
                '"' -> string()
                else -> word()
            }
        }

        private fun word(): Any? {
            val from = at
            while (at < s.length && s[at] !in ",]}" && !s[at].isWhitespace()) at++
            return when (val w = s.substring(from, at)) {
                "null" -> null
                "true" -> true
                "false" -> false
                else -> w.toLongOrNull() ?: w.toDouble()
            }
        }

        private fun string(): String = buildString {
            need('"')
            while (s[at] != '"') {
                var c = s[at++]
                if (c == '\\') c = when (val e = s[at++]) {
                    'n' -> '\n'; 't' -> '\t'; 'r' -> '\r'; 'b' -> '\b'; 'f' -> '\u000c'
                    'u' -> s.substring(at, at + 4).toInt(16).toChar().also { at += 4 }
                    else -> e
                }
                append(c)
            }
            at++
        }
    }
}
