# Submission notifications

[Back to the feature list](../../README.en.md#4-feature-list) ・ [日本語](result-notifier.md)

> Receive a notification when judging finishes.

## How it works

- This feature adds notifications to sites that have none. Codeforces and yukicoder show their own, so use [Submission notification design](notification-design.en.md) to change how those look.
- Tracking starts when the script finds a submission waiting for judgement. How it finds one depends on the site (see [Supported sites](#supported-sites)). Keep at least one tab of that site open to receive the verdict.
- Results appear on the site's page. If you switch tabs or apps, you can also receive a desktop notification.
- AC is green, wrong verdicts such as WA and TLE are orange, and others such as partial scores or internal errors are gray.
- Tracking stops after 30 minutes.

## Supported sites

| Site            | Default | What starts tracking                                                        | Polling interval                      |
|-----------------|---------|-----------------------------------------------------------------------------|---------------------------------------|
| AtCoder         | On      | A pending submission appears on My Submissions                              | Set by the site (at least one second) |
| AOJ             | Off     | You press the submit button on a problem page                               | 2 seconds                             |
| Library Checker | Off     | You press the submit button on a problem page and reach the submission page | 2 seconds                             |

On AOJ, the script looks for the record created after you pressed the submit button, so you are notified even if judging has finished before the next page opens. It gives up if no record appears within three minutes. AOJ can also send its own notifications to people who allow browser notifications; whether verdicts are sent that way has not been checked.

paiza is not supported. Sites other than AtCoder have not been verified with real submissions yet.

## Notification designs

The same AC and WA notifications in the three designs (the images show replaced yukicoder notifications; the look is the same). The task name links to the submission.

<p><img src="../images/result-notifier-toast-tile.png" alt="Tile design"><br><sub>Tile (default): the verdict in a large tile on the left.</sub></p>

<p><img src="../images/result-notifier-toast-badge.png" alt="Badge design"><br><sub>Badge: a verdict label before the task name.</sub></p>

<p><img src="../images/result-notifier-toast-band.png" alt="Band design"><br><sub>Band: the verdict on a coloured bar at the top.</sub></p>

## Detailed settings

| Setting                                                   | Default                |
|-----------------------------------------------------------|------------------------|
| Use desktop notifications while you are away from the site | On                     |
| On-page notifications                                     | Use the common setting |
| Notification size                                         | Use the common setting |
| Notification design (Tile, Badge, Band)                   | Tile                   |

<p><img src="../images/result-notifier.png" alt="Submission notification settings"><br><sub>The detailed settings of submission notifications.</sub></p>

## Pages

- All AtCoder, AOJ, and Library Checker pages
