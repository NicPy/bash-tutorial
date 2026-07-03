---
sidebar_position: 1
title: Arguments, Pipe Status & Timing
description: Reading script arguments, inspecting every stage of a pipeline's exit status, and measuring how long commands take.
---

# Arguments, Pipe Status & Timing

Every script needs to read what it was called with, know whether the work it just did actually succeeded, and sometimes know how long that work took. This page covers all three.

## Positional parameters

When you run a script, bash hands it the words typed on the command line as **positional parameters** — numbered variables you read like any other variable.

| Variable | Holds |
| --- | --- |
| `$0` | The name the script was invoked as (not counted in `$#`) |
| `$1` … `$9` | The first nine arguments |
| `${10}`, `${11}`, … | The 10th argument and beyond — braces are required |
| `$#` | The number of positional parameters |
| `$@` | All positional parameters |
| `$*` | All positional parameters, joined into a single word |

```bash
#!/usr/bin/env bash
echo "script name: $0"
echo "first arg:   $1"
echo "arg count:   $#"
```

```text
$ ./greet.sh Dave Eddy
script name: ./greet.sh
first arg:   Dave
arg count:   2
```

:::note Why `${10}` needs braces
`$10` parses as `${1}0` — the value of `$1` followed by a literal `0`. Once you're past `$9`, you must use `${10}`, `${11}`, and so on.
:::

### `$@` vs `$*`

Unquoted, `$@` and `$*` behave the same: every positional parameter is word-split and glob-expanded. Quoted, they diverge — and this difference matters a lot in practice:

| Form | Expands to |
| --- | --- |
| `"$@"` | Each positional parameter as its own separate, unsplit word — `"$1" "$2" "$3"` |
| `"$*"` | All positional parameters joined into **one** word, separated by the first character of `IFS` |

```bash
set -- "hello world" foo
for arg in "$@"; do echo "[$arg]"; done
```

```text
[hello world]
[foo]
```

```bash
for arg in "$*"; do echo "[$arg]"; done
```

```text
[hello world foo]
```

:::tip Quote `"$@"`
When looping over a script's arguments, always write `for arg in "$@"; do ... done` (or just `for arg; do ... done`, shorthand for the same thing). Anything else — unquoted `$@`, `$*`, or quoted `"$*"` — can silently merge or split arguments that contain spaces.
:::

### `shift`

`shift` discards `$1` and renumbers everything else down by one (`$2` becomes `$1`, and so on), decrementing `$#` to match. `shift N` discards the first `N` arguments at once. It's the standard way to walk through arguments one at a time:

```bash
while [[ $# -gt 0 ]]; do
    echo "next arg: $1"
    shift
done
```

### Parsing flags with `getopts`

For scripts that take `-v`, `-o file`-style flags, bash's built-in `getopts` handles the parsing loop for you:

```bash
while getopts "vo:" opt; do
    case "$opt" in
        v) verbose=1 ;;
        o) outfile=$OPTARG ;;
        *) echo "usage: $0 [-v] [-o file]" >&2; exit 1 ;;
    esac
done
shift $((OPTIND - 1))   # remaining args are now $1, $2, ...
```

A colon after a letter (`o:`) means that flag takes a value, available in `$OPTARG`. After the loop, `shift $((OPTIND - 1))` drops the consumed flags so the remaining positional parameters are the script's non-flag arguments.

## Pipe status

`$?` only ever reflects the **last** command in a pipeline — everything upstream can fail silently.

```bash
cat does-not-exist.csv | tr ',' ':'
echo "$?"
```

```text
cat: does-not-exist.csv: No such file or directory
0
```

`cat` failed, but `tr` still ran "successfully" on empty input, so `$?` reports `0`. This is a common source of "my script didn't notice the error" bugs.

### `PIPESTATUS`

Bash keeps the exit status of **every** stage of the last pipeline in the `PIPESTATUS` array:

```bash
cat does-not-exist.csv | tr ',' ':'
echo "${PIPESTATUS[@]}"
```

```text
1 0
```

`1` is `cat`'s exit status, `0` is `tr`'s.

:::caution `PIPESTATUS` is overwritten immediately
`PIPESTATUS` reflects the pipeline you *just* ran. Save it — `statuses=("${PIPESTATUS[@]}")` — right after the pipeline if you need it later; running any other command overwrites it.
:::

### `set -o pipefail`

`set -o pipefail` changes what `$?` means for a pipeline: instead of only the last command's status, it becomes non-zero if **any** stage fails (the rightmost non-zero status, or `0` if everything succeeded).

```bash
set -o pipefail
cat does-not-exist.csv | tr ',' ':'
echo "$?"
```

```text
1
```

Not every script wants this — `pipefail` changes long-standing pipeline semantics, so treat it as a deliberate choice rather than a habit. Either way, `PIPESTATUS` works whether or not `pipefail` is set, and is the more precise tool when you need to know exactly which stage failed.

## Timing commands

Put `time` in front of any command (or pipeline) to see how long it took:

```bash
time grep -c foo /usr/share/dict/words
```

```text
real    0m0.081s
user    0m0.062s
sys     0m0.015s
```

| Metric | Meaning |
| --- | --- |
| `real` | Actual wall-clock time elapsed — the number you usually care about |
| `user` | CPU time spent executing in user space |
| `sys` | CPU time spent in the kernel on the process's behalf (system calls, I/O, etc.) |

:::note `time` is a shell keyword, not just a program
Because `time` is built into bash, it only measures the command immediately to its right, evaluated in the current shell — which is why it can time an entire pipeline (`time cmd1 | cmd2`). It also means `sudo time cmd` and `time sudo cmd` behave differently: in the first, `sudo` looks for an external `time` binary (with its own, different flags), while in the second, bash's own `time` reserved word — which only accepts the `-p` (POSIX) output flag — times `sudo cmd` as a whole.
:::

### `$SECONDS`

`SECONDS` is a built-in variable that counts seconds since the shell started. Reset it to `0` at the top of a block of code to use it as a stopwatch:

```bash
SECONDS=0
sleep 2
echo "took $SECONDS seconds"
```

```text
took 2 seconds
```

### `date +%s` for elapsed time

For more precise or portable timing — or when you need real epoch timestamps, not just a relative counter — capture Unix time before and after:

```bash
start=$(date +%s)
sleep 2
end=$(date +%s)
echo "elapsed: $((end - start)) seconds"
```

```text
elapsed: 2 seconds
```

## Recap

- `$0` is the script name; `$1`–`$9` are the first nine arguments; use `${10}` and up beyond that; `$#` is the argument count.
- `"$@"` expands to each argument as its own word — the correct choice for `for arg in "$@"; do ... done`. Unquoted `$@`/`$*` and quoted `"$*"` all behave differently; when in doubt, quote `"$@"`.
- `shift` drops `$1` and renumbers the rest; use it (or `getopts` for `-flag`-style options) to walk through arguments.
- `$?` only reports the **last** command in a pipeline — a failure upstream can be masked.
- `${PIPESTATUS[@]}` holds every stage's exit status from the most recent pipeline; save it immediately — it gets overwritten by the next command.
- `set -o pipefail` makes a pipeline's exit status non-zero if any stage fails, not just the last one — opt in deliberately.
- `time cmd` reports `real`/`user`/`sys`; `real` is wall-clock time. `time` is a bash keyword, so command order (`sudo time` vs `time sudo`) changes which `time` actually runs.
- `$SECONDS` is a free-running stopwatch (reset with `SECONDS=0`); `date +%s` gives Unix epoch seconds for elapsed-time math or timestamps.
