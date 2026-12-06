#include <stdio.h>

int main(void) {
    int a[5] = {1, 2};
    for (int i = 0; i < 5; i++)
        printf("%d ", a[i]);
    printf("\n%d\n", (int)(sizeof a / sizeof a[0]));
    return 0;
}
