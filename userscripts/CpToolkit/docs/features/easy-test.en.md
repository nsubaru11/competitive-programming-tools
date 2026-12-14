# Easy Test+

[Back to the feature list](../../README.en.md#4-feature-list) ・ [日本語](easy-test.md)

> Run sample tests from the task page and submit when they all pass.

**This feature is off by default. Turn it on in the settings.**

<p><img src="../images/easy-test.png" alt="Easy Test+"><br><sub>“Test &amp; Submit” and “Test All Samples” below the submission form. All samples run and the results appear below.</sub></p>

Easy Test+ is based on [AtCoder Easy Test v2](https://greasyfork.org/scripts/433152). Enable one or the other to avoid duplicate buttons.

## Running and submitting

| Action           | What it does                                        |
|------------------|-----------------------------------------------------|
| Run              | Runs that sample                                    |
| Test All Samples | Runs all samples                                    |
| Test & Submit    | Runs all samples and submits the code if they pass |

- The bottom panel runs your own input.
- Cancel the pending submission while the tests are running to stop the automatic submission.
- If the code, task, language or environment differs between the start of the tests and the submission, the submission is canceled and the results are kept.
- If no samples are found, nothing is tested or submitted.
- <kbd>Ctrl</kbd>+<kbd>Enter</kbd> tests and submits, and <kbd>Alt</kbd>+<kbd>Enter</kbd> tests all samples. <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>Alt</kbd>+<kbd>D</kbd> toggles the bottom panel. You can change the keys in the detailed settings of [Keyboard shortcuts](keyboard-shortcuts.en.md).

<p><img src="../images/easy-test-panel.png" alt="Result for each sample"><br><sub>The bottom panel. Switch samples with the tabs at the top. It shows the expected output, standard input, verdict, exit code, time, memory and standard output.</sub></p>

## Reading the results

- When Local Runner truncates the output at its limit, the result is `OLE` even if the beginning matches.
- When Local Runner transforms the code and line numbers in errors are shifted from the editor (for example, by imports added for a Java library), the error field starts with the number of shifted lines. This also applies to compile errors.

### Comparing output

- Enter a positive tolerance such as `1e-6` or `0.001`. An invalid value such as `10^-6` turns the field red and blocks testing and submission.
- Tolerance applies when both values are written as integers or decimals and at least one is a decimal. Exponential notation such as `1e3` is compared as text.
- The tolerance and its checkbox are fixed when you press a run button. You can change them again once all pending tests have finished.

## Execution environments

Depending on the site and language, you can choose AtCoder custom tests, Python in the browser, PaizaIO, Wandbox and others. C++ on Wandbox supports AtCoder Library.

- “Automatic” picks the first available runner in priority order. Browser Python starts loading Pyodide as soon as it is selected.
- Tests reuse the list. It refreshes when you change languages or return to the window in automatic mode. Choose “Refresh runners” to check again after starting Local Runner.
- To load Wandbox manually, choose “Load Wandbox compilers” and then select a compiler.
- A manual choice is saved per language, and retries stay on that environment.
- When an automatically chosen environment returns an internal error, the run is retried on another runner on that language’s list. If a different runner supplies the result, “Test & Submit” cancels submission.
- AtCoder custom tests run one at a time. In browsers with Web Locks, tests started in other tabs also wait their turn.

### Automatic runner priority

1. Choose “Easy Test+ settings” at the bottom right of the panel, or open the feature’s options under the relevant site in CP Toolkit settings.
2. Select a language. Numbered runners are tried in order. Use ↑ and ↓ to reorder them.
3. PaizaIO, Wandbox, [Judge0](https://ce.judge0.com/) and [Compiler Explorer](https://godbolt.org/) appear in the same list for supported languages. Choose “Enable for automatic runs” to append one. Their public server URLs and compilers are already configured.
4. To use your own server, enter a URL such as `localhost:8081` under “Add your own execution server” and choose “Add”.
5. “Remove” excludes a runner and deletes its URL if you added it yourself. Keep at least one runner. Edit the order from “Language overrides”. “Use defaults” also removes that language’s registered URLs.
6. Reload the page and choose “Automatic” as the runner.

Only enable trusted servers. They receive code and input during execution and retries after internal errors. Tampermonkey may request permission on first use. Problem pages and APIs requiring authentication are unsupported.

Custom servers use the [Local Runner protocol](local-runner.en.md). Easy Test+ selects a matching compiler from `list` and executes with `run`. For self-hosted Judge0 and Compiler Explorer, include the compiler in the URL, such as `https://example.org/languages/91` or `https://example.org/api/compiler/g152/compile`, respectively.

Added URLs are contacted only during execution and never used for precompilation. Wandbox saves Java as `prog.java`, so the copy sent there omits `public` on top-level types. The editor and submission source stay unchanged.

The configured server appears as a host and port, such as `localhost:8080`. AtCoder custom tests appear only on AtCoder. Pyodide runs Python on this device. Text treats the source as literal output.

Variants share an order. For example, Python3 covers CPython, PyPy and Codon. The browser runs Pyodide. Select a runner manually to match your submission environment.

The results for all samples show milliseconds from the action to the final verdict. This excludes preloading completed before the action.

### Local Runner

With [Local Runner integration](local-runner.en.md), supported languages run on the configured server. The bundled runner reports cumulative allocation for Java and peak memory usage for C, C++ and Python.

When precompilation is on and the server has a compatible environment, the code you are editing is sent to the server even if another environment is selected.

## Saved code

The last code you ran is kept for each task, for the latest 10 tasks by default. "Restore Last Code" restores it for the current task.

## AOJ and Library Checker

- Open the settings screen from the Tampermonkey menu and turn the feature on.
- The buttons are placed again when you move to another problem without reloading the page.
- AOJ samples come from AOJ's sample API. For problems the API has no samples for, they are read from the statement, below headings such as "Sample Input". They are not available on pages whose URL has no problem number, such as the Arena.
- On Library Checker, choose a language first.
- Output is compared as text with the allowable error, so a correct answer can show `WA` on problems that accept several outputs.

<p><img src="../images/easy-test-aoj.png" alt="Buttons added to the AOJ editor"><br><sub>A problem page on AOJ. The code buttons are above the editor, and “Test &amp; Submit” and “Test All Samples” are below it.</sub></p>

## Detailed settings

| Setting                                  | Default                |
|------------------------------------------|------------------------|
| Automatic runner priority | Configured server → AtCoder (where available) → Pyodide / Text |
| Precompile edited code on the linked server | On                     |
| Number of tasks to keep code for         | `10`                   |
| Allowed error                            | `1e-6`                 |
| On-page notifications                    | Use the common setting |

## Pages

- AtCoder task and submission pages
- Codeforces, yukicoder, AOJ and Library Checker problem pages
