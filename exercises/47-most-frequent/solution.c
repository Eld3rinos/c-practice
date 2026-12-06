#include <stdio.h>

int main(void) {
    int n, count[101] = {0};
    if (scanf("%d", &n) != 1) return 1;
    for (int i = 0; i < n; i++) {
        int x;
        if (scanf("%d", &x) != 1) return 1;
        count[x]++;
    }
    int best = 0;
    for (int v = 1; v <= 100; v++)
        if (count[v] > count[best]) best = v;
    printf("%d %d\n", best, count[best]);
    return 0;
}
