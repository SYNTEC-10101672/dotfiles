#!/usr/bin/env python3
"""show-me-check: validate a /tmp/opencode/show-me artifact before printing its path.

Usage: python3 show-me-check.py <artifact> [<artifact> ...]

Checks:
  - .md   : every ```mermaid block starts with a valid diagram type keyword;
            internal markdown links/images exist.
  - .html : reuses teach_check checks (SVG well-formed, internal links/src).
  - .svg  : well-formed XML.

Exit code 1 if any issue is found; prints one line per issue.
"""
import os
import re
import sys
import importlib.util

# teach-check.py has a hyphen in its name, so it cannot be imported by name.
_HERE = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location("teach_check", os.path.join(_HERE, "teach-check.py"))
_teach_check = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_teach_check)
check_links = _teach_check.check_links
check_svg = _teach_check.check_svg

# First keyword of a valid mermaid block (mermaid v11 grammar families).
DIAGRAM_TYPES = {
    "flowchart", "graph", "sequencediagram", "classdiagram", "statediagram",
    "statediagram-v2", "erdiagram", "journey", "gantt", "pie", "quadrantchart",
    "requirementdiagram", "c4context", "gitgraph", "mindmap", "timeline",
    "sankey", "xychart", "xychart-beta", "block", "block-beta", "packet",
    "packet-beta", "architecture-beta", "kanban", "radar-beta",
}


def check_mermaid(text, path, issues):
    blocks = re.findall(r"```mermaid[^\n]*\n(.*?)```", text, re.S)
    for i, block in enumerate(blocks):
        first = next((ln.strip() for ln in block.splitlines() if ln.strip()), "")
        if not first:
            issues.append(f"{path}: mermaid block #{i + 1} is empty")
            continue
        kw = first.split()[0].lower()
        if kw not in DIAGRAM_TYPES:
            issues.append(
                f"{path}: mermaid block #{i + 1} starts with {kw!r}, "
                f"not a valid diagram type (e.g. flowchart, sequenceDiagram, "
                f"stateDiagram-v2, classDiagram, erDiagram, mindmap, timeline)"
            )


def check_md_links(text, path, issues, base):
    # [text](target) and ![alt](target), skip external and anchors
    for t in re.findall(r"!?\[[^\]]*\]\(([^)\s]+)(?:\s|)[^)]*\)", text):
        if t.startswith(("http", "mailto:", "#")):
            continue
        rel = t.split("#", 1)[0]
        if not rel:
            continue
        if not os.path.exists(os.path.join(base, rel)):
            issues.append(f"{path}: broken internal link/image {t}")


def check_file(path):
    issues = []
    with open(path, encoding="utf-8") as f:
        text = f.read()
    base = os.path.dirname(os.path.abspath(path))
    ext = os.path.splitext(path)[1].lower()

    if ext == ".md":
        check_mermaid(text, path, issues)
        check_md_links(text, path, issues, base)
    if ext in (".html", ".svg", ".md"):
        # .md may embed inline SVG; .html/.svg are checked directly.
        check_svg(text, path, issues)
    if ext in (".html", ".svg"):
        check_links(text, path, issues, base)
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
