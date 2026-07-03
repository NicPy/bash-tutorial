---
sidebar_position: 1
title: Terminal Basics
description: The shell REPL, moving around the filesystem, and basic file manipulation (create, copy, move, delete) — plus hidden dotfiles.
---

# Terminal Basics

The terminal runs a shell (bash); the shell reads commands you type, runs them, and prints the result — a loop known as a REPL. This page covers moving around the filesystem and manipulating files from the command line — the very same filesystem your Finder/Explorer window already shows you.

## The terminal, the shell, and the prompt

A few words that get used almost interchangeably:

- **Terminal** — the application (e.g. Terminal.app, iTerm2, gnome-terminal). It displays text and sends your keystrokes somewhere.
- **Shell** — the program running inside the terminal that actually reads your commands. `bash` is a shell.
- **Prompt** — the `$` (or similar) shown when the shell is idle, waiting for you to type something.

The shell works as a REPL — **R**ead **E**val **P**rint **L**oop:

```bash
echo hi
```

```text
hi
```

1. **Read** — the shell reads the line you typed (`echo hi`).
2. **Eval** — it evaluates it (runs the `echo` command with the argument `hi`).
3. **Print** — it prints any output (`hi`).
4. **Loop** — it goes back to waiting for the next command.

:::note
People (including this guide) often say "terminal" when they mean "shell." Technically the terminal is just the window; the shell is the program inside it reading your input. They get used interchangeably in everyday speech.
:::

## You're always "in" a directory

Just like a file-manager window (Finder, Explorer) is always showing some folder, your shell is always "in" some directory. Both are just windows onto the same underlying filesystem — create a file in one and it instantly shows up in the other.

`pwd` (**p**rint **w**orking **d**irectory) shows where you are:

```bash
pwd
```

```text
/Users/dave
```

`ls` (**l**ist) shows what's inside the current directory:

```bash
ls
```

```text
Desktop  Documents  Downloads  Pictures
```

### Useful `ls` flags

| Flag | Meaning |
| --- | --- |
| `-l` | long format: permissions, size, owner, modified date |
| `-a` | show all files, including hidden dotfiles |
| `-h` | human-readable sizes (with `-l`), e.g. `4.0K` instead of `4096` |

```bash
ls -lah
```

Flags combine — `-lah` is the same as `-l -a -h`.

## Moving around: `cd`

`cd` (**c**hange **d**irectory) moves the shell into another directory:

```bash
cd Desktop
pwd
```

```text
/Users/dave/Desktop
```

A few shortcuts every directory understands:

| Shortcut | Meaning |
| --- | --- |
| `~` | your home directory |
| `.` | the current directory |
| `..` | the parent directory (one level up) |
| `-` | the previous directory you were in |

```bash
cd ..      # go up one level
cd ~       # jump home
cd -       # jump back to wherever you just were
```

`.` and `..` are entries that exist inside *every* directory automatically — you can't create or delete them; the filesystem provides them for free.

### Absolute vs. relative paths

- An **absolute** path starts at the root, `/`, and always means the same place no matter where you currently are: `/Users/dave/Desktop`.
- A **relative** path is resolved starting from your current directory: `Desktop`, `../Documents`, `./file.txt`.

```bash
cd /Users/dave/Desktop   # absolute — works from anywhere
cd Desktop                # relative — only works if Desktop is under your current dir
```

:::tip
If a path starts with `/` or `~`, it's absolute. Anything else is relative to wherever `pwd` currently says you are.
:::

## Creating files and directories

```bash
touch file.txt      # create an empty file (or update its timestamp if it exists)
mkdir foo            # create a new directory
```

```bash
mkdir foo
cd foo
touch lesson1.txt lesson2.txt lesson3.txt
ls
```

```text
lesson1.txt  lesson2.txt  lesson3.txt
```

## Copying, moving, and renaming

`cp` copies, `mv` moves — and since "rename" is just "move to a new name in the same place," `mv` is also how you rename things:

```bash
cp lesson1.txt lesson1-backup.txt   # copy
mv lesson44.txt lesson4.txt          # rename (fix a typo)
mv lesson4.txt ../                    # move into the parent directory
```

:::caution No confirmation, no undo
Unlike Finder, `mv` and `cp` **silently overwrite** an existing destination with no warning. `mv lesson4.txt lesson3.txt` will destroy whatever `lesson3.txt` already contained. There's no trash can — double-check names before hitting enter.
:::

To copy a whole directory (not just a single file), add `-r` (recursive):

```bash
cp -r foo foo-backup
```

## Deleting

```bash
rm file.txt        # delete a file
rmdir emptydir      # delete an *empty* directory
rm -r somedir        # delete a directory and everything inside it
```

:::caution This is permanent
`rm` doesn't use a trash or recycle bin — it deletes immediately and irreversibly. `rm -r` is especially dangerous since it deletes an entire directory tree in one shot. Double-check what you're about to remove, especially when combined with wildcards like `rm lesson*.txt`.
:::

If you want a safety net, `rm -i` prompts for confirmation before each delete:

```bash
rm -i lesson*.txt
```

```text
remove lesson1.txt? y
remove lesson2.txt? n
remove lesson3.txt? y
```

You can make that your default by aliasing `rm`:

```bash
alias rm='rm -i'
```

Check what's currently aliased with `alias rm` (or just `alias` to see everything).

## Viewing a file: `cat`

`cat` prints a file's entire contents to the screen:

```bash
echo hello > file.txt
cat file.txt
```

```text
hello
```

(`>` writes/overwrites a file with a command's output, and `>>` appends to it instead — more on this on the next page.)

## Hidden files (dotfiles)

Any file or directory whose name starts with a `.` is **hidden** by convention on Unix-like systems (macOS, Linux, BSD). Hidden just means "don't show me by default" — the file behaves exactly the same otherwise.

```bash
touch .hidden.txt
ls
```

```text
file.txt
```

`.hidden.txt` doesn't show up — not in `ls`, not in Finder. Pass `-a` to `ls` to see everything, including the hidden `.` and `..` entries every directory has:

```bash
ls -a
```

```text
.   ..   .hidden.txt   file.txt
```

:::note
On macOS you'll often see a `.DS_Store` file appear in directories you browse with Finder — a hidden metadata file Finder creates automatically. Harmless, just noisy; safe to delete.
:::

## Handy shell shortcuts

A few things that make everything above much faster to type:

| Shortcut | Effect |
| --- | --- |
| `↑` / `↓` | step backward/forward through your command history |
| `history` | print your full command history |
| `Tab` | auto-complete a command or filename; press twice to list ambiguous matches |
| `Ctrl+L` | clear the screen (same as running `clear`) |

```bash
history
```

```text
  501  cd foo
  502  touch lesson1.txt
  503  ls -a
```

## Recap

- The shell is a REPL: it **r**eads a command, **e**valuates it, **p**rints output, then **l**oops.
- `pwd` shows where you are; `ls` (`-l`, `-a`, `-h`) lists what's there — same filesystem Finder/Explorer shows.
- `cd path`, with `~` = home, `.` = here, `..` = up one, `-` = previous directory.
- Absolute paths start with `/` (or `~`); relative paths resolve from your current directory.
- `touch file` creates an empty file; `mkdir dir` creates a directory.
- `cp src dst` copies, `mv src dst` moves/renames — both overwrite silently, no undo.
- `cp -r` / `rm -r` operate on whole directory trees; `rm` has no trash — it's permanent.
- `rm -i` (or `alias rm='rm -i'`) adds a confirmation prompt before deleting.
- `cat file` prints a file's full contents.
- A leading `.` makes a file hidden; `ls -a` reveals hidden files plus the built-in `.` and `..` entries.
- `↑`/`↓` for history, `Tab` to complete, `Ctrl+L` to clear the screen.
