#!/usr/bin/env python3
"""Bundle exercises/ and lessons/ into assets/exercises.js and assets/lessons.js.

Each exercise is a folder  exercises/NN-some-slug/  containing:
    meta.json   - title, topic, difficulty, description (HTML), hint, tests
    starter.c   - code the learner starts from
    solution.c  - reference solution (checked by scripts/verify.py)

Each lesson is a folder  lessons/NN-some-slug/  containing:
    meta.json   - topic (must match the exercises' topic), title, summary, quiz
    lesson.md   - the lesson text in a small Markdown dialect (see md_to_html)

Usage:
    python3 scripts/build.py          # regenerate the bundles
    python3 scripts/build.py --check  # fail if a bundle is out of date
"""
import html
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
EXERCISES_DIR = ROOT / "exercises"
LESSONS_DIR = ROOT / "lessons"
EXERCISES_OUT = ROOT / "assets" / "exercises.js"
LESSONS_OUT = ROOT / "assets" / "lessons.js"

REQUIRED = ("title", "topic", "difficulty", "description", "tests")
DIFFICULTIES = ("easy", "medium", "hard")


def folders(directory):
    return sorted(p for p in directory.iterdir() if p.is_dir()) if directory.exists() else []


def slug_of(folder, errors):
    m = re.fullmatch(r"\d+-([a-z0-9-]+)", folder.name)
    if not m:
        errors.append(f"{folder.name}: folder name must look like '07-my-name'")
        return None
    return m.group(1)


# --------------------------------------------------------------------------- exercises

def load_exercises():
    exercises, errors = [], []
    for folder in folders(EXERCISES_DIR):
        slug = slug_of(folder, errors)
        if not slug:
            continue
        try:
            meta = json.loads((folder / "meta.json").read_text(encoding="utf-8"))
            starter = (folder / "starter.c").read_text(encoding="utf-8")
            solution = (folder / "solution.c").read_text(encoding="utf-8")
        except (OSError, json.JSONDecodeError) as exc:
            errors.append(f"{folder.name}: {exc}")
            continue
        missing = [k for k in REQUIRED if k not in meta]
        if missing:
            errors.append(f"{folder.name}: meta.json is missing {', '.join(missing)}")
            continue
        if meta["difficulty"] not in DIFFICULTIES:
            errors.append(f"{folder.name}: difficulty must be one of {DIFFICULTIES}")
        if not meta["tests"]:
            errors.append(f"{folder.name}: needs at least one test")
        exercises.append({
            "id": slug,
            "title": meta["title"],
            "topic": meta["topic"],
            "difficulty": meta["difficulty"],
            "description": meta["description"],
            "hint": meta.get("hint", ""),
            "tests": [{"stdin": t.get("stdin", ""), "expected": t["expected"]} for t in meta["tests"]],
            "starter": starter,
            "solution": solution,
        })
    ids = [e["id"] for e in exercises]
    for dup in sorted({i for i in ids if ids.count(i) > 1}):
        errors.append(f"duplicate exercise id '{dup}'")
    return exercises, errors


# --------------------------------------------------------------------------- markdown

def _inline(text):
    """Inline Markdown: `code`, **bold**, *italic*, [text](url). Input is raw text."""
    text = html.escape(text, quote=False)
    stash = []

    def keep(fragment):
        stash.append(fragment)
        return f"\x00{len(stash) - 1}\x00"

    text = re.sub(r"`([^`]+)`", lambda m: keep(f"<code>{m.group(1)}</code>"), text)

    def link(m):
        label, url = m.group(1), m.group(2).replace('"', "%22")
        external = re.match(r"https?://", url)
        attrs = ' target="_blank" rel="noopener"' if external else ""
        return keep(f'<a href="{url}"{attrs}>{label}</a>')

    text = re.sub(r"\[([^\]]+)\]\(([^)\s]+)\)", link, text)
    text = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", text)
    text = re.sub(r"(?<![\w*])\*(?!\s)(.+?)(?<!\s)\*(?![\w*])", r"<em>\1</em>", text)
    return re.sub("\x00(\\d+)\x00", lambda m: stash[int(m.group(1))], text)


def _fence_attrs(info):
    """```c run stdin="1 2\\n"  ->  (is_runnable, stdin or None)"""
    run = bool(re.search(r"\brun\b", info))
    m = re.search(r'stdin="((?:[^"\\]|\\.)*)"', info)
    stdin = m.group(1).encode().decode("unicode_escape") if m else None
    return run, stdin


def code_blocks(src):
    """Yield (code, is_runnable, stdin) for every fenced block (used by verify.py too)."""
    for m in re.finditer(r"^```([^\n]*)\n(.*?)^```", src, re.S | re.M):
        run, stdin = _fence_attrs(m.group(1))
        yield m.group(2).rstrip("\n"), run, stdin


def md_to_html(src):
    """A deliberately small Markdown dialect, enough for lessons:
    # / ## / ### headings, paragraphs, - and 1. lists, > callouts,
    | tables |, and fenced code blocks (```c, or ```c run stdin="..." for runnable examples).
    """
    lines = src.replace("\r\n", "\n").split("\n")
    out, i = [], 0
    block_start = re.compile(r"(```|#{1,3}\s|>\s?|[-*]\s|\d+\.\s|\|)")

    while i < len(lines):
        line = lines[i]
        if not line.strip():
            i += 1
            continue

        if line.startswith("```"):
            info = line[3:].strip()
            j, buf = i + 1, []
            while j < len(lines) and not lines[j].startswith("```"):
                buf.append(lines[j])
                j += 1
            run, stdin = _fence_attrs(info)
            attrs = ' class="code cm-s-default' + (' run"' if run else '"')
            if stdin is not None:
                attrs += ' data-stdin="' + html.escape(stdin, quote=True) + '"'
            out.append(f"<pre{attrs}>{html.escape(chr(10).join(buf), quote=False)}</pre>")
            i = j + 1
            continue

        m = re.match(r"(#{1,3})\s+(.*)", line)
        if m:
            level = len(m.group(1)) + 1          # "#" is h2: the lesson title is the h1
            out.append(f"<h{level}>{_inline(m.group(2).strip())}</h{level}>")
            i += 1
            continue

        if line.startswith(">"):
            buf = []
            while i < len(lines) and lines[i].startswith(">"):
                buf.append(lines[i][1:].strip())
                i += 1
            out.append(f'<div class="callout">{_inline(" ".join(buf))}</div>')
            continue

        if re.match(r"([-*]|\d+\.)\s", line):
            ordered = bool(re.match(r"\d+\.\s", line))
            items = []
            while i < len(lines) and (re.match(r"([-*]|\d+\.)\s", lines[i]) or
                                      (items and lines[i].startswith("  ") and lines[i].strip())):
                if re.match(r"([-*]|\d+\.)\s", lines[i]):
                    items.append(re.sub(r"^([-*]|\d+\.)\s+", "", lines[i]))
                else:
                    items[-1] += " " + lines[i].strip()
                i += 1
            tag = "ol" if ordered else "ul"
            out.append(f"<{tag}>" + "".join(f"<li>{_inline(t)}</li>" for t in items) + f"</{tag}>")
            continue

        if line.startswith("|"):
            rows = []
            while i < len(lines) and lines[i].startswith("|"):
                # split on unescaped pipes; "\|" puts a literal | in a cell
                cells = re.split(r"(?<!\\)\|", lines[i].strip()[1:-1] if lines[i].strip().endswith("|") else lines[i].strip()[1:])
                rows.append([c.strip().replace("\\|", "|") for c in cells])
                i += 1
            head, body = rows[0], [r for r in rows[1:] if not all(re.fullmatch(r":?-+:?", c) for c in r)]
            t = "<table><thead><tr>" + "".join(f"<th>{_inline(c)}</th>" for c in head) + "</tr></thead><tbody>"
            t += "".join("<tr>" + "".join(f"<td>{_inline(c)}</td>" for c in r) + "</tr>" for r in body)
            out.append(t + "</tbody></table>")
            continue

        buf = []
        while i < len(lines) and lines[i].strip() and not block_start.match(lines[i]):
            buf.append(lines[i].strip())
            i += 1
        out.append(f"<p>{_inline(' '.join(buf))}</p>")

    return "\n".join(out)


# --------------------------------------------------------------------------- lessons

def load_lessons(exercise_topics):
    lessons, errors = [], []
    for folder in folders(LESSONS_DIR):
        slug = slug_of(folder, errors)
        if not slug:
            continue
        try:
            meta = json.loads((folder / "meta.json").read_text(encoding="utf-8"))
            src = (folder / "lesson.md").read_text(encoding="utf-8")
        except (OSError, json.JSONDecodeError) as exc:
            errors.append(f"{folder.name}: {exc}")
            continue
        for key in ("topic", "title", "summary"):
            if key not in meta:
                errors.append(f"{folder.name}: meta.json is missing {key}")
        if meta.get("topic") not in exercise_topics:
            errors.append(f"{folder.name}: topic {meta.get('topic')!r} has no exercises "
                          f"(known topics: {', '.join(sorted(exercise_topics))})")
        for n, q in enumerate(meta.get("quiz", []), 1):
            if not (isinstance(q.get("options"), list) and 0 <= q.get("answer", -1) < len(q["options"])):
                errors.append(f"{folder.name}: quiz question {n} needs 'options' and a valid 'answer' index")
        words = len(re.findall(r"\w+", src))
        lessons.append({
            "id": slug,
            "topic": meta.get("topic"),
            "title": meta.get("title"),
            "summary": meta.get("summary"),
            "minutes": max(2, round(words / 180)),
            "html": md_to_html(src),
            "quiz": meta.get("quiz", []),
        })
    covered = {l["topic"] for l in lessons}
    for topic in sorted(exercise_topics - covered):
        print(f"warning: topic {topic!r} has no lesson", file=sys.stderr)
    return lessons, errors


# --------------------------------------------------------------------------- output

def render(var, data, source):
    body = json.dumps(data, indent=2, ensure_ascii=False).replace("</", "<\\/")
    return (f"// AUTO-GENERATED by scripts/build.py from the {source}/ folder. Do not edit by hand.\n"
            f"window.{var} = {body};\n")


def main():
    exercises, errors = load_exercises()
    lessons, lesson_errors = load_lessons({e["topic"] for e in exercises})
    errors += lesson_errors
    if errors:
        print("\n".join("error: " + e for e in errors), file=sys.stderr)
        return 1

    outputs = {
        EXERCISES_OUT: render("EXERCISES", exercises, "exercises"),
        LESSONS_OUT: render("LESSONS", lessons, "lessons"),
    }
    if "--check" in sys.argv:
        stale = [p for p, c in outputs.items() if not p.exists() or p.read_text(encoding="utf-8") != c]
        if stale:
            for p in stale:
                print(f"{p.relative_to(ROOT)} is out of date: run  python3 scripts/build.py", file=sys.stderr)
            return 1
        print(f"bundles are up to date ({len(exercises)} exercises, {len(lessons)} lessons)")
        return 0
    for path, content in outputs.items():
        path.write_text(content, encoding="utf-8")
    print(f"Wrote {EXERCISES_OUT.relative_to(ROOT)} ({len(exercises)} exercises) and "
          f"{LESSONS_OUT.relative_to(ROOT)} ({len(lessons)} lessons)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
