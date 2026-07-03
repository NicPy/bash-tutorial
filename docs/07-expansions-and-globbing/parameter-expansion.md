---
sidebar_position: 1
title: Parameter Expansion & Arrays
description: A lookup table for bash's parameter expansion syntax — defaults, substrings, trimming, search-and-replace, case conversion, indirection, and applying it all to arrays.
---

# Parameter Expansion & Arrays

Bash can transform variables in place — set defaults, trim, search-and-replace, change case — all without shelling out to `sed`, `tr`, `cut`, or `basename`. It lives behind the `${...}` syntax. This page is a reference for the forms you'll actually reach for.

## Defaults and required values

These check whether a variable is set (and non-empty) and react accordingly. None of them modify `var` except `:=`.

| Syntax | Meaning | Example → Result |
| --- | --- | --- |
| `${var:-default}` | Expand to `default` if `var` is unset or empty; `var` itself is untouched | `unset name; echo "${name:-Steve}"` → `Steve` |
| `${var:=default}` | Same, but also assigns `default` back into `var` | `unset name; echo "${name:=Steve}"; echo "$name"` → `Steve` |
| `${var:+alt}` | Expand to `alt` only if `var` **is** set and non-empty; otherwise empty string | `name=Dave; echo "${name:+set}"` → `set` |
| `${var:?message}` | Print `message` to stderr and exit if `var` is unset or empty | `echo "${name:?you must supply a name}"` → error, script exits |

```bash
#!/usr/bin/env bash
name="${1:-Steve}"
echo "hello $name"
```

```text
$ ./greet.sh
hello Steve
$ ./greet.sh Dave
hello Dave
```

:::note Colon vs. no colon
Drop the colon (`${var-default}`, `${var?message}`) and bash only checks whether the variable is **unset** — an empty string still counts as "set" and skips the fallback. Add the colon and an empty string is treated the same as unset. Use `${var:?message}` if an empty string should also be rejected, or the plain `${var?message}` if an explicitly-empty value is fine.
:::

## Length and substrings

| Syntax | Meaning | Example → Result |
| --- | --- | --- |
| `${#var}` | Number of characters in `var` | `s="Dave Eddy"; echo "${#s}"` → `9` |
| `${var:offset}` | Substring from `offset` (0-indexed) to the end | `echo "${s:5}"` → `Eddy` |
| `${var:offset:length}` | Substring of `length` characters starting at `offset` | `echo "${s:0:4}"` → `Dave` |
| `${var: -offset}` | Negative offset — count from the end | `echo "${s: -4}"` → `Eddy` |

```bash
s="Dave Eddy"
echo "${s:0}"     # Dave Eddy  (offset 0 = whole string)
echo "${s:5}"     # Eddy
echo "${s:0:4}"   # Dave
echo "${s:5:2}"   # Ed
```

:::caution Negative offsets need a leading space (or parens)
`${s:-1}` parses as the *default-value* operator, not a substring — bash always tries `:-` first. To count from the end of the string, add a space or wrap the number in parens: `${s: -1}` or `${s:(-1)}`.
:::

**Looping character by character** combines `${#var}` and `${var:i:1}`:

```bash
#!/usr/bin/env bash
s="Dave Eddy"
len="${#s}"
for ((i = 0; i < len; i++)); do
    c="${s:i:1}"
    echo "$c"
done
```

## Trimming: remove a prefix or suffix

`#` / `##` strip from the **front**; `%` / `%%` strip from the **back**. The doubled form is greedy — it matches as much as it can.

| Syntax | Meaning | Example → Result |
| --- | --- | --- |
| `${var#pattern}` | Remove the **shortest** front match of `pattern` | `p="/home/dave/foo.ext"; echo "${p#*/}"` → `home/dave/foo.ext` |
| `${var##pattern}` | Remove the **longest** front match of `pattern` | `echo "${p##*/}"` → `foo.ext` (like `basename`) |
| `${var%pattern}` | Remove the **shortest** back match of `pattern` | `echo "${p%/*}"` → `/home/dave` (like `dirname`) |
| `${var%%pattern}` | Remove the **longest** back match of `pattern` | `echo "${p%%/*}"` → empty string (the whole thing matched) |

`pattern` is a **glob** pattern (`*`, `?`, `[...]`) — not a regex.

:::tip These replace `dirname`/`basename` for simple cases
`dirname` and `basename` are external commands — a fork+exec each time you call them. `${p##*/}` and `${p%/*}` do the same job as bash built-ins, no subprocess needed.
:::

## Search and replace

| Syntax | Meaning | Example → Result |
| --- | --- | --- |
| `${var/pat/rep}` | Replace the **first** match of `pat` with `rep` | `s="Dave"; echo "${s/a/o}"` → `Dove` |
| `${var//pat/rep}` | Replace **every** match of `pat` with `rep` | `s="banana"; echo "${s//a/o}"` → `bonono` |
| `${var/#pat/rep}` | Replace `pat` only if it matches at the **start** of `var` | `s="foo.ext"; echo "${s/#foo/bar}"` → `bar.ext` |
| `${var/%pat/rep}` | Replace `pat` only if it matches at the **end** of `var` | `echo "${s/%ext/bak}"` → `foo.bak` |

`pat` is a glob pattern, so character classes work too:

```bash
s="Dave Eddy"
echo "${s/[ae]/_}"    # D_ve Eddy   (single slash: only the first match)
echo "${s//[ae]/_}"   # D_v_ Eddy   (double slash: every match)
```

Leave `rep` out entirely to just delete the match: `${s//a/}`.

:::caution `&` means "the matched text" in the replacement
`${s/D/[&]}` replaces `D` with `[D]` — `&` is a back-reference to whatever matched, similar to `sed`. For a literal ampersand, escape it: `${s/D/[\&]}`.
:::

## Case conversion

Introduced in bash 4.0 — check `bash --version` if these don't work for you.

| Syntax | Meaning | Example → Result |
| --- | --- | --- |
| `${var^}` | Uppercase the **first** character | `s="dave"; echo "${s^}"` → `Dave` |
| `${var^^}` | Uppercase **every** character | `echo "${s^^}"` → `DAVE` |
| `${var,}` | Lowercase the **first** character | `s="DAVE"; echo "${s,}"` → `dAVE` |
| `${var,,}` | Lowercase **every** character | `echo "${s,,}"` → `dave` |

Add a pattern after the operator to limit which characters get converted:

```bash
s="dave eddy"
echo "${s^^d}"      # Dave eddy   — only 'd' gets uppercased
echo "${s^^[de]}"   # DavE Eddy   — 'd' and 'e', via a bracket pattern
```

## Indirection

`${!var}` uses the *value* of `var` as the name of another variable, then expands that one:

```bash
name=Dave
ref=name
echo "${!ref}"   # Dave — expands $name, not $ref
```

Handy for pointing at a variable whose name is only known at runtime — built from a loop counter or an argument, for example.

## Array expansion

The same machinery applies to arrays, with `@` telling bash "every element."

```bash
arr=(foo bar baz)
```

| Syntax | Meaning | Example → Result |
| --- | --- | --- |
| `${arr[@]}` | Every element, as separate words | `printf '%s\n' "${arr[@]}"` → `foo` / `bar` / `baz` |
| `${arr[*]}` | Every element joined into **one string** (via `$IFS`) | `echo "${arr[*]}"` → `foo bar baz` |
| `${#arr[@]}` | Number of elements | `echo "${#arr[@]}"` → `3` |
| `${arr[@]:offset:len}` | Slice — a subset of elements | `printf '%s\n' "${arr[@]:1:2}"` → `bar` / `baz` |
| `${!arr[@]}` | The array's **indices**, not its values | `echo "${!arr[@]}"` → `0 1 2` |

The trimming, replace, and case operators from above all apply across every element at once:

```bash
arr=(foo bar baz)
printf '%s\n' "${arr[@]/a/o}"    # foo, bor, boz
printf '%s\n' "${arr[@]%z}"      # foo, bar, ba   (trailing 'z' removed)
printf '%s\n' "${arr[@]#b}"      # foo, ar, az    (leading 'b' removed)
```

:::tip `@` + quotes to loop, `*` + quotes to join
- **Looping:** always use `"${arr[@]}"` — quoted, with `@`. Each element stays its own word, even if it contains spaces.
- **Joining into a string:** use `"${arr[*]}"` — quoted, with `*`. Elements are glued together with the first character of `$IFS` (a space, by default).
- Drop the quotes on either form and word splitting re-enters the picture — a classic source of bugs on filenames with spaces. Quote your expansions, every time.
:::

## Recap

- `${var:-default}` / `${var:=default}` / `${var:+alt}` / `${var:?msg}` — default, assign-default, use-if-set, and require-or-error.
- `${#var}` for length; `${var:offset:length}` for substrings (negative offsets need a leading space: `${var: -1}`).
- `${var#pat}` / `${var##pat}` strip a prefix (shortest/longest); `${var%pat}` / `${var%%pat}` strip a suffix — replaces `basename`/`dirname` for simple cases.
- `${var/pat/rep}` replaces the first match, `${var//pat/rep}` replaces all; `/#` and `/%` anchor the match to the start/end. `&` in `rep` means "the matched text."
- `${var^}` `${var^^}` `${var,}` `${var,,}` convert case (first char / all chars, upper / lower) — bash 4+.
- `${!var}` is indirection — expand the variable *named by* `var`'s current value.
- Arrays take the same operators via `${arr[@]}`; `${!arr[@]}` gets indices, `${arr[@]:o:l}` slices. Quote with `@` to loop, `*` to join into one string.
