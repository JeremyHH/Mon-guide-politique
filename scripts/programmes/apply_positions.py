"""Writes positions extracted from programmes into the candidate YAML files.

Usage: python3 -I apply_positions.py <repo> <pos_dir> [candidat ...]
<pos_dir>/<candidat>.json: {"_src": {"titre", "url"}, "<theme>": {"texte", "mesures": [...], "url"?: page}, ...}
Themes given replace the existing position (source = programme page, verified 9 December 2026);
themes not given keep the existing one. Rewrites the whole positions block, themes in the election's order.
"""
import datetime, json, os, re, sys
import yaml

DATE = "2026-12-09"


def q(s):
    return json.dumps(s, ensure_ascii=False)


def dump_position(p):
    if p is None:
        return " null\n"
    out = "\n"
    out += f"    texte: {q(p['texte'])}\n"
    if p.get("mesures"):
        out += "    mesures:\n" + "".join(f"      - {q(m)}\n" for m in p["mesures"])
    out += f"    statut: {p['statut']}\n"
    if p.get("anterieur"):
        out += f"    anterieur: {q(p['anterieur'])}\n"
    s = p.get("source")
    if s:
        d = s["date"]
        d = d.isoformat() if isinstance(d, (datetime.date, datetime.datetime)) else str(d)
        out += f"    source:\n      titre: {q(s['titre'])}\n      url: {q(s['url'])}\n      date: {d}\n"
    return out


def main():
    repo, pdir = sys.argv[1], sys.argv[2]
    only = sys.argv[3:]
    edir = os.path.join(repo, "data/elections/presidentielle-2027")
    themes = [t["id"] for t in yaml.safe_load(open(os.path.join(edir, "election.yaml")))["themes"]]
    names = only or [f[:-5] for f in sorted(os.listdir(pdir)) if f.endswith(".json")]
    for n in names:
        new = json.load(open(os.path.join(pdir, n + ".json")))
        src = new.pop("_src")
        unknown = set(new) - set(themes)
        assert not unknown, (n, unknown)
        path = os.path.join(edir, "candidats", n + ".yaml")
        text = open(path).read()
        old = yaml.safe_load(text).get("positions") or {}
        block = "positions:\n"
        for t in themes:
            if t in new:
                p = new[t]
                pos = {"texte": p["texte"], "mesures": p.get("mesures", []), "statut": "verifie",
                       "source": {"titre": src["titre"], "url": p.get("url", src["url"]), "date": src.get("date", DATE)}}
                if src.get("anterieur"):
                    pos["anterieur"] = src["anterieur"]
            elif t in old:
                pos = old[t]
            else:
                continue
            block += f"  {t}:" + dump_position(pos)
        m = re.search(r"^positions:\n(?:(?:[ \t].*|)\n)*", text, re.M)
        assert m, n
        rest = text[m.end():]
        text = text[:m.start()] + block + rest
        yaml.safe_load(text)  # still valid
        open(path, "w").write(text)
        print(f"{n}: {len(new)} thèmes depuis le programme, {sum(1 for t in themes if t not in new and t in old)} gardés")


main()
