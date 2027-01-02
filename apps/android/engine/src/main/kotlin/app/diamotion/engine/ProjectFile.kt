// Reads and writes the web studio's project (schema 3). Fields the app does not use yet are kept untouched.
package app.diamotion.engine

const val SCHEMA_VERSION = 3L

private typealias Obj = Map<String, Any?>

@Suppress("UNCHECKED_CAST")
private fun obj(v: Any?) = v as Obj
private fun list(v: Any?) = (v as List<*>).map(::obj)
private fun long(v: Any?) = (v as Number).toLong()

fun clipOf(o: Obj) = Clip(
    id = o["id"] as String,
    kind = Kind.valueOf((o["kind"] as String).uppercase()),
    start = long(o["start"]),
    duration = long(o["duration"]),
    mediaId = o["mediaId"] as String?,
    sourceStart = o["sourceStart"]?.let(::long) ?: 0,
    speed = (o["speed"] as Number?)?.toDouble() ?: 1.0,
    extra = o - setOf("id", "kind", "start", "duration", "mediaId", "sourceStart", "speed"),
)

private fun Clip.json(): Obj = extra + buildMap {
    put("id", id); put("kind", kind.name.lowercase()); put("start", start); put("duration", duration)
    if (mediaId != null) {
        put("mediaId", mediaId); put("sourceStart", sourceStart)
        put("speed", if (speed % 1.0 == 0.0) speed.toLong() else speed)
    }
}

fun projectOf(text: String): Project {
    val root = obj(Json.parse(text))
    require(long(root["schemaVersion"]) == SCHEMA_VERSION) { "unsupported project version ${root["schemaVersion"]}" }
    return Project(
        tracks = list(root["tracks"]).map { t ->
            Track(t["id"] as String, Kind.valueOf((t["kind"] as String).uppercase()), list(t["clips"]).map(::clipOf), t - setOf("id", "kind", "clips"))
        },
        media = obj(root["media"]).mapValues { obj(it.value)["durationUs"]?.let(::long) },
        extra = root - "tracks",
    )
}

fun Project.toJson(): String = Json.write(
    extra + ("tracks" to tracks.map { t -> t.extra + mapOf("id" to t.id, "kind" to t.kind.name.lowercase(), "clips" to t.clips.map { it.json() }) }),
)
