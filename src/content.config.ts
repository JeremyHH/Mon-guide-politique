import { defineCollection } from "astro:content";
import { glob, file } from "astro/loaders";
import { z } from "astro/zod";

const source = z.object({
  titre: z.string().min(3),
  url: z.string().url(),
  date: z.coerce.date(),
});

// Sources des positions reprises d'un programme précédent : au plus un an avant la dernière présidentielle (10 avril 2022).
const SOURCE_ANTERIEURE_MIN = new Date("2021-04-10");

// Une position « verifie » doit obligatoirement citer une source datée.
const position = z
  .object({
    texte: z.string().min(5),
    statut: z.enum(["verifie", "a_verifier"]),
    source: source.optional(),
    // Position reprise d'un programme antérieur (ex. « Présidentielle 2022 »), faute de position actuelle.
    anterieur: z.string().optional(),
    // Mesures précises du programme sur ce thème (une phrase chacune), de la même source que la position.
    mesures: z.array(z.string().min(5)).max(8).default([]),
  })
  .refine((p) => p.statut !== "verifie" || p.source, {
    message: "Une position vérifiée doit avoir une source (titre, url, date).",
  })
  .refine((p) => !p.anterieur || (p.source && p.source.date >= SOURCE_ANTERIEURE_MIN), {
    message: "Une position reprise d'un programme précédent doit dater d'au plus un an avant la dernière présidentielle (10 avril 2021).",
  });

/* ---------- Élections : un dossier par scrutin dans data/elections/<id>/ ---------- */

const elections = defineCollection({
  loader: glob({
    pattern: "*/election.yaml",
    base: "./data/elections",
    generateId: ({ entry }) => entry.split("/")[0],
  }),
  schema: z.object({
    nom: z.string(),
    menu: z.string().optional(),
    type: z.enum(["presidentielle", "legislatives", "senatoriales", "municipales", "departementales", "regionales", "europeennes", "referendum"]),
    date: z.coerce.date(),
    libelleDate: z.string(),
    resume: z.string(),
    miseAJour: z.coerce.date(),
    introCandidats: z.string(),
    themes: z.array(z.object({ id: z.string(), nom: z.string() })).min(1),
    calendrier: z
      .array(
        z.object({
          date: z.coerce.date(),
          quand: z.string(),
          quoi: z.string(),
          phase: z.enum(["candidatures", "campagne", "vote", "apres"]).default("candidatures"),
          indicatif: z.boolean().default(false),
        }),
      )
      .default([]),
    sourcesCalendrier: z.array(z.object({ titre: z.string(), url: z.string().url() })).default([]),
    autres: z.array(z.string()).default([]),
  }),
});

// id = "<election>/<candidat>", ex. "presidentielle-2027/attal".
const candidats = defineCollection({
  loader: glob({
    pattern: "*/candidats/*.yaml",
    base: "./data/elections",
    generateId: ({ entry }) => entry.replace("/candidats/", "/").replace(/\.yaml$/, ""),
  }),
  schema: z.object({
    prenom: z.string(),
    nom: z.string(),
    parti: z.string(),
    statut: z.enum(["declare", "primaire", "parrainages_valides", "retire"]),
    declaration: z.coerce.date().optional(),
    bio: z.string(),
    // Investi ou soutenu par un parti disposant d'un groupe à l'Assemblée nationale ou au Sénat,
    // ou d'élus au Parlement européen (voir la page Méthode). Sert uniquement à grouper les cartes.
    representation: z.boolean().default(false),
    // Victoire à une primaire (scrutin ouvert à plusieurs candidats, pas une simple validation par les adhérents).
    vainqueurPrimaire: z
      .object({
        nom: z.string(),
        date: z.coerce.date(),
        resultat: z.string().optional(),
        source: z.object({ titre: z.string(), url: z.string().url() }),
      })
      .optional(),
    // Site officiel : de campagne si possible, sinon du parti ou du mouvement qui soutient la candidature.
    site: z.object({ url: z.string().url(), type: z.enum(["campagne", "parti", "mouvement"]) }).optional(),
    // Programme publié par le candidat (ou son parti) : page officielle, pas un résumé de presse.
    // partiel = une partie seulement (livret thématique, plateforme encore ouverte). Absent = rien de publié.
    programme: z
      .object({ url: z.string().url(), titre: z.string(), partiel: z.boolean().default(false), verifie: z.coerce.date() })
      .optional(),
    // Clés = identifiants des thèmes de l'élection (vérifié dans src/lib/data.ts).
    positions: z.record(z.string(), position.nullable()),
    analyses: z.array(z.object({ titre: z.string(), resume: z.string(), source })).default([]),
    // Profil
    naissance: z.object({ date: z.coerce.date(), lieu: z.string() }).optional(),
    biographie: z.string().optional(),
    fonctions: z.array(z.object({ intitule: z.string(), periode: z.string() })).default([]),
    // Curriculum vitae hors mandats électifs : formation et expériences professionnelles.
    cv: z
      .object({
        etudes: z.array(z.object({ diplome: z.string(), etablissement: z.string().optional(), annee: z.number().optional() })).default([]),
        // Saisies de la plus ancienne à la plus récente ; affichées de la plus récente à la plus ancienne.
        experiences: z.array(z.object({ poste: z.string(), employeur: z.string().optional(), periode: z.string().optional() })).default([]),
      })
      .optional(),
    // Ouvrages écrits par le candidat (les plus récents d'abord) ; bibliographieTotal si la liste est tronquée.
    bibliographie: z.array(z.object({ titre: z.string(), annee: z.number(), editeur: z.string().optional(), coauteurs: z.string().optional() })).default([]),
    bibliographieTotal: z.number().optional(),
    resultats: z.array(z.object({ annee: z.number(), scrutin: z.string(), resultat: z.string() })).default([]),
    // Condamnations pénales uniquement ; « definitive » = plus aucun recours possible.
    condamnations: z
      .array(
        z.object({
          date: z.string(),
          juridiction: z.string(),
          motif: z.string(),
          peine: z.string(),
          statut: z.enum(["definitive", "non_definitive", "non_precise"]),
          detail: z.string().optional(),
        }),
      )
      .default([]),
    procedures: z.array(z.string()).default([]),
    photo: z
      .object({ fichier: z.string(), auteur: z.string(), licence: z.string(), licenceUrl: z.string().url(), source: z.string().url(), annee: z.number() })
      .optional(),
    campagne: z
      .array(
        z.object({
          date: z.coerce.date(),
          quand: z.string(),
          type: z.enum(["annonce", "designation", "debat", "meeting", "programme", "parti", "justice"]),
          quoi: z.string(),
          source: z.object({ titre: z.string(), url: z.string().url() }),
        }),
      )
      .default([]),
    tournee: z
      .array(
        z.object({
          date: z.coerce.date(),
          quand: z.string(),
          lieu: z.string(),
          type: z.enum(["meeting", "deplacement", "salon", "debat"]),
          quoi: z.string(),
          source: z.object({ titre: z.string(), url: z.string().url() }),
        }),
      )
      .default([]),
    // Budget / chiffrage du programme publié par le candidat (null = pas de chiffrage publié à ce jour).
    budget: z
      .object({
        date: z.coerce.date(),
        titre: z.string(),
        resume: z.string(),
        chiffres: z.array(z.object({ libelle: z.string(), valeur: z.string() })).default([]),
        source: z.object({ titre: z.string(), url: z.string().url() }),
        evaluations: z.array(z.object({ organisme: z.string(), conclusion: z.string(), date: z.coerce.date(), source: z.object({ titre: z.string(), url: z.string().url() }) })).default([]),
      })
      .nullable()
      .optional(),
    // Soutiens publics de personnalités connues à la candidature 2027 (déclarations explicites, sourcées).
    soutiens: z
      .array(
        z.object({
          nom: z.string(),
          qualite: z.string(),
          portee: z.enum(["national", "international"]),
          date: z.coerce.date(),
          source: z.object({ titre: z.string(), url: z.string().url() }),
        }),
      )
      .optional(),
    // Apparitions récentes du candidat lui-même (interviews, débats, émissions, tribunes signées).
    medias: z
      .array(
        z.object({
          date: z.coerce.date(),
          media: z.string(),
          type: z.enum(["interview", "debat", "emission", "tribune"]),
          titre: z.string(),
          url: z.string().url(),
        }),
      )
      .default([]),
    sourcesProfil: z.array(z.object({ titre: z.string(), url: z.string().url() })).default([]),
  }),
});

const quiz = defineCollection({
  loader: glob({
    pattern: "*/quiz.yaml",
    base: "./data/elections",
    generateId: ({ entry }) => entry.split("/")[0],
  }),
  schema: z.object({
    questions: z.array(
      z.object({
        id: z.string(),
        theme: z.string(),
        affirmation: z.string(),
        // Position estimée de chaque candidat, de -2 (pas du tout d'accord) à +2.
        positions: z.record(z.string(), z.number().int().min(-2).max(2)),
      }),
    ),
  }),
});

const scrutins = defineCollection({
  loader: file("./data/scrutins.yaml"),
  schema: z.object({
    nom: z.string(),
    elu: z.string(),
    duree: z.string(),
    mode: z.string(),
    prochaine: z.string(),
    election: z.string().optional(),
  }),
});

/* ---------- Parlement : groupes politiques de l'Assemblée et du Sénat ---------- */

const parlement = defineCollection({
  loader: file("./data/parlement.yaml"),
  schema: z.object({
    nom: z.string(),
    sieges: z.number().int().positive(),
    vacants: z.number().int().min(0),
    nonInscrits: z.number().int().min(0),
    source: z.object({ titre: z.string(), url: z.string().url() }),
    releve: z.coerce.date(),
    groupes: z.array(
      z.object({
        sigle: z.string(),
        couleur: z.string().regex(/^#[0-9a-f]{6}$/i),
        nom: z.string(),
        membres: z.number().int().min(0),
        apparentes: z.number().int().min(0).default(0),
        rattaches: z.number().int().min(0).default(0),
        partis: z.array(z.string()),
      }),
    ).min(1),
  }).refine(
    (c) => c.groupes.reduce((n, g) => n + g.membres + g.apparentes + g.rattaches, 0) + c.nonInscrits + c.vacants === c.sieges,
    { message: "Groupes + non-inscrits + sièges vacants ≠ nombre de sièges" },
  ),
});

/* ---------- Fiches pédagogiques (Markdown) ---------- */

const fiches = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/fiches" }),
  schema: z.object({
    titre: z.string(),
    resume: z.string(),
    rubrique: z.enum(["institutions", "voter"]),
    ordre: z.number(),
    miseAJour: z.coerce.date(),
    sources: z.array(z.object({ titre: z.string(), url: z.string().url() })).min(1),
  }),
});

export const collections = { elections, candidats, quiz, scrutins, fiches, parlement };
