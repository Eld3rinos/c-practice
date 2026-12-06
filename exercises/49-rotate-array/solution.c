#include <stdio.h>

int main(void) {
    int n, k, a[100];
    if (scanf("%d", &n) != 1) return 1;
    for (int i = 0; i < n; i++)
        if (scanf("%d", &a[i]) != 1) return 1;
    if (scanf("%d", &k) != 1) return 1;

    k %= n;
    for (int i = 0; i < n; i++)
        printf(i ? " %d" : "%d", a[(i + k) % n]);
    printf("\n");
    return 0;
}
