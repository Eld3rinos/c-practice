#!/usr/bin/env python3
"""Compile every exercise with gcc and check it.

  * solution.c must compile cleanly (-Wall -Wextra -Werror) and pass every test.
  * starter.c must compile (warnings allowed) so learners never start from broken code.

Usage:
    python3 scripts/verify.py              # all exercises
    python3 scripts/verify.py fizzbuzz gcd # only some (match by folder name substring)
"""
import json
import os
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
EXERCISES_DIR = ROOT / "exercises"
CC = os.environ.get("CC", "gcc")
CFLAGS = ["-std=c17", "-O1", "-D_FORTIFY_SOURCE=2"]


def normalize(text):
    """Same comparison rule as the website: ignore trailing whitespace and CRLF."""
    lines = text.replace("\r\n", "\n").split("\n")
    lines = [line.rstrip() for line in lines]
    while lines and lines[-1] == "":
        lines.pop()
    return "\n".join(lines)


def compile_c(src, out, extra):
    proc = subprocess.run([CC, *CFLAGS, *extra, str(src), "-o", str(out), "-lm"],
                          capture_output=True, text=True)
    return proc.returncode == 0, proc.stderr


def main():
    filters = sys.argv[1:]
    folders = sorted(p for p in EXERCISES_DIR.iterdir() if p.is_dir())
    if filters:
        folders = [f for f in folders if any(s in f.name for s in filters)]
    failures = 0
    with tempfile.TemporaryDirectory() as tmp:
        tmp = Path(tmp)
        for folder in folders:
            meta = json.loads((folder / "meta.json").read_text(encoding="utf-8"))
            problems = []

            ok, err = compile_c(folder / "starter.c", tmp / "starter", [])
            if not ok:
                problems.append("starter.c does not compile:\n" + err)

            exe = tmp / "solution"
            ok, err = compile_c(folder / "solution.c", exe, ["-Wall", "-Wextra", "-Werror"])
            if not ok:
                problems.append("solution.c does not compile cleanly:\n" + err)
            else:
                for i, test in enumerate(meta["tests"], 1):
                    try:
                        proc = subprocess.run([str(exe)], input=test.get("stdin", ""),
                                              capture_output=True, text=True, timeout=5)
                    except subprocess.TimeoutExpired:
                        problems.append(f"test {i}: timed out")
                        continue
                    if proc.returncode != 0:
                        problems.append(f"test {i}: exit code {proc.returncode}")
                    if normalize(proc.stdout) != normalize(test["expected"]):
                        problems.append(
                            f"test {i}: wrong output\n  input:    {test.get('stdin', '')!r}\n"
                            f"  expected: {test['expected']!r}\n  got:      {proc.stdout!r}")

            if problems:
                failures += 1
                print(f"FAIL  {folder.name}")
                for p in problems:
                    print("      " + p.replace("\n", "\n      "))
            else:
                print(f"ok    {folder.name} ({len(meta['tests'])} tests)")

    print(f"\n{len(folders) - failures}/{len(folders)} exercises passed")
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())
