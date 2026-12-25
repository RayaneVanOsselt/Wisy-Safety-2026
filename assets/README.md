# Images et médias : où ranger quoi

Tout ce qui est dans `assets/` est utilisé par le site, **sauf `originaux/`** : ce dossier contient les
photos et logos d'origine (haute qualité). Les pages ne le chargent jamais ; il sert à fabriquer les
versions légères que le site affiche.

```
assets/
├── fonts/            Polices du site (Poppins, Inter) — ne pas toucher
├── icons/            Icône de l'onglet du navigateur et icône « écran d'accueil » du téléphone
├── images/
│   ├── assistant/    Mascotte de l'assistant virtuel
│   ├── beps/         Photo + illustrations d'accent de la page Formation BEPS
│   ├── contact/      Photo de la page Contact
│   ├── ba4-ba5/      Illustration de la page BA4 et BA5 (petite taille) + miniature de recherche
│   ├── coordination/ Photo hero de la page WiSy Coordination
│   ├── diisocyanates/ Visuels des 3 articles de la page Formation Diisocyanates + miniature de recherche
│   ├── emails/       Dessins d'en-tête des e-mails d'inscription, un par formation (1092 × 380) — voir docs/README-RESERVATIONS.md, section 3 ter
│   ├── faq/          Décor du Centre d'aide
│   ├── fibre-optique/ Visuels des 2 articles fibre (modale + pages d'articles) + miniature de recherche
│   ├── fiches/       Aperçus (2 pages) des 11 fiches lues en ligne — voir docs/README-FICHES.md
│   ├── formations/   Photos des 6 formations (catalogue + inscription)
│   ├── logo/         Logo Wisy Safety (voir ci-dessous)
│   ├── nacelles/     Photos de la page Formation Nacelles
│   ├── peb/          Photos de la page Certificateur PEB (Wallonie & Bruxelles)
│   ├── partage/      Images affichées quand on partage un lien (Facebook, LinkedIn, WhatsApp…)
│   ├── partenaires/  Logos des partenaires (bandeau de l'accueil)
│   ├── vca-base/     Photos des deux articles VCA Base + miniature de recherche
│   ├── vca-entreprise/  Page VCA Entreprise : affiche du film (3 tailles × AVIF/WebP) + mascotte détourée (2 tailles × AVIF/WebP)
│   ├── conseiller-prevention/   Miniature de recherche de la page Conseiller en prévention niveau III
│   └── vca-ligne-hierarchique/  Visuels des 3 dossiers de la page VCA Ligne hiérarchique + miniature de recherche
├── videos/
│   ├── accueil/      Vidéo de l'accueil : animation du logo (2 versions + 2 affiches) ; poster.webp (affiche de l'ancienne vidéo)
│   └── vca-entreprise/  Film de présentation VCA Entreprise AVEC SON : 720p (6,5 Mo) et 1080p (9,8 Mo), chargés seulement au clic sur « lecture »
└── originaux/        Photos et logos d'ORIGINE — jamais chargés par les pages
```

**Logos :** `logo.png` est le logo principal ; `logo-carre-500.png` est la version carrée à utiliser pour un
profil de réseau social ou la fiche Google ; `logo-102.webp` et `logo-204.webp` sont les versions légères
affichées par le site (ne pas les modifier à la main).

## Règles de nommage

- **Minuscules, sans accents, sans espaces**, mots séparés par des tirets : `nacelle-ciseaux.jpg`
  (et non `Nacelle cisaaux .jpg` ou `Photo 1 (copie).png`).
- Un nom qui dit ce que montre l'image ; pour une version dimensionnée, la largeur en suffixe :
  `logo-204.webp`, `nacelle-araignee-960.webp`.
- Formats : AVIF + WebP pour ce que le site affiche (WebP seul pour les petites images) ; JPEG, PNG ou MP4 pour les originaux.
- **Vidéos** : jamais l'original dans `videos/`. Le fichier d'origine (souvent 30 Mo et plus) va dans `originaux/<thème>/`, et
  `scripts/encode-video.swift` en fabrique des versions web légères (voir docs/README-VCA-ENTREPRISE.md).

## Ajouter ou remplacer une photo

1. Déposez l'**original** (bien nommé) dans `originaux/` (dans le dossier du même thème).
2. Générez la version légère : `python3 scripts/optimize-images.py` (ou demandez-le-moi).
3. Contrôlez le rendu dans la page, puis lancez les tests : `node --test tests/*.test.js`.

Les tests vérifient les noms, l'absence de doublons et qu'aucune page ne référence une image manquante ;
s'ils échouent, ils indiquent le fichier en cause.

## Qui utilise quoi

| Dossier | Utilisé par |
|---|---|
| `images/formations/` | cartes de `formations.html` et étape 1 de `inscription.html` |
| `images/fiches/` | aperçu de la fiche dans les 11 pages et dans `formations.html` (images légères, texte volontairement illisible à cette taille) — voir [docs/README-FICHES.md](../docs/README-FICHES.md) |
| `images/nacelles/` | `formation-nacelles-elevatrices.html` (et l'aperçu dans la recherche) |
| `images/beps/` | `formation-beps-premiers-secours.html` (et l'aperçu dans la recherche) |
| `images/peb/` | `peb-wallonie-bruxelles.html` |
| `images/vca-base/` | `article-vca-cout-financement.html`, `article-vca-erreurs-examen.html`, cartes de la page VCA Base, aperçu dans la recherche (la photo principale de la page est `images/formations/vca-base.webp`) |
| `images/partenaires/` | bandeau des partenaires de `index.html` |
| `images/contact/` | `contact.html` |
| `images/coordination/` | `coordination.html` |
| `images/partage/` | aperçu des liens partagés (balises générées par `scripts/build-seo.js`) |
| `images/logo/`, `icons/` | en-tête, pied de page, onglet du navigateur, données envoyées à Google |
| `images/conseiller-prevention/`, `images/formations/conseiller-prevention.webp` | page `formation-conseiller-prevention-niveau-3.html` (catalogue, recherche) — dérivés de l'illustration IA `originaux/vca-ligne-hierarchique/vca-lh-briefing-equipe.webp` (`scripts/optimize-images.py`, `cp3()`) : à remplacer par une vraie photo de session |
| `images/ba4-ba5/`, `images/formations/ba4-ba5.webp` | `formation-ba4-ba5.html`, carte du catalogue, aperçu dans la recherche : illustration 3D créée pour le site, remplaçable par une vraie photo (voir [docs/image-sources.md](../docs/image-sources.md)) |
| `images/vca-ligne-hierarchique/`, `images/diisocyanates/`, `images/fibre-optique/` | pages `formation-vca-ligne-hierarchique.html`, `formation-diisocyanates.html`, `formation-fibre-optique.html` (cartes et modale des articles), pages `article-fibre-*.html`, aperçu dans la recherche — visuels générés par IA, à remplacer : voir [docs/images-manifest.md](../docs/images-manifest.md) |
| `videos/accueil/` | `index.html` : animation du logo (hero + intro) — voir [docs/README-ACCUEIL.md](../docs/README-ACCUEIL.md) |
| `videos/vca-entreprise/`, `images/vca-entreprise/` | `vca-entreprise.html` : film (avec son), affiche et mascotte — voir [docs/README-VCA-ENTREPRISE.md](../docs/README-VCA-ENTREPRISE.md) |
