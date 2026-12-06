#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int n = 3;
    int *a = malloc(n * sizeof *a);
    if (a == NULL)
        return 1;
    for (int i = 0; i < n; i++)
        a[i] = i * i;
    printf("%d %d %d\n", a[0], a[1], a[2]);
    free(a);
    a = NULL;
    return 0;
}
