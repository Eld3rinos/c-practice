#include <stdio.h>
#include <ctype.h>

int main(void) {
    int k;
    char line[256];
    if (scanf("%d", &k) != 1) return 1;
    getchar();                       // skip the newline after the number
    if (!fgets(line, sizeof line, stdin)) line[0] = '\0';

    // Shift every letter in line by k, then print it

    return 0;
}
