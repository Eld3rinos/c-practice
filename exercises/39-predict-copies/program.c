#include <stdio.h>

void change(int x) {
    x = 100;
    printf("inside: %d\n", x);
}

int main(void) {
    int x = 1;
    change(x);
    printf("outside: %d\n", x);
    return 0;
}
