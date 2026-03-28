#include <iostream>

bool isPrime(int n) {
    if (n < 2) {
        return false;
    }

    for (int i = 2; i * i <= n; ++i) {
        if (n % i == 0) {
            return false;
        }
    }

    return true;
}

int main() {
    std::cout << "Prime numbers from 1 to 100:\n";

    for (int i = 1; i <= 100; ++i) {
        if (isPrime(i)) {
            std::cout << i << " ";
        }
    }

    std::cout << '\n';
    return 0;
}
