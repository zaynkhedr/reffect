package app.diamotion.com

import android.content.Context
import android.graphics.Typeface
import android.text.TextPaint
import android.text.style.MetricAffectingSpan
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.core.content.res.ResourcesCompat

/** The web studio's typeface, bundled (SIL Open Font License, see assets). */
val Readex = FontFamily(Font(R.font.readex_pro))

/** For text drawn into the video: works on every supported Android version. */
class FontSpan(private val face: Typeface) : MetricAffectingSpan() {
    override fun updateDrawState(paint: TextPaint) { paint.typeface = face }
    override fun updateMeasureState(paint: TextPaint) { paint.typeface = face }
}

fun readexSpan(context: Context) = FontSpan(ResourcesCompat.getFont(context, R.font.readex_pro) ?: Typeface.DEFAULT)

/** Minutes, seconds and frames at 30 per second, as the web shows time. */
fun timecode(us: Long): String {
    val seconds = us / 1_000_000
    return "%d:%02d:%02d".format(seconds / 60, seconds % 60, us % 1_000_000 * 30 / 1_000_000)
}
