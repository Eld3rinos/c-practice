#include <stdio.h>

int main(void) {
    int a[4] = {3, 1, 4, 1};
    int sum = 0;
    for (int *p = a; p < a + 4; p++)
        sum += *p;
    printf("sum = %d\n", sum);
    return 0;
}
