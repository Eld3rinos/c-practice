#include <stdio.h>

int calls = 0;

int check(void) {
    calls++;
    return 1;
}

int main(void) {
    printf("%d %d\n", 5 > 3, 2 == 3);
    if (0 && check()) printf("A\n");
    if (1 || check()) printf("B\n");
    if (1 && check()) printf("C\n");
    printf("%d\n", calls);
    return 0;
}
