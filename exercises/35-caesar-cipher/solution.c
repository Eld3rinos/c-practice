#include <stdio.h>
#include <ctype.h>

int main(void) {
    int k;
    char line[256];
    if (scanf("%d", &k) != 1) return 1;
    getchar();                       // skip the newline after the number
    if (!fgets(line, sizeof line, stdin)) line[0] = '\0';

    for (int i = 0; line[i]; i++) {
        char c = line[i];
        if (islower((unsigned char)c))      line[i] = (char)('a' + (c - 'a' + k) % 26);
        else if (isupper((unsigned char)c)) line[i] = (char)('A' + (c - 'A' + k) % 26);
    }
    printf("%s", line);
    return 0;
}
