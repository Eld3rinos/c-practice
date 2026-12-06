#include <stdio.h>

long long power(int base, int exp) {
    long long result = 1;
    for (int i = 0; i < exp; i++)
        result *= base;
    return result;
}

int main(void) {
    int base, exp;
    if (scanf("%d %d", &base, &exp) != 2) return 1;
    printf("%lld\n", power(base, exp));
    return 0;
}
