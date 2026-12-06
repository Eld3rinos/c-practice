#include <stdio.h>
#include <ctype.h>

int main(void) {
    char line[256];
    if (!fgets(line, sizeof line, stdin)) line[0] = '\0';
    for (int i = 0; line[i]; i++) {
        unsigned char c = (unsigned char)line[i];
        int starts_word = !isspace(c) && (i == 0 || isspace((unsigned char)line[i - 1]));
        line[i] = (char)(starts_word ? toupper(c) : tolower(c));
    }
    printf("%s", line);
    return 0;
}
