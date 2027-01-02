package app.diamotion.com

import android.net.Uri
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import app.diamotion.engine.Clip
import app.diamotion.engine.Command
import app.diamotion.engine.History
import app.diamotion.engine.Kind
import app.diamotion.engine.Project
import app.diamotion.engine.SCHEMA_VERSION
import app.diamotion.engine.apply
import app.diamotion.engine.groupShift
import app.diamotion.engine.projectOf
import app.diamotion.engine.toJson
import java.io.File
import java.util.UUID

private const val TRACK = "video"
private const val TEXTS = "text"
private const val EFFECTS = "effects"
private const val AUDIO = "audio"
private const val TEXT_LENGTH = 3_000_000L
private const val MIN_CLIP = 100_000L

/** The open project: every edit goes through the shared engine's commands, so undo works as on the web. */
class EditorState(private val file: File) {
    private val uris = mutableMapOf<String, Uri>()
    private val lengths = mutableMapOf<String, Long>()
    private val audio = mutableSetOf<String>()
    private val history = History(load().let { p -> if (p.tracks.any { it.id == TEXTS }) p else p.apply(Command.AddTrack(TEXTS, Kind.TEXT)) }
        .let { p -> if (p.tracks.any { it.id == EFFECTS }) p else p.apply(Command.AddTrack(EFFECTS, Kind.EFFECT)) }
        .let { p -> if (p.tracks.any { it.id == AUDIO }) p else p.apply(Command.AddTrack(AUDIO, Kind.AUDIO)) })

    var clips by mutableStateOf(listOf<Clip>())
        private set
    var texts by mutableStateOf(listOf<Clip>())
        private set
    var effects by mutableStateOf(listOf<Clip>())
        private set
    var sounds by mutableStateOf(listOf<Clip>())
        private set
    var name by mutableStateOf(history.present.extra["name"] as? String ?: "")
        private set
    var selected by mutableStateOf<String?>(null)

    init {
        read()
        if (!file.exists()) save()
    }

    private fun load(): Project {
        val saved = runCatching { projectOf(file.readText()) }.getOrNull()
        if (saved != null) {
            (saved.extra["media"] as? Map<*, *>)?.forEach { (id, value) ->
                val media = value as Map<*, *>
                uris[id as String] = Uri.parse(media["uri"] as String)
                lengths[id] = (media["durationUs"] as Number).toLong()
                if (media["kind"] == "audio") audio += id
            }
            return saved
        }
        return Project().apply(Command.AddTrack(TRACK, Kind.VIDEO))
    }

    private fun save() {
        val media = uris.mapValues { (id, uri) ->
            mapOf("id" to id, "kind" to if (history.present.tracks.any { t -> t.kind == Kind.AUDIO && t.clips.any { it.mediaId == id } } || id in audio) "audio".also { audio += id } else "video", "name" to (uri.lastPathSegment ?: id), "durationUs" to lengths[id], "width" to null, "height" to null, "hasAudio" to true, "uri" to uri.toString())
        }
        val extra = mapOf("schemaVersion" to SCHEMA_VERSION, "id" to file.nameWithoutExtension, "name" to name, "settings" to mapOf("width" to 1080L, "height" to 1920L, "fps" to 30L), "media" to media)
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
        texts = history.present.tracks.firstOrNull { it.id == TEXTS }?.clips.orEmpty()
        effects = history.present.tracks.firstOrNull { it.id == EFFECTS }?.clips.orEmpty()
        sounds = history.present.tracks.firstOrNull { it.id == AUDIO }?.clips.orEmpty()
        if ((clips + texts + effects + sounds).none { it.id == selected }) selected = null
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
        val clip = (texts + effects + sounds + clips).filter { at > it.start && at < it.end }.let { under -> under.find { it.id == selected } ?: under.lastOrNull() } ?: return
        history.commit(Command.SplitClip(clip.id, at, id()))
        refresh()
    }

    /** One video track plays end to end for now, so the clips after a deleted one close the gap. */
    fun delete() {
        if ((texts + effects + sounds).any { it.id == selected }) {
            history.commit(Command.RemoveClip(selected!!))
            return refresh()
        }
        val gone = clips.find { it.id == selected } ?: return
        val later = clips.filter { it.start >= gone.end }.map { Command.MoveClip(it.id, it.start - gone.duration) }
        history.commit(Command.RemoveClip(gone.id), *later.toTypedArray())
        refresh()
    }

    private fun row(c: Clip) = when (c.kind) { Kind.TEXT -> texts; Kind.EFFECT -> effects; Kind.AUDIO -> sounds; else -> clips }
    private fun previousEnd(c: Clip) = row(c).filter { it.end <= c.start }.maxOfOrNull { it.end } ?: 0L
    private fun nextStart(c: Clip) = row(c).filter { it.start >= c.end }.minOfOrNull { it.start }

    /** Where a drag of [delta] may really take the clip, its start edge or its end edge. */
    fun limit(c: Clip, edge: Int, delta: Long): Long = when (edge) {
        0 -> history.present.groupShift(setOf(c.id), delta)
        1 -> {
            val least = previousEnd(c) - c.start
            delta.coerceIn(if (c.mediaId == null) least else maxOf(least, -c.sourceStart), (c.duration - MIN_CLIP).coerceAtLeast(0))
        }
        else -> {
            val room = nextStart(c)?.minus(c.end) ?: Long.MAX_VALUE
            val most = if (c.mediaId == null) room else minOf(room, sourceLength(c) - c.sourceStart - c.duration)
            delta.coerceIn((MIN_CLIP - c.duration).coerceAtMost(0), most.coerceAtLeast(0))
        }
    }

    /** Three seconds of text at the playhead, or in the next free place after it; written as the web writes it. */
    fun addText(at: Long, words: String) {
        var start = at
        for (t in texts) if (start < t.end && t.start < start + TEXT_LENGTH) start = t.end
        val extra = mapOf(
            "text" to words,
            "style" to mapOf("fontFamily" to "Readex Pro", "size" to 0.05, "weight" to 600L, "color" to "#FFFFFF", "align" to "center", "background" to null),
            "transform" to mapOf("x" to 0L, "y" to 0L, "scale" to 1L, "rotation" to 0L, "opacity" to 1L),
        )
        val clip = Clip(id(), Kind.TEXT, start, TEXT_LENGTH, extra = extra)
        history.commit(Command.AddClip(TEXTS, clip))
        refresh()
        selected = clip.id
    }

    /** Sound at the playhead, or in the next free place after it. */
    fun addAudio(uri: Uri, lengthUs: Long, at: Long) {
        var start = at
        for (s in sounds) if (start < s.end && s.start < start + lengthUs) start = s.end
        val media = id()
        uris[media] = uri
        lengths[media] = lengthUs
        val clip = Clip(id(), Kind.AUDIO, start, lengthUs, mediaId = media, extra = mapOf("volume" to 1L))
        history.commit(Command.AddClip(AUDIO, clip))
        refresh()
        selected = clip.id
    }

    fun rename(to: String) {
        if (to == name) return
        name = to
        save()
    }

    /** A three-second effect layer, as the web adds it. */
    fun addEffect(name: String, at: Long) {
        var start = at
        for (e in effects) if (start < e.end && e.start < start + TEXT_LENGTH) start = e.end
        val effect = mapOf("id" to id(), "effect" to "diamotion.$name", "enabled" to true, "version" to "1.0.0", "params" to mapOf("intensity" to 100L))
        val clip = Clip(id(), Kind.EFFECT, start, TEXT_LENGTH, extra = mapOf("effects" to listOf(effect)))
        history.commit(Command.AddClip(EFFECTS, clip))
        refresh()
        selected = clip.id
    }

    fun style(clip: Clip) = clip.extra["style"] as? Map<*, *> ?: emptyMap<String, Any?>()
    fun intensity(clip: Clip) = (((clip.extra["effects"] as? List<*>)?.firstOrNull() as? Map<*, *>)?.get("params") as? Map<*, *>)?.get("intensity").let { (it as? Number)?.toLong() ?: 100 }

    fun setStyle(clip: Clip, key: String, value: Any) {
        history.commit(Command.SetField(clip.id, "style", style(clip) + (key to value)))
        refresh()
    }

    /** 0 to 200 percent, the web's range. */
    fun setIntensity(clip: Clip, percent: Long) {
        val effects = (clip.extra["effects"] as? List<*>).orEmpty().map { e ->
            val effect = e as Map<*, *>
            effect + ("params" to ((effect["params"] as Map<*, *>) + ("intensity" to percent.coerceIn(0, 200))))
        }
        history.commit(Command.SetField(clip.id, "effects", effects))
        refresh()
    }

    fun setText(clipId: String, words: String) {
        val old = texts.find { it.id == clipId } ?: return
        if (words == old.extra["text"]) return
        history.commit(Command.SetText(clipId, words))
        refresh()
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
