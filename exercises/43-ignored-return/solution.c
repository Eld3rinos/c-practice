#include <stdio.h>

int clamp(int value, int low, int high) {
    if (value < low) return low;
    if (value > high) return high;
    return value;
}

int main(void) {
    int score;
    if (scanf("%d", &score) != 1) return 1;
    score = clamp(score, 0, 100);
    printf("%d\n", score);
    return 0;
}
