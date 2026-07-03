---
sidebar_position: 3
title: File Permissions
description: Reading ls -l, understanding user/group/other and read/write/execute, and using chmod to make a script runnable.
---

# File Permissions

Every file on your system has an owner, a group, and a set of permissions controlling who can read, write, or execute it. You'll run into this immediately the first time you try to run your own script and get `Permission denied`.

## Reading `ls -l`

`ls -l` (long listing) shows metadata instead of just names — including permissions, owner, group, size, and modification time:

```bash
ls -l
```

```text
-rw-r--r--  1 dave  staff   42 Jul  3 10:15 file.txt
-rwxr-xr-x  1 dave  staff  128 Jul  3 10:20 script.sh
```

Breaking down one line:

```text
-rwxr-xr-x  1 dave  staff  128 Jul  3 10:20 script.sh
│└┬┘└┬┘└┬┘  │  │      │      │       │         │
│ │  │  │   │  │      │      │       │         └─ name
│ │  │  │   │  │      │      │       └─ modification time
│ │  │  │   │  │      │      └─ size in bytes
│ │  │  │   │  │      └─ group owner
│ │  │  │   │  └─ user owner
│ │  │  │   └─ link count
│ │  │  └─ other's permissions
│ │  └─ group's permissions
│ └─ owner's (user) permissions
└─ file type (- = regular file, d = directory, l = symlink)
```

## user / group / other, and r / w / x

Permissions are split into three sets of three, always in the same order:

| Position | Who it applies to |
| --- | --- |
| 1st triplet | **u**ser — the file's owner |
| 2nd triplet | **g**roup — the file's group |
| 3rd triplet | **o**ther — everyone else |

Within each triplet, the three letters mean:

| Letter | Meaning on a **file** | Meaning on a **directory** |
| --- | --- | --- |
| `r` | Read the file's contents | List the directory's contents (`ls`) |
| `w` | Write/modify the file's contents | Create, rename, or delete entries inside it |
| `x` | **Execute** the file as a program/script | `cd` into it / traverse through it |

A missing permission shows as `-`. So `rwxr-xr-x` means: owner can read/write/execute, group and other can read/execute but not write.

:::note Directories need `x` too
This trips people up: `x` on a directory isn't about "running" it — it's what lets you `cd` into it or access files inside it at all, even if you can `ls` it (`r`). Both bits usually travel together on directories.
:::

## The execute bit and scripts

A freshly created script has no execute bit — `ls -l` shows `-rw-r--r--`, no `x` anywhere. Running it with `./script.sh` fails:

```bash
./script.sh
```

```text
bash: ./script.sh: Permission denied
```

`bash script.sh` still works even without the execute bit, because there you're explicitly telling the `bash` program to read and run the file's contents as commands — you're not asking the kernel to execute the file directly. `./script.sh` *does* ask the kernel to execute it directly, so it needs the `x` bit set.

## `chmod` — changing permissions

`chmod` (change mode) sets a file's permissions. It accepts two styles: symbolic and octal.

### Symbolic mode

`chmod who±permission file` — add (`+`) or remove (`-`) a permission for a specific target (`u`, `g`, `o`, or `a` for all):

```bash
chmod u+x script.sh    # add execute for the owner
chmod go-w file.txt    # remove write for group and other
chmod a+r file.txt     # add read for everyone
```

```bash
chmod +x script.sh
ls -l script.sh
```

```text
-rwxr-xr-x  1 dave  staff  128 Jul  3 10:20 script.sh
```

Once it's executable:

```bash
./script.sh
```

```text
Hello, Dave
```

### Octal mode

Each `rwx` triplet is also a 3-bit number: `r=4`, `w=2`, `x=1`, added together. Three digits — owner, group, other — describe the whole file in one shot:

| Digit | Permissions | Meaning |
| --- | --- | --- |
| 7 | `rwx` | read + write + execute |
| 6 | `rw-` | read + write |
| 5 | `r-x` | read + execute |
| 4 | `r--` | read only |
| 0 | `---` | nothing |

| Octal | Symbolic | Typical use |
| --- | --- | --- |
| `755` | `rwxr-xr-x` | Scripts and programs — owner can edit, everyone can run |
| `644` | `rw-r--r--` | Regular files — owner can edit, everyone can read |
| `700` | `rwx------` | Private scripts/directories — only the owner can touch it |

```bash
chmod 755 script.sh
```

This *sets* (not adds to) the permissions to exactly `rwxr-xr-x`, regardless of what they were before.

:::tip Symbolic vs. octal
Use symbolic mode (`u+x`) when you want to change *one* thing without touching the rest. Use octal mode (`755`) when you want to set the *entire* permission set at once — it's shorter and common enough to be worth memorizing 755, 644, and 700.
:::

## `chown` and `chgrp`

`chown` changes a file's owner; `chgrp` changes its group. Both usually require elevated privileges (`sudo`) unless you already own the file.

```bash
sudo chown dave script.sh        # change the owner
sudo chown dave:staff script.sh  # change owner and group together
sudo chgrp staff script.sh       # change just the group
```

## Recap

- `ls -l` shows permissions as a 10-character string: file type, then three `rwx` triplets for user, group, and other.
- `r`, `w`, `x` mean read/write/execute on files, but on directories `r` means "can list" and `x` means "can enter/traverse."
- A script needs its **execute bit** set to run as `./script`; without it you'll get `Permission denied` (though `bash script` still works either way).
- `chmod u+x file` (symbolic) adds/removes one permission; `chmod 755 file` (octal) sets all permissions at once.
- Memorize the common octal patterns: `755` for executables, `644` for regular files, `700` for private files.
- `chown` changes the owning user, `chgrp` changes the owning group — both typically need `sudo` on files you don't already own.
