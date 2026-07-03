---
sidebar_position: 2
title: Arrays & IFS
description: Indexed arrays, associative arrays (bash 4+ hashmaps), and the IFS variable that controls how bash splits and joins words.
---

# Arrays & IFS

Bash has two kinds of arrays — **indexed** (numbered, like a list) and **associative** (string-keyed, like a hashmap) — plus a special variable, `IFS`, that quietly controls how both of them get split and joined.

## Indexed arrays

### Creating one

Wrapping values in parentheses tells bash to build an array instead of a plain variable:

```bash
arr=(foo bar baz)
```

You can also declare one explicitly (this is the default anyway, so it's rarely needed):

```bash
declare -a arr
```

### Reading elements

Index with square brackets — **you need the curly braces** for this to work:

```bash
echo "${arr[0]}"   # foo
echo "$arr"         # foo -- same as ${arr[0]}, the default index
```

:::caution `$arr[0]` is not the same as `${arr[0]}`
Without the braces, bash expands `$arr` first (giving you element `0`), then appends the literal text `[0]`. Always use `${arr[0]}` to index.
:::

Negative indices count from the end:

```bash
echo "${arr[-1]}"   # baz -- last element
echo "${arr[-2]}"   # bar -- second-to-last
```

You can index with a variable, and inside the brackets bash evaluates it as an arithmetic expression — so the `$` on the index variable is optional:

```bash
idx=2
echo "${arr[idx]}"    # baz
echo "${arr[$idx]}"   # baz -- identical, just more explicit
```

Indexing past the end (or a key that was never set) just expands to an empty string — no error:

```bash
echo "${arr[99]}"   # (nothing)
```

### Sparse arrays

Bash arrays don't have to be contiguous. You can assign to any index directly:

```bash
arr[45]=buddy
echo "${arr[45]}"   # buddy
```

The indices in between simply don't exist — they aren't empty strings, they're just unset.

### All elements: `@` vs `*`

Both expand to every element, but they behave very differently once you loop or quote them:

```bash
arr=(foo bar "hey there friend")

for item in "${arr[@]}"; do
  echo "item is: $item"
done
```

```text
item is: foo
item is: bar
item is: hey there friend
```

`"${arr[@]}"` (quoted, with `@`) expands to each element as its own separate word — this is what you want for looping.

:::caution Always quote, always use `@`, when looping over arrays
- `"${arr[*]}"` (quoted, with `*`) joins **all** elements into a single string, separated by the first character of `IFS` (more on that below) — good for printing a summary, wrong for looping.
- Leaving off the quotes on **either** form triggers word-splitting: `for item in ${arr[@]}` would split `"hey there friend"` into three separate loop iterations, silently corrupting your data.

The rule of thumb: `"${arr[@]}"` — quotes and `@` — any time you want to treat it like an array.
:::

### Counting elements

```bash
echo "${#arr[@]}"   # 3 -- number of elements
```

:::caution `${#arr[0]}` is a different number
That's the **string length** of element `0`, not the array's length — easy to confuse with `${#arr[@]}`.
:::

### Getting the indices in use

Handy for sparse arrays, where you can't just assume `0..length-1`:

```bash
echo "${!arr[@]}"   # 0 1 2 45
```

### Slicing

`${arr[@]:offset:length}` extracts a sub-range of elements (length is optional — omit it to go to the end):

```bash
arr=(a b c d e)
echo "${arr[@]:1:2}"   # b c
echo "${arr[@]:2}"     # c d e
```

### Appending and copying

Push new elements on with `+=`:

```bash
arr+=(qux quux)
```

To copy an array, you need both the quotes and the parentheses — a plain `new_arr=arr` only copies element `0` as a string:

```bash
new_arr=("${arr[@]}")   # a real, independent copy
```

### Inspecting an array

`declare -p` prints an array's underlying representation — useful for debugging, and technically valid to paste back into a shell:

```bash
declare -p arr
```

```text
declare -a arr=([0]="foo" [1]="bar" [2]="baz")
```

## Associative arrays

Associative arrays are bash's hashmap / dictionary type: string keys instead of numeric indices.

:::caution Requires bash 4.0+
Associative arrays need bash 4 or newer. macOS ships bash 3.2 by default (a licensing artifact, not a bug) — `brew install bash` if you need them there. Prefer **feature detection** over checking `$BASH_VERSION` yourself:

```bash
if ! declare -A _test &>/dev/null; then
  echo "associative arrays not supported on this bash" >&2
  exit 1
fi
```
:::

Declaring one requires an explicit, capital `-A` (unlike indexed arrays, this is never inferred):

```bash
declare -A map
```

### Setting and reading values

```bash
map[foo]=1
map[bar]=2
map[baz]=3

echo "${map[foo]}"   # 1
```

Keys can be quoted if you like — `map["foo"]` works identically to `map[foo]`.

Looking up a key that isn't set returns an empty string, same as indexed arrays.

### Keys vs. values

`!` is bash's indirection/keys operator — it switches an array expansion from values to keys:

```bash
echo "${map[@]}"    # 1 2 3      -- values
echo "${!map[@]}"    # foo bar baz -- keys
```

### Looping over key/value pairs

```bash
for key in "${!map[@]}"; do
  echo "$key = ${map[$key]}"
done
```

```text
foo = 1
bar = 2
baz = 3
```

:::caution The `$` on the key is required here
`${map[$key]}` looks up the value of the *variable* `key`. Leaving off the `$` — `${map[key]}` — looks up a **literal** key named `"key"`, which almost certainly isn't what you want inside a loop.
:::

## IFS — the Internal Field Separator

`IFS` is a built-in bash variable that controls how text gets split into words: unquoted variable expansion, `read`, and (as you saw above) stringifying an array with `${arr[*]}`.

**Default value:** space, tab, and newline. If `IFS` is unset entirely, bash falls back to this same default — which is why the common pattern of manually saving and restoring it (`old_ifs=$IFS; ...; IFS=$old_ifs`) is usually unnecessary; `unset IFS` gets you back to the default just as well.

### Effect on `${arr[*]}`

The `*` form joins elements using the **first character** of `IFS`:

```bash
arr=(foo bar baz)
IFS=,
echo "${arr[*]}"
```

```text
foo,bar,baz
```

### Splitting a string into an array

Set `IFS` to your delimiter and combine it with `read -a` to split a string on the fly:

```bash
IFS=',' read -ra parts <<< "a,b,c"
echo "${parts[1]}"   # b
```

### Restoring / scoping `IFS`

Changing `IFS` globally affects word-splitting for the rest of your script, which can break things elsewhere. Two ways to scope the change safely:

```bash
unset IFS   # explicit reset back to the default (space/tab/newline)
```

```bash
# or scope it to a subshell -- the change disappears once the parens close
( IFS=,; echo "${arr[*]}" )
echo "${arr[*]}"   # unaffected, back to the default separator
```

:::note Subshells
Wrapping code in `( ... )` runs it in a **subshell** — a separate copy of the current shell. Variable changes made inside are discarded once it exits. This comes up again with command and process substitution.
:::

## Recap

- Create an indexed array with `arr=(a b c)`; index with `${arr[0]}` (curly braces required); negative indices count from the end.
- `${arr[@]}` = all elements; `${#arr[@]}` = element count; `${!arr[@]}` = indices in use (useful for sparse arrays).
- Always loop with `for item in "${arr[@]}"; do` — quoted, `@` — to avoid word-splitting on elements containing spaces.
- `${arr[@]:offset:length}` slices a sub-range; `arr+=(x)` appends; `new_arr=("${arr[@]}")` makes a real copy.
- Associative arrays need `declare -A map` (capital `A`) and bash 4+; get/set with `map[key]=val` / `${map[key]}`; `${!map[@]}` gives keys, `${map[@]}` gives values.
- When indexing with a variable key, use `${map[$key]}` — the `$` matters.
- `IFS` (default: space, tab, newline) controls word-splitting for unquoted expansion, `read`, and `${arr[*]}`; scope changes with a subshell or reset with `unset IFS` instead of manual save/restore.
