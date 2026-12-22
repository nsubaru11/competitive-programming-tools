# Easy Test+

[Back to the feature list](../../README.en.md#4-feature-list) ・ [日本語](README.md)

> Run samples or your own input on the task page and submit when all samples pass.

**This feature is off by default. Turn it on in the settings.**

<p><img src="easy-test.png" alt="Easy Test+"><br><sub>“Test &amp; Submit” and “Test All Samples” below the submission form. All samples run and the results appear below.</sub></p>

Easy Test+ is based on [AtCoder Easy Test v2](https://greasyfork.org/scripts/433152). Enable one or the other to avoid duplicate buttons.

## Running and submitting

| Action           | What it does                                       |
|------------------|----------------------------------------------------|
| Run              | Runs that sample                                   |
| Test All Samples | Runs all samples                                   |
| Test & Submit    | Runs all samples and submits the code if they pass |

- Besides samples, you can run [your own input](#running-your-own-input).
- While tests run, the button you pressed becomes a stop button: “Stop tests” for “Test All Samples”, or “Cancel Submission” for “Test & Submit”. Both stop the tests, and “Cancel Submission” also cancels the automatic submission.
- If the code, task, language or environment differs between the start of the tests and the submission, the submission is canceled and the results are kept.
- If no samples are found, nothing is tested or submitted.
- <kbd>Ctrl</kbd>+<kbd>Enter</kbd> tests and submits, and <kbd>Alt</kbd>+<kbd>Enter</kbd> tests all samples. <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>Alt</kbd>+<kbd>D</kbd> toggles the bottom panel. You can change the keys in the detailed settings of [Keyboard shortcuts](../keyboard-shortcuts/README.en.md).

<p><img src="easy-test-stop-tests.png" alt="Stop tests button">&emsp;<img src="easy-test-cancel-submit.png" alt="Cancel Submission button"><br><sub>Buttons while tests run: after pressing “Test All Samples” (left) and “Test &amp; Submit” (right). The labels follow the language setting.</sub></p>

<p><img src="easy-test-results.png" alt="List of run results"><br><sub>Results below the buttons. Newer runs are listed first, with the time taken and the start time on the right. The upper run was stopped partway, so samples without a result show <code>CANCEL</code>.</sub></p>

<p><img src="easy-test-panel.png" alt="Result for each sample"><br><sub>The bottom panel. Switch samples with the tabs at the top. It shows the runner used, expected output, standard input, verdict, exit code, time, memory and standard output.</sub></p>

## Running your own input

Open the bottom panel with “▲” at the bottom of the screen and use the “Custom input” tab. Type the standard input and press “Run with this input” to run your code with it. If you also fill in “Expected output”, the output is checked against it.

<p><img src="easy-test-input.png" alt="The Custom input tab"><br><sub>The “Custom input” tab. The button at the bottom left opens the Easy Test+ settings and is shown on every tab.</sub></p>

Results appear in tabs such as “#1 Run”. Close a result tab with “×” or the middle mouse button.

## Reading the results

- The results for all samples show milliseconds from the action to the final verdict. This excludes preloading completed before the action.
- When Local Runner truncates the output at its limit, the result is `OLE` even if the beginning matches.
- When Local Runner transforms the code and line numbers in errors are shifted from the editor (for example, by imports added for a Java library), the error field starts with the number of shifted lines. This also applies to compile errors.

### Comparing output

- Enter a positive tolerance such as `1e-6` or `0.001`. An invalid value such as `10^-6` turns the field red and blocks testing and submission.
- Tolerance applies when both values are written as integers or decimals and at least one is a decimal. Exponential notation such as `1e3` is compared as text.
- The tolerance and its checkbox are fixed when you press a run button. You can change them again once all pending tests have finished.

## Execution environments

> **⚠️ Important: Once turned on, Easy Test+ sends your code and input to external services without any extra setup.**
> The default automatic priority includes [Compiler Explorer](https://godbolt.org/), [Judge0](https://ce.judge0.com/), [PaizaIO](https://paiza.io/) and [Wandbox](https://wandbox.org/). Turn off “Allow code to be sent to public services and added URLs” in Easy Test+ settings to block these destinations for all languages on this site. The linked server and AtCoder custom tests are separate.

Depending on the site and language, you can choose the linked server, AtCoder custom tests, Python, JavaScript, TypeScript or Ruby in the browser, Compiler Explorer, Judge0, PaizaIO, Wandbox and others. C++ on Wandbox supports AtCoder Library. Easy Test+ requests C++23 for GCC 11 and later and Clang 13 and later, including development builds. Older versions use the compiler’s default standard.

<p><img src="easy-test-runners.png" alt="List of execution environments"><br><sub>The open environment list, with columns for the language, compiler version and runner. <code>localhost:8080</code> in this example is the linked server.</sub></p>

- The closed list shows the language version and the runner name. The open list separates language, compiler version and runner into columns. For the linked server, it shows the name the server returns.
- Tests reuse the list. It refreshes when you change languages or return to the window in automatic mode. Choose “Refresh runners” to check again after starting the linked server.
- A manual choice is saved per site and language. It alone is used, whatever the result. When it lacks a library your code uses, the compile error is shown and it is not replaced. If it is not available, for example because it cannot be reached, nothing runs and you are told. Removing an added URL from the priority list clears that choice and returns to “Automatic”.
- To use Wandbox manually, choose “Load Wandbox compilers” and then select a compiler.
- After “Stop tests” or “Cancel Submission”, samples without a result show `CANCEL`. The connection to the linked server is closed, so Local Runner 3.1.0 or later also stops the running code. On other runners, work already sent may continue.
- Tests using the same browser runtime run in sequence. After cancellation, the runtime may need to reload.
- AtCoder custom tests run one at a time. In browsers with Web Locks, tests started in other tabs also wait their turn.
- Each public service handles up to two concurrent runs per page, including overlapping tests. After a rate limit or network timeout, pending samples in the same group skip that runner.

### How “Automatic” picks a runner

“Automatic” picks the first available runner in [priority order](#runner-order-for-automatic).

- A runner in the browser starts loading its runtime as soon as it is selected.
- When a higher-priority runner is available, the Wandbox list is not loaded until Wandbox is needed, including during retries.
- When a runner returns an internal error (such as a failed connection), the run is retried on the other runners on that language’s list until one works. If a different runner supplies the result, “Test & Submit” cancels submission.
- For 10 minutes after an internal error, that runner is tried only when every other one fails. The list shows how long it will stay at lower priority. Choose “Refresh runners” to restore the order right away.
- Turn off “Try another automatic runner after an internal error” in the detailed settings to limit retries to the same runner.
- A compile error (CE) does not trigger a switch. Check standard error and choose a different runner if needed.
- Code using AtCoder Library (ACL) prefers compatible runners. If only Judge0 or PaizaIO, which show “No ACL”, is available, you can still run the code.
- C++ that uses Boost runs on the AtCoder custom test or the linked server. On sites where neither is available, it may fail to compile.
- Servers you added are assumed to have the libraries.

### Services

| Runner              | What it is                                     | How your code is handled, and terms                                                                                                          |
|---------------------|------------------------------------------------|----------------------------------------------------------------------------------------------------------------------------------------------|
| AtCoder custom test | AtCoder’s own run feature                      | Sent to AtCoder                                                                                                                              |
| Pyodide             | Python running inside the browser              | Not sent anywhere. Pyodide itself is loaded from [jsDelivr](https://www.jsdelivr.com/)                                                       |
| Browser, ruby.wasm  | JavaScript, TypeScript and Ruby in the browser | Not sent anywhere. The TypeScript and Ruby runtimes are loaded from jsDelivr                                                                 |
| Compiler Explorer   | A site for inspecting compiler output          | Source is usually deleted within minutes, and keeping it for diagnostics is turned off ([privacy policy](https://godbolt.org/#privacy))      |
| Judge0              | Public server of a judge API (ce.judge0.com)   | No published retention period or terms                                                                                                       |
| PaizaIO             | paiza’s online execution environment           | Its [terms](https://paiza.jp/guide/kiyaku.html) allow private use only, forbid commercial use, and target people living in Japan             |
| Wandbox             | An online compiler run by an individual        | Its [FAQ](https://github.com/melpon/wandbox#readme) allows course and commercial use with per-IP limits. Handling of source is not published |
| Linked server       | A server you provide                           | Sent to the URL you set                                                                                                                      |

### Versions and typical run time

Times are for one run of a program that reads and prints one integer (December 14, 2026). They vary with server load, and runs from the browser can take longer because requests are queued.

| Language   | AtCoder    | Compiler Explorer | PaizaIO                 | Judge0             |
|------------|------------|-------------------|-------------------------|--------------------|
| C          | GCC 14.2   | GCC 14.2 (0.8 s)  | Clang 14 (1.1 s)        | GCC 14.1 (3.1 s)   |
| C++        | GCC 15.2   | GCC 15.2 (0.8 s)  | Clang 18, C++20 (3.2 s) | GCC 14.1 (4.7 s)   |
| Java       | 24         | 24 (1.2 s)        | 18 (1.6 s)              | 17 (2.0 s)         |
| Python     | 3.13       | 3.13 (0.4 s)      | 3.11 (1.1 s)            | 3.13 (2.0 s)       |
| Rust       | 1.89       | 1.89 (0.8 s)      | 1.75 (1.9 s)            | 1.85 (3.1 s)       |
| Go         | 1.25       | 1.25 (12.8 s)     | 1.19 (1.1 s)            | 1.23 (5.4 s)       |
| C#         | .NET 9     | .NET 9 (1.1 s)    | Mono 6.8 (1.1 s)        | Mono 6.6 (1.9 s)   |
| JavaScript | Node.js 22 | —                 | Node.js 16 (1.1 s)      | Node.js 22 (2.1 s) |
| TypeScript | 5.9        | —                 | —                       | 5.6 (4.3 s)        |
| Kotlin     | 2.2        | 2.2 (1.2 s)       | 1.7 (5.3 s)             | 2.1 (6.4 s)        |
| Ruby       | 3.4        | 3.4 (0.7 s)       | 3.1 (1.1 s)             | 2.7 (0.9 s)        |

- AtCoder custom test takes about 2.3 seconds per run.
- Pyodide is Python 3.13 and takes under 0.1 seconds per run once loaded.
- JavaScript and TypeScript 5.9 in the browser take under 0.5 seconds per run. Ruby 3.4 on ruby.wasm takes about 3 seconds for the first run (it loads about 30 MB) and under 1 second after that.
- Wandbox takes about 3 seconds for Python and 6 to 60 seconds for many other languages.
- Versions of the other languages Judge0 and PaizaIO support are shown in the runner list and the settings screen.

### Judge versions and default order

The default order puts runners with the same or a newer version than the judge first, nearest first, and older ones last. The versions below were checked on December 14, 2026. “—” means the language is not offered there or was not checked.

| Language   | AtCoder    | Codeforces | yukicoder  | AOJ        | Library Checker |
|------------|------------|------------|------------|------------|-----------------|
| C          | GCC 14.2   | GCC 5.1    | GCC 15.3   | GCC 8.3    | —               |
| C++        | GCC 15.2   | GCC 14.2   | GCC 15.3   | GCC 11.4   | GCC 15.2        |
| Java       | 24         | 21         | 27         | 11         | 17              |
| Python     | 3.13       | 3.13       | 3.15       | 3.9        | 3.10            |
| Rust       | 1.89       | 1.89       | 1.99       | 1.79       | 1.94            |
| Go         | 1.25       | 1.22       | 1.27       | 1.19       | 1.18            |
| C#         | .NET 9     | .NET 9     | .NET 10    | Mono 6.10  | .NET 10         |
| JavaScript | Node.js 22 | Node.js 15 | Node.js 26 | Node.js 10 | Deno 2.7        |
| TypeScript | 5.9        | —          | 7.0        | —          | Deno 2.7        |
| Kotlin     | 2.2        | 2.2        | 2.4        | 1.4        | —               |
| Ruby       | 3.4        | 3.2        | 4.0        | 2.5        | 2.7             |

- yukicoder keeps the common order because the judge is newer than the runners for most languages.
- AOJ keeps the common order for C and C++. Every public server is newer than the judge, so Compiler Explorer, which is fast and has the libraries, stays first.
- AOJ uses Mono for C#, so the Mono runners come first even though their versions are slightly older.
- Compiling Go on Compiler Explorer takes more than 10 seconds, so AtCoder and yukicoder try the older Judge0 first.

### Limits

- Runs in the browser are stopped after 10 seconds with `TLE`.
- JavaScript and TypeScript in the browser support part of Node.js: standard input and output through `fs`, `readline`, `process` and timers. `Deno` and `Bun` APIs, `import` statements in JavaScript and extra libraries are not available.
- TypeScript in the browser is not type-checked, so type errors do not produce `CE`.
- Printing arrays or objects directly with `console.log` may look different from Node.js.
- ruby.wasm computes more slowly than Ruby on AtCoder.
- The C++ runner list and priority settings show AtCoder Library (ACL) support. Compiler Explorer (including added URLs) and Wandbox receive the required headers, so they show “ACL supported”; Judge0 and PaizaIO show “No ACL”. The linked server and a Judge0 added by URL show “ACL unknown”, because ACL support depends on your own server.
- In the AtCoder custom test list, C++23 and cLay show “ACL supported”. C++ IOI-Style shows “No ACL”.

### Runner order for “Automatic”

<p><img src="easy-test-settings.png" alt="Easy Test+ settings"><br><sub>The Easy Test+ settings with Java selected. Reorder with ↑ and ↓, disable a runner with “Remove”, and add your own server in the field below. The labels follow the language setting.</sub></p>

1. Choose “Easy Test+ settings” at the bottom left of the panel, or open the feature’s options under the relevant site in CP Toolkit settings.
2. Select a language. Numbered runners are tried in order. Use ↑ and ↓ to reorder them. Languages you have not set use the default order based on the [judge site’s versions](#judge-versions-and-default-order).
3. Compiler Explorer, Judge0, PaizaIO and Wandbox are already in the list for supported languages. Their public server URLs and compilers are configured.
4. To use your own server, enter a URL such as `localhost:8081` under “Add your own execution server” and choose “Add”.
5. “Remove” disables a runner and keeps its URL. Use “Enable for automatic runs” to put it back at the end. You can edit or delete URLs. Keep at least one runner. “Use defaults” also deletes this language’s registered URLs.
6. With “Automatic” selected as the runner, the next run uses the new order.
7. For servers using the linked server protocol, “Check connection” looks up matching compilers without sending code or input. Use “+” to reuse a URL from another language.

Runners in the priority list receive code and input during execution and retries after internal errors. Add only servers you trust. Tampermonkey may request permission on first use. Problem pages and APIs requiring authentication are unsupported.

Custom servers use the [Local Runner protocol](../local-runner/README.en.md). Easy Test+ selects a matching compiler from `list` and executes with `run`. For self-hosted Judge0 and Compiler Explorer, include the compiler in the URL, such as `https://example.org/languages/91` or `https://example.org/api/compiler/g152/compile`, respectively.

Servers you added that answer `list` are contacted when loading the runner list or when needed. Easy Test+ contacts Judge0 and Compiler Explorer URLs only when code runs. Added URLs are never used for precompilation. Wandbox saves Java as `prog.java`, so the copy sent there omits `public` on top-level types. The editor and submission source stay unchanged.

The configured server appears as a host and port, such as `localhost:8080`. AtCoder custom tests appear only on AtCoder. Pyodide, Browser and ruby.wasm run on this device. Text treats the source as literal output.

Variants share an order. For example, Python3 covers CPython, PyPy and Codon. Select a runner manually to match your submission environment.

### Linked server

With the [linked server](../local-runner/README.en.md) feature on, supported languages run on that server. [Local Runner](../../../../local-runner/README.md) reports cumulative allocation for Java and peak memory usage for C, C++ and Python.

When precompilation is on and the linked server is the selected runner, the code you are editing is sent to the server.

## Saved code

The last code you ran is kept for each task, for the latest 10 tasks by default. "Restore Last Code" restores it for the current task.

## AOJ and Library Checker

- Open the settings screen from the Tampermonkey menu and turn the feature on.
- The buttons are placed again when you move to another problem without reloading the page.
- AOJ samples come from AOJ's sample API. For problems the API has no samples for, they are read from the statement, below headings such as "Sample Input". They are not available on pages whose URL has no problem number, such as the Arena.
- On Library Checker, choose a language first.
- Output is compared as text with the allowable error, so a correct answer can show `WA` on problems that accept several outputs.

<p><img src="easy-test-aoj.png" alt="Buttons added to the AOJ editor"><br><sub>A problem page on AOJ. The code buttons are above the editor, and “Test &amp; Submit” and “Test All Samples” are below it.</sub></p>

## Detailed settings

| Setting                                                 | Default                                                    |
|---------------------------------------------------------|------------------------------------------------------------|
| Runner order for “Automatic”                            | Per site and language, versions close to the judge’s first |
| Allow code to be sent to public services and added URLs | On                                                         |
| Try another automatic runner after an internal error    | On                                                         |
| Precompile edited code on the linked server             | On                                                         |
| Number of tasks to keep code for                        | `10`                                                       |
| Allowed error                                           | `1e-6`                                                     |
| Notification position                                   | Use the common setting                                     |

## Pages

- AtCoder task and submission pages
- Codeforces, yukicoder, AOJ and Library Checker problem pages
