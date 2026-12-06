# Lap times in standings

[Back to the feature list](../../README.en.md#4-feature-list) ・ [日本語](standings-lap.md)

> Show the time since the previous AC beside or below each solve time in the standings.

<p><img src="../images/standings-lap.png" alt="Lap times in standings"><br><sub>The score and task columns of the standings. The time in parentheses beside each solve time is the time since the previous AC.</sub></p>

## How it works

- For each participant, solved tasks are ordered by time and the time since the previous AC is shown as "48:33 (12:05)". The first one counts from the start.
- “Lap time position” in the advanced settings puts it beside the solve time (default) or below it. Beside widens the columns, so the standings may overflow horizontally depending on the window width. Below keeps the column width and makes the rows taller.
- It includes time spent on other tasks, so it is not necessarily the time spent on that task. Tasks with partial scores count as well.
- Nothing is shown for contests whose ID starts with `ahc`.

## Pages

- AtCoder standings and virtual standings
