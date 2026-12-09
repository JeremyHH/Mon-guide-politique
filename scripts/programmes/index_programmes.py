"""Indexes downloaded programme texts by theme: passages (paragraphs / list items) matching each theme's keywords.

Usage: python3 -I index_programmes.py <dir> [candidat] [theme] [max]
Writes <dir>/index.json {candidat: {theme: [{url, text}]}}; with candidat (and theme), prints the passages.
"""
import json, os, re, sys

THEMES = {
    "retraites": r"retraite|pension|âge de départ|trimestres|régime par répartition|capitalisation",
    "immigration": r"immigr|migrant|étranger|asile|titre de séjour|frontière|naturalisation|regroupement familial|AME\b|OQTF|régularis|droit du sol",
    "energie": r"énergie|nucléaire|électricit|renouvelable|éolien|solaire|climat|carbone|fossile|rénovation thermique|hydrogène|transition écologique",
    "fiscalite": r"impôt|fiscal|taxe|TVA|dette|déficit|dépense publique|budget|prélèvement|ISF|héritage|succession|niche",
    "europe": r"europ|Bruxelles|traité|euro\b|Schengen|Commission|souveraineté",
    "securite": r"sécurité|police|gendarm|justice|prison|peine|délinqu|crimin|magistrat|narco|drogue|terroris|tribunal",
    "travail": r"salaire|SMIC|pouvoir d'achat|chômage|emploi|travail|temps de travail|35 heures|prix|inflation|cotisation|syndic|RSA|minimum",
    "sante": r"santé|hôpita|médecin|soins|déserts? médica|sécurité sociale|assurance maladie|infirmi|EHPAD|dépendance|psychiatr|médicament",
    "education": r"école|éducation|enseign|élève|collège|lycée|universit|étudiant|bac\b|apprentissage|formation professionnelle|recherche",
    "logement": r"logement|loyer|HLM|locat|propriétaire|immobilier|construction de|hébergement|sans-abri|APL",
    "agriculture": r"agricult|agricole|paysan|éleveur|alimentation|PAC\b|pesticide|glyphosate|pêche|ruralit|bio\b|Mercosur",
    "institutions": r"institution|référendum|RIC\b|proportionnelle|Constitution|VIe République|Assemblée|Sénat|démocratie|décentralis|élus|mandat|49\.3|citoyen",
    "defense": r"défense|armée|militaire|OTAN|Ukraine|Russie|diplomat|Afrique|guerre|dissuasion|international|Israël|Palestine|Gaza|Chine",
    "societe": r"laïcité|islamis|religi|voile|famille|natalité|fin de vie|euthanasie|IVG|égalité femmes|féminis|discrimination|culture|sport|handicap|outre-mer|PMA|GPA|jeunesse",
}


def passages(txt):
    url, out = "", []
    for block in re.split(r"\n\s*\n", txt):
        m = re.match(r"===== (\S+) =====", block.strip())
        if m:
            url = m.group(1)
            continue
        b = " ".join(block.split())
        if 40 <= len(b) <= 1500:
            out.append((url, b))
    return out


def index(d):
    idx = {}
    for f in sorted(os.listdir(d)):
        if not f.endswith(".txt"):
            continue
        name = f[:-4]
        seen, per = set(), {t: [] for t in THEMES}
        for url, b in passages(open(os.path.join(d, f), errors="replace").read()):
            if b in seen:
                continue
            seen.add(b)
            for t, rx in THEMES.items():
                if re.search(rx, b, re.I):
                    per[t].append({"url": url, "text": b})
        idx[name] = per
    json.dump(idx, open(os.path.join(d, "index.json"), "w"), ensure_ascii=False, indent=0)
    return idx


if __name__ == "__main__":
    d = sys.argv[1]
    idx = index(d)
    if len(sys.argv) == 2:
        for n, per in idx.items():
            print(f"{n:15s} " + " ".join(f"{t[:5]}:{len(v)}" for t, v in per.items()))
    else:
        n = sys.argv[2]
        themes = [sys.argv[3]] if len(sys.argv) > 3 else list(THEMES)
        mx = int(sys.argv[4]) if len(sys.argv) > 4 else 25
        VERB = re.compile(r"\b(cr[ée]er|cr[ée]ation|supprimer|suppression|instaurer|augmenter|baisser|abaisser|r[ée]tablir|interdire|garantir|porter|plafonner|rendre|lancer|recruter|construire|revaloriser|indexer|r[ée]former|sortir|rembourser|taxer|exon[ée]rer|ouvrir|fermer|limiter|doubler|tripler|ramener|nationaliser|renforcer|abroger|inscrire)\b", re.I)
        for t in themes:
            print(f"\n######## {n} / {t} ({len(idx[n][t])})")
            def score(p):
                x = p["text"]
                return -(len(re.findall(THEMES[t], x, re.I)) * 2 + len(VERB.findall(x)) * 2 + min(len(re.findall(r"\d", x)), 6) - (len(x) > 700) * 3)
            for p in sorted(idx[n][t], key=score)[:mx]:
                print(f"- [{p['url'][-50:]}] {p['text'][:450]}")
