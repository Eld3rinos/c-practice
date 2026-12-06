#include <stdio.h>
#include <string.h>

struct Student {
    char name[32];
    int score;
};

int main(void) {
    int n;
    struct Student s[50];
    scanf("%d", &n);
    for (int i = 0; i < n; i++)
        scanf("%31s %d", s[i].name, &s[i].score);

    // Sort s, then print every student

    return 0;
}
