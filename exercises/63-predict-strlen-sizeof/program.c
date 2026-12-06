#include <stdio.h>
#include <string.h>

int main(void) {
    char s[] = "hello";
    printf("%d %d\n", (int)strlen(s), (int)sizeof s);
    s[2] = '\0';
    printf("%s %d\n", s, (int)strlen(s));
    return 0;
}
