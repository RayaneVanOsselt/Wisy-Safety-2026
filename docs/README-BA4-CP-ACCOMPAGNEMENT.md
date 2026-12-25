# BA4 et BA5, CP1 / CP2 / CP3, accompagnement en sécurité — mode d'emploi

Pages ajoutées le 25/12/2026. Décisions : [decisions.md](decisions.md), n° 59 à 64.

| Page | Rôle | Dictionnaire |
|---|---|---|
| `formation-ba4-ba5.html` | Différence BA4 / BA5, contenu, rôle de l'employeur, inscriptions | `ba` |
| `formations-conseiller-prevention.html` | Trouver le niveau exigé (CP1, CP2, CP3), puis aller vers la bonne demande | `cpn` |
| `accompagnement-securite.html` | Service pour entreprises : former le conseiller, appui, état des lieux, coordination | `acc` |

Style commun : `css/formation-fiche.css` (base des fiches) + `css/fiche-parcours.css` (ces trois pages).

## Ce que les pages disent, et ce qu'elles ne disent pas

- **BA4 / BA5** : l'employeur reconnaît le travailleur, par écrit. Wisy Safety remet une attestation de participation, jamais « la BA4 ».
- **CP3** : Wisy Safety figure sur la liste du SPF Emploi (voir [README-CP3.md](README-CP3.md)).
- **CP2 / CP1** : sur demande. Le cours doit être agréé par le ministre de l'Emploi. Liste officielle :
  https://emploi.belgique.be/fr/agrements/agrement-cours-de-formation-complementaire-pour-conseillers-en-prevention-niveau-i-et
- **Accompagnement** : aide l'employeur et son conseiller, sans remplacer le service interne ni le service externe.
- **Aucun prix** : tout est sur devis.

Chaque règle porte un `data-src="SRC-BA-…"`, `SRC-CPN-…`, `SRC-ACC-…` ou `SRC-CP3-…` décrit dans `js/sources-data.js`.

## À confirmer par Wisy Safety

- le programme détaillé des formations BA4 et BA5 ;
- la durée et les dates de la BA5 ;
- l'organisateur agréé vers lequel orienter les demandes CP2 et CP1 ;
- une vraie photo de session ou de tableau électrique (l'image actuelle est une illustration 3D).

## Mises à jour courantes

- **Durée de la BA5 confirmée** : `durationNote`, `features` et `unconfirmedClaims` de `BA45` (`js/trainings-data.js`), puis `ba.r4_5` et
  `ba.q4_a` dans la page et dans `content/i18n/ba/*.json`.
- **Sessions BA5 dans l'agenda** : la BA5 est dans la feuille Google, non réservable (`FORMATIONS` du script). La rendre réservable (case
  *Réservable en ligne*, `true` dans le script, contenu dans `TRAINING_MAIL`) et l'ajouter à `js/registration-data.js`, puis son identifiant
  dans `sessionIds`, et remplacer les liens `contact.html?subject=ba5`.
- **Agrément CP2 ou CP1 obtenu** : décision n° 60.
- **Sujets du formulaire** (`contact.html?subject=…`) : table `TOPICS` de `contact.html`.

Après une modification : `node scripts/build-seo.js`, `node scripts/sync-edge.js`, `node scripts/build-i18n-fiches.js`,
`node scripts/check-i18n.js`, `node scripts/check-sources.js`, puis `node --test tests/*.test.js`.
