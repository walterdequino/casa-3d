"""Assemble the self-contained viewer from tools/src/ + plan JSON + three.js (inlined, no CDN).

Usage: python -I build.py <data.json> <three.bundle.js> <out.html> [extra-script.js]
tools/src/shell.html is the page; its /*__STYLES__*/ line takes tools/src/styles.css and its /*__APP__*/ line takes
tools/src/js/*.js concatenated in name order (one shared IIFE scope: order matters, keep the NN- prefixes).
The optional extra script is appended for automated checks only (never for the deliverable).
The gallery renders (renders/) are not inlined: they are served next to the output file.
Our own JS goes in without its // comments (strip_comments; three.js and the plan data are never touched).
"""
import glob, hashlib, os, sys

REGEX_AFTER, REGEX_WORDS = set("(,=:[!&|?{};+-*%<>~^"), {"return", "typeof", "instanceof", "in", "of", "new", "delete", "void", "throw", "case", "do", "else", "yield", "await"}


def strip_comments(js):
    """js without its // comments: a minimal tokenizer steps over strings, template literals (and the code in their ${}),
    /* */ comments and regex literals, so a // inside any of them stays. A line left blank by it goes; a line keeps its
    code otherwise. A / is a regex after an operator, an opening bracket, a keyword like return or the ) of an if, for,
    while or with (else a division), and a regex must close on its own line (else it was a division after all)."""
    out, i, n, tmpl, depth, last, word, parens = [], 0, len(js), [], 0, "", "", []
    while i < n:
        c = js[i]
        if c == "`" or (c == "}" and tmpl and depth == tmpl[-1]):   # template text, up to its closing ` or the next ${
            if c == "}":
                tmpl.pop()
            j = i + 1
            while not (js[j] == "`" or js.startswith("${", j)):
                j += 2 if js[j] == "\\" else 1
            if js[j] == "`":
                j += 1
            else:
                j += 2
                tmpl.append(depth)
            out.append(js[i:j])
            i, last, word = j, "`" if js[j - 1] == "`" else "{", ""
            continue
        if c in "\"'":
            j = i + 1
            while js[j] != c:
                assert js[j] != "\n", "unterminated string at %d" % i
                j += 2 if js[j] == "\\" else 1
            out.append(js[i:j + 1])
            i, last, word = j + 1, c, ""
            continue
        if js.startswith("//", i):                                # the comment goes, its line break stays
            j = js.find("\n", i)
            i = n if j < 0 else j
            continue
        if js.startswith("/*", i):
            j = js.index("*/", i + 2) + 2
            out.append(js[i:j])
            i = j
            continue
        if c == "/" and (last in REGEX_AFTER or not last or word in REGEX_WORDS):
            j, cls = i + 1, False
            while j < n and js[j] != "\n" and (cls or js[j] != "/"):
                cls = (cls or js[j] == "[") and js[j] != "]"
                j += 2 if js[j] == "\\" else 1
            if j < n and js[j] == "/":
                j += 1
                while j < n and js[j].isalpha():
                    j += 1
                out.append(js[i:j])
                i, last, word = j, ")", ""                      # a regex is an operand: a / after it divides
                continue
        depth += (c == "{") - (c == "}")
        if not c.isspace():
            if c == "(":
                parens.append(word in ("if", "for", "while", "with"))   # a statement may follow its ): a regex can start it
            w = c.isalnum() or c in "_$"
            word = (word if w and i and (js[i - 1].isalnum() or js[i - 1] in "_$") else "") + c if w else ""
            last = "{" if c == ")" and parens and parens.pop() else c
        out.append(c)
        i += 1
    lines = []
    for old, new in zip(js.split("\n"), "".join(out).split("\n")):
        if new != old:
            new = new.rstrip()
            if not new.strip():
                continue
        lines.append(new)
    return "\n".join(lines)


assert strip_comments("a = '//x'; // c\n  // whole line\nb = /\\/\\//g.test(s) / 2; // d\nt = `//${ {k: '//'}.k }`; // e\nu = x / y / z;\n"
                      "if (f(a)) /'\\/\\//.test(s); // g\nv = f(a) / g(b); // h\n") \
    == "a = '//x';\nb = /\\/\\//g.test(s) / 2;\nt = `//${ {k: '//'}.k }`;\nu = x / y / z;\nif (f(a)) /'\\/\\//.test(s);\nv = f(a) / g(b);\n"

data, three, out = sys.argv[1:4]
read = lambda p: open(p, encoding="utf-8").read()
src = os.path.join(os.path.dirname(os.path.abspath(__file__)), "src")
js = sorted(glob.glob(os.path.join(src, "js", "*.js")))
assert js, f"no scripts in {src}/js"
# Pinned IIFE bundle of three@0.187.0 + addons (tools/lib/three.entry.js, built with esbuild; see its banner).
PINNED = {
    three: "dd65e8c4511773066735a68911027cc3ae967a7542fde0ae97de494706161e84",
}
for path, want in PINNED.items():                 # hash LF bytes: a Windows checkout (core.autocrlf) has CRLF on disk
    got = hashlib.sha256(open(path, "rb").read().replace(b"\r\n", b"\n")).hexdigest()
    assert got == want, f"{path}: sha256 {got} != pinned {want}"

tex = hashlib.sha256()                            # the version in every texture's address (TEX_V in 03-pbr.js)
for path in sorted(glob.glob(os.path.join(os.path.dirname(src), os.pardir, "textures", "*", "*"))):
    tex.update(os.path.basename(path).encode() + open(path, "rb").read())

parts = {
    "/*__STYLES__*/\n": read(os.path.join(src, "styles.css")),   # marker lines are replaced newline included
    "/*__APP__*/\n": "".join(strip_comments(read(p)) for p in js).replace("__TEX_V__", tex.hexdigest()[:8]),
    "__PLAN_JSON__": read(data).replace("<", "\\u003c"),     # cannot close the script element
    "/*__THREE__*/": read(three),
}
html = read(os.path.join(src, "shell.html"))
for key, value in parts.items():
    assert html.count(key) == 1, f"placeholder {key!r} must appear exactly once"
    assert "</script" not in value.lower() and "</style" not in value.lower(), f"{key!r} payload would terminate its element"
for key, value in parts.items():                  # replace after all checks; payloads never contain placeholders
    assert not any(k in value for k in parts), "payload contains a placeholder"
    html = html.replace(key, value)
if len(sys.argv) > 4:
    html = html.replace("</body>", "<script>" + read(sys.argv[4]) + "</script></body>")
open(out, "w", encoding="utf-8", newline="\n").write(html)
print("wrote", out, len(html.encode("utf-8")), "bytes")
