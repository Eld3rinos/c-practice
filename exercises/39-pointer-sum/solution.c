#include <stdio.h>

int sum(const int *begin, const int *end) {
    int total = 0;
    for (const int *p = begin; p != end; p++)
        total += *p;
    return total;
}

int main(void) {
    int n, arr[100];
    if (scanf("%d", &n) != 1) return 1;
    for (int i = 0; i < n; i++)
        if (scanf("%d", &arr[i]) != 1) return 1;
    printf("%d\n", sum(arr, arr + n));
    return 0;
}
