#include <stdio.h>

struct Rect {
    int width;
    int height;
};

int area(struct Rect r) {
    return 0;
}

int perimeter(struct Rect r) {
    return 0;
}

int main(void) {
    struct Rect r;
    scanf("%d %d", &r.width, &r.height);
    printf("Area: %d\n", area(r));
    printf("Perimeter: %d\n", perimeter(r));
    return 0;
}
