package app.diamotion.engine

import java.io.File
import kotlin.test.Test
import kotlin.test.assertEquals

/** fixtures/edit.json also runs in the web engine's tests. */
class FixtureTest {
    @Suppress("UNCHECKED_CAST")
    @Test fun editGivesTheExpectedProject() {
        val file = generateSequence(File("").absoluteFile) { it.parentFile }.map { File(it, "fixtures/edit.json") }.first { it.exists() }
        val fixture = Json.parse(file.readText()) as Map<String, Any?>
        var project = projectOf(Json.write(fixture["project"]))
        for (c in fixture["commands"] as List<Map<String, Any?>>) {
            val clip = c["clipId"] as String
            fun long(key: String) = c[key] as Long
            project = project.apply(
                when (c["type"]) {
                    "splitClip" -> Command.SplitClip(clip, long("at"), c["newClipId"] as String)
                    "moveClip" -> Command.MoveClip(clip, long("start"), c["trackId"] as String?)
                    "trimClip" -> Command.TrimClip(clip, c["edge"] == "start", long("to"))
                    "removeClip" -> Command.RemoveClip(clip)
                    else -> error("unknown command ${c["type"]}")
                },
            )
        }
        assertEquals(fixture["expected"], Json.parse(project.toJson()))
    }
}
