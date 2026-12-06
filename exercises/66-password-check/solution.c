#include <stdio.h>
#include <string.h>

int main(void) {
    char input[64];
    if (scanf("%63s", input) != 1) return 1;
    if (strcmp(input, "secret") == 0)
        printf("Access granted\n");
    else
        printf("Access denied\n");
    return 0;
}
