# C Practice

A small static website for practicing C by writing short programs in the browser. Every exercise has a problem statement, starter code, a hint, a reference solution, and tests. Press **Submit** and your code is compiled with GCC and checked against every test.

**Features**

- 24 exercises across 9 topics: basics, conditionals, loops, functions, arrays, strings, pointers, structs and dynamic memory
- A code editor with C syntax highlighting; lines with errors and warnings are highlighted after you compile
- **Run** with your own input, or **Submit** to check your code against every test
- A free-form **Playground** for anything else
- **Game system**: earn XP (more for hard exercises, with bonuses for first-try and hint-free solves), level up from *Hello Worlder* to *C Legend*, keep a daily 🔥 streak, and unlock 23 achievements. See your stats on the **Profile** page
- Your progress and code are saved in your browser's `localStorage` (no account, no backend)
- Dark and light themes, and a layout that works on phones
- Keyboard shortcuts: <kbd>Ctrl</kbd>+<kbd>Enter</kbd> runs, <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>Enter</kbd> submits

## How code is run

GitHub Pages only hosts static files, so the page sends your code to a free public compiler API:

- [Wandbox](https://wandbox.org) (default)
- [Compiler Explorer](https://godbolt.org) (used automatically if Wandbox can't be reached, or pick it in the header)

Code is compiled with `gcc -std=c17 -Wall -Wextra ... -lm`. **Your code is sent to these third-party services**, so don't paste anything secret into the editor.

## Run it locally

No build step is needed to view the site. Open `index.html` directly, or serve the folder:

```sh
python3 -m http.server 8000
# then open http://localhost:8000
```

## Deploy to GitHub Pages

1. Push this repository to GitHub (default branch `main`).
2. In **Settings → Pages**, set **Source** to **GitHub Actions**.
3. The workflow in `.github/workflows/pages.yml` verifies every exercise and then deploys the site on every push to `main`.

## Project layout

```
index.html              the single page
assets/
  style.css             styles (light + dark theme)
  app.js                UI, routing, tests, progress
  runner.js             talks to the online compilers
  game.js               XP, levels, streaks and achievements
  exercises.js          GENERATED from exercises/ by scripts/build.py
exercises/
  01-hello-world/
    meta.json           title, topic, difficulty, description, hint, tests
    starter.c           code the learner starts with
    solution.c          reference solution
  ...
scripts/
  build.py              bundles exercises/ into assets/exercises.js
  verify.py             compiles every solution with gcc and runs the tests
```

## Adding an exercise

1. Create a folder `exercises/NN-your-slug/`. The number sets the order and the slug becomes the URL (`#/ex/your-slug`).
2. Add `starter.c`, `solution.c` and a `meta.json`:

   ```json
   {
     "title": "Sum of Two Numbers",
     "topic": "Basics",
     "difficulty": "easy",
     "description": "<p>Read two integers and print their sum.</p>",
     "hint": "Use <code>scanf(\"%d %d\", &amp;a, &amp;b)</code>.",
     "tests": [
       { "stdin": "2 3\n", "expected": "5\n" },
       { "stdin": "-7 10\n", "expected": "3\n" }
     ]
   }
   ```

   - `difficulty` is one of `easy`, `medium`, `hard`.
   - `description` and `hint` are HTML.
   - Output is compared after normalising line endings and trimming trailing whitespace on each line.

3. Rebuild and verify:

   ```sh
   python3 scripts/build.py     # regenerates assets/exercises.js
   python3 scripts/verify.py    # needs gcc; checks every solution passes its tests
   ```

   `verify.py` also checks that `starter.c` compiles and that `solution.c` compiles with `-Wall -Wextra -Werror`. CI runs both scripts on every push and pull request.

## License

[MIT](LICENSE)
