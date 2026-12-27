# Permis B Wallonie

Application web gratuite pour préparer l'examen théorique du permis B en Wallonie. Sans compte, sans serveur, utilisable hors ligne.

## État réel (27 décembre 2026)

17 chapitres sur 17, 65 leçons, 784 questions (729 avec image, soit 93 %, et 137 fautes graves), 142 flashcards.

Images des questions : 233 avec une vraie photo, 291 avec une scène en 3D, 169 avec un panneau ou un feu dessiné devant un décor, 36 avec un schéma simple, 55 sans image.

| Chapitre | Leçons | Questions | Avec image | Fautes graves |
|---|---|---|---|---|
| 1. Voie publique et usagers | 3 | 24 | 21 | 0 |
| 2. Agents, feux et marquages | 5 | 55 | 54 | 17 |
| 3. Tous les panneaux | 8 | 156 | 156 | 9 |
| 4. Les priorités | 5 | 74 | 68 | 17 |
| 5. Vitesses et distances | 5 | 90 | 83 | 36 |
| 6. Place, croisement, dépassement | 4 | 42 | 39 | 14 |
| 7. Tourner, manœuvrer, tirette | 4 | 34 | 26 | 3 |
| 8. Arrêt et stationnement | 4 | 50 | 47 | 1 |
| 9. Autoroute, tunnels, passages à niveau | 4 | 46 | 46 | 9 |
| 10. Piétons, cyclistes, enfants, zones | 6 | 66 | 59 | 19 |
| 11. Alcool, drogues, fatigue, GSM | 3 | 25 | 21 | 4 |
| 12. Feux de la voiture et météo | 3 | 36 | 34 | 3 |
| 13. Ceinture, enfants, chargement | 3 | 29 | 26 | 4 |
| 14. Documents et contrôle technique | 2 | 10 | 9 | 0 |
| 15. Accident, secours, panne | 2 | 17 | 16 | 1 |
| 16. Mécanique et éco-conduite | 2 | 18 | 18 | 0 |
| 17. Permis provisoire et la suite | 2 | 12 | 6 | 0 |
| **Total** | **65** | **784** | **729** | **137** |

La comparaison avec le recueil de 675 questions est dans `COMPARAISON_675.md`.

Les points encore incertains sont listés dans `A_VERIFIER.md`.

## La mettre en ligne et l'ouvrir sur ton téléphone

1. Va sur **dash.cloudflare.com** et connecte-toi (le compte gratuit suffit).
2. Clique sur **Workers & Pages**, puis **Create**, puis **Import a repository**. Choisis ce dépôt GitHub.
3. Remplis : **Project name** = `permis-b`, **Build command** = vide, **Deploy command** = `cd permis && npx wrangler deploy`. Éteins **Enable Preview builds**. Clique sur **Deploy**.
4. Si le premier essai échoue avec « can't cd to permis », c'est normal : Cloudflare a pris la branche `main`. Va dans **Settings**, **Build**, **Branch control** et choisis la branche qui contient le dossier `permis`. Laisse **Root directory** sur `/`.
5. La mise en ligne démarre à la modification suivante de cette branche. Tu reçois une adresse qui finit par `.workers.dev`.
6. Ouvre cette adresse sur ton téléphone.
   - **iPhone (Safari)** : bouton Partager, puis « Sur l'écran d'accueil ».
   - **Android (Chrome)** : menu ⋮, puis « Installer l'application ».
7. Ouvre l'application une première fois avec internet. Ensuite, elle marche aussi sans connexion.

L'adresse est publique : toute personne qui l'a peut ouvrir l'application. Ta progression, elle, reste sur ton téléphone.

Les noms des boutons de Cloudflare peuvent changer un peu.

## La lancer sur un ordinateur

Ouvrir `index.html` d'un double-clic ne suffit pas. Il faut un petit serveur local :

1. Installe Python depuis python.org si tu ne l'as pas.
2. Ouvre un terminal dans le dossier `permis`.
3. Tape `python3 -m http.server 8000` (sous Windows : `py -m http.server 8000`).
4. Ouvre `http://localhost:8000` dans ton navigateur.

## Où se trouve quoi

- `data/questions/04.json` : les questions du chapitre 4 (un fichier par chapitre)
- Chaque leçon a un champ `base` (questions expliquées dans le texte principal) et `details` (points ajoutés, avec les questions qu'ils expliquent). Un test vérifie que les 784 questions y sont toutes.
- `data/lecons/`, `data/cartes.json`, `data/chapitres.json` : leçons, flashcards, liste des chapitres
- `js/panneaux.js`, `js/panneaux-traces.js` et `js/scenes.js` : dessin des panneaux et des situations
- `img/photos/` et `js/photos.js` : vraies photos de Wikimedia Commons, avec auteur et licence (page « Crédits des photos » des réglages)
- `img/3d/` : véhicules, piétons et décors calculés en 3D pour l'application
- `js/logique.js` et `js/session.js` : score, répétition espacée, planning, chrono
- `sw.js` : mode hors ligne (y ajouter chaque nouveau fichier et changer le numéro de `CACHE` ; si une image est remplacée sous le même nom, changer aussi `CACHE_IMAGES`)

## Tester

```
node --test 'tests/*.test.mjs'      # score, chrono, sauvegarde, doublons, images
node tools/verifier-sources.mjs     # extraits cités retrouvés mot pour mot en ligne
node tests/navigateur.cjs           # parcours complet dans un navigateur (Playwright)
```

Police : Overpass (licence OFL, voir `fonts/LICENCE-Overpass.txt`).
