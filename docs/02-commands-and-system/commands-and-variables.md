---
sidebar_position: 1
title: Man Pages, Commands & Variables
description: How to read the manual, tell built-ins from external programs, and create and use shell variables.
---

# Man Pages, Commands & Variables

Before you can script, you need to know how to look things up (`man`), know what you're actually running (`type`), and know how to store a piece of data for later (a variable). These three skills carry you through the rest of the course.

## Man pages

`man` (manual) is the built-in documentation reader for almost every command on your system. It opens the manual in your pager (usually `less`), so all your pager skills — `j`/`k`, `/pattern`, `n`, `q` — work here too.

```bash
man ls
```

Once inside, search for a specific flag with `/` the same way you'd search in `less`:

```text
/-a
```

**Sections.** Man pages are grouped into numbered sections. The most common ones:

| Section | Contents |
| --- | --- |
| 1 | User commands (programs you run) |
| 2 | System calls (kernel-level) |
| 3 | C library functions |

Sections 1–3 are fairly consistent across Unix-like systems; higher sections vary more by OS.

Some names exist in more than one section — `printf` is both a shell command (section 1) and a C library function (section 3). Ask for a specific section by putting the number before the name:

```bash
man 1 printf   # the command
man 3 printf   # the C library function
```

If you omit the section, `man` searches 1, 2, 3, … in order and shows the first match.

**Getting help on `man` itself:**

```bash
man man       # the manual for the manual command
apropos word  # search man page descriptions for a keyword
```

`apropos` is handy when you know roughly what you want to do but not the command's name.

:::note Not everything has a man page
Shell **built-ins** (like `history` or `cd`) don't have their own man page — you'll instead see something like "see the built-in command description in the appropriate shell manual page." Use `help` for those; see [Commands: built-in vs. external](#commands-built-in-vs-external) below.
:::

## Commands: built-in vs. external

Every "command" you run is one of two things:

- **A built-in** — implemented inside bash itself (`cd`, `history`, `echo`, `type`, `help`, …).
- **An external program** — a separate executable file living somewhere on disk (`/bin/ls`, `/usr/bin/mv`, …).

This distinction matters because it changes where you go for documentation and how the command behaves.

### `type` — the command to memorize

`type` tells you exactly what will run when you type a name, checking things in the order bash checks them (aliases, then keywords, then functions, then built-ins, then `$PATH`).

```bash
type ls
type history
type echo
```

```text
ls is aliased to `ls -G'
history is a shell builtin
echo is a shell builtin
```

Use `type -a` to see **every** match, top to bottom, in the order bash would try them:

```bash
type -a ls
```

```text
ls is aliased to `ls -G'
ls is /bin/ls
```

This is exactly why `echo` and other commands can be confusing: there's a shell built-in `echo` *and* a separate `/bin/echo` external program, and they don't support the same flags. When something is built in, its man page (if any) usually describes the standalone program, not the shell's version — use `help` instead:

```bash
help echo
```

:::tip Rule of thumb
- Built-in? Use `help <name>`.
- External? Use `man <name>`.
- Not sure which? Run `type <name>` first.
:::

### `which` vs. `command -v`

`which` only knows about external programs — it prints nothing for built-ins:

```bash
which ls        # /bin/ls
which history   # (nothing — history is a builtin)
```

`command -v` is the more modern, POSIX-portable equivalent and understands built-ins, functions, and aliases too:

```bash
command -v ls
command -v history
```

### Other useful lookups

```bash
help          # list all bash built-ins
help -m help  # show help for `help` itself, formatted like a man page
compgen -b    # list every built-in bash knows about
```

`compgen -b` is normally used for writing tab-completion scripts, but it doubles as a quick reference for "what's built into my shell."

## `$PATH` and how command lookup works

When you run an external command by name (like `ls`, not `/bin/ls`), bash has to search for it. It searches the directories listed in the `PATH` variable, in order, and runs the first matching executable it finds.

```bash
echo "$PATH"
```

```text
/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin
```

The list is colon-separated, which is hard to read. Swap the colons for newlines with `tr` (translate) to see each directory on its own line:

```bash
echo "$PATH" | tr ':' '\n'
```

```text
/usr/local/bin
/usr/bin
/bin
/usr/sbin
/sbin
```

If you ever get `command not found` for a program you know is installed, `$PATH` is the first thing to check — either the directory isn't listed, or the file isn't executable (see the permissions page).

You can modify `PATH` like any other variable (`PATH="$PATH:/some/new/dir"`), and your shell's startup files usually set a sane default for you automatically.

## Basic variables

A **variable** is a name bash associates with some text. Assign with `=` — no spaces — and read it back with a `$` prefix, which tells bash "expand this name into the data it holds."

```bash
name=Dave
echo "$name"
```

```text
Dave
```

:::caution No spaces around `=`
`name = Dave` is **not** an assignment — bash parses `name` as a command name and `=` / `Dave` as its arguments, and fails with something like `name: command not found`. It must be `name=Dave`, tight against the equals sign.
:::

Quoting the assignment value is optional for simple single words:

```bash
foo=hello
foo="hello world"   # quotes needed once there's a space
```

Referencing an unset variable just expands to nothing — no error:

```bash
echo "$doesnotexist"
```

```text

```

Clear a variable's value, or remove it entirely:

```bash
foo=          # foo now holds an empty string
unset foo     # foo no longer exists at all
```

### `${name}` — the explicit form

`${name}` means the same thing as `$name`, but the braces mark exactly where the variable name ends. Use them whenever the variable is followed by text that could otherwise be read as part of the name:

```bash
name=Dave
echo "${name}_backup"   # DaveBackup would be wrong without braces
```

### Quote your expansions

Without double quotes, bash re-splits the expanded value on whitespace and can collapse repeated spaces. With double quotes, the value comes back exactly as stored.

```bash
foo="hello   world"
echo $foo      # extra spaces are lost
echo "$foo"    # exact spacing preserved
```

```text
hello world
hello   world
```

:::tip Default to quoting
Get in the habit of writing `"$var"` (with quotes) everywhere. It's rarely wrong, and it avoids a whole class of word-splitting and globbing surprises once you start scripting.
:::

### Command substitution: storing a command's output

You can capture the output of a command into a variable using `$(...)`:

```bash
thing=$(uname -a)
echo "$thing"
```

You may also see the older backtick syntax, `` thing=`uname -a` `` — it means the same thing but is considered legacy and gets awkward once you nest commands. Prefer `$( )`.

### Environment variables

Some variables are set up for you automatically by the shell and are shared with programs you launch — these are **environment variables**. A few you'll use constantly:

| Variable | Holds |
| --- | --- |
| `HOME` | Your home directory |
| `USER` | Your logged-in username |
| `PATH` | Directories searched for external commands |
| `PWD` | Your current working directory (matches the `pwd` command's output) |
| `SHELL` | Path to your login shell |

```bash
echo "$HOME"
echo "$USER"
echo "$PWD"
```

A variable you create yourself (like `name=Dave` above) is a plain **shell variable** — it lives only in your current bash session and is *not* automatically visible to programs you launch from it. `export` promotes a shell variable into the environment so child processes can see it:

```bash
export MY_VAR="hello"
env | grep MY_VAR
```

`env` (run with no arguments) prints every variable currently in the environment — a quick way to inspect what's actually being passed to child processes.

## Recap

- `man <command>` opens the manual in your pager; sections group commands (1), system calls (2), and library functions (3) — force one with `man 1 printf`.
- `apropos word` searches man page descriptions by keyword; `man man` documents `man` itself.
- Every command is either a shell **built-in** or an **external** program on disk — check with `type <name>` (use `type -a` to see all matches in lookup order).
- Built-ins are documented with `help <name>`; external programs are documented with `man <name>`.
- `$PATH` is the colon-separated list of directories bash searches for external commands, in order — `command not found` usually means something's wrong here.
- Assign variables with `name=value` (**no spaces**); read them with `$name` or `${name}`.
- Always quote expansions — `"$var"` — to preserve exact spacing and avoid surprises.
- `$(command)` captures a command's output into a variable; prefer it over backticks.
- `export VAR=value` makes a shell variable visible to child processes as an environment variable; `env` lists the current environment.
