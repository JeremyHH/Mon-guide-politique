"""Context around matches in a candidate's programme texts (PDFs in reading order, HTML pages).

Usage: python3 -I ctx.py <candidat> <regex> [max_hits] [before] [after]
"""
import os, re, subprocess, sys

D = os.environ.get("PROGRAMMES_DIR", ".programmes")
n, rx = sys.argv[1], re.compile(sys.argv[2], re.I)
mx = int(sys.argv[3]) if len(sys.argv) > 3 else 3
b = int(sys.argv[4]) if len(sys.argv) > 4 else 150
a = int(sys.argv[5]) if len(sys.argv) > 5 else 500
base = os.path.join(D, n)
hits = 0
for f in sorted(os.listdir(base)):
    if not f.endswith(".txt"):
        continue
    p = os.path.join(base, f)
    pdf = p[:-4] + ".pdf"
    url = open(p, errors="replace").readline().strip()
    if os.path.exists(pdf):
        raw = p[:-4] + ".raw"
        if not os.path.exists(raw):
            subprocess.run(["pdftotext", pdf, raw], check=False, stderr=subprocess.DEVNULL)
        t = open(raw, errors="replace").read() if os.path.exists(raw) else ""
    else:
        t = open(p, errors="replace").read()
    t = " ".join(re.sub(r"-\n(?=[a-zà-ü])", "", t).split())
    last = -10**9
    for m in rx.finditer(t):
        if m.start() < last + a:
            continue
        last = m.start()
        print(f"[{url[-50:]}] …{t[max(0, m.start() - b):m.start() + a]}…\n")
        hits += 1
        if hits >= mx:
            sys.exit()
