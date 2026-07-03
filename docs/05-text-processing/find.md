---
sidebar_position: 2
title: The find Command
description: Locating files by name, type, size, and age, then acting on the results with -exec, -delete, and a null-safe xargs pipeline.
---

# The find Command

`find` walks a directory tree and prints (or acts on) every file matching criteria you give it. It's the answer to "where is this file?" and "run this command on every file matching that pattern?"

Build a small sample tree to search:

```bash
mkdir -p project/src project/dist project/notes
echo "# My Project" > project/README.md
echo "console.log('app');" > project/src/app.js
echo "console.log('util');" > project/src/util.js
head -c 2000 </dev/urandom > project/dist/app.min.js
echo "todo: write docs" > project/notes/todo.txt
echo "old notes" > "project/notes/old backup.txt"
echo "scratch" > project/notes/scratch.tmp
```

Run with no filters and `find` recurses into every subdirectory, printing everything it finds:

```bash
find project
```

```text
project
project/README.md
project/src
project/src/app.js
project/src/util.js
project/dist
project/dist/app.min.js
project/notes
project/notes/todo.txt
project/notes/old backup.txt
project/notes/scratch.tmp
```

(The order isn't guaranteed — it depends on your filesystem — so don't rely on it.)

## Finding by name and type

`-name` matches the filename against a shell-style glob pattern:

```bash
find project -name "*.js"
```

```text
project/dist/app.min.js
project/src/util.js
project/src/app.js
```

`-iname` does the same thing case-insensitively:

```bash
find project -iname "readme*"
```

```text
project/README.md
```

`-type` filters by file type — `f` for regular files, `d` for directories, `l` for symbolic links:

```bash
find project -type f
find project -type d
```

```text
project/README.md
project/src/app.js
project/src/util.js
project/dist/app.min.js
project/notes/todo.txt
project/notes/old backup.txt
project/notes/scratch.tmp
```

```text
project
project/src
project/dist
project/notes
```

| Flag | Meaning |
| --- | --- |
| `-name PATTERN` | Match filename against a glob (case-sensitive) |
| `-iname PATTERN` | Same as `-name`, case-insensitive |
| `-type f` | Regular files only |
| `-type d` | Directories only |
| `-type l` | Symbolic links only |

:::caution Quote your pattern
`` find project -name "*.js" `` — the pattern **must** be quoted (or the `*` escaped). Without quotes, bash expands `*.js` itself before `find` ever sees it, matching only files in your *current* directory instead of letting `find` apply the pattern while it walks the whole tree.
:::

## Filtering by size and age

`-size` filters by file size. Give it a number and a unit suffix: `c` for bytes, `k` for kibibytes, `M` for mebibytes, `G` for gibibytes. A bare number means "exactly," `+n` means "greater than," `-n` means "less than":

```bash
find project -type f -size +1k
```

```text
project/dist/app.min.js
```

`-mtime` filters by **modification time**, in whole days: `-mtime -1` means "modified less than 1 day ago," `-mtime +7` means "modified more than 7 days ago":

```bash
find project -type f -mtime -1     # touched in the last day
```

```text
project/README.md
project/src/app.js
project/src/util.js
project/dist/app.min.js
project/notes/todo.txt
project/notes/old backup.txt
project/notes/scratch.tmp
```

Every file here was just created, so all of them show up under `-mtime -1`. Swap to `` find project -type f -mtime +7 `` and you'd get nothing back, since nothing is over a week old yet.

| Flag | Meaning |
| --- | --- |
| `-size +1k` / `-size -1M` | Larger than 1 KiB / smaller than 1 MiB |
| `-mtime -1` | Modified less than 1 day ago |
| `-mtime +7` | Modified more than 7 days ago |

## Limiting depth with `-maxdepth`

By default `find` recurses all the way down. `-maxdepth N` caps how many directory levels it descends — `-maxdepth 1` looks only at the starting directory itself:

```bash
find project -maxdepth 1 -type f
```

```text
project/README.md
```

```bash
find project -maxdepth 2 -type f
```

```text
project/README.md
project/src/app.js
project/src/util.js
project/dist/app.min.js
project/notes/todo.txt
project/notes/old backup.txt
project/notes/scratch.tmp
```

:::tip Argument order matters
`find` processes its arguments as a pipeline of tests, in order — put the path first, then `-maxdepth`, then the rest of your filters (`-name`, `-type`, …). Some `find` implementations warn or behave oddly if `-maxdepth` comes after other tests. When something looks wrong, check `man find` before assuming you found a bug.
:::

## Acting on results: `-exec` and `-delete`

`-exec` runs a command against each match. Put `` {} `` where the filename should go, and end the command with `` \; `` (an escaped or quoted semicolon — `find`'s syntax, not bash's) so `find` knows where the command ends:

```bash
find project -name "*.js" -exec echo "found: {}" \;
```

```text
found: project/dist/app.min.js
found: project/src/util.js
found: project/src/app.js
```

That form runs the command **once per file**. Replace `` \; `` with `` + `` and `find` instead batches all matches into as few invocations as possible — much faster for commands like `ls` or `rm` that accept multiple filenames:

```bash
find project -name "*.js" -exec ls -l {} +
```

```text
-rw-r--r--  1 sam  staff  2000 Jul  3 09:09 project/dist/app.min.js
-rw-r--r--  1 sam  staff    20 Jul  3 09:09 project/src/app.js
-rw-r--r--  1 sam  staff    21 Jul  3 09:09 project/src/util.js
```

`-delete` removes every matched file directly, no external command needed. First check what would be deleted, then delete it, then confirm it's gone:

```bash
find project -name "*.tmp"
```

```text
project/notes/scratch.tmp
```

```bash
find project -name "*.tmp" -delete
find project -name "*.tmp"   # confirm — no output means no matches left
```

:::caution `-exec` is dangerous with destructive commands
`-exec rm {} \;` (or `-delete`) permanently deletes whatever `-name`/`-type` matched — with no confirmation. Always run the `find` command *without* `-exec`/`-delete` first, read the list of matches, and only then add the destructive part.
:::

## Piping to `xargs` safely

You can also pipe `find`'s output into `xargs`, which builds and runs a command line from the filenames it reads, batching them automatically:

```bash
find project -type f -name "*.js" | xargs echo "js files:"
```

```text
js files: project/dist/app.min.js project/src/util.js project/src/app.js
```

The catch: by default both `find` and `xargs` split on **newlines**, and filenames are allowed to contain spaces (or even newlines). Piping normally can silently mis-parse them:

```bash
find project/notes -type f | xargs ls -l
```

```text
ls: backup.txt: No such file or directory
ls: project/notes/old: No such file or directory
-rw-r--r--  1 sam  staff  17 Jul  3 09:02 project/notes/todo.txt
```

`project/notes/old backup.txt` got split into two words at the space, and both halves fail as paths. The fix is the standard **null-safe pattern**: `find -print0` separates results with a null byte (which can never appear in a filename) instead of a newline, and `xargs -0` reads that format back:

```bash
find project/notes -type f -print0 | xargs -0 ls -l
```

```text
-rw-r--r--  1 sam  staff  10 Jul  3 09:02 project/notes/old backup.txt
-rw-r--r--  1 sam  staff  17 Jul  3 09:02 project/notes/todo.txt
```

:::tip Default to `-print0 | xargs -0`
Any time you're piping `find` into `xargs` in a real script (not just a quick interactive check), use `` find ... -print0 | xargs -0 ... ``. It costs nothing when filenames are simple, and it silently saves you when one of them isn't.
:::

## Recap

- `find <path>` recurses through every file and directory under `<path>`, printing each one; add filters to narrow the results.
- `-name PATTERN` / `-iname PATTERN` match filenames by glob (quote the pattern so bash doesn't expand it first); `-type f` / `-type d` / `-type l` filter by file type.
- `-size +1k` / `-size -1M` filter by file size; `-mtime -1` / `-mtime +7` filter by modification time in days (`-n` = less than, `+n` = more than).
- `-maxdepth N` caps recursion depth — put it right after the path, before other tests.
- `-exec cmd {} \;` runs `cmd` once per match; `-exec cmd {} +` batches matches into fewer invocations; `-delete` removes matches directly. Always dry-run the `find` part alone before adding a destructive action.
- Piping `find` into `xargs` can mis-split filenames containing spaces or newlines — use `find ... -print0 | xargs -0 ...` to separate results with null bytes instead, which is always safe.
