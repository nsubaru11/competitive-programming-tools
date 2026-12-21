# Submission helper

[Back to the feature list](../../README.en.md#4-feature-list) ・ [日本語](README.md)

> Prepare pasted code for submission.

**This feature is off by default. Turn it on in settings.**

<p><img src="submission-helper.png" alt="Code converted with Local Runner"><br><sub>Java code converted with Local Runner, with folding after pasting turned on. The class is renamed to <code>Main</code>, the <code>lib</code> imports become comments, and the library classes in use are added at the end.</sub></p>

## How it works

Pasting a complete solution transforms it into a form that can be submitted. Pasting part of the code into the editor leaves the code unchanged.

- If you submit while the code is being transformed or the header is being fetched, the submission waits until they finish.
- It is not submitted if the task, language or code changes while waiting, or if the transform fails. A failed transform shows the imports that could not be found or the first error.
- In the detailed settings, the outermost blocks and comments can be folded after the transform. Nested blocks are not folded.
- The keys for submitting and folding are in [Keyboard shortcuts](../keyboard-shortcuts/README.en.md).

<p><img src="submission-helper-imports.png" width="424" alt="Notification for imports that could not be found"><br><sub>Imports that could not be found are listed in a notification. Open “Full diagnostics” for details.</sub></p>

## What the transform does

### How the language is chosen

| Site                        | Taken from                                   |
|-----------------------------|----------------------------------------------|
| AtCoder, yukicoder          | The language selected on the site            |
| Codeforces                  | The language selector of the submission form |
| AOJ, paiza, Library Checker | The language the editor reports              |

If the editor cannot tell the language, such as a shared C/C++ mode, the code is not transformed.

### With a linked server

With a [linked server](../local-runner/README.en.md), the code is transformed with the server language that matches the selected language. The server decides what is done. The following applies to Local Runner.

- For Java, it expands libraries and renames the class to `Main`.
- For other languages, it runs the conversion command you set (`bundle`) and rewrites a debug variable. Local Runner's `debugFlag` setting decides which variable.

For library setup, supported imports, and **the limits on `import static`**, see [Java libraries in Local Runner (Japanese)](../../../../local-runner/README.md#java-のライブラリを使う).

If the server reports a transform error, the editor keeps the original code and the basic transform below is skipped.

### Basic transform

The browser transforms the code itself when the linked server feature is off, the server is unreachable, or no compiler matches the language. It works on tokens, so it can be wrong more often than the server, and it keeps the original code when it cannot decide. The settings in this section do not apply when the server is used.

**Debug variable**: if you enter its name in the detailed settings, it is set to `false`.

- In Java, the target is a `boolean name = true` declaration directly in the class that runs.
- In Python, C, C++, Go and Rust, it is rewritten when exactly one declaration or assignment exists outside blocks. If there are two or more, the original code is kept and a notification tells you so.

**Java class name**: the package declaration is removed, and the top-level type that declares `main` is renamed to `Main`. Turn this off in the detailed settings to keep both the package declaration and the class name.

- An entry type already named `Main` keeps its name.
- The transform works on tokens, so it can also rename variables with the same name as the type. It preserves comments and strings.
- In these cases it keeps the original code and shows a notification.
    - The entry type cannot be identified
    - Renaming would collide with an existing `Main`
    - A member reference such as `new A().A` is ambiguous
- Use ordinary whitespace and line breaks.
- If the file declares a type or type parameter named `String`, or imports a different `String`, write the `main` parameter as `java.lang.String[]` or `java.lang.String...`.

**Libraries**: if you set the library package (e.g. `mylib`) in the detailed settings, pasting code that imports it shows a notification with a link to the setup steps. Submitting that code as it is causes a compile error.

## Submission header

The header is added by [Templates, header and footer](../source-comments/README.en.md). On paiza, which does not have that feature, the submission helper adds the header for the language while the linked server is reachable.

## Detailed settings

| Setting                                                                    | Default                |
|----------------------------------------------------------------------------|------------------------|
| Fold the outermost blocks and comments after pasting                       | Off                    |
| Debug variable to set to false in the basic transform                      | (empty)                |
| In the basic transform, remove the package declaration and rename to Main  | On                     |
| Java library package that the basic transform cannot expand                | (empty)                |
| Notification position                                                      | Use the common setting |

The debug variable name, the option to remove the Java package declaration and rename the class to Main, and the library package are shared across all sites. They apply only to the browser’s basic transform. The linked server follows its own settings.

## Pages

- AtCoder task, submission and custom test pages
- yukicoder problem pages
- Codeforces, AOJ, Library Checker and paiza pages with a submission form or an editor
