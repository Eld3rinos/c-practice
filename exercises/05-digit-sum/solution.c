#include <stdio.h>

int main(void) {
    int n;
    if (scanf("%d", &n) != 1) return 1;
    int sum = n / 100 + n / 10 % 10 + n % 10;
    printf("%d\n", sum);
    return 0;
}
