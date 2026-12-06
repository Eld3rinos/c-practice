C has no special string type. A **string** is simply an array of `char` that ends with a special *null character* `'\0'` (a byte with value 0). Every string function relies on that terminator to know where the text stops.

# What a string looks like in memory

```c
char word[] = "cat";
```

This creates an array of **4** chars: `'c'`, `'a'`, `'t'`, `'\0'`. The terminator is added automatically for string literals, but you must always leave room for it: a 10-character name needs `char name[11]`.

> **Note:** double quotes make a string (`"a"` is two bytes: `'a'` and `'\0'`); single quotes make a single `char` (`'a'`).

# Characters are small numbers

A `char` stores a number, and each character has a code (ASCII): `'A'` is 65, `'a'` is 97, `'0'` is 48. Letters and digits are consecutive, which allows neat tricks:

```c run
#include <stdio.h>

int main(void) {
    char c = 'a';
    printf("%c %d\n", c, c);          // a 97
    printf("%c\n", c + 1);            // b
    printf("%d\n", '7' - '0');        // 7: digit character to number
    printf("%c\n", 'q' - 'a' + 'A');  // Q: lowercase to uppercase
    return 0;
}
```

The `<ctype.h>` library has ready-made helpers: `isalpha`, `isdigit`, `isspace`, `isupper`, `tolower`, `toupper`…

# Printing and reading strings

`printf` uses `%s` and prints characters until it finds `'\0'`.

For input you have two main options:

- `scanf("%99s", buf)` reads **one word** (it stops at whitespace). The `99` limits how many characters are stored, so a long word can't overflow a 100-byte buffer. No `&` is needed: an array name already is an address.
- `fgets(buf, sizeof buf, stdin)` reads a **whole line**, spaces included. It keeps the newline `'\n'` at the end if there was room, which you usually remove.

```c run stdin="Ada Lovelace"
#include <stdio.h>
#include <string.h>

int main(void) {
    char line[100];
    if (!fgets(line, sizeof line, stdin)) return 1;
    line[strcspn(line, "\n")] = '\0';   // cut off the newline, if any

    printf("Hello, %s!\n", line);
    printf("That's %zu characters.\n", strlen(line));
    return 0;
}
```

`strcspn(line, "\n")` returns the position of the first newline (or the end of the string), so writing `'\0'` there removes it.

# Walking through a string

Because of the terminator, the standard loop runs until it hits `'\0'`, with no length needed:

```c run stdin="Hello World"
#include <stdio.h>
#include <ctype.h>

int main(void) {
    char s[100];
    if (!fgets(s, sizeof s, stdin)) return 1;

    int upper = 0;
    for (int i = 0; s[i] != '\0'; i++) {
        if (isupper((unsigned char)s[i])) upper++;
        s[i] = (char)toupper((unsigned char)s[i]);
    }
    printf("%d uppercase letters\n%s", upper, s);
    return 0;
}
```

(The `(unsigned char)` cast keeps the `ctype.h` functions safe for all character values.)

# The string.h toolbox

| Function | What it does |
|---|---|
| `strlen(s)` | number of characters before `'\0'` |
| `strcpy(dst, src)` | copy `src` into `dst` (dst must be big enough!) |
| `strcat(dst, src)` | append `src` to the end of `dst` |
| `strcmp(a, b)` | compare: 0 if equal, negative if a < b, positive if a > b |
| `strchr(s, c)` | pointer to the first `c` in `s`, or `NULL` |

# Comparing strings: never with ==

`a == b` compares the *addresses* of two arrays, not their contents, so two identical words still compare unequal:

```c
char a[] = "apple", b[] = "apple";
if (a == b) { ... }      // WRONG: compares addresses, never true here
```

GCC even warns about this ("comparison between two arrays"). Use `strcmp`, which compares character by character and returns 0 when the strings match:

```c run stdin="banana"
#include <stdio.h>
#include <string.h>

int main(void) {
    char word[50];
    if (scanf("%49s", word) != 1) return 1;

    int c = strcmp(word, "cherry");
    if (c == 0)     printf("%s is cherry\n", word);
    else if (c < 0) printf("%s comes before cherry\n", word);
    else            printf("%s comes after cherry\n", word);
    return 0;
}
```

# Common mistakes

- **No room for `'\0'`:** `char s[5] = "hello";` has no space for the terminator.
- **Buffer overflow:** reading with plain `%s` or copying with `strcpy` into a too-small array.
- **Comparing with `==`** instead of `strcmp`.
- **Forgetting that `fgets` keeps the newline**, which then shows up in your output or comparisons.
- **Confusing `'a'` and `"a"`.**

# Key takeaways

- A string is a `char` array ending in `'\0'`; size it for the text *plus one*.
- `%s` prints; `scanf("%99s")` reads a word, `fgets` reads a line (keeping `'\n'`).
- Loop with `s[i] != '\0'`; characters are numbers, and `ctype.h` helps.
- Use `string.h` functions, and `strcmp` to compare.
