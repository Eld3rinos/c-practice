#include <stdio.h>

int main(void) {
    int n, x, count;
    if (scanf("%d", &n) != 1) return 1;
    for (int i = 0; i < n; i++) {
        count = 0;
        if (scanf("%d", &x) != 1) return 1;
        if (x % 2 == 0)
            count++;
    }
    printf("%d\n", count);
    return 0;
}
