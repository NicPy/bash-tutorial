---
sidebar_position: 1
title: Your First Script
description: Shebangs, chmod +x, running scripts with ./ vs bash, comments, and reading user input with the read builtin.
---

# Your First Script

A bash script is just a text file full of commands you'd otherwise type by hand. This page covers writing one, making it runnable, and getting data into it — from a prompt, an argument, or a pipe.

## The shebang line

The first line of a script tells the OS which interpreter should run it. For bash, the portable choice is:

```bash
#!/usr/bin/env bash
echo "hello"
```

`#!/usr/bin/env bash` looks up `bash` on your `$PATH`, which works across systems where bash lives in different places (`/bin/bash` on Linux, often `/opt/homebrew/bin/bash` or `/usr/local/bin/bash` on macOS). A hardcoded `#!/bin/bash` also works on most systems, but `env` form is more portable.

## Making it executable

A new script isn't runnable until you set the executable bit:

```bash
chmod +x hello.sh
```

`chmod` (change mode) `+x` adds execute permission for the file. You only need to do this once per file.

## Running your script

```bash
./hello.sh
```

```text
hello
```

The leading `./` matters: it means "in the current directory." Bash looks up bare command names (like `hello.sh`) in the directories listed in `$PATH` — and your current directory is deliberately *not* on `$PATH` by default, for security reasons. Without `./`, bash would say `command not found` even though the file is right there.

You can also skip the shebang and executable bit entirely by invoking the interpreter directly:

```bash
bash hello.sh
```

| Method | Needs `chmod +x`? | Needs a shebang? |
| --- | --- | --- |
| `./hello.sh` | Yes | Yes — it's what tells the OS how to run the file |
| `bash hello.sh` | No | No — you already named the interpreter |

:::tip Syntax-check without running it
`bash -n script.sh` parses a script for syntax errors without executing a single line. It prints nothing and exits `0` on success, or prints an error and exits non-zero on a syntax problem. Handy before you run something risky.
:::

## Comments

Anything after a `#` (other than the shebang's `#!` on line 1) is a comment, ignored by bash:

```bash
#!/usr/bin/env bash
# this whole line is ignored
echo "hello"   # so is this part of the line
```

## Reading input with `read`

`read` is a shell builtin (check with `type read`) that pauses a script and waits for a line of input, storing it into a variable.

### Prompting: `-p`

```bash
#!/usr/bin/env bash
read -p "Enter your name: " name
echo "hello $name"
```

```text
Enter your name: Dave
hello Dave
```

`-p` prints its argument as a prompt before reading, on the same line, without a trailing newline.

### Raw input: `-r`

By default `read` treats a backslash as an escape character, which can silently mangle input:

```bash
$ read foo
hello\nworld
$ echo "$foo"
hello nworld
```

`-r` disables that — it reads the *raw* bytes the user typed, backslashes and all:

```bash
$ read -r foo
hello\nworld
$ echo "$foo"
hello\nworld
```

:::tip
Get in the habit of always passing `-r` to `read`. There's rarely a reason not to.
:::

### Silent input: `-s`

For passwords or anything you don't want echoed to the terminal, add `-s` (silent):

```bash
read -rsp "Password: " password
echo   # the newline read -s swallowed
```

### Reading multiple variables

`read` can fill more than one variable in a single call — it splits the input on whitespace, with any leftover words all going into the last variable:

```bash
$ read -r first last
Dave Eddy
$ echo "$first / $last"
Dave / Eddy
```

### The default variable: `$REPLY`

If you call `read` without naming a variable, it stores the line in `$REPLY`:

```bash
$ read -r
hello
$ echo "$REPLY"
hello
```

## Reading from an argument instead of a prompt

A script can also get its input from a command-line argument (`$1`) rather than prompting. A common pattern is to prefer the argument if it's set, and fall back to `read` otherwise:

```bash
#!/usr/bin/env bash
if [[ -n $1 ]]; then
  name=$1
else
  read -rp "Enter your name: " name
fi
echo "hello $name"
```

```text
$ ./hello.sh Dave
hello Dave
$ ./hello.sh
Enter your name: Steve
hello Steve
```

`[[ -n $1 ]]` checks whether `$1` is a non-empty string — more on `[[ ]]` and `test` in the conditionals page.

## Reading from a pipe

`read` doesn't care whether input comes from a keyboard or another program — stdin is stdin. Pipe data straight in and no prompt is needed, because the data is already waiting:

```bash
echo "Dave" | ./hello.sh
```

```text
hello Dave
```

This is also why the `yes` command exists: `yes` spams `y` and a newline forever, which is handy for auto-answering programs that otherwise prompt you over and over (`yes | some-noisy-installer`).

## Recap

- `#!/usr/bin/env bash` as the first line tells the OS how to run the script.
- `chmod +x file` makes it executable; run it with `./file` (needs `$PATH`-independent `./`) or `bash file` (no exec bit or shebang required).
- `#` starts a comment to end of line.
- `bash -n file` syntax-checks a script without running it.
- `read -p "prompt: " var` reads a line into `var`; always add `-r` to avoid backslash mangling; add `-s` to hide input like passwords.
- `read a b` splits input across multiple variables; `read` with no variable name stores the line in `$REPLY`.
- Scripts can take input as arguments (`$1`) instead of, or in addition to, prompting — a common pattern checks `[[ -n $1 ]]` and falls back to `read`.
- `read` (and any command) reads from whatever is connected to its stdin, including a pipe.
