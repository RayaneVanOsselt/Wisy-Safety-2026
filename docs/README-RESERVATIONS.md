# Réservations de formations (Google Sheets) — guide complet

Le site affiche les sessions de formation, **le nombre de places restantes** (« 9 places disponibles sur 10 ») et
permet de **réserver des places** depuis la page Inscription. Tout est géré dans **une feuille Google Sheets**
« Réservations - Wisy Safety » — le même système que vos avis et votre registre de certificats. Pas de WordPress, pas
de serveur à louer, pas de mot de passe supplémentaire.

```
 Visiteur (site GitHub Pages)            Script de la feuille (Google)             Feuille PRIVÉE « Réservations - Wisy Safety »
 Agenda · page Nacelles · Inscription ─▶ calcule les places, réserve          ─▶  Accueil · Réservations · Participants · Sessions
                                          (UNE réservation à la fois : verrou)     Demandes · Formations · File d'envoi
                                               │ toutes les 10 minutes
                                               ▼
                               e-mails (Gmail, ou Microsoft 365 une fois branché) · calendrier Outlook dédié (optionnel)
```

> 📄 **Guide imprimable des onglets** (à quoi sert chaque onglet, menu, « je veux… je fais… ») :
> [guide-feuille-reservations.pdf](guide-feuille-reservations.pdf) — 6 pages. ⚠ Écrit avant la version 1.8.0 : il montre encore les
> onglets *Écarts Outlook* et *Journal*, supprimés depuis. La section 3 ci-dessous est à jour.
>
> 🧹 **Feuille simplifiée (25/12/2026, versions 1.8.0 et 1.9.0)** : page *Accueil* avec un lien vers chaque onglet, onglets et colonnes inutiles
> retirés, formations à jour. Voir section 3, « Une feuille simple ».
>
> 📅 **Planning des sessions, inscription sans paiement en ligne, e-mails vers info@ (27/11/2026, version 1.2.0)** :
> [GUIDE-SESSIONS-INSCRIPTIONS.md](GUIDE-SESSIONS-INSCRIPTIONS.md).
>
> 💶 **Plus de virement (17/12/2026, version 1.5.0)** : la VCA Base (300 € TVAC, examen inclus) se paie **sur place, le
> jour de l'examen**, comme les autres formations (sur place, le jour de la formation). Voir section 3 bis.
>
> ✉️ **Nouveaux e-mails d'inscription (25/12/2026, version 1.7.0)** : la confirmation du client a son dessin, son déroulement,
> son programme et un rendez-vous pour l'agenda, en français, néerlandais ou anglais. Voir section 3 ter.

## 1. Ce qui est garanti

- **Les places ne sont jamais saisies à la main.** « Réservées » et « Restantes » sont recalculées à chaque demande à
  partir des lignes de l'onglet *Réservations* (statut **Confirmée**, ou **En attente** non expirée). Une ancienne ligne
  **En attente de paiement** (virement de la version 1.4.0) ne prend **aucune** place tant qu'elle n'est pas confirmée.
- **Jamais au-delà de la capacité.** Chaque réservation est vérifiée et écrite *sous verrou* : si deux personnes
  demandent la dernière place en même temps, l'une l'obtient, l'autre reçoit « la session est complète ».
- **Tout ou rien.** Une demande pour plusieurs formations est refusée en entier si une session n'a plus assez de places
  (le client voit combien il en reste).
- **Pas de double réservation.** Si la connexion coupe et que la personne réessaie, la feuille reconnaît la demande
  (identifiant de requête) et renvoie la même référence.
- **Complète automatiquement** à 0 place. Les inscriptions en ligne se ferment **48 h avant le début** (modifiable
  session par session, colonne *Fin des inscriptions*).
- **L'affichage n'est qu'indicatif.** Le site relit les places toutes les 45 secondes, mais seule la réponse de la
  feuille au moment de confirmer fait foi (le client est prévenu s'il ne reste plus assez de places).
- **Aucune donnée personnelle sur le site.** Le site ne reçoit que les sessions publiées (date, horaires, places). Les
  noms, e-mails et adresses restent dans la feuille privée. Les identifiants Microsoft restent dans le script.

## 2. Mise en service (une seule fois, ~15 minutes)

> Faites-le avec le compte Google qui gère déjà vos feuilles d'avis et de certificats. Si c'est un compte **Google
> Workspace** (payant), Google fournit un contrat de traitement des données (RGPD) ; avec un compte Gmail gratuit, non.

1. **Créer la feuille** : Google Drive › Nouveau › Google Sheets (feuille vide). Laissez le partage sur « Accès limité ».
2. **Coller le script** : Extensions › Apps Script › supprimez tout › collez **tout** le fichier
   `google-sheets/reservations.gs` › 💾 Enregistrer.
3. **Installer** : dans l'éditeur Apps Script, choisissez la fonction `installer` › ▶ Exécuter › autorisez l'accès
   (Google affiche « application non validée » : *Paramètres avancés › Accéder au projet* — c'est votre propre script).
   Revenez dans la feuille : les 6 onglets existent (le 7e, *File d'envoi*, est masqué), **les formations et services du site** sont dans *Formations* et la session
   **Nacelles élévatrices du dimanche 18/10/2026, 10:00–18:00, 10 places** est dans *Sessions*.
4. **Publier le script** : Apps Script › **Déployer › Nouveau déploiement** › type **Application Web** ›
   *Exécuter en tant que* : **Moi** › *Qui a accès* : **Tout le monde** › Déployer. Copiez l'adresse qui se termine par
   **`/exec`**.
5. **Brancher le site** : collez cette adresse dans `js/supabase-config.js` :
   `RESERVATIONS_API_URL: "https://script.google.com/macros/s/…/exec",` — puis commit + fusion dans `main` (GitHub
   Pages se met à jour en 1 à 2 minutes). Vous pouvez aussi simplement me donner l'adresse.
6. **Vérifier** : page Agenda → le calendrier affiche « 10 places disponibles sur 10 » et le badge « Places mises à jour
   en direct ». Menu de la feuille *Wisy Safety › Voir ce que le site affiche* donne la même chose.

> ⚠ **Session du 18/10/2026** : avec la règle des 48 h, les inscriptions en ligne se ferment **vendredi 16/10 à 10 h**.
> Pour les laisser ouvertes plus longtemps, écrivez par exemple `17/10/2026 18:00` dans la colonne *Fin des inscriptions*.

**Tant que l'adresse n'est pas collée** (étape 5), rien ne change pour les visiteurs : les sessions viennent du fichier
de secours `js/sessions-data.js` (capacité seule, jamais des « places restantes ») et l'inscription envoie une demande
par e-mail, comme avant.

## 3. Utilisation au quotidien (menu « Wisy Safety » de la feuille)

### Une feuille simple (versions 1.8.0 et 1.9.0, demandes du 25/12/2026)

| Onglet | Ce qu'on y trouve |
|---|---|
| **Accueil** | Le tableau de bord : un bouton et un chiffre par page, la liste *À faire*, les prochaines sessions avec leurs participants. Renouvelé à l'ouverture, puis toutes les 10 minutes. Page entièrement écrite par le script : ne rien y noter. |
| **Réservations** | Une ligne par inscription : qui a réservé, pour quelle formation et quelle date. Un client peut inscrire plusieurs personnes : leurs noms sont l'un sous l'autre dans la colonne *Participants* |
| **Participants** | Une ligne par personne à former, avec la date de sa session |
| **Sessions** | Les dates de l'agenda du site (à chaque ouverture, les sessions passées ou annulées sont masquées) |
| **Demandes** | Les messages des formulaires du site. **Réponse envoyée ? Supprimez la ligne** : il ne reste que ce qui est à traiter, et l'e-mail reste dans info@ |
| **Formations** | Les formations et services du site. « Réservable en ligne » dit si le script accepte une inscription ; c'est la page du site qui affiche, ou non, le bouton |

*À faire* réunit : e-mails non partis, sessions avec des inscrits mais sans horaire, demandes sans date, inscriptions à confirmer, noms
manquants, messages à traiter. *Rien à faire* s'affiche quand tout est en ordre.

**File d'envoi est masqué, pas supprimé.** Chaque e-mail y attend son départ et ses nouveaux essais : sans cet onglet, plus aucune
confirmation ne partirait. Un e-mail non parti apparaît dans *À faire* ; *⚙ Réglages et outils › 🔄 Renvoyer maintenant les e-mails non
partis* relance l'envoi. Pour revoir l'onglet : *Affichage › Feuilles masquées*.

*🧹 Ranger la feuille…* fait tout cela en une fois et peut être relancé. Il demande toujours une confirmation et affiche d'abord ce qui
sera supprimé :

- **Avant le jour `CLEAN_BEFORE`** (25/12/2026) : sessions, inscriptions à ces sessions, participants, demandes sans date et messages
  reçus avant, e-mails déjà envoyés. C'est la date de la **session** qui compte : une inscription prise le 08/12 pour une session du 24/01
  est gardée. Un cycle de plusieurs jours compte jusqu'à son dernier jour. Faites une copie avant (*Fichier › Créer une copie*). Pour un
  autre nettoyage plus tard : changer `CLEAN_BEFORE` dans le script.
- **Onglets** *Écarts Outlook* et *Journal*.
- **Colonnes de Réservations** : *Montant à payer*, *Communication structurée*, *Paiement reçu le*, *Notes* et, si elles sont vides,
  *N° de TVA* et *Adresse de facturation*.
- **Colonnes de Demandes** : *Détails*, *Page*, *Langue du site*, *Statut*, *Notes*, *E-mail à l'équipe*. Ces renseignements restent dans
  l'e-mail reçu par info@, et les détails (Région, phase du projet…) sont repris sous le message.

Il remet aussi les participants en face de leur inscription si des cellules ont été supprimées. *Installer / réparer* range la
présentation mais ne supprime aucune inscription.

> ⚠ **Pour effacer un essai**, supprimez la **ligne entière** (clic droit sur son numéro › *Supprimer la ligne*), jamais seulement des
> cellules : les colonnes suivantes ne seraient plus en face de la bonne personne.

*Écarts Outlook* n'est recréé que si Microsoft 365 est branché et qu'un événement a été déplacé ou supprimé dans Outlook. Les erreurs du
script se lisent dans Apps Script › **Exécutions**.

### Je veux… je fais…

| Je veux… | Je fais… |
|---|---|
| **Créer une session** | *➕ Nouvelle session* (ou une nouvelle ligne dans *Sessions*) : formation (liste), date, début, fin, places. L'identifiant se remplit tout seul. Cochez **Publiée sur le site** quand tout est prêt. |
| **Ouvrir tout un planning** | *📅 Ouvrir les sessions du planning…* : une session par formation et par jour du planning (bloc `PLANNING` du script : lundi Nacelles + CP3, mardi/jeudi BA4, mercredi/dimanche VCA Base, vendredi Diisocyanates + CP3, samedi Nacelles), 5 places, sans horaire, publiées. OK = 28/11/2026 → 31/03/2027 ; ou tapez une autre période (`01/04/2027 30/06/2027`). Jamais de doublon ; une session annulée n'est jamais recréée. |
| Modifier la date ou l'horaire | Changez la cellule. Les réservations restent attachées à la session. Puis *📣 Prévenir les inscrits d'un changement d'horaire* (e-mail à chaque client). |
| Changer la capacité | Changez *Places (total)*. *Restantes* est recalculé. Si vous descendez sous le nombre déjà réservé, *Vérifier la cohérence* vous le signale. |
| **Fermer les inscriptions** | Sélectionnez la session › *🔒 Fermer les inscriptions* (la session reste visible, sans bouton Réserver). |
| **Annuler une session** | Sélectionnez la session › *⛔ Annuler la session sélectionnée…* : elle disparaît du site, ses réservations passent en « Annulée » et chaque client reçoit un e-mail. |
| **Annuler une réservation** | Onglet *Réservations*, sélectionnez la ligne › *✖ Annuler la réservation sélectionnée…* : places libérées immédiatement, e-mail au client si vous le souhaitez. **Ne supprimez jamais une ligne.** |
| **Liste des participants** | Sélectionnez la session › *📋 Liste des participants* : un onglet « Liste … » est créé ; *Fichier › Télécharger* en CSV, Excel ou PDF. |
| Voir les erreurs (e-mails, Outlook) | Page *Accueil* (*À faire*), ou *⚙ Réglages et outils › 🔎 Vérifier la cohérence*. |
| Forcer l'envoi / la synchronisation | *⚙ Réglages et outils › 🔄 Renvoyer maintenant les e-mails non partis* (sinon c'est fait automatiquement toutes les 10 minutes). |
| Valider à la main chaque réservation | Dans le script, `CONFIRMATION: "manual"` : les réservations arrivent « En attente » (places bloquées 72 h) ; *✔ Confirmer la réservation sélectionnée* envoie la confirmation. |
| **Ancienne ligne « En attente de paiement »** | Onglet *Réservations*, sélectionnez la ligne › *✔ Confirmer la réservation sélectionnée* : confirmée s'il reste de la place (sinon le menu le dit). Voir section 3 bis. |

Statuts d'une réservation : **Confirmée** (compte dans les places) · **En attente** (compte jusqu'à « Expire le ») ·
**En attente de paiement** (ancien statut du virement, plus jamais écrit, **aucune place prise**) · **Annulée** / **Expirée** (ne
comptent plus) · **Demande (date à convenir)** (formation choisie sans date : aucune place prise, l'équipe propose une
date).

## 3 bis. Paiement : sur place, plus de virement (version 1.5.0, décision du 17/12/2026)

**Aucun paiement en ligne, aucun virement, aucun numéro de compte** sur le site, dans les e-mails ou dans le script.

- **VCA Base : 300 € TVAC par participant, examen inclus, payée sur place le jour de l'examen.**
- **Autres formations : payées sur place, le jour de la formation.**
- Une inscription VCA Base est traitée comme les autres : **Confirmée** tout de suite (place prise), ou **En attente**
  en mode « validation manuelle ». Les e-mails disent « Le paiement se fait sur place, le jour de la formation. » (1.6.0).
- **Anciennes lignes « En attente de paiement »** (inscriptions VCA Base reçues avec la version 1.4.0, entre le 08 et le
  17/12/2026) : elles ne prennent aucune place. Sélectionnez-les › *✔ Confirmer la réservation sélectionnée* : la place
  est prise s'il en reste et la personne reçoit « Votre inscription est confirmée ». S'il n'y a plus assez de place, le menu refuse et vous le dit. Prévenez ces personnes qu'elles ne doivent
  **pas** faire de virement (et remboursez celles qui l'auraient déjà fait).
- Les colonnes *Montant à payer*, *Communication structurée* et *Paiement reçu le*, si elles existent dans votre
  feuille, ne sont plus lues ni remplies : *🧹 Ranger la feuille…* les supprime (version 1.8.0).

## 3 ter. Les e-mails d'inscription (versions 1.6.0 et 1.7.0, demandes du 25/12/2026)

| E-mail | Destinataire | Contenu |
|---|---|---|
| « Inscription confirmée : … » ou « Demande bien reçue : … » (sans date) | La personne inscrite | Billet avec le dessin de la formation, date, horaire, lieu et itinéraire ; déroulement (avant, le jour même, à la fin) ; paiement ; pièce d'identité (VCA Base, VCA Ligne hiérarchique) ; examen en chiffres (VCA Base) ; programme ; lien vers la page de la formation ; rendez-vous joint |
| « Nouvelle inscription : … » ou « Nouvelle demande : … » | info@wisysafety.be | Nom, boutons *Appeler* et *Écrire*, session, places restantes, participants, et la ligne **Confirmation** |
| « Horaire de votre formation : … » | Les inscrits d'une session | Envoyé par *📣 Prévenir les inscrits…* : annonce l'horaire, qu'il soit nouveau ou modifié, avec le rendez-vous à jour |

- **Langue** : le client est servi dans la langue du site au moment de son inscription (français, néerlandais, anglais ; toute
  autre langue : français). Horaire et annulation gardent cette langue. L'avis à l'équipe est toujours en français et dit
  dans quelle langue la confirmation est partie. ⚠ Textes néerlandais et anglais non relus par une personne de ces langues.
- **Où changer un texte** : `CLIENT_TEXT` (phrases communes, 3 langues) et `TRAINING_MAIL` (programme, examen, document remis,
  question à poser au client, par formation). `TRAINING_MAIL` reprend mot pour mot `content/fiches/*.json` : un test échoue
  si la fiche du site et l'e-mail ne disent plus la même chose. « Document remis » est vide pour les formations où il
  n'est pas confirmé (nacelles, fibre optique, diisocyanates).
- **Dessins** : `assets/images/emails/` (1092 × 380, moins de 20 Ko), affichés depuis wisysafety.be. Si la messagerie bloque les
  images, l'e-mail reste complet. Ce sont les dessins des fiches PDF (originaux, ni photo ni image générée).
- **Rendez-vous joint** (`formation-wisy-safety.ics`) : lu par Outlook, Google Agenda et l'iPhone. Horaire connu : aux heures de la
  session ; horaire vide : journée entière. Un rendez-vous par jour pour un cycle (CP3). Il n'est joint qu'aux inscriptions confirmées
  et ne contient aucun nom. La colonne masquée *Rendez-vous (technique)* s'ajoute seule dans *File d'envoi*.
- **Paiement** : une seule phrase, « Le paiement se fait sur place, le jour de la formation. » Les e-mails ne parlent ni de
  virement ni de paiement en ligne, même pour dire qu'il n'y en a pas (`tests/paiement-vca.test.js` le vérifie).
- **Ligne « Confirmation »** : la confirmation du client part en premier ; l'avis à l'équipe dit ensuite « Envoyée à … » ou
  « Pas encore envoyée à …, un nouvel essai est automatique ». « Envoyée » veut dire acceptée par la messagerie : une
  adresse mal tapée revient en erreur dans la boîte de l'expéditeur.
- **Lieu** : la colonne *Lieu* de la session, sinon l'adresse du centre (`CONFIG.ADDRESS`).
- **Horaire** : si *Début* est vide, l'e-mail promet l'horaire « avant la formation ». Remplissez *Début* et *Fin*, puis
  *📣 Prévenir les inscrits…*.
- **Langue de l'examen, type de nacelle, niveau en fibre** : l'e-mail pose la question au client (le site ne la pose pas à
  l'inscription). La réponse arrive à info@. Une session VCA dont la colonne *Langue* est remplie ne pose plus la question.
- Le client ne reçoit jamais les noms saisis dans le formulaire, à part son prénom (protection contre les envois abusifs).

## 4. Outlook (Microsoft 365) — à brancher ensuite

Votre messagerie wisysafety.be est chez Microsoft 365 : la feuille peut tenir à jour un **calendrier Outlook dédié**
(un événement par session, « Nacelles élévatrices — 3/10 inscrits ») et envoyer les e-mails depuis votre domaine.
**La feuille fait référence** : Outlook en est le reflet.

- Un événement **déplacé** ou **supprimé** directement dans Outlook n'écrase jamais la feuille : il apparaît dans
  l'onglet *Écarts Outlook* ; choisissez **Appliquer** (la feuille prend l'horaire d'Outlook, réservations gardées) ou
  **Ignorer** (Outlook est remis comme la feuille), puis *↔ Traiter les écarts Outlook décidés*. Une suppression par
  erreur dans Outlook n'annule donc **aucune** réservation.
- **Aucun doublon** : chaque événement porte l'identifiant (caché) de sa session et un identifiant de transaction.
- **Erreurs** : réessai automatique (5 min, 15 min, 1 h, 3 h…), détail dans la colonne *Outlook* de la session.
- **Vie privée** : l'application n'a accès qu'à **une** boîte dédiée ; votre calendrier personnel lui reste
  inaccessible et le site public ne lit jamais Outlook. Les événements ne contiennent aucun nom de client.

Réglages (à faire par l'administrateur Microsoft 365 ; je peux vous guider pas à pas) :

1. **Boîte partagée** (gratuite, sans licence) : Centre d'administration Microsoft 365 › Équipes et groupes › Boîtes
   aux lettres partagées › *formations@wisysafety.be*. Ajoutez-vous comme membre : son calendrier apparaît dans votre
   Outlook.
2. **Application** : Microsoft Entra › Inscriptions d'applications › Nouvelle inscription (« Wisy Safety
   réservations », comptes de cet annuaire seulement). Notez l'**ID d'application (client)** et l'**ID de l'annuaire
   (locataire)**. *Certificats et secrets* › nouveau secret client (24 mois max — notez la date) › copiez sa **valeur**.
   **N'ajoutez AUCUNE permission Microsoft Graph dans Entra** (elles donneraient accès à toutes les boîtes).
3. **Limiter l'accès à la seule boîte dédiée** (Exchange Online PowerShell, rôle « Organization Management ») — RBAC for
   Applications :

   ```powershell
   Connect-ExchangeOnline
   New-ServicePrincipal -AppId <ID d'application> -ObjectId <ID d'objet de l'application d'entreprise> -DisplayName "Wisy Safety réservations"
   New-ManagementScope -Name "Wisy formations" -RecipientRestrictionFilter "PrimarySmtpAddress -eq 'formations@wisysafety.be'"
   New-ManagementRoleAssignment -App <ID d'objet> -Role "Application Calendars.ReadWrite" -CustomResourceScope "Wisy formations"
   New-ManagementRoleAssignment -App <ID d'objet> -Role "Application Mail.Send" -CustomResourceScope "Wisy formations"
   Test-ServicePrincipalAuthorization -Identity <ID d'objet> -Resource formations@wisysafety.be
   ```

   (L'*ID d'objet* est celui de la page **Applications d'entreprise**, pas celui de « Inscriptions d'applications ».
   Les changements peuvent mettre 30 minutes à 2 heures à s'appliquer.)
4. Dans la feuille : *⚙ Configurer Microsoft 365 (Outlook)…* → les 4 valeurs (locataire, client, secret, boîte). Elles
   sont rangées dans les **propriétés du script**, jamais dans une cellule. Le test de connexion s'affiche.
5. *🔄 Synchroniser maintenant* : l'événement du 18/10 apparaît dans le calendrier *formations@*.

Sans cette configuration, tout fonctionne quand même : les e-mails partent de votre compte Google (100 destinataires
par jour avec Gmail, 1 500 avec Google Workspace) et rien n'est envoyé à Outlook.

## 5. Mettre à jour le script

> **Version 1.9.1 (25/12/2026)** : un participant par ligne dans la colonne *Participants* de *Réservations* (avant : noms à la suite, séparés
> par « · »). Les inscriptions déjà enregistrées sont remises en forme à l'ouverture de la feuille ou par la tâche automatique. Rien d'autre
> ne change. **Mise en place** : coller › Enregistrer › recharger la feuille. Le déploiement n'est pas nécessaire : avec l'application web
> 1.9.0, une nouvelle inscription est remise en forme dans les 10 minutes.
>
> **Version 1.9.0 (25/12/2026)** : page d'accueil en tableau de bord, même présentation dans tous les onglets, *File d'envoi* masqué,
> colonnes de *Demandes* et *Notes* retirées, suppression de ce qui est avant le 25/12/2026 (section 3). Places, réservations, e-mails aux
> clients et réponses au site inchangés, aucune nouvelle autorisation Google. **Mise en place** : copie de la feuille › coller ›
> Enregistrer › **Déployer › Gérer les déploiements › ✏ › Nouvelle version** › recharger la feuille › *Wisy Safety › 🧹 Ranger la
> feuille…*. Sans déploiement, tout fonctionne aussi (vérifié avec la 1.7.0 et la 1.8.0), mais les détails d'un formulaire PEB ou
> Coordination ne sont alors que dans l'e-mail. `?action=health` : `requests` ne donne plus que `total`.
>
> **Version 1.8.0 (25/12/2026)** : feuille simplifiée (section 3), menu raccourci (*⚙ Réglages et outils* regroupe le reste), formations à
> jour (BA5, CP2, CP1, accompagnement ; tarifs et adresses du site). Places, réservations, e-mails et réponses au site inchangés, aucune
> nouvelle autorisation Google. **Mise en place** : coller › Enregistrer › recharger la feuille › *Wisy Safety › 🧹 Ranger la feuille…*.
> **Pas besoin de déployer** : l'adresse du site peut rester sur la 1.7.0, qui lit les colonnes par leur nom (vérifié sur une copie de la
> feuille rangée). `?action=health` affiche donc 1.7.0 jusqu'au prochain déploiement.
>
> **Version 1.7.0 (25/12/2026)** : confirmation du client enrichie, en trois langues, avec un rendez-vous joint (section 3 ter). Une
> colonne masquée s'ajoute seule dans *File d'envoi* ; places, réservations et réponses au site inchangées, aucune nouvelle
> autorisation Google. **Mise en ligne** : fusionner d'abord la PR (les dessins sont servis par le site), puis coller ›
> Enregistrer › **Déployer › Gérer les déploiements › ✏ › Nouvelle version**, **sans** *Installer / réparer*.
>
> **Version 1.6.0 (25/12/2026)** : e-mails refaits (section 3 ter) ; aucun changement dans les onglets, les colonnes, les places
> ou les réponses au site. **Mise en ligne** : coller › Enregistrer › **Déployer › Gérer les déploiements › ✏ › Nouvelle
> version**, **sans** *Installer / réparer*. L'ordre avec le site n'a pas d'importance.
>
> **Version 1.5.0 (17/12/2026)** : **virement supprimé** (section 3 bis) — plus de bloc `TRANSFER` (ni bénéficiaire, ni
> numéro de compte), plus de menu *💶 Paiement reçu*, plus d'e-mail « virement à effectuer » ; la VCA Base est confirmée
> comme les autres formations et les e-mails disent « VCA Base : le jour de l'examen » ; *✔ Confirmer la réservation
> sélectionnée* accepte aussi les anciennes lignes *En attente de paiement* (s'il reste de la place) ; réponse au site :
> plus de champ `payment` ; `features` : plus de `transfer`.
> **ORDRE DE MISE EN LIGNE** : 1) coller la version 1.5.0 › Enregistrer › **Déployer › Gérer les déploiements › ✏ ›
> Nouvelle version** — **sans** *Installer / réparer* (consigne du 10/12/2026) ; 2) **ensuite seulement**, fusionner le
> site dans `main`. Dans l'autre ordre, la version 1.4.0 enverrait encore par e-mail les instructions de virement.
>
> **Version 1.4.0 (08/12/2026, remplacée par la 1.5.0)** : VCA Base payée par virement (statut *En attente de paiement*,
> menu *💶 Paiement reçu*).
>
> **Version 1.3.0 (27/11/2026, soir)** : formations sur **plusieurs jours** — colonne *Jours de la formation* (toutes les
> dates, la colonne Date = le 1er jour ; une session = une inscription pour tous les jours) ; liste publique : champ `days`
> (null = un jour) ; une session reste « à venir » jusqu'à son dernier jour ; e-mails avec toutes les dates ;
> `PLANNING.CYCLES` (CP3 : 4 cycles de 7 jours, lundis + vendredis) ; menu *🔁 Regrouper le CP3 en cycles de 7 jours…* ;
> durées BA4 « 1 jour » et CP3 « 7 jours » (onglet Formations, seulement si la case est vide) ; `features` : `cycles`.
>
> **Version 1.2.1 (27/11/2026)** : l'adresse de facturation (`billing`) devient **facultative** — le site ne la demande
> plus (paiement sur place). Les anciennes versions du site qui l'envoient restent acceptées ; l'avis à l'équipe ne
> l'affiche que si elle est remplie. À déployer AVANT de publier le site sans bloc de facturation.
>
> **Version 1.2.0 (27/11/2026)** : menu *📅 Ouvrir les sessions du planning…* (bloc `PLANNING`), formation **BA4**,
> e-mails « Paiement : sur place, le jour de la formation » et « horaire à confirmer », nouvelles sessions écrites sous
> la dernière session (et non sous les cases à cocher vides), liste publique jusqu'à 400 sessions. Après l'avoir collée :
> Nouvelle version du déploiement, *🛠 Installer / réparer la feuille*, puis *📅 Ouvrir les sessions du planning…*.
>
> **Version 1.1.0 (23/10/2026)** : le même script reçoit aussi les **formulaires du site** (contact / devis,
> coordination, test PEB → onglet « Demandes », voir [README-FORMULAIRES.md](README-FORMULAIRES.md)) ; les e-mails à
> l'équipe ont « Répondre à » = le client ; liens vers https://wisysafety.be ; menu « ✉ Envoyer un e-mail de test ».
> Après avoir collé cette version : Nouvelle version du déploiement, puis *🛠 Installer / réparer la feuille*.

Collez la nouvelle version de `google-sheets/reservations.gs` › Enregistrer › **Déployer › Gérer les déploiements › ✏
Modifier › Version : Nouvelle version › Déployer**. L'adresse `/exec` reste la même (rien à changer sur le site).
Relancez *🛠 Installer / réparer la feuille* si la nouvelle version ajoute des colonnes (rien n'est effacé).

## 6. Tests

- `node --test tests/*.test.js` : `tests/reservations.test.js` exécute le **vrai script** sur une fausse feuille Google
  (réservations successives 10 → 9 → 8 → entreprise 4 places → complète ; dernière place disputée ; écriture d'une autre
  personne pendant l'attente du verrou ; double envoi ; tout ou rien ; annulations ; clôture ; validation manuelle ;
  e-mails et réessais ; Outlook simulé : création, doublons, déplacement, suppression, pannes) + le client du site + le
  parcours complet affiché « 10 places disponibles sur 10 » → « Complet ». `tests/sessions-ui.test.js` : calendrier.
- **Après la mise en service**, une fois : `scripts/test-reservations-live.js` envoie de vraies demandes simultanées à
  une session de TEST et vérifie qu'aucune place de trop n'est acceptée (lire l'en-tête du script : il crée de vraies
  lignes et de vrais e-mails).

## 7. Limites connues (honnêtes)

- Google répond en 1 à 3 secondes ; au-delà d'environ 30 demandes **exactement** simultanées, certaines reçoivent
  « réessayez dans quelques secondes » (rien n'est réservé pour elles).
- Une modification **à la main** de l'onglet *Réservations* contourne les garde-fous (Google affiche un avertissement) :
  utilisez le menu. *Vérifier la cohérence* détecte une surréservation éventuelle.
- Outlook est mis à jour avec jusqu'à 10 minutes de décalage (pas de notification instantanée de Microsoft vers Google).
- Les e-mails aux clients sont en français.
- **Pas de paiement en ligne** (décision du 27/11/2026) : le participant paie **sur place, le jour de la formation** ;
  le site et les e-mails le disent. Les moyens de paiement (Stripe / Mollie / PayPal) ont été retirés de l'inscription.
  **VCA Base** : le site dit « le jour de l'examen » (17/12/2026), les e-mails « le jour de la formation » (25/12/2026) ; c'est
  le même jour. Le virement du 08/12/2026 est supprimé (section 3 bis).
- GitHub Pages n'est pas prévu pour le commerce en ligne : avant un paiement en ligne, déplacer l'hébergement (ex.
  Cloudflare Pages, gratuit, même dépôt).
- **Politique de confidentialité** : à compléter par Wisy Safety (traitement « réservations » : données, finalité,
  durée de conservation, Google / Microsoft comme sous-traitants). Ce texte juridique n'a pas été rédigé à votre place.

## 8. Fichiers

| Fichier | Rôle |
|---|---|
| `google-sheets/reservations.gs` | Script à coller dans la feuille : liste publique, réservation sous verrou, e-mails, Outlook, menu |
| `js/supabase-config.js` | `RESERVATIONS_API_URL` (adresse `/exec`) et `SESSIONS_SOURCE: "sheets"` |
| `js/trainings-data.js` | Prix TVA comprise et mode de paiement (`payment: "exam-day"` pour la VCA Base, `"on-site"` sinon) |
| `tests/paiement-vca.test.js` | Plus de virement : VCA Base payée le jour de l'examen, aucun numéro de compte dans le dépôt, anciennes lignes *En attente de paiement* |
| `js/sessions.js` | Lit les sessions et leurs places dans la feuille (repli : `js/sessions-data.js`), actualisation toutes les 45 s |
| `js/sessions-ui.js` · `css/sessions.css` | Calendrier de la page Agenda, bloc « Prochaines sessions » des pages formation, jauge de places |
| `js/reservations.js` | Envoi d'une réservation à la feuille (réponses vérifiées, identifiant de requête) |
| `js/registration.js` | Inscription : choix de la session, contrôle des places, réservation à l'étape 4 (sinon e-mail) |
| `js/i18n-data-sessions.js` | Textes des sessions et réservations, 10 langues |
| `js/sessions-data.js` | Secours (session du 18/10/2026, capacité seule) tant que la feuille n'est pas branchée |
| `tests/reservations.test.js`, `tests/sessions-ui.test.js`, `tests/helpers/gas-fake.js` | Tests (fausse feuille Google) |
| `scripts/test-reservations-live.js` | Test de concurrence sur la vraie feuille, après la mise en service |
