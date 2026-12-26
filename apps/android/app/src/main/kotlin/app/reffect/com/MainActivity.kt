package app.reffect.com

import android.media.MediaMetadataRetriever
import android.net.Uri
import android.os.Bundle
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

class MainActivity : ComponentActivity() {
    private val state by lazy { EditorState() }

    override fun onCreate(saved: Bundle?) {
        super.onCreate(saved)
        setContent { Editor(state) }
    }
}

private fun composition(state: EditorState): Composition {
    val items = state.clips.map { c ->
        val media = MediaItem.Builder().setUri(state.uri(c)).setClippingConfiguration(
            MediaItem.ClippingConfiguration.Builder().setStartPositionUs(c.sourceStart).setEndPositionUs(c.sourceStart + c.duration).build(),
        ).build()
        EditedMediaItem.Builder(media).setDurationUs(state.sourceLength(c))
            .setEffects(Effects(emptyList(), listOf(Presentation.createForHeight(540)))).build()
    }
    return Composition.Builder(EditedMediaItemSequence.withAudioAndVideoFrom(items)).build()
}

@Composable
private fun Label(text: String, color: Color = Color.White, size: Int = 12) = BasicText(text, style = TextStyle(color = color, fontSize = size.sp))

@Composable
private fun Action(label: Int, enabled: Boolean = true, onClick: () -> Unit) =
    Box(Modifier.heightIn(min = 48.dp).clickable(enabled = enabled, onClick = onClick).padding(horizontal = 10.dp), Alignment.Center) {
        Label(stringResource(label), if (enabled) Color.White else Raised)
    }

@Composable
private fun Editor(state: EditorState) {
    val context = LocalContext.current
    val player = remember { CompositionPlayer.Builder(context).build() }
    var position by remember { mutableLongStateOf(0L) }
    var playing by remember { mutableStateOf(false) }
    DisposableEffect(player) { onDispose { player.release() } }
    LaunchedEffect(state.clips) {
        position = position.coerceAtMost(state.duration)
        if (state.clips.isEmpty()) {
            player.stop()
        } else {
            player.setComposition(composition(state), position / 1000)
            player.prepare()
        }
    }
    LaunchedEffect(player) {
        while (true) {
            playing = player.isPlaying
            if (playing) position = player.currentPosition * 1000
            delay(50)
        }
    }

    val pick = rememberLauncherForActivityResult(OpenDocument()) { uri: Uri? ->
        if (uri == null) return@rememberLauncherForActivityResult
        val info = MediaMetadataRetriever()
        try {
            info.setDataSource(context, uri)
            val ms = info.extractMetadata(MediaMetadataRetriever.METADATA_KEY_DURATION)?.toLongOrNull() ?: 0
            if (ms > 0) state.add(uri, ms * 1000)
        } catch (_: RuntimeException) {
            // an unreadable file is left out
        } finally {
            info.release()
        }
    }

    Column(Modifier.fillMaxSize().background(Color.Black).safeDrawingPadding().padding(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
        AndroidView(
            factory = { PlayerView(it).apply { useController = false; this.player = player } },
            modifier = Modifier.fillMaxWidth().weight(1f).clip(RoundedCornerShape(8.dp)).background(Bg),
        )
        // Time runs left to right in every language, as on the web.
        CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Ltr) {
            Column(Modifier.fillMaxWidth().background(Bg, RoundedCornerShape(8.dp)).padding(8.dp)) {
                Row(Modifier.fillMaxWidth(), Arrangement.SpaceBetween) {
                    Action(if (playing) R.string.pause else R.string.play, state.clips.isNotEmpty()) { if (playing) player.pause() else player.play() }
                    Action(R.string.split, state.clips.isNotEmpty()) { state.split(position) }
                    Action(R.string.delete, state.selected != null) { state.delete() }
                    Action(R.string.undo) { state.undo() }
                    Action(R.string.redo) { state.redo() }
                }
                Label("%.2f / %.2f".format(position / 1e6, state.duration / 1e6))
                // A swipe scrolls; a tap selects and moves the playhead.
                Box(Modifier.fillMaxWidth().height(72.dp).horizontalScroll(rememberScrollState())) {
                    Box(
                        Modifier.width((state.duration / 1e6 * DP_PER_SECOND).dp + 120.dp).fillMaxHeight().pointerInput(state.clips) {
                            detectTapGestures { tap ->
                                position = (tap.x / DP_PER_SECOND.dp.toPx() * 1e6).toLong().coerceIn(0, state.duration)
                                state.selected = state.clips.find { position >= it.start && position < it.end }?.id
                                player.seekTo(position / 1000)
                            }
                        },
                    ) {
                        for (c in state.clips) {
                            Box(
                                Modifier.offset(x = (c.start / 1e6 * DP_PER_SECOND).dp, y = 12.dp)
                                    .size((c.duration / 1e6 * DP_PER_SECOND).dp, 48.dp)
                                    .clip(RoundedCornerShape(6.dp))
                                    .background(Cyan.copy(alpha = 0.4f))
                                    .border(2.dp, if (c.id == state.selected) Color.White else Color.Transparent, RoundedCornerShape(6.dp)),
                            )
                        }
                        Box(Modifier.offset(x = (position / 1e6 * DP_PER_SECOND).dp).width(2.dp).fillMaxHeight().background(Amber))
                    }
                }
            }
        }
        Row(Modifier.fillMaxWidth().background(Bg, RoundedCornerShape(8.dp)), Arrangement.SpaceAround) {
            Action(R.string.media) { pick.launch(arrayOf("video/*")) }
            Action(R.string.text, false) {}
            Action(R.string.effects, false) {}
            Action(R.string.nodes, false) {}
        }
    }
}
