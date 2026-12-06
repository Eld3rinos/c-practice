#include <stdio.h>

int my_strlen(const char *s) {
    int len = 0;
    while (s[len] != '\0')
        len++;
    return len;
}

int main(void) {
    char line[256];
    if (!fgets(line, sizeof line, stdin)) line[0] = '\0';

    // remove the trailing newline that fgets keeps
    for (int i = 0; line[i]; i++)
        if (line[i] == '\n') { line[i] = '\0'; break; }

    printf("%d\n", my_strlen(line));
    return 0;
}
