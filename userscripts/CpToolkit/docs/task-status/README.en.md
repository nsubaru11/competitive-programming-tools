# Task status colors

[Back to the feature list](../../README.en.md#4-feature-list) ・ [日本語](README.md)

> Color tasks in the task list and the Tasks dropdown according to your submission results.

<p><img src="task-status.png" alt="Task status colors"><br><sub>The task list colored by your results.</sub></p>

## How it works

- With the default colors, green means at least one AC or a positive score, and red means all judged submissions scored zero and none was accepted. Submissions made after the contest count, and pending submissions are excluded.
- You need to be signed in to AtCoder. Results are not fetched for the first five minutes of a contest.

<p><img src="task-status-dropdown.png" alt="Colored Tasks dropdown"><br><sub>The Tasks dropdown uses the same colors.</sub></p>

## Detailed settings

| Setting                                                | Default   |
|--------------------------------------------------------|-----------|
| Color for tasks with an AC or a positive score         | `#c3e6cb` |
| Color for attempted tasks with no AC or positive score | `#f5c6cb` |

## Pages

- AtCoder contest pages

## Notes

- On a page opened within the first five minutes of a contest, tasks stay uncolored even after that. Reload the page to color them.
