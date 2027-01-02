package app.diamotion.com

import app.diamotion.engine.Kind
import app.diamotion.engine.projectOf
import java.io.File
import java.util.UUID

data class ProjectInfo(val id: String, val changed: Long, val lengthUs: Long, val name: String, val picture: String?)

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
            val project = runCatching { projectOf(f.readText()) }.getOrNull()
            val clips = project?.tracks?.flatMap { it.clips }.orEmpty()
            val first = clips.filter { it.kind == Kind.VIDEO }.minByOrNull { it.start }?.mediaId
            val media = (project?.extra?.get("media") as? Map<*, *>)?.get(first) as? Map<*, *>
            ProjectInfo(f.nameWithoutExtension, f.lastModified(), clips.maxOfOrNull { it.end } ?: 0, project?.extra?.get("name") as? String ?: "", media?.get("uri") as? String)
        }
        .sortedByDescending { it.changed }
}
