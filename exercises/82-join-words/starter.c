#include <stdio.h>
#include <stdlib.h>
#include <string.h>

char *join(const char *a, const char *b) {
    // malloc a buffer of the right size and fill it
    return NULL;
}

int main(void) {
    char a[101], b[101];
    scanf("%100s %100s", a, b);

    char *joined = join(a, b);
    if (joined == NULL) {
        printf("(null)\n");
        return 0;
    }
    printf("%s\n", joined);
    free(joined);
    return 0;
}
