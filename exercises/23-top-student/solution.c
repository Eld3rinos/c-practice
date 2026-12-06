#include <stdio.h>

struct Student {
    char name[32];
    int score;
};

int main(void) {
    int n;
    struct Student s[50];
    if (scanf("%d", &n) != 1) return 1;
    for (int i = 0; i < n; i++)
        if (scanf("%31s %d", s[i].name, &s[i].score) != 2) return 1;

    int best = 0;
    for (int i = 1; i < n; i++)
        if (s[i].score > s[best].score)
            best = i;

    printf("%s %d\n", s[best].name, s[best].score);
    return 0;
}
