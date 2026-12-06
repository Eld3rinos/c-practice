#include <stdio.h>

int sum(const int *begin, const int *end) {
    // Walk a pointer from begin to end
    return 0;
}

int main(void) {
    int n, arr[100];
    scanf("%d", &n);
    for (int i = 0; i < n; i++)
        scanf("%d", &arr[i]);
    printf("%d\n", sum(arr, arr + n));
    return 0;
}
