---
sidebar_position: 2
title: Common Pitfalls
description: Three classic bash traps — parsing ls output, aliases that can't take arguments, and the string-length gotcha with ANSI codes and Unicode.
---

# Common Pitfalls

Bash is full of syntax that *looks* correct, runs fine on your machine, and then breaks the moment reality gets messy — a filename with a space, an alias someone tries to call like a function, a string with color codes in it. These are three of the most common traps, straight from the [BashPitfalls wiki](https://mywiki.wooledge.org/BashPitfalls), the canonical reference for this stuff.

## Don't parse `ls`

It's tempting to loop over `ls` output to process files:

```bash
# bad — for illustration only
for f in $(ls files); do
  echo "file is $f"
done
```

This *looks* right and often runs fine — right up until a filename contains a space, a tab, or a newline. Word-splitting on the unquoted `$(ls files)` breaks each filename apart on whitespace, so a single file named `c d` becomes two words, `c` and `d`. A filename containing a literal newline splits into multiple words too. The loop then reports the wrong number of "files," and each iteration's `$f` may not even be a real filename.

The fix is to never let `ls` output be parsed as a word list at all — use a glob or `find -print0` instead:

```bash
# good — glob expansion, no word-splitting surprises
for f in ./files/*; do
  echo "file is $f"
done
```

```bash
# good — handles even the nastiest filenames (spaces, newlines, leading dashes)
find files -maxdepth 1 -type f -print0 | while IFS= read -r -d '' f; do
  echo "file is $f"
done
```

The glob form (`for f in ./files/*`) expands to actual filenames as separate array-like words, with no shell word-splitting involved — each element is exactly one path, spaces and all. `find ... -print0` goes a step further and null-delimits entries, which is the only fully safe way to handle filenames that might contain literal newlines.

:::tip Why this keeps showing up
If none of your files ever have spaces or newlines in their names, `for f in $(ls ...)` will "work" indefinitely — until one day it doesn't. Prefer globs or `find -print0` from the start rather than waiting for the failure.
:::

## Aliases can't take arguments in the middle

A frequent question: "how do I pass an argument into my alias?" Say you define:

```bash
alias greet='echo hello'
greet Dave
```

```text
hello Dave
```

That happens to work because an alias is a dumb text substitution: `greet Dave` literally becomes `echo hello Dave`, and the extra word just gets tacked onto the end. It breaks down the moment you want the argument to land somewhere in the *middle* of the output, not the end:

```bash
# does NOT do what it looks like it should
alias greet='echo hello $1, nice to meet you'
greet Dave
```

```text
nice to meet you Dave
```

`$1` inside an alias definition doesn't refer to the word you type after invoking it — aliases don't take positional parameters at all. The whole alias text is substituted verbatim, then whatever you typed after it is appended at the end.

The fix is a function, which *does* get real positional parameters:

```bash
greet() {
  echo "hello $1, nice to meet you"
}
greet Dave
```

```text
hello Dave, nice to meet you
```

If you ever need to bypass an alias to call the real command (e.g. to check what plain `ls` does without your alias's flags), prefix it with `command` or a backslash:

```bash
command ls
\ls
```

## Pitfall: string length

`${#var}` gives you the number of characters bash thinks are in a string — but "characters" doesn't always mean what you expect once escape sequences or non-ASCII text are involved.

### ANSI escape codes count toward length

Color codes are just embedded control characters, and bash counts every one of them:

```bash
s=$'\033[1;33mhello world\033[0m'
echo "$s"
echo "${#s}"
```

```text
hello world      # (in yellow)
20
```

`hello world` is 11 printable characters, but `${#s}` reports 20 — the 9 unprintable bytes of the two escape sequences (`\033[1;33m` and `\033[0m`) are counted right along with the visible text. Piping the raw string to `wc -c` confirms it lines up with the byte count, not the visible-character count:

```bash
printf '%s' "$s" | wc -c
```

```text
20
```

This matters anywhere you're computing padding or alignment for display — a colored string will report a length far longer than what actually shows on screen, throwing off any manual column math.

### Multi-byte characters can go the other way

With Unicode, the count can be "correct" in characters but *not* match the byte count, which trips people up in the opposite direction:

```bash
s='🎉'
echo "${#s}"
```

```text
1
```

Bash (with a UTF-8 locale) counts that as **1 character**, but the emoji is actually 4 bytes in UTF-8 — `printf '%s' "$s" | wc -c` would report `4`, not `1`. So `${#var}` and a byte count (`wc -c`) can disagree in either direction: escape sequences inflate the character count relative to what you see, while multi-byte Unicode characters inflate the byte count relative to what `${#var}` reports. Locale settings (`LANG`/`LC_ALL`) affect exactly how bash counts here — this is a genuine rabbit hole (code points vs. bytes vs. grapheme clusters), so the practical takeaway is: **don't trust `${#var}` for display-width or padding math** once color codes or non-ASCII text are in play. Strip escape sequences first if you need a "visible length," and treat Unicode-heavy strings as a separate problem.

## Recap

- Never loop over unquoted `ls` output — filenames with spaces or newlines will be split into the wrong number of words. Use a glob (`for f in dir/*`) or `find -print0` with `read -d ''` instead.
- Aliases are pure text substitution with no positional parameters — an argument you type after an alias always lands at the *end* of the substituted text, never in the middle. Use a function when you need real arguments.
- `${#var}` counts bash's notion of "characters," which includes invisible ANSI escape bytes (inflating the count above what you see) and can diverge from a raw byte count for multi-byte Unicode text. Don't use it for display-width math on colored or non-ASCII strings.
