---
sidebar_position: 2
title: Trap Signals & Named Pipes
description: Catch OS signals and run cleanup code with trap (EXIT, SIGINT, DEBUG), plus named pipes (FIFOs) for blocking, synchronized communication between processes.
---

# Trap Signals & Named Pipes

Two ways your script can talk to the outside world: `trap` lets it react to signals sent by the operating system (or by bash itself), and named pipes (FIFOs) let it exchange data with *other* processes through a file-like object on disk. Both come up constantly once scripts start running unattended or talking to each other.

## Signals and `trap`

A **signal** is a notification the operating system sends to a running process — Ctrl+C sends `SIGINT`, a resized terminal sends `SIGWINCH`, `kill` sends `SIGTERM` by default. `trap` is the bash builtin that lets a script run its own code in response to a signal instead of (or in addition to) whatever the default behavior would be.

List every signal name bash knows how to trap:

```bash
trap -l
```

Not all signals can be trapped — `SIGKILL` (`kill -9`) and `SIGSTOP` are handled entirely by the kernel and can never be caught, ignored, or overridden by any process.

### Basic syntax

```bash
trap 'ACTION' SIGNAL [SIGNAL...]
```

`ACTION` is a command (often a function name) run whenever any of the listed signals arrives.

### `EXIT` — cleanup that always runs

`EXIT` isn't a real OS signal — it's a bash pseudo-signal that fires right before the script exits, no matter *how* it exits (falling off the end, an explicit `exit`, or a caught signal). It's the standard place to put cleanup code:

```bash
cleanup() {
  echo "cleanup function running"
}
trap cleanup EXIT

echo "script starting..."
echo "script done"
```

```text
script starting...
script done
cleanup function running
```

The classic use is deleting a temp file no matter how the script terminates:

```bash
tmp=$(mktemp)
trap 'rm -f "$tmp"' EXIT

echo "some data" > "$tmp"
# ...use $tmp...
```

:::note Best effort, not a guarantee
An `EXIT` trap is your best shot at cleanup, not an absolute guarantee — `kill -9` terminates the process immediately with no chance for any trap to run.
:::

### Exit codes and `EXIT` traps

The exit code your script ultimately reports is whatever was set *before* the `EXIT` trap ran, unless the trap itself calls `exit` with a different code:

```bash
cleanup() {
  echo "cleanup function running"
}
trap cleanup EXIT

echo "script starting..."
exit 1
```

```bash
echo $?
```

```text
1
```

The cleanup function ran, but `$?` still reports `1` — the code from the original `exit 1`. If the trap itself calls `exit`, that new code wins instead:

```bash
cleanup() {
  echo "cleanup function running"
  exit 2
}
trap cleanup EXIT

echo "script starting..."
exit 1
```

```text
cleanup function running
```

```bash
echo $?
```

```text
2
```

### `DEBUG` — run code before every command

`DEBUG` is another bash pseudo-signal: the trap fires right before *every* simple command runs. `$BASH_COMMAND` holds the command about to execute — a lightweight way to build a custom trace without `set -x`:

```bash
trap 'echo "debug: about to run: $BASH_COMMAND"' DEBUG

echo "script starting"
echo "another line"
```

```text
debug: about to run: echo "script starting"
script starting
debug: about to run: echo "another line"
another line
```

Since the trap runs real bash code (not just a static trace line), you can do actual work in there — format data, check state — though heavyweight logic inside a `DEBUG` trap will slow down every single command in the script.

### Trapping a real signal

The same syntax works for actual OS signals. This one traps Ctrl+T (`SIGINFO`) — a signal only available on some systems (macOS/BSD; not Linux). `trap` returns a failure exit status if a signal name isn't supported on the current system, so you can check for that:

```bash
trap 'echo hello world' SIGINFO 2>/dev/null || echo "SIGINFO not supported here"

while true; do
  sleep 1
  echo running
done
```

Hitting Ctrl+T while the loop runs prints `hello world` without interrupting the loop.

Trapping `SIGINT` (Ctrl+C) works the same way — and demonstrates why job control exists:

```bash
trap 'echo "caught SIGINT, ignoring"' SIGINT

while true; do
  sleep 1
done
```

With that trap in place, Ctrl+C no longer stops the script. To actually get control back:

1. **Ctrl+Z** sends `SIGTSTP`, suspending the process and returning you to the prompt.
2. `jobs` lists suspended/background jobs.
3. `bg` resumes it in the background; `fg` brings it back to the foreground.
4. `kill %1` sends `SIGTERM` (the default) to job 1, terminating it — since `%N` refers to job number `N`.

```bash
jobs
```

```text
[1]+  Running   ...
```

```bash
kill %1
```

```text
[1]+  Terminated: 15
```

`15` is `SIGTERM`'s signal number — confirmation the default `kill` signal actually reached and stopped the job.

### Ignoring vs. resetting a trap

```bash
trap '' SIGINT     # ignore the signal entirely (empty action)
trap - SIGINT       # remove the trap, restoring the default behavior
```

### `kill -SIGNAL pid`

`kill` sends a signal to a process by PID (or `%N` for a job) — it doesn't necessarily terminate anything; that's just `SIGTERM`'s default behavior. Send a specific signal by name or number:

```bash
kill -SIGTERM 1234    # ask nicely (default signal, catchable)
kill -SIGKILL 1234    # force it (uncatchable)
kill -9 1234           # same as above — 9 is SIGKILL's number
```

## Named pipes (FIFOs)

A regular pipe (`cmd1 | cmd2`) only connects those two specific processes and disappears once they exit. A **named pipe** — a FIFO, "first in, first out" — is a special file that lives on the filesystem, so *any* process can open it to read or write, including processes that don't know about each other at all (a C program and a bash script, two unrelated shell sessions, etc.).

### Creating one

```bash
mkfifo pipe
ls -l pipe
```

```text
prw-r--r--  1 dave  staff  0 Jul  3 12:00 pipe
```

The `p` at the front of the permissions marks it as a pipe, not a regular file — it never actually holds data on disk; it's a rendezvous point.

### Blocking behavior

A FIFO **blocks** until both a reader and a writer are present. Writing into a pipe nobody is reading from hangs; reading from a pipe nobody is writing to also hangs:

```bash
echo hello > pipe
```

This hangs — with no reader yet, the shell just waits. In another terminal:

```bash
cat pipe
```

```text
hello
```

The instant `cat pipe` opens the pipe for reading, both commands unblock: `cat` prints `hello` and exits, and the `echo` in the first terminal returns. This blocking behavior is exactly what makes FIFOs useful for synchronizing two processes — one waits for the other automatically, no polling required.

:::caution A lone reader or writer hangs forever
Opening a FIFO for reading (or writing) with nothing on the other end blocks indefinitely — there's no timeout. If a script seems to hang on a `mkfifo`-based pipe, check that something is actually reading (or writing) the other end.
:::

### A simple reader

```bash
#!/usr/bin/env bash
# basic-reader.sh
while read -r line; do
  echo "read: $line"
done < pipe
```

```bash
./basic-reader.sh &
echo hello > pipe
```

```text
read: hello
```

Notice the script then exits — it opened the pipe once (for the whole `while` loop, via the `< pipe` redirection), and once the writer closes its end with no other writer present, `read` sees end-of-file and the loop ends. It reads exactly one round of data, not forever.

### Reading forever: wrap it in an outer loop

The simplest fix is to keep re-opening the pipe after each round:

```bash
#!/usr/bin/env bash
# forever-reader.sh
while true; do
  while read -r line; do
    echo "read: $line"
  done < pipe
done
```

Now every new write gets picked up, no matter how many separate writers come and go over time.

:::caution `read` waits for a newline
`read` returns a full line only once it sees a trailing newline. `printf 'hello' > pipe` (no `\n`) leaves `read` still waiting — the data is sitting in the pipe, but no complete line has arrived yet. Follow it with `printf '\n' > pipe` (or just use `echo`, which adds the newline for you) to unblock it.
:::

### Multiple writers, one reader

Because a FIFO is just a file any process can open, several independent scripts can write into the same pipe while one reader consumes everything:

```bash
#!/usr/bin/env bash
# client-writer.sh NAME
name="$1"
while true; do
  sleep 3
  echo "client $name" > pipe
done
```

Run several in the background with `&`, and they all feed the same `forever-reader.sh`:

```bash
./client-writer.sh foo &
./client-writer.sh bar &
./client-writer.sh bass &
jobs
```

```text
[1]  Running   ./client-writer.sh foo &
[2]  Running   ./client-writer.sh bar &
[3]  Running   ./client-writer.sh bass &
```

Each one writes a line every 3 seconds; the reader prints whichever line arrives, from whichever client got there first. Stop them the same way as any background job:

```bash
kill %1 %2 %3
```

### Reading from a pipe without re-opening it: `exec` and file descriptors

`exec` can open a file on a numbered file descriptor without spawning a new process — including opening a FIFO for both reading *and* writing at once with `<>`:

```bash
exec {fd}<>pipe
```

`{fd}` asks bash to pick an unused file descriptor number and store it in the variable `fd`, rather than hardcoding one. Because the pipe is now open for *writing* too (even though nothing is actively written through `fd` itself), it never sees end-of-file — there's always at least one writer (this process itself) — so a single `while read` loop can run forever without needing the outer `while true` wrapper:

```bash
exec {fd}<>pipe

client() {
  local name=$1
  while true; do
    sleep 3
    echo "client $name" > pipe
  done
}

client foo &
client bar &
client bass &

while read -r -u "$fd" line; do
  echo "read: $line"
done
```

`read -u "$fd"` tells `read` to pull from that specific file descriptor instead of standard input or a `< file` redirection — the `-u` flag takes a file descriptor number.

### Cleaning up

A FIFO is a real filesystem entry — it doesn't disappear on its own. Remove it like any other file, ideally paired with the `EXIT` trap from earlier in this page:

```bash
mkfifo pipe
trap 'rm -f pipe' EXIT
```

## Recap

- `trap 'ACTION' SIGNAL...` runs `ACTION` when any listed signal arrives; `trap -l` lists every signal name bash knows. `SIGKILL`/`SIGSTOP` can never be trapped.
- `EXIT` is a pseudo-signal that fires right before the script exits, however it exits — the standard place for cleanup (`trap 'rm -f "$tmp"' EXIT`). The original exit code is preserved unless the trap itself calls `exit` with a new one.
- `DEBUG` is a pseudo-signal that fires before every command, with `$BASH_COMMAND` holding what's about to run — a programmable alternative to `set -x`.
- Trapping `SIGINT` blocks Ctrl+C; use Ctrl+Z (suspend) → `jobs`/`bg`/`fg` → `kill %N` to regain control of a runaway trapped process.
- `trap '' SIGNAL` ignores a signal; `trap - SIGNAL` restores the default behavior. `kill -SIGNAL pid` (or `kill -9` for `SIGKILL`) sends a signal manually.
- `mkfifo name` creates a named pipe: a real filesystem entry any process can open, unlike an anonymous `|` pipe between two specific commands.
- Reading from or writing to a FIFO **blocks** until the other end opens it — that's what makes it useful for synchronizing processes.
- A `while read; do ... done < pipe` loop exits once its one writer closes; wrap it in `while true; do ... done` to keep serving new writers forever.
- `exec {fd}<>pipe` opens a FIFO for read+write on a private file descriptor — `read -u "$fd"` reads from it directly, and since the FD keeps a writer open, the loop never hits EOF on its own.
- Remove a FIFO with `rm` when done — it's just a file, and it doesn't clean itself up.
