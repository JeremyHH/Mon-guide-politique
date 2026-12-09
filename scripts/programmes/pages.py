"""Per page of a candidate's programme: URL, headings and list items (the measures), truncated.

Usage: python3 -I pages.py <dir> <candidat> [maxlines_per_page] [width] [url_filter_regex]
Skips PDFs whose text duplicates an HTML page (keeps PDFs otherwise, as paragraphs).
"""
import os, re, sys

d, n = sys.argv[1], sys.argv[2]
mx = int(sys.argv[3]) if len(sys.argv) > 3 else 25
w = int(sys.argv[4]) if len(sys.argv) > 4 else 220
flt = re.compile(sys.argv[5]) if len(sys.argv) > 5 else None
files = sorted(f for f in os.listdir(os.path.join(d, n)) if f.endswith(".txt"))
html_urls = set()
for f in files:
    lines = open(os.path.join(d, n, f), errors="replace").read().splitlines()
    url = lines[0]
    if flt and not flt.search(url):
        continue
    body = lines[1:]
    is_pdf = os.path.exists(os.path.join(d, n, f[:-4] + ".pdf"))
    if is_pdf and url.rsplit("/", 1)[0] in html_urls:
        continue
    html_urls.add(url.rstrip("/"))
    out = []
    if is_pdf:
        txt = " ".join(" ".join(body).split())
        out = [txt[i:i + w] for i in range(0, min(len(txt), w * mx), w)]
    else:
        for l in body:
            l = l.strip()
            if l.startswith("## ") or (l.startswith("- ") and len(l) > 12):
                out.append(l[:w])
            elif len(l) > 60 and re.search(r"\b(propos|instaur|cré|supprim|rétabl|garanti|porter|interdi|augment|baiss|recrut|abaiss|plafon|rendre obligatoire)", l, re.I):
                out.append("> " + l[:w])
    seen, uniq = set(), []
    for l in out:
        if l not in seen:
            seen.add(l)
            uniq.append(l)
    if uniq:
        print(f"\n=== {url}")
        print("\n".join(uniq[:mx]))
