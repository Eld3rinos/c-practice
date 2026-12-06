#include <stdio.h>

void count_positive(const int *arr, int n, int *count) {
    *count = 0;
    for (int i = 0; i < n; i++)
        if (arr[i] > 0)
            (*count)++;
}

int main(void) {
    int n, a[100], result;
    if (scanf("%d", &n) != 1 || n < 1 || n > 100) return 1;
    for (int i = 0; i < n; i++)
        if (scanf("%d", &a[i]) != 1) return 1;
    count_positive(a, n, &result);
    printf("%d\n", result);
    return 0;
}
