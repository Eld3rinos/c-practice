#include <stdio.h>

int main(void) {
    int a, b;
    if (scanf("%d %d", &a, &b) != 2) return 1;
    double avg = (a + b) / 2.0;
    printf("%.1f\n", avg);
    return 0;
}
