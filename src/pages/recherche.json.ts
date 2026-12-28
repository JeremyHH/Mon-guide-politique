// Index de recherche du site, généré au build (le site est statique : la recherche se fait dans le navigateur).
import type { APIRoute } from "astro";
import { RUBRIQUES } from "../lib/config";
import { elections, candidatsDe, fiches, nomComplet, slugCandidat } from "../lib/data";

type Entree = { t: string; s: string; u: string; x: string };

const propre = (texte = "") =>
  texte
    .replace(/<[^>]+>/g, " ")
    .replace(/[#*_>`[\]()|]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

export const GET: APIRoute = async () => {
  const entrees: Entree[] = [
    { t: "Le budget de l'État", s: "Comprendre", u: "/budget-etat", x: "budget État dépenses missions recettes impôts TVA impôt sur le revenu déficit dette loi de finances 2026 projet 2027" },
    { t: "Méthode et corrections", s: "Le site", u: "/methode", x: "méthode neutralité sources corrections photos logos coche seule candidature groupement" },
  ];

  const rubriques: ("voter" | "institutions")[] = RUBRIQUES.institutions ? ["voter", "institutions"] : ["voter"];
  for (const r of rubriques) {
    entrees.push({ t: r === "voter" ? "Le guide du vote" : "Les institutions", s: r === "voter" ? "Voter" : "Institutions", u: `/${r}`, x: "" });
    for (const f of await fiches(r)) {
      entrees.push({ t: f.data.titre, s: r === "voter" ? "Voter" : "Institutions", u: `/${r}/${f.id.split("/")[1]}`, x: propre(`${f.data.resume ?? ""} ${f.body ?? ""}`).slice(0, 4000) });
    }
  }

  for (const e of await elections()) {
    const base = `/elections/${e.id}`;
    entrees.push({ t: `${e.data.nom} : les candidats`, s: "Élection", u: base, x: propre(`${e.data.resume} ${e.data.introCandidats}`) });
    entrees.push({ t: `${e.data.nom} : le calendrier`, s: "Élection", u: `${base}/calendrier`, x: propre(e.data.calendrier.map((c) => `${c.quand} ${c.quoi}`).join(" ")) });
    entrees.push({ t: "Comparer les positions", s: e.data.menu ?? e.data.nom, u: `${base}/comparer`, x: e.data.themes.map((t) => t.nom).join(" ") });
    for (const c of await candidatsDe(e)) {
      const nom = nomComplet(c);
      const u = `${base}/candidats/${slugCandidat(c)}`;
      entrees.push({ t: nom, s: c.data.parti, u, x: propre(`${c.data.bio} ${c.data.biographie ?? ""}`) });
      for (const th of e.data.themes) {
        const p = c.data.positions[th.id];
        if (!p) continue;
        entrees.push({ t: `${nom} · ${th.nom}`, s: `Position · ${c.data.parti}`, u: `${u}#positions`, x: propre(`${th.nom} ${p.texte} ${(p.mesures ?? []).join(" ")}`) });
      }
    }
  }

  return new Response(JSON.stringify(entrees), { headers: { "Content-Type": "application/json; charset=utf-8" } });
};
