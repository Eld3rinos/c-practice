C is a small, fast language that sits close to the hardware. Operating systems, databases, game engines and the interpreters of languages like Python are written in it. Learning C teaches you how a computer really handles numbers, text and memory.

# From source code to a running program

C is a **compiled** language. You write *source code* in a `.c` file, a **compiler** (such as GCC) translates it into machine code, and then you run the resulting program. On this site the compiling happens on a server when you press **Run**: your program reads its *standard input* (the input box) and its *standard output* (whatever it prints) is shown back to you.

If the compiler finds a mistake it refuses to build the program and prints an **error** with a line number. It may also print **warnings**: the program still builds, but something looks suspicious. Treat warnings as bugs waiting to happen.

# Your first program

```c run
#include <stdio.h>

int main(void) {
    // This is a comment: the compiler ignores it.
    printf("Hello, World!\n");
    return 0;
}
```

Line by line:

- `#include <stdio.h>` pulls in the **st**andard **i**nput/**o**utput library, which provides `printf` and `scanf`.
- `int main(void)` is where every C program starts. `int` means it returns a whole number; `void` means it takes no arguments.
- The curly braces `{ }` group the statements that belong to `main`.
- `printf("...")` prints text. `\n` is an *escape sequence* meaning "new line".
- Every statement ends with a **semicolon** `;`.
- `return 0;` tells the operating system the program finished successfully.

# Variables and types

A **variable** is a named box that holds a value. In C every variable has a **type** that decides what it can hold, and you must declare it before using it.

```c
int age = 20;          // whole numbers
double price = 9.99;   // numbers with a fractional part
char grade = 'A';      // a single character, in single quotes
```

| Type | Holds | Example |
|---|---|---|
| `int` | whole numbers (usually up to about ±2 billion) | `42`, `-7` |
| `long long` | bigger whole numbers (about ±9×10¹⁸) | `5000000000` |
| `double` | decimal numbers | `3.14`, `-0.5` |
| `char` | one character | `'x'`, `'\n'` |

You can declare first and assign later, but **an uninitialised variable holds garbage**, so always give it a value before reading it.

# Printing with printf

`printf` takes a *format string* with **placeholders** that are filled in by the values that follow:

```c run
#include <stdio.h>

int main(void) {
    int apples = 3;
    double weight = 1.25;
    char unit = 'k';

    printf("I have %d apples.\n", apples);
    printf("They weigh %f %cg.\n", weight, unit);
    printf("Rounded: %.1f kg\n", weight);
    printf("100%% sure!\n");
    return 0;
}
```

| Placeholder | Type | Notes |
|---|---|---|
| `%d` | `int` | |
| `%lld` | `long long` | |
| `%f` | `double` | `%.2f` = two decimal places |
| `%c` | `char` | |
| `%s` | string | see the Strings lesson |
| `%%` | | a literal `%` sign |

> **Tip:** the placeholder must match the type. Printing a `double` with `%d` doesn't convert it, it prints nonsense.

# Reading input with scanf

`scanf` is the mirror image of `printf`: it reads values from standard input into variables.

```c run stdin="20 4"
#include <stdio.h>

int main(void) {
    int a, b;
    if (scanf("%d %d", &a, &b) != 2) {
        printf("Please enter two numbers.\n");
        return 1;
    }
    printf("%d + %d = %d\n", a, b, a + b);
    return 0;
}
```

Two important details:

- Put `&` in front of each variable: `scanf` needs the variable's **address** so it can write into it. (You'll understand why in the Pointers lesson.)
- `scanf` **returns how many values it read**. Checking it catches bad input instead of silently using garbage.

Use `%d` for `int`, `%lf` for `double` (note the `l`, unlike printf) and `%lld` for `long long`.

# Arithmetic

C has the usual operators `+ - * /` plus `%`, the **remainder** (modulo): `17 % 5` is `2`.

The big surprise for beginners is **integer division**: when both sides are integers, the result is an integer and the fraction is thrown away.

```c run
#include <stdio.h>

int main(void) {
    int a = 7, b = 2;
    printf("7 / 2 = %d\n", a / b);              // 3, not 3.5
    printf("7 %% 2 = %d\n", a % b);             // 1
    printf("as double: %.1f\n", (double)a / b); // 3.5
    return 0;
}
```

Writing `(double)a` is a **cast**: it converts `a` to a `double` before the division, so the result keeps its fraction.

# Common mistakes

- **Missing semicolon.** The error often points at the *next* line, so look one line up.
- **Forgetting `&` in scanf.** `scanf("%d", x)` compiles with a warning and then crashes or misbehaves.
- **Wrong placeholder.** `%d` for a `double`, or `%f` for an `int`.
- **Unexpected integer division.** `1 / 2` is `0`. Use `1.0 / 2` or a cast.
- **Exact output matters.** The tests compare your output text, so `Hello world` is not `Hello, World!`.

# Key takeaways

- Programs start in `main`; statements end with `;`.
- Every variable has a type; initialise before use.
- `printf` placeholders must match the value's type.
- `scanf` needs `&variable` and returns how many items it read.
- Integer division truncates; cast to `double` when you need a fraction.
