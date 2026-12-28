# Redirections de l'ancien site vers le nouveau

Depuis le 22/10/2026, **https://wisysafety.be** sert le nouveau site (GitHub Pages, fichier `CNAME`). Avant, ce même
domaine servait un site WordPress : ses adresses peuvent encore figurer dans Google, dans des favoris ou des liens
partagés. Sans redirection, elles tombent sur la page 404 et le référencement acquis est perdu.

## 1. Ce qui est en place (vérifié par `tests/redirects.test.js`)

GitHub Pages **ne sait pas envoyer de code 301**. Deux mécanismes complémentaires :

1. **Une page de redirection par ancienne adresse** (`dossier/index.html`) : canonical vers la nouvelle page,
   `<meta http-equiv="refresh" content="0">` et `location.replace`. Google traite un renvoi immédiat comme une
   redirection permanente ; le visiteur arrive directement sur la nouvelle page (code 200, pas de 404).
2. **La même table dans `404.html`** (script en tête de page), en secours : adresse en majuscules, `/index.php`…

Quand l'ancienne adresse porte le nom d'une page actuelle (`/formations/` et `formations.html`), le dossier mène à cette
page : que GitHub Pages serve l'un ou l'autre pour `/formations`, le visiteur arrive au même endroit. Jusqu'au 26/12/2026
ces adresses n'étaient que dans la table de la 404 : Google voyait une erreur.

| Ancienne adresse | Nouvelle page | Mécanisme | Note |
|---|---|---|---|
| `/vca-ligne-hierarchique/` | `/formation-vca-ligne-hierarchique.html` | page + 404 | les 3 dossiers sont dans la page |
| `/produit-dangereux/` | `/formation-diisocyanates.html` | page + 404 | les 3 articles sont dans la page |
| `/fibre-optique/` | `/formation-fibre-optique.html` | page + 404 | |
| `/les-parcours-professionnels-dans-la-fibre-optique-du-technicien-a-lingenieur-reseau/` | `/article-fibre-parcours-professionnels.html` | page + 404 | |
| `/devenir-expert-en-fibre-optique-competences-cles-et-debouches-professionnels/` | `/article-fibre-devenir-expert.html` | page + 404 | |
| `/optimisation-des-reseaux-fibre-optique-gain-de-performance-et-economies/` | `/formation-fibre-optique.html` | page + 404 | article non repris (chiffres sans source) : sujet le plus proche |
| `/sinscrire/` | `/inscription.html` | page + 404 | |
| `/wisy-vca/` | `/vca-entreprise.html` | page + 404 | |
| `/wisy-coordination/` | `/coordination.html` | page + 404 | |
| `/formulaie-de-contact/` | `/contact.html` | page + 404 | orthographe d'origine |
| `/wisy-certificat/` | `/certificats.html` | page + 404 | la page de vérification existe désormais |
| `/formations/` | `/formations.html` | page + 404 | même nom que la page actuelle |
| `/agenda/` | `/agenda.html` | page + 404 | même nom que la page actuelle |
| `/mentions-legales/` | `/mentions-legales.html` | page + 404 | même nom que la page actuelle |
| `/avis/` | `/avis.html` | page + 404 | même nom que la page actuelle |
| `/nacelle/` | `/formation-nacelles-elevatrices.html` | page + 404 | Search Console, 26/12/2026 |
| `/nacelles-elevatrices-2-les-7-erreurs-qui-mettent-votre-vie-en-danger/` | `/formation-nacelles-elevatrices.html` | page + 404 | Search Console ; article non repris : sujet le plus proche |
| `/vca-base/` | `/formation-vca-base.html` | page + 404 | Search Console |
| `/beps-premier-secours/` | `/formation-beps-premiers-secours.html` | page + 404 | Search Console |
| `/conseiller-en-prevention-niveau-base-cp3/` | `/formation-conseiller-prevention-niveau-3.html` | page + 404 | Search Console |
| `/cp3-1-le-role-strategique-du-conseiller-en-prevention-niveau-3-dans-la-politique-de-bien-etre-au-travail/` | `/formation-conseiller-prevention-niveau-3.html` | page + 404 | Search Console ; article non repris : sujet le plus proche |
| `/securite-reglementation/` | `/formations.html` | page + 404 | Search Console |
| `/home/` | `/` | page + 404 | Search Console |
| `/premiers-secours/` | `/formation-beps-premiers-secours.html` | page + 404 | Search Console, 28/12/2026 |
| `/beps/` | `/formation-beps-premiers-secours.html` | page + 404 | Search Console, 28/12/2026 |
| `/formulaire-de-contact/` | `/contact.html` | page + 404 | Search Console, 28/12/2026 ; autre orthographe de `/formulaie-de-contact/` |
| `/peb-wallonie-bruxelles/` | `/peb-wallonie-bruxelles.html` | page + 404 | même nom que la page actuelle ; Search Console, 28/12/2026 |
| `/formations-expertise/` | `/formations.html` | page + 404 | Search Console, 28/12/2026 |
| `/cp3-1-la-gestion-des-accidents-de-travail-du-signalement-a-la-prevention/` | `/formation-conseiller-prevention-niveau-3.html` | page + 404 | Search Console, 28/12/2026 ; article non repris : sujet le plus proche |

**Volontairement NON redirigées** : les anciennes fiches individuelles `/certificat/<nom>/` (données personnelles
publiées par WordPress) et `/wisy-expertise/` (aucune page équivalente : une redirection vers l'accueil serait traitée
comme une fausse 404 par Google). Elles répondent 404 et sortiront de l'index.

Même choix, après lecture des exemples de Search Console (28/12/2026) : les 3 articles sur les formateurs en engins de
chantier et `/initiation-feu/` (Wisy Safety n'a pas de page sur ces sujets), les archives `/category/…/`, les flux `/feed/`
et les fichiers techniques de WordPress (`/wp-content/`, `/wp-includes/`, `/wp-admin/`). Leur 404 est normale.

## 2. Compléter la liste

Première partie : liens relevés sur l'ancien site (01/10/2026). Seconde partie : adresses encore montrées par Google
(Search Console › Performances › Pages, 26/12/2026), puis les exemples des rapports « Introuvable (404) » (22 adresses) et
« Explorée, actuellement non indexée » (25 adresses), lus le 28/12/2026. Pour une nouvelle adresse : un dossier
`nom/index.html` copié sur un existant, une ligne dans la table de `404.html` et ici, puis
`node --test tests/redirects.test.js`.

## 3. Pour de vraies redirections 301 (option)

Mettre le domaine derrière un service qui gère les règles de redirection (Cloudflare, gratuit, en gardant GitHub Pages
comme hébergeur) — changement de DNS à décider par Wisy Safety. Les pages de redirection actuelles resteraient
inoffensives.

## 4. Vérifier

```bash
curl -s https://wisysafety.be/produit-dangereux/ | grep -E "canonical|refresh"
```

Puis ouvrir l'adresse dans un navigateur : on arrive sur la nouvelle page.
