# C Practice

A small static website for learning C in the browser. Each topic starts with a **lesson** (explanations, runnable examples and a quiz) followed by **exercises**: write a short program, press **Submit**, and your code is compiled with GCC and checked against tests.

**Features**

- A **learning path** of 9 topics: basics, conditionals, loops, functions, arrays, strings, pointers, structs and dynamic memory
- **9 lessons**, one per topic, with runnable examples (▶ Run or open in the Playground), common mistakes, key takeaways and a short quiz
- **86 exercises** (easy, medium and hard) of three kinds:
  - ✍️ **Write** (49): write a program from starter code; it's checked against tests
  - 🐞 **Fix the bug** (17): a program that compiles but misbehaves (missing `break`, `=` instead of `==`, `sizeof` on a pointer, `*p++`, …); fix it so the tests pass, then read what went wrong
  - 🔮 **Predict the output** (20): read a program and type exactly what it prints, without running it; get line-by-line feedback, an explanation, and a button to run it for real
- A **memory visualizer** (8 programs): step through code line by line and watch stack frames, heap blocks, addresses and pointer arrows (including dangling pointers). The visualizations are embedded in the Functions, Pointers, Structs and Memory lessons and collected on the **Visualizer** page
- A code editor with C syntax highlighting; lines with errors and warnings are highlighted after you compile
- **Run** with your own input, or **Submit** to check your code against every test
- A free-form **Playground** for anything else
- **Game system**: earn XP (more for hard exercises, with bonuses for first-try and hint-free solves), level up from *Hello Worlder* to *C Legend*, keep a daily 🔥 streak, and unlock 32 achievements. See your stats on the **Profile** page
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
  memviz.js             the step-by-step memory visualizer
  exercises.js          GENERATED from exercises/ by scripts/build.py
  lessons.js            GENERATED from lessons/ by scripts/build.py
  visuals.js            GENERATED from visuals/ by scripts/build.py
lessons/
  01-basics/
    lesson.md           the lesson text (small Markdown dialect, see below)
    meta.json           topic, title, summary, quiz
  ...
exercises/
  01-hello-world/
    meta.json           title, topic, difficulty, kind, description, hint, explain, tests
    starter.c           code the learner starts with (the buggy program for kind "bug")
    solution.c          reference solution
  06-predict-division/
    meta.json           kind "predict", with "expected" (and optional "stdin") instead of tests
    program.c           the program to read
  ...
visuals/
  03-swap/
    program.c           the program being stepped through
    viz.json            title, topic, summary and the steps
  ...
scripts/
  build.py              bundles exercises/, lessons/ and visuals/ into assets/
  verify.py             compiles and runs everything with gcc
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
   - `description`, `hint` and the optional `explain` are HTML. `explain` is shown after the exercise is solved.
   - `kind` is `code` (the default), `bug` or `predict`:
     - **bug**: `starter.c` is the buggy program and `solution.c` the fixed one. Describe what the program *should* do and what goes wrong, and use `explain` to say what the bug was.
     - **predict**: no starter or solution. Put the program in `program.c` and replace `tests` with `"expected": "..."` (and `"stdin"` if it reads input). Avoid undefined behaviour and unspecified evaluation order, since the answer must be the same everywhere.
   - Output is compared after normalising line endings and trimming trailing whitespace on each line.

3. Rebuild and verify:

   ```sh
   python3 scripts/build.py     # regenerates assets/exercises.js
   python3 scripts/verify.py    # needs gcc; checks every solution passes its tests
   ```

   `verify.py` also checks that `starter.c` compiles but does *not* already pass the tests (for a bug exercise, this proves the bug is real), that `solution.c` compiles with `-Wall -Wextra -Werror`, and that a predict program really prints its `expected` output. Where gcc supports it, solutions, predict programs and visualizations are built with `-fsanitize=undefined` so undefined behaviour is caught. CI runs both scripts on every push and pull request.

## Adding a memory visualization

1. Create `visuals/NN-your-slug/` with the program in `program.c` and a `viz.json` describing the run step by step:

   ```json
   {
     "title": "What a pointer is",
     "topic": "Pointers",
     "summary": "A pointer stores an address.",
     "steps": [
       { "line": 3, "call": "main", "note": "`main` starts." },
       { "line": 4, "decl": { "main.x": { "type": "int", "value": "5" } }, "note": "..." },
       { "line": 5, "decl": { "main.p": { "type": "int *", "to": "main.x" } }, "note": "..." },
       { "line": 6, "set": { "main.x": "10" }, "note": "..." },
       { "line": 7, "out": "x = 10\n", "note": "..." }
     ]
   }
   ```

   Each step names the highlighted `line`, a `note` (inline Markdown) and any of: `call` / `ret` (push or pop a stack frame), `decl` (new variables: `int`, pointers with `"to"`, arrays with `"values"`, char arrays with `"string"`, structs with `"fields"`), `malloc` / `free` (heap blocks, named like `h1`), `set` (change values, or re-aim a pointer with `{"to": ...}`; `null` is NULL) and `out` (text printed). The build computes consistent addresses, so pointer arithmetic is visible, and marks pointers into freed or popped memory as dangling. The full format is documented at the top of the visualization section in `scripts/build.py`.
2. Embed it in a lesson with an empty fenced block: ` ```viz your-slug ` followed by ` ``` `.
3. `build.py` checks that every line number and pointer target exists; `verify.py` compiles and runs the program and checks it prints exactly what the steps' `out` fields say.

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

   A ` ```viz some-slug ` block (with an empty body) embeds a memory visualization from `visuals/`.

3. Run `python3 scripts/build.py` and `python3 scripts/verify.py`.

## License

[MIT](LICENSE)
