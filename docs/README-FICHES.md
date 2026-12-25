# Fiches d'information (lecture en ligne)

Chaque formation et chaque service a une fiche : programme, public, document reçu, réponses aux questions courantes.
Le visiteur la lit sur le site. **Aucun fichier n'est à télécharger** (demande de Wisy Safety du 25/12/2026).

## Où elles apparaissent

- Dans la page de la formation ou du service : un encart « fiche » avec un bouton de lecture (`#fiche`).
- Dans `formations.html` : les 11 fiches ensemble, avant les tarifs (`#fiches`).
- Lien direct à envoyer à un client : `https://wisysafety.be/formation-vca-base.html#lire-vca-base` (la fiche s'ouvre toute seule).

| Fiche | Page |
|---|---|
| `vca-base` | `formation-vca-base.html` (et `vca-basis-opleiding.html`) |
| `vca-ligne-hierarchique` | `formation-vca-ligne-hierarchique.html` |
| `nacelles` | `formation-nacelles-elevatrices.html` |
| `ba4-ba5` | `formation-ba4-ba5.html` |
| `fibre-optique` | `formation-fibre-optique.html` |
| `premiers-secours` | `formation-beps-premiers-secours.html` |
| `diisocyanates` | `formation-diisocyanates.html` |
| `conseiller-prevention` | `formation-conseiller-prevention-niveau-3.html` |
| `vca-entreprise` | `vca-entreprise.html` |
| `etat-des-lieux` | `accompagnement-securite.html` |
| `coordination` | `coordination.html` |

## Changer un texte

1. Modifier la phrase dans `content/fiches/fr.json`, puis la même dans `nl.json` et `en.json`.
2. Lancer `node scripts/build-seo.js` (il réécrit `js/fiches/*.js` et les encarts des pages).
3. Lancer `node --test tests/fiches.test.js`.

Ne jamais modifier `js/fiches/*.js` ni ce qui se trouve entre `<!-- fiche:start -->` et `<!-- fiche:end -->` : ils sont générés.
Les textes du bouton et de l'encart sont dans `js/i18n-data-fiches.js` (10 langues). Les dessins sont dans `content/fiches/dessins/`.
Les aperçus `assets/images/fiches/` sont des images des deux pages du PDF : à refaire seulement si la mise en page du PDF change.

## Ce qui est bloqué, et la limite

Pendant la lecture : clic droit, copie, couper, glisser, Ctrl/Cmd + S, P, C et A. L'impression ne donne qu'une phrase.
Le contenu est protégé contre la copie facile, pas contre une capture d'écran : aucun site web ne peut l'empêcher.
Ne jamais ajouter de PDF de fiche dans `assets/` : un test le refuse.

## Fichiers

`scripts/build-fiches.js` (génération) · `css/fiches.css` · `js/fiches.js` (fenêtre, protections) · `tests/fiches.test.js`.
