#include <stdio.h>

void reverse(int *left, int *right) {
    while (left < right) {
        int tmp = *left;
        *left = *right;
        *right = tmp;
        left++;
        right--;
    }
}

int main(void) {
    int n, arr[100];
    if (scanf("%d", &n) != 1) return 1;
    for (int i = 0; i < n; i++)
        if (scanf("%d", &arr[i]) != 1) return 1;

    reverse(arr, arr + n - 1);

    for (int i = 0; i < n; i++)
        printf(i ? " %d" : "%d", arr[i]);
    printf("\n");
    return 0;
}
