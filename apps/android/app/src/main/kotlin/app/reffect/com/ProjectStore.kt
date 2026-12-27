package app.reffect.com

import app.reffect.engine.projectOf
import java.io.File
import java.util.UUID

data class ProjectInfo(val id: String, val changed: Long, val lengthUs: Long)

/** One JSON file per project, in the web's format, inside the app's private folder. */
class ProjectStore(private val root: File) {
    private val folder = File(root, "projects").apply { mkdirs() }

    init {
        // The single project of earlier builds becomes the first one in the list.
        val old = File(root, "project.json")
        if (old.exists()) old.renameTo(file(newId()))
    }

    fun newId() = UUID.randomUUID().toString()
    fun file(id: String) = File(folder, "$id.json")
    fun delete(id: String) { file(id).delete() }

    /** Newest first. A file that cannot be read is still listed, so it can be deleted. */
    fun list(): List<ProjectInfo> = folder.listFiles { f -> f.extension == "json" }.orEmpty()
        .map { f ->
            val length = runCatching { projectOf(f.readText()).tracks.flatMap { it.clips }.maxOfOrNull { it.end } }.getOrNull() ?: 0
            ProjectInfo(f.nameWithoutExtension, f.lastModified(), length)
        }
        .sortedByDescending { it.changed }
}
