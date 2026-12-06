#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int *a = malloc(2 * sizeof *a);
    if (a == NULL)
        return 1;
    a[0] = 10;
    a[1] = 20;
    int *bigger = realloc(a, 4 * sizeof *a);
    if (bigger == NULL) {
        free(a);
        return 1;
    }
    a = bigger;
    a[2] = 30;
    a[3] = 40;
    printf("%d %d %d %d\n", a[0], a[1], a[2], a[3]);
    free(a);
    return 0;
}
