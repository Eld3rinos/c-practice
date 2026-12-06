Pointers have a scary reputation, but the idea is simple: **a pointer is a variable that holds a memory address**. Once that clicks, much of C (scanf's `&`, arrays in functions, strings, dynamic memory) suddenly makes sense.

# Addresses

Every variable lives somewhere in memory, and that place has a numeric **address**. The `&` operator gives you a variable's address:

```c run
#include <stdio.h>

int main(void) {
    int x = 42;
    printf("value:   %d\n", x);
    printf("address: %p\n", (void *)&x);   // some large hex number
    return 0;
}
```

# Declaring and using a pointer

```c
int x = 42;
int *p = &x;     // p is a "pointer to int", holding the address of x
```

Read `int *p` as "`p` points to an `int`". Now `*p` (the **dereference** operator) means "the thing `p` points at":

```c run
#include <stdio.h>

int main(void) {
    int x = 42;
    int *p = &x;

    printf("x = %d, *p = %d\n", x, *p);   // both 42
    *p = 7;                               // writes into x!
    printf("x = %d\n", x);                // 7
    return 0;
}
```

| Expression | Meaning |
|---|---|
| `&x` | address of `x` |
| `p` | the address stored in `p` |
| `*p` | the value at that address |

> **Tip:** the `*` means two different things. In a *declaration* (`int *p`) it says "p is a pointer". In an *expression* (`*p = 7`) it means "go to the address in p".

Step through a pointer's life and watch the arrow. Press **Step ▶** (or use the arrow keys):

```viz pointer-basics
```

# Why pointers? Letting functions change things

In the Functions lesson you saw that arguments are copies. If you pass an *address* instead, the function can reach back and modify the original. This is the classic swap:

```c run
#include <stdio.h>

void swap(int *a, int *b) {
    int tmp = *a;
    *a = *b;
    *b = tmp;
}

int main(void) {
    int x = 1, y = 2;
    swap(&x, &y);
    printf("x = %d, y = %d\n", x, y);   // x = 2, y = 1
    return 0;
}
```

Now `scanf("%d", &n)` makes sense: you hand `scanf` the address of `n` so it can store the number there.

Here is the swap, step by step. Notice that `a` and `b` live in swap's frame but point into main's:

```viz swap
```

# Returning several values

A function can only `return` one value, but it can fill in as many **output parameters** as it likes:

```c run
#include <stdio.h>

void divide(int a, int b, int *quotient, int *remainder) {
    *quotient = a / b;
    *remainder = a % b;
}

int main(void) {
    int q, r;
    divide(17, 5, &q, &r);
    printf("17 = 5 * %d + %d\n", q, r);
    return 0;
}
```

# Pointers and arrays

An array's name, used in an expression, turns into a pointer to its first element. Adding to a pointer moves it by whole **elements**, not bytes:

```c run
#include <stdio.h>

int main(void) {
    int a[4] = {10, 20, 30, 40};
    int *p = a;                    // same as &a[0]

    printf("%d %d\n", *p, *(p + 2));   // 10 30
    printf("%d\n", p[3]);              // 40: p[i] means *(p + i)

    for (int *q = a; q < a + 4; q++)   // walk with a pointer
        printf("%d ", *q);
    printf("\n");
    return 0;
}
```

In fact `a[i]` is defined as `*(a + i)`. That's why functions that take `int arr[]` are really receiving an `int *`.

Pointer arithmetic is easiest to understand by watching the addresses change:

```viz array-walk
```

The same idea with a string: walk to the `'\0'` and subtract.

```viz string-walk
```

# const and NULL

- `const int *p` means "I won't modify what `p` points to". Use it for read-only parameters, like `const char *s` in a string-length function.
- `NULL` is a special pointer value meaning "points nowhere". Functions return it to signal "not found" or "failed" (`strchr`, `malloc`). **Never dereference `NULL`**: check first.

```c
int *p = NULL;
if (p != NULL) {
    printf("%d\n", *p);
}
```

# Common mistakes

- **Uninitialised pointers:** `int *p; *p = 5;` writes to a random address. Initialise to a real address or `NULL`.
- **Dereferencing NULL:** an instant crash (segmentation fault).
- **Mixing up `p` and `*p`:** `p = 5` changes where it points; `*p = 5` changes the value there.
- **Returning the address of a local variable:** it's destroyed when the function returns, so the pointer dangles.
- **Forgetting `&`** when a function expects a pointer: `swap(x, y)` instead of `swap(&x, &y)`.

# Key takeaways

- A pointer stores an address; `&x` takes an address, `*p` follows one.
- Passing pointers lets functions modify the caller's variables and "return" several values.
- Arrays decay to pointers to their first element; `a[i]` is `*(a + i)`.
- Initialise pointers, check for `NULL`, and use `const` for read-only access.
