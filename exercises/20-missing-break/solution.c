#include <stdio.h>

int main(void) {
    int place;
    if (scanf("%d", &place) != 1) return 1;
    switch (place) {
        case 1:
            printf("gold\n");
            break;
        case 2:
            printf("silver\n");
            break;
        case 3:
            printf("bronze\n");
            break;
        default:
            printf("no medal\n");
    }
    return 0;
}
