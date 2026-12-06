#include <stdio.h>

struct point {
    int x;
    int y;
};

int main(void) {
    struct point a = {1, 2};
    struct point b = a;
    struct point *p = &a;
    b.x = 9;
    p->y = 7;
    printf("%d %d\n", a.x, a.y);
    printf("%d %d\n", b.x, b.y);
    return 0;
}
