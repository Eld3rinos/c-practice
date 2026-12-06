#!/usr/bin/env python3
"""Bundle exercises/ and lessons/ into assets/exercises.js and assets/lessons.js.

Each exercise is a folder  exercises/NN-some-slug/  containing:
    meta.json   - title, topic, difficulty, description (HTML), hint, explain, kind, tests
    starter.c   - code the learner starts from          (kind "code" or "bug")
    solution.c  - reference solution                    (kind "code" or "bug")
    program.c   - the program to read                   (kind "predict")
kind is "code" (write a program, the default), "bug" (starter.c is a buggy program to fix)
or "predict" (read program.c and type its output; meta has "expected" and optional "stdin"
instead of "tests").

Each memory visualization is a folder  visuals/NN-some-slug/  containing:
    program.c   - the program being stepped through
    viz.json    - title, topic, summary and steps (see expand_visual)
Lessons embed one with a fenced block:  ```viz some-slug  (and an empty body).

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
VISUALS_DIR = ROOT / "visuals"
VISUALS_OUT = ROOT / "assets" / "visuals.js"
EXERCISES_OUT = ROOT / "assets" / "exercises.js"
LESSONS_OUT = ROOT / "assets" / "lessons.js"

REQUIRED = ("title", "topic", "difficulty", "description")
DIFFICULTIES = ("easy", "medium", "hard")
KINDS = ("code", "bug", "predict")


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
        except (OSError, json.JSONDecodeError) as exc:
            errors.append(f"{folder.name}: {exc}")
            continue
        kind = meta.get("kind", "code")
        if kind not in KINDS:
            errors.append(f"{folder.name}: kind must be one of {KINDS}")
            continue
        try:
            if kind == "predict":
                program = (folder / "program.c").read_text(encoding="utf-8")
                starter = solution = ""
            else:
                starter = (folder / "starter.c").read_text(encoding="utf-8")
                solution = (folder / "solution.c").read_text(encoding="utf-8")
        except OSError as exc:
            errors.append(f"{folder.name}: {exc}")
            continue
        missing = [k for k in REQUIRED + (("expected",) if kind == "predict" else ("tests",)) if k not in meta]
        if missing:
            errors.append(f"{folder.name}: meta.json is missing {', '.join(missing)}")
            continue
        if meta["difficulty"] not in DIFFICULTIES:
            errors.append(f"{folder.name}: difficulty must be one of {DIFFICULTIES}")
        if kind == "predict":
            tests = [{"stdin": meta.get("stdin", ""), "expected": meta["expected"]}]
        else:
            tests = [{"stdin": t.get("stdin", ""), "expected": t["expected"]} for t in meta["tests"]]
        if not tests:
            errors.append(f"{folder.name}: needs at least one test")
        item = {
            "id": slug,
            "kind": kind,
            "title": meta["title"],
            "topic": meta["topic"],
            "difficulty": meta["difficulty"],
            "description": meta["description"],
            "hint": meta.get("hint", ""),
            "explain": meta.get("explain", ""),
            "tests": tests,
            "starter": starter,
            "solution": solution,
        }
        if kind == "predict":
            item["code"] = program.rstrip("\n") + "\n"
            item["stdin"] = tests[0]["stdin"]
            item["expected"] = tests[0]["expected"]
        exercises.append(item)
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
            viz = re.fullmatch(r"viz\s+([a-z0-9-]+)", info)
            while j < len(lines) and not lines[j].startswith("```"):
                buf.append(lines[j])
                j += 1
            if viz:
                out.append(f'<div class="memviz" data-viz="{viz.group(1)}"></div>')
                i = j + 1
                continue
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

def load_lessons(exercise_topics, visual_ids=()):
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
        for ref in re.findall(r"^```viz\s+(\S+)", src, re.M):
            if ref not in visual_ids:
                errors.append(f"{folder.name}: unknown visualization {ref!r}")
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


# --------------------------------------------------------------------------- visualizations
#
# viz.json describes a program run as a list of steps. Each step names the line about to
# run (or just run), a note, and the memory operations it performs:
#
#   "call": "swap"                       push a stack frame for function swap
#   "ret":  "swap"                       pop it (its addresses become free again)
#   "decl": {"main.x": SPEC, ...}        create variables in a frame
#   "malloc": {"h1": SPEC}               create a heap block (pointers refer to it as "h1")
#   "free": "h1"  (or a list)            mark a heap block freed
#   "set":  {"main.x": "10", "main.a[2]": "7", "main.p": {"to": "main.a[1]"}, "h1[0]": "3"}
#   "out":  "text"                       text the program prints in this step
#
# SPEC: {"type": "int", "value": "5"}   {"type": "int *", "to": "main.x"}  ("to": null is NULL)
#       {"type": "int[4]", "values": ["3", "1", "4", "1"]}   {"type": "char[4]", "string": "cat"}
#       {"type": "struct point", "fields": {"x": "1", "y": "2"}}   (fields are int-sized)
# Leaving the value out shows "?" (an uninitialized variable).
#
# The build turns this into full snapshots with made-up but consistent addresses, so
# pointer arithmetic is visible (p + 1 on an int* moves 4 bytes).

TYPE_SIZES = {"char": 1, "short": 2, "int": 4, "unsigned": 4, "float": 4,
              "long": 8, "double": 8, "size_t": 8}


def _scalar_size(t):
    t = t.replace("const", "").strip()
    if t.endswith("*"):
        return 8
    return TYPE_SIZES.get(t.split()[-1] if t else "int", 4)


def _parse_type(t):
    m = re.fullmatch(r"(.+?)\s*\[(\d+)\]", t.strip())
    return (m.group(1).strip(), int(m.group(2))) if m else (t.strip(), None)


def _char_literal(c):
    return {"\0": "'\\0'", "\n": "'\\n'", "'": "'\\''"}.get(c, f"'{c}'")


class VizError(Exception):
    pass


def expand_visual(raw, n_lines):
    sp, hp = 0x8000, 0x55a0
    addr = {}            # key -> address (kept after a frame is popped, for dangling pointers)
    frames, heap = [], []
    out_text = ""
    snapshots, prev_vals = [], {}

    def make_cells(prefix, spec, base):
        """Return (cells, size, align) for a new variable or heap block."""
        if "type" not in spec:
            raise VizError(f"{prefix}: needs a 'type'")
        elem, count = _parse_type(spec["type"])
        cells = []
        if spec.get("fields") is not None:
            for i, (fname, fval) in enumerate(spec["fields"].items()):
                cells.append({"key": f"{prefix}.{fname}", "label": "." + fname, "value": str(fval),
                              "addr": base + 4 * i})
            return cells, 4 * len(cells), 4
        size = _scalar_size(elem)
        if count is None:
            c = {"key": prefix, "label": None, "addr": base, "value": str(spec.get("value", "?"))}
            if elem.endswith("*"):
                c["ptr"] = True
                if "to" in spec:
                    c["to"] = spec["to"]
                    c["value"] = None
            return [c], size, size
        values = spec.get("values")
        if "string" in spec:
            text = spec["string"] + "\0" * (count - len(spec["string"]))
            if len(text) > count:
                raise VizError(f"{prefix}: string doesn't fit in {count} chars")
            values = [_char_literal(ch) for ch in text]
        values = values or ["?"] * count
        if len(values) != count:
            raise VizError(f"{prefix}: expected {count} values, got {len(values)}")
        for i, v in enumerate(values):
            cells.append({"key": f"{prefix}[{i}]", "label": f"[{i}]", "value": str(v),
                          "addr": base + size * i})
        return cells, size * count, size

    def live_cells():
        for f in frames:
            for v in f["vars"]:
                yield from v["cells"]
        for b in heap:
            yield from b["cells"]

    def find_cell(key):
        for c in live_cells():
            if c["key"] == key:
                return c
        raise VizError(f"unknown variable {key!r}")

    def norm_target(key):
        """Arrays decay to their first element; also allow one-past-the-end."""
        if key is None or key in addr:
            if key is not None and key + "[0]" in addr:
                return key + "[0]"
            return key
        m = re.fullmatch(r"(.+)\[(\d+)\]", key)
        if m and m.group(1) + "[0]" in addr:
            i, base = int(m.group(2)), m.group(1)
            if base + f"[{i - 1}]" in addr:     # one past the end
                return key
        raise VizError(f"pointer target {key!r} doesn't exist")

    def target_addr(key):
        if key in addr:
            return addr[key]
        m = re.fullmatch(r"(.+)\[(\d+)\]", key)
        base, i = m.group(1), int(m.group(2))
        step = addr[base + "[1]"] - addr[base + "[0]"] if base + "[1]" in addr else 4
        return addr[base + "[0]"] + step * i

    for n, step in enumerate(raw.get("steps", []), 1):
        where = f"step {n}"
        try:
            line = step.get("line")
            if not isinstance(line, int) or not 1 <= line <= n_lines:
                raise VizError(f"'line' must be between 1 and {n_lines}")
            for key in step:
                if key not in ("line", "note", "call", "ret", "decl", "malloc", "free", "set", "out"):
                    raise VizError(f"unknown key {key!r}")

            if "ret" in step:
                if not frames or frames[-1]["fn"] != step["ret"]:
                    raise VizError(f"can only return from the innermost frame ({frames[-1]['fn'] if frames else 'none'})")
                sp = frames.pop()["sp_start"]
            if "call" in step:
                frames.append({"fn": step["call"], "vars": [], "sp_start": sp})
                if len(frames) > 1:
                    sp -= 16          # return address and saved registers
            for full, spec in step.get("decl", {}).items():
                fn, _, name = full.partition(".")
                frame = next((f for f in frames if f["fn"] == fn), None)
                if frame is None or not name:
                    raise VizError(f"decl {full!r}: write it as 'function.variable' for a live frame")
                cells, size, align = make_cells(full, spec, 0)
                sp = (sp - size) // align * align
                for c in cells:
                    c["addr"] += sp
                    addr[c["key"]] = c["addr"]
                addr[full] = sp
                frame["vars"].append({"name": name, "type": spec["type"], "key": full, "cells": cells,
                                      "kind": "array" if len(cells) > 1 or cells[0]["label"] else "scalar"})
            for bid, spec in step.get("malloc", {}).items():
                if "." in bid or "[" in bid:
                    raise VizError(f"heap block id {bid!r} must be a plain name like h1")
                cells, size, _ = make_cells(bid, spec, hp)
                for c in cells:
                    addr[c["key"]] = c["addr"]
                addr[bid] = hp
                heap.append({"id": bid, "type": spec["type"], "key": bid, "addr": hp, "freed": False, "cells": cells})
                hp += (size + 15) // 16 * 16 + 16
            for full, val in step.get("set", {}).items():
                cell = find_cell(full)
                if isinstance(val, dict):
                    if not cell.get("ptr"):
                        raise VizError(f"set {full!r}: only pointers can get a 'to'")
                    cell["to"], cell["value"] = val.get("to"), None
                else:
                    cell.pop("to", None)
                    cell["value"] = str(val)
            frees = step.get("free", [])
            for bid in [frees] if isinstance(frees, str) else frees:
                block = next((b for b in heap if b["id"] == bid), None)
                if block is None or block["freed"]:
                    raise VizError(f"free {bid!r}: no such live heap block")
                block["freed"] = True
            out_text += step.get("out", "")

            # Resolve pointers and build the snapshot.
            live = {c["key"] for c in live_cells()} | {v["key"] for f in frames for v in f["vars"]} | {b["key"] for b in heap}
            freed = {c["key"] for b in heap if b["freed"] for c in b["cells"]} | {b["key"] for b in heap if b["freed"]}
            changed = []
            for c in live_cells():
                if c.get("ptr") and "to" in c:
                    if c["to"] is None:
                        c["value"] = "NULL"
                        c.pop("past", None)
                        c.pop("dangling", None)
                    else:
                        c["to"] = norm_target(c["to"])
                        c["value"] = f"0x{target_addr(c['to']):04x}"
                        past = c["to"] not in addr
                        dangling = not past and (c["to"] not in live or c["to"] in freed)
                        c.pop("past", None)
                        c.pop("dangling", None)
                        if past:
                            c["past"] = True
                        if dangling:
                            c["dangling"] = True
                sig = (c["value"], c.get("to"))
                if prev_vals.get(c["key"]) != sig:
                    changed.append(c["key"])
                prev_vals[c["key"]] = sig

            def cell_out(c):
                o = {"key": c["key"], "value": c["value"], "addr": f"0x{c['addr']:04x}"}
                for k in ("label", "ptr", "to", "past", "dangling"):
                    if c.get(k) is not None and (k != "to" or "to" in c):
                        o[k] = c[k]
                return o

            snapshots.append({
                "line": line,
                "note": _inline(step.get("note", "")),
                "out": out_text,
                "frames": [{"fn": f["fn"], "vars": [{"name": v["name"], "type": v["type"], "key": v["key"],
                                                     "kind": v["kind"], "cells": [cell_out(c) for c in v["cells"]]}
                                                    for v in f["vars"]]} for f in frames],
                "heap": [{"key": b["key"], "type": b["type"], "addr": f"0x{b['addr']:04x}", "freed": b["freed"],
                          "cells": [cell_out(c) for c in b["cells"]]} for b in heap],
                "changed": changed if n > 1 else [],
            })
        except (VizError, KeyError, TypeError, AttributeError) as exc:
            raise VizError(f"{where}: {exc}") from None
    if not snapshots:
        raise VizError("needs at least one step")
    return snapshots


def load_visuals():
    visuals, errors = [], []
    for folder in folders(VISUALS_DIR):
        slug = slug_of(folder, errors)
        if not slug:
            continue
        try:
            raw = json.loads((folder / "viz.json").read_text(encoding="utf-8"))
            code = (folder / "program.c").read_text(encoding="utf-8").rstrip("\n")
        except (OSError, json.JSONDecodeError) as exc:
            errors.append(f"{folder.name}: {exc}")
            continue
        for key in ("title", "topic", "steps"):
            if key not in raw:
                errors.append(f"{folder.name}: viz.json is missing {key}")
        try:
            steps = expand_visual(raw, len(code.split("\n")))
        except VizError as exc:
            errors.append(f"{folder.name}: {exc}")
            continue
        visuals.append({"id": slug, "title": raw.get("title"), "topic": raw.get("topic"),
                        "summary": raw.get("summary", ""), "code": code, "steps": steps})
    return visuals, errors


# --------------------------------------------------------------------------- output

def render(var, data, source):
    body = json.dumps(data, indent=2, ensure_ascii=False).replace("</", "<\\/")
    return (f"// AUTO-GENERATED by scripts/build.py from the {source}/ folder. Do not edit by hand.\n"
            f"window.{var} = {body};\n")


def main():
    exercises, errors = load_exercises()
    visuals, visual_errors = load_visuals()
    lessons, lesson_errors = load_lessons({e["topic"] for e in exercises}, {v["id"] for v in visuals})
    errors += visual_errors + lesson_errors
    if errors:
        print("\n".join("error: " + e for e in errors), file=sys.stderr)
        return 1

    outputs = {
        EXERCISES_OUT: render("EXERCISES", exercises, "exercises"),
        LESSONS_OUT: render("LESSONS", lessons, "lessons"),
        VISUALS_OUT: render("VISUALS", visuals, "visuals"),
    }
    if "--check" in sys.argv:
        stale = [p for p, c in outputs.items() if not p.exists() or p.read_text(encoding="utf-8") != c]
        if stale:
            for p in stale:
                print(f"{p.relative_to(ROOT)} is out of date: run  python3 scripts/build.py", file=sys.stderr)
            return 1
        print(f"bundles are up to date ({len(exercises)} exercises, {len(lessons)} lessons, {len(visuals)} visualizations)")
        return 0
    for path, content in outputs.items():
        path.write_text(content, encoding="utf-8")
    print(f"Wrote {len(exercises)} exercises, {len(lessons)} lessons and {len(visuals)} visualizations "
          f"to assets/")
    return 0


if __name__ == "__main__":
    sys.exit(main())
