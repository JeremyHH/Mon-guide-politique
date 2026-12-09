"""Downloads each candidate's programme (page + same-programme sub-pages + linked PDFs) and extracts text.

Usage: python3 -I crawl_programmes.py <candidats_dir> <out_dir> [candidat ...]
Output: <out_dir>/<candidat>/NNN.txt (one per page/PDF, first line = URL) and <out_dir>/<candidat>.txt (all).
"""
import json, os, re, subprocess, sys, time, urllib.parse, urllib.request
from html.parser import HTMLParser

UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36"
MAX_PAGES = 120
SKIP = re.compile(r"\.(jpg|jpeg|png|gif|webp|svg|css|js|ico|mp4|zip)(\?|$)|/(wp-admin|wp-login|feed|tag|author|cart|panier|don|dons|adherer|contact|mentions|confidentialite|cookies)(/|$)|#|mailto:|tel:|javascript:", re.I)


class Text(HTMLParser):
    BLOCK = {"p", "div", "li", "h1", "h2", "h3", "h4", "h5", "h6", "br", "tr", "section", "article", "blockquote", "dt", "dd"}

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.out, self.links, self.skip = [], [], 0

    def handle_starttag(self, tag, attrs):
        if tag in ("script", "style", "noscript", "svg", "nav", "footer", "header", "form", "button"):
            self.skip += 1
        if tag == "a":
            h = dict(attrs).get("href")
            if h:
                self.links.append(h)
        if tag in self.BLOCK:
            self.out.append("\n")
        if tag in ("h1", "h2", "h3", "h4"):
            self.out.append("## ")
        if tag == "li":
            self.out.append("- ")

    def handle_endtag(self, tag):
        if tag in ("script", "style", "noscript", "svg", "nav", "footer", "header", "form", "button") and self.skip:
            self.skip -= 1
        if tag in self.BLOCK:
            self.out.append("\n")

    def handle_data(self, d):
        if not self.skip:
            self.out.append(d)

    def text(self):
        t = "".join(self.out)
        t = re.sub(r"[ \t\xa0]+", " ", t)
        t = re.sub(r"\n\s*\n+", "\n\n", t)
        return "\n".join(l.strip() for l in t.splitlines()).strip()


def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept-Language": "fr-FR,fr;q=0.9"})
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.geturl(), r.headers.get("Content-Type", ""), r.read()


def crawl(name, start, out):
    os.makedirs(os.path.join(out, name), exist_ok=True)
    base = urllib.parse.urlparse(start)
    # Sub-pages: same host, path under the programme page's directory (or a programme-like path).
    prefix = base.path if base.path.endswith("/") else base.path + "/"
    if prefix == "/":
        prefix = None
    seen, queue, n, allt = set(), [start], 0, []
    while queue and n < MAX_PAGES:
        url = queue.pop(0)
        key = url.split("#")[0].rstrip("/")
        if key in seen:
            continue
        seen.add(key)
        try:
            final, ctype, body = fetch(url)
        except Exception as e:
            print(f"  ! {url}: {e}", file=sys.stderr)
            continue
        if "pdf" in ctype or url.lower().endswith(".pdf"):
            pdf = os.path.join(out, name, f"{n:03d}.pdf")
            open(pdf, "wb").write(body)
            subprocess.run(["pdftotext", "-layout", pdf, pdf[:-4] + ".tmp"], check=False)
            txt = open(pdf[:-4] + ".tmp", errors="replace").read() if os.path.exists(pdf[:-4] + ".tmp") else ""
            os.remove(pdf[:-4] + ".tmp") if os.path.exists(pdf[:-4] + ".tmp") else None
            links = []
        else:
            p = Text()
            p.feed(body.decode("utf-8", errors="replace"))
            txt, links = p.text(), p.links
        open(os.path.join(out, name, f"{n:03d}.txt"), "w").write(final + "\n\n" + txt)
        allt.append(f"\n\n===== {final} =====\n\n{txt}")
        n += 1
        for h in links:
            u = urllib.parse.urljoin(final, h.strip()).split("#")[0]
            pu = urllib.parse.urlparse(u)
            if SKIP.search(u.replace(".pdf", "")) or pu.scheme not in ("http", "https"):
                continue
            same = pu.netloc.replace("www.", "") == base.netloc.replace("www.", "")
            if u.lower().endswith(".pdf") and (same or re.search(r"program|projet|propos|mesure", u, re.I)):
                queue.append(u)
            elif same and ((prefix and pu.path.startswith(prefix)) or re.search(r"/(programme|projet|propositions|mesures?)(/|$)", pu.path, re.I)):
                queue.append(u)
        time.sleep(0.3)
    open(os.path.join(out, name + ".txt"), "w").write("".join(allt))
    words = sum(len(t.split()) for t in allt)
    print(f"{name}: {n} pages/PDF, {words} mots")


if __name__ == "__main__":
    cdir, out = sys.argv[1], sys.argv[2]
    only = set(sys.argv[3:])
    os.makedirs(out, exist_ok=True)
    for f in sorted(os.listdir(cdir)):
        name = f[:-5]
        if only and name not in only:
            continue
        s = open(os.path.join(cdir, f)).read()
        m = re.search(r'^programme: \{ url: "([^"]+)"', s, re.M)
        if m:
            crawl(name, m.group(1), out)
