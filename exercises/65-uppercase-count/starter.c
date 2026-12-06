#include <stdio.h>

int main(void) {
    char line[256];
    if (!fgets(line, sizeof line, stdin)) return 1;
    int count = 0;
    for (int i = 0; line[i] != '\0' && line[i] != '\n'; i++) {
        char c = line[i];
        if (c >= 'A' || c <= 'Z')
            count++;
    }
    printf("%d\n", count);
    return 0;
}
