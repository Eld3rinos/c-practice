An **array** stores many values of the same type, one after another in memory, under a single name. Instead of `score1`, `score2`, `score3`… you write `score[0]`, `score[1]`, `score[2]`, and you can loop over them.

# Declaring and indexing

```c run
#include <stdio.h>

int main(void) {
    int primes[5] = {2, 3, 5, 7, 11};

    printf("first: %d\n", primes[0]);
    printf("last:  %d\n", primes[4]);

    primes[1] = 99;                       // change an element
    for (int i = 0; i < 5; i++)
        printf("%d ", primes[i]);
    printf("\n");
    return 0;
}
```

- The size goes in brackets when you declare: `int primes[5]`.
- **Indices start at 0.** An array of 5 elements has indices 0 to 4.
- `int a[5] = {0};` sets every element to zero. Without an initialiser, a local array contains garbage.

# Arrays and loops belong together

The `for (int i = 0; i < n; i++)` loop visits each index exactly once, so it's the natural way to read, process and print arrays:

```c run stdin="6\n3 1 4 1 5 9"
#include <stdio.h>

int main(void) {
    int n, a[100];
    if (scanf("%d", &n) != 1 || n < 1 || n > 100) return 1;
    for (int i = 0; i < n; i++)
        if (scanf("%d", &a[i]) != 1) return 1;

    // print in reverse
    for (int i = n - 1; i >= 0; i--)
        printf("%d%s", a[i], i > 0 ? " " : "\n");
    return 0;
}
```

When you don't know the input size in advance, declare an array big enough for the maximum the problem allows (here 100) and only use the first `n` elements.

# Out of bounds: C won't stop you

C does **not** check indices. Reading `a[5]` in a 5-element array, or `a[-1]`, reads whatever memory happens to be there; writing there can corrupt other variables or crash. This is *undefined behaviour*: the program might even appear to work, until it doesn't. Always make sure `0 <= i < size`.

# How many elements?

`sizeof` gives a size in bytes. For an array declared in the *same* function, `sizeof a / sizeof a[0]` is its element count:

```c
int a[] = {4, 8, 15, 16, 23, 42};      // size inferred: 6
int count = sizeof a / sizeof a[0];    // 6
```

# Passing arrays to functions

When you pass an array to a function, C passes the **address of its first element**, not a copy. Two consequences:

1. The function **can modify** the caller's array (that's how an in-place sort works).
2. The function **doesn't know the length**, so you pass it separately.

```c run
#include <stdio.h>

void double_all(int arr[], int n) {
    for (int i = 0; i < n; i++)
        arr[i] *= 2;
}

int sum(const int arr[], int n) {      // const: promises not to modify
    int s = 0;
    for (int i = 0; i < n; i++) s += arr[i];
    return s;
}

int main(void) {
    int a[4] = {1, 2, 3, 4};
    double_all(a, 4);
    printf("sum after doubling: %d\n", sum(a, 4));   // 20
    return 0;
}
```

Inside a function, `sizeof arr` gives the size of a *pointer*, not the array. Another reason to pass `n`.

# Swapping elements

Many algorithms (reversing, sorting) swap two elements. You need a temporary variable, because the first assignment overwrites a value:

```c
int tmp = a[i];
a[i] = a[j];
a[j] = tmp;
```

# Two-dimensional arrays

A 2D array is an array of rows: `int m[3][4]` has 3 rows of 4 columns, and `m[r][c]` is the element in row `r`, column `c`. Walk it with nested loops:

```c run
#include <stdio.h>

int main(void) {
    int m[2][3] = { {1, 2, 3},
                    {4, 5, 6} };
    for (int r = 0; r < 2; r++) {
        for (int c = 0; c < 3; c++)
            printf("%d ", m[r][c]);
        printf("\n");
    }
    return 0;
}
```

# Common mistakes

- **Off-by-one at the end:** `i <= n` reads one element past the end.
- **Using the array length inside a function via `sizeof`:** pass `n` instead.
- **Uninitialised arrays:** start with `= {0}` when you need zeros.
- **Forgetting the temporary variable** when swapping.
- **Comparing arrays with `==`:** that compares addresses. Compare element by element.

# Key takeaways

- Arrays hold a fixed number of same-typed values; indices run from 0 to size−1.
- C doesn't check bounds: that's your job.
- Functions receive the array's address: they can modify it and need the length passed in.
- 2D arrays are rows of columns, `m[row][col]`, walked with nested loops.
