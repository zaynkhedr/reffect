// Mirrors packages/engine/src/effects/adjust.ts: what an effect layer does to the picture at one instant.
package app.diamotion.engine

import kotlin.math.PI
import kotlin.math.sin

/** [dx] and [dy] are fractions of the frame's width and height; [white] and [black] are overlay strengths. */
data class Adjustment(val scale: Double = 1.0, val dx: Double = 0.0, val dy: Double = 0.0, val white: Double = 0.0, val black: Double = 0.0)

val EFFECT_NAMES = listOf("zoom-in", "shake", "flash", "fade")

fun adjustmentFor(name: String, intensity: Double, progress: Double, seconds: Double): Adjustment {
    val k = maxOf(0.0, intensity)
    val p = progress.coerceIn(0.0, 1.0)
    return when (name) {
        "zoom-in" -> Adjustment(scale = 1 + 0.35 * k * (p * p * (3 - 2 * p)))
        "shake" -> {
            val amp = 0.012 * k
            Adjustment(
                scale = 1 + amp * 3,
                dx = amp * (0.6 * sin(seconds * 41.3) + 0.4 * sin(seconds * 67.1 + 1.3)),
                dy = amp * (0.6 * sin(seconds * 47.9 + 0.7) + 0.4 * sin(seconds * 71.3 + 2.1)),
            )
        }
        "flash" -> Adjustment(white = (k * (1 - p) * (1 - p)).coerceIn(0.0, 1.0))
        "fade" -> Adjustment(black = (k * p).coerceIn(0.0, 1.0))
        else -> Adjustment() // an effect this app cannot draw yet
    }
}

/** Every enabled effect of the layers that cover [at], combined. */
fun adjustmentAt(layers: List<Clip>, at: Long): Adjustment {
    var out = Adjustment()
    for (layer in layers.filter { at >= it.start && at < it.end }) {
        for (e in (layer.extra["effects"] as? List<*>).orEmpty().filterIsInstance<Map<*, *>>()) {
            if (e["enabled"] != true) continue
            val percent = ((e["params"] as? Map<*, *>)?.get("intensity") as? Number)?.toDouble() ?: 100.0
            val a = adjustmentFor((e["effect"] as String).removePrefix("diamotion."), percent / 100, (at - layer.start).toDouble() / layer.duration, at / 1e6)
            out = Adjustment(out.scale * a.scale, out.dx + a.dx, out.dy + a.dy, 1 - (1 - out.white) * (1 - a.white), 1 - (1 - out.black) * (1 - a.black))
        }
    }
    return out
}
