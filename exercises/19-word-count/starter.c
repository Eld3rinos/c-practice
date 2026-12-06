#include <stdio.h>
#include <ctype.h>

int main(void) {
    char line[256];
    if (!fgets(line, sizeof line, stdin)) line[0] = '\0';
    // Count the words in line

    return 0;
}
