# C Practice

A small static website for learning C in the browser. Each topic starts with a **lesson** (explanations, runnable examples and a quiz) followed by **exercises**: write a short program, press **Submit**, and your code is compiled with GCC and checked against tests.

**Features**

- A **learning path** of 9 topics: basics, conditionals, loops, functions, arrays, strings, pointers, structs and dynamic memory
- **9 lessons**, one per topic, with runnable examples (▶ Run or open in the Playground), common mistakes, key takeaways and a short quiz
- **49 exercises** (easy, medium and hard) with starter code, hints, reference solutions and tests
- A code editor with C syntax highlighting; lines with errors and warnings are highlighted after you compile
- **Run** with your own input, or **Submit** to check your code against every test
- A free-form **Playground** for anything else
- **Game system**: earn XP (more for hard exercises, with bonuses for first-try and hint-free solves), level up from *Hello Worlder* to *C Legend*, keep a daily 🔥 streak, and unlock 26 achievements. See your stats on the **Profile** page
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
  lessons.js            GENERATED from lessons/ by scripts/build.py
lessons/
  01-basics/
    lesson.md           the lesson text (small Markdown dialect, see below)
    meta.json           topic, title, summary, quiz
  ...
exercises/
  01-hello-world/
    meta.json           title, topic, difficulty, description, hint, tests
    starter.c           code the learner starts with
    solution.c          reference solution
  ...
scripts/
  build.py              bundles exercises/ and lessons/ into assets/
  verify.py             compiles every solution and lesson example with gcc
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

   `verify.py` also checks that `starter.c` compiles but does *not* already pass the tests, and that `solution.c` compiles with `-Wall -Wextra -Werror`. CI runs both scripts on every push and pull request.

## Writing a lesson

1. Create `lessons/NN-your-slug/`. Its `meta.json` must name a `topic` that matches the exercises' topic exactly:

   ```json
   {
     "topic": "Loops",
     "title": "Repeating Things with Loops",
     "summary": "One sentence shown on the learning path.",
     "quiz": [
       {
         "q": "How many times does <code>for (int i = 0; i &lt; 10; i++)</code> run?",
         "options": ["9", "10", "11"],
         "answer": 1,
         "explain": "i goes from 0 to 9."
       }
     ]
   }
   ```

   `answer` is the index of the correct option. `q`, `options` and `explain` are HTML.

2. Write `lesson.md`. Supported syntax: `#` / `##` headings (the title comes from `meta.json`), paragraphs, `-` and `1.` lists, `> ` callouts, `| tables |` (`\|` for a literal pipe), inline `` `code` ``, `**bold**`, `*italic*`, `[links](url)`, and fenced code blocks.

   A block fenced with ` ```c run ` becomes a runnable example on the page. Add `stdin="..."` to give it input (use `\n` for new lines):

   ````md
   ```c run stdin="3 4"
   #include <stdio.h>
   int main(void) { ... }
   ```
   ````

   `verify.py` compiles every runnable example with `-Wall -Wextra -Werror` and checks that it exits with status 0. Plain ` ```c ` blocks are only highlighted and not compiled.

3. Run `python3 scripts/build.py` and `python3 scripts/verify.py`.

## License

[MIT](LICENSE)
