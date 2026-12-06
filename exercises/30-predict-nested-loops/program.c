#include <stdio.h>

int main(void) {
    int count = 0;
    for (int i = 1; i <= 3; i++) {
        for (int j = i; j <= 3; j++) {
            printf("%d%d ", i, j);
            count++;
        }
        printf("\n");
    }
    printf("%d\n", count);
    return 0;
}
