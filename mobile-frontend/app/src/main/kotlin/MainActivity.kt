package com.area

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent

import HomePage
import com.area.theme.HookedTheme

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            HookedTheme {
                HomePage()
            }
        }
    }
}


