#include <stdio.h>
#include <string.h>

struct Student {
    char name[32];
    int score;
};

int comes_before(struct Student a, struct Student b) {
    if (a.score != b.score) return a.score > b.score;
    return strcmp(a.name, b.name) < 0;
}

int main(void) {
    int n;
    struct Student s[50];
    if (scanf("%d", &n) != 1) return 1;
    for (int i = 0; i < n; i++)
        if (scanf("%31s %d", s[i].name, &s[i].score) != 2) return 1;

    for (int i = 0; i < n - 1; i++) {
        for (int j = 0; j < n - 1 - i; j++) {
            if (comes_before(s[j + 1], s[j])) {
                struct Student tmp = s[j];
                s[j] = s[j + 1];
                s[j + 1] = tmp;
            }
        }
    }

    for (int i = 0; i < n; i++)
        printf("%s %d\n", s[i].name, s[i].score);
    return 0;
}
