---
sidebar_position: 2
title: Functions
description: Define bash functions, pass arguments with $1 $@ $#, scope variables with local, and return exit codes vs printing output.
---

# Functions

A bash function is a mini program living inside your script: it takes arguments the same way a script does, can print output, and finishes with an exit status. Use functions to avoid copy-pasting the same block of commands, or calling out to a whole separate script file.

## Defining and calling

```bash
greet() {
  echo "hello $1"
}

greet Dave
```

```text
hello Dave
```

The syntax is `name() { commands; }`. You call it exactly like any other command — no special syntax, no parentheses at the call site.

:::note Order matters
Bash has to read the function definition before it's called. Define functions near the top of your script, above the code that calls them.
:::

## Arguments: `$1`, `$2`, `$@`, `$#`

A function gets its own set of positional parameters, separate from the script's — `$1` inside the function is the function's first argument, not the script's.

```bash
greet_all() {
  echo "got $# name(s)"
  for name in "$@"; do
    echo "hello $name"
  done
}

greet_all Dave Steve
```

```text
got 2 name(s)
hello Dave
hello Steve
```

| Variable | Meaning |
| --- | --- |
| `$1`, `$2`, … | Individual positional arguments |
| `$@` | All arguments; quoted as `"$@"`, expands to each argument as its own word — this is almost always what you want |
| `$#` | Count of arguments passed |

If no arguments were given, `"$@"` simply expands to nothing and a `for` loop over it runs zero times — no special-casing needed.

## Local variables

Variables set inside a function are **global by default** — they leak into and overwrite variables of the same name outside the function. This is a classic gotcha:

```bash
name=outer

greet() {
  name=$1     # oops — this clobbers the outer $name too
  echo "hello $name"
}

greet Dave
echo "$name"   # prints "Dave", not "outer"
```

Fix it with `local`, which scopes the variable to the function:

```bash
greet() {
  local name=$1
  echo "hello $name"
}
```

:::warning Always `local` your function variables
Unless you specifically intend to set a global, put `local` in front of every variable you assign inside a function. It's easy to forget and hard to debug once a function silently overwrites a variable elsewhere in the script.
:::

## Getting data out: printing vs `return`

Functions communicate results two ways, and they're not the same thing:

- **Output** — anything the function `echo`s (or otherwise writes to stdout) can be piped, redirected to a file, or captured with `$(...)`, exactly like an external program.
- **Exit status** — a number from 0–255 signaling success/failure, checked via `$?` or directly in an `if`. If you don't explicitly `return` one, a function returns the exit status of the last command it ran.

```bash
greet() {
  echo "hello $1"
  return 0
}

result=$(greet Dave)
echo "$result"
echo "exit status: $?"
```

```text
hello Dave
exit status: 0
```

Change `return 0` to `return 5` and `$?` becomes `5` — any non-zero value signals failure, same as for scripts and external commands.

Because functions behave like little programs, you can treat them like one everywhere: append their output to a file with `>>`, store it in a variable, or check success with `&&`/`||`.

```bash
greet Dave >> greetings.log
```

:::note `return` only works inside a function
`return` ends the *current function call* and sets its exit status. It's a syntax error to use it outside a function — at the top level of a script, use `exit` instead, which ends the whole script and optionally sets its exit status (e.g. `exit 1` for failure).
:::

## Recap

- Define with `name() { ...; }`; call it just like any other command.
- Functions get their own `$1`, `$2`, …; `"$@"` expands to all arguments as separate words; `$#` is the argument count.
- Variables assigned inside a function are global unless declared `local` — always `local` your function-scoped variables.
- A function communicates two things: printed output (capture with `$(...)`) and an exit status (0 = success, 1–255 = failure), set explicitly with `return N` or implicitly by the last command run.
- `return` only works inside a function; use `exit` to end a script from the top level.
