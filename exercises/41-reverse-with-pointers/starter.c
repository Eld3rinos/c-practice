#include <stdio.h>

void reverse(int *left, int *right) {
    // Swap the ends and move inward

}

int main(void) {
    int n, arr[100];
    scanf("%d", &n);
    for (int i = 0; i < n; i++)
        scanf("%d", &arr[i]);

    reverse(arr, arr + n - 1);

    for (int i = 0; i < n; i++)
        printf(i ? " %d" : "%d", arr[i]);
    printf("\n");
    return 0;
}
