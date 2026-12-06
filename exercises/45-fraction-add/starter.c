#include <stdio.h>

struct Fraction {
    int num;
    int den;
};

struct Fraction add(struct Fraction a, struct Fraction b) {
    struct Fraction result = {0, 1};
    // Compute a + b and reduce it
    return result;
}

int main(void) {
    struct Fraction a, b;
    scanf("%d/%d %d/%d", &a.num, &a.den, &b.num, &b.den);
    struct Fraction s = add(a, b);
    printf("%d/%d\n", s.num, s.den);
    return 0;
}
