#include <stdio.h>

int main(void) {
    int n, i;
    if (scanf("%d", &n) != 1) return 1;
    for (i = n; i >= 1; i--);
    {
        printf("%d\n", i);
    }
    printf("Liftoff!\n");
    return 0;
}
