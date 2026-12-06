Loops repeat code. They are how a short program can process a million numbers.

# The while loop

A `while` loop repeats its body **as long as** the condition is true. The condition is checked *before* each pass.

```c run
#include <stdio.h>

int main(void) {
    int n = 1;
    while (n <= 5) {
        printf("%d ", n);
        n++;            // same as n = n + 1
    }
    printf("\n");
    return 0;
}
```

Something inside the loop must eventually make the condition false. Forget `n++` and the loop runs forever.

# The for loop

Counting loops are so common that C has a compact form that puts the three parts in one place:

```c
for (initialise; condition; update) {
    body
}
```

```c run
#include <stdio.h>

int main(void) {
    for (int i = 0; i < 5; i++) {
        printf("i = %d\n", i);
    }
    return 0;
}
```

The idiom `for (int i = 0; i < n; i++)` runs **exactly n times** (0, 1, …, n−1). You'll use it constantly with arrays, which also count from 0.

# do-while

A `do { } while (cond);` loop checks its condition *after* the body, so the body runs **at least once**. It suits "do something, then ask whether to repeat".

# Accumulating results

A very common pattern: start a variable at a neutral value and update it each pass.

```c run stdin="5\n4 8 15 16 23"
#include <stdio.h>

int main(void) {
    int n;
    if (scanf("%d", &n) != 1) return 1;

    long long sum = 0;
    int max = 0;
    for (int i = 0; i < n; i++) {
        int x;
        if (scanf("%d", &x) != 1) return 1;
        sum += x;                       // sum = sum + x
        if (i == 0 || x > max) max = x;
    }
    printf("sum = %lld, max = %d\n", sum, max);
    return 0;
}
```

Notice that `max` starts from the *first* element (`i == 0`), not from 0. Starting at 0 gives the wrong answer when every number is negative.

> **Tip:** sums and products grow fast. An `int` overflows a little above 2 billion. `13!` already doesn't fit, so use `long long` (or `unsigned long long`) for big results.

# break and continue

- `break` leaves the loop immediately.
- `continue` skips the rest of this pass and goes to the next one.

```c run
#include <stdio.h>

int main(void) {
    for (int i = 1; i <= 20; i++) {
        if (i % 2 == 0) continue;   // skip even numbers
        if (i > 9) break;           // stop after 9
        printf("%d ", i);
    }
    printf("\n");
    return 0;
}
```

# Nested loops

A loop inside a loop runs the inner loop completely for every pass of the outer one. That's how you walk a grid:

```c run
#include <stdio.h>

int main(void) {
    for (int row = 1; row <= 4; row++) {
        for (int col = 1; col <= 4; col++) {
            printf("%4d", row * col);
        }
        printf("\n");
    }
    return 0;
}
```

`%4d` pads the number to 4 characters, so the columns line up.

# Printing lists without a trailing space

Tests often want `1 2 3` with no space at the end. Print the separator *before* every item except the first:

```c
for (int i = 0; i < n; i++) {
    if (i > 0) printf(" ");
    printf("%d", a[i]);
}
printf("\n");
```

# Common mistakes

- **Off-by-one:** `i <= n` vs `i < n`. Ask: what's the first value, what's the last, and how many passes is that?
- **Infinite loops:** the variable in the condition never changes.
- **`;` after the header:** `for (...);` has an empty body, and the block below runs once.
- **Overflow** in sums and products: use a bigger type.
- **Resetting inside the loop:** declaring `sum = 0` inside the loop body restarts it every pass.

# Key takeaways

- `while` repeats while a condition holds; `for` packs init, condition and update together.
- `for (int i = 0; i < n; i++)` runs n times.
- Accumulators start at a neutral value (0 for sums, the first element for max/min).
- `break` exits, `continue` skips to the next pass.
