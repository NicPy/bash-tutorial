---
sidebar_position: 3
title: Conditionals
description: if/elif/else, exit statuses, test and [ ] vs [[ ]], string/number/file checks, and combining conditions with && and ||.
---

# Conditionals

In bash, `if` doesn't evaluate a boolean — it runs a command and branches on that command's exit status. Once that clicks, everything else about conditionals falls into place.

## `if` / `elif` / `else` / `fi`

```bash
a=2
b=3

if [[ $a -eq $b ]]; then
  echo "a and b are the same"
elif [[ $a -gt $b ]]; then
  echo "a is bigger"
else
  echo "a and b differ"
fi
```

```text
a and b differ
```

The keywords: `if <condition>; then`, optional `elif <condition>; then` blocks, optional `else`, and always close with `fi` ("if" spelled backwards — yes, really).

## Exit status: `$?`

Every command finishes with a numeric exit status: `0` means success, anything `1`–`255` means failure. `$?` always holds the status of the *last* command that ran:

```bash
$ true; echo $?
0
$ false; echo $?
1
```

`true` and `false` are builtins that do nothing but succeed or fail — useful as placeholders or for testing. `if` works by running whatever command you give it and checking this same exit status; `[[ ]]`/`test` are just commands that happen to be designed for checking conditions.

## `test`, `[ ]`, and `[[ ]]`

Three ways to write the same kind of check, all equivalent to a plain command whose exit status `if` reads:

| Form | What it is |
| --- | --- |
| `test -f file.txt` | The `test` builtin, called by name |
| `[ -f file.txt ]` | Exact same builtin — `[` is just another name for `test`, and needs the trailing `]` as its literal last argument |
| `[[ -f file.txt ]]` | A bash *keyword* (not a command), with smarter parsing |

`[[ ]]` is a bashism (not available in plain `sh`), but it's the one to reach for in bash scripts: variables generally don't need quoting inside it, and it understands `&&`, `||`, `<`, `>`, and glob patterns natively instead of requiring escaped operators. Run `help test` or `help [[` in bash for the full list of everything either one supports.

## String tests

```bash
if [[ -n $1 ]]; then
  echo "argument was given"
fi
```

| Operator | True when |
| --- | --- |
| `-z "$s"` | `$s` is empty |
| `-n "$s"` | `$s` is not empty |
| `"$a" == "$b"` | strings are equal |
| `"$a" != "$b"` | strings are not equal |

Inside `[[ ]]`, the right-hand side of `==` is also treated as a glob pattern if left unquoted — `[[ $name == D* ]]` checks whether `$name` starts with `D`. Quoting the pattern (`"D*"`) turns off that behavior and checks for a literal match instead.

## Numeric tests

String `==` compares text, not numbers — `"10" == "9"` is false, but so is a numeric comparison you might expect to be true. For numbers, use the dedicated operators:

| Operator | True when |
| --- | --- |
| `-eq` | equal |
| `-ne` | not equal |
| `-lt` | less than |
| `-le` | less than or equal |
| `-gt` | greater than |
| `-ge` | greater than or equal |

```bash
count=3
if [[ $count -lt 5 ]]; then
  echo "still under the limit"
fi
```

## File tests

```bash
if [[ -f file.txt ]]; then
  echo "file.txt exists and is a regular file"
fi
```

| Operator | True when |
| --- | --- |
| `-e` | path exists (any type) |
| `-f` | exists and is a regular file (not a directory) |
| `-d` | exists and is a directory |
| `-s` | exists and is non-empty |
| `-r` / `-w` / `-x` | exists and is readable / writable / executable |

## Combining tests: `&&` and `||`

`&&` runs the next command only if the previous one succeeded; `||` runs it only if the previous one failed. This works both as a lightweight if/else and for combining multiple checks:

```bash
[[ -f file.txt ]] && echo "it exists" || echo "missing"
```

:::warning Careful chaining `&&`/`||` as if/else
`cmd1 && cmd2 || cmd3` isn't a true if/else — if `cmd2` itself fails, `cmd3` runs too, since `||` only cares that *something* before it failed. For anything beyond a trivial one-liner, use a real `if`/`else`.
:::

You'll also see `&&` used to require every step in a sequence to succeed before moving on, e.g. `mkdir build && cd build && make`.

## Negation: `!`

```bash
if [[ ! -f file.txt ]]; then
  echo "file.txt does not exist"
fi
```

`!` flips the exit status: success becomes failure and vice versa. It works in front of `[[ ]]`, `test`, or any other command.

## Any command as a condition

`if` doesn't require `test`/`[[ ]]` at all — any command works, since `if` only cares about the exit status:

```bash
if ls; then
  echo "ls worked"
else
  echo "ls failed"
fi
```

This is also how you'd branch on a real program succeeding or failing, e.g. `if apt-get update; then ...`.

:::note `[[ ]]` goes further
This page covers the everyday checks. `[[ ]]` also supports glob and regex matching (`==` against a pattern, `=~` against a regex) — useful enough to get its own deeper treatment later in this guide.
:::

## Recap

- `if <cond>; then ... elif <cond>; then ... else ... fi` — closes with `fi`.
- `$?` holds the exit status of the last command: `0` is success, non-zero is failure. `true`/`false` are builtins that just succeed/fail.
- `[ ]` and `test` are the same builtin; `[[ ]]` is a bash keyword with better parsing — prefer `[[ ]]` in bash scripts.
- String checks: `-z`/`-n` for empty/non-empty, `==`/`!=` for equality (with glob matching inside `[[ ]]`).
- Numeric checks: `-eq -ne -lt -le -gt -ge` (not `==`/`<`/`>`, which are string comparisons).
- File checks: `-f` regular file, `-d` directory, `-e` exists, `-s` exists and non-empty.
- `&&`/`||` chain commands on success/failure; `!` negates any command's exit status.
- Any command can be the condition of an `if` or `while` — not just `test`/`[[ ]]`.
