package app.diamotion.engine

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith

class EngineTest {
    private fun video(id: String, start: Long, duration: Long = 10) = Clip(id, Kind.VIDEO, start, duration, mediaId = "m")
    private fun history() = History(Project(media = mapOf("m" to 100L))).apply {
        commit(Command.AddTrack("v", Kind.VIDEO), Command.AddClip("v", video("a", 0)), Command.AddClip("v", video("b", 30)))
    }
    private fun History.clips() = present.tracks.single().clips

    @Test fun splitKeepsTheSourceContinuous() {
        val h = history().apply { commit(Command.SplitClip("a", 4, "a2")) }
        assertEquals(listOf(0L, 4L, 30L), h.clips().map { it.start })
        assertEquals(4L, h.clips()[1].sourceStart)
    }

    @Test fun refusesOverlapAndKeepsTheProject() {
        val h = history()
        val before = h.present
        assertEquals("overlap", assertFailsWith<Refused> { h.commit(Command.RemoveClip("a"), Command.MoveClip("b", -0L), Command.AddClip("v", video("c", 5))) }.code)
        assertEquals(before, h.present)
    }

    @Test fun trimCannotPassTheEndOfTheSource() {
        assertEquals("out-of-source", assertFailsWith<Refused> { history().commit(Command.TrimClip("b", false, 200)) }.code)
    }

    @Test fun undoAndRedo() {
        val h = history().apply { commit(Command.RemoveClip("a")) }
        h.undo(); assertEquals(2, h.clips().size)
        h.redo(); assertEquals(1, h.clips().size)
    }

    @Test fun groupStopsAtZeroAndAtNeighbours() {
        val p = history().present
        assertEquals(0L, p.groupShift(setOf("a", "b"), -5))
        assertEquals(20L, p.groupShift(setOf("a"), 22))
    }
}
