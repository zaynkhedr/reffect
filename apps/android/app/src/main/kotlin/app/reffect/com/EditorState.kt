package app.reffect.com

import android.net.Uri
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import app.reffect.engine.Clip
import app.reffect.engine.Command
import app.reffect.engine.History
import app.reffect.engine.Kind
import app.reffect.engine.Project
import app.reffect.engine.SCHEMA_VERSION
import app.reffect.engine.apply
import app.reffect.engine.groupShift
import app.reffect.engine.projectOf
import app.reffect.engine.toJson
import java.io.File
import java.util.UUID

private const val TRACK = "video"
private const val MIN_CLIP = 100_000L

/** The open project: every edit goes through the shared engine's commands, so undo works as on the web. */
class EditorState(private val file: File) {
    private val uris = mutableMapOf<String, Uri>()
    private val lengths = mutableMapOf<String, Long>()
    private val history = History(load())

    var clips by mutableStateOf(listOf<Clip>())
        private set
    var selected by mutableStateOf<String?>(null)

    init { read() }

    private fun load(): Project {
        val saved = runCatching { projectOf(file.readText()) }.getOrNull()
        if (saved != null) {
            (saved.extra["media"] as? Map<*, *>)?.forEach { (id, value) ->
                val media = value as Map<*, *>
                uris[id as String] = Uri.parse(media["uri"] as String)
                lengths[id] = (media["durationUs"] as Number).toLong()
            }
            return saved
        }
        return Project().apply(Command.AddTrack(TRACK, Kind.VIDEO))
    }

    private fun save() {
        val media = uris.mapValues { (id, uri) ->
            mapOf("id" to id, "kind" to "video", "name" to (uri.lastPathSegment ?: id), "durationUs" to lengths[id], "width" to null, "height" to null, "hasAudio" to true, "uri" to uri.toString())
        }
        val extra = mapOf("schemaVersion" to SCHEMA_VERSION, "id" to "local", "name" to "Reffect", "settings" to mapOf("width" to 1080L, "height" to 1920L, "fps" to 30L), "media" to media)
        val next = File(file.path + ".tmp")
        next.writeText(history.present.copy(extra = extra).toJson())
        next.renameTo(file)
    }

    val duration get() = clips.lastOrNull()?.end ?: 0L
    fun uri(clip: Clip) = uris.getValue(clip.mediaId!!)
    fun sourceLength(clip: Clip) = lengths.getValue(clip.mediaId!!)

    private fun refresh() {
        read()
        save()
    }

    private fun read() {
        clips = history.present.tracks.firstOrNull { it.id == TRACK }?.clips.orEmpty()
        if (clips.none { it.id == selected }) selected = null
    }

    private fun id() = UUID.randomUUID().toString()

    fun add(uri: Uri, lengthUs: Long) {
        val media = id()
        uris[media] = uri
        lengths[media] = lengthUs
        history.commit(Command.AddClip(TRACK, Clip(id(), Kind.VIDEO, duration, lengthUs, mediaId = media)))
        refresh()
    }

    /** Cuts the selected clip, or the one under the playhead. */
    fun split(at: Long) {
        val clip = clips.find { at > it.start && at < it.end } ?: return
        history.commit(Command.SplitClip(clip.id, at, id()))
        refresh()
    }

    /** One video track plays end to end for now, so the clips after a deleted one close the gap. */
    fun delete() {
        val gone = clips.find { it.id == selected } ?: return
        val later = clips.filter { it.start >= gone.end }.map { Command.MoveClip(it.id, it.start - gone.duration) }
        history.commit(Command.RemoveClip(gone.id), *later.toTypedArray())
        refresh()
    }

    private fun previousEnd(c: Clip) = clips.filter { it.end <= c.start }.maxOfOrNull { it.end } ?: 0L
    private fun nextStart(c: Clip) = clips.filter { it.start >= c.end }.minOfOrNull { it.start }

    /** Where a drag of [delta] may really take the clip, its start edge or its end edge. */
    fun limit(c: Clip, edge: Int, delta: Long): Long = when (edge) {
        0 -> history.present.groupShift(setOf(c.id), delta)
        1 -> delta.coerceIn(maxOf(previousEnd(c) - c.start, -c.sourceStart), (c.duration - MIN_CLIP).coerceAtLeast(0))
        else -> delta.coerceIn((MIN_CLIP - c.duration).coerceAtMost(0), minOf(nextStart(c)?.minus(c.end) ?: Long.MAX_VALUE, sourceLength(c) - c.sourceStart - c.duration))
    }

    fun drag(c: Clip, edge: Int, delta: Long) {
        val d = limit(c, edge, delta)
        if (d == 0L) return
        history.commit(when (edge) { 0 -> Command.MoveClip(c.id, c.start + d); 1 -> Command.TrimClip(c.id, true, c.start + d); else -> Command.TrimClip(c.id, false, c.end + d) })
        refresh()
    }

    fun undo() { history.undo(); refresh() }
    fun redo() { history.redo(); refresh() }
}
