---
sidebar_position: 2
title: Sourcing, Subshells & Scope
description: Loading library code into your current shell, the difference between curly-brace grouping and parenthesized subshells, and how functions return a status vs. print data.
---

# Sourcing, Subshells & Scope

Bash scripts can share code across files, but *how* you load and structure that code determines whether it runs in your current shell or a disposable copy of it. This page covers sourcing, command grouping, and the return-vs-output distinction that trips up functions.

## Sourcing code

Running a script normally (`./script.sh`, or `bash script.sh`) starts a **new** bash process. Any variables or functions it defines vanish when it exits — you only get its output and exit status back.

`source file` (or the POSIX-portable equivalent, `. file` — the two are identical in bash) instead runs the file's contents **in your current shell**, exactly as if you'd typed those lines yourself. Variables and functions it defines stick around afterward. This is how you build a library of shared functions:

```bash
# lib/greetings — just function definitions, no code that runs on its own
greet() {
    echo "hello $1"
}
goodbye() {
    echo "goodbye $1"
}
```

```bash
# say-hi — sources the library, then uses its functions
source lib/greetings
greet Dave
```

```text
$ ./say-hi
hello Dave
```

Guard against a missing or misnamed file — `source` fails just like any other command:

```bash
source lib/greetings || { echo "greetings library not found" >&2; exit 1; }
```

### `source -p` — searching multiple directories

`source` accepts a `-p` flag with a colon-separated path list, so you don't have to hardcode a library's location:

```bash
libdirs=/lib
source -p "$libdirs" greetings
```

Bash searches every directory in the list for a file named `greetings` and sources the first match — the same idea as `$PATH`, but for library files.

### `$BASH_SOURCE` vs. `$0`

Inside a sourced file, `$0` still refers to the *top-level* script (or shell) that started everything — it does not change when you're sourced from somewhere else. `${BASH_SOURCE[0]}` is the path of the file currently being read, so it's what you want if a library needs to know its own location:

```bash
echo "0=$0 BASH_SOURCE=${BASH_SOURCE[0]}"
```

When run directly, both are the same file; when sourced from another script, `$0` reports the caller while `BASH_SOURCE` reports the library itself.

### Detecting "am I sourced or executed?"

A common idiom checks whether `return` succeeds — `return` only works inside a function or a sourced file, never at the top level of a directly-executed script:

```bash
if (return 0 2>/dev/null); then
    : # being sourced — definitions only, don't run demo code
else
    # being executed directly — safe to run test/demo code
    greet Dave
    goodbye John
fi
```

The surrounding `( )` runs the check in a subshell, so the `return` doesn't actually return from anything real; `2>/dev/null` silences the "can only \`return' from a function or sourced script" error when it's not sourced. This is bash's rough equivalent of Python's `if __name__ == "__main__":`.

:::note Only meaningful at the top level
This check only tells you something at a file's top level. Inside a function, `return` always succeeds regardless of how the file was loaded, so the trick doesn't apply there.
:::

## Curlies vs. parens

Wrap a sequence of commands in curly braces to group them, or in parentheses to run them in a **subshell** — bash forks a child process that inherits a copy of the current variables but can never write changes back to the parent:

| Syntax | Runs in | Variable changes |
| --- | --- | --- |
| `{ cmd1; cmd2; }` | Current shell | Persist after the block |
| `( cmd1; cmd2 )` | Subshell | Discarded when the block ends |

`{ }` needs a leading and trailing space and a trailing `;` (or newline) before the closing brace; `( )` needs neither.

The classic illustration is `cd`:

```bash
(cd /tmp && touch scratch.txt)
pwd
```

```text
/Users/dave/food
```

```bash
{ cd /tmp && touch scratch.txt; }
pwd
```

```text
/tmp
```

The parenthesized version's `cd` only affects the subshell — your actual shell never moved.

### Function bodies: braces vs. parens

The same choice applies to function definitions. A function written with curly braces runs in the current shell, so without `local`, it can clobber a caller's variables:

```bash
name=buddy
greet() {
    name=$1              # no `local` — leaks into the caller's scope!
    echo "hello $name"
}
greet Dave
echo "$name"
```

```text
hello Dave
Dave
```

`local name=$1` is the right fix. But writing the function with parentheses instead of braces forces it into its own subshell on every call, achieving the same isolation without `local`:

```bash
name=buddy
greet() (
    name=$1
    echo "hello $name"
)
greet Dave
echo "$name"
```

```text
hello Dave
buddy
```

This is handy when you're sourcing someone else's library and can't fix a missing `local`, or when you deliberately want a function to never be able to touch global state.

### Grouping into a pipeline

Because both forms are just compound commands, you can pipe a whole group into something else:

```bash
{ echo Dave | tr 'a' 'o'; } | nl
(echo Dave | tr 'a' 'o') | nl
```

```text
     1  Dove
```

:::caution A pipeline's right-hand side is also a subshell
`cmd | while read -r line; do count=$((count + 1)); done` looks like it should leave `count` set afterward — but the `while` loop is the right-hand side of a pipe, so bash runs it in a subshell. `count` reverts to whatever it was before the loop the moment the pipeline ends. Restructure with process substitution (`while read -r line; do ...; done < <(cmd)`) if you need the loop's variables to survive.
:::

## Return vs. output

Functions communicate back to their caller in two completely different ways — don't confuse them:

| | Mechanism | Carries | Captured with |
| --- | --- | --- | --- |
| **Return** (exit status) | `return N` | An integer, 0–255 | `$?` |
| **Output** (data) | `echo` / `printf` | Arbitrary text | `$(function ...)` |

```bash
my_func() {
    echo "hello from my_func"   # output
    return 0                    # return code
}

result=$(my_func)
code=$?
echo "result: $result"
echo "code:   $code"
```

```text
result: hello from my_func
code:   0
```

:::caution Capture `$?` immediately
`$?` is overwritten by *every* command. Check it as the very next line after the command you care about — inserting even one more command before `code=$?` gives you that command's status, not the one you wanted.
:::

### Return codes wrap at 256

An exit status is an unsigned 8-bit integer — only 0–255 is valid. Anything outside that range silently wraps around:

```bash
my_func() { return 300; }
my_func
echo "$?"
```

```text
44
```

`300 mod 256 = 44` — a return value that looks like a small, plausible number even though you returned something else entirely. If you're using a function's return code to report something like an error count, this can bite you.

### Only stdout gets captured

`$(...)` only captures a function's **standard output**. Anything written to standard error goes straight to the terminal and is not stored in the variable:

```bash
my_func() {
    echo "this is stdout"
    echo "this is stderr" >&2
    return 0
}

output=$(my_func)
echo "captured: $output"
```

```text
this is stderr
captured: this is stdout
```

This is also why redirecting a function's stderr away (`my_func 2>/dev/null`) never changes what ends up in a captured variable, and vice versa — they're two independent streams.

## Recap

- `source file` / `. file` run a file's code in your **current** shell — variables and functions persist. Running `./file` starts a **new** shell — nothing comes back but output and an exit status.
- Guard sourcing with `source file || exit 1`; use `source -p "$dirs" name` to search a colon-separated list of library directories.
- `$0` is the top-level script's name and doesn't change when sourced; `${BASH_SOURCE[0]}` is the file currently being read — use it when a library needs its own path.
- `if (return 0 2>/dev/null); then ... fi` at a file's top level detects "am I sourced?" — only meaningful outside a function.
- `{ cmd; }` groups commands in the current shell; `( cmd )` runs them in a subshell whose variable (and `cd`) changes never escape. The same distinction applies to function bodies — `func() ( ... )` forces every call into its own subshell.
- A pipeline's right-hand side (`cmd | while read ...`) also runs in a subshell — variables set inside a piped loop don't survive it.
- Functions **return** a 0–255 exit status via `return`, captured with `$?` immediately after the call, and **output** data via `echo`/`printf`, captured with `$(...)`. They are not interchangeable, and return codes silently wrap past 255.
