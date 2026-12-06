#include <stdio.h>

void echo(int n) {
    if (n == 0)
        return;
    printf("%d ", n);
    echo(n - 1);
    printf("%d ", n);
}

int main(void) {
    echo(3);
    printf("\n");
    return 0;
}
