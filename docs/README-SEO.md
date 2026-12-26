# SEO technique, contenu partagé et performance — mode d'emploi

Le site reste **statique, sans build de production, sans dépendance**. Trois petits outils Node/Python
(fournis, sans `npm install`) et des tests gardent le tout cohérent.

## Une source pour chaque donnée

| Donnée | Source unique | Consommateurs |
|---|---|---|
| Pages, catégories, formations (route, ancre, clés i18n, mots-clés) | `js/site-content.js` | recherche du site, assistant, sitemap, JSON-LD, copie Edge |
| Coordonnées, horaires, position GPS, questions/réponses de la FAQ | `js/faq-data.js` | Centre d'aide, assistant, recherche (infos pratiques + FAQ), JSON-LD |
| Faits de la formation Nacelles (prix, durée, langues, format) | `js/trainings-data.js` | page dédiée, recherche, assistant, inscription, JSON-LD |
| Prix du parcours d'inscription | `js/registration-data.js` | parcours d'inscription |

Ajouter ou modifier une formation ou une page = éditer `js/site-content.js` (+ ses textes i18n), puis :

```bash
node scripts/build-seo.js    # sitemap.xml, robots.txt, canonical, Open Graph, JSON-LD
node scripts/sync-edge.js    # copies TypeScript de la fonction Edge (assistant IA)
node --test tests/*.test.js  # échoue si une copie générée est obsolète
```

## Ce que génère `scripts/build-seo.js`

- `sitemap.xml` : uniquement les pages publiques indexables, en URL canonique absolue (`https://wisysafety.be/…`).
- `robots.txt` : tout est explorable (CSS, JS et images inclus, indispensables au rendu) ; référence du sitemap.
- Dans le `<head>` de chaque page, entre `<!-- seo:start -->` et `<!-- seo:end -->` : canonical, Open Graph, Twitter,
  `theme-color`, données structurées JSON-LD. **Ne pas éditer ce bloc à la main.** Le `<title>` et la meta
  description restent écrits dans chaque page (ils sont traduits par l'i18n).
- Pages techniques (`404.html`, maquettes `docs/maquettes/wisy-safety-header/footer.html`) : `noindex`, hors sitemap.

Données structurées (chacune reprend un fait **déjà affiché** sur la page ; `tests/seo.test.js` le vérifie) :
`EducationalOrganization`+`LocalBusiness` (adresse, téléphone, horaires, position, zone desservie `areaServed`
Bruxelles + Wallonie — affichée dans la barre du haut —, `ContactPoint`), `WebSite` (accueil),
`BreadcrumbList` (pages avec fil d'Ariane visible), `Course` (Nacelles : prix HT, durée, langues),
`ItemList` de `Course` (catalogue), `ContactPage`. Le `FAQPage` du Centre d'aide est injecté par `js/faq-page.js`
à partir des questions affichées. Volontairement **absents** : `AggregateRating`/`Review` (avis dynamiques),
`Event` (aucune session publiée), `SearchAction` (la recherche n'a pas d'URL de résultats).

## Choix techniques à connaître

- **Langue des robots** : `js/i18n.js` détecte la langue du navigateur. Googlebot annonce « en-US » : sans garde-fou il
  aurait indexé la version *anglaise* des pages françaises. Les robots reçoivent donc le français (langue du HTML) ;
  les visiteurs humains gardent la langue de leur navigateur ; `?lang=xx` reste honoré.
- **hreflang retiré** : les 10 langues sont la *même URL* traduite en JavaScript ; les anciennes balises `hreflang`
  (URLs relatives vers `?lang=xx`, canonical identique) étaient invalides et ignorées. Une vraie indexation par langue
  exigerait une URL et un HTML distincts par langue (projet à part).
- **Position et fiche Google Maps** : `geo` et `map` de `js/faq-data.js` sont ceux de la fiche Google Maps de Wisy Safety (relevés le
  26/12/2026) et sont publiés dans les données structurées (`geo`, `hasMap`). Avant, la longitude était celle du centre de la vue de
  la carte, 180 m trop à l'ouest. Lien direct pour laisser un avis Google :
  `https://search.google.com/local/writereview?placeid=ChIJzWweCwDHw0cR_nG8aWabgMA`.
- **URL canonique** : `https://wisysafety.be` (sans « www » : c'est l'adresse servie par GitHub Pages, fichier `CNAME` ;
  `www.wisysafety.be` et `rayanevanosselt.github.io/Wisy-Safety-2026` y redirigent en 301 — vérifié le 23/10/2026 ;
  une URL canonique doit répondre 200, jamais être une redirection). L'accueil est la racine `/` ; les autres pages
  gardent `.html` (fichiers réels). Des URL sans `.html` dépendent de l'hébergeur (réécriture) — non nécessaire au SEO.
- **404** : `404.html` est autonome (chemins racine) et prête pour GitHub Pages / Netlify / Cloudflare Pages / Vercel.

## Performance (Core Web Vitals)

- **Polices auto-hébergées** (`css/fonts.css`, `assets/fonts/`) : plus de CSS Google Fonts bloquant, plus de connexion
  à un tiers (RGPD), 3 fichiers critiques préchargés, `font-display: swap`.
- **Images** (`python3 scripts/optimize-images.py`) : les originaux (jusqu'à 800 Ko, JPEG CMYK) sont rangés dans `assets/originaux/`
  comme sources ; les pages chargent des WebP dimensionnés. `width`/`height` partout (pas de décalage).
- **CLS** : la barre de recherche injectée par JS a son espace réservé en CSS (`css/search.css`).
- **Vidéo d'accueil** : l'affiche WebP est préchargée ; les sources vidéo ne se téléchargent qu'*après* le chargement de la
  page, jamais en mouvement réduit ni économie de données.
- **Recherche** : le FAQ (37 Ko) n'est chargé qu'à la première utilisation de la barre.
- **Scripts tiers** : versions exactes épinglées + SRI (`integrity`) ; `tests/site-links.test.js` l'impose.

## Limites connues

- Pas d'étape de minification (site sans build) : envisageable si l'hébergeur le permet.
- Pages légales (mentions légales, confidentialité, CGV) et entrées de menu « VCA Entreprise / PEB / Coordination /
  Certificat » : `href="#"` (pages à créer avec un contenu fourni par Wisy Safety). `tests/site-links.test.js` fige cette
  liste : toute *nouvelle* destination morte fait échouer les tests.
- En-têtes HTTP (cache long, `Content-Security-Policy`, `X-Content-Type-Options`, HSTS) : à configurer chez l'hébergeur.


## Pages ajoutées le 2026-09-26 (VCA Base et articles)

- `formation-vca-base.html` : nœuds JSON-LD `organization` + `breadcrumb` + `course` (prix du registre ; **aucune** `inLanguage`
  ni `hasCourseInstance` tant que langues et sessions ne sont pas confirmées).
- `article-vca-cout-financement.html` et `article-vca-erreurs-examen.html` : `og:type` « article », nœud `Article`
  (titre = H1 affiché, dates `published` / `modified` lues dans `js/site-content.js` **et** affichées sur la page,
  auteur et éditeur = l'organisation Wisy Safety — aucune personne inventée), image de partage propre à chaque article.
- Ajouter un article : entrée `kind: "article"` (+ `published`) dans `PAGES` de `js/site-content.js`, entrée dans `DOCS` de
  `scripts/build-seo.js` (`ogType: "article"`, `image`), puis `node scripts/build-seo.js && node scripts/sync-edge.js`.
- Article écrit en français uniquement (décision 86) : `<article class="art" lang="fr" dir="ltr" data-lang-only="fr">` et la note
  `art.only_fr`. Titre et résumé se traduisent dans `js/i18n-data-search.js` (`search.page_art_*`). Le lien « À lire aussi » des pages de
  formation est le bloc `.fi-read` de `css/fiches.css`. Mots-clés : pas de tournure générale (« c'est quoi », « comment ») dans
  `js/site-content.js`, sinon l'assistant propose l'article à la place d'une réponse.

## Page Inscription hors de Google (2026-12-07)

Les inscriptions passent par l'agenda (décision de Wisy Safety) : `inscription.html` porte `noindex: true` dans `DOCS`.
Le générateur lui garde son bloc complet (canonical, Open Graph pour un lien partagé), ajoute
`<meta name="robots" content="noindex,follow">` et la retire du sitemap. Elle n'est pas bloquée dans `robots.txt` (sinon
Google ne lirait pas le `noindex`). L'`offers.url` des pages de formation à sessions pointe désormais vers l'agenda filtré
(`signupUrl` du registre). Tests : `tests/seo.test.js`.

## Refonte SEO « formation VCA Base » (2026-12-03)

Plan d'action et constat concurrentiel : [`docs/README-SEO-VCA.md`](README-SEO-VCA.md). Côté technique :

- **WebPage** sur chaque page publique (sauf `contact.html`, déjà `ContactPage`) : `isPartOf` → `#website`, `breadcrumb` →
  `#breadcrumb`, `mainEntity` → `#course` (pages de formation), `primaryImageOfPage` = image de partage, `dateModified` =
  `lastmod` de `DOCS` (jamais inventée). Organisation : `legalName` « Wisy Safety ASBL » + `vatID` (constante `LEGAL`,
  testées comme AFFICHÉES : pied de page et mentions légales).
- **Course** (registre `js/trainings-data.js`) : `@id`, `alternateName` (`alternateNames`), `hasCourseInstance` SANS date
  (présentiel au centre : `format: "in-person"` + `venue: "centre"`), `educationalCredentialAwarded` (examen inclus),
  `syllabusSections` / `teaches` (VCA Base : libellés FR `vca.prog_*`), `offers` `category: "Paid"` SANS prix quand
  `payment: "on-site"` et `price: null`.
- **À l'exécution** (`js/formation-vca.js`) : `FAQPage` tiré de l'accordéon affiché (comme BEPS/PEB/faq.html) et un
  `EducationEvent` par session RÉELLE à venir (10 max, feuille de réservation) — hors chemin critique (`requestIdleCallback`).
- Pastille « Prochaine session » du hero : même source (`WisySessions`), masquée s'il n'y a aucune session réservable.

### Versions linguistiques indexables (2026-12-03)

Le site traduit ses pages en JavaScript sur la même adresse (Google n'en indexe que le français). Une page stratégique peut
AUSSI exister servie dans une autre langue, à sa propre adresse. Treize versions existent (six ajoutées le 25/12/2026,
six le 26/12/2026) :

| Adresse | Langue | Page source |
|---|---|---|
| `veiligheidsopleidingen.html` | néerlandais | `formations.html` |
| `vca-basis-opleiding.html` | néerlandais | `formation-vca-base.html` |
| `vca-training-brussels.html` | anglais | `formation-vca-base.html` |
| `vca-schulung-bruessel.html` | allemand | `formation-vca-base.html` |
| `corso-vca-bruxelles.html` | italien | `formation-vca-base.html` |
| `curs-vca-bruxelles.html` | roumain | `formation-vca-base.html` |
| `vca-obuchenie-bryuksel.html` | bulgare | `formation-vca-base.html` |
| `vca-dawra-bruxelles.html` | arabe (droite à gauche) | `formation-vca-base.html` |
| `vol-vca-opleiding.html` | néerlandais | `formation-vca-ligne-hierarchique.html` |
| `vol-vca-training-brussels.html` | anglais | `formation-vca-ligne-hierarchique.html` |
| `hoogwerker-opleiding.html` | néerlandais | `formation-nacelles-elevatrices.html` |
| `ba4-ba5-opleiding.html` | néerlandais | `formation-ba4-ba5.html` |
| `diisocyanaten-opleiding.html` | néerlandais | `formation-diisocyanates.html` |

- **Registre** : `ALTERNATES` de `js/site-content.js` (adresse, langue, page source) → `publicPaths()` / sitemap, jamais
  `pages()` (recherche, assistant). Rendu : `scripts/lang-pages.js` (description de la copie + petit analyseur HTML qui applique
  data-i18n / data-i18n-html / data-i18n-attr dans la langue cible, `<html lang>`, `<title>`, sélecteur, bandeau de recherche).
- **Génération** : `node scripts/build-seo.js` rend la copie depuis la page source FRAÇAISE déjà régénérée, puis pose son bloc
  SEO (canonical propre, `og:locale` nl_BE, hreflang fr-BE / nl-BE / x-default RÉCIPROQUES sur les deux pages, JSON-LD en
  néerlandais : WebPage `inLanguage: "nl"`, Course « Opleiding VCA Basis », fil d'Ariane affiché). Ne jamais éditer la copie.
- **js/i18n.js** : la langue du HTML servi (`<html lang>`) est la langue de la page pour tous, robots compris (seul `?lang=`
  la remplace) ; le premier rendu dans cette langue ne réécrit rien. Dans le sélecteur, une langue qui a sa propre adresse
  (`<link rel="alternate" hreflang>`) OUVRE cette adresse (même origine) au lieu de traduire sur place. Un ancien lien `?lang=xx`
  y mène aussi (`leave()`, robots compris) : Google ne garde qu'une adresse par langue pour ces pages.
- **Liens entre versions** : dans une copie, un lien interne mène à la version de la même langue quand elle existe
  (`localLinks`) ; le sélecteur de langue contient de vrais liens vers les versions existantes, sur la page française comme
  sur les copies (`langLinks`). Google trouve donc ces pages par des liens, et pas seulement par le sitemap.
- **Tests** : `tests/i18n-static.test.js` (copie = dictionnaire nl, mêmes liaisons, comportement de i18n.js), `tests/seo.test.js`
  (hreflang uniquement sur le groupe, réciproques ; données structurées néerlandaises), `tests/i18n-coverage.test.js`.
- **Ajouter une version** : une entrée dans `ALTERNATES` + sa description dans `EXTRA` (`scripts/lang-pages.js`) + une entrée
  dans `DOCS` de `scripts/build-seo.js` (avec `lang`, `source`, fil d'Ariane), puis `node scripts/build-seo.js && node scripts/sync-edge.js`.
