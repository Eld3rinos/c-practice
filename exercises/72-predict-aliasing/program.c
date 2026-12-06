#include <stdio.h>

int main(void) {
    int x = 1, y = 2;
    int *p = &x;
    int *q = p;
    *q = 5;
    printf("%d %d %d\n", x, *p, *q);
    p = &y;
    *p = 9;
    printf("%d %d\n", x, y);
    return 0;
}
