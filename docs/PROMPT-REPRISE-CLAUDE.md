# Prompt de reprise — projet Wisy Safety (état au 08/12/2026, 22 h)

> Copiez TOUT le texte ci-dessous (à partir de « Bonjour ») dans votre autre compte Claude, après avoir ouvert le
> dossier du projet « Wisy Safety 2026 ».
>
> ⚠️ **Mise à jour du 17/12/2026 : le virement de la VCA Base est SUPPRIMÉ.** La VCA Base (300 € TVAC, examen inclus)
> se paie sur place, le jour de l'examen ; plus aucun numéro de compte nulle part ; script Google **1.5.0**. Voir
> `docs/decisions.md` (51 à 55) et `docs/README-RESERVATIONS.md` (section 3 bis). Les parties **3 c**, **4** et le
> premier point de **5** ci-dessous sont **dépassées** : ne les appliquez pas.

---

Bonjour. Je reprends avec toi le projet **Wisy Safety** (site d'un centre de formation sécurité à Anderlecht). Voici
tout ce qui a été fait jusqu'ici et ce qu'il reste à faire. Lis-le en entier avant de commencer.

## 1. Comment travailler avec moi

- Je suis le propriétaire du site, **pas développeur** : explique en **français simple**, sans jargon.
- **Ne fais jamais de commit ni de push sans me demander.** Rappelle-moi de faire le commit quand c'est utile.
- **Vérifie avant de supprimer** quoi que ce soit, et ne touche à aucun dossier en dehors du projet.
- Le dépôt GitHub est **PUBLIC** : jamais de données personnelles (noms, e-mails, téléphones de clients) dans le code.
- **N'invente jamais** de faits : prix, dates, chiffres, textes juridiques. Si une info manque, demande-moi.
- **Textes juridiques** (CGU, confidentialité, mentions légales) : signale ce qui est dépassé, mais ne les réécris pas
  sans mon accord.
- **Design** : je préfère d'emblée un design marquant et travaillé (pas une première version sobre).

## 2. Le projet en bref

- Site **100 % statique** (HTML/CSS/JS, pas de framework, pas de `package.json`), hébergé sur **GitHub Pages** :
  dépôt `RayaneVanOsselt/Wisy-Safety-2026`, **fusionner dans `main` = mettre en ligne** sur https://wisysafety.be.
- **10 langues** (fr, en, nl, af, ar, bg, de, ro, it, sl) : textes dans `js/i18n-data-*.js` (blocs `m("xx", {...})`).
  Attention : `js/i18n-data-inscription.js` contient **deux séries** de blocs de langue.
- **Source unique des formations et des prix** : `js/trainings-data.js` (`WisyTrainings`).
- **Réservations** : une feuille **Google Sheets** privée « Réservations - Wisy Safety » + le script
  `google-sheets/reservations.gs` (déployé en « Application Web », adresse `/exec` dans `js/supabase-config.js`,
  clé `RESERVATIONS_API_URL`). Guide complet : `docs/README-RESERVATIONS.md`. Journal des décisions : `docs/decisions.md`.
- **Pas de paiement en ligne** (décision du 27/11/2026).

### Commandes utiles

Node se trouve dans `~/.local/node/bin` :

```bash
export PATH="$HOME/.local/node/bin:$PATH"
node --test tests/*.test.js        # tous les tests (le motif *.test.js est obligatoire)
node scripts/check-i18n.js         # contrôle des 10 langues (0 erreur attendue)
node scripts/build-seo.js && node scripts/sync-edge.js && node scripts/sync-faq-edge.js   # après un changement de prix / FAQ
```

- `tests/helpers/gas-fake.js` exécute le **vrai** script Google sur une **fausse** feuille : c'est comme ça que le
  script est testé.
- **Aperçu local** : `python3 -m http.server` ne marche pas ici. Utilise un petit serveur Node. Pour tester une vraie
  inscription, ce serveur peut aussi répondre à `/exec` avec le vrai script sur la fausse feuille. Il doit alors
  réécrire `js/supabase-config.js` à la volée : `RESERVATIONS_API_URL` vers `http://localhost:PORT/exec`, EmailJS et
  Supabase vidés, pour **ne jamais toucher la vraie feuille ni envoyer de vrais e-mails**. `.claude/launch.json` a été
  retiré du dépôt : le recréer seulement le temps d'un aperçu, puis l'effacer.
- **Budget de poids** : `js/trainings-data.js` doit rester sous 47 104 octets (actuellement environ 46 500).

## 3. Ce qui a été fait le 08/12/2026 (tout est déjà sur `main`)

**Première chose à faire** : mettre à jour le dossier local, qui avait 6 changements de retard sur GitHub au 08/12 au
soir. Lance `git pull` sur `main`, puis les tests.

### a) Prix VCA Base : 300 € TVAC partout (PR n° 94)

- Le prix est de **300 € TVA comprise** par participant, examen inclus. Il est très visible : page VCA, accueil,
  catalogue, agenda, inscription et FAQ, dans les 10 langues.
- Le registre contient `price: { amountCents: 30000, vatIncluded: true }`.
- Le propriétaire a dit « 250 € = prix hors TVA ». Mais 250 € + 21 % = **302,50 €**, pas 300 €. L'écart est
  **encore à trancher**, et aucun montant hors TVA n'est affiché.

### b) Nettoyage

- Supprimés : `.claude/launch.json`, `assets/.DS_Store`, `js/.DS_Store` et `js/main.js` (inutilisé).
- Le problème de déploiement GitHub Pages a aussi été corrigé.

### c) VCA Base payée par VIREMENT (commit « Maj Payements », PR n° 95, fusionnée le 08/12 à 21:51)

**Décisions du propriétaire**
- Virement sur le compte de **Wisy Safety ASBL** (numéro retiré du dépôt le 17/12/2026).
- **VCA Base seulement.** Les autres formations restent payées **sur place, le jour de la formation**.
- **Aucune place n'est bloquée** tant que le paiement n'est pas validé. Les places vont aux premiers qui **paient**.
- **Délai : 3 jours** après l'inscription, au plus tard à la fin des inscriptions de la session. Ensuite l'inscription
  passe « Expirée », sans e-mail. Un paiement en retard est accepté s'il reste de la place.
- Si la session devient complète, les inscrits qui n'ont pas payé reçoivent **automatiquement** un e-mail « Session
  complète : ne faites pas le virement ».
- L'IBAN n'est montré **qu'après l'inscription** (écran + e-mail), jamais sur la page VCA ni dans la FAQ. Ainsi, chaque
  virement porte une communication structurée.

**Script Google `google-sheets/reservations.gs` → version 1.4.0**
- Bloc de réglages
  `TRANSFER: { TRAININGS: { "vca-base": 30000 }, BENEFICIARY, IBAN, DAYS: 3, NOTIFY_WHEN_FULL: true }`.
- Nouveau statut **« En attente de paiement »**, qui ne compte pas dans les places.
- Nouvelles colonnes dans *Réservations* : *Montant à payer*, *Communication structurée*, *Paiement reçu le*.
- Communication structurée belge **unique** (clé modulo 97).
- La réponse au site contient un champ `payment` : `{ method: "transfer", amountCents, communication, deadline,
  beneficiary, iban }`.
- E-mails :
  - au client : « Dernière étape : votre virement » ;
  - à l'équipe : « virement attendu » ;
  - après validation : « Paiement reçu : votre place est confirmée » ;
  - aux non-payés quand la session est pleine : « Session complète : ne faites pas le virement ».
- Nouveau menu **« 💶 Paiement reçu → confirmer la place (réservation sélectionnée) »** (fonction `paiementRecu`). Il
  vérifie la capacité **sous verrou** et refuse s'il n'y a plus de place (il propose : autre date, remboursement ou
  capacité augmentée).
- `features` du health contient `transfer`.

**Site**
- `js/transfer.js` (nouveau) : carte « Dernière étape : faites votre virement ». Elle affiche le montant en grand,
  l'échéance, le bénéficiaire, l'IBAN, le montant et la communication, avec des boutons **Copier**. Elle contient aussi
  un **QR code EPC** que les apps bancaires remplissent automatiquement : l'encodeur est écrit maison, sans
  bibliothèque, et a été vérifié avec un vrai lecteur.
- `js/trainings-data.js` : `payment: "transfer"` sur la VCA Base, et `BANK_TRANSFER` (bénéficiaire, IBAN, délai,
  formations), qui doit rester **identique** au bloc `TRANSFER` du script (un test le vérifie).
- `js/registration.js` : étape 4 en mode « transfer » pour la VCA Base. La carte s'affiche après l'envoi, défile sous
  l'en-tête collant et se redessine au changement de langue.
- `js/reservations.js` vérifie le champ `payment`. `js/sessions-ui.js` affiche la mention virement.
- Le style est dans `css/registration.css`, section 12 « VIREMENT ».
- Textes mis à jour dans les 10 langues : page VCA, article coût, inscription, sessions, FAQ (dont la réponse
  « paiement ») et assistant (`supabase/functions/chat/faq.generated.ts` régénéré). La page NL
  `vca-basis-opleiding.html` a été régénérée.
- Tests : `tests/transfer.test.js` (15 tests). Résultat global : 627/628. Le seul échec (le test « Préparer la
  feuille » de `tests/certificats.test.js`) **existait déjà avant** : c'est un défaut du test (comparaison de tableaux
  venant d'un autre contexte `vm`), sans rapport avec le virement.
- Documentation : `docs/README-RESERVATIONS.md` section **« 3 bis »**, `docs/decisions.md` points **34 à 41**,
  `docs/GUIDE-SESSIONS-INSCRIPTIONS.md`.

## 4. (DÉPASSÉ le 17/12/2026 : coller la version 1.5.0, SANS « Installer / réparer ») Script Google en ligne

Au 08/12/2026 vers 22 h, le **site en ligne** annonce déjà le virement, mais le **script en ligne est encore en
version 1.3.0**. On le voit dans la réponse de `…/exec?action=health` : `"version":"1.3.0"`, sans `transfer`.

Tant que ce n'est pas corrigé, une inscription VCA en ligne est **confirmée tout de suite** (place bloquée), avec un
e-mail « paiement sur place » et **sans IBAN**. C'est contraire à ce qu'annonce le site.

**À faire en premier, avec moi, pas à pas :**
1. Ouvrir le script de la feuille : Extensions › Apps Script. Remplacer tout le code par le contenu actuel de
   `google-sheets/reservations.gs` (version 1.4.0), puis 💾 Enregistrer.
   - Attention au copier-coller : le shell n'a pas de langue définie. Pour copier un fichier avec accents, utiliser
     `LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8 pbcopy < fichier`, sinon les accents et les emojis sont abîmés.
2. Dans la feuille : menu **Wisy Safety › 🛠 Installer / réparer la feuille**. Cela ajoute les 3 colonnes et le
   nouveau statut, sans rien effacer.
3. Apps Script : **Déployer › Gérer les déploiements › ✏ Modifier › Version : Nouvelle version › Déployer**.
   L'adresse `/exec` ne change pas.
4. Vérifier : `…/exec?action=health` doit montrer `"version":"1.4.0"` et `transfer` dans `features`. Google met parfois
   environ 1 minute à servir la nouvelle version, et le menu de la feuille peut mettre quelques minutes à apparaître.
5. Dans l'onglet *Réservations*, regarder les inscriptions **VCA Base arrivées depuis le 08/12 à 21:51**. Elles ont été
   traitées par l'ancienne version : place bloquée, e-mail « paiement sur place ». Décider avec moi s'il faut leur
   envoyer les informations de virement à la main.

## 5. Points encore ouverts

- ~~Nom exact du titulaire du compte~~ : sans objet depuis le 17/12/2026 (plus de virement).
- **300 € TVAC ou 302,50 € ?** (voir 3a).
- **Textes juridiques dépassés**, à valider par le propriétaire, pas à réécrire seul :
  - CGU `cgu.tool_insc_l` dit encore « aucune inscription n'est enregistrée via le site » ;
  - confidentialité `pp.insc_where` et `pp.s11_p1`.
- **Test des certificats** en échec (déjà avant) : petite correction possible du test lui-même.
- La feuille signale **1 ligne de session invalide** (identifiant, formation et date manquants), sans doute une ligne
  vide isolée dans l'onglet *Sessions*. À vérifier avec moi avant de toucher quoi que ce soit.
- Idée proposée mais pas commencée : découper les fichiers de traduction par langue, pour alléger les pages.
