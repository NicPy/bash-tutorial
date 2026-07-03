---
sidebar_position: 2
title: vim Crash Course
description: Just enough vim to write and save a bash script — modes, movement, editing, and search.
---

# vim Crash Course

You need a text editor to write scripts. `vim` is on almost every Unix-like system by default (if not, `vi` is), which makes it worth knowing even a small amount of — you can edit a script on any server without installing anything. If you'd rather use `nano` or a GUI editor, that's fine; just mentally translate the steps below.

## Why vim, briefly

Unlike most editors, vim is **modal** — the same keys do different things depending on which mode you're in. That's the one idea that makes everything else click.

## Modes

| Mode | What it's for | How to enter it |
| --- | --- | --- |
| Normal | Move around, delete, copy, run commands — the default mode | `Esc` (from any other mode) |
| Insert | Type text, like a normal editor | `i`, `a`, or `o` from normal mode |
| Visual | Select text to act on | `v` from normal mode |
| Command-line | Save, quit, search-and-replace, etc. | `:` from normal mode |

A useful mental model: **normal mode is the menu / debug screen**, and **insert mode is gameplay**. You open the menu (`Esc`) to make big structural changes (delete a line, undo, save), and you enter gameplay (`i`) only when you actually want to type characters.

You open a file the same way you'd read a man page — vim starts in normal mode, so `j`/`k` already move you up and down:

```bash
vim file.txt
```

## Entering insert mode

| Key | Effect |
| --- | --- |
| `i` | Insert **before** the cursor |
| `a` | Insert **after** the cursor |
| `o` | Open a new line **below** and insert |
| `O` | Open a new line **above** and insert |

Once you're in insert mode, type normally. Press `Esc` to leave insert mode and return to normal mode — you cannot save or quit while still in insert mode.

## Save and quit

All of these are typed from normal mode, starting with `:` (except `ZZ`):

| Command | Effect |
| --- | --- |
| `:w` | Write (save) the file |
| `:q` | Quit (fails if there are unsaved changes) |
| `:wq` | Write, then quit |
| `:q!` | Quit **without** saving, discarding changes |
| `ZZ` | Shortcut for write-and-quit (no colon, no Enter) |

## Movement (normal mode)

| Key | Moves to |
| --- | --- |
| `h` `j` `k` `l` | Left, down, up, right (arrow keys also work) |
| `w` | Start of next word |
| `b` | Start of previous word |
| `0` | Start of the current line |
| `$` | End of the current line |
| `gg` | First line of the file |
| `G` | Last line of the file |

## Editing (normal mode)

| Key | Effect |
| --- | --- |
| `x` | Delete the character under the cursor |
| `dd` | Delete (cut) the current line |
| `yy` | Yank (copy) the current line |
| `p` | Paste after the cursor / below the current line |
| `u` | Undo |
| `Ctrl-r` | Redo |
| `.` | Repeat the last change — `dd` then `.` deletes two more lines |

## Search

| Key | Effect |
| --- | --- |
| `/pattern` | Search forward for `pattern`, then `Enter` |
| `n` | Jump to the next match |

This is the same `/` you already know from `less` and `man`.

## A minimal survival cheat table

If you remember nothing else, remember this sequence: **`i` to type, `Esc` to stop typing, `:wq` to save and quit.**

| Goal | Keys |
| --- | --- |
| Open a file | `vim file` |
| Start typing | `i` |
| Stop typing | `Esc` |
| Delete a line | `dd` (in normal mode) |
| Undo | `u` |
| Save | `:w` |
| Save and quit | `:wq` |
| Quit, discard changes | `:q!` |

## Recap

- vim is **modal**: normal mode navigates and edits structurally, insert mode types text, command-line mode (`:`) runs commands like save and quit.
- Enter insert mode with `i` / `a` / `o` / `O`; leave it with `Esc`.
- Save and quit with `:w`, `:q`, `:wq`, `:q!`, or the no-colon shortcut `ZZ`.
- Move with `h j k l`, `w` / `b` for words, `0` / `$` for line start/end, `gg` / `G` for file start/end.
- Edit with `x` (delete char), `dd` (delete line), `yy` (yank/copy line), `p` (paste), `u` (undo), `Ctrl-r` (redo), and `.` (repeat last change).
- Search with `/pattern` and jump between matches with `n`.
