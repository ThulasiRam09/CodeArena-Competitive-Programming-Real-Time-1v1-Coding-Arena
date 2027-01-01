export interface LanguageOption {
  id: string;
  label: string;
  monacoId: string;
  template: string;
}

// Minimal starter skeletons only — no BufferedReader/Scanner boilerplate or solutions.
export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  {
    id: 'java',
    label: 'Java',
    monacoId: 'java',
    template: `import java.util.*;

public class Main {
    public static void main(String[] args) throws Exception {
        // Write your solution here

    }
}
`,
  },
  {
    id: 'python',
    label: 'Python',
    monacoId: 'python',
    template: `import sys


def solve() -> None:
    raw = sys.stdin.read().strip()
    # Write your solution here
    pass


if __name__ == "__main__":
    solve()
`,
  },
  {
    id: 'cpp',
    label: 'C++',
    monacoId: 'cpp',
    template: `#include <bits/stdc++.h>
using namespace std;

int main() {
    // Write your solution here

    return 0;
}
`,
  },
  {
    id: 'c',
    label: 'C',
    monacoId: 'c',
    template: `#include <stdio.h>

int main() {
    // Write your solution here

    return 0;
}
`,
  },
  {
    id: 'javascript',
    label: 'JavaScript',
    monacoId: 'javascript',
    template: `function solve() {
    // Write your solution here
}

solve();
`,
  },
];
