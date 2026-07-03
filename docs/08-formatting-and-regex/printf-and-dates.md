---
sidebar_position: 1
title: printf and Date Formatting
description: Format output reliably with printf — conversions, width/precision, escapes, and -v — then use it (and the date command) to format dates and build timestamps.
---

# printf and Date Formatting

`echo` is fine for printing a simple message, but the moment you need to control *how* data looks — padding, zero-filling, decimal places — reach for `printf`. It's the same `printf` you may know from C (`man 3 printf`), and it's built into bash.

## `printf` vs `echo`

`echo` prints its arguments plus a trailing newline, no format string required:

```bash
s="hello world"
echo "$s"
```

```text
hello world
```

`printf` requires a format string as its first argument and does **not** add a trailing newline for you — you add `\n` yourself:

```bash
printf "%s\n" "$s"
```

```text
hello world
```

:::danger Never pass untrusted data as the format string
`printf "$s"` (using a variable directly as the format string) is dangerous — if `$s` contains `%` sequences, `printf` will try to interpret them. Always supply your own literal format string and pass the variable as an *argument* to it: `printf "%s\n" "$s"`. This is also why `printf` is more reliable than `echo`: its behavior is standardized, while `echo`'s handling of flags like `-e` varies across shells and systems.
:::

## Format string reuse across arguments

If you give `printf` more arguments than the format string has conversions for, it **reuses the format string** until arguments run out:

```bash
printf "%s\n" hello world again
```

```text
hello
world
again
```

## Conversions

The `%` followed by a letter is a **conversion** — it tells `printf` how to format the next argument:

| Conversion | Meaning |
| --- | --- |
| `%s` | String |
| `%d` | Decimal (signed) integer |
| `%f` | Floating-point number |
| `%x` | Unsigned hexadecimal (lowercase) |
| `%c` | A single character (first character of the argument) |
| `%%` | A literal `%` |

```bash
printf "%s / %d / %f / %x / %c\n" hi 42 3.14159 255 hi
```

```text
hi / 42 / 3.141590 / ff / h
```

:::tip `%d` parses its argument as a bash integer literal
Give `%d` a value with a leading `0` and bash treats it as **octal**; a leading `0x`/`0X` means **hexadecimal**:

```bash
printf "%d\n" 010    # octal 10 -> 8
printf "%d\n" 0xFF   # hex FF   -> 255
printf "%d\n" 08     # invalid octal digit -> error, non-zero exit status
```

This makes `printf` a quick (if slightly informal) way to check whether a string is a valid number — a bad value causes `printf` to fail with an error and a non-zero exit code.
:::

## Width, precision, and flags

Put a number between the `%` and the conversion letter to set a **minimum width**; add `-` to left-justify instead of the default right-justify:

| Example | Effect |
| --- | --- |
| `%10s` | Right-justify string, pad to 10 characters with spaces |
| `%-10s` | Left-justify string, pad to 10 characters with spaces |
| `%05d` | Zero-pad a number to 5 digits |
| `%.2f` | Floating-point with 2 digits after the decimal point |

```bash
printf "<%-10s><%10s>\n" hi hi
printf "%05d\n" 42
printf "%.2f\n" 3.14159
```

```text
<hi        ><        hi>
00042
3.14
```

A `*` in place of the width takes the width as its own argument, so it can be computed or passed in at runtime:

```bash
printf "%*s\n" 20 hello
```

```text
               hello
```

## Escape sequences

Inside the format string, `\n` is a newline and `\t` is a tab, same as most languages:

```bash
printf "col1\tcol2\nval1\tval2\n"
```

```text
col1	col2
val1	val2
```

## Writing into a variable with `-v`

`printf -v varname format args...` writes the formatted result straight into a variable instead of printing it — handy when you want to format now and use the string later:

```bash
printf -v greeting "Hello, %s!\n" "Dave"
echo -n "$greeting"
```

```text
Hello, Dave!
```

## Bash-only bonus conversions: `%q` and `%b`

Two conversions beyond standard C `printf` are worth knowing:

- `%q` — quotes its argument so it can be safely reused as shell input.
- `%b` — expands backslash escape sequences (like `\n`, `\t`, `\xHH`) found *in the argument itself*, not just in the format string. This is how you can make `printf` emit raw bytes.

```bash
printf "%q\n" 'foo$bar baz'
printf "%b" 'line one\nline two\n'
```

```text
foo\$bar\ baz
line one
line two
```

## Date formatting

The `date` command takes a `+FORMAT` argument (strftime syntax — see `man strftime`) to control its output:

| Code | Meaning |
| --- | --- |
| `%Y` | 4-digit year |
| `%m` | Month (01-12) |
| `%d` | Day of month (01-31) |
| `%H` | Hour, 24-hour clock (00-23) |
| `%M` | Minute (00-59) |
| `%S` | Second (00-60) |
| `%A` | Full weekday name |
| `%s` | Seconds since the Unix epoch |

```bash
date_format="%Y-%m-%d %H:%M:%S"
date "+$date_format"
```

```text
2026-07-03 09:01:32
```

Add `-u` to get the time in UTC instead of your local timezone:

```bash
date -u "+%Y-%m-%dT%H:%M:%SZ"
```

```text
2026-07-03T06:01:32Z
```

### Formatting a specific epoch time

To format a specific Unix timestamp instead of "now," GNU and BSD/macOS `date` use **different flags**:

```bash
# GNU date (most Linux distros)
date -d @1717000000 "+%Y-%m-%d"

# BSD/macOS date
date -r 1717000000 "+%Y-%m-%d"
```

```text
2024-05-29
```

:::note GNU vs BSD `date`
This is one of the most common bash portability traps. `date -d` (and `-d @EPOCH` for a raw timestamp) is the **GNU** coreutils syntax found on most Linux systems. macOS and BSD ship a different `date` that uses `-r EPOCH` for the same job and doesn't understand `-d @EPOCH` at all. A script that hardcodes one or the other will break on the other platform.
:::

### Building timestamps for filenames

A common pattern: use `date` (or `printf`, below) to generate a sortable, filesystem-safe timestamp for a filename:

```bash
backup_file="backup-$(date +%Y%m%d-%H%M%S).tar.gz"
echo "$backup_file"
```

```text
backup-20260703-090132.tar.gz
```

### `printf`'s built-in `%(FORMAT)T` — no forking required

Because different systems ship different, sometimes stripped-down versions of `date`, bash's `printf` has its own `strftime`-based conversion: `%(FORMAT)T`. It takes the *time* as a separate argument, using special sentinel values:

| Value | Meaning |
| --- | --- |
| `-1` | Current date and time |
| `-2` | Time the current shell was started |
| `0` or higher | An epoch time (seconds since 1970-01-01) |

```bash
printf "%(%Y-%m-%d %H:%M:%S)T\n" -1
printf "%(%Y)T\n" 0
```

```text
2026-07-03 09:01:32
1970
```

Because this is a bash builtin, it works identically everywhere bash 4.2+ runs, avoiding the GNU/BSD `date` split above entirely.

:::tip Bash also has time-related variables
`SECONDS` holds how many seconds the current shell has been running. On bash 5.0+, `EPOCHSECONDS` gives you the current epoch time as an integer, and `EPOCHREALTIME` gives it with microsecond precision — both update every time you expand them, with no forking needed.
:::

## Recap

- `echo` is for simple output; `printf` is for *formatted* output and is more predictable/portable — never use a variable as the format string itself.
- If there are more arguments than conversions, `printf` reuses the format string.
- Core conversions: `%s` string, `%d` integer, `%f` float, `%x` hex, `%c` single char, `%%` literal percent.
- Width/precision/flags: `%-10s` left-justifies, `%05d` zero-pads, `%.2f` sets decimal precision, `*` takes width as an argument.
- `\n` and `\t` work inside the format string; `printf -v var` writes the result into a variable instead of printing it.
- `%q` shell-quotes a value; `%b` expands backslash escapes in the argument.
- `date +FORMAT` uses strftime codes (`%Y %m %d %H %M %S %A %s`); `-u` switches to UTC.
- Formatting a specific epoch differs by platform: GNU `date -d @EPOCH` vs. BSD/macOS `date -r EPOCH`.
- `printf '%(FORMAT)T' -1` (or `-2` for shell start time, or an epoch number) formats dates without forking to an external `date` binary — portable across bash versions 4.2+.
