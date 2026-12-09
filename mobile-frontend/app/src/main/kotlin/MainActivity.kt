package com.area

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent

import HomePage

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            HomePage()
        }
    }
}


