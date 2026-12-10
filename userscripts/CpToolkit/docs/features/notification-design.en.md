# Submission notification design

[Back to the feature list](../../README.en.md#4-feature-list) ・ [日本語](notification-design.md)

> Replace the verdict notification the site itself shows with the CP Toolkit design.

## How it works

- Codeforces and yukicoder show their own verdict notifications. When this feature is on, it hides them and shows the same content in the design of [Submission notifications](result-notifier.en.md). It is off by default, and the site's notification is left as it is while it is off.
- Notifications appear when the site's own notification does. Nothing appears where the site shows none. For example, yukicoder reloads the page instead of notifying you while the submission's own page is open.
- To add the task name, running time and memory, the script reads the submission record once when a notification appears. If it cannot, only what the notification said is shown.
- Notifications it cannot read, such as announcements, are left as the site shows them.
- If the site shows the same notification in several tabs, a tab you are not using may send a desktop notification.
- Setting “On-page notifications” to “Do not show” also hides the site's notification. Desktop notifications have their own setting.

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
| Notification design (Tile, Badge, Band)                    | Tile                   |

## Pages

- All Codeforces pages
- Problem and submission pages on yukicoder
