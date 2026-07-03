---
sidebar_position: 4
title: Loops
description: for loops over lists, globs, and ranges, C-style for ((...)), while/until loops, reading files line by line, and break/continue.
---

# Loops

Bash has three loop keywords — `for`, `while`, and `until` — and all three close with `done`. `for` is for iterating over a known list of things; `while`/`until` are for repeating based on a condition, including reading a file one line at a time.

## `for` over a list

```bash
for thing in foo bar baz; do
  echo "thing is $thing"
done
```

```text
thing is foo
thing is bar
thing is baz
```

It's a `for`-*in* loop: `for` picks each word from the list in turn and runs the loop body with it.

## `for` over arguments

Loop over everything passed to a script or function with `"$@"` (quoted, so each argument stays a separate word even if it contains spaces):

```bash
for arg in "$@"; do
  echo "arg is $arg"
done
```

If no arguments were given, `"$@"` expands to nothing and the loop simply doesn't run.

## `for` over a brace range: `{1..10}`

```bash
for i in {1..5}; do
  echo "i is $i"
done
```

```text
i is 1
i is 2
i is 3
i is 4
i is 5
```

`{1..5}` is brace expansion — it expands *before* bash even runs the `for` loop, turning into the literal list `1 2 3 4 5`. It works for letters too: `{a..f}` expands to `a b c d e f`.

:::warning Brace expansion doesn't see variables
`{1..$max}` does **not** work — brace expansion happens too early in bash's parsing to see `$max`'s value, so you just get the literal string `1..5` printed once instead of a range. For a variable-bounded range, use a C-style `for` loop (below) or `seq`.
:::

## `for` over a glob

A glob pattern is just another kind of list — bash expands it to matching filenames before the loop runs:

```bash
for file in *.sh; do
  echo "found $file"
done
```

## C-style `for ((...))`

For numeric loops with a variable bound, use the C-style form:

```bash
max=5
for ((i=0; i<max; i++)); do
  echo "i is $i"
done
```

The double parentheses put bash into arithmetic mode: `i=0`, then check `i<max` before each iteration, then run `i++` after each one. Inside `(( ))`, variables don't need a leading `$` — bash already knows `i` and `max` are variables.

## `while` loops

`while` repeats as long as its condition keeps succeeding:

```bash
while [[ -f file.txt ]]; do
  echo "file.txt is still here"
  sleep 1
done
```

Note the keyword difference from `if`: a loop uses `do`/`done`, not `then`/`fi`. This example polls once a second and stops the moment `file.txt` is deleted (from another terminal, a cron job, anything) — the condition is re-checked at the top of every iteration.

## `until` loops

`until` is the mirror image of `while` — it repeats as long as the condition keeps *failing*:

```bash
until [[ -f file.txt ]]; do
  echo "still waiting for file.txt"
  sleep 1
done
```

`until <cond>` behaves the same as `while ! <cond>`; most people default to `while` with a negated condition and reach for `until` rarely, but it reads nicely when the "wait until this becomes true" framing fits.

## Reading a file line by line: `while read`

Combining `while` with `read` — often called a "while read line" loop — is the standard way to process a file one line at a time in bash:

```bash
while read -r line; do
  echo "we read: $line"
done < file.txt
```

The loop's condition *is* the `read` call: it keeps going as long as `read` successfully reads another line, and stops the moment `read` hits end-of-input.

:::warning Loop bodies can't be empty
`while ...; do; done` is a syntax error — bash requires at least one command in the body. Use the null command `:` (or `true`) as a no-op placeholder if you need an empty-looking loop.
:::

:::warning A trailing line without a newline gets dropped
Since the loop's condition is `read`'s own success, a final line with no trailing newline character causes `read` to fail on it — so that last line never enters the loop. Guard against it by also checking that something was read:

```bash
while read -r line || [[ -n $line ]]; do
  echo "we read: $line"
done < file.txt
```
:::

:::note Line-by-line is slow
Looping over a file with `while read` in bash works fine, but it's noticeably slower than piping the whole file through a purpose-built tool like `grep` or `sed`. For simple filtering/transformation, prefer those; reach for `while read` when you need real per-line logic that a single external command can't express.
:::

## `break` and `continue`

`break` exits the loop immediately; `continue` skips the rest of the current iteration and jumps to the next one:

```bash
for i in {1..5}; do
  if [[ $i -eq 4 ]]; then
    break
  fi
  if [[ $((i % 2)) -eq 0 ]]; then
    continue
  fi
  echo "i is $i"
done
```

```text
i is 1
i is 3
```

Both work in `for`, `while`, and `until` loops alike.

## Recap

- `for thing in list; do ...; done` iterates over words, arguments (`"$@"`), brace ranges (`{1..10}`, `{a..f}`), or glob matches (`*.sh`) — they're all "just a list" to `for`.
- Brace expansion happens before variable expansion, so `{1..$max}` doesn't work — use `for ((i=0; i<max; i++))` for variable bounds.
- `while <cond>; do ...; done` repeats while the condition succeeds; `until` repeats while it fails.
- `while read -r line; do ...; done < file` is the standard file-line-by-line pattern; guard the final line with `|| [[ -n $line ]]` if the file might not end in a newline.
- Loop bodies can't be empty — use `:` as a no-op.
- `break` exits a loop early; `continue` skips to the next iteration.
