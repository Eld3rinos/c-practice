#include <stdio.h>

int main(void) {
    int a[] = {10, 20, 30, 40};
    int *p = a;
    printf("%d\n", *p + 1);
    printf("%d\n", *(p + 1));
    p += 2;
    printf("%d\n", *p);
    printf("%d\n", p[1]);
    printf("%d\n", (int)(p - a));
    return 0;
}
