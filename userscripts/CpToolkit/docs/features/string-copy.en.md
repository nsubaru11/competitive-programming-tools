# Copy strings, numbers, and variables

[Back to the feature list](../../README.en.md#4-feature-list) ・ [日本語](string-copy.md)

> Click to copy inline code or a number or variable in a task statement formula. Inline code can be displayed with quotes or other wrappers.

<p><img src="../images/string-copy.png" alt="Copy strings, numbers, and variables"><br><sub>Single characters in code shown inside <code>'</code>.</sub></p>

## How it works

### Inline code in the statement

- Inline code is classified as a number (including signed integers, decimals, and scientific notation), a single ASCII character or another string. By default numbers are shown as they are, single characters in `'` and other strings in `"`.
- Numbers can also use the mixed wrapper, such as `'7'` for one digit and `"42"` otherwise. Choosing Custom shows the prefix and suffix fields for that kind, so each kind can have its own.
- A click copies the text with its wrapper. The wrapper is only drawn, so it is not included when you select and copy text, or in the output of Copy statement.
- Turning off the feature removes both click-to-copy and the wrappers.

### Formulas (KaTeX)

- Click a number or variable in a KaTeX formula to copy that token. For example, click `12800000` or `x` in `√(x(12800000+x))`. If hover highlighting is enabled, <kbd>Shift</kbd>-click to pin or unpin a highlight.
- A unary minus in a formula is copied with its number. A leading decimal point is copied with a zero, so `-.5` becomes `-0.5`. For subscripted variables and powers with compound exponents, clicking copies the individual number or variable.
- For powers with integer exponents, set separate copy formats for base `10` and other bases. Other powers default to the original notation, such as `2^-3`. You can also choose `2**-3`, `pow(2, -3)`, `Math.pow(2, -3)`, or `std::pow(2, -3)`.
- Decimal expansion in this feature applies to powers of `10`. Whether a power has an exact finite decimal depends on the expression. For example, `2^-3` equals `0.125`, while `3^-1` has a repeating decimal expansion.
- Choose `10^9`, `10**9`, `1000000000`, `1_000_000_000`, `1e9`, `pow(10, 9)`, `Math.pow(10, 9)`, or `std::pow(10, 9)` for powers of `10`. Decimal and grouped formats expand powers with exponents from −100 to 100. Outside that range, the power is copied as written. You can add any suffix, such as `L` or `n`, to decimal integers outside the signed 32-bit range (−2,147,483,648 to 2,147,483,647). For example, expanding `10^18` to decimal with the suffix `n` gives `1000000000000000000n`. Scientific notation and power expressions do not add a suffix. Some languages evaluate them as floating-point values; choose the decimal format when you need an exact integer literal.

## Detailed settings

| Setting                       | Default           |
|-------------------------------|-------------------|
| Wrapper for numbers in inline code | None |
| Wrapper for single characters | Single quotes (') |
| Wrapper for other strings     | Double quotes (") |
| Copy numbers in formulas | On |
| Copy variables in formulas | On |
| Format for numbers in formulas | Decimal |
| Format for powers with a base other than 10 | Formula notation |
| Suffix for integers outside the signed 32-bit range | Empty |
| On-page notifications | Do not show |

Under “On-page notifications”, choose a corner or “Use the common setting”. The notification shows “Copied to clipboard” with the copied text below it, for example `1_000_000`.

The “Prefix” and “Suffix” fields shown for Custom are both empty by default.

## Pages

- AtCoder task pages
