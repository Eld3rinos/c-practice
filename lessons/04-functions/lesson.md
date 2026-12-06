A function is a named, reusable piece of code. Functions let you break a big problem into small pieces you can understand, test and reuse. You have been *calling* functions (`printf`, `scanf`) all along; now you'll write your own.

# Defining and calling a function

```c run
#include <stdio.h>

int square(int x) {
    return x * x;
}

int main(void) {
    printf("%d\n", square(4));
    printf("%d\n", square(3) + square(2));
    return 0;
}
```

A definition has four parts:

- the **return type** (`int`): what kind of value the function gives back,
- the **name** (`square`),
- the **parameters** in parentheses (`int x`): the inputs, each with a type,
- the **body** in braces, which uses `return` to hand back a value.

`return` also *ends* the function immediately, which is useful for early exits.

# Functions that return nothing

If a function just does something (like printing) and has nothing to give back, its return type is `void`:

```c
void print_line(int width) {
    for (int i = 0; i < width; i++) printf("-");
    printf("\n");
}
```

# Declare before you use

The compiler reads your file top to bottom. If `main` calls a function defined *below* it, you need a **prototype** (a declaration) first:

```c run
#include <stdio.h>

int is_even(int n);          // prototype: "this function exists"

int main(void) {
    for (int i = 1; i <= 4; i++)
        printf("%d is %s\n", i, is_even(i) ? "even" : "odd");
    return 0;
}

int is_even(int n) {         // definition
    return n % 2 == 0;
}
```

Alternatively, define helper functions above `main`, as the exercises do.

# Arguments are copied

C passes arguments **by value**: the function receives a *copy*. Changing a parameter inside the function doesn't affect the caller's variable.

```c run
#include <stdio.h>

void try_to_change(int x) {
    x = 100;
    printf("inside:  x = %d\n", x);
}

int main(void) {
    int x = 5;
    try_to_change(x);
    printf("outside: x = %d\n", x);   // still 5
    return 0;
}
```

To let a function modify the caller's variable you pass its *address*. That's what pointers are for, and why `scanf` needs `&`.

Step through it and watch the two separate `n` variables in memory:

```viz pass-by-value
```

# Scope: where variables live

Variables declared inside a function (or inside any `{ }` block) are **local**: they exist only while that block runs, and other functions can't see them. Two functions can each have their own `i` without interfering. That isolation is a feature: you can understand a function by reading just that function.

# Recursion

A function may call **itself**. Every recursive function needs:

1. a **base case** that answers directly, and
2. a **recursive case** that makes the problem smaller and calls itself.

```c run
#include <stdio.h>

unsigned long long factorial(int n) {
    if (n <= 1) return 1;            // base case
    return n * factorial(n - 1);     // smaller problem
}

int main(void) {
    for (int i = 0; i <= 10; i += 5)
        printf("%d! = %llu\n", i, factorial(i));
    return 0;
}
```

Without a base case the calls never stop, and the program crashes with a *stack overflow*.

# Designing good functions

- **One job per function.** `is_prime` should decide primality, not also print the result.
- **Clear names.** `count_vowels(line)` explains itself; `f(s)` doesn't.
- **Return results rather than printing them.** The caller can then print, compare or reuse them. This is exactly how the exercise tests work: `main` prints what your function returns.

# Common mistakes

- **Forgetting `return`** in a non-void function: the caller gets garbage. `-Wall` warns about it.
- **Calling before declaring** without a prototype.
- **Expecting a parameter change to reach the caller.** It's a copy.
- **Missing or unreachable base case** in recursion.
- **Wrong argument order or count:** `gcd(b, a)` vs `gcd(a, b)` may matter.

# Key takeaways

- A function has a return type, name, parameters and a body; `return` gives back a value.
- Use `void` when nothing is returned.
- Declare (prototype) or define a function before calling it.
- Arguments are copies; locals are private to their function.
- Recursion needs a base case and a step toward it.
