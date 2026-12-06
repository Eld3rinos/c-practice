#include <stdio.h>

int main(void) {
    int a[] = {1, 2, 3, 4};
    for (int i = 1; i < 4; i++)
        a[i] += a[i - 1];
    for (int i = 0; i < 4; i++)
        printf("%d ", a[i]);
    printf("\n");
    return 0;
}
