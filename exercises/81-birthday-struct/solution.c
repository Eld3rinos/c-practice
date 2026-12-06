#include <stdio.h>

struct person {
    char name[32];
    int age;
};

void birthday(struct person *p) {
    p->age++;
}

int main(void) {
    struct person someone;
    if (scanf("%31s %d", someone.name, &someone.age) != 2) return 1;
    birthday(&someone);
    printf("%s is now %d\n", someone.name, someone.age);
    return 0;
}
