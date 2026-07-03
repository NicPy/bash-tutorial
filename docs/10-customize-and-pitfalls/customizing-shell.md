---
sidebar_position: 1
title: Customizing Your Shell
description: The PS1 prompt string, .bashrc vs .bash_profile, aliases, functions, shopt options, and the readline shortcuts that make interactive bash fast.
---

# Customizing Your Shell

Bash isn't just a scripting language — it's also the interactive shell you live in all day. This page covers making your prompt useful, making your config persist, and moving around the command line without reaching for the arrow keys.

## The `PS1` prompt string

`PS1` is the variable that defines your primary prompt — the thing printed before every command you type. Bash expands special backslash-escapes in it:

| Escape | Meaning |
| --- | --- |
| `\u` | current username |
| `\h` | hostname up to the first `.` |
| `\H` | full hostname |
| `\w` | current working directory (`~` for home) |
| `\W` | basename of the current directory only |
| `\$` | `$` for a normal user, `#` for root |
| `\t` | current time, 24-hour `HH:MM:SS` |

A minimal but useful prompt:

```bash
PS1='\u@\h:\w\$ '
```

```text
dave@studio:~/projects$
```

### Adding color

Color codes are just ANSI escape sequences wrapped around the text you want colored. A common pattern is to define the codes once as variables:

```bash
reset='\[\033[0m\]'
bold='\[\033[1m\]'
cyan='\[\033[1;36m\]'

PS1="${cyan}\u@\h${reset}:\w\$ "
```

The `\[` and `\]` around the escape codes matter a lot. They tell bash "the characters between these markers are non-printing — don't count them toward the prompt's length." Without them, bash miscounts how many columns the prompt takes up. The symptom is subtle and annoying: your prompt *looks* fine, but as soon as you type a long line that wraps, or press `Ctrl-r` to search history, the cursor lands in the wrong place and the terminal starts overwriting itself. If your shell ever looks visually "haunted" like that, check your `PS1` for unwrapped color codes first.

```bash
# wrong: color codes are NOT wrapped, cursor math will break
PS1='\033[1;36m\u@\h\033[0m:\w\$ '

# right: color codes ARE wrapped in \[ \]
PS1='\[\033[1;36m\]\u@\h\[\033[0m\]:\w\$ '
```

### `PS2` and `PS4`

- `PS2` is the secondary prompt bash shows when a command spans multiple lines (an unfinished quote, a `for` waiting on `done`). Default is `> `.
- `PS4` is the prefix used by `set -x` when tracing command execution (see the debugging page). Default is `+ `, but it's expandable too — a common trick is `PS4='+ ${LINENO}: '` to prefix each trace line with the source line number.

## Customizing bash: config files

Bash reads different startup files depending on *how* it's launched:

| File | Read when |
| --- | --- |
| `~/.bash_profile` (or `~/.profile`) | **login shell** — e.g. a fresh terminal login, SSH session |
| `~/.bashrc` | **interactive, non-login shell** — e.g. opening a new terminal tab on most desktop setups |

In practice, many setups (including most terminal emulators) only source `~/.bashrc` per new window/tab, so it's common to have `~/.bash_profile` simply source `~/.bashrc` to keep everything in one place. A very common first line in `~/.bashrc` guards against being sourced somewhere non-interactive:

```bash
# if not running interactively, don't do anything
[[ $- == *i* ]] && :  # or check if PS1 is set, then `return`
```

### Environment variables and `PATH`

Use `export` to push a variable into the environment so child processes (anything you run *from* this shell) can see it:

```bash
export EDITOR=vim
export PAGER=less
export PATH="$PATH:/opt/homebrew/bin"
```

Appending to `PATH` (rather than overwriting it) keeps everything already on your path working while adding a new directory to search.

### Aliases and functions

Aliases are simple text substitutions for the start of a command:

```bash
alias ll='ls -lha'
alias grep='grep --color=auto'
alias ..='cd ..'
```

Functions let you write actual logic. Aliases can't take arguments in the middle of the text they substitute — once you need parameters, reach for a function instead (covered on the pitfalls page).

You can feature-detect before aliasing, so a `~/.bashrc` copied to another machine doesn't break:

```bash
# only alias grep to use color if this grep actually supports the flag
if grep --color=auto '' </dev/null >/dev/null 2>&1; then
  alias grep='grep --color=auto'
fi
```

### `shopt` favorites

`shopt` toggles interactive shell behaviors. A few that are genuinely handy in day-to-day use — and that you should only ever enable in your `~/.bashrc`, never in a script:

```bash
shopt -s cdspell    # fix minor typos in cd arguments (e.g. `cd Documnets` -> Documents)
shopt -s autocd     # typing a bare directory name cds into it, no `cd` needed
shopt -s checkwinsize  # keep LINES/COLUMNS in sync after a terminal resize
shopt -s extglob    # enable extended pattern-matching operators
```

`cdspell` and `autocd` don't compose — a misspelled bare directory name (no `cd` in front) won't be both autocd'ed *and* spell-corrected at once. Wrap `shopt -s` calls that might not exist on an older bash in a way that swallows the error, so your `~/.bashrc` doesn't yell on startup:

```bash
shopt -s cdspell 2>/dev/null
```

### Sourcing after edits

Editing `~/.bashrc` doesn't affect your *current* shell — the file is only read at shell startup. After saving changes, reload it into the current session with:

```bash
source ~/.bashrc
# or the shorthand:
. ~/.bashrc
```

`exec bash` is a stronger option: it replaces the current shell process with a brand-new bash, which fully re-initializes everything (useful if you changed something `source`-ing alone won't cleanly re-apply).

## Readline shortcuts

Bash's line editor is [readline](https://tiswww.case.edu/php/chet/readline/rltop.html) — the same library used by many other interactive tools (e.g. Node's REPL). By default it runs in **emacs mode**, which is why these bindings feel like Emacs keys. Learning a handful of them means you never have to reach for the arrow keys.

| Shortcut | Action |
| --- | --- |
| `Ctrl-a` | jump to the beginning of the line |
| `Ctrl-e` | jump to the end of the line |
| `Ctrl-f` / `Ctrl-b` | move forward / backward one character |
| `Alt-f` / `Alt-b` | move forward / backward one **word** |
| `Ctrl-u` | delete from cursor to the **beginning** of the line |
| `Ctrl-k` | delete from cursor to the **end** of the line |
| `Ctrl-w` | delete the word **before** the cursor (bigger boundary, e.g. whole path segments) |
| `Alt-Backspace` | delete the word before the cursor (smaller boundary than `Ctrl-w`) |
| `Ctrl-t` | transpose (swap) the two characters around the cursor |
| `Alt-t` | transpose (swap) the two words around the cursor |
| `Ctrl-r` | reverse search through history — type to search, `Ctrl-r` again to jump to the next match, `Ctrl-c` to bail out |
| `Ctrl-l` | clear the screen (like `clear`) |
| `Ctrl-p` / `Ctrl-n` | previous / next history entry (same as Up/Down arrows) |
| `Ctrl-d` | delete the character under the cursor; on an empty line, closes the shell (EOF) |

A couple worth calling out:

- **`Ctrl-r`** is a huge time-saver for re-running a long command you typed a while ago — start typing any substring of it and readline finds the most recent match.
- **`Ctrl-w` vs `Alt-Backspace`**: `Ctrl-w` deletes back to the previous whitespace (kills a whole argument, like a URL), while `Alt-Backspace` respects smaller word boundaries (like `/` or `.`) — handy for trimming one path segment at a time.
- **`Ctrl-d` on an empty line logs you out of the shell** — it sends EOF. Don't panic if you hit it by accident and your terminal closes.

## Recap

- `PS1` builds your prompt from escapes like `\u`, `\h`, `\w`, `\W`, `\$`, `\t`; wrap any color/escape codes in `\[ \]` so bash doesn't miscount the prompt's on-screen length.
- `PS2` is the continuation prompt for multi-line input; `PS4` is the trace prefix used by `set -x`.
- `~/.bash_profile` (or `~/.profile`) runs for login shells; `~/.bashrc` runs for interactive non-login shells — source one from the other to keep config in sync.
- `export` puts a variable in the environment so child processes inherit it; append to `PATH`, don't clobber it.
- Aliases are text substitution only; use functions once you need arguments or logic.
- `shopt -s cdspell autocd checkwinsize extglob` are solid interactive-only defaults — never put them in scripts.
- After editing `~/.bashrc`, run `source ~/.bashrc` (or `exec bash`) to apply the changes to your current shell.
- Bash uses emacs-style readline bindings by default: `Ctrl-a/e` for line start/end, `Ctrl-u/k/w` to delete, `Ctrl-r` to reverse-search history, `Alt-b/f` to jump by word.
