#include <stdio.h>

struct Fraction {
    int num;
    int den;
};

int gcd(int a, int b) {
    return b == 0 ? a : gcd(b, a % b);
}

struct Fraction add(struct Fraction a, struct Fraction b) {
    struct Fraction r;
    r.num = a.num * b.den + b.num * a.den;
    r.den = a.den * b.den;
    int g = gcd(r.num < 0 ? -r.num : r.num, r.den);
    r.num /= g;
    r.den /= g;
    return r;
}

int main(void) {
    struct Fraction a, b;
    if (scanf("%d/%d %d/%d", &a.num, &a.den, &b.num, &b.den) != 4) return 1;
    struct Fraction s = add(a, b);
    printf("%d/%d\n", s.num, s.den);
    return 0;
}
