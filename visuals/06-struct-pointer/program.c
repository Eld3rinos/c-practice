#include <stdio.h>

struct point {
    int x;
    int y;
};

void move(struct point *p, int dx, int dy) {
    p->x += dx;
    p->y += dy;
}

int main(void) {
    struct point pt = {1, 2};
    move(&pt, 3, 4);
    printf("(%d, %d)\n", pt.x, pt.y);
    return 0;
}
