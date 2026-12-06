#include <stdio.h>
#include <ctype.h>

int main(void) {
    char line[256];
    if (!fgets(line, sizeof line, stdin)) line[0] = '\0';
    int count = 0;
    for (int i = 0; line[i]; i++) {
        char c = (char)tolower((unsigned char)line[i]);
        if (c == 'a' || c == 'e' || c == 'i' || c == 'o' || c == 'u')
            count++;
    }
    printf("%d\n", count);
    return 0;
}
