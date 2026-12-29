import { getCollection } from "astro:content";
import { elections, candidatsDe, parNom } from "./data";

/** Partis présentés sur « Les partis politiques » et leurs fiches : ceux qui ont un groupe au Parlement
 *  ou un candidat déclaré à la prochaine élection (hors sans étiquette et divers). */
export type Chambre = Awaited<ReturnType<typeof getCollection<"parlement">>>[number]["data"];
export type Groupe = Chambre["groupes"][number];

export const total = (g: Groupe) => g.membres + g.apparentes + g.rattaches;
export const slugParti = (nom: string) =>
  nom.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const SANS_PARTI = new Set(["Sans étiquette", "Divers droite", "Divers gauche", "Divers centre"]);

export async function chambres() {
  const c = Object.fromEntries((await getCollection("parlement")).map((x) => [x.id, x.data])) as Record<"assemblee" | "senat", Chambre>;
  return { AN: c.assemblee, SE: c.senat };
}

export async function listePartis() {
  const { AN, SE } = await chambres();
  // Candidats de la prochaine élection (la même que dans le menu).
  const election = (await elections()).find((e) => +e.data.date >= Date.now() - 86400000 * 30);
  const candidats = election ? (await candidatsDe(election)).sort(parNom) : [];
  // Candidatures retirées : sans page, citées en texte simple.
  const retires = election
    ? (await getCollection("candidats", (c) => c.id.startsWith(election.id + "/") && c.data.statut === "retire")).sort(parNom)
    : [];
  const noms = new Set<string>();
  for (const c of [AN, SE]) for (const g of c.groupes) g.partis.forEach((p) => noms.add(p));
  for (const c of candidats) if (!SANS_PARTI.has(c.data.parti)) noms.add(c.data.parti);

  const groupeDe = (c: Chambre, parti: string) => c.groupes.filter((g) => g.partis.includes(parti));
  const poids = (l: Groupe[]) => l.reduce((n, g) => n + total(g), 0);
  const partis = [...noms].map((nom) => ({
    nom,
    slug: slugParti(nom),
    an: groupeDe(AN, nom),
    se: groupeDe(SE, nom),
    declares: candidats.filter((c) => c.data.parti === nom),
    retires: retires.filter((c) => c.data.parti === nom),
  }));
  // Par sièges à l'Assemblée, puis au Sénat, puis par nom.
  partis.sort((a, b) => poids(b.an) - poids(a.an) || poids(b.se) - poids(a.se) || a.nom.localeCompare(b.nom, "fr"));
  return { AN, SE, election, partis };
}
export type Parti = Awaited<ReturnType<typeof listePartis>>["partis"][number];
