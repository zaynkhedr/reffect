package app.diamotion.engine

import java.io.File
import kotlin.test.Test
import kotlin.test.assertEquals

/** fixtures/effects.json holds values computed by the web engine. */
class AdjustTest {
    @Suppress("UNCHECKED_CAST")
    @Test fun matchesTheWebEngine() {
        val file = generateSequence(File("").absoluteFile) { it.parentFile }.map { File(it, "fixtures/effects.json") }.first { it.exists() }
        for (case in Json.parse(file.readText()) as List<Map<String, Any?>>) {
            fun number(v: Any?) = (v as Number).toDouble()
            val got = adjustmentFor(case["name"] as String, number(case["intensity"]), number(case["progress"]), number(case["seconds"]))
            val want = case["expected"] as Map<String, Any?>
            for ((key, value) in listOf("scale" to got.scale, "dx" to got.dx, "dy" to got.dy)) assertEquals(number(want[key]), value, 1e-9)
            val overlay = (want["overlays"] as List<Map<String, Any?>>).firstOrNull()
            assertEquals(overlay?.let { number(it["alpha"]) } ?: 0.0, maxOf(got.white, got.black), 1e-9)
        }
    }
}
