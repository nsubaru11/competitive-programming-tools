# Templates, header and footer

[Back to the feature list](../../README.en.md#4-feature-list) ・ [日本語](source-comments.md)

> Insert your saved templates, and add your saved header and footer when you paste a complete solution.

<p><img src="../images/source-comments.png" alt="Templates, header and footer"><br><sub>The management screen. Switch the site and the kind with the tabs, choose an entry in the list on the left and edit it on the right.</sub></p>

You can save any number of entries of the following three kinds.

| Kind     | What it holds                                     | When it is used                       |
|----------|---------------------------------------------------|---------------------------------------|
| Template | The code you start from                           | Inserted in place of the editor's code |
| Header   | Text for the top, such as the URL you referred to | Added to the top of pasted code       |
| Footer   | Text for the end                                  | Added to the end of pasted code       |

## Saving entries

Open the management screen from the "Template" button near the editor. The button changes color when a header or a footer is added to the current task.

1. Choose a site tab and a kind tab.
2. Press "+ New" and enter the name, language, site and text.

- Entries are saved when you leave the input field. Ctrl+S (Cmd+S on Mac) also saves.
- Tidy up with "Duplicate" and "Delete".
- A site tab lists the entries for that site only (marked "This site") and the entries for all sites. It opens on the current site.
- Headers and footers can also use "All languages".
- If another tab changes or deletes the entry you are editing, your edits are saved as a separate entry with "Use this one" turned off.

### Which entry is used

The entry marked with "Use this one" is used. You can mark one per site and language. When several apply, the priority is as follows.

- An entry for one site comes before an entry for all sites.
- An entry for a language comes before an entry for "All languages".

### Keys on the management screen

| Key        | Action                                                           |
|------------|------------------------------------------------------------------|
| Ctrl+Enter | Insert the template, or apply the header and footer to the code  |
| Ctrl+S     | Save                                                             |
| Alt+1 to 3 | Switch the kind tabs                                             |
| Alt+N      | New entry                                                        |
| Tab        | Indent in the text field (Shift+Tab moves to the previous field) |
| Esc        | Close                                                            |

## Templates

- "Insert into the editor" replaces the editor's content with the shown template. It asks first if the editor has code.
- The tab of another site lets you insert the templates of that site too.
- The header and footer are added to the inserted code. The conversions of the [submission helper](submission-helper.en.md) are not applied.

### Automatic insertion

With "Fill in the template when you open a problem" on the "Templates" tab, the template in use is inserted into an empty editor when you open a task or change the language. If you have not changed the inserted code, it follows the language. It is chosen per site and is off at first.

## Header and footer

### When they are added

- They are added when you paste over the whole code. Pasting part of the code adds nothing.
- "Apply to the code" adds them to the code now in the editor, without waiting for a paste.
- Changing the language rewrites the added part with that language's comments. Once you edit the added part, it is no longer rewritten.
- For languages whose comment syntax is unknown, nothing is added and a notification tells you so.

### Text for one task

"Use different text for this task" creates text for the current task alone. The shared text does not change. "Back to the shared text" removes it.

### Comment styles

Choose under "Comment" for each entry.

| Choice             | What is inserted                                         |
|--------------------|----------------------------------------------------------|
| Comment each line  | `//` or the like on every line                           |
| One block comment  | The whole text wrapped in `/* */` or the like            |
| No comment (insert as written) | The text as written, so write the comment markers yourself |

"One block comment" is not offered for languages without block comments.

### Local Runner header

If a header is set in [Local Runner](local-runner.en.md), the header for the selected language is added above the header saved here. The same header is never added twice.

- In the detailed settings, you can put it below or leave it out.
- If you enter a header name in the detailed settings, the header with that name is used instead of the language default. A notification tells you if no header has that name.

## Variables

Variables in templates, headers and footers are replaced with the current task. Variables a site does not have are left as written.

| Variable      | Value        | Sites                                |
|---------------|--------------|--------------------------------------|
| `{url}`       | problem URL  | all                                  |
| `{task}`      | problem ID   | all (the number on yukicoder)        |
| `{contest}`   | contest ID   | AtCoder, Codeforces, AOJ (course ID) |
| `{title}`     | problem name | all                                  |
| `{date}`      | today        | all                                  |

## Saved entries

- They are included in "Back up settings to a file" on the settings screen. "Reset to defaults" does not delete them.
- Headers and footers from 3.5 and earlier are carried over: the entries saved with a name and the last content. The "Restore from history" list is not carried over.

## Detailed settings

| Setting                                                    | Default                |
|------------------------------------------------------------|------------------------|
| Where to put the Local Runner header                       | Above the task header  |
| Local Runner header name (empty for the language default)  | (empty)                |
| On-page notifications                                      | Use the common setting |

## Pages

- AtCoder task, submission and custom test pages
- yukicoder problem pages
- Codeforces, AOJ and Library Checker pages with a submission editor
