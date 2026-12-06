#include <stdio.h>

int main(void) {
    int n;
    if (scanf("%d", &n) != 1) return 1;
    if (n == 0)
        printf("zero\n");
    else if (n > 0)
        printf("positive\n");
    else
        printf("negative\n");
    return 0;
}
