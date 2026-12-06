#include <stdio.h>

int main(void) {
    char w[] = "abc";
    for (int i = 0; w[i]; i++)
        w[i] = w[i] - 'a' + 'A';
    printf("%s\n", w);
    printf("%d\n", w[1]);
    return 0;
}
