#include <stdio.h>
#include <string.h>

int main(void) {
    char word[101];
    if (scanf("%100s", word) != 1) return 1;
    int len = (int)strlen(word);
    int ok = 1;
    for (int i = 0; i < len / 2; i++) {
        if (word[i] != word[len - 1 - i]) {
            ok = 0;
            break;
        }
    }
    printf("%s\n", ok ? "yes" : "no");
    return 0;
}
