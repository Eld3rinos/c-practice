#include <stdio.h>

const char *find_char(const char *s, char c) {
    // Return a pointer to the first c in s, or NULL
    return NULL;
}

int main(void) {
    char word[100], c;
    scanf("%99s %c", word, &c);

    const char *p = find_char(word, c);
    if (p == NULL)
        printf("not found\n");
    else
        printf("found at index %d: %s\n", (int)(p - word), p);
    return 0;
}
