# Programmes des candidats : téléchargement et index

Outils utilisés pour remplir les positions à partir des programmes officiels (lien `programme:` de chaque fiche). Les textes téléchargés restent en local dans `.programmes/` (ignoré par Git) : seules les positions rédigées et sourcées sont publiées.

```sh
# 1. Télécharger chaque programme (page, sous-pages du programme, PDF liés) et en extraire le texte
python3 -I scripts/programmes/crawl_programmes.py data/elections/presidentielle-2027/candidats .programmes [candidat ...]

# 2. Index par thème (nombre de passages par candidat et par thème, écrit .programmes/index.json)
python3 -I scripts/programmes/index_programmes.py .programmes

# 3. Lire les mesures d'un candidat, classées par thème (phrases qui énoncent une mesure)
python3 -I scripts/programmes/mesures.py .programmes attal 6 200
URLF='programme-2022' python3 -I scripts/programmes/mesures.py .programmes asselineau   # filtrer par page source

# Autres lectures : titres et listes page par page, contexte autour d'un mot
python3 -I scripts/programmes/pages.py .programmes polony 15 200 'projet/[a-z-]+$'
PROGRAMMES_DIR=.programmes python3 -I scripts/programmes/ctx.py melenchon "OTAN" 2 150 300

# 4. Reporter les positions rédigées (un JSON par candidat) dans les fiches YAML
python3 -I scripts/programmes/apply_positions.py . <dossier_json> [candidat ...]
```

Format du JSON d'un candidat : `{"_src": {"titre", "url", "date"?, "anterieur"?}, "<thème>": {"texte", "mesures": [...], "url"?}}`. Un thème donné remplace la position existante (statut `verifie`, source = la page du programme) ; les autres sont conservés. `date` par défaut : la date de consultation codée dans le script ; `anterieur` pour un programme d'une présidentielle précédente.

Les pages construites en JavaScript livrent peu de texte au téléchargement (voir le nombre de mots affiché) : les lire à la main.
