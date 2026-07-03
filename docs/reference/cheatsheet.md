---
sidebar_position: 2
title: The Cheat Sheet
description: One page. Every syntax you'll forget — navigation, variables, expansions, conditionals, loops, arrays, text tools, and more. Bookmark it.
---

# The Bash Cheat Sheet

One page for when you know *what* you want but forgot the *syntax*. Grouped the same way as the lessons, so you can jump from here into the detail. `Ctrl-F` is your friend.

## Navigation & files

```bash
pwd                     # where am I
cd /path   cd ~   cd -  # go there / home / previous dir
ls -lah                 # long, all (incl. hidden), human sizes
mkdir -p a/b/c          # make nested dirs
touch file              # create empty / update timestamp
cp -r src dst           # copy (recursive for dirs)
mv old new              # move / rename
rm -r dir   rm -i f     # remove (recursive) / ask first
cat f   less f          # dump / page a file
head -n5 f   tail -f f  # first 5 lines / follow appends
```

## Variables

```bash
name="sam"              # NO spaces around =
echo "$name"            # use with $ (quote it!)
echo "${name}_x"        # braces to delimit
export PATH="$PATH:/x"  # put in environment
readonly PI=3.14        # constant
unset name              # delete
```

| Special | Meaning |
| --- | --- |
| `$0` | script name |
| `$1 … $9`, `${10}` | positional args |
| `"$@"` | all args (each quoted) |
| `$#` | number of args |
| `$?` | exit status of last command |
| `$$` | current PID |
| `$!` | PID of last background job |

## Quoting

```bash
'literal $no $expansion'      # single: nothing expands
"double $expansion works"     # double: $var, $(cmd), \ expand
echo "$var"                   # ALWAYS quote your variables
```

## Conditionals

```bash
if [[ $x == "yes" ]]; then
  echo yes
elif [[ -z $x ]]; then
  echo empty
else
  echo no
fi

(( n > 10 )) && echo big      # arithmetic test
[[ -f file ]] || echo missing # file test
```

| Test (`[[ ]]`) | True when |
| --- | --- |
| `-z s` / `-n s` | string empty / non-empty |
| `a == b` / `a != b` | string equal / not (globs allowed) |
| `a =~ re` | matches regex |
| `-e f` `-f f` `-d f` | exists / is file / is dir |
| `-r -w -x f` | readable / writable / executable |
| `a -eq -ne -lt -le -gt -ge b` | numeric compare |

## Loops

```bash
for f in *.txt; do echo "$f"; done
for i in {1..5}; do echo "$i"; done
for ((i=0; i<5; i++)); do echo "$i"; done
while read -r line; do echo "$line"; done < file
until (( done )); do work; done
# break / continue to exit / skip
```

## Functions

```bash
greet() {
  local who=$1           # local var
  printf 'hi %s\n' "$who"
  return 0               # exit STATUS (0-255)
}
greet "world"
out=$(greet "world")     # capture OUTPUT
```

## Arrays

```bash
arr=(a b c)              # indexed
echo "${arr[0]}"         # element
echo "${arr[@]}"         # all
echo "${#arr[@]}"        # length
echo "${!arr[@]}"        # indices
arr+=(d)                 # append

declare -A m             # associative (bash 4+)
m[color]=red
echo "${m[color]}"
for k in "${!m[@]}"; do echo "$k=${m[$k]}"; done
```

## Parameter expansion

| Syntax | Result |
| --- | --- |
| `${v:-def}` | value, or `def` if unset/empty |
| `${v:=def}` | assign `def` if unset/empty |
| `${v:?msg}` | error with `msg` if unset |
| `${#v}` | length |
| `${v:2:3}` | substring from index 2, length 3 |
| `${v#pat}` / `${v##pat}` | strip shortest / longest prefix |
| `${v%pat}` / `${v%%pat}` | strip shortest / longest suffix |
| `${v/a/b}` / `${v//a/b}` | replace first / all |
| `${v^^}` / `${v,,}` | upper / lower case |

## Command / arithmetic / process substitution

```bash
today=$(date +%F)              # command substitution
count=$(( 2 + 3 * 4 ))         # arithmetic
(( i++ ))                      # arithmetic, no output
diff <(sort a) <(sort b)       # process substitution
while read -r l; do :; done < <(cmd)   # feed loop, keep vars
```

## Redirection & pipes

```bash
cmd > out.txt        # stdout to file (overwrite)
cmd >> out.txt       # append
cmd 2> err.txt       # stderr to file
cmd > out 2>&1       # both to same file
cmd &> all.txt       # both (bash shorthand)
cmd < in.txt         # stdin from file
a | b | c            # pipe stdout -> stdin
cmd 2>/dev/null      # discard errors
cmd | tee file       # to screen AND file
a | b; echo "${PIPESTATUS[@]}"   # exit status of EACH pipe stage
cat <<EOF            # here-doc
text $var
EOF
cmd <<< "here string"
```

## Expansions & globbing

```bash
*.txt        # any chars      ?      # one char
[abc]        # one of a/b/c   [a-z]  # range   [!abc] # not
{a,b,c}      # list -> a b c
{1..10}      # range          {0..20..2} # step
{01..10}     # zero-padded
file.{txt,bak}          # file.txt file.bak
mkdir -p proj/{src,test,docs}
shopt -s globstar; ls **/*.js   # recursive
shopt -s nullglob               # unmatched glob -> nothing
```

## Text toolkit

```bash
grep -i -n "pat" file       # search (ignore case, line #s)
grep -rE "a|b" dir/         # recursive, extended regex
cut -d, -f2 file            # 2nd CSV field
tr 'a-z' 'A-Z' < file       # translate; tr -d / tr -s
sort | uniq -c | sort -rn   # count & rank
sed 's/old/new/g' file      # substitute all
sed -n '2,5p' file          # print lines 2-5
awk -F, '{print $1, $NF}'   # first & last field
awk '{s+=$1} END{print s}'  # sum column 1
find . -name '*.log' -type f -mtime -7
find . -name '*.tmp' -delete
find . -print0 | xargs -0 grep pat
```

## printf & dates

```bash
printf '%s is %d\n' "$name" "$age"
printf '%-10s|%05.2f\n' "hi" 3.1     # width/pad/precision
printf -v ts '%(%Y-%m-%d)T' -1       # into a variable
date +%Y-%m-%dT%H:%M:%S
date +%s                             # epoch seconds
```

## Regex match

```bash
if [[ $s =~ ^([0-9]+)-([0-9]+)$ ]]; then
  echo "${BASH_REMATCH[1]} and ${BASH_REMATCH[2]}"
fi   # NB: don't quote the regex
```

## Signals & traps

```bash
trap 'rm -f "$tmp"' EXIT      # cleanup on any exit
trap 'echo interrupted; exit 1' INT TERM
kill -TERM "$pid"
```

## Safety header

```bash
#!/usr/bin/env bash
set -euo pipefail            # exit on error/unset/pipe-fail
IFS=$'\n\t'
```

## Prompt (PS1) escapes

| Code | Shows |
| --- | --- |
| `\u` `\h` | user, host |
| `\w` `\W` | full path, basename |
| `\$` | `#` if root else `$` |
| `\t` | time |

## Readline (command-line editing)

| Key | Action |
| --- | --- |
| `Ctrl-a` / `Ctrl-e` | start / end of line |
| `Ctrl-u` / `Ctrl-k` | cut to start / end |
| `Ctrl-w` | delete previous word |
| `Ctrl-r` | reverse history search |
| `Ctrl-l` | clear screen |
| `Alt-b` / `Alt-f` | back / forward one word |

## Debugging

```bash
bash -x script.sh     # trace every command
set -x; ...; set +x   # trace a region
shellcheck script.sh  # lint for bugs
```
