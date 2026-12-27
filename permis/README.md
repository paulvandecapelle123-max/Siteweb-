# Permis B Wallonie

Application web gratuite pour préparer l'examen théorique du permis B en Wallonie. Sans compte, sans serveur, utilisable hors ligne.

## État réel (27 décembre 2026)

17 chapitres sur 17, 65 leçons, 510 questions (385 avec image, soit 75 %, et 113 fautes graves), 142 flashcards.

| Chapitre | Leçons | Questions | Avec image | Fautes graves |
|---|---|---|---|---|
| 1. Voie publique et usagers | 3 | 20 | 10 | 0 |
| 2. Agents, feux et marquages | 5 | 40 | 37 | 14 |
| 3. Tous les panneaux | 8 | 62 | 62 | 5 |
| 4. Les priorités | 5 | 59 | 46 | 16 |
| 5. Vitesses et distances | 5 | 50 | 38 | 26 |
| 6. Place, croisement, dépassement | 4 | 30 | 23 | 12 |
| 7. Tourner, manœuvrer, tirette | 4 | 30 | 18 | 3 |
| 8. Arrêt et stationnement | 4 | 31 | 24 | 1 |
| 9. Autoroute, tunnels, passages à niveau | 4 | 30 | 23 | 7 |
| 10. Piétons, cyclistes, enfants, zones | 6 | 50 | 40 | 18 |
| 11. Alcool, drogues, fatigue, GSM | 3 | 21 | 12 | 3 |
| 12. Feux de la voiture et météo | 3 | 23 | 13 | 3 |
| 13. Ceinture, enfants, chargement | 3 | 20 | 12 | 4 |
| 14. Documents et contrôle technique | 2 | 10 | 9 | 0 |
| 15. Accident, secours, panne | 2 | 11 | 7 | 1 |
| 16. Mécanique et éco-conduite | 2 | 11 | 7 | 0 |
| 17. Permis provisoire et la suite | 2 | 12 | 4 | 0 |
| **Total** | **65** | **510** | **385** | **113** |

Les points encore incertains sont listés dans `A_VERIFIER.md`.

## La mettre en ligne et l'ouvrir sur ton téléphone

1. Va sur **dash.cloudflare.com** et connecte-toi (le compte gratuit suffit).
2. Clique sur **Workers & Pages**, puis **Create**, puis **Import a repository**. Choisis ce dépôt GitHub.
3. Remplis : **Project name** = `permis-b`, **Root directory** = `permis`, **Build command** = vide, **Deploy command** = `npx wrangler deploy`.
4. Dans les réglages de branche, choisis celle qui contient le dossier `permis`.
5. Clique sur **Deploy**. Après une minute, tu reçois une adresse qui finit par `.workers.dev`.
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
- `data/lecons/`, `data/cartes.json`, `data/chapitres.json` : leçons, flashcards, liste des chapitres
- `js/panneaux.js`, `js/panneaux-traces.js` et `js/scenes.js` : dessin des panneaux et des situations
- `js/logique.js` et `js/session.js` : score, répétition espacée, planning, chrono
- `sw.js` : mode hors ligne (y ajouter chaque nouveau fichier et changer le numéro de `CACHE`)

## Tester

```
node --test 'tests/*.test.mjs'      # score, chrono, sauvegarde, doublons, images
node tools/verifier-sources.mjs     # extraits cités retrouvés mot pour mot en ligne
node tests/navigateur.cjs           # parcours complet dans un navigateur (Playwright)
```

Police : Overpass (licence OFL, voir `fonts/LICENCE-Overpass.txt`).
