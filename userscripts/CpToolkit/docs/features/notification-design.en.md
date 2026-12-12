# Submission notification design

[Back to the feature list](../../README.en.md#4-feature-list) ・ [日本語](notification-design.md)

> Replace the verdict notification the site itself shows with the CP Toolkit design.

<p><img src="../images/notification-design-before.png" alt="The notification yukicoder shows"><br><sub>The notification yukicoder shows on its own.</sub></p>

## How it works

- Codeforces and yukicoder show their own verdict notifications. When this feature is on, it hides them and shows the same content in the design of [Submission notifications](result-notifier.en.md). It is off by default, and the site's notification is left as it is while it is off.
- Notifications appear when the site's own notification does. Nothing appears where the site shows none. For example, yukicoder reloads the page instead of notifying you while the submission's own page is open.
- When a notification appears, the script shows what it said right away. It then reads the submission record and, once it finds the task name, running time and memory, updates the same notification. On Codeforces it reads your submission list, up to three times with short pauses while the verdict is still pending there. On yukicoder it reads the submission's page once. If it cannot, the first content stays. Desktop notifications cannot be updated, so they are sent after the record has been read.
- Notifications it cannot read, such as announcements, are left as the site shows them.
- If the site shows the same notification in several tabs, a tab you are not using may send a desktop notification.
- Setting “On-page notifications” to “Keep the site's notification” leaves the site's notification visible and shows no CP Toolkit notification on the page. The same applies with “Use the common setting” while the common setting is “Do not show”. Desktop notifications have their own setting.

## Notification designs

<p><img src="../images/result-notifier-toast-badge.png" alt="Badge design"><br><sub>Badge (default): a verdict label before the task name.</sub></p>

<p><img src="../images/result-notifier-toast-tile.png" alt="Tile design"><br><sub>Tile: the verdict in a large tile on the left.</sub></p>

<p><img src="../images/result-notifier-toast-band.png" alt="Band design"><br><sub>Band: the verdict on a coloured bar at the top.</sub></p>

## Supported sites

| Site       | Notification replaced                                                         |
|------------|-------------------------------------------------------------------------------|
| Codeforces | The box in the corner of the screen, such as “Accepted” (English locale only) |
| yukicoder  | The box listing the task name, submission number and verdict                  |

Neither site has been verified with real submissions yet.

## Detailed settings

| Setting                                                    | Default                |
|------------------------------------------------------------|------------------------|
| Use desktop notifications while you are away from the site | On                     |
| On-page notifications                                      | Use the common setting |
| Notification size                                          | Use the common setting |
| Notification design (Badge, Tile, Band)                    | Badge                  |

<p><img src="../images/notification-design.png" alt="Detailed settings of Submission notification design"><br><sub>The detailed settings of Submission notification design.</sub></p>

## Pages

- All Codeforces pages
- Problem and submission pages on yukicoder
