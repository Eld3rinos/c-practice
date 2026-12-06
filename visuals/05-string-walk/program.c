#include <stdio.h>

int main(void) {
    char word[] = "cat";
    char *p = word;
    while (*p != '\0')
        p++;
    printf("length: %d\n", (int)(p - word));
    return 0;
}
