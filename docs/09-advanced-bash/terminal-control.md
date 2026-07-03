---
sidebar_position: 3
title: Terminal Control (Color, Cursor, TTY)
description: ANSI escape sequences for color and cursor movement, the portable tput alternative, and detecting a TTY with -t so scripts only colorize interactive output.
---

# Terminal Control (Color, Cursor, TTY)

Terminals render color and move the cursor because your program sends them special byte sequences hidden inside otherwise-ordinary output. This page covers those sequences, the more portable `tput` wrapper around them, and how to detect whether your output is even going to a terminal in the first place — so a script doesn't paint color codes into a log file.

## Color output with ANSI escape sequences

An **ANSI escape sequence** is a run of bytes that starts with the *escape character* (hex `1B`, octal `033`, decimal `27` — unprintable on its own) followed by more characters that a terminal interprets as an instruction instead of as text to display. Bash has a built-in way to write that character: `\e` (also `\033` or `\x1b`) inside `$'...'`, `echo -e`, or `printf`.

The general shape for color/style ("SGR", Select Graphic Rendition) codes is:

```text
\e[<code>m ...text... \e[0m
```

`\e[` opens the sequence, `<code>m` selects a style, and `\e[0m` resets everything back to normal.

```bash
printf '\e[1mbold\e[0m\n'
```

```text
bold
```

(The word renders bold in an actual terminal — that formatting doesn't survive into plain text.)

:::caution Always close what you open
Forgetting the trailing `\e[0m` leaves the style "leaking" into everything printed afterward, including your next shell prompt. Always pair an opening code with a reset.
:::

### The 8 basic colors

| Code | Color | Background |
| --- | --- | --- |
| `30` | black | `40` |
| `31` | red | `41` |
| `32` | green | `42` |
| `33` | yellow | `43` |
| `34` | blue | `44` |
| `35` | magenta | `45` |
| `36` | cyan | `46` |
| `37` | white | `47` |

Background codes are just the foreground code plus `10`. Combine multiple codes with `;`, and add `1` for bold:

```bash
printf '\e[33myellow\e[0m\n'
printf '\e[1;33mbold yellow\e[0m\n'
printf '\e[42mgreen background\e[0m\n'
```

Storing sequences in variables keeps the actual code output readable:

```bash
red=$'\e[31m'
reset=$'\e[0m'
echo "${red}error:${reset} something broke"
```

### 256-color mode

`38;5;<n>` sets the foreground to one of 256 colors (`0`–`255`); `48;5;<n>` does the same for the background:

```bash
for i in {0..255}; do
  printf '\e[38;5;%dm color %d\e[0m\n' "$i" "$i"
done
```

### 24-bit ("true color") RGB

If the terminal supports it, `38;2;<r>;<g>;<b>` sets an exact foreground color from three 0–255 values (`48;2;...` for background) — roughly 16 million colors:

```bash
printf '\e[38;2;%d;%d;%dm%s\e[0m\n' 255 100 60 "custom color"
```

### `tput` — the portable alternative

Hardcoded escape sequences work on the overwhelming majority of terminals in use today, but they're not guaranteed portable across every operating system's terminal implementation. `tput` looks up the correct sequence for the current terminal (via its `TERM`/terminfo entry) instead of hardcoding one:

| Command | Effect |
| --- | --- |
| `tput setaf N` | set foreground color `N` (`0`–`7`) |
| `tput setab N` | set background color `N` |
| `tput bold` | bold text |
| `tput sgr0` | reset all styling |
| `tput reset` | full terminal reset (fixes a garbled terminal — not a system reboot) |

```bash
tput setaf 1; echo "red text"; tput sgr0
```

Both approaches ultimately emit the same escape bytes — `tput bold | xxd` shows the identical `\e[1m` sequence. Use raw escapes when you want full control and don't mind the (small, modern-terminal) portability risk; use `tput` when you want bash to figure out the right sequence for you.

## Cursor commands

The same escape-sequence mechanism moves the cursor around, which is how text-based UIs (like `htop` or `vim`) redraw parts of the screen without scrolling everything.

| Sequence | Effect |
| --- | --- |
| `\e7` | save the cursor position |
| `\e8` | restore the last saved cursor position |
| `\e[<row>;<col>H` | move the cursor to an absolute row/column |
| `\e[2J` | clear the entire screen |
| `\e[2K` | clear the entire current line |

```bash
#!/usr/bin/env bash
printf '\e7'               # save the cursor's current position
printf '\e[20;20H'          # jump to row 20, column 20
printf 'hello world'
printf '\e8'                 # jump back to the saved position
```

Save, jump, print, restore — the cursor ends up exactly where it started, with `hello world` left behind wherever you jumped to. That's the basic building block behind progress bars and status lines: save where the user is, jump to a fixed spot to redraw it, then restore.

`tput` equivalents, for the same portability tradeoff as color:

| Command | Effect |
| --- | --- |
| `tput sc` / `tput rc` | save / restore cursor position |
| `tput cup ROW COL` | move cursor to row/column |
| `tput clear` | clear the screen |
| `tput el` | clear from cursor to end of line |

:::tip Terminal in a weird state?
If a script dies mid-sequence and leaves your cursor or colors looking wrong, `tput reset` (or plain `reset`) restores the terminal to its default state.
:::

## Is a TTY: only colorize interactive output

`ls`, `curl`, and plenty of other programs behave differently depending on whether their output is going straight to your screen or somewhere else (a file, a pipe, another program). That check is `isatty()` — a standard C library call that asks "is this file descriptor connected to an actual terminal?" Bash exposes the same check as the `-t` test operator, applied to a file descriptor number (`0` = stdin, `1` = stdout, `2` = stderr):

```bash
if [ -t 1 ]; then
  echo "stdout is a terminal"
else
  echo "stdout is not a terminal"
fi
```

```bash
./check-terminal.sh          # stdout is a terminal
./check-terminal.sh | cat    # stdout is not a terminal
```

Piped output isn't going nowhere — `cat` (or `less`, or `grep`) is reading it just fine — but it's no longer a terminal on the other end, so `-t 1` reports false. That's exactly the distinction `ls` uses to decide whether to colorize and column-align its output, and that `curl` uses to decide whether to draw a progress bar.

### The standard pattern: conditionally define color variables

```bash
if [ -t 1 ]; then
  red=$'\e[31m'
  reset=$'\e[0m'
else
  red=''
  reset=''
fi

echo "${red}error:${reset} something broke"
```

Run directly, the message prints in red. Piped to `cat`, `$red`/`$reset` are empty strings, so the raw escape bytes never end up in a log file or another program's input.

:::tip Let the caller override your defaults
Auto-detecting via `-t` is a good *default*, but always give the user a way to force it either way — GNU `ls --color=always|auto|never` and `grep --color` are the model to follow. Don't hardcode color on (it pollutes piped output) or off (it's a worse experience interactively) with no escape hatch.
:::

## Recap

- ANSI escape sequences start with the escape character (`\e`, `\033`, `\x1b`, hex `1B`) — bash's own `\e` needs no flag and works in `$'...'`, `echo -e`, and `printf`.
- Color/style codes follow `\e[<code>m ... \e[0m` — foreground `30`–`37`, background `40`–`47` (foreground + 10), `1` for bold, always close with `\e[0m` or styling leaks into later output.
- `38;5;<0-255>m` / `48;5;<0-255>m` select 256-color mode; `38;2;r;g;bm` / `48;2;r;g;bm` select 24-bit RGB, if the terminal supports it.
- `tput setaf/setab/bold/sgr0` is the portable alternative to hardcoding escape sequences; `tput reset` fixes a garbled terminal.
- Cursor control: `\e7`/`\e8` save/restore position, `\e[row;colH` moves absolutely, `\e[2J` clears the screen, `\e[2K` clears a line — or the `tput sc/rc/cup/clear/el` equivalents.
- `[ -t FD ]` (`isatty()` under the hood) checks whether a file descriptor (`0`/`1`/`2`) is connected to an actual terminal — false when piped or redirected.
- Standard pattern: set color variables to real escape codes when `-t 1` is true, empty strings otherwise, then always reference the variables — never hardcode raw escapes in every `echo`.
- Whatever default you pick, let the user override it explicitly (`--color=always|auto|never`) rather than forcing one behavior on everyone.
