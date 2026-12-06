#include <stdio.h>

int main(void) {
    for (int i = 0; i < 20; i++) {
        if (i % 2 == 0)
            continue;
        if (i > 7)
            break;
        printf("%d ", i);
    }
    printf("\n");
    return 0;
}
