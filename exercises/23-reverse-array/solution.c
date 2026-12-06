#include <stdio.h>

int main(void) {
    int n;
    int arr[100];
    if (scanf("%d", &n) != 1) return 1;
    for (int i = 0; i < n; i++)
        if (scanf("%d", &arr[i]) != 1) return 1;
    for (int i = n - 1; i >= 0; i--) {
        printf("%d", arr[i]);
        printf(i > 0 ? " " : "\n");
    }
    return 0;
}
