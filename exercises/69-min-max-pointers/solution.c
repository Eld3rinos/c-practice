#include <stdio.h>

void min_max(const int *arr, int n, int *min, int *max) {
    *min = *max = arr[0];
    for (int i = 1; i < n; i++) {
        if (arr[i] < *min) *min = arr[i];
        if (arr[i] > *max) *max = arr[i];
    }
}

int main(void) {
    int n, arr[100];
    if (scanf("%d", &n) != 1) return 1;
    for (int i = 0; i < n; i++)
        if (scanf("%d", &arr[i]) != 1) return 1;

    int lo = 0, hi = 0;
    min_max(arr, n, &lo, &hi);
    printf("%d %d\n", lo, hi);
    return 0;
}
