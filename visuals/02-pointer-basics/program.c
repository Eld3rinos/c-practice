#include <stdio.h>

int main(void) {
    int x = 5;
    int *p = &x;
    *p = 10;
    printf("x = %d\n", x);
    int y = 3;
    p = &y;
    *p += 1;
    printf("x = %d, y = %d\n", x, y);
    return 0;
}
