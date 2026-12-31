#!/usr/bin/env python3
"""teach-check: validate lesson/reference HTML produced by the /teach command.

Usage: python3 teach-check.py <file.html> [<file.html> ...]

Checks (full set for files under a lessons/ dir, structural subset otherwise):
  - QUIZ_DATA: options equal character length, valid answer index,
    answer positions spread (not all identical, none over 60%),
    every question has an explanation.
  - Every <svg> is well-formed XML.
  - No ASCII-art box characters inside <pre> (they break on readers).
  - Lesson-required blocks: table of contents, goal callout,
    ask-the-teacher reminder, shared stylesheet link.
  - Exercise sections ship an answer (collapsible details) or a quiz.
  - Internal href/src targets exist on disk.

Exit code 1 if any issue is found; prints one line per issue.
"""
import json
import os
import re
import sys
import xml.etree.ElementTree as ET
from collections import Counter

ASCII_ART_CHARS = "┌┐└┘├┤┬┴┼│─═"

LESSON_REQUIRED = [
    ('class="toc"', "table of contents (nav.toc)"),
    ("callout goal", "goal callout (本課的勝利)"),
    ('class="ask"', "ask-the-teacher reminder footer"),
    ("assets/style.css", "shared stylesheet link"),
]

EXERCISE_RE = re.compile(r"課後練習|練習題|Exercise", re.I)


def check_quiz(html, path, issues):
    m = re.search(r"window\.QUIZ_DATA\s*=\s*", html)
    if not m:
        # A lesson with no quiz is allowed; other checks still apply.
        return
    # QUIZ_DATA is a JS object literal: bare keys must be quoted for JSON.
    text = html[m.end():]
    norm = re.sub(r"([{,]\s*)([A-Za-z_$][A-Za-z0-9_$]*)(\s*:)", r'\1"\2"\3', text)
    try:
        data, _ = json.JSONDecoder().raw_decode(norm)
    except ValueError as e:
        issues.append(f"{path}: QUIZ_DATA is not valid JSON: {e}")
        return
    if not isinstance(data, list) or not data:
        issues.append(f"{path}: QUIZ_DATA is empty or not a list")
        return
    positions = []
    for i, q in enumerate(data):
        opts = q.get("options", [])
        lens = sorted({len(o) for o in opts})
        if len(lens) > 1:
            issues.append(f"{path}: Q{i + 1} option lengths differ {lens}")
        a = q.get("answer")
        if not isinstance(a, int) or not 0 <= a < len(opts):
            issues.append(f"{path}: Q{i + 1} invalid answer index {a!r}")
        else:
            positions.append(a)
        if not str(q.get("explain", "")).strip():
            issues.append(f"{path}: Q{i + 1} missing explain text")
    if positions:
        if len(set(positions)) < 2:
            issues.append(f"{path}: all answers at the same position {positions}")
        c = Counter(positions)
        if max(c.values()) > len(positions) * 0.6:
            issues.append(f"{path}: answer positions concentrated {dict(c)}")


def check_svg(html, path, issues):
    opens = len(re.findall(r"<svg\b", html))
    blocks = re.findall(r"<svg\b.*?</svg>", html, re.S)
    if opens != len(blocks):
        issues.append(f"{path}: {opens - len(blocks)} <svg> opened but not closed")
    for i, svg in enumerate(blocks):
        try:
            ET.fromstring(svg)
        except ET.ParseError as e:
            issues.append(f"{path}: <svg> #{i + 1} is not well-formed XML: {e}")


def check_pre_ascii(html, path, issues):
    for i, pre in enumerate(re.findall(r"<pre\b.*?</pre>", html, re.S)):
        if any(ch in pre for ch in ASCII_ART_CHARS):
            issues.append(f"{path}: <pre> #{i + 1} contains ASCII-art characters")


def check_links(html, path, issues, base):
    targets = re.findall(r'href="([^"]+)"', html) + re.findall(r'src="([^"]+)"', html)
    for t in targets:
        if t.startswith(("http", "mailto:", "#")) or t.startswith("#"):
            continue
        rel = t.split("#", 1)[0]
        if not rel:
            continue
        if not os.path.exists(os.path.join(base, rel)):
            issues.append(f"{path}: broken internal link/src {t}")


def check_answer(html, path, issues):
    # zh-first heuristic: exercise heading without an in-artifact answer.
    if EXERCISE_RE.search(html) and "<details" not in html and 'class="quiz"' not in html:
        issues.append(f"{path}: exercise present but no answer block or quiz in artifact")


def check_file(path):
    issues = []
    with open(path, encoding="utf-8") as f:
        html = f.read()
    base = os.path.dirname(os.path.abspath(path))
    is_lesson = os.path.basename(os.path.dirname(os.path.abspath(path))) == "lessons"

    check_quiz(html, path, issues)
    check_svg(html, path, issues)
    check_pre_ascii(html, path, issues)
    check_links(html, path, issues, base)
    check_answer(html, path, issues)
    if is_lesson:
        for frag, name in LESSON_REQUIRED:
            if frag not in html:
                issues.append(f"{path}: missing {name}")
    return issues


def main(argv):
    if len(argv) < 2:
        print(__doc__)
        return 2
    all_issues = []
    for path in argv[1:]:
        if not os.path.exists(path):
            print(f"{path}: file not found")
            all_issues.append(path)
            continue
        all_issues.extend(check_file(path))
    if all_issues:
        for line in all_issues:
            print(line)
        return 1
    print(f"OK: {', '.join(argv[1:])}")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
