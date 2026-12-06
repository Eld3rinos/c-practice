#include <stdio.h>

int plain(void) {
    int n = 0;
    n++;
    return n;
}

int counter(void) {
    static int n = 0;
    n++;
    return n;
}

int main(void) {
    int a = plain();
    int b = plain();
    int c = plain();
    printf("%d %d %d\n", a, b, c);
    a = counter();
    b = counter();
    c = counter();
    printf("%d %d %d\n", a, b, c);
    return 0;
}
