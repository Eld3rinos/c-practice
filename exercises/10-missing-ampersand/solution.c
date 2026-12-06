#include <stdio.h>

int main(void) {
    int age;
    if (scanf("%d", &age) != 1) return 1;
    printf("In 10 years you will be %d.\n", age + 10);
    return 0;
}
