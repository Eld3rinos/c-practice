#include <stdio.h>

int main(void) {
    char a[101], b[101];
    if (scanf("%100s %100s", a, b) != 2) return 1;

    int count[26] = {0};
    for (int i = 0; a[i]; i++) count[a[i] - 'a']++;
    for (int i = 0; b[i]; i++) count[b[i] - 'a']--;

    int same = 1;
    for (int i = 0; i < 26; i++)
        if (count[i] != 0) same = 0;
    printf("%s\n", same ? "yes" : "no");
    return 0;
}
