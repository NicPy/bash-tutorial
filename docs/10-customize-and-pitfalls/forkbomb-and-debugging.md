---
sidebar_position: 3
title: Fork Bombs & Debugging
description: Understand (but never run) the classic bash fork bomb, how ulimit protects you, and a practical toolkit for debugging bash scripts.
---

# Fork Bombs & Debugging

A fork bomb is bash syntax you should be able to *recognize*, never *run*. The second half of this page is the opposite — a debugging toolkit you should actually use every time a script misbehaves.

## The fork bomb

The classic bash fork bomb is famous internet-meme code:

```bash
:(){ :|:& };:
```

:::danger Do not run this command — anywhere, ever, for fun
This is presented so you can **recognize and understand it**, not so you can try it. On a system without process limits configured, it can make a machine completely unresponsive, sometimes requiring a hard power cycle to recover. Read this section, don't type the command into a live terminal.
:::

### Unminified, it reads like this

```bash
:() {
    : | : &
};
:
```

That's easier to parse once you rename `:` (bash's built-in null command, which can be overridden) to something readable, like `bomb`:

```bash
bomb() {
    bomb | bomb &
};
bomb
```

Breaking it down:

- `bomb() { ... }` defines a function named `bomb`.
- Inside itself, `bomb` calls `bomb | bomb` — it invokes **two more copies of itself**, piped together.
- `&` backgrounds that pipeline, so the parent doesn't wait around — it just keeps going, spawning more.
- The final `bomb` (outside the function body) is the trigger that actually calls the function for the first time.

### Why it hangs a machine: unbounded, exponential process creation

Every call to `bomb` spawns two new `bomb` processes, each of which immediately spawns two more, recursively, with nothing that ever stops it. The process count doubles at every layer: 1, 2, 4, 8, 16, 32, 64, 128, 256... This is exponential growth with no base case, no exit condition, and no limit — it will keep forking new processes until the operating system runs out of resources (process table entries, memory, CPU scheduling capacity) to hand out. At that point the machine can become unresponsive to the point that even logging in to kill things no longer works, because starting a new login shell requires forking a process too.

### How `ulimit -u` protects you

`ulimit -u` caps the number of processes a user can have running at once. Setting a sane limit means a runaway fork loop hits a wall — new forks start failing with "resource temporarily unavailable" — instead of consuming the whole machine:

```bash
# check your current process limit
ulimit -u

# set a cap for the current shell (soft limit)
ulimit -u 4096
```

Putting a reasonable `ulimit -u` in your shell's startup config (or configuring it system-wide via `/etc/security/limits.conf` on Linux) is a cheap insurance policy — it doesn't just protect against someone typing a fork bomb on purpose, it also catches an accidental infinite-recursion bug in your own script before it takes the whole system down.

## Bonus: Debugging Session

Most debugging in bash comes down to one question: what did the shell actually do, versus what did I think it would do? These tools make that gap visible.

### `bash -x` and `set -x` — trace every command

Running a script with `-x` prints each command to stderr, with variables and expansions already substituted, right before it executes:

```bash
bash -x myscript.sh
```

```text
+ name=Dave
+ echo 'hello Dave'
hello Dave
```

The `+` prefix marks trace output (that's the default `PS4`) so you can tell it apart from the script's real output. You can also turn tracing on and off around just the part you care about, from inside the script itself:

```bash
set -x    # tracing on
suspicious_function
set +x    # tracing off
```

### `PS4` — make the trace more useful

By default every traced line just gets a `+ `. Once a script has functions and loops, that's not enough to tell where you are. Add the line number (and even the function name) to `PS4`:

```bash
export PS4='+ ${BASH_SOURCE}:${LINENO}:${FUNCNAME[0]:-main}: '
set -x
```

```text
+ myscript.sh:12:main: name=Dave
+ myscript.sh:14:greet: echo 'hello Dave'
```

### `set -e`, `set -u`, `set -o pipefail` — fail loudly instead of silently

These three flags turn off bash's default "keep going no matter what" behavior, which is usually not what you want in a script:

```bash
set -e            # exit immediately if any command fails (non-zero exit)
set -u            # error on use of an unset variable, instead of silently using ""
set -o pipefail   # a pipeline's exit status is the last non-zero one, not just the last command's
```

A common combined form at the top of a script:

```bash
#!/usr/bin/env bash
set -euo pipefail
```

`set -e` alone has real edge cases (it doesn't trigger inside conditionals like `if cmd; then`, for example), so it's not a silver bullet — but combined with `-u` and `pipefail` it catches a large class of "the script kept running after something already went wrong" bugs.

### `trap ... DEBUG` — run code before every command

`trap` can hook the special `DEBUG` pseudo-signal, which fires before every simple command in a script. It's a lightweight way to build your own trace without `-x`:

```bash
trap 'echo "about to run: $BASH_COMMAND"' DEBUG
```

```text
about to run: name=Dave
about to run: echo hello Dave
hello Dave
```

### Reading error messages

Bash error messages usually name the script, the line number, and what went wrong — read them left to right rather than skimming for a keyword:

```text
myscript.sh: line 12: foo: command not found
myscript.sh: line 20: [: too many arguments
```

`command not found` almost always means a typo, a missing `$` on a variable holding a command name, or a `PATH` problem. `too many arguments` inside `[ ... ]` almost always means an unquoted variable expanded to more than one word (or zero words) — quote your variables (`"$var"`) to fix most of these.

### ShellCheck

[ShellCheck](https://www.shellcheck.net/) is a static analyzer for shell scripts that catches a huge number of these pitfalls — unquoted variables, useless `cat`, unreachable code, `[ ]` vs `[[ ]]` mistakes — before you ever run the script:

```bash
shellcheck myscript.sh
```

It's available as a CLI tool, a web page, and editor plugins for most editors. Running it on every script you write catches a large fraction of the mistakes covered on this page automatically.

:::tip A practical debugging order
When a script misbehaves: (1) run it with `bash -x` to see what actually executed, (2) add `set -euo pipefail` at the top so failures stop the script instead of cascading silently, (3) run it through ShellCheck to catch quoting and logic issues before they bite you, (4) reach for `trap ... DEBUG` or a custom `PS4` only if you need finer-grained visibility than `-x` alone gives you.
:::

## Recap

- The fork bomb `:(){ :|:& };:` defines a function that recursively forks two copies of itself in the background with no base case — process count doubles every generation until the system runs out of resources. Understand it; never run it.
- `ulimit -u` caps how many processes a user can run at once — set a sane value so a runaway fork loop (malicious or accidental) hits a wall instead of taking down the machine.
- `bash -x script.sh` (or `set -x`/`set +x` around a section) traces every command as it actually executes, with expansions already applied.
- Customize `PS4` to add line numbers and function names to trace output — far more useful than the default `+ `.
- `set -e` (exit on error), `set -u` (error on unset variables), and `set -o pipefail` (propagate pipeline failures) — combine as `set -euo pipefail` at the top of scripts to fail loudly instead of silently continuing.
- `trap '...' DEBUG` runs a command before every simple command — a lightweight custom trace mechanism.
- Read error messages left to right: they name the script, line number, and failure. "command not found" and "too many arguments" in `[ ]` are the two most common ones you'll see.
- Run scripts through [ShellCheck](https://www.shellcheck.net/) — it catches quoting, globbing, and logic mistakes statically, before you run the script at all.
