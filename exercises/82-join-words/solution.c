#include <stdio.h>
#include <stdlib.h>
#include <string.h>

char *join(const char *a, const char *b) {
    size_t len = strlen(a) + 1 + strlen(b) + 1;
    char *r = malloc(len);
    if (r == NULL) return NULL;
    strcpy(r, a);
    strcat(r, " ");
    strcat(r, b);
    return r;
}

int main(void) {
    char a[101], b[101];
    if (scanf("%100s %100s", a, b) != 2) return 1;

    char *joined = join(a, b);
    if (joined == NULL) {
        printf("(null)\n");
        return 0;
    }
    printf("%s\n", joined);
    free(joined);
    return 0;
}
