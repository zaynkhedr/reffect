package app.reffect.com

import android.app.Activity
import android.content.ContentValues
import android.content.Intent
import android.media.MediaMetadataRetriever
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Debug
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.provider.MediaStore
import android.text.SpannableString
import android.view.Gravity
import android.widget.LinearLayout
import android.widget.TextView
import androidx.media3.common.Effect
import androidx.media3.common.MediaItem
import androidx.media3.common.MimeTypes
import androidx.media3.common.PlaybackException
import androidx.media3.common.Player
import androidx.media3.effect.OverlayEffect
import androidx.media3.effect.Presentation
import androidx.media3.effect.RgbFilter
import androidx.media3.effect.TextOverlay
import androidx.media3.transformer.Composition
import androidx.media3.transformer.CompositionPlayer
import androidx.media3.transformer.EditedMediaItem
import androidx.media3.transformer.EditedMediaItemSequence
import androidx.media3.transformer.Effects
import androidx.media3.transformer.ExportException
import androidx.media3.transformer.ExportResult
import androidx.media3.transformer.Transformer
import androidx.media3.ui.PlayerView
import java.io.File

/** Stage 0 of docs/ANDROID.md: one clip, one text, one effect; preview, seek and export, with numbers. */
class MainActivity : Activity() {
    private lateinit var log: TextView
    private lateinit var view: PlayerView
    private var player: CompositionPlayer? = null
    private var source: Uri? = null
    private var durationUs = 0L
    private var started = 0L
    private var waiting: String? = null
    private var peakKb = 0L
    private var exporting = false
    private val main = Handler(Looper.getMainLooper())

    override fun onCreate(state: Bundle?) {
        super.onCreate(state)
        view = PlayerView(this).apply { useController = false; setBackgroundResource(R.drawable.card); clipToOutline = true }
        log = TextView(this).apply { setPadding(24, 16, 24, 16); setTextIsSelectable(true) }
        val dp = resources.displayMetrics.density
        fun px(v: Int) = (v * dp).toInt()
        val buttons = LinearLayout(this).apply { setBackgroundResource(R.drawable.card); setPadding(px(4), px(8), px(4), px(8)) }
        fun button(label: String, icon: Int, run: () -> Unit) = buttons.addView(TextView(this).apply {
            text = label
            textSize = 11f
            gravity = Gravity.CENTER
            setCompoundDrawablesWithIntrinsicBounds(0, icon, 0, 0)
            compoundDrawablePadding = px(4)
            minHeight = px(48)
            isClickable = true
            setOnClickListener { run() }
        }, LinearLayout.LayoutParams(0, -2, 1f))
        button("Media", R.drawable.ic_folder) { startActivityForResult(Intent(Intent.ACTION_OPEN_DOCUMENT).setType("video/*"), 1) }
        button("Play", R.drawable.ic_play) { player?.let { if (it.isPlaying) it.pause() else it.play() } }
        button("Seek", R.drawable.ic_seek) { player?.let { wait("seek"); it.seekTo(durationUs / 2000) } }
        button("Export", R.drawable.ic_download) { export() }
        setContentView(LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            fitsSystemWindows = true
            setPadding(px(8), px(8), px(8), px(8))
            addView(view, LinearLayout.LayoutParams(-1, 0, 1f))
            addView(buttons, LinearLayout.LayoutParams(-1, -2).apply { topMargin = px(8) })
            addView(log)
        })
        say("${Build.MODEL}, Android ${Build.VERSION.RELEASE}")
    }

    private fun say(line: String) = log.append("$line\n")

    private fun wait(what: String) { waiting = what; started = SystemClock.elapsedRealtime() }

    @Deprecated("Enough for a spike")
    override fun onActivityResult(request: Int, result: Int, data: Intent?) {
        val uri = data?.data ?: return
        val info = MediaMetadataRetriever()
        try {
            info.setDataSource(this, uri)
            fun read(key: Int) = info.extractMetadata(key)?.toLongOrNull() ?: 0L
            durationUs = read(MediaMetadataRetriever.METADATA_KEY_DURATION) * 1000
            say("source ${read(MediaMetadataRetriever.METADATA_KEY_VIDEO_WIDTH)}x${read(MediaMetadataRetriever.METADATA_KEY_VIDEO_HEIGHT)}, ${durationUs / 1_000_000}s")
            source = uri
            preview()
        } catch (e: RuntimeException) {
            say("cannot read this file: ${e.message}")
        } finally {
            info.release()
        }
    }

    /** The same edit for preview and export; only the preview is scaled down (the proxy rule). */
    private fun composition(height: Int?): Composition {
        val effects = mutableListOf<Effect>()
        if (height != null) effects += Presentation.createForHeight(height)
        effects += RgbFilter.createGrayscaleFilter()
        effects += OverlayEffect(listOf(TextOverlay.createStaticTextOverlay(SpannableString("Reffect"))))
        val item = EditedMediaItem.Builder(MediaItem.fromUri(source!!))
            .setDurationUs(durationUs)
            .setEffects(Effects(emptyList(), effects))
            .build()
        return Composition.Builder(EditedMediaItemSequence.withAudioAndVideoFrom(listOf(item))).build()
    }

    private fun preview() {
        player?.release()
        wait("first frame")
        player = CompositionPlayer.Builder(this).build().also { p ->
            view.player = p
            p.addListener(object : Player.Listener {
                override fun onPlaybackStateChanged(state: Int) {
                    val what = waiting ?: return
                    if (state == Player.STATE_READY) { say("$what: ${SystemClock.elapsedRealtime() - started} ms"); waiting = null }
                }
                override fun onPlayerError(error: PlaybackException) = say("preview failed: ${error.errorCodeName}")
            })
            p.setComposition(composition(540))
            p.prepare()
        }
    }

    private fun sample() {
        val memory = Debug.MemoryInfo()
        Debug.getMemoryInfo(memory)
        peakKb = maxOf(peakKb, memory.totalPss.toLong())
        if (exporting) main.postDelayed(::sample, 500)
    }

    private fun export() {
        if (source == null || exporting) return
        player?.release() // weak phones have few codec instances: give them all to the export
        player = null
        val out = File(getExternalFilesDir(null), "spike.mp4")
        exporting = true
        peakKb = 0
        started = SystemClock.elapsedRealtime()
        say("exporting…")
        sample()
        Transformer.Builder(this)
            .setVideoMimeType(MimeTypes.VIDEO_H264)
            .addListener(object : Transformer.Listener {
                override fun onCompleted(composition: Composition, exportResult: ExportResult) {
                    exporting = false
                    val seconds = (SystemClock.elapsedRealtime() - started) / 1000.0
                    say("export: $seconds s for ${durationUs / 1_000_000} s of video, ${out.length() / 1_000_000} MB, peak ${peakKb / 1024} MB RAM")
                    publish(out)
                    preview()
                }
                override fun onError(composition: Composition, exportResult: ExportResult, exportException: ExportException) {
                    exporting = false
                    say("export failed: ${exportException.errorCodeName}")
                    preview()
                }
            })
            .build()
            .start(composition(null), out.absolutePath)
    }

    /** Copies the result where the gallery sees it, to compare it with the preview. */
    private fun publish(file: File) {
        if (Build.VERSION.SDK_INT < 29) { say("saved: ${file.absolutePath}"); return }
        val values = ContentValues().apply {
            put(MediaStore.Video.Media.DISPLAY_NAME, "reffect-spike-${System.currentTimeMillis()}.mp4")
            put(MediaStore.Video.Media.MIME_TYPE, "video/mp4")
        }
        val target = contentResolver.insert(MediaStore.Video.Media.EXTERNAL_CONTENT_URI, values) ?: return
        contentResolver.openOutputStream(target)?.use { output -> file.inputStream().use { it.copyTo(output) } }
        say("saved to the gallery")
    }

    override fun onStop() {
        super.onStop()
        player?.pause()
    }

    override fun onDestroy() {
        player?.release()
        super.onDestroy()
    }
}
