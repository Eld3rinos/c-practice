So far every array had a size fixed when you wrote the program. Often you only learn how much data there is while the program runs. **Dynamic memory** lets you ask for exactly as much memory as you need, at run time.

# Stack and heap

- **Local variables** live on the *stack*. They are created when a function starts and destroyed automatically when it returns. The stack is fast but limited in size, and sizes must usually be known in advance.
- The *heap* is a large pool you manage yourself: you **request** memory with `malloc` and **give it back** with `free`. It stays valid until you free it, even after the function that allocated it returns.

# malloc and free

`malloc(bytes)` (from `<stdlib.h>`) returns a pointer to a fresh block of memory, or `NULL` if it can't. Combine it with `sizeof` to compute the bytes:

```c run stdin="5\n10 20 30 40 50"
#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int n;
    if (scanf("%d", &n) != 1 || n <= 0) return 1;

    int *a = malloc(n * sizeof *a);     // room for n ints
    if (a == NULL) {
        printf("Out of memory\n");
        return 1;
    }

    for (int i = 0; i < n; i++)
        if (scanf("%d", &a[i]) != 1) { free(a); return 1; }

    long long sum = 0;
    for (int i = 0; i < n; i++) sum += a[i];
    printf("sum of %d numbers = %lld\n", n, sum);

    free(a);                            // give the memory back
    return 0;
}
```

Things to notice:

- `n * sizeof *a` means "n times the size of what `a` points to". It stays correct even if you later change the type of `a`.
- The result is used **exactly like an array**: `a[i]`.
- **Always check for `NULL`.**
- **Every `malloc` needs exactly one `free`.**

Watch the heap: allocate, use, free, and what a dangling pointer looks like:

```viz malloc-free
```

# calloc and realloc

- `calloc(n, size)` allocates like malloc but also **sets every byte to zero**.
- `realloc(p, new_bytes)` **resizes** a block, keeping its contents (it may move it to a new address).

`realloc` lets you build an array that grows as data arrives. Doubling the capacity each time keeps it efficient:

```c run stdin="3 1 4 1 5 9 2 6 5 3 5 8 9 7 9"
#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int capacity = 4, count = 0;
    int *a = malloc(capacity * sizeof *a);
    if (!a) return 1;

    int x;
    while (scanf("%d", &x) == 1) {          // read until input runs out
        if (count == capacity) {
            capacity *= 2;
            int *bigger = realloc(a, capacity * sizeof *a);
            if (!bigger) { free(a); return 1; }
            a = bigger;
        }
        a[count++] = x;
    }

    printf("read %d numbers (capacity %d), last = %d\n", count, capacity, a[count - 1]);
    free(a);
    return 0;
}
```

Assign `realloc`'s result to a *temporary* first: if it fails it returns `NULL` but the old block is still allocated, and writing `a = realloc(a, ...)` would lose your only pointer to it.

Why `realloc`'s result must be stored, step by step:

```viz realloc-grow
```

# Returning memory from a function

Because heap memory outlives the function, a function can create something and hand it back. The **caller** becomes responsible for freeing it:

```c run
#include <stdio.h>
#include <stdlib.h>

int *make_range(int n) {
    int *r = malloc(n * sizeof *r);
    if (!r) return NULL;
    for (int i = 0; i < n; i++) r[i] = i * i;
    return r;                      // fine: heap memory survives
}

int main(void) {
    int *sq = make_range(6);
    if (!sq) return 1;
    for (int i = 0; i < 6; i++) printf("%d ", sq[i]);
    printf("\n");
    free(sq);                      // caller frees
    return 0;
}
```

Compare that with returning the address of a *local* array, which is destroyed on return and would leave a dangling pointer.

# The classic memory bugs

| Bug | What happens |
|---|---|
| **Memory leak**: never calling `free` | memory is wasted until the program exits; long-running programs slowly eat RAM |
| **Use after free**: using a pointer after `free` | reads garbage or corrupts memory |
| **Double free**: freeing the same block twice | crashes or corrupts the heap |
| **Buffer overflow**: writing past the allocated size | corrupts other data |
| **Not checking `NULL`** | crash when memory runs out |

A good habit: after `free(p);` write `p = NULL;`. Then a later accidental use crashes immediately instead of silently corrupting data, and `free(NULL)` is a harmless no-op.

> **Tip:** on your own machine, compile with `gcc -g -fsanitize=address` or run the program under `valgrind`. Both tools detect leaks, overflows and use-after-free bugs.

# Key takeaways

- `malloc` gives you heap memory at run time; `free` returns it.
- Size allocations with `n * sizeof *p`, and check the result for `NULL`.
- `calloc` zero-fills; `realloc` resizes (use a temporary pointer).
- Heap memory outlives functions; whoever owns it must free it exactly once.
