"""Measure-like sentences of a candidate's programme, by theme (the index used to write the positions).

Usage: python3 -I mesures.py <dir> <candidat> [per_theme] [width] [themes,comma,separated]
Re-extracts PDFs in reading order (pdftotext without -layout) on first use.
"""
import os, re, subprocess, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from index_programmes import THEMES  # noqa: E402

d, n = sys.argv[1], sys.argv[2]
k = int(sys.argv[3]) if len(sys.argv) > 3 else 6
w = int(sys.argv[4]) if len(sys.argv) > 4 else 220
only = sys.argv[5].split(",") if len(sys.argv) > 5 and sys.argv[5] else list(THEMES)

INF = r"(cr[ée]er|supprimer|instaurer|augmenter|baisser|abaisser|r[ée]tablir|interdire|garantir|porter|plafonner|rendre|lancer|recruter|construire|revaloriser|indexer|r[ée]former|sortir|rembourser|taxer|exon[ée]rer|ouvrir|fermer|limiter|doubler|tripler|ramener|nationaliser|renforcer|abroger|inscrire|mettre|faire|r[ée]duire|d[ée]velopper|investir|prot[ée]ger|g[ée]n[ée]raliser|imposer|conditionner|d[ée]penser|fixer|relever|rehausser|allonger|ouvrir|financer|accorder|attribuer|d[ée]ployer|expulser|organiser|soumettre|confier|r[ée]tablir|instituer|remplacer|transformer|simplifier|moderniser|cr[ée]ation|suppression|instauration|hausse|baisse|interdiction|r[ée]tablissement|abrogation|augmentation)"
MEAS = re.compile(rf"^(\d+[\.\)]?\s*|[-•●➔▶]\s*)?{INF}\b|\b(nous|je)\s+(proposons|propose|cr[ée]erons|cr[ée]erai|supprimerons|supprimerai|instaurerons|instaurerai|rétablirons|rétablirai|porterons|porterai|garantirons|garantirai|mettrons|mettrai|ferons|ferai|lancerons|lancerai|baisserons|baisserai|augmenterons|augmenterai|interdirons|interdirai|recruterons|recruterai|voulons|veux)\b|\b(propose|proposons) (de|d'|la|le|un|une)\b", re.I)

base = os.path.join(d, n)
items = []
for f in sorted(os.listdir(base)):
    if not f.endswith(".txt"):
        continue
    p = os.path.join(base, f)
    pdf = p[:-4] + ".pdf"
    lines = open(p, errors="replace").read().splitlines()
    url = lines[0]
    if os.path.exists(pdf):
        raw = p[:-4] + ".raw"
        if not os.path.exists(raw):
            subprocess.run(["pdftotext", pdf, raw], check=False, stderr=subprocess.DEVNULL)
        body = open(raw, errors="replace").read() if os.path.exists(raw) else ""
        body = re.sub(r"-\n(?=[a-zà-ü])", "", body)
        body = re.sub(r"\n(?=[•●➔▶■]\s?)", "\n\n", body)          # bullets start a new item
        body = re.sub(r"(?<!\n)\n(?!\n)", " ", body)               # join wrapped lines
        chunks = re.split(r"\n\s*\n|(?<=[\.\!\?;:])\s+(?=[A-ZÀ-Ü•●➔▶■-])", body)
    else:
        chunks = re.split(r"\n|(?<=[\.\!\?])\s+(?=[A-ZÀ-Ü])", "\n".join(lines[1:]))
    for c in chunks:
        c = " ".join(c.split()).lstrip("-•●➔▶■ ").strip()
        if 25 <= len(c) <= 600 and MEAS.search(c):
            items.append((url, c))

seen, uniq = set(), []
for u, c in items:
    key = c[:80].lower()
    if key not in seen:
        seen.add(key)
        uniq.append((u, c))

print(f"{n}: {len(uniq)} phrases-mesures")
URLF = os.environ.get("URLF")
if URLF:
    uniq = [(u, c) for u, c in uniq if re.search(URLF, u)]
for t in only:
    rx = THEMES[t]
    hits = [(u, c) for u, c in uniq if re.search(rx, c, re.I)]
    hits.sort(key=lambda x: -(len(re.findall(rx, x[1], re.I)) * 3 + min(len(re.findall(r"\d", x[1])), 4) - (len(x[1]) > 350) * 2))
    print(f"\n## {t} ({len(hits)})")
    for u, c in hits[:k]:
        tail = re.sub(r"^https?://(www\.)?", "", u)[-45:]
        print(f"- {c[:w]} [{tail}]")
