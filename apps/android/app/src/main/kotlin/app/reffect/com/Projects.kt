package app.reffect.com

import android.text.format.DateUtils
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

private fun style(size: Int, color: Long = 0xFFFFFFFF) = TextStyle(color = Color(color), fontSize = size.sp)

@Composable
private fun Pill(text: String, back: Long, ink: Long, onClick: () -> Unit) =
    Box(Modifier.heightIn(min = 48.dp).background(Color(back), RoundedCornerShape(24.dp)).clickable(onClick = onClick).padding(horizontal = 20.dp), Alignment.Center) {
        BasicText(text, style = style(14, ink))
    }

/** The first screen, as on the web: every saved project, newest first. */
@Composable
fun Projects(store: ProjectStore, open: (String) -> Unit) {
    var projects by remember { mutableStateOf(store.list()) }
    var asking by remember { mutableStateOf<String?>(null) }
    Column(Modifier.fillMaxSize().background(Color.Black).safeDrawingPadding().padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Row(Modifier.fillMaxWidth(), Arrangement.SpaceBetween, Alignment.CenterVertically) {
            BasicText(stringResource(R.string.projects), style = style(22))
            Pill("+  " + stringResource(R.string.new_project), 0xFFFFFFFF, 0xFF000000) { open(store.newId()) }
        }
        LazyColumn(verticalArrangement = Arrangement.spacedBy(8.dp)) {
            items(projects, key = { it.id }) { p ->
                Column(Modifier.fillMaxWidth().background(Color(0xFF262626), RoundedCornerShape(12.dp)).clickable { open(p.id) }.padding(16.dp)) {
                    Row(Modifier.fillMaxWidth(), Arrangement.SpaceBetween, Alignment.CenterVertically) {
                        Column {
                            BasicText(DateUtils.getRelativeTimeSpanString(p.changed).toString(), style = style(15))
                            val seconds = p.lengthUs / 1_000_000
                            BasicText("%d:%02d".format(seconds / 60, seconds % 60), style = style(12, 0xFFD4D4D4))
                        }
                        Box(Modifier.size(48.dp).clickable { asking = p.id }, Alignment.Center) {
                            Image(painterResource(R.drawable.ic_trash), stringResource(R.string.delete), Modifier.size(20.dp))
                        }
                    }
                    if (asking == p.id) {
                        BasicText(stringResource(R.string.delete_project), Modifier.padding(vertical = 8.dp), style = style(13, 0xFFD4D4D4))
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            Pill(stringResource(R.string.cancel), 0xFF404040, 0xFFFFFFFF) { asking = null }
                            Pill(stringResource(R.string.delete), 0xFFFF002C, 0xFFFFFFFF) {
                                store.delete(p.id)
                                projects = store.list()
                                asking = null
                            }
                        }
                    }
                }
            }
        }
    }
}
