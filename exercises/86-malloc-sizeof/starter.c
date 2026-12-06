#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int n;
    if (scanf("%d", &n) != 1 || n < 1) return 1;
    int *arr = malloc(n * sizeof *arr);
    if (!arr) return 1;
    for (int i = 0; i < n; i++)
        if (scanf("%d", &arr[i]) != 1) return 1;

    int count = sizeof(arr) / sizeof(arr[0]);
    double total = 0;
    for (int i = 0; i < count; i++)
        total += arr[i];
    printf("%.2f\n", total / count);
    free(arr);
    return 0;
}
