---
sidebar_position: 2
title: Globbing
description: Wildcards for matching filenames — *, ?, character classes, extended globbing patterns, and the shopt options that change how they behave.
---

# Globbing

A glob (wildcard) lets bash expand a pattern like `*.txt` into a list of matching filenames **before** the command ever runs. It's not regex — it's simpler, and it only works against things that actually exist on the filesystem.

Assume a `files` directory set up like this for every example below:

```bash
mkdir files
touch files/foo.ext files/foo.jpeg files/bar.ext files/bar.jpeg files/baz.ext files/baz.jpeg
```

## Basic globbing

| Pattern | Matches |
| --- | --- |
| `*` | Zero or more of any character |
| `?` | Exactly one of any character |
| `[abc]` | Exactly one character: `a`, `b`, or `c` |
| `[a-z]` | Exactly one character in the range `a` to `z` |
| `[!abc]` | Exactly one character that is **not** `a`, `b`, or `c` |

```bash
printf '%s\n' files/*.ext        # every .ext file
printf '%s\n' files/foo.*        # every foo file
printf '%s\n' files/ba?.ext      # bar.ext and baz.ext — ? matches exactly one character
printf '%s\n' files/ba[rz].ext   # same match, spelled out as a character class
printf '%s\n' files/ba[!r].ext   # baz.ext only — [!r] excludes 'r'
printf '%s\n' files/ba[a-z].ext  # bar.ext and baz.ext — a-z covers both
```

```text
files/bar.ext
files/baz.ext
```

:::note The shell expands it, not the command
`ls files/*` doesn't ask `ls` to interpret a wildcard — bash replaces `files/*` with every matching filename **before** `ls` ever starts running. Run `printf '<%s>\n' files/*` and you'll see exactly what arguments the command actually received.
:::

If nothing matches, bash leaves the pattern **as a literal string** by default — it doesn't error and doesn't disappear:

```bash
mkdir empty
echo empty/*
```

```text
empty/*
```

That default is often not what you want; see [glob shell options](#glob-shell-options) below for ways to change it.

## Extended globbing

Extended globbing adds regex-like repetition on top of basic globs. It's a shell option, off in some environments — turn it on with `shopt`:

```bash
shopt extglob        # check current state
shopt -s extglob      # turn on
shopt -u extglob      # turn off
```

:::tip `-s` sets, `-u` unsets
Every `shopt` flag follows this convention: **s**et enables the option, **u**nset disables it.
:::

| Pattern | Meaning (regex analog) |
| --- | --- |
| `?(pattern-list)` | Zero or one occurrence (`pattern?`) |
| `*(pattern-list)` | Zero or more occurrences (`pattern*`) |
| `+(pattern-list)` | One or more occurrences (`pattern+`) |
| `@(pattern-list)` | Exactly one match from the list, matched exactly (no repeats) |
| `!(pattern-list)` | Anything that does **not** match |

`pattern-list` is one or more patterns separated by `|`.

```bash
shopt -s extglob
printf '%s\n' files/!(*.ext)         # everything that is NOT a .ext file
printf '%s\n' files/+(foo|bar).ext   # foo.ext or bar.ext
```

`+` vs. `@` — the difference is repetition:

```bash
touch files/foofoo.ext
printf '%s\n' files/+(foo).ext   # foo.ext AND foofoo.ext — '+' allows repeats of the group
printf '%s\n' files/@(foo).ext   # foo.ext only            — '@' matches exactly once, no repeats
```

:::note `!` can trigger history expansion
If an unquoted `!` inside a glob produces `event not found`, that's bash's interactive history substitution getting in the way, not a globbing bug. `set +H` disables history expansion for the current shell (`set -H` turns it back on); it only matters in interactive shells, since it's irrelevant to scripts.
:::

## Glob shell options

More `shopt` options change how any glob (basic or extended) behaves:

| Option | Effect when set |
| --- | --- |
| `nullglob` | An unmatched glob expands to **nothing** (zero arguments) instead of the literal pattern |
| `failglob` | An unmatched glob is a **hard error** — the command doesn't run at all |
| `dotglob` | Globs also match dotfiles (hidden files), which are skipped by default |
| `nocaseglob` | Matching ignores case — `*.txt` also matches `FILE.TXT` |
| `globstar` | `**` matches recursively through subdirectories (plain `*` only matches one level) |

Set or unset them the same way as `extglob`: `shopt -s <option>` / `shopt -u <option>`.

**`nullglob`** — turns a failed match into nothing at all, instead of a literal string:

```bash
shopt -u nullglob
printf '<%s>\n' empty/*
```

```text
<empty/*>
```

```bash
shopt -s nullglob
printf '<%s>\n' empty/*
```

```text
```

This matters a lot for arrays:

```bash
shopt -s nullglob
files=(empty/*)
echo "${#files[@]}"   # 0 — a clean, empty array
```

Without `nullglob`, that same array would have **one** element: the literal string `"empty/*"`.

:::caution `nullglob` can make a glob vanish out from under you
With `nullglob` set, `ls empty/*` on an empty directory becomes plain `ls` with **no arguments** — which lists the *current* directory instead of erroring on `empty`. That's often more surprising than a clear error. Turn `nullglob` on only where "maybe zero matches" is expected and handled (arrays are the classic case); reach for `failglob` instead when a match should be mandatory.
:::

**`dotglob`** — lets globs see hidden files:

```bash
touch empty/.hidden
shopt -u dotglob
echo empty/*
```

```text
empty/*
```

```bash
shopt -s dotglob
echo empty/*
```

```text
empty/.hidden
```

:::tip Reach for a dotfile without `dotglob`
`empty/.*` matches dotfiles directly without touching global glob behavior — but be careful, it also matches `.` and `..` themselves.
:::

**`globstar`** — recurse into subdirectories with `**`:

```bash
shopt -s globstar
printf '%s\n' **/*.ext
```

This walks every subdirectory looking for matches — much of what people reach for `find` to do:

```bash
shopt -s globstar
text=(**/*.ext)
echo "${#text[@]}"
```

:::note Combine options in a subshell when you can
Turning a glob option on for a whole interactive session can bite you later (duplicate matches from `dotglob` + a plain `*`, surprising empty results from `nullglob`, etc.). Wrapping the change in `( shopt -s nullglob; ... )` keeps it scoped to that one operation.
:::

## Recap

- `*` any run of characters, `?` exactly one, `[abc]` / `[a-z]` / `[!abc]` character classes — bash expands these *before* the command runs.
- An unmatched glob is passed through **literally** by default.
- `shopt -s extglob` unlocks regex-like repetition: `?(...)` `*(...)` `+(...)` `@(...)` `!(...)` for zero-or-one, zero-or-more, one-or-more, exactly-one, and negation.
- `nullglob` — no match → nothing; `failglob` — no match → error; `dotglob` — also match dotfiles; `nocaseglob` — case-insensitive; `globstar` — `**` recurses into subdirectories.
- `shopt -s`/`shopt -u` set/unset a glob option; plain `shopt <name>` checks the current state.
