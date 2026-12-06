#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int n;
    if (scanf("%d", &n) != 1 || n <= 0) return 1;

    int *arr = malloc((size_t)n * sizeof *arr);
    if (arr == NULL) return 1;

    long long sum = 0;
    for (int i = 0; i < n; i++) {
        if (scanf("%d", &arr[i]) != 1) {
            free(arr);
            return 1;
        }
        sum += arr[i];
    }

    int printed = 0;
    for (int i = 0; i < n; i++) {
        if ((long long)arr[i] * n > sum) {
            printf(printed ? " %d" : "%d", arr[i]);
            printed = 1;
        }
    }
    printf("\n");

    free(arr);
    return 0;
}
