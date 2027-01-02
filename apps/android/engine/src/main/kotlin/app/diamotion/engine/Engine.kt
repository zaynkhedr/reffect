// Mirrors packages/engine/src/core (schema 3). Times are whole microseconds.
package app.diamotion.engine

import kotlin.math.abs
import kotlin.math.roundToLong

enum class Kind { VIDEO, AUDIO, TEXT, EFFECT }

data class Clip(
    val id: String, val kind: Kind, val start: Long, val duration: Long,
    val mediaId: String? = null, val sourceStart: Long = 0, val speed: Double = 1.0, val text: String? = null,
    val extra: Map<String, Any?> = emptyMap(),
) {
    val end get() = start + duration
}

data class Track(val id: String, val kind: Kind, val clips: List<Clip> = emptyList(), val extra: Map<String, Any?> = emptyMap())

/** [media] holds each source's length, or null when it has none (a still picture). */
data class Project(val tracks: List<Track> = emptyList(), val media: Map<String, Long?> = emptyMap(), val extra: Map<String, Any?> = emptyMap())

sealed interface Command {
    data class AddTrack(val id: String, val kind: Kind) : Command
    data class RemoveTrack(val trackId: String) : Command
    data class AddClip(val trackId: String, val clip: Clip) : Command
    data class RemoveClip(val clipId: String) : Command
    data class MoveClip(val clipId: String, val start: Long, val trackId: String? = null) : Command
    data class TrimClip(val clipId: String, val atStart: Boolean, val to: Long) : Command
    data class SetText(val clipId: String, val text: String) : Command
    /** A field this engine keeps as it is (style, effects): replaced whole. */
    data class SetField(val clipId: String, val key: String, val value: Any?) : Command
    data class SplitClip(val clipId: String, val at: Long, val newClipId: String) : Command
}

class Refused(val code: String) : IllegalArgumentException(code)

private fun check(ok: Boolean, code: String) { if (!ok) throw Refused(code) }

private fun Project.track(id: String) = tracks.find { it.id == id } ?: throw Refused("not-found")
private fun Project.owner(clipId: String) = tracks.find { t -> t.clips.any { it.id == clipId } } ?: throw Refused("not-found")
private fun Project.has(clipId: String) = tracks.any { t -> t.clips.any { it.id == clipId } }
private fun Project.put(track: Track) = copy(tracks = tracks.map { if (it.id == track.id) track.copy(clips = track.clips.sortedBy(Clip::start)) else it })

private fun Project.fits(track: Track, clip: Clip) {
    check(clip.start >= 0 && clip.duration > 0, "invalid-argument")
    check(track.clips.none { it.id != clip.id && it.start < clip.end && clip.start < it.end }, "overlap")
    val length = media[clip.mediaId ?: return] ?: return
    check(clip.sourceStart >= 0 && clip.sourceStart + (clip.duration * clip.speed).roundToLong() <= length, "out-of-source")
}

fun Project.apply(command: Command): Project = when (command) {
    is Command.AddTrack -> {
        check(tracks.none { it.id == command.id }, "duplicate-id")
        copy(tracks = tracks + Track(command.id, command.kind, extra = mapOf("muted" to false, "hidden" to false)))
    }
    is Command.RemoveTrack -> { track(command.trackId); copy(tracks = tracks.filter { it.id != command.trackId }) }
    is Command.AddClip -> {
        val track = track(command.trackId)
        check(track.kind == command.clip.kind, "kind-mismatch")
        check(!has(command.clip.id), "duplicate-id")
        fits(track, command.clip)
        put(track.copy(clips = track.clips + command.clip))
    }
    is Command.RemoveClip -> owner(command.clipId).let { t -> put(t.copy(clips = t.clips.filter { it.id != command.clipId })) }
    is Command.SetText -> owner(command.clipId).let { t ->
        put(t.copy(clips = t.clips.map { if (it.id == command.clipId) it.copy(extra = it.extra + ("text" to command.text)) else it }))
    }
    is Command.SetField -> owner(command.clipId).let { t ->
        put(t.copy(clips = t.clips.map { if (it.id == command.clipId) it.copy(extra = it.extra + (command.key to command.value)) else it }))
    }
    is Command.MoveClip -> {
        val from = owner(command.clipId)
        val to = command.trackId?.let(::track) ?: from
        val moved = from.clips.first { it.id == command.clipId }.copy(start = command.start)
        check(to.kind == moved.kind, "kind-mismatch")
        fits(to, moved)
        val cleared = put(from.copy(clips = from.clips.filter { it.id != moved.id }))
        cleared.track(to.id).let { cleared.put(it.copy(clips = it.clips + moved)) }
    }
    is Command.TrimClip -> {
        val track = owner(command.clipId)
        val c = track.clips.first { it.id == command.clipId }
        val trimmed = if (command.atStart) {
            val delta = command.to - c.start
            val source = if (c.mediaId == null) c.sourceStart else c.sourceStart + (delta * c.speed).roundToLong()
            c.copy(start = command.to, duration = c.duration - delta, sourceStart = source)
        } else {
            c.copy(duration = command.to - c.start)
        }
        fits(track, trimmed)
        put(track.copy(clips = track.clips.map { if (it.id == c.id) trimmed else it }))
    }
    is Command.SplitClip -> {
        val track = owner(command.clipId)
        val c = track.clips.first { it.id == command.clipId }
        check(!has(command.newClipId), "duplicate-id")
        check(command.at > c.start && command.at < c.end, "invalid-argument")
        val source = if (c.mediaId == null) c.sourceStart else c.sourceStart + ((command.at - c.start) * c.speed).roundToLong()
        // A cut is not a fade: the new edges are clean.
        val left = c.copy(duration = command.at - c.start, extra = if (c.mediaId == null) c.extra else c.extra - "fadeOut")
        val right = c.copy(id = command.newClipId, start = command.at, duration = c.end - command.at, sourceStart = source, extra = if (c.mediaId == null) c.extra else c.extra - "fadeIn")
        put(track.copy(clips = track.clips.flatMap { if (it.id == c.id) listOf(left, right) else listOf(it) }))
    }
}

/** Undo and redo over whole projects; a list of commands is one step, and all of them apply or none. */
class History(initial: Project, private val limit: Int = 100) {
    private val past = ArrayDeque<Project>()
    private val future = ArrayDeque<Project>()
    var present = initial
        private set

    fun commit(vararg commands: Command) {
        val next = commands.fold(present) { p, c -> p.apply(c) }
        past.addLast(present)
        if (past.size > limit) past.removeFirst()
        future.clear()
        present = next
    }

    fun undo() { past.removeLastOrNull()?.let { future.addLast(present); present = it } }
    fun redo() { future.removeLastOrNull()?.let { past.addLast(present); present = it } }
}

/** The shift nearest to [wanted] that keeps the clips in [ids] at or after zero and off the ones that stay put. */
fun Project.groupShift(ids: Set<String>, wanted: Long): Long {
    var min = Long.MIN_VALUE
    val blocked = mutableListOf<Pair<Long, Long>>()
    for (track in tracks) for (clip in track.clips.filter { it.id in ids }) {
        min = maxOf(min, -clip.start)
        track.clips.filter { it.id !in ids }.forEach { blocked += (it.start - clip.end) to (it.end - clip.start) }
    }
    val places = listOf(wanted, min, 0L) + blocked.flatMap { listOf(it.first, it.second) }
    return places.filter { d -> d >= min && blocked.all { d <= it.first || d >= it.second } }.minByOrNull { abs(it - wanted) } ?: 0
}
