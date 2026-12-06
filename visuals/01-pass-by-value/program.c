#include <stdio.h>

void double_it(int n) {
    n = n * 2;
    printf("inside: %d\n", n);
}

int main(void) {
    int n = 5;
    double_it(n);
    printf("outside: %d\n", n);
    return 0;
}
