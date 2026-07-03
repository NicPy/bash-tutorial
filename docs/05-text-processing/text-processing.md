---
sidebar_position: 1
title: cut, tr, grep, sed & awk
description: The core Unix text-processing toolkit — extracting fields, translating characters, matching patterns, and stream-editing text from the command line.
---

# cut, tr, grep, sed & awk

Five small, decades-old programs make up the classic Unix text-processing toolkit. `cut` and `tr` do simple slicing and character translation; `grep`, `sed`, and `awk` handle pattern matching, stream editing, and field-based reporting. Learn these once and you can parse almost any log file, config file, or CSV straight from the command line.

## `cut`

`cut` extracts columns from each line of input — either delimiter-separated **fields** or fixed **character** positions.

Create a small sample file to work with:

```bash
cat > data.csv <<'EOF'
name,age,city,favorite_color
Alice,30,New York,blue
Bob,25,Chicago,green
Charlie,35,Boston,red
Dana,28,Seattle,purple
EOF
```

Pull out a field with `-d` (delimiter) and `-f` (field number). Fields are **1-indexed**, not 0-indexed:

```bash
cut -d, -f1 data.csv
```

```text
name
Alice
Bob
Charlie
Dana
```

Grab more than one field, or a contiguous range:

```bash
cut -d, -f1,2 data.csv
cut -d, -f1-3 data.csv
```

```text
name,age
Alice,30
Bob,25
Charlie,35
Dana,28
```

```text
name,age,city
Alice,30,New York
Bob,25,Chicago
Charlie,35,Boston
Dana,28,Seattle
```

Leave off the end of a range to mean "to the end of the line":

```bash
cut -d, -f3- data.csv
```

```text
city,favorite_color
New York,blue
Chicago,green
Boston,red
Seattle,purple
```

`-c` cuts by **character position** instead of by field:

```bash
cut -c1-3 data.csv
```

```text
nam
Ali
Bob
Cha
Dan
```

| Flag | Meaning |
| --- | --- |
| `-d <delim>` | Field delimiter (default: tab) |
| `-f <list>` | Field(s) to keep — `1`, `1,2`, `1-3`, or `3-` (to the end) |
| `-c <list>` | Character position(s) to keep, same list syntax as `-f` |

:::caution `cut` is not a CSV parser
`cut` just splits on every occurrence of the delimiter — it has no idea what a quoted field is:

```bash
cat > complex.csv <<'EOF'
name,age,location,note
Alice,30,"New York, NY",likes hiking
Bob,25,"Chicago, IL",plays chess
EOF
cut -d, -f3 complex.csv
```

```text
location
"New York
"Chicago
```

The comma inside `"New York, NY"` gets treated as a field separator, splitting one field into two. `cut` is fine for simple, unquoted, delimiter-separated data (like `/etc/passwd` or `$PATH`) — for real CSV with quoting, use a proper CSV-aware tool.
:::

## `tr`

`tr` (translate) rewrites individual **characters** from standard input — it has no concept of fields or lines, just a stream of bytes.

Swap every comma for a tab to make columns easier to eyeball:

```bash
cat data.csv | tr ',' '\t'
```

```text
name	age	city	favorite_color
Alice	30	New York	blue
Bob	25	Chicago	green
Charlie	35	Boston	red
Dana	28	Seattle	purple
```

Translate ranges of characters, e.g. lowercase to uppercase:

```bash
echo "Alice,Bob" | tr 'a-z' 'A-Z'
```

```text
ALICE,BOB
```

`-s` **squeezes** runs of a repeated character down to a single instance:

```bash
echo "a    b     c" | tr -s ' '
```

```text
a b c
```

`-d` **deletes** every matching character (takes only one character set, no replacement):

```bash
echo "Room 42B" | tr -d '0-9'
```

```text
Room B
```

| Flag | Meaning |
| --- | --- |
| `tr SET1 SET2` | Translate each character in `SET1` to the matching position in `SET2` |
| `-d SET1` | Delete every character in `SET1` |
| `-s SET1` | Squeeze consecutive repeats of characters in `SET1` into one |

:::caution `tr` works on characters, not words
```bash
echo "dave:x:1000:1000:Dave User:/home/dave:/bin/bash" | tr 'a' 'o'
```

```text
dove:x:1000:1000:Dove User:/home/dove:/bin/bosh
```

Every `a` became `o` — including the one in `bash`, which silently turned into `bosh`. `tr` has no concept of "the word Dave"; for targeted, context-aware find-and-replace, reach for `sed` instead.
:::

## `grep`

`grep` prints lines that match a pattern. Create a sample file styled after `/etc/passwd` (`username:password:UID:GID:comment:home:shell`):

```bash
cat > users.txt <<'EOF'
root:x:0:0:root:/root:/bin/bash
daemon:x:1:1:daemon:/usr/sbin:/usr/sbin/nologin
dave:x:1000:1000:Dave User:/home/dave:/bin/bash
nobody:x:65534:65534:nobody:/var/empty:/usr/bin/false
EOF
```

```bash
grep dave users.txt
```

```text
dave:x:1000:1000:Dave User:/home/dave:/bin/bash
```

| Flag | Meaning | Example |
| --- | --- | --- |
| `-i` | Case-insensitive match | `grep -i DAVE users.txt` |
| `-v` | Invert match — print non-matching lines | `grep -v nologin users.txt` |
| `-n` | Prefix each match with its line number | `grep -n bash users.txt` |
| `-c` | Print a count of matching lines, not the lines | `grep -c bash users.txt` |
| `-o` | Print only the matched text, not the whole line | `grep -o '/bin/[a-z]*' users.txt` |
| `-r` | Recurse into a directory of files | `grep -r nobody .` |
| `-E` | Extended regex — see below | `grep -E '[a-z]+:0' users.txt` |

```bash
grep -n bash users.txt
grep -c bash users.txt
```

```text
1:root:x:0:0:root:/root:/bin/bash
3:dave:x:1000:1000:Dave User:/home/dave:/bin/bash
```

```text
2
```

**Basic vs. extended regex.** By default `grep` uses *basic regular expressions* (BRE), where metacharacters like `+`, `?`, `(`, and `)` are treated as literal characters unless you escape them (`` \+ ``, `` \( \) ``). `-E` switches to *extended regular expressions* (ERE, same as `egrep`), where those characters are special without escaping. Same pattern, two very different results:

```bash
grep '[a-z]+:0' users.txt      # basic regex: '+' is a literal character, matches nothing
grep -E '[a-z]+:0' users.txt   # extended regex: '+' means "one or more"
```

```text
root:x:0:0:root:/root:/bin/bash
```

The first command produces no output at all (no line literally contains a `+` character); the second matches because `-E` lets `+` mean "one or more of the preceding character class." When in doubt, `-E` is usually the less surprising choice.

## `sed`

`sed` (stream editor) reads input line by line and applies edits without opening an editor. The classic operation is substitution: `` s/old/new/flags ``.

```bash
grep dave users.txt | sed 's/dave/buddy/'
```

```text
buddy:x:1000:1000:Dave User:/home/dave:/bin/bash
```

Without a flag, `sed` only replaces the **first** match per line. Add `g` (global) to replace every match:

```bash
echo "a:b:a:b" | sed 's/a/X/'
echo "a:b:a:b" | sed 's/a/X/g'
```

```text
X:b:a:b
X:b:X:b
```

The "old" side supports regex, just like `grep`:

```bash
grep dave users.txt | sed 's/d.ve/buddy/'
```

```text
buddy:x:1000:1000:Dave User:/home/dave:/bin/bash
```

**Addresses** restrict an operation to specific lines. Combine an address with `-n` (suppress default auto-printing) and the `p` command to print only chosen lines:

```bash
sed -n '2p' users.txt      # just line 2
sed -n '1,2p' users.txt    # lines 1 through 2
```

```text
daemon:x:1:1:daemon:/usr/sbin:/usr/sbin/nologin
```

```text
root:x:0:0:root:/root:/bin/bash
daemon:x:1:1:daemon:/usr/sbin:/usr/sbin/nologin
```

`d` deletes matching lines instead of printing them — works with a line address or a pattern. Both of these happen to produce the same result on our sample file, since the `/nologin/` line is line 2:

```bash
sed '2d' users.txt              # delete line 2
```

```text
root:x:0:0:root:/root:/bin/bash
dave:x:1000:1000:Dave User:/home/dave:/bin/bash
nobody:x:65534:65534:nobody:/var/empty:/usr/bin/false
```

```bash
sed '/nologin/d' users.txt      # delete any line matching /nologin/
```

```text
root:x:0:0:root:/root:/bin/bash
dave:x:1000:1000:Dave User:/home/dave:/bin/bash
nobody:x:65534:65534:nobody:/var/empty:/usr/bin/false
```

Chain multiple edits with repeated `-e`:

```bash
grep dave users.txt | sed -e 's/dave/buddy/' -e 's/bash/fish/'
```

```text
buddy:x:1000:1000:Dave User:/home/dave:/bin/fish
```

The `/` delimiter is just convention — pick any character `sed` doesn't otherwise need, which is handy when your pattern itself contains slashes (like a path):

```bash
grep dave users.txt | sed 's#/bin/bash#/bin/fish#'
```

```text
dave:x:1000:1000:Dave User:/home/dave:/bin/fish
```

| Piece | Meaning |
| --- | --- |
| `` s/old/new/ `` | Substitute, first match per line |
| `` s/old/new/g `` | Substitute, all matches per line |
| `-n` + `p` | Suppress auto-print; explicitly print chosen lines |
| `N d` / `` /pat/d `` | Delete line `N`, or every line matching `pat` |
| `-e '...'` (repeatable) | Run multiple edit expressions |

:::caution In-place editing: GNU vs. BSD/macOS `-i`
`-i` edits the file directly instead of printing to standard output — but the two major `sed` implementations disagree on its syntax:

```bash
# GNU sed (Linux) — suffix is optional, no space needed for none
sed -i 's/dave/buddy/' users.txt
sed -i.bak 's/dave/buddy/' users.txt   # keep a backup as users.txt.bak

# BSD/macOS sed — a backup suffix argument is REQUIRED, use '' for none
sed -i '' 's/dave/buddy/' users.txt
sed -i '.bak' 's/dave/buddy/' users.txt
```

Running the GNU form on macOS fails with a confusing parse error, because BSD `sed` tries to consume your `s/.../.../` script as the backup suffix. If you write cross-platform scripts, either detect the OS or avoid `-i` entirely and write to a new file with `sed '...' file > file.new`.
:::

## `awk`

`awk` is a full text-processing language built around one idea: for every input line, split it into fields and run a block of code. Fields are referenced as `` $1 ``, `` $2 ``, … , with `` $0 `` for the whole line and `` $NF `` for the *last* field.

```bash
echo "  Dave  is  cool  " | awk '{print $1, $2}'
```

```text
Dave is
```

By default `awk` splits on whitespace. Use `-F` to set a different field separator:

```bash
awk -F: '{print $1, $NF}' users.txt
```

```text
root /bin/bash
daemon /usr/sbin/nologin
dave /bin/bash
nobody /usr/bin/false
```

`` {print} `` (or any block) can be preceded by a **pattern** — the block only runs for lines where the pattern is true. A bare pattern with no block prints the whole matching line:

```bash
awk -F: '$1=="dave"' users.txt
```

```text
dave:x:1000:1000:Dave User:/home/dave:/bin/bash
```

Add a block to control exactly what gets printed for matching lines:

```bash
awk -F: '$1=="dave"{print $1, $3, $4}' users.txt
```

```text
dave 1000 1000
```

`NR` is the current line (record) number, handy for numbering output or skipping a header row:

```bash
awk -F: '{print NR, $1}' users.txt
```

```text
1 root
2 daemon
3 dave
4 nobody
```

`` BEGIN `` and `` END `` blocks run once, before the first line and after the last — the natural place to set up or print totals. Combined with a running variable, this makes `awk` great for quick sums:

```bash
awk -F, 'BEGIN{print "name -> age"} NR>1{sum+=$2; print $1" -> "$2} END{print "total:", sum}' data.csv
```

```text
name -> age
Alice -> 30
Bob -> 25
Charlie -> 35
Dana -> 28
total: 118
```

(`NR>1` skips the CSV header row before summing.)

| Piece | Meaning |
| --- | --- |
| `-F <sep>` | Set the field separator (default: whitespace) |
| `` $1 `` … `` $NF `` | Individual fields; `` $NF `` is always the last one |
| `` $0 `` | The whole current line |
| `NR` | Current line number |
| `` pattern{action} `` | Run `action` only on lines matching `pattern` |
| `` BEGIN{...} `` / `` END{...} `` | Run once before/after all input is processed |

## When do I use which?

| Task | Reach for |
| --- | --- |
| Grab one column out of simple delimited data | `cut` |
| Swap, delete, or squeeze individual characters | `tr` |
| Find (or count) lines matching a pattern | `grep` |
| Find-and-replace text, or trim/print specific lines | `sed` |
| Field-based math, reports, or conditional field logic | `awk` |

As a rule of thumb: reach for `cut` and `tr` for quick one-off reformatting, `grep` when the question is "which lines match?", `sed` when the question is "replace/remove this text", and `awk` once you need more than one field, a running total, or a condition — it can usually replace a whole `cat | grep | cut` pipeline on its own.

## Recap

- `cut -d<delim> -f<n>` extracts delimited **fields** (1-indexed); `-c` extracts by character position. It's not CSV-aware — quoted commas will break it.
- `tr SET1 SET2` translates individual characters (`-d` deletes, `-s` squeezes repeats). It works character-by-character, with no concept of words.
- `grep pattern file` prints matching lines; `-i` `-v` `-n` `-o` `-c` `-r` modify what's shown, `-E` switches on extended regex metacharacters (`+ ? ( ) |` unescaped).
- `sed 's/old/new/g'` substitutes text; `-n` + `p` prints chosen lines/ranges, `d` deletes them, `-e` chains multiple edits, and any character can replace `/` as the delimiter.
- `sed -i` edits files in place, but GNU and BSD/macOS `sed` disagree on syntax — BSD/macOS requires an explicit (possibly empty `''`) backup suffix argument.
- `awk '{print $1, $NF}'` works field-by-field (`-F` sets the separator); `NR` tracks line number, `` pattern{action} `` filters, and `BEGIN`/`END` blocks bracket the whole run — great for sums and reports.
