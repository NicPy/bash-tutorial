---
sidebar_position: 5
title: Input & Output Redirection
description: File descriptors 0/1/2, redirecting with > >> 2> &>, here-docs, here-strings, pipes, /dev/null, and tee.
---

# Input & Output Redirection

Every running process starts with three open streams — input, output, and errors — and bash gives you plain operators to point any of them at a file, another program, or nowhere at all.

## The three standard streams

| FD | Name | Default destination |
| --- | --- | --- |
| `0` | stdin (standard input) | keyboard / whatever is piped in |
| `1` | stdout (standard output) | terminal screen |
| `2` | stderr (standard error) | terminal screen |

By convention, programs write their actual output to stdout and error/diagnostic messages to stderr — both land on your screen by default, so you don't normally notice the difference until you start redirecting.

## Redirecting output: `>` and `>>`

```bash
echo "hello" > out.txt    # overwrite (create or truncate)
echo "world" >> out.txt   # append
```

`>` sends stdout to a file, replacing its contents. `>>` does the same but appends instead.

:::danger `>` truncates immediately, even on failure
The file gets truncated the moment bash sets up the redirect — *before* the command even runs, and regardless of whether it succeeds. This can silently destroy a file:

```bash
cat missing-file.txt > out.txt
```

```text
cat: missing-file.txt: No such file or directory
```

The error message appears on screen (it went to stderr, which wasn't redirected) — but `out.txt` is now empty, clobbered by the `>` even though `cat` failed. Use `>>` or write to a temp file first if this matters.
:::

## Redirecting errors: `2>`, `&>`, `2>&1`

```bash
grep foo file.txt 2> errors.log       # only stderr goes to errors.log
grep foo file.txt > out.txt 2>&1      # both streams into out.txt
grep foo file.txt &> both.log         # bash shorthand for the same thing
```

`2>` targets file descriptor 2 (stderr) specifically. `2>&1` means "make fd 2 point wherever fd 1 currently points" — it has to come *after* the `>` that sets stdout's destination, or it won't do what you expect. `&>` is a bash-only shorthand that redirects both streams at once.

This is also how you send warnings to stderr instead of stdout, so they don't get mixed into piped/redirected data:

```bash
if [[ $# -eq 0 ]]; then
  echo "name required" >&2
  exit 1
fi
```

`>&2` here means "redirect this command's stdout to wherever fd 2 (stderr) points" — the standard way to print an error message and preserve the fact that it's an error.

## Redirecting input: `<`

```bash
while read -r line; do
  echo "got: $line"
done < file.txt
```

`<` connects a file directly to a command's stdin. The redirect can technically go anywhere in the command line — `< file.txt cat` works exactly the same as `cat < file.txt` — but putting it at the end is the common style.

This is also a slightly leaner alternative to piping through `cat` (`cat file.txt | some-command`, sometimes called a "useless use of cat"): `< file.txt some-command` gets bash to open the file and hand it directly to the command, without forking `cat` as an extra process in between. Both accomplish the same thing; piping through `cat` is completely fine too, especially while you're learning.

## Here-doc: `<<`

A here-doc feeds a block of literal, multi-line text to a command's stdin, ending at a matching delimiter:

```bash
cat <<EOF
line one
line two, $USER
EOF
```

```text
line one
line two, sam
```

`EOF` is just a convention, not special syntax — any word works, as long as it matches on both ends. Variables and `$(...)` expand inside a here-doc just like in double quotes; quoting the opening delimiter (`<<'EOF'`) turns that off and treats the body as fully literal.

## Here-string: `<<<`

For feeding a single string as stdin, a here-string is shorter than piping an `echo`:

```bash
read -r name <<< "Dave Eddy"
```

```text
$ echo "$name"
Dave Eddy
```

## Pipes: `|`

A pipe connects one command's stdout directly to the next command's stdin:

```bash
cat /usr/share/dict/words | grep -i dave
```

Chain as many as you like — each command only ever sees the previous one's stdout as its own stdin.

## Discarding output: `/dev/null`

`/dev/null` is a special file that silently discards anything written to it — the "bit bucket." Redirect to it to suppress output you don't care about:

```bash
noisy-command > /dev/null 2>&1
```

That line silences both stdout and stderr entirely.

## Splitting output two ways: `tee`

Sometimes you want output to go to a file *and* still show up on screen (or continue down a pipeline). `tee` does both:

```bash
some-command | tee log.txt
```

```text
... command's normal output, printed to the screen ...
```

The output is printed as usual and simultaneously written to `log.txt`. Chain more pipe stages after `tee` if you want to keep processing the same data further.

## `exit` vs `return`

One last piece from putting a whole script together: `exit` is the script-level equivalent of a function's `return` — it ends execution immediately and can set a status code that whoever ran the script sees as `$?`:

```bash
if [[ $# -eq 0 ]]; then
  echo "name required" >&2
  exit 1
fi
```

`return` only works inside a function; using it at the top level of a script (outside any function) is an error — `exit` is what you reach for there. A script with no explicit `exit` finishes with the exit status of its last command, same as a function with no explicit `return`.

## Recap

- Every process has three standard streams: `0` stdin, `1` stdout, `2` stderr — both 1 and 2 default to the terminal.
- `>` overwrites a file with stdout, `>>` appends; `>` truncates the target immediately, even if the command later fails.
- `2>` redirects stderr alone; `2>&1` (after a `>`) sends stderr to wherever stdout already points; `&>` is bash's shorthand for redirecting both at once.
- `<` feeds a file to a command's stdin, no `cat` required.
- `<<DELIM ... DELIM` (a here-doc) embeds literal multi-line input in a script; `<<<"string"` (a here-string) feeds a single string as stdin.
- `|` connects one command's stdout to the next command's stdin.
- `/dev/null` discards anything written to it; `tee file` writes to both a file and stdout at once.
- `exit [code]` ends a whole script (usable anywhere); `return [code]` ends a function call and errors if used outside one.
