# Réservations de formations (Google Sheets) — guide complet

Le site affiche les sessions de formation, **le nombre de places restantes** (« 9 places disponibles sur 10 ») et
permet de **réserver des places** depuis la page Inscription. Tout est géré dans **une feuille Google Sheets**
« Réservations - Wisy Safety » — le même système que vos avis et votre registre de certificats. Pas de WordPress, pas
de serveur à louer, pas de mot de passe supplémentaire.

```
 Visiteur (site GitHub Pages)            Script de la feuille (Google)             Feuille PRIVÉE « Réservations - Wisy Safety »
 Agenda · page Nacelles · Inscription ─▶ calcule les places, réserve          ─▶  Formations · Sessions · Réservations · Participants
                                          (UNE réservation à la fois : verrou)     Écarts Outlook · File d'envoi · Journal
                                               │ toutes les 10 minutes
                                               ▼
                               e-mails (Gmail, ou Microsoft 365 une fois branché) · calendrier Outlook dédié (optionnel)
```

> 📄 **Guide imprimable des onglets** (à quoi sert chaque onglet, menu, « je veux… je fais… ») :
> [guide-feuille-reservations.pdf](guide-feuille-reservations.pdf) — 6 pages.
>
> 📅 **Planning des sessions, inscription sans paiement en ligne, e-mails vers info@ (27/11/2026, version 1.2.0)** :
> [GUIDE-SESSIONS-INSCRIPTIONS.md](GUIDE-SESSIONS-INSCRIPTIONS.md).
>
> 💶 **VCA Base payée par VIREMENT (08/12/2026, version 1.4.0)** : voir « Virement VCA Base » ci-dessous (section 3 bis).

## 1. Ce qui est garanti

- **Les places ne sont jamais saisies à la main.** « Réservées » et « Restantes » sont recalculées à chaque demande à
  partir des lignes de l'onglet *Réservations* (statut **Confirmée**, ou **En attente** non expirée). Une inscription
  **En attente de paiement** (VCA Base, virement pas encore reçu) ne prend **aucune** place.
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
   Revenez dans la feuille : les 7 onglets existent, **les 7 formations du site** sont dans *Formations* et la session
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
| Voir les erreurs (e-mails, Outlook) | Onglets *Journal* (niveau « Erreur ») et *File d'envoi* (statut « Échec »), ou *🔎 Vérifier la cohérence*. |
| Forcer l'envoi / la synchronisation | *🔄 Synchroniser maintenant* (sinon c'est fait automatiquement toutes les 10 minutes). |
| Valider à la main chaque réservation | Dans le script, `CONFIRMATION: "manual"` : les réservations arrivent « En attente » (places bloquées 72 h) ; *✔ Confirmer la réservation sélectionnée* envoie la confirmation. |

| **Un virement VCA Base est arrivé** | Onglet *Réservations*, sélectionnez la ligne (cherchez la *Communication structurée* du virement) › *💶 Paiement reçu → confirmer la place*. Voir section 3 bis. |

Statuts d'une réservation : **Confirmée** (compte dans les places) · **En attente** (compte jusqu'à « Expire le ») ·
**En attente de paiement** (VCA Base : virement attendu, **aucune place prise**) · **Annulée** / **Expirée** (ne
comptent plus) · **Demande (date à convenir)** (formation choisie sans date : aucune place prise, l'équipe propose une
date).

## 3 bis. Virement VCA Base (version 1.4.0, décision du 08/12/2026)

La **VCA Base** se paie **par virement** (300 € TVAC par participant) sur le compte de **Wisy Safety ASBL**
(BE55 7350 8023 4344). Les autres formations restent payées **sur place, le jour de la formation**.

1. **La personne s'inscrit sur le site.** Sa ligne arrive dans *Réservations* avec le statut **En attente de
   paiement**, le *Montant à payer* et une **communication structurée** unique (`+++123/4567/89012+++`). **Aucune place
   n'est bloquée.**
2. **Elle voit tout de suite (et reçoit par e-mail)** : bénéficiaire, IBAN, montant, communication structurée, un
   **QR code** à scanner avec l'app de sa banque, et la date limite : **3 jours**, au plus tard la fin des inscriptions.
   L'équipe reçoit « Nouvelle inscription … — virement attendu ».
3. **Le virement arrive sur votre compte** : retrouvez la ligne grâce à la communication structurée › sélectionnez-la ›
   *💶 Paiement reçu → confirmer la place*. La place est alors **prise** (si elle est encore libre), la date est notée
   dans *Paiement reçu le* et la personne reçoit « Paiement reçu : votre place est confirmée ».
4. **Les places vont aux premiers qui PAIENT.** Si la session devient complète, les inscrits qui n'ont pas encore payé
   passent en **Expirée** et reçoivent automatiquement « Session complète : ne faites pas le virement ».
5. **Pas de paiement dans les 3 jours** : la tâche automatique passe l'inscription en **Expirée** (sans e-mail). Si le
   virement arrive quand même et qu'il reste de la place, *💶 Paiement reçu* la confirme quand même.
6. **Virement reçu mais plus de place** : le menu refuse et vous le dit. Proposez une autre date, remboursez, ou
   augmentez *Places (total)* puis relancez *💶 Paiement reçu*.

Les réglages sont dans le script, bloc `TRANSFER` (formations concernées et montant en centimes, bénéficiaire, IBAN,
délai en jours, e-mail « session complète »), et côté site dans `js/trainings-data.js` (`BANK_TRANSFER`) : **les deux
doivent rester identiques** (un test le vérifie).

## 4. Outlook (Microsoft 365) — à brancher ensuite

Votre messagerie wisysafety.be est chez Microsoft 365 : la feuille peut tenir à jour un **calendrier Outlook dédié**
(un événement par session, « Nacelles élévatrices — 3/10 inscrits ») et envoyer les e-mails depuis votre domaine.
**La feuille fait référence** : Outlook en est le reflet.

- Un événement **déplacé** ou **supprimé** directement dans Outlook n'écrase jamais la feuille : il apparaît dans
  l'onglet *Écarts Outlook* ; choisissez **Appliquer** (la feuille prend l'horaire d'Outlook, réservations gardées) ou
  **Ignorer** (Outlook est remis comme la feuille), puis *↔ Traiter les écarts Outlook décidés*. Une suppression par
  erreur dans Outlook n'annule donc **aucune** réservation.
- **Aucun doublon** : chaque événement porte l'identifiant (caché) de sa session et un identifiant de transaction.
- **Erreurs** : réessai automatique (5 min, 15 min, 1 h, 3 h…), détail dans le *Journal*.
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

> **Version 1.4.0 (08/12/2026)** : **VCA Base payée par virement** (section 3 bis) — statut *En attente de paiement*
> (aucune place prise), colonnes *Montant à payer*, *Communication structurée*, *Paiement reçu le* ; menu
> *💶 Paiement reçu → confirmer la place* ; e-mails « virement à effectuer », « paiement reçu », « session complète :
> ne faites pas le virement » ; expiration après 3 jours ; réponse du site : champ `payment` ; `features` : `transfer`.
> **ORDRE DE MISE EN LIGNE OBLIGATOIRE** : 1) coller la version 1.4.0 › Enregistrer › *🛠 Installer / réparer la
> feuille* (ajoute les 3 colonnes et le nouveau statut, rien n'est effacé) › **Gérer les déploiements › Nouvelle
> version** ; 2) **ensuite seulement**, fusionner le site dans `main`. Dans l'autre ordre, le site annoncerait un
> virement que l'ancien script ne demande pas.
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
  **Exception depuis le 08/12/2026 : la VCA Base se paie par virement** (section 3 bis).
- **Le virement est vérifié à la main** : la feuille ne lit pas votre compte bancaire. C'est vous qui cliquez
  *💶 Paiement reçu* quand l'argent est arrivé. Le nom du bénéficiaire (« Wisy Safety ASBL ») doit être **exactement**
  celui du compte, sinon l'app bancaire du client affiche un avertissement (« vérification du bénéficiaire »).
- GitHub Pages n'est pas prévu pour le commerce en ligne : avant un paiement en ligne, déplacer l'hébergement (ex.
  Cloudflare Pages, gratuit, même dépôt).
- **Politique de confidentialité** : à compléter par Wisy Safety (traitement « réservations » : données, finalité,
  durée de conservation, Google / Microsoft comme sous-traitants). Ce texte juridique n'a pas été rédigé à votre place.

## 8. Fichiers

| Fichier | Rôle |
|---|---|
| `google-sheets/reservations.gs` | Script à coller dans la feuille : liste publique, réservation sous verrou, e-mails, Outlook, menu |
| `js/supabase-config.js` | `RESERVATIONS_API_URL` (adresse `/exec`) et `SESSIONS_SOURCE: "sheets"` |
| `js/transfer.js` | Carte « Dernière étape : faites votre virement » (IBAN, montant, communication structurée, QR code, boutons Copier) |
| `js/trainings-data.js` (`BANK_TRANSFER`) | Bénéficiaire, IBAN, délai, formations payées par virement (identiques au bloc `TRANSFER` du script) |
| `tests/transfer.test.js` | Virement : aucune place bloquée, expiration, *💶 Paiement reçu*, session complète, carte et QR code |
| `js/sessions.js` | Lit les sessions et leurs places dans la feuille (repli : `js/sessions-data.js`), actualisation toutes les 45 s |
| `js/sessions-ui.js` · `css/sessions.css` | Calendrier de la page Agenda, bloc « Prochaines sessions » des pages formation, jauge de places |
| `js/reservations.js` | Envoi d'une réservation à la feuille (réponses vérifiées, identifiant de requête) |
| `js/registration.js` | Inscription : choix de la session, contrôle des places, réservation à l'étape 4 (sinon e-mail) |
| `js/i18n-data-sessions.js` | Textes des sessions et réservations, 10 langues |
| `js/sessions-data.js` | Secours (session du 18/10/2026, capacité seule) tant que la feuille n'est pas branchée |
| `tests/reservations.test.js`, `tests/sessions-ui.test.js`, `tests/helpers/gas-fake.js` | Tests (fausse feuille Google) |
| `scripts/test-reservations-live.js` | Test de concurrence sur la vraie feuille, après la mise en service |
