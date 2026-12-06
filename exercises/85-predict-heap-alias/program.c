#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int *a = malloc(3 * sizeof *a);
    if (!a) return 1;
    for (int i = 0; i < 3; i++)
        a[i] = i * 10;
    int *b = a;
    b[1] = 99;
    printf("%d %d %d\n", a[0], a[1], a[2]);
    free(a);
    return 0;
}
