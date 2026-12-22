<div align="center">
<h1>CP Toolkit</h1>
<p><strong>34 competitive programming features in one userscript</strong></p>
<p>View samples side by side, get verdict notifications and jump between tasks on AtCoder. Turn on just the features you want.</p>
<p><a href="https://greasyfork.org/scripts/603262-cp-toolkit"><img src="https://img.shields.io/greasyfork/v/603262?label=Greasy%20Fork&color=670000" alt="Greasy Fork version"></a>
<a href="https://github.com/nsubaru11/competitive-programming-tools/blob/main/THIRD_PARTY_NOTICES.md"><img src="https://img.shields.io/greasyfork/l/603262" alt="License"></a></p>
<p><a href="https://greasyfork.org/scripts/603262-cp-toolkit"><strong>Install</strong></a> ・ <a href="https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/CHANGELOG.en.md">Changelog</a> ・ <a href="https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/COMPATIBILITY.md">Using other scripts</a> ・ <a href="https://github.com/nsubaru11/competitive-programming-tools/issues">Bugs and requests</a> ・ <a href="https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/README.md">日本語</a></p>
</div>

**Performance benchmark (3.6.0)**

We compared 26 separate public userscripts with CP Toolkit with its public features turned on, using medians of 20 runs on nine public AtCoder pages. The two setups do not offer exactly the same features.

- **Private memory of the whole browser** was lower on all nine pages, by about 32 to 83 MiB per page.
- **Startup time spent by Tampermonkey and the userscripts** was about 180 ms shorter in total over the nine pages.
- Startup processing time of the whole page, totaled over the nine pages, was about 200 ms longer.

[Setup and per-page results (Japanese)](https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/bench/reports/3.6.0.md)

## 1. Installation

1. Install [Tampermonkey](https://www.tampermonkey.net/) in your browser
2. In Chrome and other Chromium-based browsers, turn on "Allow User Scripts" in the Tampermonkey extension details
3. Install the script from its [Greasy Fork page](https://greasyfork.org/scripts/603262-cp-toolkit)

## 2. Usage

### 2.1 Settings screen

Open it from “Open settings” in Tampermonkey or “CP Toolkit” in the AtCoder header. Select a site in the tabs at the top, then toggle a feature or open its “Options”. Some settings, including the linked server URL, apply to all sites. The screen is available in Japanese and English.

On the current site’s tab, each switch shows the feature’s status. “Not on this page” means the feature works on other pages. “Waiting” means the page is still loading. “Failed to start” means the feature could not start. If you see “Reload to apply”, choose “Reload page” at the bottom.

<p><img src="https://raw.githubusercontent.com/nsubaru11/competitive-programming-tools/main/userscripts/CpToolkit/docs/settings-panel/settings.png" alt="CP Toolkit settings" width="640"><br><sub>The settings opened on an AtCoder task page.</sub></p>

### 2.2 Notifications

Under “Notifications” at the bottom of settings, choose the position and size of on-page notifications for each site. The default size is Standard. Set the duration to a whole number from 1 to 60 seconds. The default is 5 seconds. Transform errors, update notices and clarifications stay twice as long. Brief notifications such as copy confirmations always last 2 seconds.

A feature’s options can override its position. Click or middle-click a notification to dismiss it. Hiding notifications also hides errors that explain why a test or submission did not start.

Sounds for on-page success and error notifications can be enabled separately. Both are off by default. Depending on your browser’s autoplay settings, sounds may start working after you interact with the page.

### 2.3 Backup and updates

- “Back up settings to a file” saves feature switches and options. “Restore settings from a file” loads them.
- “Reset to defaults” resets all sites after you confirm.
- “Open the changelog” at the bottom of settings shows the changes in your installed version.
- The result of “Check for updates” appears above the buttons. If a new version is available, “Update to” there opens the Tampermonkey update screen.

<p><img src="https://raw.githubusercontent.com/nsubaru11/competitive-programming-tools/main/userscripts/CpToolkit/docs/settings-panel/settings-backup.png" alt="Notification and backup settings" width="640"><br><sub>Notification position, size, duration and sounds, and settings backup.</sub></p>

## 3. Supported sites

<table>
<thead>
<tr style="background-color: rgba(128, 128, 128, 0.25)">
<th>Site&emsp;</th>
<th>Available features</th>
</tr>
</thead>
<tbody><tr>
<td>AtCoder&emsp;</td>
<td>31 features (all except paiza language selection, submission notification design and copy samples)</td>
</tr>
<tr style="background-color: rgba(128, 128, 128, 0.1)">
<td>yukicoder&emsp;</td>
<td>Language switch buttons, Copy samples, Easy Test+, Submission notification design, Keyboard shortcuts, Submission helper, Templates, header and footer</td>
</tr>
<tr>
<td>Codeforces&emsp;</td>
<td>Language switch buttons, Copy samples, Easy Test+, Submission notification design, Keyboard shortcuts, Submission helper, Templates, header and footer</td>
</tr>
<tr style="background-color: rgba(128, 128, 128, 0.1)">
<td>AOJ, Library Checker&emsp;</td>
<td>Language switch buttons, Copy samples, Easy Test+, Submission notifications, Keyboard shortcuts, Submission helper, Templates, header and footer</td>
</tr>
<tr>
<td>paiza&emsp;</td>
<td>Keyboard shortcuts, Submission helper, paiza language selection</td>
</tr>
</tbody></table>

## 4. Feature list

All features are enabled from the start, except those marked <sub>off by default</sub>. Click a feature name to open its detail page.

### 4.1 Layout

<table>
<thead>
<tr style="background-color: rgba(128, 128, 128, 0.25)">
<th>Feature&emsp;</th>
<th>What it does</th>
</tr>
</thead>
<tbody><tr>
<td><a href="https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/docs/wide-layout/README.en.md"><strong>Wider page</strong></a>&emsp;</td>
<td>Set the width of the main content column.</td>
</tr>
<tr style="background-color: rgba(128, 128, 128, 0.1)">
<td><a href="https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/docs/hover-menu/README.en.md"><strong>Open dropdowns on hover</strong></a>&emsp;</td>
<td>Hover over your username, the language selector or the Results tab to open its dropdown.</td>
</tr>
</tbody></table>

### 4.2 Statement

<table>
<thead>
<tr style="background-color: rgba(128, 128, 128, 0.25)">
<th>Feature&emsp;</th>
<th>What it does</th>
</tr>
</thead>
<tbody><tr>
<td><a href="https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/docs/efficient-layout/README.en.md"><strong>Side-by-side samples</strong></a>&emsp;</td>
<td>Show samples side by side, with each pair's width fitted to its contents automatically.</td>
</tr>
<tr style="background-color: rgba(128, 128, 128, 0.1)">
<td><a href="https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/docs/statement-highlight/README.en.md"><strong>Statement highlighting</strong></a>&emsp;</td>
<td>Highlight numbers, variables, and the time and memory limits in a task statement.</td>
</tr>
<tr>
<td><a href="https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/docs/variable-hover/README.en.md"><strong>Highlight hovered variables and numbers</strong></a>&emsp;</td>
<td>Hover over a variable or number in a formula to highlight matching occurrences in the same task.</td>
</tr>
<tr style="background-color: rgba(128, 128, 128, 0.1)">
<td><a href="https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/docs/statement-copy/README.en.md"><strong>Copy statement</strong></a>&emsp;</td>
<td>Copy sections such as the statement and constraints individually or together.</td>
</tr>
<tr>
<td><a href="https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/docs/string-copy/README.en.md"><strong>Copy strings, numbers, and variables</strong></a>&emsp;</td>
<td>Show inline code with quotes or other wrappers, and click code, numbers, or variables in formulas to copy them.</td>
</tr>
<tr style="background-color: rgba(128, 128, 128, 0.1)">
<td><a href="https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/docs/sample-copy/README.en.md"><strong>Copy samples</strong></a>&emsp;</td>
<td>Adds buttons that copy the sample inputs and outputs on AOJ, Library Checker, and Codeforces, and the sample inputs on yukicoder.</td>
</tr>
</tbody></table>

### 4.3 Submissions

<table>
<thead>
<tr style="background-color: rgba(128, 128, 128, 0.25)">
<th>Feature&emsp;</th>
<th>What it does</th>
</tr>
</thead>
<tbody><tr>
<td><a href="https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/docs/result-notifier/README.en.md"><strong>Submission notifications</strong></a>&emsp;</td>
<td>Receive a notification when judging finishes. Off by default except on AtCoder.</td>
</tr>
<tr style="background-color: rgba(128, 128, 128, 0.1)">
<td><a href="https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/docs/notification-design/README.en.md"><strong>Submission notification design</strong></a> <sub>off by default</sub>&emsp;</td>
<td>Replace the verdict notification Codeforces and yukicoder show themselves with the CP Toolkit design.</td>
</tr>
<tr>
<td><a href="https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/docs/language-buttons/README.en.md"><strong>Language switch buttons</strong></a>&emsp;</td>
<td>Pin frequently used submission languages and switch between them with one click.</td>
</tr>
<tr style="background-color: rgba(128, 128, 128, 0.1)">
<td><a href="https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/docs/source-comments/README.en.md"><strong>Templates, header and footer</strong></a>&emsp;</td>
<td>Insert your saved templates, and add your saved header and footer when you paste a complete solution.</td>
</tr>
<tr>
<td><a href="https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/docs/submission-shortcuts/README.en.md"><strong>AC submission buttons</strong></a>&emsp;</td>
<td>Open accepted submissions for a task sorted by runtime, code size, submission time or memory.</td>
</tr>
<tr style="background-color: rgba(128, 128, 128, 0.1)">
<td><a href="https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/docs/submission-query/README.en.md"><strong>Keep submission filters</strong></a>&emsp;</td>
<td>Keep search filters when switching between All Submissions and My Submissions.</td>
</tr>
<tr>
<td><a href="https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/docs/average-result/README.en.md"><strong>Test case averages</strong></a>&emsp;</td>
<td>Show average runtime and memory usage across test cases on the submission details page.</td>
</tr>
<tr style="background-color: rgba(128, 128, 128, 0.1)">
<td><a href="https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/docs/submission-timer/README.en.md"><strong>Delayed submission</strong></a> <sub>off by default</sub>&emsp;</td>
<td>Submit the code in the editor after a delay you specify.</td>
</tr>
</tbody></table>

### 4.4 Contest

<table>
<thead>
<tr style="background-color: rgba(128, 128, 128, 0.25)">
<th>Feature&emsp;</th>
<th>What it does</th>
</tr>
</thead>
<tbody><tr>
<td><a href="https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/docs/task-dropdown/README.en.md"><strong>Tasks dropdown</strong></a>&emsp;</td>
<td>Open a task from the Tasks tab, or open several tasks at once.</td>
</tr>
<tr style="background-color: rgba(128, 128, 128, 0.1)">
<td><a href="https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/docs/task-status/README.en.md"><strong>Task status colors</strong></a>&emsp;</td>
<td>Color tasks in the task list and the Tasks dropdown according to your submission results.</td>
</tr>
<tr>
<td><a href="https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/docs/editorial-list/README.en.md"><strong>All editorials</strong></a>&emsp;</td>
<td>Read editorials directly below their links on the editorials page.</td>
</tr>
<tr style="background-color: rgba(128, 128, 128, 0.1)">
<td><a href="https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/docs/editorial-dropdown/README.en.md"><strong>Editorial dropdown</strong></a>&emsp;</td>
<td>Open the editorial page of a task that has editorials from the Editorial tab.</td>
</tr>
<tr>
<td><a href="https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/docs/tessoku-difficulty/README.en.md"><strong>Tessoku difficulty</strong></a>&emsp;</td>
<td>Show the difficulty ratings from the book on the Tessoku task list.</td>
</tr>
<tr style="background-color: rgba(128, 128, 128, 0.1)">
<td><a href="https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/docs/virtual-timer/README.en.md"><strong>Virtual contest timer</strong></a>&emsp;</td>
<td>See the time until your virtual contest starts and the time remaining once it begins.</td>
</tr>
<tr>
<td><a href="https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/docs/first-task-button/README.en.md"><strong>First task button</strong></a>&emsp;</td>
<td>Open the first task from the popup shown when a contest starts.</td>
</tr>
<tr style="background-color: rgba(128, 128, 128, 0.1)">
<td><a href="https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/docs/task-title/README.en.md"><strong>Contest name in the tab title</strong></a>&emsp;</td>
<td>Prefix task page titles with the contest name.</td>
</tr>
<tr>
<td><a href="https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/docs/standings-lap/README.en.md"><strong>Lap times in standings</strong></a>&emsp;</td>
<td>Show the time since the previous AC beside or below each solve time in the standings.</td>
</tr>
<tr style="background-color: rgba(128, 128, 128, 0.1)">
<td><a href="https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/docs/clar-notifier/README.en.md"><strong>Clarification notifications</strong></a>&emsp;</td>
<td>Receive a notification when the organizers post a clarification during a contest.</td>
</tr>
<tr>
<td><a href="https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/docs/contest-calendar/README.en.md"><strong>Add to calendar</strong></a>&emsp;</td>
<td>Open a Google Calendar event form with the contest name and times filled in.</td>
</tr>
<tr style="background-color: rgba(128, 128, 128, 0.1)">
<td><a href="https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/docs/top-links/README.en.md"><strong>Contest links on the top page</strong></a>&emsp;</td>
<td>Open the ABC, ARC, AGC and AHC contest archives from the home page.</td>
</tr>
<tr>
<td><a href="https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/docs/latest-contests/README.en.md"><strong>Next contests</strong></a>&emsp;</td>
<td>View upcoming contests from the header.</td>
</tr>
</tbody></table>

### 4.5 Results

<table>
<thead>
<tr style="background-color: rgba(128, 128, 128, 0.25)">
<th>Feature&emsp;</th>
<th>What it does</th>
</tr>
</thead>
<tbody><tr>
<td><a href="https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/docs/rating-graph/README.en.md"><strong>Performance on the rating graph</strong></a>&emsp;</td>
<td>Overlay performance from rated contests on a user's rating graph.</td>
</tr>
</tbody></table>

### 4.6 Testing and submission tools

> **⚠️ Important: Once turned on, Easy Test+ sends your code and input to external services without any extra setup.**
> The default automatic priority includes [Compiler Explorer](https://godbolt.org/), [Judge0](https://ce.judge0.com/), [PaizaIO](https://paiza.io/) and [Wandbox](https://wandbox.org/). Turn off “Allow code to be sent to public services and added URLs” in Easy Test+ settings to block these destinations for all languages on this site. The linked server and AtCoder custom tests are separate.

<table>
<thead>
<tr style="background-color: rgba(128, 128, 128, 0.25)">
<th>Feature&emsp;</th>
<th>What it does</th>
</tr>
</thead>
<tbody><tr>
<td><a href="https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/docs/easy-test/README.en.md"><strong>Easy Test+</strong></a> <sub>off by default</sub>&emsp;</td>
<td>Choose and rank automatic runners per language, run samples or your own input on the task page, and submit when all samples pass.</td>
</tr>
<tr style="background-color: rgba(128, 128, 128, 0.1)">
<td><a href="https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/docs/keyboard-shortcuts/README.en.md"><strong>Keyboard shortcuts</strong></a>&emsp;</td>
<td>Submit, copy samples, switch tasks, open pages and more with keys you choose.</td>
</tr>
<tr>
<td><a href="https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/docs/submission-helper/README.en.md"><strong>Submission helper</strong></a> <sub>off by default</sub>&emsp;</td>
<td>Prepare pasted code for submission.</td>
</tr>
<tr style="background-color: rgba(128, 128, 128, 0.1)">
<td><a href="https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/docs/paiza-language/README.en.md"><strong>paiza language selection</strong></a>&emsp;</td>
<td>Automatically select your preferred language on paiza submission pages.</td>
</tr>
</tbody></table>

## 5. Using other scripts

If two scripts offer the same feature, turn it off in one of them to avoid duplicate buttons or notifications.

[ac-predictor](https://greasyfork.org/scripts/369954), [AtCoderStandingsAnalysis](https://greasyfork.org/scripts/398439) and [atcoder-difficulty-display](https://greasyfork.org/scripts/397185) can run alongside CP Toolkit.

The full list is in [COMPATIBILITY.md](https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/COMPATIBILITY.md) (Japanese).

## 6. Network access

> **⚠️ Important: Once turned on, Easy Test+ sends your code and input to external services without any extra setup.**
> The default automatic priority includes [Compiler Explorer](https://godbolt.org/), [Judge0](https://ce.judge0.com/), [PaizaIO](https://paiza.io/) and [Wandbox](https://wandbox.org/). Turn off “Allow code to be sent to public services and added URLs” in Easy Test+ settings to block these destinations for all languages on this site. The linked server and AtCoder custom tests are separate.

This script sends nothing to the author's servers. Besides the site you are viewing, it connects to other services only in these cases:

- **The linked server** (the server at the URL you set, such as [Local Runner](../../local-runner/README.md)) receives code for transformation or execution. With precompilation enabled, Easy Test+ also sends code as you edit while the linked server is the selected runner.
- **Compiler Explorer, Judge0, PaizaIO and Wandbox** receive code and input when Easy Test+ runs on them. All four are in the default priority, and retries after internal errors may send to them too. “Remove” takes a service off the automatic list; choosing it manually still sends to it. The Wandbox compiler list is fetched when you load it manually, when automatic selection or a retry needs it, or when restoring a previous selection. It is cached for 24 hours.
- **Servers you added** receive code and input when they are chosen to run that language.
- **jsDelivr**: KaTeX and Prettify for editorial math and code, Pyodide, TypeScript and ruby.wasm for running code in the browser, and AtCoder Library for C++ on Compiler Explorer and Wandbox are fetched only when needed
- **Easy Test+** on AOJ sends the problem number to the sample API (judgedat.u-aizu.ac.jp) to fetch the samples.
- **Submission notifications** on Library Checker send the submission number to its judging API (v3.api.judge.yosupo.jp) to read the verdict. No solution code or cookies are sent.
- **Update checks** fetch version information from GitHub or Greasy Fork, depending on where you installed the script. Automatic checks run once a day. They send no solution code or settings.

KaTeX, Prettify, Pyodide, TypeScript, ruby.wasm and AtCoder Library are loaded at pinned versions. "Add to calendar" only places a link; the contest details reach Google when you open it.

<details>
<summary><b>How often the script accesses AtCoder</b></summary>
<ul>
<li><strong>Submission notifications</strong>: Checks only while you have submissions being judged. On AtCoder the interval follows the site, at least 1 second, and checking stops after 30 minutes. Failed requests increase the polling interval.</li>
<li><strong>Clarification notifications</strong>: Checks once a minute during a contest, but not in the first 5 minutes</li>
<li><strong>Task status colors</strong>: Fetches every page of your submissions in order when you open the task list or open the dropdown for the first time, but not in the first 5 minutes of a contest</li>
<li><strong>Tasks dropdown</strong>: Fetches once per contest and remembers it for 10 days</li>
<li><strong>All editorials</strong>: Fetches only the editorials shown on screen, every 0.5 seconds</li>
<li><strong>Editorial dropdown</strong>: Fetches the editorial list once, when you open the menu for the first time</li>
<li><strong>First task button</strong>: Fetches the task list when you press the button, unless it is already remembered</li>
<li><strong>Next contests</strong>: Fetches only when you open Next contests and remembers it for 1 hour</li>
<li><strong>Performance on the rating graph</strong>: Fetches once when you open a user page</li>
<li><strong>Easy Test+</strong> fetches samples on the submission page and sends code and input when you run an AtCoder custom test.</li>
</ul>
</details>

## 7. Migrating from the old scripts

These scripts have been merged into CP Toolkit. Their final versions are available from the [Release](https://github.com/nsubaru11/competitive-programming-tools/releases/tag/legacy-userscripts-final).

AtCoder Custom Default Submissions, AtCoder Easy Test for Java, AtCoder Highlighter, AtCoder Listing Tasks, AtCoder Markdown Copier, AtCoder Performance Overlay, AtCoder Widen Container, Java Code Submitter, Paiza Language Selector

<details>
<summary><b>Migration steps</b></summary>
<ol>
<li>Update the old scripts to their final versions and install CP Toolkit</li>
<li>Open and reload a site where each old script runs. To import paiza settings, do this on paiza as well.</li>
<li>After checking that the settings were carried over, delete the old scripts</li>
</ol>
<p>Imported settings are shared across sites. Settings you already chose in CP Toolkit are preserved.</p>
<p>These settings are carried over:</p>
<ul>
<li><strong>AtCoder Easy Test for Java</strong>: Settings such as precompiling the code being edited, and the Local Runner (linked server) URL</li>
<li><strong>AtCoder Highlighter</strong>: Highlight colors</li>
<li><strong>AtCoder Widen Container</strong>: Page width</li>
<li><strong>Paiza Language Selector</strong>: The language to select automatically</li>
</ul>
</details>

<details>
<summary><b>Differences from the old scripts</b></summary>
<ul>
<li>The default filter on the submissions tab has been dropped. Open AC submissions from the AC submission buttons on the task page</li>
<li>Easy Test+ is off by default. It is turned on when you migrate from AtCoder Easy Test for Java</li>
<li>Desktop notifications are shown not only while you view another tab but also while you are away from the browser</li>
<li>Java Code Submitter settings and code saved by the old script are not carried over</li>
<li>Color settings accept only the <code>#rrggbb</code> format</li>
<li>&quot;recent&quot; on the rating graph shows the specified range. The default is the last 20 contests</li>
<li>Shortcuts work only when the modifier keys match exactly</li>
<li>Open Easy Test+ settings from the bottom panel or from the feature’s options in CP Toolkit.</li>
</ul>
</details>

## 8. Source code and license

The distributed code is the TypeScript source bundled into one file, neither obfuscated nor minified. The source is on [GitHub](https://github.com/nsubaru11/competitive-programming-tools/tree/main/userscripts/CpToolkit).

Claude is used in development. The design and specifications were decided by the author.

The bundle includes third-party code and turndown, so its license is `MIT AND Apache-2.0 AND 0BSD`. See [SOURCES.md](https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/SOURCES.md) for the origin of each feature and [THIRD_PARTY_NOTICES.md](https://github.com/nsubaru11/competitive-programming-tools/blob/main/THIRD_PARTY_NOTICES.md) for third-party licenses.

For development information, see the [development guide (Japanese)](https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/DEVELOPMENT.md).

For performance measurements compared with separate userscripts, see the [performance report (Japanese)](https://github.com/nsubaru11/competitive-programming-tools/blob/main/userscripts/CpToolkit/PERFORMANCE.md).

## 9. Bugs and requests

Please use [GitHub Issues](https://github.com/nsubaru11/competitive-programming-tools/issues) or the Greasy Fork feedback page.
