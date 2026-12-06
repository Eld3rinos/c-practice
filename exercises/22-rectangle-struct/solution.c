#include <stdio.h>

struct Rect {
    int width;
    int height;
};

int area(struct Rect r) {
    return r.width * r.height;
}

int perimeter(struct Rect r) {
    return 2 * (r.width + r.height);
}

int main(void) {
    struct Rect r;
    if (scanf("%d %d", &r.width, &r.height) != 2) return 1;
    printf("Area: %d\n", area(r));
    printf("Perimeter: %d\n", perimeter(r));
    return 0;
}
