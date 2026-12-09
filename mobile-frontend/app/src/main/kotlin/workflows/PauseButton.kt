package com.area.workflows

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import com.area.theme.HookedTheme

@Composable
fun PauseButton(isRunning: Boolean, onClick: () -> Unit, modifier: Modifier = Modifier, size: Dp = 40.dp) {
    val iconColor = HookedTheme.colors.primaryContrast

    Button(
        onClick = onClick,
        modifier = modifier.size(size),
        shape = RoundedCornerShape(8.dp),
        contentPadding = PaddingValues(0.dp),
        colors = ButtonDefaults.buttonColors(
            containerColor = HookedTheme.colors.primary,
            contentColor = iconColor,
        ),
    ) {
        Canvas(
            modifier = Modifier.size(size * 0.45f).semantics {
                    contentDescription = if (isRunning) "Pause workflow" else "Start workflow"
                }
        ) {
            val w = this.size.width
            val h = this.size.height

            if (isRunning) {
                val barWidth = w * 0.32f
                val corner = CornerRadius(barWidth * 0.25f)
                drawRoundRect(iconColor, Offset(0f, 0f), Size(barWidth, h), corner)
                drawRoundRect(iconColor, Offset(w - barWidth, 0f), Size(barWidth, h), corner)
            } else {
                val path = Path().apply {
                    moveTo(w * 0.12f, 0f)
                    lineTo(w, h / 2f)
                    lineTo(w * 0.12f, h)
                    close()
                }
                drawPath(path, iconColor)
            }
        }
    }
}
