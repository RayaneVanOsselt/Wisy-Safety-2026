# Décisions — intégration de 3 formations et de leurs articles (01/10/2026)

Chaque décision donne : le choix, la raison, et ce qu'il faudrait faire pour la changer.

## Cadre

1. **Pas de `CLAUDE.md`.** Le brief renvoie à un « Master Prompt » qui n'existe pas dans le dépôt, ni dans l'historique.
   Les règles suivies sont : le brief, les conventions du dépôt (`README.md`, `docs/README-*.md`) et ses tests. Voir
   `docs/audit-integration.md`.
2. **Ne rien inventer, même par omission.** Une donnée interne non confirmée (prix, durée, effectif, format, langue,
   document remis) vaut `null` dans le registre et n'est **jamais affichée**. Elle reste listée dans
   `unconfirmedClaims` (`js/trainings-data.js`) pour que les tests en empêchent le retour. Les mentions
   [À CONFIRMER] ne figurent que dans la documentation et le rapport, jamais en production.

## Structure

3. **URLs à plat** `formation-vca-ligne-hierarchique.html`, `formation-diisocyanates.html`, `formation-fibre-optique.html`
   et `article-fibre-*.html`. C'est la convention du site (toutes les pages sont à la racine). Les anciennes adresses
   WordPress se traitent par des redirections 301 (`docs/redirects.md`), pas en recréant leurs chemins.
4. **Gabarit « fiche technique » séparé** (`css/formation-fiche.css`, préfixe `fx-` ; `js/formation-fiche.js`). Le
   gabarit VCA Base n'est pas modifié (aucun risque de régression). L'en-tête, le pied de page et le socle CSS en ligne sont
   repris de `formation-vca-base.html`. La duplication existait déjà : elle est signalée en dette (P2), pas corrigée ici.
4 bis. **Une direction artistique par formation** (02/10/2026, retour du propriétaire : « effet copier-coller ») : chaque
   fiche charge, après le gabarit commun, sa propre feuille (`css/fiche-vlh.css`, `fiche-dii.css`, `fiche-fib.css`) et
   recompose son en-tête et ses informations essentielles. La colonne latérale collante disparaît de ces trois pages :
   les faits suivent l'en-tête, les boutons restent dans l'en-tête sur mobile. Détail : `docs/design-references.md`.
5. **Articles** :
   - VCA LH et diisocyanates : en **fenêtre native `<dialog>`** (`js/article-modal.js`, `css/article-modal.css`), avec
     lien direct `#article-<slug>`, bouton retour du navigateur, retour du focus, et lecture **sans JavaScript** (les
     articles sont dans la page, en fin de document).
   - Fibre : ces articles avaient leur propre URL sur l'ancien site. Ils gardent donc une **page autonome**
     (`article-fibre-*.html`) **et** une modale sur la page formation.
   - L'article « Optimisation des réseaux » n'est **pas publié** (chiffres sans source). L'ancienne URL est redirigée.
6. **Date des articles** : les pages d'origine ne donnent ni date ni auteur. On affiche donc « Mis en ligne sur ce site le
   1er octobre 2026 » et « Dernière vérification », sans antidater.

## Sources et vérification

7. **Registre des sources** `js/sources-data.js` : documents (`DOC-…`) et affirmations (`SRC-…`), avec le passage cité,
   la seconde source, le statut et la date. `docs/content-sources.md` est **généré** (`scripts/build-sources-doc.js`).
   `scripts/check-sources.js` vérifie que chaque `data-src` des pages renvoie à une affirmation publiable.
8. **Sur les pages** : une section « Sources » avec date de consultation, « (nouvel onglet) » en texte masqué,
   `rel="noopener noreferrer"`, et des `citation` (`CreativeWork`) dans le JSON-LD.
9. **Liens externes** : `scripts/check-external-links.js` et `.github/workflows/check-external-links.yml` (chaque
   mois, ouvre ou commente une issue). Trois sites renvoient un 403 aux robots (Cisco, ECHA ×2). Ils ont été
   vérifiés à la main dans un navigateur et sont classés « anti-robot », pas « mort ».

## Contenu

10. **Examen VOL-VCA** : jamais « examen inclus », jamais « Wisy délivre le diplôme ». Wisy Safety n'est pas dans
    la liste des centres d'examen reconnus par BeSaCC-VCA. La page parle de **préparation** à l'examen.
11. **Diisocyanates** : « exigée pour les usages industriels ou professionnels à 0,1 % ou plus », jamais « obligatoire »
    sans nuance, jamais « certificat européen », **aucun montant d'amende** (l'ancien « 250 €/jour » est sans source).
12. **Image du hero diisocyanates** : une **plaque typographique** (référence du règlement et ses 4 règles) plutôt
    qu'une image IA d'un produit dangereux, qui aurait pu induire en erreur. VCA LH et fibre réutilisent les visuels du
    catalogue. Les images IA de l'ancien site sont légendées « Illustration ».
13. **Prix** : « sur demande » sur les pages et « Sur devis » à l'inscription (commit `b96b8fa`). Le bordereau de
    l'ancien site (295 / 95 / 650 €) contredit ses propres pages (280–370 € ; 200 €).

## Maillage, recherche, assistant

14. **Menus** (en-tête et mobile, toutes les pages), **catalogue**, **accueil**, **fil d'Ariane JSON-LD**, **sitemap** :
    pointent vers les nouvelles pages. Le **pied de page n'est pas modifié** : il liste des services et pages générales,
    pas les formations une par une (le lien « Formations » suffit), et il est copié dans chaque page.
15. **Recherche** : le moteur existant, qui lit le registre, est conservé. Ajouts : mots-clés et synonymes métier
    (VOL, chef d'équipe, OTDR, épissure, FTTH, polyuréthane…) et 8 articles indexés. **Pas de tolérance aux fautes de frappe** :
    `search.js` est à 1,3 Ko de son budget de 62 Ko. C'est à faire avec un relèvement de budget justifié.
16. **Assistant** : il reste **déterministe** (aucun appel à un modèle d'IA en production). Il cite le contenu
    vérifié et renvoie vers `page#sources` : la validation des liens n'autorise que les pages du site. Règles détaillées
    dans `docs/chatbot-system-prompt.md`, tests dans `docs/chatbot-tests.md`.

## Traductions et SEO

17. **Traductions** : générateur `scripts/build-i18n-fiches.js` (le français est lu dans le HTML, les autres langues
    dans `content/i18n/`). Une seule URL par page et pas de `hreflang` : décision existante du site
    (`docs/README-I18N.md`). Choix de traduction : `docs/translations-review.md`.
18. **SEO** : titres ≤ 60 caractères, descriptions ≤ 155, canonical, `lastmod` connu seulement dans le sitemap, JSON-LD
    `Course` **sans** `offers` ni `timeRequired` (aucune donnée confirmée), `BreadcrumbList`, `Article` pour les pages
    d'articles. Tout est généré par `scripts/build-seo.js`.

## Budgets et tests

19. **Budgets JS relevés**, avec justification écrite dans `tests/perf-budget.test.js` : `trainings-data.js` 28 → 40 Ko,
    `site-content.js` 26 → 31 Ko (3 formations avec faits officiels sourcés, 8 articles indexés).
20. **Tests** : 456 tests, dont 3 échecs **préexistants**, déjà présents au début de la mission et liés au service VCA
    Entreprise : le guide `docs/README-VCA-ENTREPRISE.md` est absent, et deux contrôles de `site-content.test.js`
    attendent l'entrée `vca-entreprise` dans des listes dérivées du registre. Non corrigés : hors périmètre. Aucun test existant
    n'a été affaibli : les attentes modifiées remplacent des durées non confirmées par des faits sourcés.

# Décisions — formation « Conseiller en prévention niveau III » (CP3, 19/11/2026)

21. **Une fiche « thème registre »** (`css/fiche-cp3.css`) sur le socle `fx-`, comme les trois fiches du 01/10 : la plaque du Code tient lieu
    d'image, outil « Quel niveau pour mon entreprise ? » (groupes A–D, art. II.1-2) dont la règle vit dans le registre
    (`cp3Outcome`, testée), pas dans le script de la page.
22. **Wisy Safety figure sur la liste du SPF Emploi** (entrée « Wisy asbl », constat du 19/11/2026, `SRC-CP3-010`). La première version de la
    page disait le contraire : la liste, longue, avait été lue en partie. Conséquence : la page l'affirme, avec date, lien et nature
    exacte de l'inscription (notification, retirable après contrôle). Le drapeau `official.spfListed` du registre la pilote ; un test échoue
    si la page affirme ce que le registre ne confirme pas.
23. **Mots interdits, même une fois inscrite** : « agréé / agrément » (le SPF les réserve aux niveaux I et II), « reconnu par le SPF »
    (le Code dit « jugé avoir satisfait », art. II.4-24), « certificat officiel » (le Code prévoit une attestation de participation,
    art. II.4-25). Tests : `tests/cp3.test.js`.
24. **Prix, durée de session, langue(s), dates : « sur demande »** (« Sur devis » à l'inscription). « 40 heures » n'est affiché que comme
    minimum légal (art. II.4-25, 3°). La liste du SPF indique « français » pour Wisy asbl : non repris tant que non confirmé session par session.
25. **Contrôle des sources** : `scripts/check-sources.js` ignore aussi `https://wisysafety.be/` (canonical sans « www » depuis le 23/10) ; il
    échouait sur les 5 fiches existantes. Focus clavier de la page : anneau épinette (5,7:1) au lieu de l'anneau « brume » du socle (2,8:1).

## Inscriptions via l'agenda (07/12/2026)

26. **On s'inscrit depuis une date, pas depuis le formulaire.** Demande de Wisy Safety, option « Oui, tout le parcours » :
    les boutons « S'inscrire » des formations à sessions mènent à `agenda.html?formation=<id>#sessions-a-venir` ; le
    formulaire exige une date dès qu'une session réservable existe ; `inscription.html` sort de Google (`noindex,follow`,
    hors sitemap). Raison : 200 liens menaient au formulaire avec « Date à convenir » par défaut, si bien que les sessions
    publiées ne se remplissaient pas. Pour revenir en arrière : remettre `signupUrl` à `inscription.html?formation=<id>`
    dans `js/trainings-data.js`, retirer `noindex: true` de `scripts/build-seo.js` et relancer `node scripts/build-seo.js`.
27. **Ce qui reste volontairement vers le formulaire** : les formations sans session (VCA ligne hiérarchique, VCA Entreprise,
    BEPS, fibre optique), la demande « Demander une date » de l'agenda, le lien de la politique de confidentialité (page où
    les données sont collectées) et la page 404. BA4 garde `inscription.html?formation=ba4` comme « Page du site » dans la
    feuille (`google-sheets/reservations.gs` non modifié : rien ne change côté feuille).

## Tarif VCA Base (07/12/2026)

28. **VCA Base : 250 € TVA comprise (TVAC), par participant, examen inclus.** Tarif communiqué par Wisy Safety le
    07/12/2026. Il est saisi une seule fois, dans `js/trainings-data.js` (`price: { amountCents: 25000, vatIncluded: true }`),
    et repris tel quel par la page, le catalogue, l'accueil, les deux articles VCA, la recherche, l'assistant, le parcours
    d'inscription (carte, total et e-mail à l'équipe) et les données structurées (`Course` et `EducationEvent`). Les textes
    traduits (10 langues) disent la même chose dans chaque langue ; la FAQ « TVA » renvoie au tarif de la page, sans
    montant écrit en dur. Pour changer le prix : modifier `amountCents` dans `js/trainings-data.js`, les textes
    `vca.gl_price_v`, `vca.cta_price`, `vca.faq_3_a`, `fo.f1c`, `home.vca_price`, `a1.tarif_p1`, `a1.cta_p`, `a2.cta_p`
    (`js/i18n-data-*.js`) et le HTML français correspondant, puis `node scripts/build-seo.js && node scripts/sync-edge.js`.
29. **Mentions belges « TVAC » / « HTVA »** (au lieu de TTC / HT) dans `Trainings.formatPrice`. La recherche et
    l'inscription traduisent la mention (`price.vat_incl` / `price.vat_excl`) ; un tarif sans statut TVA n'en affiche aucune.
    La TVA n'est pas recalculée (`vatRate: null`) : le montant affiché est déjà TVA comprise.
30. **Feuille Google** : la colonne « Tarif » de la ligne `vca-base` devient « 250 € TVAC — paiement le jour de la
    formation » dans `google-sheets/reservations.gs`. Ce texte est informatif (le site lit son prix dans le registre) ; il
    ne change dans la feuille que si le script est recollé puis `installer` relancé (les lignes existantes sont gardées).
    Les sessions et les réservations ne sont pas touchées.

## Tarif VCA Base corrigé et mis en avant (08/12/2026)

31. **VCA Base : 300 € TVA comprise (TVAC), par participant, examen inclus.** Wisy Safety a précisé le 08/12/2026 que
    « 250 € » est le prix **hors TVA** : le site affiche le prix TVA comprise, 300 €, montant donné par Wisy Safety
    (remplace la décision 28 : le 07/12, 250 € avait été publié à tort comme prix TVAC). Registre :
    `price: { amountCents: 30000, vatIncluded: true }`. Aucun montant HTVA n'est affiché : 250 € + 21 % = 302,50 €, et
    300 € TVAC = 247,93 € HTVA — afficher les deux montants côte à côte serait incohérent tant que Wisy Safety n'a pas
    choisi lequel fait foi.
32. **Prix visible sans chercher.** Demande de Wisy Safety : le client doit voir le prix TVA comprise tout de suite. Le prix
    apparaît désormais : en haut de la page VCA (bloc sombre « Prix par personne · 300 € TVAC · TVA comprise · Examen
    inclus », avant la liste des atouts), dans la ligne « Prix » surlignée du résumé, dans la carte d'inscription (montant
    en grand), dans la barre d'action mobile, sur la carte du catalogue, à trois endroits de l'accueil (carte flottante du
    hero, tuile « formations », carte billet + étiquette), sur chaque date de l'agenda (lu dans le registre par
    `js/agenda.js`, mention TVA traduite) et dans les réponses « Tarifs » et « TVA » du Centre d'aide (10 langues).
    Les phrases qui renvoyaient vers le Centre d'aide « pour la TVA » (`vca.gl_note`, `vca.cta_note`, `a1.tarif_p2`)
    disent maintenant « TVA comprise : c'est le montant que vous réglez sur place ». Tests : `tests/vca-base.test.js`
    (« prix bien visible »), `tests/home.test.js`.
33. **FAQ : un seul montant autorisé**, celui de la VCA Base, dans `faq-tarifs-prix` et `faq-tarifs-tva` (exception
    au garde-fou « aucun prix codé en dur », comme le seuil officiel de l'examen). `tests/faq.test.js` exige que ces deux
    réponses citent exactement le montant du registre ; `tests/faq-i18n.test.js` exige les mêmes chiffres dans les 9
    traductions. Si le prix change : `amountCents`, les textes listés en 28 + `vca.cta_price`, `fo.f1c`, les deux
    réponses FAQ (10 langues), le HTML français, puis `node scripts/build-seo.js && node scripts/sync-edge.js &&
    node scripts/sync-faq-edge.js`.


## VCA Base payée par virement (08/12/2026) — REMPLACÉ le 17/12/2026 (décisions 51 à 55)

34. **Moyen de paiement de la VCA Base : virement** sur le compte de **Wisy Safety ASBL** (numéro retiré du dépôt le 17/12/2026 ; titulaire
    choisi par Wisy Safety le 08/12/2026). **VCA Base seulement** : les autres formations restent payées sur place, le
    jour de la formation. Pas de paiement en ligne (la décision du 27/11/2026 tient toujours).
35. **Aucune place bloquée avant le paiement.** L'inscription arrive « En attente de paiement » et ne compte pas dans
    les places ; la place est prise quand Wisy Safety valide le virement (menu *💶 Paiement reçu*), donc **dans l'ordre
    des paiements reçus**. Une même demande ne peut jamais dépasser la capacité de la session.
36. **Délai : 3 jours** après l'inscription, au plus tard la fin des inscriptions de la session. Ensuite l'inscription
    passe « Expirée » (sans e-mail) ; un virement arrivé en retard est accepté s'il reste de la place.
37. **Session complète avant le paiement → e-mail automatique** aux inscrits non payés : « Session complète : ne faites
    pas le virement » (lien vers les autres dates). Si quelqu'un paie quand même, le menu refuse de dépasser la
    capacité et propose : autre date, remboursement ou capacité augmentée.
38. **Communication structurée belge** (clé modulo 97) **unique par inscription** : c'est elle qui
    relie le virement à la ligne de la feuille. **QR code EPC** (norme européenne « SEPA Credit Transfer », lu par les
    apps bancaires belges) avec bénéficiaire, IBAN, montant et communication. Encodeur écrit dans `js/transfer.js`
    (aucune bibliothèque externe), relu par un vrai lecteur de QR code (CoreImage, macOS) le 08/12/2026.
39. **L'IBAN n'est affiché qu'APRÈS l'inscription** (écran + e-mail), jamais sur la page VCA ni dans la FAQ : chaque
    virement porte ainsi une communication structurée. Les textes de la page VCA, de l'article « coût », de la FAQ et de
    l'assistant disent « paiement par virement, place réservée au paiement » (10 langues). Ceci remplace la phrase de la
    décision 32 « c'est le montant que vous réglez sur place » pour la VCA Base.
40. **Mêmes réglages des deux côtés** : bloc `TRANSFER` du script (`google-sheets/reservations.gs`, version 1.4.0) et
    `BANK_TRANSFER` de `js/trainings-data.js`. `tests/transfer.test.js` vérifie qu'ils sont identiques et que le montant
    = le prix du registre. **Mise en ligne : script 1.4.0 d'abord** (Installer / réparer + Nouvelle version), site ensuite.
41. **À confirmer par Wisy Safety** : nom EXACT du titulaire tel qu'enregistré à la banque (vérification du bénéficiaire
    dans les apps bancaires) ; textes juridiques (CGU `cgu.tool_insc_l`, confidentialité `pp.insc_where`, `pp.s11_p1`)
    qui décrivent encore l'inscription sans paiement — non modifiés (textes juridiques : à valider par Wisy Safety).

## Grille de prix, toujours TVA comprise (09-10/12/2026)

42. **Grille de prix décidée par Wisy Safety (09/12/2026), TVA comprise, par personne** : VCA Base 300 € (1 jour, examen
    inclus, payée par virement) ; VCA Ligne hiérarchique (VOL-VCA) 449 € (2 jours, examen inclus) ; Nacelles élévatrices
    329 € (1 jour, par type de nacelle) ; BA4 — personne avertie 299 € (1 jour) ; BEPS 99 € (15 heures) ; Diisocyanates
    109 € (½ journée) ; Conseiller en prévention niveau III 990 € (7 jours, 40 heures minimum légal) ; Fibre optique 390 €
    **par jour de formation** (nombre de jours selon le parcours) ; Certificateur PEB 695 € à Bruxelles (environ 5 jours)
    et 990 € en Wallonie (environ 7 jours), **formation seule** — les frais administratifs régionaux s'y ajoutent ;
    VCA Entreprise et WiSy Coordination : **sur devis**. Hors VCA Base, paiement sur place le jour de la formation.
    Montants saisis une seule fois dans `js/trainings-data.js`. Remplace, pour le prix et la durée, les décisions 13 et 24
    (« sur demande ») et le « en cours de préparation » du 10/11/2026.
43. **VCA Base : 300 € TVAC** (confirmé par Wisy Safety le 10/12/2026 ; pas 259 €). `CONFIG.TRANSFER` du script Google
    reste à 30000 (non modifié).
44. **Aucun montant hors TVA affiché, nulle part** (décision du 10/12/2026). Chaque prix dit « TVAC » / « TVA comprise »
    dans la langue du visiteur (10 langues) : plus de ligne « soit … HTVA », plus de clés `price.vat_excl` / `price.htva_line`,
    plus de `formatPriceExclVat` / `vatExcludedCents`. `Trainings.formatPrice` ne formate qu'un prix TVA comprise ; un prix
    qui ne le serait pas s'affiche « Sur devis ». Remplace la décision 29 (mentions « TVAC / HTVA »). L'assistant (local et
    serveur) a la même consigne : jamais « HT », « HTVA » ni « hors TVA », aucun calcul de montant.
45. **VOL-VCA : examen inclus** dans le prix (grille du 09/12/2026). Remplace la décision 10 sur ce point ; restent
    interdits « Wisy Safety délivre le diplôme » et toute mention de centre d'examen reconnu.
46. **Inclus dans le prix : l'attestation / le certificat de participation, rien d'autre.** Aucune mention de supports de
    cours ni de repas inclus (retirés : « Supports pédagogiques » des cartes PEB, « matériel pédagogique inclus » du BEPS).
47. **Affichage depuis le registre.** `js/prices.js` rend chaque prix (repères `data-price-of`, `data-price`,
    `data-price-tpl` avec `{price}`, `{amount}`, `{price:ID}`) dans la langue du visiteur (« 300 € TVAC », « €300 incl. VAT »,
    « € 300 incl. btw »…) ; `scripts/build-prices.js`, appelé par `scripts/build-seo.js`, écrit le même texte dans le HTML
    (lisible sans JavaScript et par Google). Les anciennes clés de prix écrites en dur (`vca.cta_price`, `vca.gl_price_v`,
    `home.vca_price`) sont retirées. Centre d'aide « Tarifs » et « TVA » : toute la grille, 10 langues. Données
    structurées : offre TVA comprise pour chaque formation à prix et pour les deux parcours PEB ; fibre en
    `UnitPriceSpecification` par jour. **Pour changer un prix** : `amountCents` dans `js/trainings-data.js`, les réponses
    FAQ « Tarifs » et « TVA » (`js/faq-data.js` + 9 traductions), puis `node scripts/build-seo.js && node scripts/sync-edge.js
    && node scripts/sync-faq-edge.js` ; `tests/prices.test.js` signale tout oubli. Remplace les procédures des décisions 28 et 33.
48. **Feuille Google non touchée.** Sa colonne « Tarif » (information pour l'équipe) garde « Paiement le jour de la
    formation » pour les formations payées sur place ; `tests/reservations.test.js` l'accepte. **Ne jamais relancer
    « Installer / réparer » sur la feuille réelle** (consigne du propriétaire du 10/12/2026 : elle recréerait des colonnes et
    onglets supprimés) — cette consigne prime sur la mention de la décision 40.
49. **Conditions de vente** : restent à l'état de proposition, rien n'est publié.
50. **Budget** `js/trainings-data.js` relevé de 46 à 49 Ko (grille de prix, BA4, PEB, virement), justification dans
    `tests/perf-budget.test.js`. Tests : 634, dont 1 échec **préexistant sans lien** (certificats, « Préparer la feuille »).

## VCA Base payée sur place, le jour de l'examen — virement supprimé (17/12/2026)

51. **Plus aucun paiement par virement, plus aucun numéro de compte** (demande de Wisy Safety du 17/12/2026 : « supprime
    les modules de paiement ainsi que le numéro de compte »). Remplace les décisions 34 à 41 et, pour la VCA Base, la
    mention « payée par virement » des décisions 42, 43 et 50. Aucun paiement en ligne (la décision du 27/11/2026 tient).
52. **VCA Base : 300 € TVAC par participant, examen inclus, payée sur place le jour de l'examen.** Registre :
    `payment: "exam-day"` dans `js/trainings-data.js` (le prix reste saisi une seule fois). Les autres formations restent
    payées sur place, le jour de la formation (`payment: "on-site"`). Textes de la page VCA, de l'article « coût », du
    tableau des tarifs, de l'inscription, de la FAQ et de l'assistant mis à jour dans les 10 langues.
53. **Supprimés** : `js/transfer.js` (carte, QR code EPC, communication structurée), `BANK_TRANSFER`, la carte
    `#reg-transfer` de l'inscription, les styles `.wtr*`, les clés `tr.*`, `sess.*_tr` et autres clés du virement,
    `tests/transfer.test.js`, et le numéro de compte d'une ancienne page archivée (`content/_legacy/sinscrire.md`).
    `tests/paiement-vca.test.js` vérifie qu'aucun numéro de compte ni communication structurée ne revient dans le dépôt.
    L'ancien numéro reste dans l'historique git du dépôt public (pas de réécriture de l'historique).
54. **Script Google 1.5.0** : plus de bloc `TRANSFER`, plus de menu *💶 Paiement reçu*, plus d'e-mail de virement ; une
    inscription VCA Base est confirmée comme les autres. Les anciennes lignes *En attente de paiement* (1.4.0) ne prennent
    aucune place et se confirment avec *✔ Confirmer la réservation sélectionnée*, s'il reste de la place (vérifié sous
    verrou). Le site affiche « en attente » si l'ancien script répond encore `awaiting_payment`.
55. **Mise en ligne : script 1.5.0 d'abord** (coller › Enregistrer › Déployer › Gérer les déploiements › ✏ › Nouvelle
    version, **sans** *Installer / réparer*, décision 48), **site ensuite**. Sinon la version 1.4.0 continue d'envoyer
    les instructions de virement par e-mail.

**55 bis. E-mails d'inscription refaits, script 1.6.0** (demande de Wisy Safety du 25/12/2026). Une seule phrase pour toutes les
formations : « Le paiement se fait sur place, le jour de la formation. » Les e-mails ne parlent plus de virement ni de paiement en
ligne, même pour dire qu'il n'y en a pas, et la ligne « Détail dans la feuille… » est retirée. L'avis à l'équipe dit si la
confirmation du client est vraiment partie. Les textes du site (« le jour de l'examen » pour la VCA Base) n'ont pas été modifiés.
Détails : `docs/README-RESERVATIONS.md`, section 3 ter.

**55 ter. Confirmation du client enrichie, script 1.7.0** (demande de Wisy Safety du 25/12/2026 : se distinguer des principaux centres
de formation belges). Ce qui fait la différence est vérifiable, sans superlatif ni comparaison : dessin original et programme propres à
chaque formation, déroulement, examen en chiffres, rendez-vous pour l'agenda, e-mail dans la langue du client (fr, nl, en). Tous les
faits viennent des fiches du site, un test le contrôle. Un rappel automatique avant la formation n'est **pas** inclus : ce
serait un nouvel envoi aux clients, à décider par Wisy Safety, et les sessions n'ont pas encore d'horaire.

**55 quater. Feuille Google simplifiée, script 1.8.0** (demande de Wisy Safety du 25/12/2026 : « un google sheet simple d'utilisation »).
Onglets *Écarts Outlook* et *Journal* supprimés, colonnes du virement et de la facturation retirées de *Réservations*, page *Accueil*,
formations à jour. La synchronisation Outlook reste dans le script (elle n'est pas branchée) : l'onglet des écarts n'apparaît que si
elle en trouve un. Les erreurs vont dans Apps Script › Exécutions. Tout passe par un seul menu relançable, *🧹 Ranger la feuille…*, qui
ne supprime aucune inscription. Il répare aussi un décalage constaté ce jour-là (participants en face de la mauvaise personne après une
suppression de cellules), seulement si l'onglet *Participants* le prouve. BA5, CP2, CP1 et accompagnement sont dans *Formations* sans
réservation en ligne, comme sur le site. Mode d'emploi : `docs/README-RESERVATIONS.md`, section 3.

**55 quinquies. Tableau de bord et grand nettoyage, script 1.9.0** (demande de Wisy Safety du 25/12/2026, le soir : « supprime […] tout ce
qui est avant le 25-12-2026 sauf les réservations qui [sont] après », « supprime la page d'envoi », « quelque chose de pro »).
- **Avant le 25/12/2026** : lecture par date de **session**, pas par date d'inscription. Les demandes sans date et les messages, qui n'ont
  pas de session, sont jugés sur leur date de réception. Suppression définitive, annoncée ligne par ligne avant de confirmer ; une copie
  complète de la feuille a été faite avant dans le Drive de Wisy Safety.
- **File d'envoi masqué, pas supprimé** : c'est par lui que partent toutes les confirmations et leurs nouveaux essais. Les échecs, qu'on
  ne verrait plus, remontent dans *À faire* sur la page d'accueil. Ses anciennes lignes sont vidées sur place, jamais supprimées, pour
  ne pas décaler un envoi en cours.
- **Demandes sans colonne Statut** : une ligne présente = un message à traiter ; on la supprime une fois la réponse partie.
- **Noms des participants sur l'accueil** : la feuille est privée (partage limité à son propriétaire, vérifié le 25/12/2026).
- **Une ligne = une inscription, un nom par ligne dans la case** (1.9.1, même soir) : les noms à la suite faisaient croire à une erreur. La
  ligne n'est pas coupée en plusieurs : les places, l'annulation et la confirmation se comptent par inscription.

## Seules la VCA Base et les Nacelles gardent un prix affiché (17/12/2026)

56. **Prix affichés : VCA Base (300 € TVAC, examen inclus, payée le jour de l'examen) et Nacelles élévatrices (329 € TVAC
    par type de nacelle, payée le jour de la formation), rien d'autre** (demande de Wisy Safety du 17/12/2026 : « tu me
    supprimes tous les prix de toutes les formations, tu gardes que le prix de la formation VCA et la formation
    nacelles »). Lecture retenue : « la formation VCA » = la VCA Base ; la VCA Ligne hiérarchique (VOL-VCA) passe donc
    aussi « Sur devis » (un mot suffit pour lui rendre son prix). Remplace la grille des décisions 42 à 50 pour les autres
    formations.
57. **Toutes les autres offres sont « Sur devis »** : VOL-VCA, BA4, BEPS, Diisocyanates, Conseiller en prévention
    niveau III, Fibre optique, Certificateur PEB (Bruxelles et Wallonie), en plus de VCA Entreprise et WiSy Coordination.
    Registre : `price: null` dans `js/trainings-data.js` (le mode de paiement `on-site` est gardé et reste affiché).
    Pages, tableau des tarifs, FAQ « Tarifs » (10 langues), réponses des fiches, assistant (« … est sur devis ») et copie
    serveur (`supabase/functions/chat/*.generated.ts`) mis à jour. Aucune offre chiffrée dans les données structurées
    de ces formations. Les anciens montants ne sont plus cités nulle part, pas même comme « non confirmés ».
58. **Rien à changer dans la feuille Google ni dans le script** (`google-sheets/reservations.gs` ne porte aucun prix).
    Tests : `tests/prices.test.js` (grille réduite + tableau des tarifs), PEB, CP3, FAQ, assistant, SEO et registre
    adaptés à la nouvelle règle.

## BA4 et BA5, CP1 / CP2 / CP3, accompagnement en sécurité (25/12/2026)

59. **Trois pages ajoutées** (demande de Wisy Safety du 25/12/2026) : `formation-ba4-ba5.html`,
    `formations-conseiller-prevention.html` (page d'orientation CP1 / CP2 / CP3) et `accompagnement-securite.html`. Chacune répond
    à une seule question et renvoie vers les deux autres. La fiche CP3 existante reste la page du cours de base.
60. **CP2 et CP1 : « sur demande », sans promettre le titre** (choix de Wisy Safety du 25/12/2026). Le cours des niveaux II et I doit
    être agréé par le ministre de l'Emploi et Wisy Safety ne figure pas sur la liste des cours agréés (relue le 25/12/2026). Le site
    ne dit donc jamais que ces cours sont donnés ou agréés chez Wisy Safety : il explique la règle et ouvre le formulaire.
    `tests/ba4-cp-accompagnement.test.js` le vérifie. Si un agrément est obtenu : mettre à jour la page, le registre et ce test.
61. **BA4 et BA5 : une seule page.** C'est l'employeur qui reconnaît le travailleur BA4 ou BA5, par écrit ; Wisy Safety remet une
    attestation de participation. Jamais « certification » ni « habilitation délivrée ». La BA4 dure 1 jour (agenda) ; la durée et les
    dates de la BA5 ne sont pas confirmées : « sur demande ».
62. **La feuille Google ne change pas.** Le registre du site a une formation `ba4-ba5` sans `registrationId`, dont `sessionIds: ["ba4"]`
    désigne les sessions de l'agenda. Les inscriptions BA4 gardent l'identifiant `ba4`, le seul que le script connaisse. La BA5 passe
    par le formulaire de contact (`contact.html?subject=ba5`).
63. **Accompagnement en sécurité** : quatre services (former le conseiller, appuyer la politique de prévention, état des lieux,
    coordination de chantier), sur devis. La page dit clairement qu'il ne remplace ni le service interne ni le service externe.
64. **`content/i18n/` resynchronisé.** Des textes avaient été corrigés directement dans `js/i18n-data-{fiche,vlh,diiso,fibre,cp3}.js`
    (tarifs de décembre) sans passer par `content/i18n/` : la génération suivante les aurait effacés. Les JSON reprennent maintenant
    les textes publiés, et un test lance `build-i18n-fiches.js --check` pour que l'écart ne revienne pas.

## Fiches d'information lues en ligne, sans téléchargement (25/12/2026)

65. **Une fiche par formation et par service, dans la page concernée** (demande de Wisy Safety du 25/12/2026 : « je ne veux pas qu'elle
    soit téléchargeable, ça doit être à titre informatif »). Les 11 fiches s'ouvrent dans une fenêtre de lecture ; le catalogue les
    réunit aussi, avant les tarifs. Le Certificateur PEB n'a pas de fiche.
66. **Aucun PDF n'est publié.** Un PDF affiché dans une page reste un fichier que le navigateur a déjà téléchargé. La fiche est donc une
    vraie page de texte, lisible sur un téléphone et traduisible. Clic droit, copie, glisser, Ctrl/Cmd + S, P, C et A sont neutralisés
    pendant la lecture, et l'impression ne donne qu'une phrase. Limite connue : aucun site ne peut empêcher une capture d'écran.
67. **Français, néerlandais, anglais.** Les sept autres langues du site affichent la fiche en français et le disent.
68. **`RECHERCHE/` exclu de la publication.** Rien n'empêchait wisysafety.be de servir ce dossier de travail (prospects, e-mails, fiches).
    Il reste visible dans le dépôt GitHub, qui est public : à déplacer hors du dossier du site.

## Visibilité sur Google en Belgique (25/12/2026)

69. **Six pages de plus à leur propre adresse** : cinq en néerlandais (catalogue, VOL-VCA, nacelles, BA4/BA5, diisocyanates) et la VCA
    de base en anglais. Google ne lit que le HTML servi, donc le français ; un Bruxellois néerlandophone qui cherche « hoogwerker
    opleiding » ne pouvait pas trouver le site. Les copies sont générées depuis la page française, jamais éditées à la main.
70. **Pas de version néerlandaise des premiers secours** tant que la question du brevet BEPS (Croix-Rouge) reste ouverte, ni des pages
    PEB, qui portent sur des règles régionales. Mieux vaut peu de versions utiles que dix copies de chaque page.
71. **Titres Google** : le nom de la formation d'abord, puis « Bruxelles ». Une description ne promet plus de tarif ou de session que la
    page n'affiche pas (PEB). VCA entreprise : « Préparer la certification », car Wisy Safety accompagne et ne certifie pas.
72. **Huit langues pour la VCA de base** (confirmées par Wisy Safety le 25/12/2026) : page, FAQ et données pour Google.
73. **Rien n'a été changé pour la vitesse** : mesures du site en ligne sur mobile, 97 sur 100 en performance et 100 en SEO pour l'accueil.

## Formulaire d'avis sans e-mail ni société (26/12/2026)

74. **L'adresse e-mail et la société ne sont plus demandées** (demande de Wisy Safety). La page, le script de la feuille, la politique de
    confidentialité et les CGU (version 1.1) disent la même chose dans les 10 langues. Les colonnes restent dans la feuille : elles
    contiennent les avis plus anciens.
75. **Le site marche avec l'ancien et le nouveau script de la feuille.** L'ancien refuse un avis sans e-mail : l'avis repart alors une
    fois avec une adresse de service de Wisy Safety. Personne n'a donc à coller le script le jour même de la publication.
76. **Limite d'envoi** : sans e-mail, plus de limite par personne ; il reste 30 avis par heure et 100 par 6 heures, le champ piège et
    surtout la relecture avant publication.

## Pages non indexées par Google (26/12/2026)

77. **Lecture du rapport Search Console** (données du 04/12/2026) : 238 adresses indexées, 111 non. Le site n'a que 34 pages : le reste
    vient surtout des liens `?lang=xx` (dix par page). Sur les 111, 51 sont des traductions rattachées à la page française et 9 des
    redirections : rien à corriger. Les 21 « introuvables » sont d'anciennes adresses WordPress. 28 sont explorées mais pas retenues.
78. **Douze anciennes adresses de plus redirigées**, celles que Google montre encore. Une page de redirection existe désormais aussi
    pour `/formations/`, `/agenda/`, `/mentions-legales/` et `/avis/` : la table de la page 404 ne suffit pas, Google y voit une erreur.
79. **La VCA de base à sa propre adresse dans les 8 langues confirmées** (de, it, ro, bg, ar ajoutées) : ses variantes `?lang=` recevaient
    déjà des clics. Un lien `?lang=xx` y mène maintenant. Afrikaans et slovène restent traduits sur place : Wisy Safety ne donne pas
    la formation dans ces langues.
80. **Les autres liens `?lang=xx` ne changent pas pour l'instant** : certains apparaissent dans Google. À revoir avec les chiffres de
    janvier plutôt que de tout bloquer.

## Feuille « Avis » sans e-mail ni société (26/12/2026)

81. **Les deux colonnes disparaissent aussi de la feuille Google**, à la demande de Rayane. Elles ne contenaient que deux avis d'essai.
    Le script `google-sheets/avis.gs` ne lit, n'enregistre et ne publie plus ces champs, même si une ancienne page les envoie encore.
82. **L'adresse de service `info+avis-…` est retirée** (décision 75) : elle ne servait qu'avec l'ancien script de la feuille.
83. **Formules du tableau de bord des avis avec « ; »** : la feuille est réglée en français (fr_BE), les virgules y donnaient `#ERROR!`
    dans toutes les cases. Les barres de répartition sont écrites avec `REPT`, lisible dans toutes les langues. Un test l'impose.

## Page fibre optique complétée (26/12/2026)

84. **La page fibre répond à plus de questions** (demande de Rayane) : « formation fibre optique » est vers la 5e place dans Google et
    « formation fibre optique belgique » vers la 10e. Ajouts : quel module choisir, la soudure en six étapes, la fibre en Belgique,
    quatre questions. Chaque fait a sa source (FOA, IBPT, Proximus) ; la règle VCA est celle de Proximus, pas de tout le secteur.
85. **Rien d'inventé** : durées, dates, matériel et document remis restent « sur demande » tant que Wisy Safety ne les a pas confirmés.
    Les 9 traductions n'ont pas été relues par une personne de chaque langue.

## Plan « Ce qui la fera monter » : articles, VCA Entreprise, dates (26/12/2026)

86. **Quatre articles écrits en français uniquement** (`article-cest-quoi-le-vca`, `article-cest-quoi-le-beps`,
    `article-harnais-nacelle-obligatoire`, `article-devenir-conseiller-prevention-niveau-3`) : ils répondent à des recherches françaises
    relevées dans la Search Console. Le corps porte `lang="fr" dir="ltr" data-lang-only="fr"` ; dans les autres langues, une note dit que
    l'article est en français. Titre et résumé sont traduits pour la recherche du site. Motif : 36 traductions non relues de textes
    réglementaires seraient un risque sans gain, Google ne lit que la version servie.
87. **VCA Entreprise : délais officiels au lieu de « 2 à 6 mois »**. La checklist 2026/6.1 (SSVV) demande un système appliqué au moins
    3 mois avant l'audit (§ 7.4), 3 mois au maximum pour corriger (§ 7.6), un certificat de 3 ans avec un suivi au moins une fois par an
    (§ 8.1 et 8.2). Sections ajoutées : l'audit, les sous-traitants (§ 10).
88. **Diisocyanates : 1 jour, de 10 h à 16 h** au lieu de « ½ journée » : décision de Wisy Safety du 26/12/2026 pour toutes les
    formations, et horaire des 12 sessions en ligne. Page, catalogue, fiche en ligne, PDF et assistant disent la même chose.
89. **Diisocyanates et conseiller en prévention niveau III : lien vers les dates** de l'agenda au lieu de « communiquées sur demande »,
    puisque des sessions sont ouvertes. Fibre optique et VOL-VCA gardent « sur demande » : aucune session en ligne.
90. **Page anglaise de la VOL-VCA** à sa propre adresse (`vol-vca-training-brussels.html`) : ses variantes anglaises recevaient déjà
    des affichages dans Google. Non relue par une personne de langue anglaise.
91. **Pas ajouté, faute de réponse de Wisy Safety** : durée et dates de la fibre, durée et programme de la BA5, certificats PEB pour les
    particuliers. L'article BEPS dit que le brevet vient de la Croix-Rouge et que Wisy Safety remet un certificat de participation.
