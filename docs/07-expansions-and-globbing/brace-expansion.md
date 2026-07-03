---
sidebar_position: 3
title: Brace Expansion
description: Generate lists, combinations, and numeric ranges with curly braces — pure string expansion that happens before globbing and never touches the filesystem.
---

# Brace Expansion

Brace expansion turns `{a,b,c}` into multiple separate words, combinatorially, purely as text — before the shell even looks at globs or the filesystem. It's the tool behind one-liners for creating related files and directories, and behind `{1..10}`-style numeric ranges.

## List expansion

```bash
echo {hello,world}
```

```text
hello world
```

That became two separate arguments to `echo`, not one string. The same trick creates related files or directories in one shot:

```bash
touch foo.{txt,bak}
ls
```

```text
foo.bak  foo.txt
```

```bash
mkdir -p proj/{src,test,docs}
ls proj
```

```text
docs  src  test
```

:::caution Quoting suppresses the expansion
Braces only expand when they're outside quotes. `echo "foo.{txt,bak}"` prints the literal string `foo.{txt,bak}` — no expansion happens. Keep the `{...}` part unquoted, even if the rest of the word is quoted: `"$filename".{txt,bak}` works fine.
:::

```bash
filename="my_file"
echo "$filename".{txt,jpeg,mov}
```

```text
my_file.txt my_file.jpeg my_file.mov
```

Store the result in an array to loop over it properly, one item per element:

```bash
files=(my_file.{txt,jpeg,mov})
for f in "${files[@]}"; do
    echo "$f"
done
```

```text
my_file.txt
my_file.jpeg
my_file.mov
```

## Combining braces (cartesian expansion)

Two brace groups next to each other expand into **every combination** of the two:

```bash
echo {a,b}{1,2}
```

```text
a1 a2 b1 b2
```

This scales to real paths. Three items times two items becomes six results:

```bash
files=(/etc/{foo,bar}/{1,2,3}.conf)
printf '%s\n' "${files[@]}"
```

```text
/etc/foo/1.conf
/etc/foo/2.conf
/etc/foo/3.conf
/etc/bar/1.conf
/etc/bar/2.conf
/etc/bar/3.conf
```

:::note These are just strings
None of those six paths need to exist on disk for this to work. Brace expansion never touches the filesystem — it's pure text generation. That's the key difference from globbing, which only returns names that actually exist. See [Braces and globbing together](#braces-and-globbing-together) below.
:::

## Numeric ranges

| Syntax | Expands to |
| --- | --- |
| `{1..5}` | `1 2 3 4 5` |
| `{5..1}` | `5 4 3 2 1` (counts down automatically) |
| `{0..20..2}` | `0 2 4 6 8 10 12 14 16 18 20` (step of 2; bash 4+) |
| `{01..10}` | `01 02 03 04 05 06 07 08 09 10` (zero-padded to match the widest bound) |
| `{a..z}` | `a b c d e f g h i j k l m n o p q r s t u v w x y z` (letters work too) |

```bash
echo {1..10}
```

```text
1 2 3 4 5 6 7 8 9 10
```

```bash
echo {1..100..5}
```

```text
1 6 11 16 21 26 31 36 41 46 51 56 61 66 71 76 81 86 91 96
```

:::tip You don't need `seq`
`seq 1 10` and `{1..10}` produce the same numbers, but the brace form is a shell built-in (no subprocess) and drops straight into a `for` loop:

```bash
for i in {1..10}; do
    echo "$i"
done
```

Argument order differs too — `seq`'s optional step goes in the middle (`seq 1 5 50`); brace expansion's step goes last (`{1..50..5}`).
:::

A `for` loop can freely mix literal words and ranges in the same list:

```bash
for x in foo {1..4} baz; do
    echo "$x"
done
```

```text
foo
1
2
3
4
baz
```

:::caution Brace expansion happens before variables are expanded
`{1..$max}` does **not** work — brace expansion runs earlier in bash's parsing than parameter expansion, so `$max` hasn't been substituted yet and bash sees a literal, non-numeric range. Use a C-style `for` loop instead when the bound is a variable:

```bash
max=5
for ((i = 1; i <= max; i++)); do
    echo "$i"
done
```
:::

## Braces and globbing together

Brace expansion runs first and produces plain strings; globbing runs after, on each of those strings, and only keeps ones that actually match the filesystem. Combining them means "try this glob for each of these options":

```bash
ls files
```

```text
bar.ext  bar.jpeg  baz.ext  baz.jpeg  foo.ext  foo.jpeg
```

```bash
printf '%s\n' files/*.{ext,jpeg}
```

```text
files/bar.ext
files/baz.ext
files/foo.ext
files/bar.jpeg
files/baz.jpeg
files/foo.jpeg
```

`files/*.{ext,jpeg}` first brace-expands into two separate glob patterns — `files/*.ext` and `files/*.jpeg` — and *each one* is matched against the filesystem independently.

That independence means one branch can succeed while another fails:

```bash
mkdir empty
shopt -u nullglob
printf '%s\n' empty/*.{txt,jpeg}
```

```text
empty/*.txt
empty/*.jpeg
```

Neither pattern found a match in the empty directory, so (with `nullglob` off) each one stayed literal — brace expansion still successfully produced two arguments, it's the globbing step that came up empty for both. Handing those literal strings to a command that expects real files just produces errors:

```bash
ls empty/*.{txt,jpeg}
```

```text
ls: empty/*.txt: No such file or directory
ls: empty/*.jpeg: No such file or directory
```

:::caution `nullglob` still applies to each branch separately
With `nullglob` on, both `empty/*.txt` and `empty/*.jpeg` vanish to nothing — so `ls empty/*.{txt,jpeg}` quietly becomes `ls` with zero arguments, listing the *current* directory instead of erroring. Same gotcha as plain globbing, just easier to miss when it's hiding behind a brace expansion.
:::

## Recap

- `{a,b,c}` expands to multiple separate words — pure string generation, no filesystem check.
- Adjacent brace groups combine into every combination: `{a,b}{1,2}` → `a1 a2 b1 b2`.
- `file.{txt,bak}` and `mkdir -p proj/{src,test,docs}` are the classic one-shot uses.
- Keep braces **outside** any quotes, or the expansion is suppressed and printed literally.
- `{1..10}`, `{10..1}`, `{0..20..2}` (step, bash 4+), `{01..10}` (zero-padded), `{a..z}` — numeric and letter ranges; the bounds must be literal, not `$variables`.
- Brace expansion happens **before** globbing: `*.{txt,jpeg}` first becomes two separate glob patterns, each matched against the filesystem independently — one can match while the other fails.
- You don't need `seq` — `for i in {1..10}` is a shell built-in, no subprocess.
