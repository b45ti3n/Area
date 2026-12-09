import androidx.compose.runtime.Composable
import com.area.R
import androidx.compose.foundation.Image
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.width
import androidx.compose.ui.Alignment
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.res.imageResource

import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AccountCircle
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Scaffold
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.ui.graphics.Color
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.filled.Search
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.OutlinedTextField
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.FilterQuality
import androidx.compose.ui.unit.dp
import java.nio.file.WatchEvent

@Composable
fun HomePage() {
    Scaffold(
        topBar = {
            HomeTopBar(
                onSettingsClick = {},
                onLogoutClick = {}
            )
        }
    ) { innerPadding ->
        Column(modifier = Modifier
            .fillMaxSize()
            .padding(innerPadding)) {
            DataOverview()
            WorkflowSearchBar()
            WorkflowCardsList()
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun HomeTopBar(
    onSettingsClick: () -> Unit,
    onLogoutClick: () -> Unit,
){
    var menuOpen by remember {mutableStateOf(false)}

    TopAppBar(
        title = {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Image(
                    bitmap = ImageBitmap.imageResource(R.drawable.logo),
                    contentDescription = "Hooked logo",
                    filterQuality = FilterQuality.High,
                    modifier = Modifier.height(32.dp)
                )
                Spacer(modifier = Modifier.width(8.dp))
                Text("Hooked")
            }
        },
        actions = {
            Box {
                IconButton(onClick = {menuOpen = true}) {
                    Icon(Icons.Filled.AccountCircle, contentDescription = "Profile")
                }
                DropdownMenu(
                    expanded = menuOpen,
                    onDismissRequest = {menuOpen = false}
                ) {
                    DropdownMenuItem(
                        text = {Text("Settings")},
                        onClick = {
                            menuOpen = false
                            onSettingsClick()
                        }
                    )
                    DropdownMenuItem(
                        text = {Text("Logout")},
                        onClick = {
                            menuOpen = false
                            onLogoutClick()
                        }
                    )
                }
            }
        }
    )
}

@Composable
fun DataOverview() {
    Box(modifier = Modifier
        .fillMaxWidth()
        .padding(15.dp)
        .background(Color.Blue.copy(alpha = 0.1f), RoundedCornerShape(10.dp))
        .padding(15.dp)
    ) {
        Column {
            Text("Total of 0 workflows")
            Text("0 running, 0 paused")
        }
    }
}

@Composable
fun WorkflowSearchBar() {
        OutlinedTextField(
            modifier = Modifier.fillMaxWidth().padding(15.dp),
            shape = RoundedCornerShape(30.dp),
            value = "",
            onValueChange = {},
            placeholder = {Text("Search by name or services")},
            singleLine = true,
            leadingIcon = {Icon(Icons.Filled.Search, contentDescription = null)})
}

@Composable
fun WorkflowCardsList()
{
    LazyColumn(modifier = Modifier.background(Color.Blue)) {
    }
}