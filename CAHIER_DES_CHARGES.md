# Cahier des Charges - Projet HTML / CSS : Kino Lille

## 1. Définition du projet
* **Nom du site :** Kino Lille
* **Éditeur du site (fictif) :** Association culturelle *Kino Lille*, salle de cinéma indépendant art & essai et ciné-club situé au 14 Rue Léon Gambetta à Lille (quartier Wazemmes).
* **Auteur :** SEDDIK Mohamed-Anis (L1 Informatique)
* **Formation :** École du Numérique (EDN) - Université Catholique de Lille (Projet Techno Web encadré par Faiza AJMI).

## 2. Objet du site
Présenter la programmation mensuelle d'un ciné-club indépendant lillois et proposer aux membres une véritable archive cinématographique interactive :
* Découvrir la programmation 35mm et 4K restaurée à l'affiche ;
* Rechercher des films et consulter leurs bandes-annonces grâce à l'**API TMDB** ;
* Gérer une **Watchlist** personnelle de films à voir ;
* Publier et lire des **critiques de films** enregistrées en base de données ;
* **Voter** pour le film projeté lors de la prochaine séance mensuelle.

## 3. Public visé
* Étudiants de la métropole lilloise (tarif préférentiel à 5 €).
* Cinéphiles amateurs de cinéma de patrimoine, de copies restaurées et de projections-débats en VOSTFR.

## 4. Charte graphique
* **Direction artistique :** Esthétique sobre de salle de projection inspirée de *MUBI* et de la *Criterion Collection*.
* **Palette de couleurs :**
  * Noir mat (`#090908`) et gris anthracite (`#131311`) pour le fond et les cartes ;
  * Blanc cassé (`#f2efe9`) pour les textes principaux ;
  * Gris pierre (`#8e8980`) pour les métadonnées ;
  * Rouge cinéma (`#e03424`) en accent ponctuel (indicateur de séance, barre active, soulignement).
* **Typographie (Google Fonts) :**
  * Titres et noms de films : `Cormorant Garamond` (serif éditorial italique) ;
  * Textes courants : `Inter` ;
  * Métadonnées techniques (`35MM`, `VOSTFR`, notes TMDB, horaires) : `IBM Plex Mono`.

## 5. Organisation du site (5 pages)
1. **`index.html` (Programme)** : Hero plein écran avec diaporama interactif (`01 / 04`), bande-annonce en fenêtre modale et grille 4 colonnes de la sélection du mois avec filtres.
2. **`archives.html` (Archives & Watchlist)** : Catalogue complet, recherche en direct via l'API TMDB et vue dédiée à la Watchlist de l'utilisateur.
3. **`critiques.html` (Critiques)** : Lecture des critiques publiées par les membres et formulaire pour enregistrer un nouvel avis en base de données.
4. **`vote.html` (Vote & Salle)** : Scrutin interactif pour la prochaine séance (avec pourcentages mis à jour en temps réel) + informations pratiques (adresse, horaires, tarifs).
5. **`credits.html` (Crédits & Mentions légales)** : Présentation de l'éditeur fictif, objet du site, nom de l'auteur, sources citées et mentions légales (loi du 21 juin 2004).

## 6. Choix techniques (Standards & Complexité)
* **HTML5 sémantique** (`header`, `nav`, `main`, `section`, `article`, `aside`, `dialog`, `footer`) respectant les règles de nommage (minuscules, sans accents) et les standards W3C.
* **CSS3** : Flexbox, CSS Grid, Media Queries (responsive mobile/tablette/desktop), **menu déroulant en CSS pur** (`:hover`), transitions fluides.
* **JavaScript & Données** : diaporama `01 / 04` avec **aperçu vidéo en arrière-plan** et **extrait au survol des cartes** (façon Netflix), fenêtre modale native `<dialog>`, appels `fetch()` vers l'**API TMDB** et connecteur base de données **Supabase** (avec secours automatique en `localStorage` pour garantir un fonctionnement hors-ligne).
