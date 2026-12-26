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
import java.util.UUID

private const val TRACK = "video"

/** The open project: every edit goes through the shared engine's commands, so undo works as on the web. */
class EditorState {
    private val history = History(Project()).apply { commit(Command.AddTrack(TRACK, Kind.VIDEO)) }
    private val uris = mutableMapOf<String, Uri>()
    private val lengths = mutableMapOf<String, Long>()

    var clips by mutableStateOf(listOf<Clip>())
        private set
    var selected by mutableStateOf<String?>(null)

    val duration get() = clips.lastOrNull()?.end ?: 0L
    fun uri(clip: Clip) = uris.getValue(clip.mediaId!!)
    fun sourceLength(clip: Clip) = lengths.getValue(clip.mediaId!!)

    private fun refresh() {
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

    // The first step, adding the track, is never undone.
    fun undo() { history.undo(); if (history.present.tracks.isEmpty()) history.redo(); refresh() }
    fun redo() { history.redo(); refresh() }
}
