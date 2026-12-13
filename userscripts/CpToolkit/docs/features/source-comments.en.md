# Templates, header and footer

[Back to the feature list](../../README.en.md#4-feature-list) ・ [日本語](source-comments.md)

> Insert your saved templates, and add your saved header and footer when you paste a complete solution.

<p><img src="../images/source-comments.png" alt="Templates, header and footer"><br><sub>The management screen. Switch the kind with the tabs, choose an entry in the list on the left and edit it on the right.</sub></p>

## The management screen

Open it from the "Template" button near the editor. The button changes color when a header or a footer is added to the current task.

- The "Templates", "Header" and "Footer" tabs each hold any number of entries. Add one with "+ New", and tidy up with "Duplicate" and "Delete".
- Each entry has a name and a language. Headers and footers can also use "All languages".
- The entry marked with "Use this one" is used, one per language. An entry for a language takes priority over one for all languages.
- Entries are saved when you leave the input field. Ctrl+S (Cmd+S on Mac) also saves.

| Key        | Action                                                           |
|------------|------------------------------------------------------------------|
| Ctrl+Enter | Insert the template, or apply the header and footer to the code  |
| Ctrl+S     | Save                                                             |
| Alt+1 to 3 | Switch tabs                                                      |
| Alt+N      | New entry                                                        |
| Tab        | Indent in the text field (Shift+Tab moves to the previous field) |
| Esc        | Close                                                            |

## Templates

Save the code you start from, for each language.

- "Insert into the editor" replaces the editor with the shown template. It asks first if the editor has code.
- Insertion adds the header and footer in the same way as pasting. The conversions of the [submission helper](submission-helper.en.md) are not applied.
- With "Insert the template automatically when the editor is empty" in the detailed settings, the template in use is inserted when you open a task or change the language. If you have not changed the inserted code, it follows the language.
- If you do not use templates, turn off "Use templates" in the detailed settings. The button then reads "Header/Footer".

## Header and footer

Adds comments you put in every solution, such as attached reference URLs, automatically.

- When pasting replaces the whole code, the header is added to the top and the footer to the bottom. Pasting part of the code adds nothing.
- "Apply to the code" adds them to the code now in the editor, without waiting for a paste.
- "Use different text for this task" creates text for that task alone. The shared text does not change. "Back to the shared text" removes it.
- Each entry has "Use a multi-line comment". Without it, single-line comments are used. The initial state follows "Default comment style" in the detailed settings.
- Without "Comment out when inserting", the text is inserted as written, so write the comment markers yourself.
- Changing the language also switches the comment syntax. Once you edit the inserted part, it is no longer rewritten.
- For languages whose comment syntax is unknown, nothing is inserted and a notification tells you so.
- If a header is set in [Local Runner](local-runner.en.md), a full paste adds the selected language’s header above the task header. In the detailed settings, you can put it below or leave it out. The same header is never added twice.
- If you enter a header name in the detailed settings, the header saved under that name is used instead of the language default. A notification tells you if no header has that name.

## Variables and storage

- `{url}`, `{task}` and `{contest}` become the task URL, the task ID and the contest ID.
- Your entries are included in "Back up settings to a file" on the settings screen. "Reset to defaults" does not delete them.
- Headers and footers from 3.5 and earlier are carried over: the entries saved with a name and the last content. The "Restore from history" list is not carried over.

## Detailed settings

| Setting                                                    | Default                |
|------------------------------------------------------------|------------------------|
| Use templates                                              | ON                     |
| Insert the template automatically when the editor is empty | OFF                    |
| Default comment style                                      | Single-line comments   |
| Where to put the Local Runner header                       | Above the task header  |
| Local Runner header name (empty for the language default)  | (empty)                |
| On-page notifications                                      | Use the common setting |

## Pages

- AtCoder task, submission and custom test pages
- yukicoder problem pages
- Codeforces, AOJ, Library Checker and paiza pages with a submission editor
