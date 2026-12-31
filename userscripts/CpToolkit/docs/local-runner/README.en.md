# Linked server

[Back to the feature list](../../README.en.md#4-feature-list) ・ [日本語](README.md)

> Set the server for Easy Test+, submission transforms and headers.

## How it works

All sites share one connection, which these features use.

- Running code with [Easy Test+](../easy-test/README.en.md)
- Transforming submissions with the [submission helper](../submission-helper/README.en.md)
- Adding the submission header ([Templates, header and footer](../source-comments/README.en.md); the submission helper on paiza)

Enter the URL of a server.

- Any server that implements the API below works. It does not have to run on your own computer.
- [Local Runner](../../../../local-runner/README.md) in this repository implements the API. It needs a separate installation.
- If you run Local Runner on your computer with its default settings, the URL is `http://localhost:8080`.

Code and input are sent to this server, so set only a server you trust. Tampermonkey may ask for permission for URLs other than `localhost`.

Easy Test+ works with Local Runner 1.x. Transforming submissions and fetching headers need Local Runner 2.0.0 or later.

## Detailed settings

| Setting    | Default                 |
|------------|-------------------------|
| Server URL | `http://localhost:8080` |

<p><img src="local-runner.png" alt="Server URL setting"><br><sub>The server URL field in the detailed settings.</sub></p>

## API required from the server

- Requests are `POST`ed to the URL in the detailed settings with a JSON body. Respond with JSON and an HTTP status in the 200s.
- For a request that cannot be processed, respond with an HTTP status in the 400s or 500s and the reason in `stderr`. With an optional `error` that has `kind` (one of `usage`, `input`, `environment`, `external` and `internal`), `message` (what happened) and `hint` (optional; what to do next), `message` and `hint` are shown instead of `stderr`.
- The `mode` of the request selects the operation. For Easy Test+ alone, `list`, `precompile` and `run` are enough.

| `mode`       | Used by                                                  | Request fields                                                                  | Response                                                                                                                                                                                                                                                                                           |
|--------------|----------------------------------------------------------|---------------------------------------------------------------------------------|----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| `list`       | Easy Test+, submission helper and headers                | None                                                                            | An array of `{language, compilerName, label}`. `language` is a language name (e.g. `Java`, `C++`, `Python`), and entries of the same family as the submission language become candidate environments. `label` is the name shown on screen                                                          |
| `precompile` | Easy Test+                                               | `sourceCode`, `compilerName`, `debug`                                           | `{status: "accepted"}`. Compiles the code being edited in advance. Respond at once, without waiting for the result                                                                                                                                                                                 |
| `run`        | Easy Test+                                               | `sourceCode`, `stdin`, `compilerName`, `debug`                                  | `status`, `exitCode`, `stdout`, `stderr`, `time` (ms), `memory` (cumulative allocation in KB; 0 hides it), `peakMemory` (optional; peak usage in KB), `lineOffset` (optional; lines added by the transformation), `stdoutTruncated` and `stderrTruncated` (whether stdout and stderr were cut off) |
| `transform`  | Submission helper                                        | `sourceCode`, `compilerName`, `header: false`, `debug: false`, `validate: true` | `status` (`success` or `compileError`), `sourceCode`, `diagnostics`, `diagnosticItems` and `inlinedClasses`. An import diagnostic can include `importName`.                                                                                                                                        |
| `status`     | Submission helper and headers                            | None                                                                            | `{status: "running", version: "2.0.0"}`, with the running server’s version.                                                                                                                                                                                                                        |
| `header`     | Templates, header and footer; submission helper on paiza | `compilerName`, `header`                                                        | `{status: "success", header}`. `header` is the text to put at the top of the submission, or `null` when none is set. A request `header` of `true` means the language default, and a string means the header with that name                                                                         |

- `compilerName` is the value returned by `list`. A server that handles several languages uses it to pick one.
- Each entry of `list` may also carry `family` and `match`.
    - `family` is the ID of the language family (`cpp`, `python3`, `java` and so on). When present, it is used instead of detecting the family from `language`.
    - `match` is an array of words. When several environments share a family, those whose words appear in the language name on the page come first, and the rest follow the order of `list`. For example, `["PyPy"]` on a PyPy environment makes it the first choice on PyPy pages.
- Memory is shown as usage when `peakMemory` is present, and as cumulative allocation when `memory` is present.
- When the sum of `header` and `transform` in `lineOffset` is not 0, the error field shows how many lines the error line numbers are shifted from the editor. Nothing is shown when `transform` is `null` (unknown because of a bundle command, or because the Java source could not be tokenized). Compile-error responses include it too.
- The `status` of `run` is one of `success`, `compileError`, `timeLimitExceeded`, `runtimeError`, `internalError` and `badRequest`.
- When you cut off stdout, set `stdoutTruncated` to `true`. Easy Test+ then reports OLE without comparing the output. `stderrTruncated` does not affect the verdict.
- `run` waits for the code to finish compiling before running it. On a compile error, respond with `status` `compileError` and the errors in `stderr`.
- `precompile` is sent about 180 ms after editing pauses. Other CP Toolkit requests are held while it waits for the response, so respond without waiting for the compile. A later `run` of the same code can use the result.
- `run` also holds other requests while it waits for the compile. Sending the response headers before waiting avoids this.
- When you stop the tests, Easy Test+ closes the connection without waiting for the `run` response. The server may then stop the run.

The full types are in [local-runner.ts](https://github.com/nsubaru11/competitive-programming-tools/blob/main/shared/src/local-runner.ts).

## Pages

- AtCoder contest pages
- Codeforces, AOJ, Library Checker and paiza
- yukicoder problem pages
