---
sidebar_position: 1
title: Safe Bash (Best Practices)
description: The quoting rules, safety flags, and habits that separate scripts that work from scripts that work at 3am on someone else's machine.
---

# Safe Bash

Bash is easy to write and easy to write *badly*. This page is the one you should re-read every few weeks — it's the small set of habits that prevent the bugs that actually bite in production.

:::note An addition
This chapter isn't a lesson in the original course — it's added here because "how not to shoot yourself in the foot" is the difference between a script that demos and a script you trust.
:::

## Start every script with a safe header

```bash
#!/usr/bin/env bash
set -euo pipefail
IFS=$'\n\t'
```

What each piece buys you:

| Setting | Effect | Why you want it |
| --- | --- | --- |
| `set -e` | Exit on any command that fails | A failed step doesn't silently continue |
| `set -u` | Error on use of an unset variable | Catches typos like `$fille` instead of `$file` |
| `set -o pipefail` | A pipeline fails if *any* stage fails | `grep x file \| sort` won't hide a broken `grep` |
| `IFS=$'\n\t'` | Split words on newline/tab, not spaces | Filenames with spaces stop breaking loops |

:::caution `set -e` is not magic
It has surprising exceptions: it won't trigger inside a command used in an `if`, in a `&&`/`||` chain, or in a function called in those contexts. Treat it as a safety net, not a guarantee — still check important commands explicitly.
:::

## Quote everything

The single most common Bash bug is an unquoted variable that contained a space (or nothing at all).

```bash
file="my report.txt"
rm $file      # runs: rm my report.txt  -> deletes TWO wrong files
rm "$file"    # runs: rm "my report.txt" -> correct
```

Rules of thumb:

- **Always** wrap variable and command-substitution uses in double quotes: `"$var"`, `"$(cmd)"`.
- Use `"$@"` (quoted) to forward all arguments — never bare `$@` or `$*`.
- The exceptions where you *don't* quote are rare and deliberate (you *want* word-splitting or globbing). When in doubt, quote.

## Prefer `[[ ]]` over `[ ]`

The `[[ ]]` conditional is a bash builtin that doesn't word-split its operands, supports `&&`/`||`, `=~` regex, and `==` glob matching.

```bash
# [ ] can break on empty/spacey values:
[ $x = "yes" ]      # syntax error if $x is empty
[[ $x == "yes" ]]   # safe, no quoting headache
```

Use `(( ))` for arithmetic comparisons:

```bash
if (( count > 10 )); then echo "too many"; fi
```

## Fail loudly and clean up

Send errors to stderr, exit non-zero, and clean up temp files with a `trap`:

```bash
die() { printf 'error: %s\n' "$*" >&2; exit 1; }

tmp=$(mktemp)
trap 'rm -f "$tmp"' EXIT      # runs no matter how the script exits

[[ -f "$config" ]] || die "config not found: $config"
```

## Use `mktemp`, never hardcoded temp paths

```bash
tmp=$(mktemp)              # a temp file
dir=$(mktemp -d)           # a temp directory
```

Hardcoding `/tmp/myfile` is a race condition and a security hole (predictable names can be hijacked).

## Check that commands and inputs exist

```bash
command -v jq >/dev/null || die "jq is required"
[[ $# -ge 1 ]] || die "usage: $0 <file>"
```

## Don't parse `ls`; use globs or `find -print0`

```bash
# Fragile — breaks on spaces/newlines in names:
for f in $(ls *.log); do ... done

# Robust:
for f in *.log; do
  [[ -e "$f" ]] || continue   # handle the no-match case
  ...
done
```

For recursion or filters, use `find ... -print0 | while IFS= read -r -d '' f; do ...`.

## Read files the safe way

```bash
# Reads every line intact, including backslashes and trailing spaces:
while IFS= read -r line; do
  printf '%s\n' "$line"
done < file.txt
```

`-r` stops backslash mangling; `IFS=` preserves leading/trailing whitespace. In bash 4+, `mapfile -t lines < file` is even simpler.

## Run ShellCheck on everything

[ShellCheck](https://www.shellcheck.net/) is a static analyzer that catches the majority of the bugs above automatically.

```bash
shellcheck myscript.sh
```

Add it to your editor and your CI. Silence a specific rule only when you're sure:

```bash
# shellcheck disable=SC2086
```

## A template to start from

```bash
#!/usr/bin/env bash
#
# what-this-does — one line
#
set -euo pipefail

die() { printf 'error: %s\n' "$*" >&2; exit 1; }

usage() {
  cat >&2 <<EOF
usage: $(basename "$0") [-v] <input>
EOF
  exit 1
}

main() {
  local verbose=0
  while getopts ':v' opt; do
    case "$opt" in
      v) verbose=1 ;;
      *) usage ;;
    esac
  done
  shift $((OPTIND - 1))

  [[ $# -ge 1 ]] || usage
  local input=$1

  [[ -f "$input" ]] || die "no such file: $input"
  (( verbose )) && printf 'processing %s\n' "$input" >&2

  # ... real work ...
}

main "$@"
```

## Recap

- Header: `set -euo pipefail` (plus a sane `IFS`).
- **Quote every** `"$var"` and `"$@"`.
- `[[ ]]` for tests, `(( ))` for math.
- `trap '... ' EXIT` to clean up; `mktemp` for temp files.
- `die()` to stderr + non-zero exit; validate inputs and dependencies.
- Never parse `ls`; read lines with `while IFS= read -r`.
- Lint with **ShellCheck**, always.
