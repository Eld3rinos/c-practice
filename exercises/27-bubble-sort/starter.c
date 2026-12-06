#include <stdio.h>

void sort(int arr[], int n) {
    // Sort arr in ascending order

}

int main(void) {
    int n, arr[100];
    scanf("%d", &n);
    for (int i = 0; i < n; i++)
        scanf("%d", &arr[i]);

    sort(arr, n);

    for (int i = 0; i < n; i++)
        printf(i ? " %d" : "%d", arr[i]);
    printf("\n");
    return 0;
}
