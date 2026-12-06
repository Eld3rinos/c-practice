#include <stdio.h>

int main(void) {
    int s;
    if (scanf("%d", &s) != 1) return 1;
    int hours = s / 3600;
    int minutes = s % 3600 / 60;
    int seconds = s % 60;
    printf("%d:%02d:%02d\n", hours, minutes, seconds);
    return 0;
}
