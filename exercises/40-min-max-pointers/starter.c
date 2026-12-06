#include <stdio.h>

void min_max(const int *arr, int n, int *min, int *max) {
    // Find the smallest and largest elements

}

int main(void) {
    int n, arr[100];
    scanf("%d", &n);
    for (int i = 0; i < n; i++)
        scanf("%d", &arr[i]);

    int lo = 0, hi = 0;
    min_max(arr, n, &lo, &hi);
    printf("%d %d\n", lo, hi);
    return 0;
}
