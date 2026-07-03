---
sidebar_position: 2
title: Regular Expressions and mapfile
description: Match and capture text with bash's built-in regex engine ([[ =~ ]] and BASH_REMATCH), then read lines into an array efficiently with mapfile/readarray.
---

# Regular Expressions and mapfile

Bash ships with its own regular expression engine (no forking to `grep` or `sed` required) and a builtin for slurping lines straight into an array. Both let you replace multi-command pipelines with a couple of bash-native lines.

## Matching with `[[ =~ ]]`

The `=~` operator inside `[[ ]]` tests a string against an extended regular expression and returns true/false as its exit status:

```bash
input="Dave"
re='^(Dave|Joe)$'

if [[ "$input" =~ $re ]]; then
  echo "match"
else
  echo "no match"
fi
```

```text
match
```

## Capture groups: `${BASH_REMATCH[@]}`

After a successful `=~` match, bash fills the array `BASH_REMATCH` with the results. Index `0` is always the **entire matched string**; index `1` is the first parenthesized capture group, index `2` the second, and so on.

```bash
input="Dave"
re='^([DJ].*)$'

[[ "$input" =~ $re ]]
printf '%s\n' "${BASH_REMATCH[@]}"
```

```text
Dave
Dave
```

Here the whole match (`BASH_REMATCH[0]`) and the first capture group (`BASH_REMATCH[1]`) happen to be identical, because the single capture group wraps the entire pattern.

## Anchors, classes, and quantifiers

A quick reference for the basics used above and below:

| Syntax | Meaning |
| --- | --- |
| `^` | Start of string |
| `$` | End of string |
| `.` | Any single character |
| `*` | Zero or more of the previous atom |
| `+` | One or more of the previous atom |
| `?` | Zero or one of the previous atom |
| `{n}` | Exactly `n` of the previous atom |
| `[0-9]`, `[a-z]` | Character class |
| `[^...]` | Negated character class |
| `(...)` | Capture group |
| `a\|b` | Alternation ("a" or "b") |

:::note Store the pattern in a variable, and keep it unquoted
Put the regex in a variable and use it **unquoted** on the right-hand side of `=~`: `[[ "$input" =~ $re ]]`. If you quote the pattern (`[[ "$input" =~ "$re" ]]`) or write it as a quoted literal, bash treats it as a **literal string** instead of a regex — special characters like `^ $ . * + ?` lose their meaning and matching breaks silently. Keeping the pattern in a variable also makes multi-line/complex expressions much easier to read.
:::

## Regex vs. globs

`[[ str == pattern ]]` and `[[ str =~ regex ]]` look similar but use two different pattern languages:

| | Glob (`==`) | Regex (`=~`) |
| --- | --- | --- |
| Any character | `?` | `.` |
| Zero or more of anything | `*` | `.*` |
| Zero or more of the *previous* atom | n/a | `*` |
| Character class | `[abc]` | `[abc]` (same) |

The trap: `*` alone means "match anything" in a glob, but in a regex it means "zero or more of whatever came right before it" — `a*` in a regex matches `""`, `a`, `aa`, `aaa`, etc., **not** "a followed by anything."

## Putting it together: extracting data from filenames

A realistic use case: filenames like `family party - 20230115.txt` where you want to pull out the name and the date, reformatted as `date: name`.

```bash
filename="family party - 20230115.txt"
re='^(.+) - ([0-9]{4})([0-9]{2})([0-9]{2})\.[^.]+$'

if [[ "$filename" =~ $re ]]; then
  name="${BASH_REMATCH[1]}"
  year="${BASH_REMATCH[2]}"
  month="${BASH_REMATCH[3]}"
  day="${BASH_REMATCH[4]}"
  echo "$year-$month-$day: $name"
else
  echo "skipping, no match: $filename"
fi
```

```text
2023-01-15: family party
```

Compare this to a `basename` + `cut` pipeline doing the same job — the `cut`-based version forks external processes on every file, while the regex version does everything with bash builtins. For a handful of files it won't matter; across thousands of files in a loop, the builtin regex version is noticeably faster because there's no process creation overhead per iteration.

:::tip Regex isn't always the answer
Regex is powerful but can get brittle to read and maintain. If a simple `cut`, `basename`, or parameter expansion solves the problem clearly, that's a perfectly fine choice — reach for regex when the pattern is genuinely irregular enough to need it.
:::

## `mapfile` / `readarray` — reading lines into an array

`mapfile` (and its exact synonym `readarray` — same builtin, same options) reads lines of input straight into an array, one element per line:

```bash
mapfile -t lines < data.txt
printf "<%s>\n" "${lines[@]}"
```

```text
<Yo, what's up everyone?>
<My name's Dave>
<and you suck at programming.>
```

The `-t` flag strips the trailing newline from each line. Without it, every array element still has its newline attached, which is rarely what you want:

```bash
mapfile lines < data.txt      # no -t
printf "<%s>" "${lines[@]}"
```

```text
<Yo, what's up everyone?
><My name's Dave
><and you suck at programming.
>
```

:::note Requires bash 4.0+
`mapfile`/`readarray` were added in bash 4.0. macOS ships bash 3.2 as `/bin/bash` by default, so this won't exist there unless you install a newer bash (e.g. via Homebrew).
:::

## Reading from a command with process substitution

`mapfile` reads from its standard input (or from a file given via redirection). To load the *output of a command* into an array, pair it with process substitution — `< <(command)`:

```bash
mapfile -t files < <(ls images/)
printf "%s\n" "${files[@]}"
```

This avoids a subshell pipeline and gets the command's output directly into the array.

## Other useful options

- `-n COUNT` — stop after reading `COUNT` lines instead of the whole input:

  ```bash
  mapfile -t -n 2 first_two < data.txt
  ```

- `-C callback -c QUANTUM` — run a function every `QUANTUM` lines as they're read (default quantum is 5000), useful for progress reporting on very large inputs.

:::tip Mind your memory
`mapfile` loads the entire input into memory at once. That's fine for a config file or command output, but be careful pointing it at a huge file — a `while read` loop that processes one line at a time is more appropriate when the file could be large.
:::

## Why not `for line in $(cat file)`?

It's tempting to write `for line in $(cat file); do ...; done`, but `$(cat file)` is first **word-split** on whitespace (not just newlines) and then **glob-expanded**. A line containing spaces gets broken into multiple loop iterations, and any `*` or `?` in the text can accidentally expand against real filenames. `mapfile -t` (or the equivalent `while read -r line; do arr+=("$line"); done < file`) reads whole lines intact, with no splitting or globbing surprises — `mapfile` just does it in one builtin call instead of a hand-written loop.

## Recap

- `[[ "$str" =~ $re ]]` matches `$str` against the extended regex in `$re`, keep the pattern **unquoted** (or in a variable) so special characters stay special.
- After a match, `${BASH_REMATCH[@]}` holds the full match at index `0`, then each capture group in order.
- Basics: `^ $` anchors, `.` any char, `* + ? {n}` quantifiers, `[...]`/`[^...]` classes, `(...)` capture groups, `|` alternation.
- Regex and glob patterns look alike but differ: `*` means "any characters" in a glob but "zero-or-more of the previous atom" in a regex.
- `mapfile -t arr < file` reads lines of a file into an array; `-t` strips the trailing newline from each element.
- `mapfile -t arr < <(cmd)` (process substitution) loads a command's output into an array the same way.
- `readarray` is an exact synonym for `mapfile`.
- Prefer `mapfile`/`while read` over `for line in $(cat file)` — the latter word-splits and glob-expands, silently mangling lines with spaces or special characters.
- `mapfile` loads everything into memory at once — fine for modest input, risky for huge files.
