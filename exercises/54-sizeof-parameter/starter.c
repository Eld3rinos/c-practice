#include <stdio.h>

int sum(int arr[]) {
    int n = sizeof(arr) / sizeof(arr[0]);
    int total = 0;
    for (int i = 0; i < n; i++)
        total += arr[i];
    return total;
}

int main(void) {
    int n, a[100];
    if (scanf("%d", &n) != 1 || n < 1 || n > 100) return 1;
    for (int i = 0; i < n; i++)
        if (scanf("%d", &a[i]) != 1) return 1;
    printf("%d\n", sum(a));
    return 0;
}
