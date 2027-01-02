package app.diamotion.com

import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.SystemClock
import android.provider.MediaStore
import android.text.SpannableString
import android.text.style.AbsoluteSizeSpan
import android.text.style.ForegroundColorSpan
import androidx.compose.foundation.gestures.detectHorizontalDragGestures
import androidx.compose.ui.platform.LocalDensity
import androidx.media3.common.C
import androidx.media3.common.MimeTypes
import androidx.media3.effect.OverlayEffect
import androidx.media3.effect.StaticOverlaySettings
import androidx.media3.effect.TextOverlay
import androidx.media3.transformer.ExportException
import androidx.media3.transformer.ExportResult
import androidx.media3.transformer.Transformer
import java.io.File
import android.media.MediaMetadataRetriever
import android.net.Uri
import android.os.Bundle
import androidx.activity.compose.BackHandler
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.foundation.shape.CircleShape
import kotlin.math.roundToInt
import androidx.media3.common.Player
import app.diamotion.engine.adjustmentAt
import androidx.media3.effect.RgbMatrix
import androidx.media3.effect.MatrixTransformation
import androidx.media3.common.Effect
import android.graphics.Matrix
import app.diamotion.engine.Kind
import app.diamotion.engine.Clip
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.Image
import androidx.activity.ComponentActivity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts.OpenDocument
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.media3.common.MediaItem
import androidx.media3.effect.Presentation
import androidx.media3.transformer.Composition
import androidx.media3.transformer.CompositionPlayer
import androidx.media3.transformer.EditedMediaItem
import androidx.media3.transformer.EditedMediaItemSequence
import androidx.media3.transformer.Effects
import androidx.media3.ui.PlayerView
import kotlinx.coroutines.delay

private val Bg = Color(0xFF171717)
private val Raised = Color(0xFF404040)
private val Cyan = Color(0xFF00C2FF)
private val Amber = Color(0xFFFFC200)
private const val DP_PER_SECOND = 40
private val Green = Color(0xFF00FF2C)
private val Crimson = Color(0xFFFF002C)
private val EFFECT_LABELS = mapOf("zoom-in" to R.string.zoom_in, "shake" to R.string.shake, "flash" to R.string.flash, "fade" to R.string.fade)

class MainActivity : ComponentActivity() {
    override fun onCreate(saved: Bundle?) {
        super.onCreate(saved)
        val store = ProjectStore(filesDir)
        setContent {
            var open by rememberSaveable { mutableStateOf<String?>(null) }
            val id = open
            if (id == null) {
                Projects(store) { open = it }
            } else {
                key(id) { Editor(remember { EditorState(store.file(id)) }, onBack = { open = null }) }
            }
        }
    }
}

private fun composition(state: EditorState, height: Int, font: FontSpan): Composition {
    val scale = height / 1920f
    val mark = SpannableString("Diamotion").apply {
        setSpan(AbsoluteSizeSpan((64 * scale).toInt()), 0, length, 0)
        setSpan(ForegroundColorSpan(android.graphics.Color.WHITE), 0, length, 0)
        setSpan(font, 0, length, 0)
    }
    val effects = Effects(
        emptyList(),
        listOf(
            Presentation.createForWidthAndHeight(height * 9 / 16, height, Presentation.LAYOUT_SCALE_TO_FIT),
            OverlayEffect(listOf(TextOverlay.createStaticTextOverlay(mark, StaticOverlaySettings.Builder().setBackgroundFrameAnchor(0.65f, -0.9f).build()))),
        ),
    )
    val sequence = EditedMediaItemSequence.Builder(setOf(C.TRACK_TYPE_AUDIO, C.TRACK_TYPE_VIDEO))
    var end = 0L
    for (c in state.clips) {
        if (c.start > end) sequence.addGap(c.start - end)
        val media = MediaItem.Builder().setUri(state.uri(c)).setClippingConfiguration(
            MediaItem.ClippingConfiguration.Builder().setStartPositionUs(c.sourceStart).setEndPositionUs(c.sourceStart + c.duration).build(),
        ).build()
        sequence.addItem(EditedMediaItem.Builder(media).setDurationUs(state.sourceLength(c)).setEffects(effects).build())
        end = c.end
    }
    val length = state.duration
    val sound = EditedMediaItemSequence.Builder(setOf(C.TRACK_TYPE_AUDIO))
    var heard = 0L
    for (c in state.sounds) {
        val take = minOf(c.end, length) - c.start
        if (take <= 0) continue
        if (c.start > heard) sound.addGap(c.start - heard)
        val media = MediaItem.Builder().setUri(state.uri(c)).setClippingConfiguration(
            MediaItem.ClippingConfiguration.Builder().setStartPositionUs(c.sourceStart).setEndPositionUs(c.sourceStart + take).build(),
        ).build()
        sound.addItem(EditedMediaItem.Builder(media).setDurationUs(state.sourceLength(c)).setRemoveVideo(true).build())
        heard = c.start + take
    }
    val composition = Composition.Builder(listOfNotNull(sequence.build(), if (heard > 0) sound.build() else null))
    val over = mutableListOf<Effect>()
    if (state.effects.isNotEmpty()) over += adjustments(state.effects)
    if (state.texts.isNotEmpty()) over += OverlayEffect(state.texts.map { caption(it, height, font) })
    if (over.isNotEmpty()) composition.setEffects(Effects(emptyList(), over))
    return composition.build()
}

/** Exports at 1080x1920 and copies the file where the gallery sees it. */
private fun export(context: Context, state: EditorState, done: (Boolean) -> Unit) {
    val out = File(context.getExternalFilesDir(null), "diamotion-${System.currentTimeMillis()}.mp4")
    Transformer.Builder(context).setVideoMimeType(MimeTypes.VIDEO_H264).addListener(object : Transformer.Listener {
        override fun onCompleted(composition: Composition, exportResult: ExportResult) = done(runCatching { publish(context, out) }.isSuccess)
        override fun onError(composition: Composition, exportResult: ExportResult, exportException: ExportException) = done(false)
    }).build().start(composition(state, 1920, readexSpan(context)), out.absolutePath)
}

private fun publish(context: Context, file: File) {
    if (Build.VERSION.SDK_INT < 29) return // stays in the app's own folder
    val values = ContentValues().apply {
        put(MediaStore.Video.Media.DISPLAY_NAME, file.name)
        put(MediaStore.Video.Media.MIME_TYPE, "video/mp4")
    }
    val target = context.contentResolver.insert(MediaStore.Video.Media.EXTERNAL_CONTENT_URI, values)!!
    context.contentResolver.openOutputStream(target)!!.use { output -> file.inputStream().use { it.copyTo(output) } }
    file.delete()
}

@Composable
private fun Label(text: String, color: Color = Color.White, size: Int = 12) = BasicText(text, style = TextStyle(fontFamily = Readex, color = color, fontSize = size.sp))

@Composable
private fun Action(label: Int, icon: Int, enabled: Boolean = true, caption: Boolean = false, onClick: () -> Unit) {
    val tint = if (enabled) Color.White else Raised
    val name = stringResource(label)
    Column(
        Modifier.heightIn(min = 48.dp).widthIn(min = 48.dp).clickable(enabled = enabled, onClickLabel = name, onClick = onClick).padding(horizontal = 6.dp),
        Arrangement.Center, Alignment.CenterHorizontally,
    ) {
        Image(painterResource(icon), name, Modifier.size(22.dp), colorFilter = ColorFilter.tint(tint))
        if (caption) Label(name, tint, 10)
    }
}

/** The coloured end of a lane, as on the web. */
@Composable
private fun TrackCard(icon: Int, color: Color, height: Int) =
    Box(Modifier.size(40.dp, height.dp).background(color, RoundedCornerShape(topStart = 6.dp, bottomStart = 6.dp)), Alignment.Center) {
        Image(painterResource(icon), null, Modifier.size(18.dp), colorFilter = ColorFilter.tint(Color.Black))
    }

/** Effect layers move the picture, then tint it; both follow the timeline's clock. */
private fun adjustments(layers: List<Clip>): List<Effect> {
    val move = MatrixTransformation { time ->
        val a = adjustmentAt(layers, time)
        // Positions run from -1 to 1 with y pointing up.
        Matrix().apply { setScale(a.scale.toFloat(), a.scale.toFloat()); postTranslate((2 * a.dx).toFloat(), (-2 * a.dy).toFloat()) }
    }
    val tint = RgbMatrix { time, _ ->
        val a = adjustmentAt(layers, time)
        val keep = ((1 - a.white) * (1 - a.black)).toFloat()
        val add = a.white.toFloat()
        floatArrayOf(keep, 0f, 0f, 0f, 0f, keep, 0f, 0f, 0f, 0f, keep, 0f, add, add, add, 1f)
    }
    return listOf(move, tint)
}

/** Text is drawn over the whole edit, at its own times. */
private fun caption(clip: Clip, height: Int, font: FontSpan): TextOverlay {
    val style = clip.extra["style"] as? Map<*, *>
    val size = (style?.get("size") as? Number)?.toFloat() ?: 0.05f
    val color = runCatching { android.graphics.Color.parseColor(style?.get("color") as String) }.getOrDefault(android.graphics.Color.WHITE)
    val words = clip.extra["text"] as? String ?: ""
    fun styled(text: String) = SpannableString(text).apply {
        setSpan(AbsoluteSizeSpan((height * size).toInt()), 0, length, 0)
        setSpan(ForegroundColorSpan(color), 0, length, 0)
        setSpan(font, 0, length, 0)
    }
    val shown = styled(words.ifBlank { " " })
    val hidden = styled(" ")
    return object : TextOverlay() {
        override fun getText(presentationTimeUs: Long) = if (presentationTimeUs >= clip.start && presentationTimeUs < clip.end) shown else hidden
    }
}

/** Seconds along the top. A drag or a tap here moves the playhead; [seek] is told when the finger lifts. */
@Composable
private fun Ruler(duration: Long, seek: (Long, Boolean) -> Unit) {
    val pxPerUs = with(LocalDensity.current) { DP_PER_SECOND.dp.toPx() } / 1e6f
    var x by remember { mutableStateOf(0f) }
    fun at() = (x / pxPerUs).toLong()
    Box(
        Modifier.fillMaxWidth().height(32.dp)
            .pointerInput(duration) { detectTapGestures { x = it.x; seek(at(), true) } }
            .pointerInput(duration) {
                detectHorizontalDragGestures(onDragStart = { x = it.x; seek(at(), false) }, onDragEnd = { seek(at(), true) }) { change, _ ->
                    change.consume()
                    x = change.position.x
                    seek(at(), false)
                }
            },
    ) {
        for (second in 0..(duration / 1_000_000).toInt()) {
            Box(Modifier.offset(x = (second * DP_PER_SECOND).dp)) { if (second % 2 == 0) Label(timecode(second * 1_000_000L), Color(0xFFD4D4D4), 9) }
        }
    }
}

@Composable
private fun Stepper(value: String, less: () -> Unit, more: () -> Unit, extra: @Composable RowScope.() -> Unit = {}) =
    Row(Modifier.fillMaxWidth().background(Bg, RoundedCornerShape(8.dp)), Arrangement.SpaceBetween, Alignment.CenterVertically) {
        Box(Modifier.size(44.dp).clickable(onClick = less), Alignment.Center) { Label("−", size = 18) }
        Label(value)
        Box(Modifier.size(44.dp).clickable(onClick = more), Alignment.Center) { Label("+", size = 18) }
        extra()
    }

@Composable
private fun Editor(state: EditorState, onBack: () -> Unit) {
    val context = LocalContext.current
    val player = remember { CompositionPlayer.Builder(context).build() }
    var position by remember { mutableLongStateOf(0L) }
    var playing by remember { mutableStateOf(false) }
    var lastSeek by remember { mutableLongStateOf(0L) }
    var preparing by remember { mutableStateOf(false) }
    var choosing by remember { mutableStateOf(false) }
    var exporting by remember { mutableStateOf(false) }
    // Leaving would drop the export's result, so Back waits for it to finish.
    BackHandler { if (!exporting) onBack() }
    var result by remember { mutableStateOf<Int?>(null) }
    DisposableEffect(player) { onDispose { player.release() } }
    LaunchedEffect(state.clips, state.texts, state.effects, state.sounds, exporting) {
        // Weak phones have few codecs: the preview gives them up while exporting.
        if (exporting) return@LaunchedEffect player.stop()
        position = position.coerceAtMost(state.duration)
        if (state.clips.isEmpty()) {
            player.stop()
        } else {
            player.pause()
            player.setComposition(composition(state, 960, readexSpan(context)), position / 1000)
            player.prepare()
        }
    }
    LaunchedEffect(player) {
        while (true) {
            playing = player.playWhenReady && player.playbackState != Player.STATE_ENDED
            preparing = player.playbackState == Player.STATE_BUFFERING
            if (player.isPlaying) position = player.currentPosition * 1000
            delay(50)
        }
    }

    val pick = rememberLauncherForActivityResult(OpenDocument()) { uri: Uri? ->
        if (uri == null) return@rememberLauncherForActivityResult
        runCatching { context.contentResolver.takePersistableUriPermission(uri, Intent.FLAG_GRANT_READ_URI_PERMISSION) }
        val info = MediaMetadataRetriever()
        try {
            info.setDataSource(context, uri)
            val ms = info.extractMetadata(MediaMetadataRetriever.METADATA_KEY_DURATION)?.toLongOrNull() ?: 0
            if (ms > 0) {
                if (context.contentResolver.getType(uri)?.startsWith("audio/") == true) state.addAudio(uri, ms * 1000, position) else state.add(uri, ms * 1000)
            }
        } catch (_: RuntimeException) {
            // an unreadable file is left out
        } finally {
            info.release()
        }
    }

    Column(Modifier.fillMaxSize().background(Color.Black).safeDrawingPadding().padding(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
        var title by remember { mutableStateOf(state.name) }
        DisposableEffect(Unit) { onDispose { state.rename(title.trim()) } }
        Box {
            if (title.isEmpty()) Label(stringResource(R.string.project_name), Color(0xFFD4D4D4), 15)
            BasicTextField(
                title, { title = it }, Modifier.fillMaxWidth(),
                textStyle = TextStyle(fontFamily = Readex, color = Color.White, fontSize = 15.sp),
                cursorBrush = SolidColor(Color.White), singleLine = true,
                keyboardOptions = KeyboardOptions(imeAction = ImeAction.Done),
                keyboardActions = KeyboardActions(onDone = { state.rename(title.trim()) }),
            )
        }
        AndroidView(
            factory = { PlayerView(it).apply { useController = false; this.player = player } },
            modifier = Modifier.fillMaxWidth().weight(1f).clip(RoundedCornerShape(8.dp)).background(Bg),
        )
        Row(Modifier.fillMaxWidth(), Arrangement.SpaceBetween, Alignment.CenterVertically) {
            Label(result?.let { stringResource(it) }.orEmpty())
            Action(if (exporting) R.string.exporting else R.string.export, R.drawable.ic_download, !exporting && state.clips.isNotEmpty(), caption = true) {
                exporting = true
                result = null
                player.stop()
                export(context, state) { ok -> exporting = false; result = if (ok) R.string.saved else R.string.failed }
            }
        }
        // Time runs left to right in every language, as on the web.
        CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Ltr) {
            Column(Modifier.fillMaxWidth().background(Bg, RoundedCornerShape(8.dp)).padding(8.dp)) {
                Row(Modifier.fillMaxWidth(), Arrangement.SpaceBetween) {
                    Action(if (playing) R.string.pause else R.string.play, if (playing) R.drawable.ic_pause else R.drawable.ic_play, state.clips.isNotEmpty()) {
                        if (playing) {
                            player.pause()
                        } else {
                            if (player.playbackState == Player.STATE_ENDED || position >= state.duration) {
                                position = 0
                                player.seekTo(0)
                            }
                            player.play()
                        }
                        playing = !playing
                    }
                    Action(R.string.split, R.drawable.ic_split, state.clips.isNotEmpty()) { state.split(position) }
                    Action(R.string.delete, R.drawable.ic_trash, state.selected != null) { state.delete() }
                    Action(R.string.undo, R.drawable.ic_undo) { state.undo() }
                    Action(R.string.redo, R.drawable.ic_redo) { state.redo() }
                }
                Label("${timecode(position)} / ${timecode(state.duration)}" + if (preparing) " …" else "")
                Row {
                Column(Modifier.padding(top = 36.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    TrackCard(R.drawable.ic_text, Amber, 40)
                    TrackCard(R.drawable.ic_sparkles, Crimson, 40)
                    TrackCard(R.drawable.ic_folder, Cyan, 48)
                    TrackCard(R.drawable.ic_music, Green, 40)
                }
                // A swipe scrolls; a tap selects and moves the playhead.
                Box(Modifier.fillMaxWidth().height(224.dp).weight(1f).horizontalScroll(rememberScrollState())) {
                    Box(
                        Modifier.width((state.duration / 1e6 * DP_PER_SECOND).dp + 120.dp).fillMaxHeight().pointerInput(state.clips, state.texts, state.effects, state.sounds) {
                            detectTapGestures { tap ->
                                val at = (tap.x / DP_PER_SECOND.dp.toPx() * 1e6).toLong()
                                val row = if (tap.y < 78.dp.toPx()) state.texts else if (tap.y < 126.dp.toPx()) state.effects else if (tap.y < 178.dp.toPx()) state.clips else state.sounds
                                state.selected = row.find { at >= it.start && at < it.end }?.id
                            }
                        },
                    ) {
                        for (c in state.texts + state.effects + state.clips + state.sounds) key(c) {
                            val words = c.kind == Kind.TEXT
                            var moved by remember { mutableStateOf(0f) }
                            var edge by remember { mutableIntStateOf(0) }
                            val chosen = c.id == state.selected
                            val perUs = DP_PER_SECOND / 1e6f
                            val pxPerUs = with(LocalDensity.current) { perUs.dp.toPx() }
                            val d = state.limit(c, edge, (moved / pxPerUs).toLong())
                            fun Modifier.dragging(which: Int) = pointerInput(c) {
                                detectHorizontalDragGestures(
                                    onDragStart = { edge = which },
                                    onDragEnd = { state.drag(c, which, (moved / pxPerUs).toLong()); moved = 0f },
                                    onDragCancel = { moved = 0f },
                                ) { change, amount -> change.consume(); moved += amount }
                            }
                            val start = if (edge == 2) c.start else c.start + d
                            val length = when (edge) { 1 -> c.duration - d; 2 -> c.duration + d; else -> c.duration }
                            Box(
                                Modifier.offset(x = (start * perUs).dp, y = when (c.kind) { Kind.TEXT -> 36.dp; Kind.EFFECT -> 80.dp; Kind.AUDIO -> 180.dp; else -> 128.dp })
                                    .size((length * perUs).dp, if (c.kind == Kind.VIDEO) 48.dp else 40.dp)
                                    .clip(RoundedCornerShape(6.dp))
                                    .background(when (c.kind) { Kind.TEXT -> Amber; Kind.EFFECT -> Crimson; Kind.AUDIO -> Green; else -> Cyan }.copy(alpha = 0.4f))
                                    .border(2.dp, if (chosen) Color.White else Color.Transparent, RoundedCornerShape(6.dp))
                                    .then(if (chosen) Modifier.dragging(0) else Modifier),
                            ) {
                                if (words) Box(Modifier.padding(horizontal = 20.dp, vertical = 4.dp)) { Label(c.extra["text"] as? String ?: "", size = 11) }
                                if (c.kind == Kind.EFFECT) Box(Modifier.padding(horizontal = 20.dp, vertical = 4.dp)) {
                                    val effect = ((c.extra["effects"] as? List<*>)?.firstOrNull() as? Map<*, *>)?.get("effect") as? String
                                    EFFECT_LABELS[effect?.removePrefix("diamotion.")]?.let { Label(stringResource(it), size = 11) }
                                }
                                if (chosen) {
                                    Box(Modifier.align(Alignment.CenterStart).width(16.dp).fillMaxHeight().background(Color.White).dragging(1))
                                    Box(Modifier.align(Alignment.CenterEnd).width(16.dp).fillMaxHeight().background(Color.White).dragging(2))
                                }
                            }
                        }
                        Ruler(state.duration) { x, settled ->
                            position = x.coerceIn(0, state.duration)
                            // A weak phone cannot decode every step of a drag: seek a few times a second, then exactly.
                            val now = SystemClock.uptimeMillis()
                            if (settled || now - lastSeek > 150) {
                                lastSeek = now
                                player.seekTo(position / 1000)
                            }
                        }
                        Box(Modifier.offset(x = (position / 1e6 * DP_PER_SECOND).dp).width(2.dp).fillMaxHeight().background(Amber))
                    }
                }
                }
            }
        }
        state.effects.find { it.id == state.selected }?.let { clip ->
            val percent = state.intensity(clip)
            Stepper("$percent%", { state.setIntensity(clip, percent - 25) }, { state.setIntensity(clip, percent + 25) })
        }
        state.texts.find { it.id == state.selected }?.let { clip ->
            val size = (state.style(clip)["size"] as? Number)?.toDouble() ?: 0.05
            Stepper(
                "A  ${(size * 100).roundToInt()}",
                { state.setStyle(clip, "size", (size - 0.01).coerceAtLeast(0.02)) },
                { state.setStyle(clip, "size", (size + 0.01).coerceAtMost(0.2)) },
            ) {
                for (hex in listOf("#FFFFFF", "#000000", "#00C2FF", "#FFC200", "#FF002C", "#00FF2C")) {
                    Box(Modifier.size(32.dp).clickable { state.setStyle(clip, "color", hex) }, Alignment.Center) {
                        Box(Modifier.size(20.dp).background(Color(android.graphics.Color.parseColor(hex)), CircleShape).border(1.dp, Raised, CircleShape))
                    }
                }
            }
        }
        state.texts.find { it.id == state.selected }?.let { clip ->
            key(clip.id, clip.extra["text"]) {
                var words by remember { mutableStateOf(clip.extra["text"] as? String ?: "") }
                val focus = LocalFocusManager.current
                // One undo step for the whole edit: kept when "done" is pressed or another clip is chosen.
                DisposableEffect(Unit) { onDispose { state.setText(clip.id, words) } }
                BasicTextField(
                    words, { words = it },
                    Modifier.fillMaxWidth().background(Bg, RoundedCornerShape(8.dp)).padding(14.dp),
                    textStyle = TextStyle(fontFamily = Readex, color = Color.White, fontSize = 14.sp),
                    cursorBrush = SolidColor(Color.White),
                    singleLine = true,
                    keyboardOptions = KeyboardOptions(imeAction = ImeAction.Done),
                    keyboardActions = KeyboardActions(onDone = { state.setText(clip.id, words); focus.clearFocus() }),
                )
            }
        }
        if (choosing) {
            Row(Modifier.fillMaxWidth().background(Bg, RoundedCornerShape(8.dp)), Arrangement.SpaceAround) {
                for ((name, label) in EFFECT_LABELS) Action(label, R.drawable.ic_sparkles, caption = true) { state.addEffect(name, position); choosing = false }
            }
        }
        Row(Modifier.fillMaxWidth().background(Bg, RoundedCornerShape(8.dp)), Arrangement.SpaceAround) {
            val words = stringResource(R.string.text)
            Action(R.string.media, R.drawable.ic_folder, caption = true) { pick.launch(arrayOf("video/*", "audio/*")) }
            Action(R.string.text, R.drawable.ic_text, state.clips.isNotEmpty(), caption = true) { state.addText(position, words) }
            Action(R.string.effects, R.drawable.ic_sparkles, state.clips.isNotEmpty(), caption = true) { choosing = !choosing }
            Action(R.string.nodes, R.drawable.ic_nodes, false, caption = true) {}
        }
    }
}
