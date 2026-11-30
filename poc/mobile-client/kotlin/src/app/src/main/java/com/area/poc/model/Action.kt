package com.area.poc.model

enum class ActionStatus { RUNNING, STOPPED }

data class Action(
    val id: String,
    val name: String,
    val description: String,
    val service: String,
    val status: ActionStatus,
) {
    val isRunning: Boolean get() = status == ActionStatus.RUNNING
}
