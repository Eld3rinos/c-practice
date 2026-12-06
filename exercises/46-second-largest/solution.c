#include <stdio.h>

int main(void) {
    int n, a[100];
    if (scanf("%d", &n) != 1) return 1;
    for (int i = 0; i < n; i++)
        if (scanf("%d", &a[i]) != 1) return 1;

    int max = a[0];
    for (int i = 1; i < n; i++)
        if (a[i] > max) max = a[i];

    int found = 0, second = 0;
    for (int i = 0; i < n; i++) {
        if (a[i] < max && (!found || a[i] > second)) {
            second = a[i];
            found = 1;
        }
    }
    if (found) printf("%d\n", second);
    else       printf("none\n");
    return 0;
}
