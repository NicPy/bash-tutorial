---
sidebar_position: 1
title: Case Statements
description: Pattern-match a single value against multiple cases with `case ... esac`, including glob patterns, `|` alternatives, and the three block terminators.
---

# Case Statements

`case` matches one value against a list of patterns and runs the code for the first (or every) match. It's bash's answer to a long chain of `if`/`elif`/`elif`, and it usually reads a lot cleaner.

## Basic syntax

```bash
name=$1

case "$name" in
  Dave)
    echo "hi Dave"
    ;;
  buddy)
    echo "oh, there he is"
    ;;
  *)
    echo "I don't know who you are"
    ;;
esac
```

- `case "$value" in` opens it; `esac` (`case` spelled backwards) closes it.
- Each branch is `pattern)` followed by commands.
- Each branch ends in `;;` — bash's equivalent of `break` for a case branch. There's no `do`/`done` here, just `in` ... `esac`.
- If nothing else matches, `*)` is a catch-all default (see below). With no matching pattern and no `*)`, the whole statement is simply a no-op.

If a branch is just one short command, it's common to put it all on one line:

```bash
case "$name" in
  Dave)  echo "hi Dave" ;;
  buddy) echo "oh, there he is" ;;
  *)     echo "I don't know who you are" ;;
esac
```

## Patterns

Patterns use **glob syntax** (the same wildcards as filename matching), not regular expressions:

| Pattern | Meaning |
| --- | --- |
| `Dave` | literal string match |
| `D*` | starts with `D` |
| `*.txt` | ends with `.txt` |
| `?` | exactly one character |
| `[abc]` | one character: `a`, `b`, or `c` |
| `*` | anything (or nothing) — the default catch-all |

Combine multiple patterns for one branch with `|` (read it as "or", not a pipe):

```bash
case "$name" in
  Dave|buddy)
    echo "hello, $name"
    ;;
  *)
    echo "goodbye, $name"
    ;;
esac
```

This is exactly the kind of thing worth rewriting from an `if`/`elif` chain — a block like:

```bash
if [[ "$name" == D* ]]; then
  echo "hello, $name"
elif [[ "$name" == B* ]]; then
  echo "hello, $name"
else
  echo "goodbye, $name"
fi
```

becomes:

```bash
case "$name" in
  D*|B*) echo "hello, $name" ;;
  *)     echo "goodbye, $name" ;;
esac
```

## Match order matters — first match wins

With the standard `;;` terminator, `case` stops at the **first** pattern that matches and ignores the rest, even if a later pattern would also match:

```bash
case "Dave" in
  D*)  echo "matched D*" ;;
  Dave) echo "matched Dave" ;;
  *)   echo "matched *" ;;
esac
```

```text
matched D*
```

`D*` matches first, so bash runs that branch and exits the `case` statement immediately — `Dave)` and `*)` are never even tested.

## Block terminators: `;;` vs `;&` vs `;;&`

`;;` is what you'll use almost all the time, but bash has two alternative terminators for less common situations:

| Terminator | Behavior |
| --- | --- |
| `;;` | Stop — exit the `case` statement after this branch (default, use this) |
| `;&` | Fall through **unconditionally** — run the *next* branch's commands too, without testing its pattern |
| `;;&` | Keep testing — after this branch, keep checking the *remaining* patterns and run any that also match |

**`;&` — always fall through**, regardless of whether the next pattern matches:

```bash
case "far" in
  F*)  echo "matched F*"  ;&
  foo) echo "matched foo" ;;
  *)   echo "matched *"   ;;
esac
```

```text
matched F*
matched foo
```

`far` matches `F*` and runs that branch. Because it ends in `;&`, bash unconditionally runs the `foo)` branch's commands next — even though `far` doesn't match `foo`.

**`;;&` — keep testing remaining patterns**, running any that match:

```bash
case "Dave" in
  D*)   echo "matched D*"   ;;&
  Dave) echo "matched Dave" ;;&
  F*)   echo "matched F*"   ;;&
  *)    echo "matched *"    ;;&
esac
```

```text
matched D*
matched Dave
matched *
```

`Dave` matches `D*`, runs it, then — because of `;;&` — bash keeps checking patterns from that point down. It skips `F*` (no match), but still tests and matches `Dave)` and `*)`.

:::caution Use `;;` unless you have a specific reason not to
`;&` and `;;&` are rarely needed. Reach for them only when you deliberately want fall-through or multiple-match behavior; otherwise stick with plain `;;`.
:::

## When to prefer `case` over `if`/`elif`

Reach for `case` when you're testing **one value** against several literal strings or glob patterns — that's exactly what it's built for. A 20-line `if`/`elif`/`elif` chain checking `$1` against a dozen strings often collapses into an 8-line `case` statement that's easier to scan and easier to extend.

Stick with `if`/`elif` when your conditions involve different variables, numeric comparisons, or combined boolean logic (`&&`/`||`) — `case` only pattern-matches a single value.

## Recap

- `case "$value" in pattern) commands ;; ... esac` — matches `$value` against patterns top to bottom.
- Patterns are **glob** syntax (`*`, `?`, `[...]`), not regex; combine alternatives with `pattern1|pattern2)`.
- `*)` is the conventional catch-all default — put it last.
- `;;` stops at the first match (the normal, almost-always-correct choice).
- `;&` unconditionally falls through to the next branch's commands without testing its pattern.
- `;;&` keeps testing subsequent patterns after a match, running any others that also match.
- Prefer `case` over a long `if`/`elif` chain whenever you're matching one value against many patterns.
