---
sidebar_position: 2
title: Finding & Reading Files
description: Search inside files with grep, and read large files comfortably with less, head, and tail.
---

# Finding & Reading Files

`cat` dumps an entire file to the screen — fine for something small, unusable for a file with thousands of lines. This page covers searching inside files with `grep`, and reading large files a screen (or a few lines) at a time with `less`, `head`, and `tail`.

## Searching with `grep`

`grep` searches a file (or an input stream) for lines matching a pattern:

```bash
grep dave /usr/share/dict/words
```

```text
davenport
misdave
...
```

Give it a **pattern** and a **file**. It prints every matching line — the pattern doesn't have to be the whole line, just present somewhere in it (`dave` also matches `cadaver`).

### Anchors and wildcards

| Pattern | Meaning |
| --- | --- |
| `^dave` | line **starts with** `dave` |
| `dave$` | line **ends with** `dave` |
| `d.ve` | `.` matches **any single character** |

```bash
grep '^dave' /usr/share/dict/words   # starts with dave
grep 'ly$' /usr/share/dict/words      # ends with ly
```

:::tip
Quote your pattern (`'^dave'`) so bash doesn't try to interpret special characters like `*` or `$` itself before `grep` ever sees them.
:::

### Useful flags

| Flag | Meaning |
| --- | --- |
| `-i` | case-insensitive match |
| `-o` | print only the matched portion of the line, not the whole line |
| `-v` | invert match — print lines that **don't** match |
| `-n` | prefix matches with their line number |
| `-c` | print a count of matching lines instead of the lines themselves |
| `-r` | recurse into a directory, searching every file inside it |
| `-A N` | also print `N` lines **after** each match |
| `-B N` | also print `N` lines **before** each match |
| `-C N` | print `N` lines of context, both **before and after** (shorthand for `-A N -B N`) |

Flags combine, in any order: `-oi`, `-io`, and `-o -i` are all equivalent.

```bash
grep -i dave file.txt          # case-insensitive
grep -o '^D.' file.txt          # only print the matched text, e.g. "Da"
grep -C 1 needle haystack.txt   # 1 line of context above and below each match
grep -rn TODO src/               # recursive, with line numbers
```

### `grep` in a pipeline

If you don't give `grep` a filename, it reads from **standard input** instead — which means you can feed it the output of another command:

```bash
cat file.txt | grep dave
```

This does the same thing as `grep dave file.txt`, but the real power shows up once you chain more commands together — each one filtering down the output of the last, like a sieve:

```bash
cat /usr/share/dict/words | grep -i dave | grep i
```

```text
davide
davidian
...
```

Every word containing "dave" (any case), narrowed down again to only the ones that also contain "i".

## Paging long output: `less`

`less` is a **pager** — it shows a file one screen at a time instead of dumping the whole thing at once:

```bash
less /usr/share/dict/words
```

Key bindings inside `less`:

| Key | Action |
| --- | --- |
| `Space` / `Page Down` | next page |
| `b` / `Page Up` | previous page |
| `↑` / `↓` or `k` / `j` | scroll one line up / down (vim-style) |
| `/pattern` | search forward for `pattern` |
| `n` | jump to next search match |
| `N` | jump to previous search match |
| `g` | jump to the top of the file |
| `G` | jump to the bottom of the file |
| `q` | quit |

`less` also reads from standard input, so it can page through the output of any pipeline:

```bash
cat /usr/share/dict/words | less
grep -i dave /usr/share/dict/words | less
```

The only difference: when reading from a pipe, `less` doesn't know a filename, so it won't show one at the bottom of the screen.

:::note `more` vs `less`
`more` is an older, simpler pager available on most systems too — "less is more," as the joke goes. `less` is the more capable of the two (backward scrolling, better search) and is the one worth reaching for by default.
:::

## `head` and `tail`

When you only need the start or end of a file, skip the pager entirely:

```bash
head file.txt        # first 10 lines
tail file.txt         # last 10 lines
head -n 3 file.txt    # first 3 lines
tail -n 3 file.txt     # last 3 lines
```

`tail -f` ("follow") keeps the file open and prints new lines as they're appended — handy for watching a log file live:

```bash
tail -f /var/log/system.log
```

Press `Ctrl+C` to stop following.

## Recap

- `grep pattern file` prints matching lines; `^`, `$`, and `.` anchor/wildcard the pattern.
- Common flags: `-i` case-insensitive, `-o` only the match, `-v` invert, `-n` line numbers, `-c` count, `-r` recursive, `-A`/`-B`/`-C` context lines.
- Omit the filename and `grep` reads from standard input — perfect for pipelines: `cat file | grep pattern`.
- `less file` pages through long output: `Space`/`b` to page, `/pattern` + `n`/`N` to search, `g`/`G` for top/bottom, `q` to quit.
- `less` also reads from a pipe, so you can page the output of any command.
- `head -n N` / `tail -n N` show just the first/last N lines; `tail -f` streams new lines as they're written.
- `more` is the older, simpler ancestor of `less` — `less` is generally the better default.
