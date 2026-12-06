#include <stdio.h>

int main(void) {
    int r, c;
    int m[10][10];
    if (scanf("%d %d", &r, &c) != 2) return 1;
    for (int i = 0; i < r; i++)
        for (int j = 0; j < c; j++)
            if (scanf("%d", &m[i][j]) != 1) return 1;

    for (int i = 0; i < c; i++) {
        for (int j = 0; j < r; j++)
            printf(j ? " %d" : "%d", m[j][i]);
        printf("\n");
    }
    return 0;
}
