#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int capacity = 4, count = 0;
    int *a = malloc(capacity * sizeof *a);
    if (a == NULL) return 1;

    // Read numbers until scanf fails, growing a with realloc when full

    // Print count, then the numbers in reverse order

    free(a);
    return 0;
}
