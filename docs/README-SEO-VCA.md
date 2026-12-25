# SEO « formation VCA Base » — ce qui a été fait et plan d'action (3 décembre 2026)

Objectif : faire apparaître https://wisysafety.be/formation-vca-base.html dans le **top 3 à 5 de Google Belgique**
pour « formation vca base » (et ses variantes : « formation VCA Bruxelles », « VCA de base », « examen VCA », « B-VCA »).

> **À savoir honnêtement.** Le contenu et la technique du site sont maintenant au niveau des meilleurs concurrents, et
> au-dessus sur plusieurs points. Mais Google classe aussi selon la **notoriété** du site (liens d'autres sites, avis,
> fiche Google, ancienneté). Le domaine ne sert le nouveau site que depuis le 22/10/2026 : comptez **2 à 6 mois** et les
> actions de la partie 3, que vous seul pouvez faire. Aucun prestataire sérieux ne peut garantir une position.

---

## 1. Ce que font les concurrents (relevé du 03/12/2026)

| Concurrent | Prix affiché | Dates | Points forts | Faiblesses |
|---|---|---|---|---|
| Vinçotte Academy | dès 263 € HTVA | 24 sessions, places en direct | marque connue, 3 langues, plusieurs villes | pas de FAQ, pas de Bruxelles-centre |
| ECS (e-c-s.be) | 250 € HTVA | ~35 sessions (tableau parfois périmé) | « 27 000 participants/an », logos clients | textes « lorem ipsum » oubliés, fautes |
| MT Prevention | dès 200 € HTVA | dates sans année | prix d'appel bas, examen en 19 langues | durée contradictoire (1 jour / 8 h), titre « Ajoutez votre titre ici » oublié |
| Training Solutions, ProCode | annonces payantes Google | — | publicité | page VCA introuvable (404) / pas de page dédiée |
| Constructiv, SPF Emploi, IFAPME | — | calendriers | sites d'autorité | ne vendent pas la formation à Bruxelles |

**Aucun** n'a : une FAQ complète, un comparatif B-VCA / VOL-VCA, le programme officiel question par question, des
sources officielles citées, la réservation avec confirmation immédiate, ni le paiement sur place. **Wisy Safety a
tout cela maintenant.** Ce qui manque encore à Wisy face à eux : **le prix** (voir 3.1).

## 2. Ce qui a été fait sur le site

### Page VCA Base (`formation-vca-base.html`)
- **Titre Google** : « Formation VCA Base à Bruxelles – 1 jour, examen inclus | Wisy Safety » (mot-clé en tête, bénéfices visibles dans le résultat).
- **Description Google** : 1 jour, 300 € TVAC, examen inclus, places limitées, inscription en ligne, paiement le jour de l'examen (17/12/2026 ; plus de virement).
- **Hero** : pastille « Prochaine session : dimanche 6 décembre 2026 · 5 places disponibles sur 5 » lue EN DIRECT dans la
  feuille de réservation (rien n'est écrit en dur) ; « Paiement sur place, le jour de la formation » remplace « Tarif en cours de préparation » dans les points forts.
- **Nouvelle section « VCA Base ou VCA Ligne hiérarchique : lequel choisir ? »** : tableau comparatif (public, examen,
  seuil, validité) — répond à une recherche fréquente et renforce le lien vers la page VOL-VCA.
- **« Pourquoi suivre votre formation VCA Base chez Wisy Safety ? »** : 6 atouts réels (places limitées réservées en direct,
  formation + examen, aucun paiement en ligne, programme calqué sur l'examen, centre à Anderlecht, équipe joignable).
- **FAQ : 12 → 18 questions** (obligatoire ?, différence avec le VOL-VCA, nombre de questions, payer à l'avance ?,
  nombre de places, vérifier un diplôme) — toutes sourcées, aucune promesse inventée.
- « Page mise à jour le 3 décembre 2026 » (signal de fraîcheur, identique au `<lastmod>` du sitemap — test automatique).
- Tout est traduit dans les **10 langues** du site.

### Données structurées (ce que Google lit en coulisses)
- **Formation (Course)** : autres noms (« VCA de base », « B-VCA »), mode présentiel au centre d'Anderlecht, durée 1 jour,
  diplôme visé, programme officiel (4 chapitres, 12 sujets), offre « payante » **sans prix inventé**.
- **Sessions réelles** : chaque date de la feuille de réservation est décrite à Google (`EducationEvent` : date, lieu,
  places restantes, lien de réservation) — 10 prochaines dates, mises à jour automatiquement.
- **FAQ** : les 18 questions affichées sont déclarées à Google et aux assistants IA (`FAQPage`).
- **Organisation** : dénomination légale « Wisy Safety ASBL » et n° de TVA (affichés sur le site).
- **Chaque page** : un nœud « page web » qui la relie au site, à son fil d'Ariane et à son image de partage.

### Version néerlandaise indexable : https://wisysafety.be/vca-basis-opleiding.html
- Même page, **servie directement en néerlandais** (titre « VCA Basis opleiding Brussel – 1 dag, examen inbegrepen »,
  description, textes, FAQ, comparatif, données Google en néerlandais). Google peut enfin la classer sur
  « VCA basis opleiding », « VCA opleiding Brussel », « VCA examen »… (avant, il ne voyait que le français).
- Reliée à la page française par des balises **hreflang** (fr-BE ↔ nl-BE) : Google montre la bonne version selon la langue.
- Choisir « NL » sur la page française ouvre la page néerlandaise, et « FR » sur la page néerlandaise ramène à la française.
- **Jamais éditée à la main** : `node scripts/build-seo.js` la régénère depuis la page française et les traductions
  (un changement de texte français ou néerlandais s'y reporte automatiquement).
- À faire relire par un néerlandophone (les traductions existaient déjà sur le site, elles sont maintenant visibles par Google).

### Reste du site
- Titres Google enrichis (10 langues) : accueil (« Formations sécurité et VCA à Bruxelles »), catalogue, nacelles (PEMP),
  BEPS premiers secours, agenda. Descriptions réécrites : accueil, catalogue (CP3 ajouté), agenda, article « coût VCA »
  (ne se termine plus par « tarif en cours de préparation »).
- Sitemap : date de mise à jour réelle sur les 6 pages modifiées.

### Mesures (Lighthouse mobile, même serveur local, avant → après)
Page VCA Base : performance 91 → 90 (écart de mesure), **accessibilité 100, bonnes pratiques 100, SEO 100** ; CLS 0 ;
blocage du navigateur (TBT) 20 ms → 10–30 ms. En conditions réelles, le contenu principal s'affiche dès le premier rendu.

## 3. Plan d'action — ce que VOUS devez faire (par ordre d'impact)

### 3.1 Cette semaine
1. **Publier** : valider (commit) puis fusionner la branche sur `main` → le site en ligne est mis à jour.
2. **Google Search Console** (gratuit, indispensable) : https://search.google.com/search-console
   (demandez aussi l'indexation de `https://wisysafety.be/vca-basis-opleiding.html`)
   - Contrôle du 25/12/2026 : ni balise de validation Google dans le site, ni enregistrement TXT Google dans le DNS.
     Cette étape reste donc à faire, et c'est la plus utile de toutes.
   - Le plus simple : ajouter la propriété **Préfixe de l'URL** `https://wisysafety.be/`, choisir la méthode « Balise HTML »
     et transmettre la balise à Claude, qui la place sur l'accueil. (Autre voie : propriété **Domaine** et enregistrement TXT.)
   - Menu « Sitemaps » : soumettre `https://wisysafety.be/sitemap.xml`.
   - « Inspection de l'URL » : coller `https://wisysafety.be/formation-vca-base.html` → **Demander l'indexation**
     (puis l'accueil et `formations.html`).
   - Rapport « Pages › Introuvable (404) » : chaque ancienne adresse WordPress encore visitée → la donner à Claude pour
     l'ajouter aux redirections (`docs/redirects.md`).
3. **Fiche Google Business Profile** (c'est elle qui fait apparaître Wisy sur Google Maps et dans le « pack local ») :
   https://business.google.com — catégorie principale « Centre de formation », adresse Avenue d'Itterbeek 378,
   1070 Anderlecht, horaires lun.–jeu. 10 h–16 h, site `https://wisysafety.be/`, service « Formation VCA Base » avec le
   lien de la page, photos de la salle et d'une session. Publier chaque semaine un post « Prochaine session VCA Base ».
4. **Avis Google** : le facteur n° 1 du référencement local. Après chaque examen, demander un avis (QR code imprimé
   en salle + lien dans l'e-mail de confirmation). Objectif : 20 avis réels en 3 mois. Jamais d'avis achetés ou rédigés.
5. ✅ **Le prix** — corrigé le 08/12/2026 : **300 € TVAC** par participant (250 € HTVA), affiché partout et bien en vue
   (haut de la page VCA, barre mobile, catalogue, accueil, agenda, articles, FAQ, inscription) et déclaré à Google
   (`offers.price` = 300, TVA comprise). Le 07/12, « 250 € » avait été publié à tort comme prix TVA comprise.

### 3.2 Ce mois-ci : liens d'autres sites (notoriété)
- **Calendrier du SPF Emploi** (evenements.emploi.belgique.be) : il publie des sessions « VCA base (formation + examen) »
  d'organismes externes → demander à y inscrire vos sessions (lien d'un site **.belgique.be**, très fort).
- **Dorifor** (catalogue des formations à Bruxelles, Bruxelles Formation) et, pour la Wallonie, le catalogue du Forem.
- **BeSaCC-VCA** : si Wisy est un centre d'examen reconnu, vérifier sa présence (avec lien) dans la liste officielle.
- **Agences d'intérim et entreprises de construction** bruxelloises (elles envoient leurs travailleurs au VCA) :
  partenariat = clients + liens.
- **Annuaires belges** avec des coordonnées IDENTIQUES partout (nom, adresse, téléphone) : Pages d'Or, Infobel, 1307,
  Yelp, LinkedIn (page entreprise), Facebook. Donnez ensuite les adresses de vos pages LinkedIn/Facebook à Claude : elles
  seront déclarées à Google (`sameAs`).

### 3.3 Dans 1 à 3 mois : prendre de l'avance
- ✅ **Pages en néerlandais et en anglais** : la VCA de base existe en néerlandais (03/12) et en anglais (25/12) ; le catalogue,
  la VOL-VCA, les nacelles, la BA4/BA5 et les diisocyanates existent en néerlandais (25/12). Liste et méthode :
  « Versions linguistiques indexables » dans `docs/README-SEO.md`. Textes à faire relire par une personne de chaque langue.
- **Articles** autour du VCA (un par mois) : déroulement de l'examen, validité et renouvellement, VCA Base ou VOL-VCA,
  questions types (à partir de l'examen blanc officiel). Chacun renvoie vers la page VCA Base.
- **Vitesse mobile** : regrouper les 7 feuilles de style chargées en tête de page (gain estimé 0,5 s en simulation mobile).

## 4. Suivre les résultats (Search Console › Performances)
Requêtes à surveiller : « formation vca base », « formation vca bruxelles », « vca base », « examen vca », « vca de base » ;
en néerlandais : « vca basis opleiding », « vca opleiding brussel », « vca examen ».
Indicateurs : impressions → position moyenne → clics → réservations (feuille « Réservations »).
Premiers effets attendus après indexation : 2 à 4 semaines ; positions stables : 2 à 6 mois.

## 5. Points à confirmer par Wisy Safety (rien n'a été inventé)
- ✅ **Tarif** VCA Base : 300 € TVAC (250 € HTVA, précisé le 08/12/2026).
- ✅ **Langues** de la VCA de base : huit (français, néerlandais, anglais, allemand, italien, roumain, bulgare, arabe), confirmées
  le 25/12/2026 et affichées sur la page. La colonne « Langue » de la feuille reste utile pour préciser celle d'une session.
- **Centre d'examen reconnu** par BeSaCC-VCA / CSM ? (si oui : argument fort, à afficher avec la preuve).
- **Planning après le 31/03/2027** : la pastille « Prochaine session » et les données Google suivent la feuille ; sans
  nouvelles dates, elles disparaissent d'elles-mêmes.
