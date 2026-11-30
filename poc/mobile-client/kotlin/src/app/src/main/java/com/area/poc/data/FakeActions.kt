package com.area.poc.data

import com.area.poc.model.Action
import com.area.poc.model.ActionStatus

val fakeActions = listOf(
    Action(
        id = "1",
        name = "New email → Discord message",
        description = "Post a Discord message when a new email arrives in Gmail.",
        service = "Gmail",
        status = ActionStatus.RUNNING,
    ),
    Action(
        id = "2",
        name = "GitHub push → Slack alert",
        description = "Notify the team channel on every push to main.",
        service = "GitHub",
        status = ActionStatus.STOPPED,
    ),
    Action(
        id = "3",
        name = "Every morning → Weather report",
        description = "Send the weather forecast at 8:00 every day.",
        service = "Timer",
        status = ActionStatus.STOPPED,
    ),
)
