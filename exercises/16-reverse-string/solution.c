#include <stdio.h>
#include <string.h>

int main(void) {
    char line[256];
    if (!fgets(line, sizeof line, stdin)) return 0;
    line[strcspn(line, "\n")] = '\0';

    int len = (int)strlen(line);
    for (int i = 0, j = len - 1; i < j; i++, j--) {
        char tmp = line[i];
        line[i] = line[j];
        line[j] = tmp;
    }
    printf("%s\n", line);
    return 0;
}
