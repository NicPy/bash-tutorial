---
sidebar_position: 1
slug: /intro
title: Start Here
description: How to use this Bash cheat-code guide, and the fastest path from beginner to confident scripter.
---

# Bash, as a cheat code

This is a distilled, restructured version of Dave Eddy's [**Complete Bash Scripting Course**](https://www.youtube.com/watch?v=Sx9zG7wa4FA) (~7 hours of video). Every important idea from the course is here, chopped into short lessons you can read in a couple of minutes and look up in a couple of seconds.

It is built to be two things at once:

- **A learning path** — start at the top and work down. Each part builds on the last.
- **A reference** — already know the basics? Use the sidebar or the [Cheat Sheet](/learn/reference/cheatsheet) to jump straight to `sed`, associative arrays, parameter expansion, or whatever you forgot this week.

## What is Bash?

**Bash** (the *Bourne Again SHell*) is the program that reads the commands you type into a terminal and runs them. It is also a full programming language: the same commands you type interactively can be saved into a file — a **script** — and replayed, looped, and automated.

Learn Bash and you can:

- glue together the hundreds of small programs already on your machine (`grep`, `sort`, `curl`, `git`, …),
- automate anything you do more than twice,
- and stop being afraid of the terminal.

## How to read this guide

| If you want to… | Do this |
| --- | --- |
| Learn from zero | Start with [Terminal & Files](/learn/terminal-and-files/terminal-basics) and go in order |
| Look something up | Use the sidebar search, or the [Cheat Sheet](/learn/reference/cheatsheet) |
| Write *safe* scripts | Read [Safe Bash / Best Practices](/learn/reference/best-practices) early and often |

Throughout, you'll see blocks like this — the command is on top, the output below:

```bash
echo "Hello, $USER"
```

```text
Hello, sam
```

Copy them, run them, break them. That's the whole point.

## A five-line taste

```bash
#!/usr/bin/env bash
name="world"                 # a variable
for i in 1 2 3; do           # a loop
  echo "hello $name ($i)"    # string interpolation
done
```

```text
hello world (1)
hello world (2)
hello world (3)
```

If that looks readable already, good — by the end of Part 3 you'll be writing it without thinking.

## Two things before you start

1. **You need a Bash shell.** macOS and Linux already have one (`bash --version` to check). On Windows, use **WSL** (Windows Subsystem for Linux) or Git Bash. macOS defaults to an *older* Bash 3.2 — several lessons here use Bash 4+ features (associative arrays, `mapfile`, `${var,,}`); install a newer Bash with `brew install bash` if you want them all.
2. **Install [ShellCheck](https://www.shellcheck.net/).** It's a linter that catches the most common Bash bugs automatically. `brew install shellcheck` or `apt install shellcheck`. You'll thank yourself.

Ready? [Open Part 1 → Terminal & Files](/learn/terminal-and-files/terminal-basics)

:::note Credit
All the underlying material comes from **Dave Eddy's** *Complete Bash Scripting Course* ([YouTube](https://www.youtube.com/watch?v=Sx9zG7wa4FA) · [course.ysap.sh](https://course.ysap.sh/)). This site is an independent study guide / re-organization of that course, with a couple of added chapters noted where they appear.
:::
