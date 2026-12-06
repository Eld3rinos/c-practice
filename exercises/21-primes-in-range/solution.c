#include <stdio.h>

int is_prime(int n) {
    if (n < 2) return 0;
    for (int d = 2; d * d <= n; d++)
        if (n % d == 0) return 0;
    return 1;
}

int main(void) {
    int a, b;
    if (scanf("%d %d", &a, &b) != 2) return 1;
    int printed = 0;
    for (int n = a; n <= b; n++) {
        if (is_prime(n)) {
            printf(printed ? " %d" : "%d", n);
            printed++;
        }
    }
    printf(printed ? "\n" : "none\n");
    return 0;
}
