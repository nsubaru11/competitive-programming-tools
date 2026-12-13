# Templates, header and footer

[Back to the feature list](../../README.en.md#4-feature-list) ・ [日本語](source-comments.md)

> Insert your saved templates, and add your saved header and footer when you paste a complete solution.

<p><img src="../images/source-comments.png" alt="Templates, header and footer"><br><sub>The management screen. Switch the site and the kind with the tabs, choose an entry in the list on the left and edit it on the right.</sub></p>

## The management screen

Open it from the "Template" button near the editor. The button changes color when a header or a footer is added to the current task.

- The "Templates", "Header" and "Footer" tabs each hold any number of entries. Add one with "+ New", and tidy up with "Duplicate" and "Delete".
- Each entry has a name, a language and the site it is used on. Headers and footers can also use "All languages".
- A site tab lists the entries for that site only (marked "This site") and the entries for all sites. It opens on the current site.
- The entry marked with "Use this one" is used, one per site and language. An entry for one site takes priority over one for all sites, and an entry for a language over one for all languages.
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
- You can also insert the templates of another site from its tab.
- Insertion adds the header and footer in the same way as pasting. The conversions of the [submission helper](submission-helper.en.md) are not applied.
- With "Fill in the template when you open a problem" on the "Templates" tab, the template in use is inserted into an empty editor when you open a task or change the language. It is chosen per site (off at first). If you have not changed the inserted code, it follows the language.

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

- Variables in templates, headers and footers are replaced with the current problem. Each site has its own set, and variables a site does not have are left as written.

| Variable    | Value        | Sites                              |
|-------------|--------------|------------------------------------|
| `{url}`     | problem URL  | all                                |
| `{task}`    | problem ID   | all (the number on yukicoder)      |
| `{contest}` | contest ID   | AtCoder, Codeforces, AOJ (course ID) |
| `{title}`   | problem name | all but paiza                      |
| `{date}`    | today        | all                                |

- Your entries are included in "Back up settings to a file" on the settings screen. "Reset to defaults" does not delete them.
- Headers and footers from 3.5 and earlier are carried over: the entries saved with a name and the last content. The "Restore from history" list is not carried over.

## Detailed settings

| Setting                                                    | Default                |
|------------------------------------------------------------|------------------------|
| Default comment style                                      | Single-line comments   |
| Where to put the Local Runner header                       | Above the task header  |
| Local Runner header name (empty for the language default)  | (empty)                |
| On-page notifications                                      | Use the common setting |

## Pages

- AtCoder task, submission and custom test pages
- yukicoder problem pages
- Codeforces, AOJ, Library Checker and paiza pages with a submission editor
