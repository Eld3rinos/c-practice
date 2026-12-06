Programs become interesting when they make decisions. Conditionals let your code take different paths depending on the data.

# if and else

```c run stdin="17"
#include <stdio.h>

int main(void) {
    int age;
    if (scanf("%d", &age) != 1) return 1;

    if (age >= 18) {
        printf("You can vote.\n");
    } else {
        printf("Not yet: %d more year(s).\n", 18 - age);
    }
    return 0;
}
```

The condition goes in parentheses. If it is true, the first block runs; otherwise the `else` block runs. The `else` part is optional.

# Comparison operators

| Operator | Meaning |
|---|---|
| `==` | equal to |
| `!=` | not equal to |
| `<` `>` | less than, greater than |
| `<=` `>=` | less or equal, greater or equal |

> **Warning:** `=` *assigns*, `==` *compares*. `if (x = 5)` sets `x` to 5 and is always true. GCC warns about this with `-Wall`, so read your warnings!

# True and false in C

C has no special boolean type in its oldest form: **zero means false and any other value means true**. A comparison like `a < b` produces `1` or `0`. That's why `if (n % 2)` reads as "if n is odd". (Modern C also offers `bool`, `true` and `false` from `<stdbool.h>`.)

# Combining conditions

| Operator | Meaning | Example |
|---|---|---|
| `&&` | and: both must be true | `age >= 13 && age <= 19` |
| `\|\|` | or: at least one is true | `day == 6 \|\| day == 7` |
| `!` | not | `!(x > 0)` |

`&&` and `||` are **short-circuiting**: if the left side already decides the answer, the right side is not evaluated. `if (d != 0 && n / d > 2)` is safe because the division never happens when `d` is zero.

# else if chains

To pick one of several cases, chain conditions. They are checked top to bottom and only the first match runs, so **order matters**:

```c run stdin="85"
#include <stdio.h>

int main(void) {
    int score;
    if (scanf("%d", &score) != 1) return 1;

    if (score >= 90)      printf("A\n");
    else if (score >= 80) printf("B\n");
    else if (score >= 70) printf("C\n");
    else                  printf("F\n");
    return 0;
}
```

If you checked `score >= 70` first, a score of 95 would get a C. This is exactly the trap in FizzBuzz: test "divisible by 15" before "divisible by 3".

# switch

When you compare one value against many constants, `switch` can be clearer:

```c run stdin="3"
#include <stdio.h>

int main(void) {
    int day;
    if (scanf("%d", &day) != 1) return 1;

    switch (day) {
        case 6:
        case 7:
            printf("Weekend\n");
            break;
        case 1: case 2: case 3: case 4: case 5:
            printf("Weekday\n");
            break;
        default:
            printf("Not a day\n");
    }
    return 0;
}
```

Each `case` must end with `break`, otherwise execution **falls through** into the next case. Sometimes that's intended (cases 6 and 7 share code above), but usually a missing `break` is a bug.

# The ternary operator

`condition ? a : b` is an *expression* that evaluates to `a` if the condition is true, else `b`. It's handy for small choices:

```c
printf("%s\n", n % 2 == 0 ? "even" : "odd");
int max = (a > b) ? a : b;
```

# Common mistakes

- **`=` instead of `==`** in a condition.
- **A stray semicolon:** `if (x > 0); { ... }` ends the `if` at the `;`, so the block always runs.
- **Missing braces:** without `{ }` only the *next single statement* belongs to the `if`. Indentation doesn't matter to the compiler.
- **Wrong order in else-if chains**, so a more general case catches values first.
- **Negative remainders:** in C `-3 % 2` is `-1`. Test oddness with `n % 2 != 0`, not `n % 2 == 1`.

# Key takeaways

- `if / else if / else` picks one path; the first true condition wins.
- Zero is false, everything else is true.
- `&&`, `||` and `!` combine conditions, and short-circuit.
- `switch` compares one value to constants; remember `break`.
