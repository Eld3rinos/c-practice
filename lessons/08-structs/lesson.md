Real data comes in bundles: a point has an x and a y, a student has a name and a score. A **struct** groups related variables of possibly *different* types into one new type.

# Defining a struct

```c
struct Point {
    int x;
    int y;
};
```

This defines a new type called `struct Point` with two **members**. Note the semicolon after the closing brace: forgetting it causes confusing errors.

# Creating and using struct variables

Members are accessed with the **dot** operator:

```c run
#include <stdio.h>

struct Point {
    int x;
    int y;
};

int main(void) {
    struct Point a;
    a.x = 3;
    a.y = 4;

    struct Point b = {1, 2};                 // in member order
    struct Point c = {.y = 10, .x = -5};     // by name (C99)

    printf("a = (%d, %d)\n", a.x, a.y);
    printf("b = (%d, %d)\n", b.x, b.y);
    printf("c = (%d, %d)\n", c.x, c.y);
    return 0;
}
```

Unlike arrays, structs can be **assigned** as a whole: `b = a;` copies every member.

# typedef: shorter names

Writing `struct Point` everywhere gets tiring. `typedef` gives a type a new name:

```c
typedef struct {
    double width;
    double height;
} Rect;

Rect r = {2.0, 3.5};      // no "struct" keyword needed
```

Both styles are common; pick one and be consistent.

# Arrays of structs

Combine structs with arrays to store a whole table of records:

```c run stdin="3\nAlice 82\nBob 95\nCarol 90"
#include <stdio.h>

struct Student {
    char name[32];
    int score;
};

int main(void) {
    struct Student s[50];
    int n;
    if (scanf("%d", &n) != 1 || n < 1 || n > 50) return 1;
    for (int i = 0; i < n; i++)
        if (scanf("%31s %d", s[i].name, &s[i].score) != 2) return 1;

    double total = 0;
    for (int i = 0; i < n; i++) total += s[i].score;
    printf("Average of %d students: %.1f\n", n, total / n);
    return 0;
}
```

`s[i].name` reads as "the name of student i". Note that `s[i].name` needs no `&` in scanf (it's an array), while `&s[i].score` does.

# Structs and functions

Structs are passed **by value**, just like ints: the function gets a copy. That's fine for reading small structs:

```c
int area(struct Rect r) {
    return r.width * r.height;
}
```

To **modify** a struct, or to avoid copying a big one, pass a pointer. Then use the **arrow** operator: `p->x` is shorthand for `(*p).x`.

```c run
#include <stdio.h>

struct Point { int x, y; };

void move(struct Point *p, int dx, int dy) {
    p->x += dx;          // same as (*p).x += dx
    p->y += dy;
}

double dist2(const struct Point *a, const struct Point *b) {
    int dx = a->x - b->x, dy = a->y - b->y;
    return dx * dx + dy * dy;
}

int main(void) {
    struct Point p = {0, 0}, q = {3, 4};
    move(&p, 1, 1);
    printf("p = (%d, %d)\n", p.x, p.y);
    printf("squared distance to q = %.0f\n", dist2(&p, &q));
    return 0;
}
```

> **Rule of thumb:** use `.` when you have the struct itself, `->` when you have a pointer to it.

See what actually gets passed when you call a function with `&pt`:

```viz struct-pointer
```

# Structs inside structs

Members can be structs too, which lets you model richer data:

```c
struct Point { int x, y; };
struct Line  { struct Point from, to; };

struct Line l = { {0, 0}, {3, 4} };
printf("%d\n", l.to.x);    // 3
```

# Common mistakes

- **Missing `;` after the struct definition.**
- **Using `.` on a pointer** (`p.x`) or `->` on a struct (`s->x`). The compiler error mentions "request for member".
- **Expecting a function to change a struct passed by value.** Pass a pointer.
- **Comparing structs with `==`:** not allowed. Compare member by member.
- **Too-small char arrays** inside structs for names.

# Key takeaways

- A struct bundles related members into a new type; access them with `.`.
- Structs can be initialised with `{...}`, assigned with `=`, and stored in arrays.
- `typedef` creates a shorter type name.
- Pass a pointer to modify a struct, and use `->` to reach members through it.
