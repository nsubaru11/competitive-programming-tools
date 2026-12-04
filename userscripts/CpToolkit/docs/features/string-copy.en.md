# Copy strings, numbers, and variables

[Back to the feature list](../../README.en.md#4-feature-list) ・ [日本語](string-copy.md)

> Click to copy inline code or a number or variable in a task statement formula. Inline code can be displayed with quotes or other wrappers.

<p><img src="../images/string-copy.png" alt="Copy strings, numbers, and variables"><br><sub>Single characters in code shown inside <code>'</code>.</sub></p>

## How it works

### Inline code in the statement

Click inline code to copy it with its displayed wrapper. When you copy a selection or use Copy statement, you get the original text.

### Formulas (KaTeX)

Click a number or variable to copy it. For example, click `12800000` in `√(x(12800000+x))` to copy that number.

- `10^9` is copied as `1000000000` by default. Other formats include `1_000_000_000` and `1e9`.
- Powers with a base other than 10 default to formula notation, such as `2^-3`. Other formats include `2**-3` and `pow(2, -3)`.

## Detailed settings

| Setting                                             | Default           |
|-----------------------------------------------------|-------------------|
| Wrapper for numbers in inline code                  | None              |
| Wrapper for single characters                       | Single quotes (') |
| Wrapper for other strings                           | Double quotes (") |
| Copy numbers in formulas                            | On                |
| Copy variables in formulas                          | On                |
| Format for numbers in formulas                      | Decimal           |
| Format for powers with a base other than 10         | Formula notation  |
| Suffix for integers outside the signed 32-bit range | Empty             |
| On-page notifications                               | Do not show       |

Choose Custom to set the text before and after inline code.

Decimal and grouped formats expand powers of 10 with exponents from −100 to 100. Set the suffix for integers outside the signed 32-bit range to `L` to copy, for example, `10^18` as `1000000000000000000L`.

Enable “On-page notifications” to see what you copied.

## Pages

- AtCoder task pages
