# Submission notifications

[Back to the feature list](../../README.en.md#4-feature-list) ・ [日本語](result-notifier.md)

> Receive a notification when judging finishes.

## How it works

- Tracking starts when the script finds a submission waiting for judgement. How it finds one depends on the site (see [Supported sites](#supported-sites)). Keep at least one tab of that site open to receive the verdict.
- Results appear on the site's page. If you switch tabs or apps, you can also receive a desktop notification.
- AC is green, wrong verdicts such as WA and TLE are orange, and others such as partial scores or internal errors are gray.
- Tracking stops after 30 minutes.

## Supported sites

| Site            | What starts tracking                                                        | Polling interval                      |
|-----------------|-----------------------------------------------------------------------------|---------------------------------------|
| AtCoder         | A pending submission appears on My Submissions                              | Set by the site (at least one second) |
| Codeforces      | You press a submit button, or your pending submission is listed             | 3 seconds                             |
| AOJ             | You press the submit button on a problem page                               | 2 seconds                             |
| yukicoder       | You press the submit button, or you view your pending submission            | 2 seconds                             |
| Library Checker | You press the submit button on a problem page and reach the submission page | 2 seconds                             |

On AOJ and Codeforces, the script looks for the record created after you pressed the submit button, so you are notified even if judging has finished before the next page opens. It gives up if no record appears within three minutes. On yukicoder, your own submission page opened within one minute of pressing the button is reported even if it has already been judged.

paiza is not supported. Sites other than AtCoder have not been verified with real submissions yet.

<p><img src="../images/result-notifier-toast.png" alt="Submission notification" width="480"><br><sub>An on-page notification. The task name links to the submission details.</sub></p>

## Detailed settings

| Setting                                                   | Default                |
|-----------------------------------------------------------|------------------------|
| Use desktop notifications while you are away from the site | On                     |
| On-page notifications                                     | Use the common setting |
| Notification design (Tile, Badge, Band)                   | Tile                   |

<p><img src="../images/result-notifier.png" alt="Submission notification settings"><br><sub>The detailed settings of submission notifications.</sub></p>

## Pages

- All AtCoder, Codeforces, AOJ, and Library Checker pages
- Problem and submission pages on yukicoder
