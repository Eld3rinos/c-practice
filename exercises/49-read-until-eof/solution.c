#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int capacity = 4, count = 0;
    int *a = malloc(capacity * sizeof *a);
    if (a == NULL) return 1;

    int x;
    while (scanf("%d", &x) == 1) {
        if (count == capacity) {
            capacity *= 2;
            int *bigger = realloc(a, capacity * sizeof *a);
            if (bigger == NULL) {
                free(a);
                return 1;
            }
            a = bigger;
        }
        a[count++] = x;
    }

    printf("%d\n", count);
    for (int i = count - 1; i >= 0; i--)
        printf(i < count - 1 ? " %d" : "%d", a[i]);
    printf("\n");

    free(a);
    return 0;
}
