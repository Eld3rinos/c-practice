#include <stdio.h>

int my_strlen(const char *s) {
    // Count characters until '\0'
    return 0;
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
