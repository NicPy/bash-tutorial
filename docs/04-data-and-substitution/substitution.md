---
sidebar_position: 3
title: Command, Arithmetic & Process Substitution
description: Capture command output, do inline integer math, and stream one command's output into another as if it were a file.
---

# Command, Arithmetic & Process Substitution

Three related pieces of syntax that all "substitute" something in place: a command's output, a math result, or a live data stream.

## Command substitution: `$(...)`

Runs a command and substitutes its standard output in place — into a variable, or directly as part of another command:

```bash
name=$(whoami)
echo "$name"
```

You'll also see the older backtick syntax, `` `whoami` `` — it does the same thing but is considered legacy.

### Why prefer `$( )` over backticks

Backticks nest badly. Each nested level needs its own backslash-escaping to keep the shell from closing the outer backtick early:

```bash
# backticks: nesting requires escaping, gets ugly fast
echo `echo \`whoami\``
```

`$( )` nests with zero extra effort — each `$(` / `)` pair is unambiguous:

```bash
echo "$(echo "$(whoami)")"
```

### Capturing command output into an array

Assigning unquoted command substitution into array parentheses word-splits the output (using `IFS`) into elements — the same word-splitting caveats as any unquoted expansion apply:

```bash
files=($(ls))
```

### Command substitution runs in a subshell

This matters: any variables a command modifies while running inside `$( )` **don't** persist afterward, because `$( )` forks a subshell.

```bash
i=5

my_func() {
  echo "hi"
  i=6
}

thing=$(my_func)
echo "$thing"   # hi
echo "$i"       # 5 -- unchanged, my_func ran in a subshell
```

If you call `my_func` directly (without capturing its output through `$( )`), it runs in the current shell and `i` really does become `6` — functions can modify global scope by default. It's specifically wrapping the call in `$( )` that isolates it.

:::note Bash 5.3+: `${ command; }` — capture output without a subshell
Bash 5.3 (2025) added an alternative form that captures a command's output *without* forking a subshell, so side effects on variables persist:

```bash
thing=${ my_func; }
echo "$thing"   # hi
echo "$i"       # 6 -- ran in the current shell this time
```

The space after `{` and the semicolon before `}` are both required. This is very new — check `bash --version` before relying on it; most systems won't have it yet. The trade-off: `$( )` is slower (it forks a process) but isolates side effects; `${ ; }` is faster and shares scope but can leak them.
:::

## Arithmetic expansion: `$(( ))` and `(( ))`

Bash can do integer math inline, without shelling out to `expr` or `bc`.

```bash
echo "$((2 + 2))"
```

```text
4
```

- `$(( ))` evaluates an expression and **substitutes the result** — use it wherever you want the value (assignment, `echo`, as an argument).
- `(( ))` evaluates an expression for its **side effects and exit status**, with no `$` — used standalone, or as the condition in `if`/`while`.
- Variables don't need a `$` inside either form: `a=2; b=3; echo "$((a + b))"` works.
- `let` is the original bash arithmetic command (`let "a = b + 1"`); `(( ))` covers the same ground and is generally what you'll reach for today.

### Operators

| Category | Operators |
| --- | --- |
| Arithmetic | `+` `-` `*` `/` `%` `**` |
| Comparison | `==` `!=` `<` `>` `<=` `>=` |
| Increment / decrement | `++` `--` (pre- and post-, e.g. `((i++))`, `((++i))`) |
| Ternary | `condition ? then : else` |

A few more, listed separately since they contain `|` characters that don't play nicely inside table cells:

- **Logical:** `&&`, `||`, `!`
- **Bitwise:** `&`, `|`, `^`, `~`, `<<`, `>>`
- **Compound assignment:** `+=`, `-=`, `*=`, `/=`, `%=`, `**=`, `<<=`, `>>=`, `&=`, `^=`, `|=`

Bash's own ternary example — a tiny "max" without a function:

```bash
a=2
b=3
max=$(( a > b ? a : b ))
echo "$max"
```

```text
3
```

### Integers only

There's no floating point:

```bash
echo "$((7 / 2))"
```

```text
3
```

For real decimal math you need an external tool (`bc`, `awk`, `python3`) — not covered here.

:::caution Non-numeric strings silently become `0`
```bash
a=hello
echo "$((a + 1))"
```

```text
1
```

Bash doesn't error — it just treats the unparseable string as `0`. This is a common source of silent bugs; validate any user-supplied "number" before doing math on it.
:::

### The exit-status gotcha

`(( expression ))` has its own exit status, and it's easy to get backwards in your head: **success (`0`) means the result was non-zero; failure (`1`) means the result was zero.**

```bash
(( 2 + 2 )); echo "$?"   # 0 -- success, result is 4 (non-zero)
(( 2 - 2 )); echo "$?"   # 1 -- failure, result is 0
```

This bites people using `set -e`: `(( i++ ))` when `i` is `0` "fails" (post-increment evaluates to the *old* value, `0`), even though `i` correctly becomes `1` — and under `set -e`, that failure can exit your whole script unexpectedly.

### Bases

A leading `0` is interpreted as **octal**:

```bash
echo "$((010))"
```

```text
8
```

:::caution `08` and `09` are invalid octal
Digits `8` and `9` don't exist in base 8, so `$((08))` is an error, not "8".
:::

Force a specific base with `base#number` — note the `$` is required on the variable inside the expression:

```bash
n=010
echo "$((10#$n))"   # force base 10 -> 10
echo "$((8#$n))"    # force base 8  -> 8
```

## Process substitution: `<(cmd)` and `>(cmd)`

Process substitution turns a command's input or output into something that *looks like a file* — so you can hand a live command to something that expects a filename, without a temp file, and without waiting for the whole thing to finish first (it streams).

- `<(cmd)` — expands to a filename; reading from it streams `cmd`'s **stdout**.
- `>(cmd)` — expands to a filename; writing to it streams into `cmd`'s **stdin** (the reverse direction; less common).

It looks similar to command substitution but is fundamentally different: `$(cmd)` captures text into memory; `<(cmd)` hands you a path you can read from like any file.

### Feeding two command outputs to `diff`

```bash
diff <(sort file1.txt) <(sort file2.txt)
```

No temp files, no separate steps — `diff` just sees two "files" to compare.

### The pipe-into-`while read` subshell trap

Everything to the right of a `|` runs in a subshell. That means variables modified inside a `while read` loop fed by a pipe vanish the moment the pipe closes:

```bash
count=0
grep d /usr/share/dict/words | while read -r word; do
  ((count++))
done
echo "$count"   # 0 -- lost! the loop ran in a subshell
```

Swap the pipe for input redirection from a process substitution instead, and the loop runs in your **current** shell — no subshell, no lost variables:

```bash
count=0
while read -r word; do
  ((count++))
done < <(grep d /usr/share/dict/words)
echo "$count"   # the real count -- and it starts processing before grep even finishes
```

:::caution Process substitution can mask a failing command's exit status
Because it streams instead of waiting for the producing command to finish, you lose easy access to that command's exit code — e.g. if `grep` above were given a nonexistent file, the error would print, but your script wouldn't easily notice it failed. Use it where that trade-off is acceptable.
:::

## Chapter 4 recap: don't execute untrusted data as a command

A bash variable holding the name of a command can simply be run — no `eval` required:

```bash
cmd=ls
$cmd          # runs ls, plain and simple
```

This is powerful, and that's exactly the danger: if `$cmd` ever comes from user input, running it directly means running **whatever the user typed** as code.

:::caution Never mix untrusted data with code you execute
Don't take a value from a user (an argument, a line of input) and run it directly as a command. Instead, gate it through a fixed set of choices you control — a `case` statement is the natural tool:

```bash
read -r sub
case "$sub" in
  start|stop|status)
    "$sub"   # bounded to a known allow-list, not arbitrary user text
    ;;
  *)
    echo "unknown command: $sub" >&2
    exit 1
    ;;
esac
```
:::

## Recap

- `$(cmd)` captures a command's standard output; prefer it over legacy backticks, which nest badly.
- `$(cmd)` (and functions called through it) run in a **subshell** — variable/global side effects don't survive. Bash 5.3+'s `${ cmd; }` avoids the subshell if you need side effects to persist.
- `$((expr))` substitutes an arithmetic result; `((expr))` evaluates for side effects/exit status; variables don't need `$` inside either.
- Arithmetic is integer-only; non-numeric strings silently evaluate to `0`; a result of `0` counts as **failure** (exit `1`) — a classic `set -e` gotcha.
- A leading `0` means octal; force a base explicitly with `base#number` (e.g. `10#$n`).
- `<(cmd)` gives you a filename that streams a command's stdout — great for `diff <(a) <(b)` and for avoiding the "pipe into `while read` runs in a subshell" trap.
- Process substitution streams rather than buffers, but makes the producing command's exit status harder to check.
- Never run a variable as a command when that variable's contents came from untrusted input — validate against a fixed set of choices (e.g. a `case` statement) instead.
