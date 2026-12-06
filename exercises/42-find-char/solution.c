#include <stdio.h>

const char *find_char(const char *s, char c) {
    while (*s != '\0') {
        if (*s == c) return s;
        s++;
    }
    return NULL;
}

int main(void) {
    char word[100], c;
    if (scanf("%99s %c", word, &c) != 2) return 1;

    const char *p = find_char(word, c);
    if (p == NULL)
        printf("not found\n");
    else
        printf("found at index %d: %s\n", (int)(p - word), p);
    return 0;
}
