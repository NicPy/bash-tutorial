---
sidebar_position: 1
title: "Test, Brackets & Special Strings"
description: The real differences between test, [ ], and [[ ]] — quoting danger, glob vs. regex matching, numeric vs. string comparison — plus ANSI-C quoting for embedding tabs, newlines, and other special characters.
---

# Test, Brackets & Special Strings

`test`, `[ ]`, and `[[ ]]` all check a condition and return an exit status — but they parse their arguments very differently, and that difference is exactly where scripts get bitten. This page goes past "they're basically the same" into *why* `[[ ]]` is the safer default, plus how to embed tabs, newlines, and other special characters directly into strings.

## Three ways to write the same check

- **`test`** — a shell builtin (and, on most systems, also an external program on disk). It's a normal command: its arguments go through the usual word-splitting and glob (pathname) expansion before `test` ever sees them.
- **`[ ]`** — the exact same builtin as `test`, just invoked under a different name. The only syntactic difference is that `[` requires a matching `]` as its last argument. Same command, same parsing rules, same quoting hazards.
- **`[[ ]]`** — a bash *keyword*, not a command. Bash parses everything between `[[` and `]]` with special rules before any expansion happens, which is what unlocks safer, more powerful syntax.

```bash
test -f food.jpeg && echo "food.jpeg exists"
[ -f food.jpeg ] && echo "food.jpeg exists"
[[ -f food.jpeg ]] && echo "food.jpeg exists"
```

All three do the same thing here. `[[ ]]` can do everything `test`/`[ ]` can, plus more — there's rarely a reason to reach for the older forms in a bash script (they still matter for POSIX `sh` portability).

## Why `[[ ]]` is safer

### Word-splitting and globbing bite `[ ]`, not `[[ ]]`

Because `[`/`test` is a plain command, an unquoted variable or pattern on either side gets expanded by the shell *before* `[` runs — including pathname (glob) expansion against real files in the current directory:

```bash
f=test.jpeg
[ $f = *.jpeg ] && echo "is a jpeg" || echo "not a jpeg"
```

```text
not a jpeg
```

That looks safe — until a matching file actually exists in the directory:

```bash
touch food.jpeg test.jpeg
[ $f = *.jpeg ]
```

```text
bash: [: too many arguments
```

`*.jpeg` got expanded by the shell into `food.jpeg test.jpeg` (two words) before `[` ever ran, and `[` only accepts one argument on that side of `=`. The fix is to quote the pattern so it stays literal, but then you also lose glob matching entirely — `[ ]` can't have it both ways.

`[[ ]]` never has this problem: the keyword's parser handles pattern matching itself, so an unquoted right-hand side is treated as a glob pattern *by `[[ ]]`*, not by the shell's pathname expansion:

```bash
f=test.jpeg
[[ $f == *.jpeg ]] && echo "is a jpeg" || echo "not a jpeg"
```

```text
is a jpeg
```

### `==` in `[[ ]]`: glob pattern, unless you quote it

Quoting the right-hand side inside `[[ ]]` disables the pattern matching and forces a literal string comparison instead:

```bash
[[ $f == "*.jpeg" ]] && echo "literally *.jpeg" || echo "not literally *.jpeg"
```

```text
not literally *.jpeg
```

:::tip Rule of thumb
Inside `[[ ]]`, quote the left-hand side (the variable) out of habit, and quote the right-hand side too *only when you want a literal match instead of a glob pattern*.
:::

### `&&` and `||` work directly inside `[[ ]]`

`[[ ]]` understands `&&`/`||`/`!` as part of its own syntax:

```bash
[[ -f food.jpeg && -r food.jpeg ]] && echo "readable file"
```

`[ ]`/`test` predates that syntax — combining conditions there means either chaining separate `[ ]` commands with the shell's own `&&`/`||`, or using the older (and easy to misuse) `-a`/`-o` operators.

### `<` and `>` are always string comparisons — even in `[[ ]]`

This one catches people off guard: inside `[[ ]]`, `<` and `>` compare strings *lexicographically* (character by character, like a dictionary sort), never numerically — no matter how bash-y the syntax looks.

```bash
a=9
b=10
if [[ $b > $a ]]; then
  echo "b is greater than a"
else
  echo "uh oh"
fi
```

```text
uh oh
```

`"10"` sorts *before* `"9"` as a string (`'1'` comes before `'9'`), so the comparison fails even though `10 > 9` numerically. For numbers, use the dedicated numeric operators instead:

```bash
if [[ $b -gt $a ]]; then
  echo "b is greater than a"
fi
```

```text
b is greater than a
```

### `=~` — regex matching (bash only)

`[[ ]]` also supports matching against a full regular expression with `=~`. This only works inside `[[ ]]` — `test`/`[ ]` have no equivalent:

```bash
email="dave@example.com"
[[ $email =~ ^[a-z]+@[a-z]+\.[a-z]+$ ]] && echo "looks like an email"
```

```text
looks like an email
```

## Test operators reference

**File tests** (`test`, `[ ]`, and `[[ ]]` all support these):

| Operator | True when |
| --- | --- |
| `-e file` | path exists (any type) |
| `-f file` | exists and is a regular file |
| `-d file` | exists and is a directory |
| `-L file` | exists and is a symlink |
| `-r` / `-w` / `-x` `file` | exists and is readable / writable / executable |
| `-s file` | exists and is non-empty |

**String tests:**

| Operator | True when |
| --- | --- |
| `-z "$s"` | `$s` is empty |
| `-n "$s"` | `$s` is not empty |
| `==` / `=` | equal (glob pattern on the right, unquoted, inside `[[ ]]`) |
| `!=` | not equal |
| `<` / `>` | lexicographic order — always string, never numeric |
| `=~` | matches a regular expression (`[[ ]]` only) |

**Numeric tests** (identical in all three forms):

| Operator | True when |
| --- | --- |
| `-eq` / `-ne` | equal / not equal |
| `-lt` / `-le` | less than / less than or equal |
| `-gt` / `-ge` | greater than / greater than or equal |

## Numeric comparisons with `(( ))`

For numbers, bash's arithmetic evaluation context, `(( ))`, reads far more naturally than `-gt`/`-lt` — ordinary math operators (`> < >= <= == !=`) work as expected, and variables don't need a `$` prefix inside it:

```bash
a=9
b=10
if (( b > a )); then
  echo "b is greater than a"
fi
```

```text
b is greater than a
```

`(( ))` is exit-status based just like `[[ ]]`: a non-zero arithmetic result is "true" (exit `0`), and a result of `0` is "false" (exit `1`).

## Special strings: embedding escape characters

`echo` and plain quoting print backslash sequences literally by default:

```bash
echo "hello\tuser"
```

```text
hello\tuser
```

Bash offers two ways to turn `\t` and friends into the real character instead of a literal backslash-t:

1. `echo -e` tells the `echo` builtin to interpret backslash escapes.
2. `$'...'` — **ANSI-C quoting** — tells *bash itself* to expand escape sequences while parsing the string, no flag needed. This works anywhere a quoted string works, including variable assignments.

```bash
echo -e "hello\tuser"
echo $'hello\tuser'
```

```text
hello	user
hello	user
```

Common escape sequences recognized by `$'...'` (and by `echo -e` / `printf`):

| Escape | Meaning |
| --- | --- |
| `\n` | newline |
| `\t` | horizontal tab |
| `\v` | vertical tab |
| `\b` | backspace |
| `\\` | literal backslash |
| `\'` | single quote |
| `\nnn` | character with octal value `nnn` |
| `\xHH` | character with hex value `HH` |

### Storing special characters in a variable

```bash
var=$'hello\tworld'
echo "$var"
```

```text
hello	world
```

:::caution Quote it when you echo it
Without quotes, word-splitting collapses the embedded tab into a single space, same as any other whitespace: `echo $var` (no quotes) prints `hello world` with a plain space, losing the actual tab character. Quote the expansion (`"$var"`) to preserve it exactly.
:::

`\b` (backspace) is a fun way to see this concretely — the terminal visually erases characters, but the bytes are still there in the stream:

```bash
echo $'foo\b\b\bbar' | xxd
```

```text
00000000: 666f 6f08 0808 6261 720a            foo...bar.
```

`08` is the backspace byte, three of them, sitting right between `foo` and `bar` — the terminal just chooses not to render them.

People also stash a single special character in a short variable name for reuse, using `${}` to keep it from merging into the next word:

```bash
tab=$'\t'
echo "Dave${tab}Buddy"
```

```text
Dave	Buddy
```

Without the braces, `$tabBuddy` would be read as one (unset) variable name instead of `$tab` followed by the literal text `Buddy`.

## Recap

- `test cond`, `[ cond ]`, and `[[ cond ]]` all check a condition via exit status; `test` and `[ ]` are the same builtin, `[[ ]]` is a bash keyword with its own parser.
- `[ ]`/`test` arguments go through normal word-splitting and pathname expansion first — unquoted globs and variables can silently multiply into extra arguments (`too many arguments`).
- `[[ ]]` avoids that: quoting is mostly optional, `&&`/`||`/`!` work directly inside it, and an unquoted `==` pattern is matched as a glob by `[[ ]]` itself, not expanded by the shell.
- Quote the right-hand side of `==` inside `[[ ]]` to force a literal match instead of glob matching.
- `<` and `>` are **always** lexicographic string comparisons, even inside `[[ ]]` — use `-lt`/`-gt` or `(( ))` for numbers.
- `=~` does regex matching, and only works inside `[[ ]]`.
- `(( ))` is the natural home for numeric comparisons — ordinary math operators, no `$` needed on variables.
- `$'...'` (ANSI-C quoting) expands escapes like `\t`, `\n`, `\v`, `\b` while bash parses the string — no `echo -e` flag required, and it works in variable assignments too. Quote the expansion when you print it back out.
