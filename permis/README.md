# Permis B Wallonie

Application web gratuite pour préparer l'examen théorique du permis B en Wallonie. Sans compte, sans serveur, utilisable hors ligne.

## État réel (27 décembre 2026)

| | Fait | Prévu |
|---|---|---|
| Chapitres | 2 (Priorités, Vitesses) | 17 |
| Leçons | 10 | 5 par chapitre environ |
| Questions | 50, dont 45 avec image et 22 fautes graves | 500 minimum |
| Flashcards | 36 | à compléter avec chaque chapitre |

**L'application n'est pas terminée.** Tous les modes fonctionnent, mais avec cette petite banque de questions, un deuxième examen blanc reprend les mêmes questions.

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
- `js/panneaux.js` et `js/scenes.js` : dessin des panneaux et des situations
- `js/logique.js` et `js/session.js` : score, répétition espacée, planning, chrono
- `sw.js` : mode hors ligne (y ajouter chaque nouveau fichier et changer le numéro de `CACHE`)

## Tester

```
node --test 'tests/*.test.mjs'      # score, chrono, sauvegarde, doublons, images
node tools/verifier-sources.mjs     # extraits légaux retrouvés mot pour mot en ligne
node tests/navigateur.cjs           # parcours complet dans un navigateur (Playwright)
```

Police : Overpass (licence OFL, voir `fonts/LICENCE-Overpass.txt`).
