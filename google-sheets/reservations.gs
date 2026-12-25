/**
 * @OnlyCurrentDoc
 *
 * =========================================================================
 * WISY SAFETY — Réservations de formations dans Google Sheets (script Apps Script)
 * -------------------------------------------------------------------------
 * À COLLER dans une feuille Google Sheets vide : Extensions › Apps Script › (tout remplacer) › Enregistrer.
 * Guide pas à pas : docs/README-RESERVATIONS.md (dépôt du site).
 *
 * Ce que fait ce script :
 *   - « Installer » crée les onglets (Accueil, Réservations, Participants, Sessions, Demandes, Formations ; File d'envoi, masqué),
 *     y range TOUTES les formations du site et la première session demandée (Nacelles, 18/10/2026, 10 places) ;
 *   - « 🧹 Ranger la feuille » (menu) la garde simple : tableau de bord en page d'accueil, onglets dans l'ordre et dans la même
 *     présentation, colonnes et onglets inutiles retirés, tout ce qui est avant CLEAN_BEFORE supprimé (après confirmation),
 *     sessions passées ou annulées masquées, lignes décalées réparées ;
 *   - il répond au site (déploiement « Application Web ») :
 *       GET  → les sessions publiées, avec les places restantes CALCULÉES à partir des réservations enregistrées ;
 *       POST → une réservation : vérifiée puis enregistrée SOUS VERROU (une réservation à la fois), jamais au-delà
 *              de la capacité ; un double envoi renvoie la même référence ;
 *   - il envoie les e-mails (confirmation au client, avis à Wisy Safety) et les réessaie en cas d'échec ;
 *   - il synchronise un calendrier Outlook DÉDIÉ (Microsoft Graph), si Microsoft 365 est configuré (menu) ;
 *   - il ajoute un menu « Wisy Safety » : nouvelle session, OUVRIR LES SESSIONS DU PLANNING (toutes les dates d'une
 *     période selon le jour de la semaine, voir PLANNING), fermer / annuler, annuler une réservation, liste des
 *     participants, vérifications, Outlook.
 *
 * Paiement : SUR PLACE, LE JOUR DE LA FORMATION, pour toutes les formations. Les e-mails le disent en une phrase et ne parlent
 * ni de paiement en ligne ni de virement (demande de Wisy Safety du 25/12/2026 ; virement supprimé le 17/12/2026). Les
 * anciennes lignes « En attente de paiement » (version 1.4.0) se confirment avec le menu
 * « ✔ Confirmer la réservation sélectionnée » (s'il reste de la place).
 *
 * Règle d'or : les places restantes ne sont JAMAIS saisies à la main. Elles sont recalculées à chaque demande à partir
 * des lignes de l'onglet « Réservations » (statut Confirmée, ou En attente non expirée). Une ancienne ligne « En attente de
 * paiement » (version 1.4.0) ne compte pas tant qu'elle n'est pas confirmée.
 *
 * @OnlyCurrentDoc : le script n'a accès qu'à CETTE feuille (aucun autre fichier de votre Google Drive).
 * La feuille doit rester PRIVÉE (partage « Accès limité ») : le site ne la lit jamais directement.
 * Les identifiants Microsoft sont rangés dans les « propriétés du script », jamais dans une cellule ni dans le site.
 * =========================================================================
 */

var VERSION = "1.9.1";

var CONFIG = {
  FILE_NAME: "Réservations - Wisy Safety",
  TIMEZONE: "Europe/Brussels",
  LOCALE: "fr_BE",
  NOTIFY_EMAIL: "info@wisysafety.be",       // reçoit chaque réservation et chaque demande du site ("" = aucune)
  SITE_URL: "https://wisysafety.be/",       // adresse officielle du site (liens des e-mails et de l'onglet Formations)
  PHONE: "+32 2 318 86 59",
  COMPANY: "Wisy Safety ASBL",              // pied de page des e-mails (mentions-legales.html)
  COMPANY_NUMBER: "1027.725.391",
  ADDRESS: "Avenue d'Itterbeek 378, 1070 Anderlecht", // centre : lieu indiqué dans les e-mails quand la colonne « Lieu » est vide
  LOGO_URL: "https://wisysafety.be/assets/images/logo/logo.png", // logo des e-mails (image du site, 289 × 319)
  CONFIRMATION: "immediate",                // "immediate" : places confirmées tout de suite · "manual" : « En attente » jusqu'à votre validation
  PENDING_HOURS: 72,                        // mode "manual" : une réservation non validée libère ses places après ce délai
  CLOSE_HOURS_BEFORE: 48,                   // fin des inscriptions en ligne par défaut (colonne « Fin des inscriptions » pour une autre date)
  MAX_ITEMS: 10,                            // formations différentes dans une même demande
  MAX_SEATS_PER_ITEM: 50,                   // places demandées pour une même formation
  PER_EMAIL_PER_HOUR: 5,                    // demandes par adresse e-mail et par heure
  GLOBAL_PER_HOUR: 60,                      // demandes par heure, tous visiteurs confondus (protection contre les robots)
  GLOBAL_PER_6_HOURS: 200,
  CACHE_SECONDS: 20,                        // la liste publique est gardée 20 s ; toute réservation ou modification la renouvelle
  SYNC_EVERY_MINUTES: 10,                   // tâche automatique : e-mails en attente, expirations, Outlook
  MAX_SEND_TRIES: 6,
  OUTLOOK_TIMEZONE: "Romance Standard Time",// = Bruxelles pour Microsoft
  OUTLOOK_CATEGORY: "Formation Wisy",
  MAX_OUTLOOK_PER_RUN: 25,
  /* Demandes envoyées par les formulaires du site (contact, devis, coordination, test PEB) — onglet « Demandes ». */
  CONTACT_ACK: true,                        // accusé de réception envoyé au visiteur (avec sa référence)
  CONTACT_ACK_MIN_QUOTA: 30,                // sans Microsoft 365 : pas d'accusé si le quota Gmail du jour descend sous ce seuil
  CONTACT_PER_EMAIL_PER_HOUR: 5,            // demandes par adresse e-mail et par heure
  CONTACT_GLOBAL_PER_HOUR: 40,              // demandes par heure, tous visiteurs confondus
  CONTACT_GLOBAL_PER_6_HOURS: 150,
  CONTACT_MIN_FILL_MS: 2500,                // formulaire envoyé moins de 2,5 s après l'ouverture de la page = robot (ignoré)
  REQUEST_RETENTION_MONTHS: 0,              // > 0 : les demandes plus anciennes sont anonymisées automatiquement (durée à
                                            // reporter dans la politique de confidentialité ; 0 = désactivé)
};

/* Onglets */
var TAB = {
  HOME: "Accueil", FORMATIONS: "Formations", SESSIONS: "Sessions", BOOKINGS: "Réservations", PEOPLE: "Participants",
  OUTBOX: "File d'envoi", REQUESTS: "Demandes",
  GAPS: "Écarts Outlook"   // n'existe que si Outlook est branché ET qu'un événement a été déplacé ou supprimé (gapsTab_)
};

/* Onglets visibles, dans l'ordre : [onglet, couleur (onglet et bouton de la page d'accueil)]. */
var TAB_ORDER = [[TAB.HOME, "#16302A"], [TAB.BOOKINGS, "#1F6F64"], [TAB.PEOPLE, "#2F7D8C"], [TAB.SESSIONS, "#1D4E89"], [TAB.REQUESTS, "#B86E00"], [TAB.FORMATIONS, "#5E6D6A"]];

/* « File d'envoi » est MASQUÉ (demande de Wisy Safety du 25/12/2026 : « elle ne me sert à rien »), jamais supprimé : chaque e-mail
   y attend son départ et ses nouveaux essais. Sans lui, plus aucune confirmation ne partirait. Un e-mail non parti est signalé
   sur la page d'accueil. */

/* Retirés à la demande de Wisy Safety (25/12/2026 : une feuille simple) et supprimés par « 🧹 Ranger la feuille ».
   Journal : les erreurs du script se lisent dans Apps Script › Exécutions (log_), les e-mails non partis sur l'accueil.
   Réservations : restes du virement (version 1.4.0) et de la facturation, que le site n'envoie plus depuis le 27/11/2026 ; Notes.
   Demandes : ces renseignements sont dans l'e-mail reçu par l'équipe ; les « Détails » sont repris sous le message. */
var RETIRED_TABS = ["Journal"];
var RETIRED_BOOKING_COLUMNS = ["Montant à payer", "Communication structurée", "Paiement reçu le", "Notes"];
var RETIRED_IF_EMPTY = ["N° de TVA", "Adresse de facturation"];
var RETIRED_REQUEST_COLUMNS = ["Détails", "Page", "Langue du site", "Statut", "Notes", "E-mail à l'équipe"];

/* « 🧹 Ranger la feuille » supprime ce qui est AVANT ce jour (demande de Wisy Safety du 25/12/2026) : sessions, inscriptions à ces
   sessions, demandes sans date et messages reçus avant, e-mails déjà envoyés. Une inscription prise avant ce jour pour une session
   qui a lieu ce jour-là ou après est GARDÉE. "" = ne rien supprimer. */
var CLEAN_BEFORE = "2026-12-25";

/* Formations et services du site (registre js/site-content.js — tests/reservations.test.js vérifie que la liste est identique).
   [identifiant du site, nom, type, tarif affiché, durée, page du site, réservable en ligne]. « Tarif » : ce que dit le site, pour
   information (le site lit ses prix dans js/trainings-data.js). Toutes les formations se paient sur place, le jour de la formation.
   Les lignes « false » sont présentées sur le site sans réservation en ligne : la page mène au formulaire de contact. */
var ON_QUOTE = "Sur devis";
var FORMATIONS = [
  ["vca-base", "VCA Base", "Formation", "300 € TVAC", "1 jour", "formation-vca-base.html", true],
  ["vca-hierarchique", "VCA Ligne hiérarchique", "Formation", ON_QUOTE, "", "formation-vca-ligne-hierarchique.html", true],
  ["diisocyanates", "Diisocyanates & substances dangereuses", "Formation", ON_QUOTE, "", "formation-diisocyanates.html", true],
  ["conseiller-prevention", "Conseiller en prévention niveau III", "Formation", ON_QUOTE, "7 jours", "formation-conseiller-prevention-niveau-3.html", true],
  ["nacelle", "Nacelles élévatrices", "Formation", "329 € TVAC par type de nacelle", "1 jour", "formation-nacelles-elevatrices.html", true],
  ["fibre-optique", "Fibre optique", "Formation", ON_QUOTE, "", "formation-fibre-optique.html", true],
  ["beps", "BEPS — Premier secours", "Formation", ON_QUOTE, "15 heures", "formation-beps-premiers-secours.html", true],
  ["vca-entreprise", "VCA Entreprise", "Accompagnement", ON_QUOTE, "", "vca-entreprise.html", true],
  ["ba4", "BA4 — Personne avertie", "Formation", ON_QUOTE, "1 jour", "formation-ba4-ba5.html", true],
  ["ba5", "BA5 — Personne qualifiée", "Formation", ON_QUOTE, "", "formation-ba4-ba5.html", false],
  ["cp2", "Conseiller en prévention niveau II", "Formation", ON_QUOTE, "210 heures minimum", "formations-conseiller-prevention.html", false],
  ["cp1", "Conseiller en prévention niveau I", "Formation", ON_QUOTE, "400 heures minimum", "formations-conseiller-prevention.html", false],
  ["accompagnement-securite", "Accompagnement en sécurité", "Accompagnement", ON_QUOTE, "", "accompagnement-securite.html", false]
];

/* PLANNING DES SESSIONS (demandé par Wisy Safety le 27/11/2026) — menu « 📅 Ouvrir les sessions du planning… ».
   Une session par formation et par jour indiqué, du FROM au TO inclus, CAPACITY places, SANS horaire (« Horaire à
   confirmer » sur le site ; à compléter dans les colonnes Début / Fin quand il est connu), publiée et ouverte.
   Relancer le menu ne crée JAMAIS de doublon : une formation qui a déjà une session ce jour-là (même annulée) est
   laissée telle quelle. Pour prolonger le planning : relancez le menu en tapant une autre période.
   Jours : 0 = dimanche, 1 = lundi, 2 = mardi, 3 = mercredi, 4 = jeudi, 5 = vendredi, 6 = samedi.
   CYCLES = formations sur PLUSIEURS jours : UNE session par cycle (une inscription couvre tous les jours du cycle,
   CAPACITY places par cycle). Ses dates vont dans la colonne « Jours de la formation » ; la colonne Date = le 1er jour.
   CP3 (décision de Wisy Safety du 27/11/2026) : un cycle de 7 jours par mois, les lundis et vendredis, à partir du
   1er lundi du mois (le 30/11 pour décembre), sans jour férié. Pour une autre période : ajoutez les cycles ici. */
var PLANNING = {
  FROM: "2026-11-28",
  TO: "2027-03-31",
  CAPACITY: 5,
  WEEK: {
    1: ["nacelle"],                                   // lundi : Nacelles élévatrices (CP3 : voir CYCLES)
    2: ["ba4"],                                       // mardi : BA4
    3: ["vca-base"],                                  // mercredi : VCA
    4: ["ba4"],                                       // jeudi : BA4
    5: ["diisocyanates"],                             // vendredi : risque chimique & diisocyanates (CP3 : voir CYCLES)
    6: ["nacelle"],                                   // samedi : Nacelles élévatrices
    0: ["vca-base"]                                   // dimanche : VCA
  },
  CYCLES: [
    { training: "conseiller-prevention", days: ["2026-11-30", "2026-12-04", "2026-12-07", "2026-12-11", "2026-12-14", "2026-12-18", "2026-12-21"] },
    { training: "conseiller-prevention", days: ["2027-01-04", "2027-01-08", "2027-01-11", "2027-01-15", "2027-01-18", "2027-01-22", "2027-01-25"] },
    { training: "conseiller-prevention", days: ["2027-02-01", "2027-02-05", "2027-02-08", "2027-02-12", "2027-02-15", "2027-02-19", "2027-02-22"] },
    { training: "conseiller-prevention", days: ["2027-03-01", "2027-03-05", "2027-03-08", "2027-03-12", "2027-03-15", "2027-03-19", "2027-03-22"] }
  ]
};

/* Première session, demandée par Wisy Safety le 15/10/2026. Ajoutée par « Installer » seulement si l'onglet Sessions est
   vide et si la date n'est pas passée. */
var SEED_SESSIONS = [
  { training: "nacelle", date: "2026-10-18", start: "10:00", end: "18:00", capacity: 10 }
];

/* Statuts */
var S_OPEN = "Ouverte", S_CLOSED = "Fermée", S_CANCELLED = "Annulée";
var SESSION_STATUSES = [S_OPEN, S_CLOSED, S_CANCELLED];
var B_CONFIRMED = "Confirmée", B_PENDING = "En attente", B_CANCELLED = "Annulée", B_REQUEST = "Demande (date à convenir)", B_EXPIRED = "Expirée";
var B_AWAITING = "En attente de paiement";   // ANCIEN statut (virement, version 1.4.0) : plus jamais écrit ; aucune place bloquée
var BOOKING_STATUSES = [B_CONFIRMED, B_AWAITING, B_PENDING, B_CANCELLED, B_REQUEST, B_EXPIRED];
var Q_TODO = "À envoyer", Q_SENT = "Envoyé", Q_FAILED = "Échec";
var SPAM_MARK = "Indésirable ? ";   // message à liens : gardé dans « Demandes » avec ce début de sujet, sans e-mail à l'équipe
var G_TODO = "À décider", G_APPLY = "Appliquer", G_IGNORE = "Ignorer", G_DONE = "Traité";

var LANGUAGES = [["fr", "Français"], ["nl", "Néerlandais"], ["en", "Anglais"], ["de", "Allemand"], ["it", "Italien"],
  ["ro", "Roumain"], ["bg", "Bulgare"], ["sl", "Slovène"], ["af", "Afrikaans"], ["ar", "Arabe"]];

/* Colonnes : [champ, en-tête, note affichée sur l'en-tête, largeur, technique (masquée)] */
var COLS = {};
COLS[TAB.FORMATIONS] = [
  ["id", "Identifiant", "Identifiant de la formation sur le site. Ne pas modifier.", 150, true],
  ["name", "Formation", "Nom affiché dans la liste des sessions et dans les e-mails.", 290, false],
  ["kind", "Type", "Formation ou accompagnement.", 130, false],
  ["price", "Tarif", "Tarif publié sur le site (information).", 230, false],
  ["duration", "Durée", "Information.", 150, false],
  ["page", "Page du site", "Adresse de la page de la formation.", 430, false],
  ["bookable", "Réservable en ligne", "Décochée = le site refuse les réservations : les personnes passent par le formulaire de contact.", 110, false]
];
COLS[TAB.SESSIONS] = [
  ["id", "Identifiant", "Rempli automatiquement (date + formation). Ne pas modifier : les réservations y sont rattachées.", 175, true],
  ["training", "Formation", "Choisissez dans la liste (onglet « Formations »).", 280, false],
  ["date", "Date", "JJ/MM/AAAA.", 130, false],
  ["start", "Début", "HH:MM (ex. 09:00). Vide = « Horaire à confirmer » sur le site.", 70, false],
  ["end", "Fin", "HH:MM (ex. 17:00).", 70, false],
  ["capacity", "Places (total)", "Nombre maximal de participants.", 90, false],
  ["booked", "Réservées", "CALCULÉ automatiquement à partir de l'onglet « Réservations ». Ne pas modifier.", 90, false],
  ["remaining", "Restantes", "CALCULÉ automatiquement. 0 = complète.", 90, false],
  ["status", "Statut", "Ouverte = réservable · Fermée = visible mais plus réservable · Annulée = retirée du site.", 105, false],
  ["closes", "Fin des inscriptions", "Facultatif (JJ/MM/AAAA HH:MM). Vide = 48 h avant le début.", 150, false],
  ["language", "Langue", "Facultatif.", 110, false],
  ["location", "Lieu", "Facultatif. Vide = rien n'est affiché sur le site, et les e-mails indiquent l'adresse du centre.", 190, false],
  ["days", "Jours de la formation", "Formation sur plusieurs jours (ex. CP3) : TOUTES les dates, séparées par des virgules (JJ/MM/AAAA, JJ/MM/AAAA…). La colonne Date = le 1er jour. Vide = un seul jour.", 300, false],
  ["published", "Publiée sur le site", "Cochée = visible sur le site.", 95, false],
  ["outlook", "Outlook", "État de la synchronisation avec le calendrier Outlook. Rempli automatiquement.", 210, false],
  ["outlook_id", "ID Outlook (technique)", "", 120, true],
  ["outlook_sent", "Dernier envoi Outlook (technique)", "", 140, true],
  ["sync_tries", "Essais Outlook (technique)", "", 80, true],
  ["sync_next", "Prochain essai Outlook (technique)", "", 140, true],
  ["generation", "Génération Outlook (technique)", "", 80, true]
];
COLS[TAB.BOOKINGS] = [
  ["received", "Reçue le", "Rempli automatiquement.", 135, false],
  ["ref", "Référence", "Donnée au client (WSR-AAAA-XXXXX). Une demande peut avoir plusieurs lignes (une par formation).", 135, false],
  ["session", "Session", "Identifiant de la session. Vide = date à convenir.", 175, true],
  ["training", "Formation", "", 210, false],
  ["when", "Date de la session", "", 165, false],
  ["seats", "Places", "Places prises par cette ligne.", 70, false],
  ["status", "Statut", "Confirmée et En attente (non expirée) comptent dans les places. Annulée / Expirée / Demande ne comptent pas (ni l'ancien statut « En attente de paiement »). Pour confirmer : menu Wisy Safety › ✔ Confirmer. Pour annuler : menu Wisy Safety (jamais supprimer la ligne).", 165, false],
  ["name", "Demandeur", "", 170, false],
  ["email", "E-mail", "", 210, false],
  ["phone", "Téléphone", "", 130, false],
  ["company", "Entreprise", "", 180, false],
  ["participants", "Participants", "Un nom par ligne (détail : onglet « Participants »).", 260, false],
  ["lang", "Langue du site", "", 80, false],
  ["expires", "Expire le", "Mode « validation manuelle » : sans validation, les places sont libérées à cette date.", 135, true],
  ["cancelled", "Annulée le", "", 135, false],
  ["request", "Clé de requête (technique)", "", 120, true]
];
COLS[TAB.PEOPLE] = [
  ["ref", "Référence", "", 135, false], ["session", "Session", "Identifiant de la session.", 175, true],
  ["when", "Date de la session", "", 165, false], ["training", "Formation", "", 210, false],
  ["first", "Prénom", "", 140, false], ["last", "Nom", "", 160, false], ["email", "E-mail", "", 220, false]
];
COLS[TAB.GAPS] = [
  ["detected", "Détecté le", "", 135, false],
  ["session", "Session", "", 175, false],
  ["training", "Formation", "", 200, false],
  ["kind", "Changement", "", 190, false],
  ["sheet", "Dans la feuille", "", 190, false],
  ["outlook", "Dans Outlook", "", 190, false],
  ["decision", "Décision", "Appliquer = la feuille prend la valeur d'Outlook (les réservations sont gardées). Ignorer = Outlook est remis comme la feuille. Puis menu Wisy Safety › Traiter les écarts.", 120, false],
  ["done", "Traité le", "", 135, false]
];
COLS[TAB.OUTBOX] = [
  ["created", "Créé le", "", 135, false], ["kind", "Type", "", 160, false], ["to", "Destinataire", "", 220, false],
  ["subject", "Objet", "", 320, false], ["status", "Statut", "", 100, false], ["tries", "Essais", "", 70, false],
  ["next", "Prochain essai", "", 135, false], ["error", "Dernière erreur", "", 320, false], ["ref", "Référence", "", 135, false],
  ["body", "Contenu (technique)", "", 120, true],
  ["reply", "Répondre à", "Adresse utilisée quand on clique sur « Répondre » (le visiteur pour les e-mails adressés à l'équipe).", 200, false],
  ["calendar", "Rendez-vous (technique)", "", 120, true]
];
COLS[TAB.REQUESTS] = [
  ["received", "Reçue le", "Rempli automatiquement.", 135, false],
  ["ref", "Référence", "Donnée au visiteur (WSC-AAAA-XXXXX).", 135, false],
  ["form", "Formulaire", "Contact, Coordination ou Test PEB.", 120, false],
  ["subject", "Sujet", "", 200, false],
  ["name", "Nom", "", 170, false],
  ["email", "E-mail", "Répondre directement depuis votre messagerie : l'e-mail reçu a cette adresse en « Répondre à ».", 210, false],
  ["phone", "Téléphone", "", 130, false],
  ["company", "Société", "", 170, false],
  ["message", "Message", "Réponse envoyée ? Supprimez la ligne entière : il ne reste ici que les messages à traiter (l'e-mail reste dans " + CONFIG.NOTIFY_EMAIL + ").", 560, false],
  ["request", "Clé de requête (technique)", "", 120, true]
];

/* ======================================================================= utilitaires */

function now_() { return new Date(); }

function normalizeHeader_(h) {
  return String(h == null ? "" : h)
    .replace(/\([^)]*\)/g, " ")
    .normalize("NFD").replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

/** Texte nettoyé : caractères de contrôle retirés, espaces regroupés. */
function clean_(v, max) {
  var s = String(v == null ? "" : v).replace(/[\u0000-\u001F\u007F​-‍﻿]/g, " ").replace(/\s+/g, " ").trim();
  return max ? s.slice(0, max) : s;
}

/** Texte saisi par un visiteur, écrit tel quel : l'apostrophe initiale empêche Google Sheets d'y voir une formule. */
function asText_(s) { return s === "" || s == null ? "" : "'" + s; }

/** Noms d'une case « Participants » de l'onglet Réservations : un par ligne (séparés par « · » avant la version 1.9.1). */
function namesIn_(v) { return String(v == null ? "" : v).split(/\s+·\s+|[\r\n]+/).map(function (n) { return clean_(n); }).filter(Boolean); }

function isDate_(v) { return Object.prototype.toString.call(v) === "[object Date]" && !isNaN(v.getTime()); }

function pad_(n) { return (n < 10 ? "0" : "") + n; }

function fmt_(d, pattern) { return Utilities.formatDate(d, CONFIG.TIMEZONE, pattern); }

/** Cellule date → "AAAA-MM-JJ" ("" = vide, null = illisible). */
function cellDate_(v) {
  if (v === "" || v == null) return "";
  if (isDate_(v)) return fmt_(v, "yyyy-MM-dd");
  var s = String(v).trim().replace(/^'/, ""), p, y, m, d;   // apostrophe de texte éventuellement gardée par Google
  if ((p = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/))) { y = +p[1]; m = +p[2]; d = +p[3]; }
  else if ((p = s.match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})$/))) { d = +p[1]; m = +p[2]; y = +p[3]; }
  else return null;
  var dt = new Date(Date.UTC(y, m - 1, d));
  if (y < 2000 || y > 2200 || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return null;
  return y + "-" + pad_(m) + "-" + pad_(d);
}

/** Cellule heure → "HH:MM" ("" = vide, null = illisible). Accepte 9:00, 09h00, 9h, 9. */
function cellTime_(v) {
  if (v === "" || v == null) return "";
  if (isDate_(v)) return fmt_(v, "HH:mm");
  var p = String(v).trim().replace(/^'/, "").toLowerCase().match(/^(\d{1,2})(?:\s*[:h.]\s*(\d{2})?)?$/);
  if (!p) return null;
  var h = +p[1], m = p[2] ? +p[2] : 0;
  return h <= 23 && m <= 59 ? pad_(h) + ":" + pad_(m) : null;
}

/** Cellule date + heure → Date (null = vide, false = illisible). Accepte une cellule date, JJ/MM/AAAA HH:MM. */
function cellDateTime_(v) {
  if (v === "" || v == null) return null;
  if (isDate_(v)) return v;
  var p = String(v).trim().replace(/^'/, "").match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})(?:\s+(\d{1,2})[:h](\d{2}))?$/);
  if (!p) return false;
  var day = cellDate_(p[1] + "/" + p[2] + "/" + p[3]);
  if (!day) return false;
  return at_(day, p[4] ? pad_(+p[4]) + ":" + p[5] : "00:00");
}

/** Instant (Date) d'un jour + heure, à l'heure de Bruxelles. */
function at_(day, time) { return Utilities.parseDate(day + " " + (time || "00:00"), CONFIG.TIMEZONE, "yyyy-MM-dd HH:mm"); }

function nextDay_(day) {
  var p = day.split("-"), d = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2] + 1));
  return d.getUTCFullYear() + "-" + pad_(d.getUTCMonth() + 1) + "-" + pad_(d.getUTCDate());
}

function frDate_(day) { var p = day.split("-"); return p[2] + "/" + p[1] + "/" + p[0]; }

function boolCell_(v) {
  if (v === true) return true;
  return ["oui", "o", "x", "true", "vrai", "yes", "1"].indexOf(normalizeHeader_(v)) >= 0;
}

function int_(v) {
  if (v === "" || v == null) return null;
  var n = Number(String(v).replace(",", ".").trim());
  return isFinite(n) && Math.floor(n) === n ? n : NaN;
}

function hex_(bytes) {
  return bytes.map(function (b) { var h = (b < 0 ? b + 256 : b).toString(16); return h.length === 1 ? "0" + h : h; }).join("");
}

function esc_(s) {
  return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function langCode_(v) {
  var s = normalizeHeader_(v);
  if (!s) return null;
  for (var i = 0; i < LANGUAGES.length; i++) {
    if (s === LANGUAGES[i][0] || s === normalizeHeader_(LANGUAGES[i][1])) return LANGUAGES[i][0];
  }
  return undefined;
}

function langName_(code) {
  for (var i = 0; i < LANGUAGES.length; i++) if (LANGUAGES[i][0] === code) return LANGUAGES[i][1];
  return "";
}

/* ======================================================================= lecture des onglets */

/** Onglet → { sheet, values, col (champ → index), width } ou null s'il n'existe pas. */
function table_(name) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name);
  if (!sheet) return null;
  var values = sheet.getDataRange().getValues();
  var header = values[0] || [];
  var col = {}, byHeader = {};
  COLS[name].forEach(function (c) { byHeader[normalizeHeader_(c[1])] = c[0]; });
  header.forEach(function (h, i) { var f = byHeader[normalizeHeader_(h)]; if (f && col[f] === undefined) col[f] = i; });
  return { name: name, sheet: sheet, values: values, col: col, width: Math.max(header.length, 1) };
}

function get_(t, row, f) { return t.col[f] === undefined ? "" : row[t.col[f]]; }

/* Une case à cocher décochée (false) ne rend pas une ligne « remplie » : sinon les 1 000 lignes préparées avec des cases
   apparaîtraient comme des sessions incomplètes. */
function emptyRow_(row) { return !row.some(function (v) { return v !== false && String(v).trim() !== ""; }); }

/** Ligne prête à écrire dans un onglet (un tableau de la largeur de l'en-tête). */
function rowFor_(t, data) {
  var row = [];
  for (var c = 0; c < t.width; c++) row.push("");
  Object.keys(data).forEach(function (f) { if (t.col[f] !== undefined) row[t.col[f]] = data[f]; });
  return row;
}

function appendRows_(t, rows) {
  if (!rows.length) return;
  var first = t.sheet.getLastRow() + 1;
  /* Une feuille Google a 1 000 lignes au départ : on en ajoute avant d'écrire au-delà (sinon « hors des dimensions »). */
  var missing = first + rows.length - 1 - t.sheet.getMaxRows();
  if (missing > 0) t.sheet.insertRowsAfter(t.sheet.getMaxRows(), missing + 200);
  t.sheet.getRange(first, 1, rows.length, t.width).setValues(rows);
  rows.forEach(function (r) { t.values.push(r); });
}

/** Première ligne VRAIMENT libre d'un onglet (1 = en-tête). Les cases à cocher décochées comptent comme « remplies » pour
    Google (getLastRow) : sans ceci, une nouvelle session atterrirait sous les 1 000 lignes préparées. */
function firstFreeLine_(t) {
  for (var r = t.values.length - 1; r >= 1; r--) if (!emptyRow_(t.values[r])) return r + 2;
  return 2;
}

/** Écrit des lignes à partir de la première ligne libre (et ajoute des lignes à la feuille si nécessaire). */
function writeRowsAtFree_(t, rows) {
  if (!rows.length) return 0;
  var first = firstFreeLine_(t);
  var missing = first + rows.length - 1 - t.sheet.getMaxRows();
  if (missing > 0) t.sheet.insertRowsAfter(t.sheet.getMaxRows(), missing + 200);
  t.sheet.getRange(first, 1, rows.length, t.width).setValues(rows);
  rows.forEach(function (row, i) { t.values[first - 1 + i] = row; });
  return first;
}

function setCell_(t, line, f, value) {
  if (t.col[f] === undefined) return;
  t.sheet.getRange(line, t.col[f] + 1).setValue(value);
  if (t.values[line - 1]) t.values[line - 1][t.col[f]] = value;
}

/** Formations : { list, byId, find(texte) } — `find` accepte l'identifiant ou le nom. */
function readFormations_() {
  var t = table_(TAB.FORMATIONS), list = [];
  if (t) {
    for (var r = 1; r < t.values.length; r++) {
      var row = t.values[r];
      if (emptyRow_(row)) continue;
      var id = clean_(get_(t, row, "id"), 64).toLowerCase();
      if (!/^[a-z0-9][a-z0-9-]{1,40}$/.test(id)) continue;
      list.push({ id: id, name: clean_(get_(t, row, "name"), 160) || id, bookable: t.col.bookable === undefined || get_(t, row, "bookable") === "" || boolCell_(get_(t, row, "bookable")) });
    }
  }
  if (!list.length) list = FORMATIONS.map(function (f) { return { id: f[0], name: f[1], bookable: f[6] }; });
  var byId = {}, byName = {};
  list.forEach(function (f) { byId[f.id] = f; byName[normalizeHeader_(f.name)] = f; });
  return {
    list: list, byId: byId,
    find: function (v) { var s = clean_(v); return byId[s.toLowerCase()] || byName[normalizeHeader_(s)] || null; }
  };
}

/** Sessions de la feuille, avec leurs problèmes éventuels (une session invalide n'est jamais publiée). */
function readSessions_(formations) {
  var t = table_(TAB.SESSIONS), list = [], byId = {};
  if (!t) return { t: null, list: list, byId: byId };
  for (var r = 1; r < t.values.length; r++) {
    var row = t.values[r];
    if (emptyRow_(row)) continue;
    var f = formations.find(get_(t, row, "training"));
    var s = {
      line: r + 1,
      id: clean_(get_(t, row, "id"), 64),
      training: f ? f.id : null,
      trainingName: f ? f.name : clean_(get_(t, row, "training"), 160),
      date: cellDate_(get_(t, row, "date")),
      start: cellTime_(get_(t, row, "start")),
      end: cellTime_(get_(t, row, "end")),
      capacity: int_(get_(t, row, "capacity")),
      statusRaw: clean_(get_(t, row, "status")),
      closes: cellDateTime_(get_(t, row, "closes")),
      language: langCode_(get_(t, row, "language")),
      location: clean_(get_(t, row, "location"), 160),
      daysRaw: get_(t, row, "days"),
      published: boolCell_(get_(t, row, "published")),
      outlookId: clean_(get_(t, row, "outlook_id"), 400),
      outlookSent: String(get_(t, row, "outlook_sent") || ""),
      syncTries: int_(get_(t, row, "sync_tries")) || 0,
      syncNext: isDate_(get_(t, row, "sync_next")) ? get_(t, row, "sync_next") : null,
      generation: int_(get_(t, row, "generation")) || 0,
      problems: []
    };
    var st = normalizeHeader_(s.statusRaw);
    s.status = !st || st === "ouverte" || st === "ouvert" || st === "open" ? "open"
      : st === "fermee" || st === "ferme" || st === "closed" ? "closed"
      : st === "annulee" || st === "annule" || st === "cancelled" ? "cancelled" : null;
    if (!s.id) s.problems.push("identifiant manquant");
    else if (!/^[a-z0-9][a-z0-9-]{2,63}$/.test(s.id)) s.problems.push("identifiant invalide (minuscules, chiffres, tirets)");
    else if (byId[s.id]) s.problems.push("identifiant déjà utilisé ligne " + byId[s.id].line);
    if (!f) s.problems.push("formation inconnue (choisissez-la dans la liste)");
    if (!s.date) s.problems.push(s.date === null ? "date illisible (JJ/MM/AAAA)" : "date manquante");
    if (s.start === null) s.problems.push("heure de début illisible (HH:MM)");
    if (s.end === null) s.problems.push("heure de fin illisible (HH:MM)");
    if (s.start && s.end && s.end <= s.start) s.problems.push("la fin doit être après le début");
    if (s.end && !s.start) s.problems.push("heure de fin sans heure de début");
    if (s.capacity === null || isNaN(s.capacity) || s.capacity < 1 || s.capacity > 500) s.problems.push("places (total) : nombre entier de 1 à 500");
    if (s.status === null) s.problems.push("statut incompris (Ouverte, Fermée ou Annulée)");
    if (s.closes === false) s.problems.push("fin des inscriptions illisible (JJ/MM/AAAA HH:MM)");
    if (s.language === undefined) s.problems.push("langue inconnue");
    var dd = sessionDays_(s.daysRaw, s.date);
    s.days = dd.days;
    s.lastDate = dd.days.length ? dd.days[dd.days.length - 1] : s.date;
    if (dd.problem) s.problems.push(dd.problem);
    s.valid = !s.problems.length;
    list.push(s);
    if (s.id && !byId[s.id]) byId[s.id] = s;
  }
  return { t: t, list: list, byId: byId };
}

function startOf_(s) { return at_(s.date, s.start || "00:00"); }
/* Fin = fin du DERNIER jour (formation sur plusieurs jours : la session reste « à venir » jusqu'à son dernier jour). */
function endOf_(s) { var last = s.lastDate || s.date; return s.end ? at_(last, s.end) : at_(nextDay_(last), "00:00"); }
function closesOf_(s) { return s.closes ? s.closes : new Date(startOf_(s).getTime() - CONFIG.CLOSE_HOURS_BEFORE * 3600000); }
function isMultiDay_(s) { return !!(s.days && s.days.length > 1); }
function whenText_(s) {
  var time = s.start ? " · " + s.start + (s.end ? "–" + s.end : "") : "";
  return isMultiDay_(s) ? frDate_(s.date) + " → " + frDate_(s.lastDate) + " (" + s.days.length + " jours)" + time : frDate_(s.date) + time;
}
/** Date(s) en toutes lettres, pour les e-mails : « lundi 30 novembre 2026 » ou, pour un cycle,
    « 7 jours, du lundi 30 novembre 2026 au lundi 21 décembre 2026 (30/11, 04/12, …) ». */
function longWhen_(s, lang) {
  lang = lang || "fr";
  if (!isMultiDay_(s)) return longDate_(s.date, lang);
  return t_(lang, "cycle", { n: s.days.length, a: longDate_(s.date, lang), b: longDate_(s.lastDate, lang) }) + " (" +
    s.days.map(function (d) { return frDate_(d).slice(0, 5); }).join(", ") + ")";
}
/** Liste de jours → texte de la colonne « Jours de la formation » (JJ/MM/AAAA, JJ/MM/AAAA…). */
function daysText_(days) { return days.map(frDate_).join(", "); }
/** Colonne « Jours de la formation » → { days: [] (un seul jour) ou toutes les dates triées (≥ 2), problem }.
    Accepte une cellule date ou un texte « JJ/MM/AAAA, JJ/MM/AAAA… » (virgules, points-virgules, espaces ou retours à la ligne). */
function sessionDays_(v, first) {
  if (v === "" || v == null) return { days: [], problem: null };
  var tokens = isDate_(v) ? [v] : String(v).replace(/^'/, "").split(/[\s,;]+/).filter(function (x) { return x !== ""; });
  var seen = {}, days = [], bad = false;
  tokens.forEach(function (tk) { var d = cellDate_(tk); if (!d) { bad = true; return; } if (!seen[d]) { seen[d] = true; days.push(d); } });
  if (bad || !days.length) return { days: [], problem: "jours de la formation illisibles (JJ/MM/AAAA, séparés par des virgules)" };
  if (first && !seen[first]) { days.push(first); seen[first] = true; }
  days.sort();
  if (days.length > 60) return { days: [], problem: "jours de la formation : 60 jours au maximum" };
  if (first && days[0] !== first) return { days: [], problem: "la colonne Date doit être le 1er jour de la formation" };
  return { days: days.length > 1 ? days : [], problem: null };
}

/** Statut d'une ligne de réservation → confirmed | awaiting | pending | cancelled | request | expired | null. */
function bookingStatus_(v) {
  var s = normalizeHeader_(v);
  if (["confirmee", "confirme", "confirmed", "ok"].indexOf(s) >= 0) return "confirmed";
  if (["en_attente_de_paiement", "attente_de_paiement", "attente_paiement", "awaiting_payment", "awaiting"].indexOf(s) >= 0) return "awaiting";
  if (["en_attente", "attente", "pending"].indexOf(s) >= 0) return "pending";
  if (["annulee", "annule", "cancelled"].indexOf(s) >= 0) return "cancelled";
  if (s.indexOf("demande") === 0 || s === "request") return "request";
  if (["expiree", "expire", "expired"].indexOf(s) >= 0) return "expired";
  return null;
}

function readBookings_() {
  var t = table_(TAB.BOOKINGS), rows = [];
  if (!t) return { t: null, rows: rows };
  for (var r = 1; r < t.values.length; r++) {
    var row = t.values[r];
    if (emptyRow_(row)) continue;
    var exp = get_(t, row, "expires");
    rows.push({
      line: r + 1,
      ref: clean_(get_(t, row, "ref"), 40),
      session: clean_(get_(t, row, "session"), 64),
      training: clean_(get_(t, row, "training"), 160),
      when: clean_(get_(t, row, "when"), 80),
      seats: int_(get_(t, row, "seats")),
      statusRaw: clean_(get_(t, row, "status")),
      status: bookingStatus_(get_(t, row, "status")),
      name: clean_(get_(t, row, "name"), 160),
      email: clean_(get_(t, row, "email"), 160),
      company: clean_(get_(t, row, "company"), 160),
      phone: clean_(get_(t, row, "phone"), 60),
      participants: namesIn_(get_(t, row, "participants")),
      lang: clean_(get_(t, row, "lang"), 5),
      expires: isDate_(exp) ? exp : cellDateTime_(exp) || null,
      request: clean_(get_(t, row, "request"), 80)
    });
  }
  return { t: t, rows: rows };
}

/** Une ligne de réservation occupe-t-elle des places ? (Confirmée, ou En attente non expirée.) « En attente de paiement »
    (ancien statut du virement, version 1.4.0) n'en occupe AUCUNE : à confirmer par le menu ✔ Confirmer. */
function holdsSeats_(b, now) {
  if (b.status === "confirmed") return true;
  return b.status === "pending" && (!b.expires || b.expires.getTime() > now.getTime());
}

/** Places occupées par session, recalculées à partir des réservations ENREGISTRÉES. */
function taken_(bookings, now) {
  var out = {};
  bookings.forEach(function (b) {
    if (!b.session || !holdsSeats_(b, now)) return;
    var n = b.seats > 0 ? b.seats : 0;
    out[b.session] = (out[b.session] || 0) + n;
  });
  return out;
}

/** open | full | closed | cancelled — ce que le site affiche. */
function publicStatus_(s, remaining, now) {
  if (s.status === "cancelled") return "cancelled";
  if (s.status === "closed" || now.getTime() >= closesOf_(s).getTime()) return "closed";
  if (remaining <= 0) return "full";
  return "open";
}

/** Recalcule « Réservées » et « Restantes » de toutes les sessions (jamais saisies à la main). */
function refreshCounts_(sessions, taken) {
  var t = sessions.t;
  if (!t || t.values.length < 2) return;
  var n = t.values.length - 1, byLine = {};
  sessions.list.forEach(function (s) { byLine[s.line] = s; });
  ["booked", "remaining"].forEach(function (f) {
    if (t.col[f] === undefined) return;
    var out = [];
    for (var r = 1; r <= n; r++) {
      var s = byLine[r + 1];
      if (!s || !s.id) { out.push([""]); continue; }
      var booked = taken[s.id] || 0;
      var cap = s.capacity > 0 ? s.capacity : 0;
      out.push([f === "booked" ? booked : Math.max(0, cap - booked)]);
    }
    t.sheet.getRange(2, t.col[f] + 1, n, 1).setValues(out);
  });
}

function refreshAll_() {
  var formations = readFormations_(), sessions = readSessions_(formations), bookings = readBookings_();
  refreshCounts_(sessions, taken_(bookings.rows, now_()));
}

/* ======================================================================= liste publique (GET) */

/** Ce que le site reçoit : les sessions PUBLIÉES, valides, à venir. Jamais une réservation ni une donnée personnelle. */
function publicSessions_() {
  var now = now_();
  var formations = readFormations_(), sessions = readSessions_(formations), bookings = readBookings_();
  var taken = taken_(bookings.rows, now);
  var out = sessions.list.filter(function (s) {
    return s.valid && s.published && s.status !== "cancelled" && endOf_(s).getTime() > now.getTime();
  }).map(function (s) {
    var remaining = Math.max(0, s.capacity - (taken[s.id] || 0));
    return {
      id: s.id, training: s.training, date: s.date,
      days: isMultiDay_(s) ? s.days : null,
      startTime: s.start || null, endTime: s.end || null,
      language: s.language || null, location: s.location || null,
      capacity: s.capacity, seatsLeft: remaining,
      status: publicStatus_(s, remaining, now),
      closesAt: fmt_(closesOf_(s), "yyyy-MM-dd'T'HH:mm")
    };
  }).sort(function (a, b) {
    var ka = a.date + (a.startTime || ""), kb = b.date + (b.startTime || "");
    return ka < kb ? -1 : ka > kb ? 1 : (a.id < b.id ? -1 : 1);
  });
  return { status: "ok", version: VERSION, generatedAt: fmt_(now, "yyyy-MM-dd'T'HH:mm"), sessions: out.slice(0, 400) };
}

/** État de la feuille, SANS aucune donnée personnelle ni session non publiée (nombres et raisons génériques) :
    permet de diagnostiquer une installation à distance. */
function health_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), tabs = {};
  TAB_ORDER.map(function (o) { return o[0]; }).concat(TAB.OUTBOX).forEach(function (n) { tabs[n] = !!ss.getSheetByName(n); });
  var formations = readFormations_(), sessions = readSessions_(formations), now = now_();
  var reasons = {};
  sessions.list.forEach(function (s) { s.problems.forEach(function (p) { var k = p.replace(/ligne \d+/, "ligne ?"); reasons[k] = (reasons[k] || 0) + 1; }); });
  var hasTrigger = false;
  try { hasTrigger = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === "tick"; }); } catch (e) { hasTrigger = null; }
  /* File d'envoi et demandes : uniquement des COMPTES (aucune adresse, aucun nom). */
  var outbox = { pending: 0, sent: 0, failed: 0, lastSentAt: null }, ob = table_(TAB.OUTBOX);
  if (ob) for (var r = 1; r < ob.values.length; r++) {
    var st = clean_(get_(ob, ob.values[r], "status"));
    if (st === Q_TODO) outbox.pending++; else if (st === Q_FAILED) outbox.failed++;
    else if (st === Q_SENT) { outbox.sent++; var c = get_(ob, ob.values[r], "created"); if (isDate_(c) && (!outbox.lastSentAt || c > outbox.lastSentAt)) outbox.lastSentAt = c; }
  }
  if (outbox.lastSentAt) outbox.lastSentAt = fmt_(outbox.lastSentAt, "yyyy-MM-dd'T'HH:mm");
  var requests = { total: 0 }, rq = table_(TAB.REQUESTS);
  if (rq) for (var q = 1; q < rq.values.length; q++) if (!emptyRow_(rq.values[q])) requests.total++;
  var quotaLow = false;
  try { quotaLow = !msConfig_() && MailApp.getRemainingDailyQuota() < CONFIG.CONTACT_ACK_MIN_QUOTA; } catch (e) { quotaLow = null; }
  return {
    status: "ok", version: VERSION, features: ["sessions", "book", "contact", "planning", "cycles"], outlook: !!msConfig_(), timezone: CONFIG.TIMEZONE,
    tabs: tabs, automaticTask: hasTrigger,
    mail: { sender: msConfig_() ? "microsoft365" : "google", notify: !!CONFIG.NOTIFY_EMAIL, quotaLow: quotaLow, outbox: outbox },
    requests: requests,
    sessions: {
      rows: sessions.list.length,
      valid: sessions.list.filter(function (s) { return s.valid; }).length,
      published: sessions.list.filter(function (s) { return s.valid && s.published; }).length,
      upcoming: sessions.list.filter(function (s) { return s.valid && s.published && s.status !== "cancelled" && endOf_(s).getTime() > now.getTime(); }).length,
      problems: reasons
    }
  };
}

var CACHE_KEY = "reservations:sessions:v1";

function clearCache_() {
  try { CacheService.getScriptCache().remove(CACHE_KEY); } catch (e) { /* le cache expirera de lui-même */ }
}

/** Appel du site : GET ?action=sessions (défaut) | health. */
function doGet(e) {
  try {
    var action = e && e.parameter && e.parameter.action ? String(e.parameter.action) : "sessions";
    if (action === "health") return json_(health_());
    if (action !== "sessions") return json_({ status: "error" });
    var cache = CacheService.getScriptCache(), hit = cache.get(CACHE_KEY);
    if (hit) return ContentService.createTextOutput(hit).setMimeType(ContentService.MimeType.JSON);
    var text = JSON.stringify(publicSessions_());
    if (text.length < 90000) { try { cache.put(CACHE_KEY, text, CONFIG.CACHE_SECONDS); } catch (err) { /* non gardé */ } }
    return ContentService.createTextOutput(text).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return json_({ status: "error" });
  }
}

/* ======================================================================= réservation (POST) */

var EMAIL_RE = /^[^@\s"<>]+@[^@\s"<>]+\.[^@\s"<>]{2,}$/;
var REQUEST_RE = /^[A-Za-z0-9_-]{8,64}$/;
var SESSION_RE = /^[a-z0-9][a-z0-9-]{2,63}$/;

/** Revalide TOUT ce qu'envoie le site (le formulaire peut être contourné). */
function validateOrder_(body, formations) {
  var fields = {};
  var c = body.customer && typeof body.customer === "object" ? body.customer : {};
  var b = body.billing && typeof body.billing === "object" ? body.billing : {};
  var order = {
    requestId: String(body.requestId == null ? "" : body.requestId),
    lang: /^[a-z]{2}$/.test(String(body.lang || "")) ? String(body.lang) : "fr",
    customer: { firstName: clean_(c.firstName), lastName: clean_(c.lastName), email: clean_(c.email).toLowerCase(), phone: clean_(c.phone) },
    billing: { company: clean_(b.company), vat: clean_(b.vat), address: clean_(b.address), zip: clean_(b.zip), city: clean_(b.city), country: clean_(b.country) },
    items: []
  };
  if (!REQUEST_RE.test(order.requestId)) fields.requestId = "invalid";
  var LIM = { firstName: 80, lastName: 80, email: 160, phone: 40 };
  ["firstName", "lastName", "phone"].forEach(function (k) { if (!order.customer[k]) fields[k] = "required"; });
  if (!EMAIL_RE.test(order.customer.email)) fields.email = "invalid";
  Object.keys(LIM).forEach(function (k) { if (order.customer[k].length > LIM[k]) fields[k] = "too_long"; });
  var BLIM = { company: 120, vat: 40, address: 200, zip: 20, city: 80, country: 40 };
  /* Facturation : FACULTATIVE depuis la 1.2.1 (27/11/2026 — paiement sur place, le site ne demande plus d'adresse).
     Les anciennes versions du site qui l'envoient encore restent acceptées. */
  Object.keys(BLIM).forEach(function (k) { if (order.billing[k].length > BLIM[k]) fields[k] = "too_long"; });

  var items = Array.isArray(body.items) ? body.items : [];
  if (!items.length || items.length > CONFIG.MAX_ITEMS) fields.items = "invalid";
  var seen = {};
  items.slice(0, CONFIG.MAX_ITEMS).forEach(function (it) {
    if (!it || typeof it !== "object") { fields.items = "invalid"; return; }
    var f = formations.byId[String(it.training || "").toLowerCase()];
    var q = Number(it.quantity);
    var sid = it.sessionId == null || it.sessionId === "" ? null : String(it.sessionId);
    if (!f || !f.bookable) { fields.items = "unknown_training"; return; }
    if (!(q >= 1 && q <= CONFIG.MAX_SEATS_PER_ITEM) || Math.floor(q) !== q) { fields.items = "invalid_quantity"; return; }
    if (sid !== null && !SESSION_RE.test(sid)) { fields.items = "invalid_session"; return; }
    var key = f.id + "|" + (sid || "");
    if (seen[key]) { fields.items = "duplicate"; return; }
    seen[key] = true;
    var people = null;
    if (Array.isArray(it.participants)) {
      people = it.participants.slice(0, q).map(function (p) {
        p = p && typeof p === "object" ? p : {};
        var e = clean_(p.email, 160).toLowerCase();
        return { firstName: clean_(p.firstName, 80), lastName: clean_(p.lastName, 80), email: EMAIL_RE.test(e) ? e : "" };
      }).filter(function (p) { return p.firstName || p.lastName; });
    }
    order.items.push({ training: f.id, trainingName: f.name, sessionId: sid, quantity: q, participants: people });
  });
  return { order: order, fields: fields };
}

/** Limites d'envoi. Renvoie le nombre de secondes à attendre (0 = autorisé). Compte la demande si elle est autorisée.
    `kind` = "c" : compteurs séparés pour les demandes des formulaires (CONFIG.CONTACT_*). */
function rateLimit_(email, kind) {
  var cache = CacheService.getScriptCache(), k = kind === "c" ? "c" : "r";
  var L = k === "c" ? { hour: CONFIG.CONTACT_GLOBAL_PER_HOUR, six: CONFIG.CONTACT_GLOBAL_PER_6_HOURS, email: CONFIG.CONTACT_PER_EMAIL_PER_HOUR }
    : { hour: CONFIG.GLOBAL_PER_HOUR, six: CONFIG.GLOBAL_PER_6_HOURS, email: CONFIG.PER_EMAIL_PER_HOUR };
  var t = now_().getTime(), hour = Math.floor(t / 3600000), quarter = Math.floor(t / 21600000);
  var untilHour = Math.ceil(((hour + 1) * 3600000 - t) / 1000), untilQuarter = Math.ceil(((quarter + 1) * 21600000 - t) / 1000);
  var counters = [
    { k: k + ":h:" + hour, limit: L.hour, ttl: untilHour + 60, retry: untilHour },
    { k: k + ":q:" + quarter, limit: L.six, ttl: Math.min(21600, untilQuarter + 60), retry: untilQuarter },
    { k: k + ":e:" + hex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, email, Utilities.Charset.UTF_8)).slice(0, 40) + ":" + hour,
      limit: L.email, ttl: untilHour + 60, retry: untilHour }
  ];
  var values = cache.getAll(counters.map(function (c) { return c.k; })) || {};
  for (var i = 0; i < counters.length; i++) {
    if (Number(values[counters[i].k] || 0) >= counters[i].limit) return Math.max(60, counters[i].retry);
  }
  counters.forEach(function (c) { cache.put(c.k, String(Number(values[c.k] || 0) + 1), Math.min(21600, Math.max(60, c.ttl))); });
  return 0;
}

var REF_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";   // sans 0/O ni 1/I (lisible au téléphone)

/** Référence lisible : WSR-AAAA-XXXXX (réservation) ou, avec `prefix` = "WSC", WSC-AAAA-XXXXX (demande). */
function newReference_(taken, prefix) {
  var year = fmt_(now_(), "yyyy"), pre = prefix || "WSR";
  for (var tries = 0; tries < 50; tries++) {
    var s = "";
    for (var i = 0; i < 5; i++) s += REF_CHARS.charAt(Math.floor(Math.random() * REF_CHARS.length));
    var ref = pre + "-" + year + "-" + s;
    if (!taken[ref]) return ref;
  }
  return pre + "-" + year + "-" + now_().getTime().toString(36).toUpperCase().slice(-6);
}

function itemStatus_(statusCode) {
  return statusCode === "confirmed" ? "confirmed" : statusCode === "pending" || statusCode === "awaiting" ? "pending" : "request";
}

/**
 * Enregistre une demande. Les places sont vérifiées puis écrites SOUS VERROU : deux demandes simultanées passent l'une
 * après l'autre, et la seconde voit les places prises par la première. Tout ou rien : si une session n'a plus assez de
 * places, AUCUNE ligne n'est écrite.
 * @returns {Object} ok (reference, items) | invalid (fields) | unavailable (problems) | rate_limited | busy | error
 */
function submitBooking_(body) {
  /* Champ piège rempli = robot : réponse normale, rien n'est enregistré. */
  if (clean_(body.website)) return { status: "ok", reference: newReference_({}), items: [] };
  var formations = readFormations_();
  var v = validateOrder_(body, formations);
  if (Object.keys(v.fields).length) return { status: "invalid", fields: v.fields };
  var order = v.order;

  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return { status: "busy" };
  var result = null, written = null;
  try {
    var now = now_();
    /* Lecture FRAÎCHE, sous verrou : jamais une valeur lue avant d'avoir le verrou. */
    var bookings = readBookings_();
    if (!bookings.t) { setupTabs_(); bookings = readBookings_(); }
    var already = bookings.rows.filter(function (b) { return b.request && b.request === order.requestId; });
    if (already.length) {
      return { status: "ok", reference: already[0].ref, duplicate: true, items: already.map(function (b) {
        return { training: (formations.find(b.training) || {}).id || null, sessionId: b.session || null, seats: b.seats, status: itemStatus_(b.status) };
      }) };
    }
    var wait = rateLimit_(order.customer.email);
    if (wait > 0) return { status: "rate_limited", retryAfter: wait };

    var sessions = readSessions_(formations);
    var taken = taken_(bookings.rows, now);
    var need = {}, problems = [];
    order.items.forEach(function (it) { if (it.sessionId) need[it.sessionId] = (need[it.sessionId] || 0) + it.quantity; });
    order.items.forEach(function (it) {
      if (!it.sessionId || need[it.sessionId] === -1) return;
      var s = sessions.byId[it.sessionId];
      if (!s || !s.valid || !s.published || s.training !== it.training) { problems.push({ sessionId: it.sessionId, reason: "unknown" }); need[it.sessionId] = -1; return; }
      var remaining = Math.max(0, s.capacity - (taken[s.id] || 0));
      var st = publicStatus_(s, remaining, now);
      if (st === "cancelled" || st === "closed") problems.push({ sessionId: s.id, reason: st, remaining: remaining });
      else if (remaining <= 0) problems.push({ sessionId: s.id, reason: "full", remaining: 0 });
      else if (need[s.id] > remaining) problems.push({ sessionId: s.id, reason: "insufficient", remaining: remaining });
      need[s.id] = -1;   // un seul contrôle par session
    });
    if (problems.length) return { status: "unavailable", problems: problems };

    var refs = {};
    bookings.rows.forEach(function (b) { if (b.ref) refs[b.ref] = true; });
    var ref = newReference_(refs);
    /* Aucun paiement à enregistrer : règlement sur place, le jour de la formation. */
    /* Une réservation n'échoue jamais à cause de la file d'envoi : sans cette colonne, l'e-mail part sans rendez-vous joint. */
    try { ensureOutboxColumns_(); } catch (err) { log_("E-mail", ref, "Erreur", "Colonne « Rendez-vous » non ajoutée : " + String(err && err.message || err).slice(0, 200)); }
    var people = table_(TAB.PEOPLE);
    var manual = CONFIG.CONFIRMATION === "manual";
    var c = order.customer;
    var bookingRows = [], peopleRows = [], items = [];
    order.items.forEach(function (it) {
      var s = it.sessionId ? sessions.byId[it.sessionId] : null;
      var status = s ? (manual ? B_PENDING : B_CONFIRMED) : B_REQUEST;
      var names = it.participants === null ? "À communiquer" :
        it.participants.map(function (p) { return [p.firstName, p.lastName].join(" ").trim(); }).join("\n") || "À communiquer";
      bookingRows.push(rowFor_(bookings.t, {
        received: now, ref: ref, session: s ? s.id : "", training: it.trainingName, when: s ? whenText_(s) : "À convenir",
        seats: it.quantity, status: status,
        name: asText_([c.firstName, c.lastName].join(" ")), email: asText_(c.email), phone: asText_(c.phone),
        company: asText_(order.billing.company), participants: asText_(names),   // TVA et adresse, si envoyées : dans l'avis à l'équipe
        lang: order.lang,
        expires: s && manual ? new Date(now.getTime() + CONFIG.PENDING_HOURS * 3600000) : "",
        request: order.requestId
      }));
      (it.participants || []).forEach(function (p) {
        if (people) peopleRows.push(rowFor_(people, { ref: ref, session: s ? s.id : "", when: s ? whenText_(s) : "À convenir", training: it.trainingName, first: asText_(p.firstName), last: asText_(p.lastName), email: asText_(p.email) }));
      });
      items.push({ training: it.training, sessionId: s ? s.id : null, seats: it.quantity,
        status: s ? (manual ? "pending" : "confirmed") : "request" });
    });
    appendRows_(bookings.t, bookingRows);
    if (people) appendRows_(people, peopleRows);
    var after = readBookings_();
    var takenAfter = taken_(after.rows, now);
    refreshCounts_(sessions, takenAfter);
    SpreadsheetApp.flush();   // la demande suivante (après le verrou) voit ces lignes
    result = { status: "ok", reference: ref, items: items };
    written = { ref: ref, order: order, items: items, sessions: sessions, taken: takenAfter };
  } finally {
    lock.releaseLock();
  }
  clearCache_();
  try {
    queueBookingEmails_(written);
    processOutbox_(4);
  } catch (err) {
    log_("E-mail", written.ref, "Erreur", "Envoi différé : " + String(err && err.message || err).slice(0, 300));
  }
  return result;
}


/** Appel du site : POST { action: "book", … } (réservation) ou { action: "contact", … } (demande d'un formulaire). */
function doPost(e) {
  var action = "";
  try {
    var raw = (e && e.postData && e.postData.contents) || "{}";
    if (raw.length > 40000) return json_({ status: "invalid", fields: { items: "too_long" } });
    var body = {};
    try { body = JSON.parse(raw) || {}; } catch (err) { body = {}; }
    if (typeof body !== "object" || Array.isArray(body)) body = {};
    action = body.action;
    if (action === "book") return json_(submitBooking_(body));
    if (action === "contact") return json_(submitContact_(body));
    return json_({ status: "error" });
  } catch (err) {
    try { log_(action === "contact" ? "Demande" : "Réservation", "", "Erreur", String(err && err.message || err).slice(0, 300)); } catch (e2) { /* trace indisponible */ }
    return json_({ status: "error" });
  }
}

/* ======================================================================= demandes des formulaires (POST action "contact")

   Formulaires de contact / devis, WiSy Coordination et test d'éligibilité PEB. Chaque demande est :
   1. revalidée ici (le formulaire du navigateur peut être contourné) ;
   2. enregistrée dans l'onglet « Demandes » SOUS VERROU (une même clé de requête renvoie la même référence : un nouvel
      essai après une coupure réseau ne crée jamais de doublon) ;
   3. envoyée à l'équipe (CONFIG.NOTIFY_EMAIL) avec « Répondre à » = le visiteur, + accusé de réception au visiteur ;
      un e-mail qui échoue reste dans la « File d'envoi » (onglet masqué) et est réessayé (5 min, 15 min, 1 h…) — la demande,
      elle, est déjà en sécurité dans la feuille.
   Le site n'affiche « demande reçue » qu'après la réponse « ok » de ce script. */

var CONTACT_FORMS = {
  contact: { label: "Contact", messageRequired: true, subjects: {
    devis: "Demande de devis", inscription: "Inscription à une formation", conseil: "Conseil & accompagnement sécurité",
    coordination: "Coordination sécurité-santé", peb: "Certification PEB", autre: "Autre question" } },
  coordination: { label: "Coordination", messageRequired: false, subject: "Coordination sécurité-santé (WiSy Coordination)" },
  peb: { label: "Test PEB", messageRequired: false, subject: "Certification PEB — test d'éligibilité" }
};
var PHONE_RE = /^[0-9+().\/\s-]{6,40}$/;
var PAGE_RE = /^\/[A-Za-z0-9._\/-]{0,120}$/;

/** Texte long saisi par un visiteur : retours à la ligne gardés, autres caractères de contrôle retirés. */
function cleanText_(v) {
  return String(v == null ? "" : v).replace(/\r\n?/g, "\n").replace(/[\u0000-\u0009\u000B-\u001F\u007F\u200B-\u200D\uFEFF]/g, " ")
    .replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}

/** Revalide une demande. Renvoie { req, fields } — `fields` non vide = demande refusée (champ → raison). */
function validateContact_(body) {
  var fields = {}, form = CONTACT_FORMS[String(body.form || "")];
  var req = {
    requestId: String(body.requestId == null ? "" : body.requestId),
    form: form ? String(body.form) : "",
    lang: /^[a-z]{2}$/.test(String(body.lang || "")) ? String(body.lang) : "fr",
    name: clean_(body.name), email: clean_(body.email).toLowerCase(), phone: clean_(body.phone), company: clean_(body.company),
    subjectCode: clean_(body.subject, 40).toLowerCase(), subject: "", message: cleanText_(body.message),
    page: PAGE_RE.test(String(body.page || "")) ? String(body.page) : "", details: []
  };
  if (!REQUEST_RE.test(req.requestId)) fields.requestId = "invalid";
  if (!form) { fields.form = "invalid"; return { req: req, fields: fields }; }
  /* Au moins un caractère qui n'est ni un chiffre, ni une ponctuation ASCII, ni un espace : une lettre, quelle que soit
     l'écriture (latine, cyrillique, arabe, chinoise…). */
  if (!req.name || !/[^\s0-9!-\/:-@\[-`{-~]/.test(req.name)) fields.name = "required";
  else if (req.name.length > 120) fields.name = "too_long";
  if (req.email.length > 160 || !EMAIL_RE.test(req.email)) fields.email = "invalid";
  if (req.phone && (req.phone.length > 40 || !PHONE_RE.test(req.phone))) fields.phone = "invalid";
  if (req.company.length > 120) fields.company = "too_long";
  if (form.subjects) {
    req.subject = form.subjects[req.subjectCode] || "";
    if (!req.subject) fields.subject = "invalid";
  } else req.subject = form.subject;
  if (req.message.length > 5000) fields.message = "too_long";
  else if (form.messageRequired && req.message.length < 3) fields.message = "required";
  if (body.consent !== true) fields.consent = "required";
  var details = Array.isArray(body.details) ? body.details : [];
  if (details.length > 12) fields.details = "invalid";
  details.slice(0, 12).forEach(function (d) {
    if (!Array.isArray(d) || d.length !== 2) { fields.details = "invalid"; return; }
    var label = clean_(d[0]), value = clean_(Array.isArray(d[1]) ? d[1].join(", ") : d[1]);
    if (!label || label.length > 60 || value.length > 400) { fields.details = "invalid"; return; }
    if (value) req.details.push([label, value]);
  });
  return { req: req, fields: fields };
}

/** Message manifestement publicitaire : beaucoup de liens (gardé dans la feuille en « Indésirable », sans e-mail). */
function looksLikeSpam_(req) {
  var text = [req.name, req.company, req.message].concat(req.details.map(function (d) { return d[1]; })).join(" ");
  return (text.match(/https?:\/\/|www\./gi) || []).length >= 4;
}

/**
 * Enregistre une demande d'un formulaire du site.
 * @returns {Object} ok (reference, duplicate?, notified) | invalid (fields) | rate_limited (retryAfter) | busy
 */
function submitContact_(body) {
  /* Champ piège rempli, ou formulaire envoyé en moins de CONTACT_MIN_FILL_MS : robot → réponse normale, rien d'enregistré. */
  var elapsed = Number(body.elapsed);
  if (clean_(body.website) || (isFinite(elapsed) && elapsed >= 0 && elapsed < CONFIG.CONTACT_MIN_FILL_MS)) {
    return { status: "ok", reference: newReference_({}, "WSC"), notified: true };
  }
  var v = validateContact_(body);
  if (Object.keys(v.fields).length) return { status: "invalid", fields: v.fields };
  var req = v.req, form = CONTACT_FORMS[req.form];

  var lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) return { status: "busy" };
  var ref, spam = looksLikeSpam_(req);
  try {
    ensureTab_(TAB.REQUESTS); ensureOutboxColumns_();
    var t = table_(TAB.REQUESTS), refs = {};
    for (var r = 1; r < t.values.length; r++) {
      var row = t.values[r], key = String(get_(t, row, "request") || "");
      refs[clean_(get_(t, row, "ref"))] = true;
      if (key && key === req.requestId) return { status: "ok", reference: clean_(get_(t, row, "ref")), duplicate: true, notified: true };
    }
    var wait = rateLimit_(req.email, "c");
    if (wait > 0) return { status: "rate_limited", retryAfter: wait };
    ref = newReference_(refs, "WSC");
    appendRows_(t, [rowFor_(t, {
      received: now_(), ref: ref, form: form.label, subject: (spam ? SPAM_MARK : "") + req.subject, name: asText_(req.name), email: asText_(req.email),
      phone: asText_(req.phone), company: asText_(req.company),
      message: asText_([req.message, req.details.map(function (d) { return d[0] + " : " + d[1]; }).join("\n")].filter(Boolean).join("\n\n")),
      request: req.requestId
    })]);
    SpreadsheetApp.flush();
  } finally {
    lock.releaseLock();
  }
  if (spam) return { status: "ok", reference: ref, notified: true };

  var notified = false;
  try {
    var teamLine = queueContactEmails_(ref, req, form);
    processOutbox_(4);
    var ob = table_(TAB.OUTBOX);
    notified = !!(teamLine && ob && clean_(get_(ob, ob.values[teamLine - 1] || [], "status")) === Q_SENT);
  } catch (err) {
    log_("Demande", ref, "Erreur", "Envoi différé : " + String(err && err.message || err).slice(0, 300));
  }
  return { status: "ok", reference: ref, notified: notified };
}

/** Prépare l'e-mail à l'équipe (Répondre à = visiteur) et l'accusé de réception. Renvoie la ligne de l'e-mail équipe. */
function queueContactEmails_(ref, req, form) {
  var rows = [
    ["Formulaire", form.label], ["Sujet", req.subject], ["Nom", req.name],
    ["E-mail", '<a href="mailto:' + esc_(req.email) + '">' + esc_(req.email) + "</a>", true],
    ["Téléphone", req.phone ? '<a href="tel:' + esc_(req.phone.replace(/[^0-9+]/g, "")) + '">' + esc_(req.phone) + "</a>" : "—", !!req.phone],
    ["Société", req.company || "—"]
  ].concat(req.details).concat([
    ["Page", req.page ? '<a href="' + esc_(CONFIG.SITE_URL.replace(/\/$/, "") + req.page) + '">' + esc_(req.page) + "</a>" : "—", !!req.page],
    ["Langue du site", langName_(req.lang) || req.lang], ["Reçue le", fmt_(now_(), "dd/MM/yyyy HH:mm") + " (heure de Bruxelles)"], ["Référence", ref]
  ]);
  var table = '<table cellpadding="6" style="border-collapse:collapse;width:100%;font-size:14px">' + rows.map(function (r) {
    return '<tr><td style="color:#5E6D6A;white-space:nowrap;vertical-align:top;border-bottom:1px solid #eef3f2">' + esc_(r[0]) +
      '</td><td style="border-bottom:1px solid #eef3f2">' + (r[2] ? r[1] : esc_(r[1])) + "</td></tr>";
  }).join("") + "</table>";
  var message = req.message ? '<p style="margin:18px 0 6px;color:#5E6D6A">Message</p><div style="white-space:pre-wrap;background:#F4FAF9;border-radius:8px;padding:12px 14px">' + esc_(req.message) + "</div>" : "";
  var team = emailFrame_("Nouvelle demande depuis le site — " + req.subject,
    "<p>Pour répondre à <b>" + esc_(req.name) + "</b>, utilisez simplement « Répondre » : la réponse part vers " + esc_(req.email) + ".</p>" +
    table + message + '<p style="color:#5E6D6A;font-size:13px">Ce message est aussi dans l\'onglet « ' + esc_(TAB.REQUESTS) + " » de la feuille des réservations. Réponse envoyée ? Supprimez la ligne.</p>");
  var who = clean_(req.name, 60);
  var teamLine = queue_("Demande (équipe)", CONFIG.NOTIFY_EMAIL, "[Site] " + req.subject + " — " + who + " (" + ref + ")", team, ref, req.email);

  if (CONFIG.CONTACT_ACK && (msConfig_() || MailApp.getRemainingDailyQuota() >= CONFIG.CONTACT_ACK_MIN_QUOTA)) {
    var A = ACK_TEXT[req.lang] || ACK_TEXT.fr;
    /* Jamais le message du visiteur dans l'accusé (le formulaire ne doit pas servir à envoyer du texte libre à un tiers) ;
       le nom n'est repris que s'il ressemble à un nom. */
    var greet = /^[^@:\/<>{}\[\]]{1,60}$/.test(who) && !/https?|www\./i.test(who) ? A.hello.replace("{name}", esc_(who)) : A.helloAnon;
    var ack = emailFrame_(A.title,
      "<p>" + greet + "</p><p>" + A.body.replace("{ref}", "<b>" + esc_(ref) + "</b>") + "</p>" +
      "<p>" + A.subject + " <b>" + esc_(req.subject) + "</b></p><p>" + A.reply.replace("{phone}", esc_(CONFIG.PHONE)) + "</p>" +
      '<p style="color:#5E6D6A;font-size:13px">' + A.auto + "</p>", { lang: req.lang });
    queue_("Accusé de réception", req.email, A.mailSubject.replace("{ref}", ref), ack, ref, CONFIG.NOTIFY_EMAIL);
  }
  return teamLine;
}

/* Accusé de réception (le contenu de la demande n'y est PAS repris). Langues : fr, nl, en (les autres reçoivent fr). */
var ACK_TEXT = {
  fr: { title: "Nous avons bien reçu votre demande", mailSubject: "Wisy Safety — demande bien reçue ({ref})", hello: "Bonjour {name},", helloAnon: "Bonjour,",
    body: "Merci pour votre message. Votre demande est enregistrée sous la référence {ref}.", subject: "Sujet :",
    reply: "L'équipe Wisy Safety vous répond dans les meilleurs délais. Pour compléter votre demande, répondez simplement à cet e-mail ou appelez-nous au {phone}.",
    auto: "E-mail automatique envoyé à la suite d'une demande faite sur wisysafety.be. Si vous n'êtes pas à l'origine de cette demande, ignorez ce message." },
  nl: { title: "Wij hebben uw aanvraag goed ontvangen", mailSubject: "Wisy Safety — aanvraag ontvangen ({ref})", hello: "Beste {name},", helloAnon: "Beste,",
    body: "Bedankt voor uw bericht. Uw aanvraag is geregistreerd onder referentie {ref}.", subject: "Onderwerp:",
    reply: "Het team van Wisy Safety antwoordt u zo snel mogelijk. Wilt u iets toevoegen? Beantwoord dan gewoon deze e-mail of bel ons op {phone}.",
    auto: "Automatische e-mail na een aanvraag op wisysafety.be. Heeft u deze aanvraag niet gedaan, dan mag u dit bericht negeren." },
  en: { title: "We have received your request", mailSubject: "Wisy Safety — request received ({ref})", hello: "Hello {name},", helloAnon: "Hello,",
    body: "Thank you for your message. Your request has been recorded under reference {ref}.", subject: "Subject:",
    reply: "The Wisy Safety team will get back to you as soon as possible. To add information, simply reply to this e-mail or call us on {phone}.",
    auto: "Automatic e-mail sent after a request made on wisysafety.be. If you did not make this request, please ignore this message." }
};

/** Crée l'onglet s'il manque (feuille installée avec une version précédente du script). */
function ensureTab_(name) {
  if (!SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name)) {
    setupTab_(SpreadsheetApp.getActiveSpreadsheet(), name);
    if (name === TAB.REQUESTS) formatRequestsTab_();
  }
}
/** Ajoute les colonnes de la file d'envoi qui manquent (feuille installée avec une version précédente) : « Répondre à » (sinon la
    réponse de l'équipe partirait vers elle-même) et « Rendez-vous » (fichier d'agenda joint). */
function ensureOutboxColumns_() {
  var t = table_(TAB.OUTBOX);
  if (!t) { setupTab_(SpreadsheetApp.getActiveSpreadsheet(), TAB.OUTBOX); return; }
  if (t.col.reply === undefined || t.col.calendar === undefined) setupTab_(SpreadsheetApp.getActiveSpreadsheet(), TAB.OUTBOX);
}
/** Mise en forme de l'onglet « Demandes » : dates, message sur plusieurs lignes. */
function formatRequestsTab_() {
  var t = table_(TAB.REQUESTS);
  if (!t) return;
  var column = columnRange_(t);
  column("received").setNumberFormat("dd/mm/yyyy hh:mm").setHorizontalAlignment("left");
  column("message").setWrap(true);
  t.sheet.setConditionalFormatRules([]);
}

/** Anonymise les demandes plus anciennes que CONFIG.REQUEST_RETENTION_MONTHS (0 = jamais). Renvoie le nombre traité. */
function purgeOldRequests_() {
  var months = Number(CONFIG.REQUEST_RETENTION_MONTHS) || 0, t = table_(TAB.REQUESTS);
  if (months <= 0 || !t) return 0;
  var limit = new Date(now_().getTime()), n = 0;
  limit.setMonth(limit.getMonth() - months);
  for (var r = 1; r < t.values.length; r++) {
    var row = t.values[r], when = get_(t, row, "received");
    var personal = ["name", "email", "phone", "company", "message"].filter(function (f) { return clean_(get_(t, row, f)) !== ""; });
    if (!isDate_(when) || when.getTime() >= limit.getTime() || !personal.length) continue;
    personal.forEach(function (f) { setCell_(t, r + 1, f, ""); });
    n++;
  }
  if (n) log_("Demande", "", "Info", n + " demande(s) de plus de " + months + " mois anonymisée(s) (durée de conservation).");
  return n;
}

/* ======================================================================= e-mails (file d'envoi + réessais) */

/** Trace dans le journal d'exécution de Google (éditeur Apps Script › Exécutions). Ne lève jamais d'erreur. */
function log_(kind, target, level, message) {
  try {
    var text = kind + (target ? " " + target : "") + " : " + message;
    if (level === "Erreur") console.error(text); else console.log(text);
  } catch (e) { /* une trace ne doit jamais bloquer une réservation */ }
}

/** Met un e-mail dans la file d'envoi. `replyTo` : adresse du bouton « Répondre » (défaut : CONFIG.NOTIFY_EMAIL).
    `calendar` : rendez-vous à joindre (calendarFile_). Renvoie le numéro de ligne dans l'onglet « File d'envoi » (0 si rien
    n'a été mis en file). */
function queue_(kind, to, subject, html, ref, replyTo, calendar) {
  var t = table_(TAB.OUTBOX);
  if (!t || !EMAIL_RE.test(String(to || ""))) return 0;
  var reply = EMAIL_RE.test(String(replyTo || "")) ? String(replyTo) : "";
  appendRows_(t, [rowFor_(t, { created: now_(), kind: kind, to: asText_(to), subject: asText_(subject), status: Q_TODO, tries: 0, next: now_(), ref: asText_(ref || ""), body: asText_(html.slice(0, 45000)), reply: asText_(reply), calendar: asText_(calendar || "") })]);
  return t.values.length;
}

/* ---- Présentation des e-mails (1.6.0 puis 1.7.0, 25/12/2026)
   Tableaux et styles en ligne : c'est ce que lisent Outlook, Gmail et Apple Mail. Le logo et les dessins sont des images du
   site (assets/images/emails/) ; si la messagerie les bloque, tout le texte reste lisible. Couleurs = charte du site. */
var MAIL = { green: "#1F6F64", ink: "#1B2D28", grey: "#5E6D6A", line: "#D6E3E0", soft: "#F4FAF9", art: "#E4F0ED", back: "#EAF1EF", font: "font-family:Arial,Helvetica,sans-serif;" };

/* Textes des e-mails envoyés au client, dans la langue du site au moment de l'inscription. Autre langue que nl ou en : français.
   {n}, {a}, {b}, {ref}, {phone}, {name}, {date} : remplacés par t_(). « pay » est la seule phrase sur le paiement. */
var CLIENT_TEXT = {
  fr: {
    days: ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"],
    months: ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"],
    ref: "Référence", company: "Numéro d'entreprise {n}", hello: "Bonjour{name},", team: "L'équipe Wisy Safety",
    okTitle: "Votre inscription est confirmée", okSubject: "Inscription confirmée : ",
    askTitle: "Votre demande est bien reçue", askSubject: "Demande bien reçue : ",
    seat: "Votre place est réservée.", seats: "Vos {n} places sont réservées.", info: "Voici tout ce qu'il vous faut pour votre venue.", forward: "Vous pouvez transférer cet e-mail aux participants.",
    pending: "Merci pour votre demande. Nous la vérifions, puis nous vous confirmons votre place par e-mail.",
    request: "Merci pour votre demande. Notre équipe vous contacte pour fixer une date avec vous.",
    alsoRequest: "Pour la formation sans date, notre équipe vous contacte.",
    person: "{n} participant", people: "{n} participants", from: "De {a} à {b}", start: "À partir de {a}", noHours: "Horaire à confirmer", noHoursShort: "horaire à confirmer",
    noDate: "Date à convenir avec notre équipe", waiting: "En attente de confirmation", route: "itinéraire",
    cycle: "{n} jours, du {a} au {b}", period: "du {a} au {b}", courses: "{n} formations",
    planTitle: "Le déroulement", before: "Avant la formation", onDay: "Le jour même", after: "À la fin",
    recorded: "Votre inscription est enregistrée.", received: "Votre demande est enregistrée.",
    hoursSoon: "Vous recevez l'horaire par e-mail.", calendar: "Le rendez-vous est joint à cet e-mail : ouvrez-le pour l'ajouter à votre agenda.",
    reply: "Répondez simplement à cet e-mail.", dateSoon: "Notre équipe fixe la date avec vous.", checking: "Nous vous confirmons votre place par e-mail.",
    pay: "Le paiement se fait sur place, le jour de la formation.", idCard: "Apportez une pièce d'identité valide : elle est contrôlée avant l'examen.",
    examTitle: "L'examen en chiffres", programme: "Au programme", courseLink: "Voir la formation en détail", articleLink: "Les erreurs à éviter à l'examen",
    question: "Une question ou un changement ? Répondez à cet e-mail ou appelez-nous au {phone}, avec votre référence.",
    welcome: "Nous nous réjouissons de vous accueillir.", soon: "À bientôt,",
    notYou: "Vous n'avez pas fait cette inscription ? Répondez à cet e-mail et nous l'annulons.",
    hoursTitle: "Horaire de votre formation", hoursIntro: "Voici l'horaire de votre formation. Votre inscription est conservée.",
    hoursNo: "Si cet horaire ne vous convient pas, répondez à cet e-mail ou appelez-nous au {phone}.",
    offTitle: "Session annulée", offText: "Nous sommes désolés : la session {name} ({date}) est annulée.", offNext: "Votre réservation {ref} est annulée. L'équipe Wisy Safety vous contacte pour vous proposer une autre date.",
    cancelTitle: "Réservation annulée", cancelText: "Votre réservation {ref} ({name}) est annulée.", cancelNext: "Pour toute question, répondez à cet e-mail."
  },
  nl: {
    days: ["zondag", "maandag", "dinsdag", "woensdag", "donderdag", "vrijdag", "zaterdag"],
    months: ["januari", "februari", "maart", "april", "mei", "juni", "juli", "augustus", "september", "oktober", "november", "december"],
    ref: "Referentie", company: "Ondernemingsnummer {n}", hello: "Beste{name},", team: "Het team van Wisy Safety",
    okTitle: "Uw inschrijving is bevestigd", okSubject: "Inschrijving bevestigd: ",
    askTitle: "Wij hebben uw aanvraag goed ontvangen", askSubject: "Aanvraag goed ontvangen: ",
    seat: "Uw plaats is gereserveerd.", seats: "Uw {n} plaatsen zijn gereserveerd.", info: "Hieronder vindt u alles wat u nodig hebt voor uw komst.", forward: "U kunt deze e-mail doorsturen naar de deelnemers.",
    pending: "Bedankt voor uw aanvraag. Wij kijken ze na en bevestigen uw plaats daarna per e-mail.",
    request: "Bedankt voor uw aanvraag. Ons team neemt contact met u op om samen een datum vast te leggen.",
    alsoRequest: "Voor de opleiding zonder datum neemt ons team contact met u op.",
    person: "{n} deelnemer", people: "{n} deelnemers", from: "Van {a} tot {b}", start: "Vanaf {a}", noHours: "Tijdstip nog te bevestigen", noHoursShort: "tijdstip nog te bevestigen",
    noDate: "Datum af te spreken met ons team", waiting: "Wacht op bevestiging", route: "routebeschrijving",
    cycle: "{n} dagen, van {a} tot en met {b}", period: "van {a} tot en met {b}", courses: "{n} opleidingen",
    planTitle: "Het verloop", before: "Vóór de opleiding", onDay: "Op de dag zelf", after: "Na afloop",
    recorded: "Uw inschrijving is geregistreerd.", received: "Uw aanvraag is geregistreerd.",
    hoursSoon: "U ontvangt het tijdstip per e-mail.", calendar: "De afspraak is bij deze e-mail gevoegd: open ze en voeg ze toe aan uw agenda.",
    reply: "Beantwoord gewoon deze e-mail.", dateSoon: "Ons team legt samen met u een datum vast.", checking: "Wij bevestigen uw plaats per e-mail.",
    pay: "U betaalt ter plaatse, op de dag van de opleiding.", idCard: "Breng een geldig identiteitsbewijs mee: het wordt vóór het examen gecontroleerd.",
    examTitle: "Het examen in cijfers", programme: "Op het programma", courseLink: "De opleiding in detail bekijken", articleLink: "Fouten die u op het examen vermijdt",
    question: "Een vraag of een wijziging? Beantwoord deze e-mail of bel ons op {phone}, met uw referentie.",
    welcome: "Wij kijken ernaar uit u te verwelkomen.", soon: "Tot binnenkort,",
    notYou: "Hebt u deze inschrijving niet gedaan? Beantwoord deze e-mail en wij annuleren ze.",
    hoursTitle: "Tijdstip van uw opleiding", hoursIntro: "Hier vindt u het tijdstip van uw opleiding. Uw inschrijving blijft behouden.",
    hoursNo: "Past dit tijdstip niet voor u? Beantwoord deze e-mail of bel ons op {phone}.",
    offTitle: "Sessie geannuleerd", offText: "Het spijt ons: de sessie {name} ({date}) is geannuleerd.", offNext: "Uw reservering {ref} is geannuleerd. Het team van Wisy Safety neemt contact met u op om een andere datum voor te stellen.",
    cancelTitle: "Reservering geannuleerd", cancelText: "Uw reservering {ref} ({name}) is geannuleerd.", cancelNext: "Hebt u vragen? Beantwoord dan deze e-mail."
  },
  en: {
    days: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
    months: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
    ref: "Reference", company: "Company number {n}", hello: "Hello{name},", team: "The Wisy Safety team",
    okTitle: "Your registration is confirmed", okSubject: "Registration confirmed: ",
    askTitle: "We have received your request", askSubject: "Request received: ",
    seat: "Your place is reserved.", seats: "Your {n} places are reserved.", info: "Here is everything you need for your visit.", forward: "You can forward this e-mail to the participants.",
    pending: "Thank you for your request. We are checking it and will then confirm your place by e-mail.",
    request: "Thank you for your request. Our team will contact you to agree on a date.",
    alsoRequest: "For the course without a date, our team will contact you.",
    person: "{n} participant", people: "{n} participants", from: "From {a} to {b}", start: "From {a}", noHours: "Time to be confirmed", noHoursShort: "time to be confirmed",
    noDate: "Date to be agreed with our team", waiting: "Awaiting confirmation", route: "directions",
    cycle: "{n} days, from {a} to {b}", period: "from {a} to {b}", courses: "{n} courses",
    planTitle: "What happens next", before: "Before the course", onDay: "On the day", after: "At the end",
    recorded: "Your registration has been recorded.", received: "Your request has been recorded.",
    hoursSoon: "You will receive the time by e-mail.", calendar: "The appointment is attached to this e-mail: open it to add it to your calendar.",
    reply: "Simply reply to this e-mail.", dateSoon: "Our team will agree on a date with you.", checking: "We will confirm your place by e-mail.",
    pay: "Payment is made on site, on the day of the course.", idCard: "Bring a valid identity document: it is checked before the exam.",
    examTitle: "The exam in figures", programme: "Programme", courseLink: "See the course in detail", articleLink: "Mistakes to avoid at the exam",
    question: "A question or a change? Reply to this e-mail or call us on {phone}, quoting your reference.",
    welcome: "We look forward to welcoming you.", soon: "See you soon,",
    notYou: "Did you not make this registration? Reply to this e-mail and we will cancel it.",
    hoursTitle: "Time of your course", hoursIntro: "Here is the time of your course. Your registration is unchanged.",
    hoursNo: "If this time does not suit you, reply to this e-mail or call us on {phone}.",
    offTitle: "Session cancelled", offText: "We are sorry: the session {name} ({date}) has been cancelled.", offNext: "Your booking {ref} is cancelled. The Wisy Safety team will contact you to suggest another date.",
    cancelTitle: "Booking cancelled", cancelText: "Your booking {ref} ({name}) has been cancelled.", cancelNext: "If you have any questions, reply to this e-mail."
  }
};

/* Contenu propre à chaque formation. Mêmes faits que les fiches du site (content/fiches/*.json, vérifié par
   tests/reservations.test.js) : corriger la fiche ET ce tableau.
   name : nom dans la langue (français : colonne « Formation » de la feuille) · parts : programme · exam : [chiffre, légende]
   · ask : ce que le client doit nous dire avant · end : document remis (absent si pas confirmé) · id : pièce d'identité. */
var TRAINING_MAIL = {
  "vca-base": { image: "vca-base.png", page: "formation-vca-base.html", article: "article-vca-erreurs-examen.html", id: true,
    fr: { parts: ["Préparer le travail", "Travailler en sécurité", "Connaître les dangers", "Réagir à temps"],
      exam: [["40", "questions"], ["60", "minutes"], ["64,5 %", "pour réussir"], ["10 ans", "validité du diplôme"]],
      ask: "Indiquez-nous la langue de la formation et de l'examen : français, néerlandais, anglais, allemand, italien, roumain, bulgare ou arabe.",
      end: "Le diplôme VCA de base, délivré par le centre d'examen après réussite et inscrit au Registre central des diplômes." },
    nl: { name: "VCA Basis", parts: ["Het werk voorbereiden", "Veilig werken", "De gevaren kennen", "Op tijd reageren"],
      exam: [["40", "vragen"], ["60", "minuten"], ["64,5 %", "om te slagen"], ["10 jaar", "geldigheid van het diploma"]],
      ask: "Laat ons weten in welke taal u de opleiding en het examen volgt: Frans, Nederlands, Engels, Duits, Italiaans, Roemeens, Bulgaars of Arabisch.",
      end: "Het diploma VCA Basis, uitgereikt door het examencentrum na het slagen en ingeschreven in het Centraal Diplomaregister." },
    en: { name: "VCA Basic", parts: ["Preparing the work", "Working safely", "Knowing the hazards", "Reacting in time"],
      exam: [["40", "questions"], ["60", "minutes"], ["64.5%", "to pass"], ["10 years", "diploma validity"]],
      ask: "Tell us the language of the course and the exam: French, Dutch, English, German, Italian, Romanian, Bulgarian or Arabic.",
      end: "The VCA Basic diploma, issued by the exam centre after a pass and entered in the Central Diploma Register." } },
  "vca-hierarchique": { image: "vca-hierarchique.png", page: "formation-vca-ligne-hierarchique.html", id: true,
    fr: { parts: ["Le rôle du responsable", "Consignes et comportement", "Risques et accidents", "Situations d'urgence", "Dangers du chantier", "Matériel et protections"],
      ask: "Indiquez-nous la langue de la formation et de l'examen : français, néerlandais, anglais ou allemand.",
      end: "Le diplôme VOL-VCA, délivré par le centre d'examen après réussite. Il est valable dix ans et inscrit au Registre central des diplômes." },
    nl: { name: "VCA voor Leidinggevenden", parts: ["De rol van de leidinggevende", "Instructies en gedrag", "Risico's en ongevallen", "Noodsituaties", "Gevaren op de werf", "Materiaal en bescherming"],
      ask: "Laat ons weten in welke taal u de opleiding en het examen volgt: Frans, Nederlands, Engels of Duits.",
      end: "Het diploma VOL-VCA, uitgereikt door het examencentrum na het slagen. Het is tien jaar geldig en ingeschreven in het Centraal Diplomaregister." },
    en: { name: "VCA for Supervisors", parts: ["The supervisor's role", "Instructions and behaviour", "Risks and accidents", "Emergencies", "Site hazards", "Equipment and protection"],
      ask: "Tell us the language of the course and the exam: French, Dutch, English or German.",
      end: "The VOL-VCA diploma, issued by the exam centre after a pass. It is valid for ten years and entered in the Central Diploma Register." } },
  "diisocyanates": { image: "diisocyanates.png", page: "formation-diisocyanates.html",
    fr: { parts: ["Les produits", "Les effets sur la santé", "L'exposition", "Les protections", "Le poste de travail", "Les incidents", "Les déchets"] },
    nl: { name: "Di-isocyanaten en gevaarlijke stoffen", parts: ["De producten", "De gevolgen voor de gezondheid", "De blootstelling", "De bescherming", "De werkplek", "Incidenten", "Afval"] },
    en: { name: "Diisocyanates and hazardous substances", parts: ["The products", "Health effects", "Exposure", "Protection", "The workstation", "Incidents", "Waste"] } },
  "conseiller-prevention": { image: "conseiller-prevention.png", page: "formation-conseiller-prevention-niveau-3.html",
    fr: { parts: ["L'analyse des risques", "La coordination", "L'hygiène", "Les premiers secours", "Les missions du conseiller", "Les rapports"],
      end: "Une attestation de participation, à conserver en cas de contrôle." },
    nl: { name: "Preventieadviseur niveau III", parts: ["De risicoanalyse", "De coördinatie", "De hygiëne", "De eerste hulp", "De opdrachten van de adviseur", "De verslagen"],
      end: "Een deelnameattest, te bewaren voor een eventuele controle." },
    en: { name: "Prevention adviser level III", parts: ["Risk analysis", "Coordination", "Hygiene", "First aid", "The adviser's duties", "Reports"],
      end: "A certificate of attendance, to be kept in case of an inspection." } },
  "nacelle": { image: "nacelle.png", page: "formation-nacelles-elevatrices.html",
    fr: { parts: ["Les bases et les règles", "Les types de nacelles", "Les risques", "Les vérifications", "La prise en main", "Le travail en hauteur", "L'urgence", "L'évaluation"],
      ask: "Indiquez-nous le type de nacelle que vous utilisez : la formation est organisée par type de machine." },
    nl: { name: "Hoogwerkers", parts: ["De basis en de regels", "De types hoogwerkers", "De risico's", "De controles", "De bediening", "Werken op hoogte", "Noodgevallen", "De evaluatie"],
      ask: "Laat ons weten welk type hoogwerker u gebruikt: de opleiding wordt per type machine georganiseerd." },
    en: { name: "Aerial work platforms", parts: ["The basics and the rules", "Types of platform", "The risks", "The checks", "Handling the machine", "Working at height", "Emergencies", "The assessment"],
      ask: "Tell us which type of platform you use: the course is organised by type of machine." } },
  "fibre-optique": { image: "fibre-optique.png", page: "formation-fibre-optique.html",
    fr: { parts: ["Les bases de la fibre", "Connecteurs et raccordements", "La soudure par fusion", "Mesures et diagnostic", "Installation sur chantier", "Conception d'un réseau"],
      ask: "Indiquez-nous ce que les participants savent déjà faire : nous vous proposons le niveau et les modules." },
    nl: { name: "Glasvezel", parts: ["De basis van glasvezel", "Connectoren en aansluitingen", "Fusielassen", "Metingen en diagnose", "Installatie op de werf", "Een netwerk ontwerpen"],
      ask: "Laat ons weten wat de deelnemers al kunnen: wij stellen u het niveau en de modules voor." },
    en: { name: "Optical fibre", parts: ["Fibre basics", "Connectors and connections", "Fusion splicing", "Measurement and diagnosis", "On-site installation", "Designing a network"],
      ask: "Tell us what the participants can already do: we will suggest the level and the modules." } },
  "beps": { image: "beps.png", page: "formation-beps-premiers-secours.html",
    fr: { parts: ["Protéger", "Alerter", "Arrêt cardiaque", "Victime inconsciente", "Étouffement", "Saignements et plaies", "Malaises et brûlures", "Mises en situation"],
      end: "Un certificat de participation, remis aux personnes qui ont suivi tout le programme." },
    nl: { name: "Eerste hulp", parts: ["Beschermen", "Alarmeren", "Hartstilstand", "Bewusteloos slachtoffer", "Verstikking", "Bloedingen en wonden", "Onwel worden en brandwonden", "Praktijkoefeningen"],
      end: "Een deelnamecertificaat voor wie het volledige programma heeft gevolgd." },
    en: { name: "First aid", parts: ["Protect", "Alert", "Cardiac arrest", "Unconscious casualty", "Choking", "Bleeding and wounds", "Illness and burns", "Practical scenarios"],
      end: "A certificate of attendance for people who have completed the whole programme." } },
  "ba4": { image: "ba4.png", page: "formation-ba4-ba5.html",
    fr: { parts: ["Les dangers", "Les règles belges", "L'installation", "Les procédures de travail", "Les protections", "L'accident électrique"],
      end: "Une attestation de participation, que l'employeur joint à son dossier." },
    nl: { name: "BA4", parts: ["De gevaren", "De Belgische regels", "De installatie", "De werkprocedures", "De bescherming", "Het elektrisch ongeval"],
      end: "Een deelnameattest, dat de werkgever bij zijn dossier voegt." },
    en: { name: "BA4", parts: ["The dangers", "Belgian rules", "The installation", "Work procedures", "Protection", "Electrical accidents"],
      end: "A certificate of attendance, which the employer adds to their file." } },
  "vca-entreprise": { image: "vca-entreprise.png", page: "vca-entreprise.html",
    fr: { parts: ["Choisir le niveau", "Faire le point", "Établir un plan d'action", "Former les équipes", "Appliquer sur le terrain", "Préparer l'audit", "Garder le certificat"] },
    nl: { name: "Voorbereiding op de VCA*- of VCA**-certificering", parts: ["Het niveau kiezen", "De situatie bekijken", "Een actieplan opstellen", "De ploegen opleiden", "Toepassen op het terrein", "De audit voorbereiden", "Het certificaat behouden"] },
    en: { name: "Preparing for VCA* or VCA** certification", parts: ["Choosing the level", "Taking stock", "Drawing up an action plan", "Training the teams", "Putting it into practice", "Preparing the audit", "Keeping the certificate"] } }
};

/** Langue de l'e-mail : celle du site si elle est traduite, sinon le français. */
function mailLang_(code) { return CLIENT_TEXT.hasOwnProperty(code) ? code : "fr"; }
/** Texte de CLIENT_TEXT, avec ses valeurs. Les valeurs sont déjà échappées si le texte va dans du HTML. */
function t_(lang, key, values) {
  return CLIENT_TEXT[lang][key].replace(/\{(\w+)\}/g, function (all, k) { return values && values[k] !== undefined ? values[k] : all; });
}
/** « mercredi 30 décembre 2026 », « woensdag 30 december 2026 », « Wednesday 30 December 2026 ». */
function longDate_(day, lang) {
  var L = CLIENT_TEXT[lang], p = day.split("-"), d = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2]));
  return L.days[d.getUTCDay()] + " " + (+p[2]) + " " + L.months[+p[1] - 1] + " " + p[0];
}
/** « 30 décembre » (sans jour ni année). */
function dayMonth_(day, lang) { return longDate_(day, lang).split(" ").slice(1, 3).join(" "); }
/** Nom de la formation dans la langue de l'e-mail ; français : celui de la feuille. */
function trainingName_(id, lang, fallback) {
  var m = TRAINING_MAIL[id];
  return lang !== "fr" && m && m[lang].name || fallback;
}

/**
 * Cadre commun de tous les e-mails.
 * @param {string} title  titre (texte)
 * @param {string} inner  contenu (HTML déjà échappé)
 * @param {{ref: string, preview: string, lang: string, note: string}} [o]  référence en haut à droite ; aperçu affiché dans
 *   la liste des messages ; langue ; phrase ajoutée au pied de page
 */
function emailFrame_(title, inner, o) {
  o = o || {};
  var lang = mailLang_(o.lang), cell = "padding-left:26px;padding-right:26px;" + MAIL.font;
  var html = (o.preview ? '<div style="display:none;max-height:0;overflow:hidden;font-size:1px;line-height:1px;color:' + MAIL.back + '">' + esc_(o.preview) + "</div>" : "") +
    '<table role="presentation" lang="' + lang + '" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="' + MAIL.back + '" style="background:' + MAIL.back + '"><tr><td align="center" style="padding:20px 10px">' +
    '<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" bgcolor="#FFFFFF" style="width:100%;max-width:600px;background:#FFFFFF;border-radius:14px;overflow:hidden;text-align:left">' +
    '<tr><td style="padding-top:18px;padding-bottom:16px;' + cell + '"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>' +
      '<td valign="middle"><a href="' + esc_(CONFIG.SITE_URL) + '" style="text-decoration:none;color:' + MAIL.green + ";font-size:18px;font-weight:bold;" + MAIL.font + '">' +
        '<img src="' + esc_(CONFIG.LOGO_URL) + '" width="58" height="64" alt="Wisy Safety" border="0" style="display:block;border:0"></a></td>' +
      (o.ref ? '<td valign="middle" align="right" style="color:' + MAIL.grey + ";font-size:12px;line-height:18px;" + MAIL.font + '">' + t_(lang, "ref") + '<br><b style="color:' + MAIL.ink + ';font-size:14px">' + esc_(o.ref) + "</b></td>" : "") +
    "</tr></table></td></tr>" +
    '<tr><td bgcolor="' + MAIL.green + '" style="background:' + MAIL.green + ";color:#FFFFFF;font-size:23px;line-height:30px;font-weight:bold;padding-top:20px;padding-bottom:20px;" + cell + '">' + esc_(title) + "</td></tr>" +
    '<tr><td style="padding-top:12px;padding-bottom:12px;color:' + MAIL.ink + ";font-size:15px;line-height:23px;" + cell + '">' + inner + "</td></tr>" +
    '<tr><td bgcolor="' + MAIL.soft + '" style="background:' + MAIL.soft + ";border-top:1px solid " + MAIL.line + ";color:" + MAIL.grey + ";font-size:12px;line-height:19px;padding-top:16px;padding-bottom:18px;" + cell + '">' +
      '<b style="color:' + MAIL.ink + '">' + esc_(CONFIG.COMPANY) + "</b><br>" + esc_(CONFIG.ADDRESS) + "<br>" + phoneLink_(CONFIG.PHONE) +
      " &nbsp;·&nbsp; " + link_("mailto:" + CONFIG.NOTIFY_EMAIL, CONFIG.NOTIFY_EMAIL) + " &nbsp;·&nbsp; " + link_(CONFIG.SITE_URL, "wisysafety.be") +
      "<br>" + t_(lang, "company", { n: esc_(CONFIG.COMPANY_NUMBER) }) + (o.note ? "<br><br>" + esc_(o.note) : "") + "</td></tr>" +
    "</table></td></tr></table>";
  /* « e-mail » n'est jamais coupé en fin de ligne (« e- » puis « mail » sur un téléphone). */
  return html.replace(/([ >])(e-mail)(?=[ .:,)<])/g, '$1<span style="white-space:nowrap">$2</span>');
}

function link_(href, text) { return '<a href="' + esc_(href) + '" style="color:' + MAIL.green + ';text-decoration:underline">' + esc_(text) + "</a>"; }
function phoneLink_(phone) { return '<span style="white-space:nowrap">' + link_("tel:" + String(phone).replace(/[^0-9+]/g, ""), phone) + "</span>"; }
function mapsLink_(place, text) { return link_("https://www.google.com/maps/dir/?api=1&destination=" + encodeURIComponent(place), text); }
/** Page du site, dans la langue de l'e-mail (js/i18n.js lit « ?lang= »). */
function sitePage_(page, lang) { return CONFIG.SITE_URL + page + (lang === "fr" ? "" : "?lang=" + lang); }
function people_(n, lang) { return t_(lang || "fr", n > 1 ? "people" : "person", { n: n }); }
/** « 09:00–17:00 » ou « horaire à confirmer ». */
function hours_(s, lang) { return s.start ? s.start + (s.end ? "–" + s.end : "") : t_(lang || "fr", "noHoursShort"); }
/** « De 09:00 à 17:00 », « À partir de 09:00 » ou « Horaire à confirmer ». */
function hoursText_(s, lang) { return !s.start ? t_(lang, "noHours") : t_(lang, s.end ? "from" : "start", { a: s.start, b: s.end }); }

/** Bouton (une cellule de tableau). */
function button_(href, text, solid) {
  return '<td bgcolor="' + (solid ? MAIL.green : "#FFFFFF") + '" style="border:1px solid ' + MAIL.green + ';border-radius:8px"><a href="' + esc_(href) + '" style="display:inline-block;padding:10px 20px;font-size:14px;line-height:20px;font-weight:bold;text-decoration:none;color:' +
    (solid ? "#FFFFFF" : MAIL.green) + ";" + MAIL.font + '">' + esc_(text) + "</a></td>";
}

/** Lignes « libellé / valeur ». `rows` : [[libellé, valeur HTML déjà échappée], …] ; une valeur vide n'est pas affichée. */
function detailRows_(rows) {
  var td = "padding:9px 0;border-bottom:1px solid " + MAIL.line + ";font-size:14px;line-height:21px;" + MAIL.font;
  return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:6px 0 14px">' + rows.filter(function (r) { return r[1]; }).map(function (r) {
    return '<tr><td width="118" valign="top" style="color:' + MAIL.grey + ";" + td + '">' + esc_(r[0]) + '</td><td valign="top" style="color:' + MAIL.ink + ";word-break:break-word;overflow-wrap:anywhere;" + td + '">' + r[1] + "</td></tr>";
  }).join("") + "</table>";
}

/**
 * Une formation réservée, présentée comme un billet : le dessin de la formation (client), la date à gauche, l'essentiel à droite.
 * @param {{training: string, name: string, session: ?Object, when: string, seats: number, status: string, left: string}} it
 *   session = null : date à convenir ; `when` : date en texte si la session n'existe plus ; `left` : places restantes (équipe)
 * @param {string} lang
 * @param {boolean} art  true = avec le dessin de la formation
 */
function sessionCard_(it, lang, art) {
  var s = it.session, date = "", lines = [], image = art && TRAINING_MAIL[it.training] ? TRAINING_MAIL[it.training].image : "";
  if (s) {
    var words = longDate_(s.date, lang).split(" "), p = s.date.split("-");      // « mercredi 30 décembre 2026 »
    date = words[0] + '<br><b style="font-size:34px;line-height:38px">' + (+p[2]) + "</b><br>" + words[2] + "<br>" + words[3];
    /* Un seul jour : la date est déjà à gauche. Plusieurs jours : toutes les dates sont écrites. */
    lines.push(isMultiDay_(s) ? esc_(longWhen_(s, lang)) + ", " + esc_(hours_(s, lang)) : esc_(hoursText_(s, lang)));
    var place = s.location || CONFIG.ADDRESS;
    lines.push(esc_(place) + " (" + mapsLink_(place, t_(lang, "route")) + ")");
  } else {
    lines.push(it.when ? esc_(it.when) : t_(lang, "noDate"));
  }
  lines.push(people_(it.seats, lang));
  if (s && it.status === "pending") lines.push("<i>" + t_(lang, "waiting") + "</i>");
  if (it.left) lines.push('<span style="color:' + MAIL.grey + '">' + esc_(it.left) + "</span>");
  var top = image ? "0" : "12px";
  return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:14px 0;border:1px solid ' + MAIL.line + ';border-radius:12px;border-collapse:separate;overflow:hidden">' +
    (image ? '<tr><td colspan="2" bgcolor="' + MAIL.art + '" style="background:' + MAIL.art + ';border-radius:12px 12px 0 0;line-height:0;font-size:0"><img src="' + esc_(CONFIG.SITE_URL + "assets/images/emails/" + image) +
      '" width="546" alt="" border="0" style="display:block;width:100%;max-width:546px;height:auto;border:0;border-radius:12px 12px 0 0"></td></tr>' : "") + "<tr>" +
    (date ? '<td width="96" align="center" valign="middle" bgcolor="' + MAIL.soft + '" style="width:96px;background:' + MAIL.soft + ";color:" + MAIL.green + ";padding:14px 6px;border-right:2px dashed " + MAIL.line + ";border-radius:" + top + ' 0 0 12px;font-size:12px;line-height:17px;' + MAIL.font + '">' + date + "</td>" : "") +
    '<td' + (date ? "" : ' colspan="2"') + ' valign="middle" style="padding:14px 18px;color:' + MAIL.ink + ";font-size:14px;line-height:21px;" + MAIL.font + '"><b style="font-size:18px;line-height:26px">' + esc_(it.name) + "</b><br>" + lines.join("<br>") + "</td></tr></table>";
}

/** « VCA Base, 30/12/2026 » (une formation) ou « 2 formations » : pour l'objet des e-mails. */
function itemsTitle_(items, lang) {
  lang = lang || "fr";
  if (items.length > 1) return t_(lang, "courses", { n: items.length });
  var it = items[0], s = it.session;
  var when = !s ? it.when : isMultiDay_(s) ? t_(lang, "period", { a: frDate_(s.date), b: frDate_(s.lastDate) }) : frDate_(s.date);
  return it.name + (when ? ", " + when : "");
}

/** Facturation dans l'avis à l'équipe : seulement si le client en a donné une (facultative depuis la 1.2.1). */
function billingHtml_(b) {
  var who = [b.company, b.vat ? "TVA " + b.vat : ""].filter(Boolean).join(", ");
  var where = [b.address, [b.zip, b.city].join(" ").trim(), b.address || b.zip || b.city ? b.country : ""].filter(Boolean).join(", ");
  return who || where ? esc_(who || "Particulier") + (where ? "<br>" + esc_(where) : "") : "";
}

/** Titre d'une partie de l'e-mail. */
function heading_(text) { return '<p style="margin:26px 0 4px;font-size:17px;line-height:24px;color:' + MAIL.green + '"><b>' + esc_(text) + "</b></p>"; }

/** Déroulement : le moment à gauche, ce qui se passe à droite. `rows` : [[moment, [phrases HTML déjà échappées]], …]. */
function planHtml_(rows) {
  return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 6px">' + rows.filter(function (r) { return r[1].length; }).map(function (r) {
    return '<tr><td width="96" valign="top" style="width:96px;padding:8px 12px 8px 0;border-right:3px solid ' + MAIL.line + ";color:" + MAIL.grey + ";font-size:13px;line-height:21px;" + MAIL.font + '"><b>' + esc_(r[0]) +
      '</b></td><td valign="top" style="padding:8px 0 8px 16px;color:' + MAIL.ink + ";font-size:14px;line-height:21px;" + MAIL.font + '">' + r[1].join('<div style="line-height:7px;font-size:7px">&nbsp;</div>') + "</td></tr>";
  }).join("") + "</table>";
}

/** Chiffres côte à côte (examen VCA) : [[« 40 », « questions »], …]. */
function figuresHtml_(list) {
  return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:10px 0 6px;border-collapse:separate;border-radius:10px" bgcolor="' + MAIL.soft + '"><tr>' + list.map(function (f, i) {
    return '<td width="' + Math.floor(100 / list.length) + '%" align="center" valign="top" bgcolor="' + MAIL.soft + '" style="background:' + MAIL.soft + ";padding:12px 4px;" + (i ? "border-left:1px solid " + MAIL.line + ";" : "") + "color:" + MAIL.grey + ";font-size:12px;line-height:17px;" + MAIL.font + '">' +
      '<b style="font-size:19px;line-height:26px;white-space:nowrap;color:' + MAIL.green + '">' + esc_(f[0]) + "</b><br>" + esc_(f[1]) + "</td>";
  }).join("") + "</tr></table>";
}

/** Programme sur deux colonnes, à lire de gauche à droite. */
function programmeHtml_(parts) {
  var rows = "", td = function (text) { return '<td width="50%" valign="top" style="padding:7px 10px 7px 0;border-bottom:1px solid ' + MAIL.line + ";color:" + MAIL.ink + ";font-size:14px;line-height:20px;" + MAIL.font + '">' + (text ? esc_(text) : "&nbsp;") + "</td>"; };
  for (var i = 0; i < parts.length; i += 2) rows += "<tr>" + td(parts[i]) + td(parts[i + 1]) + "</tr>";
  return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:4px 0 16px">' + rows + "</table>";
}

/** Le jour de la formation : paiement, et pièce d'identité si un examen VCA est prévu (formation-vca-base.html : « Que dois-je apporter ? »). */
function dayNotes_(items, lang) {
  var notes = ["<b>" + t_(lang, "pay") + "</b>"];
  if (items.some(function (it) { return TRAINING_MAIL[it.training] && TRAINING_MAIL[it.training].id; })) notes.push(t_(lang, "idCard"));
  return notes;
}
function dayLabel_(items, lang) { return items.length === 1 && items[0].session && !isMultiDay_(items[0].session) ? dayMonth_(items[0].session.date, lang) : t_(lang, "onDay"); }

/** Prénom repris seulement s'il ressemble à un prénom ("" sinon). */
function safeFirstName_(v) { return v && /^[^@:\/<>{}\[\]]{1,60}$/.test(v) && !/https?|www\./i.test(v) ? " " + esc_(v) : ""; }

/**
 * E-mail envoyé à la personne inscrite. Les noms des participants n'y sont PAS repris (le formulaire ne doit pas servir à
 * envoyer du texte libre à un tiers) ; le prénom ne l'est que s'il ressemble à un prénom.
 * @param {string} ref
 * @param {string} firstName  "" = « Bonjour, »
 * @param {Array<{training: string, name: string, session: ?Object, when: string, seats: number, status: string}>} items
 * @param {string} langCode  langue du site au moment de l'inscription
 * @returns {{subject: string, html: string, calendar: string}}  calendar : rendez-vous à joindre ("" = aucun)
 */
function clientEmail_(ref, firstName, items, langCode) {
  var lang = mailLang_(langCode), T = function (key, values) { return t_(lang, key, values); };
  items = items.map(function (it) { return { training: it.training, name: trainingName_(it.training, lang, it.name), session: it.session, when: it.when, seats: it.seats, status: it.status }; });
  var has = function (st) { return items.some(function (it) { return it.status === st; }); };
  var confirmed = has("confirmed"), seats = 0;
  items.forEach(function (it) { if (it.status === "confirmed") seats += it.seats; });
  var intro = !confirmed ? T(has("pending") ? "pending" : "request")
    : (seats > 1 ? T("seats", { n: seats }) : T("seat")) + " " + T("info") + (seats > 1 ? " " + T("forward") : "") + (has("request") ? " " + T("alsoRequest") : "");

  var calendar = calendarFile_(ref, items, lang);
  var ids = items.map(function (it) { return it.training; }).filter(function (id, i, all) { return TRAINING_MAIL[id] && all.indexOf(id) === i; });
  var one = ids.length === 1 ? TRAINING_MAIL[ids[0]] : null, own = one ? one[lang] : null;
  /* Ce que le client doit nous dire avant la formation (langue de l'examen, type de nacelle…). Plusieurs formations : précédé du nom. */
  var before = [];
  if (!confirmed) before.push(T(has("pending") ? "checking" : "dateSoon"));
  if (items.some(function (it) { return it.session && !it.session.start; })) before.push(T("hoursSoon"));
  if (calendar) before.push(T("calendar"));
  ids.forEach(function (id) {
    var m = TRAINING_MAIL[id][lang], known = TRAINING_MAIL[id].id && items.some(function (it) { return it.training === id && it.session && it.session.language; });   // langue déjà fixée par la session
    if (m.ask && !known) before.push((one ? "" : "<b>" + esc_(items.filter(function (it) { return it.training === id; })[0].name) + ".</b> ") + esc_(m.ask) + " " + T("reply"));
  });

  var title = T(confirmed ? "okTitle" : "askTitle");
  return {
    subject: T(confirmed ? "okSubject" : "askSubject") + itemsTitle_(items, lang) + " (" + ref + ")",
    calendar: calendar,
    html: emailFrame_(title,
      "<p>" + T("hello", { name: safeFirstName_(firstName) }) + "</p><p>" + intro + "</p>" +
      items.map(function (it) { return sessionCard_(it, lang, true); }).join("") +
      heading_(T("planTitle")) +
      planHtml_([
        [dayMonth_(fmt_(now_(), "yyyy-MM-dd"), lang), [T(confirmed ? "recorded" : "received")]],
        [T("before"), before],
        [dayLabel_(items, lang), dayNotes_(items, lang)],
        [T("after"), own && own.end ? [esc_(own.end)] : []]
      ]) +
      (own && own.exam ? heading_(T("examTitle")) + figuresHtml_(own.exam) : "") +
      (own ? heading_(T("programme")) + programmeHtml_(own.parts) +
        '<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 8px"><tr>' + button_(sitePage_(one.page, lang), T("courseLink"), true) + "</tr></table>" +
        (one.article ? '<p style="margin:12px 0;font-size:14px">' + link_(sitePage_(one.article, lang), T("articleLink")) + "</p>" : "") : "") +
      '<p style="margin-top:22px">' + T("question", { phone: phoneLink_(CONFIG.PHONE) }) + "</p>" +
      "<p>" + T(confirmed ? "welcome" : "soon") + "<br><b>" + T("team") + "</b></p>",
      { ref: ref, lang: lang, preview: itemsTitle_(items, lang) + ". " + T("pay"), note: T("notYou") })
  };
}

/** « 📣 Prévenir les inscrits » : l'horaire actuel de la feuille, avec le rendez-vous à jour. `r` : réservation (readBookings_). */
function scheduleEmail_(r, s) {
  var lang = mailLang_(r.lang), item = { training: s.training, name: trainingName_(s.training, lang, s.trainingName), session: s, when: "", seats: r.seats, status: r.status };
  var calendar = calendarFile_(r.ref, [item], lang);
  return {
    subject: t_(lang, "hoursTitle") + (lang === "fr" ? " : " : ": ") + item.name + ", " + frDate_(s.date) + ", " + hours_(s, lang) + " (" + r.ref + ")",
    calendar: calendar,
    html: emailFrame_(t_(lang, "hoursTitle"),
      "<p>" + t_(lang, "hello", { name: "" }) + "</p><p>" + t_(lang, "hoursIntro") + "</p>" + sessionCard_(item, lang, true) +
      planHtml_([[t_(lang, "before"), calendar ? [t_(lang, "calendar")] : []], [dayLabel_([item], lang), dayNotes_([item], lang)]]) +
      "<p>" + t_(lang, "hoursNo", { phone: phoneLink_(CONFIG.PHONE) }) + "</p>",
      { ref: r.ref, lang: lang, preview: item.name + ", " + longWhen_(s, lang) + ", " + hours_(s, lang) + "." })
  };
}

/* ---- Rendez-vous joint aux e-mails (fichier .ics, lu par Outlook, Google Agenda et l'agenda de l'iPhone).
   Horaire connu : aux heures de la session. Horaire vide : journée entière. L'identifiant ne change pas d'un e-mail à l'autre :
   l'agenda peut remplacer le premier rendez-vous par celui qui porte l'horaire. Aucun nom de participant. */
var CALENDAR_FILE = "formation-wisy-safety.ics";
function calendarFile_(ref, items, lang) {
  var out = [], stamp = Utilities.formatDate(now_(), "UTC", "yyyyMMdd'T'HHmmss'Z'"), seq = Math.floor(now_().getTime() / 60000) - 29000000;
  var text = function (v) { return String(v).replace(/\\/g, "\\\\").replace(/([,;])/g, "\\$1").replace(/\r?\n/g, "\\n"); };
  var utc = function (day, time) { return Utilities.formatDate(at_(day, time), "UTC", "yyyyMMdd'T'HHmmss'Z'"); };
  items.forEach(function (it) {
    var s = it.session;
    if (!s || it.status !== "confirmed") return;
    (isMultiDay_(s) ? s.days : [s.date]).forEach(function (day) {
      out.push("BEGIN:VEVENT", "UID:" + ref + "-" + s.id + "-" + day + "@wisysafety.be", "DTSTAMP:" + stamp, "SEQUENCE:" + seq);
      if (s.start && s.end) out.push("DTSTART:" + utc(day, s.start), "DTEND:" + utc(day, s.end));
      else out.push("DTSTART;VALUE=DATE:" + day.replace(/-/g, ""), "DTEND;VALUE=DATE:" + nextDay_(day).replace(/-/g, ""));
      out.push("SUMMARY:" + text(it.name + ", Wisy Safety"), "LOCATION:" + text(s.location || CONFIG.ADDRESS),
        "DESCRIPTION:" + text((s.end ? "" : hoursText_(s, lang) + ".\n") + t_(lang, "pay") + "\n" + t_(lang, "ref") + " " + ref + "\n" + CONFIG.PHONE), "END:VEVENT");
    });
  });
  if (!out.length) return "";
  /* Lignes de 75 octets au plus (norme iCalendar) : coupées à 50 caractères, la suite commence par une espace. */
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Wisy Safety//Inscriptions//FR", "CALSCALE:GREGORIAN", "METHOD:PUBLISH"].concat(out, "END:VCALENDAR")
    .map(function (l) { return l.replace(/(.{50})(?=.)/g, "$1\n "); }).join("\n");
}

/** Avis à l'équipe. `confirmation` : phrase sur l'e-mail envoyé au client (voir queueBookingEmails_). */
function teamEmail_(w, items, confirmation) {
  var c = w.order.customer, name = [c.firstName, c.lastName].join(" "), booked = items.some(function (it) { return it.session; });
  var seats = 0, names = [];
  items.forEach(function (it) { seats += it.seats; });
  w.order.items.forEach(function (it) { (it.participants || []).forEach(function (p) { names.push([p.firstName, p.lastName].join(" ").trim()); }); });
  names = names.filter(function (n, i) { return names.indexOf(n) === i; });
  return {
    subject: (booked ? "Nouvelle inscription : " : "Nouvelle demande : ") + name + ", " + itemsTitle_(items) + (seats > 1 ? ", " + people_(seats) : "") + " (" + w.ref + ")",
    html: emailFrame_(booked ? "Nouvelle inscription" : "Nouvelle demande d'inscription",
      '<p style="font-size:20px;line-height:28px;margin:14px 0 10px"><b>' + esc_(name) + "</b></p>" +
      '<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 6px"><tr>' + button_("tel:" + c.phone.replace(/[^0-9+]/g, ""), "Appeler", true) +
        '<td width="10">&nbsp;</td>' + button_("mailto:" + c.email, "Écrire", false) + "</tr></table>" +
      items.map(function (it) { return sessionCard_(it, "fr", false); }).join("") +
      detailRows_([
        ["Téléphone", phoneLink_(c.phone)],
        ["E-mail", link_("mailto:" + c.email, c.email)],
        ["Participants", esc_(names.join(", "))],
        ["Facturation", billingHtml_(w.order.billing)],
        ["Langue du site", w.order.lang === "fr" ? "" : esc_(langName_(w.order.lang) || w.order.lang)],
        ["Paiement", "<b>Sur place, le jour de la formation.</b>"],
        ["Confirmation", confirmation]
      ]),
      { ref: w.ref, preview: name + ", " + itemsTitle_(items) + ", " + people_(seats) + "." })
  };
}

function queueBookingEmails_(w) {
  if (!w) return;
  var c = w.order.customer;
  var items = w.order.items.map(function (it, i) {
    return { training: it.training, name: it.trainingName, session: it.sessionId ? w.sessions.byId[it.sessionId] : null, when: "", seats: it.quantity, status: w.items[i].status };
  });
  var lang = mailLang_(w.order.lang), client = clientEmail_(w.ref, c.firstName, items, lang);
  var line = queue_("Confirmation client", c.email, client.subject, client.html, w.ref, "", client.calendar);
  if (!CONFIG.NOTIFY_EMAIL) return;
  /* La confirmation du client part d'abord : l'avis à l'équipe dit ainsi si elle a VRAIMENT été envoyée. */
  var sent = false;
  try {
    processOutbox_(4);
    var ob = table_(TAB.OUTBOX);
    sent = !!(line && ob && clean_(get_(ob, ob.values[line - 1] || [], "status")) === Q_SENT);
  } catch (err) {
    log_("E-mail", w.ref, "Erreur", "Envoi différé : " + String(err && err.message || err).slice(0, 300));
  }
  items.forEach(function (it) {
    if (!it.session) return;
    var left = Math.max(0, it.session.capacity - (w.taken[it.session.id] || 0));
    it.left = left ? left + (left > 1 ? " places restantes" : " place restante") + " sur " + it.session.capacity : "Session complète (" + it.session.capacity + " places)";
  });
  var team = teamEmail_(w, items, sent ? "Envoyée à " + esc_(c.email) + (lang === "fr" ? "" : ", en " + langName_(lang).toLowerCase()) + "." : "Pas encore envoyée à " + esc_(c.email) + ". Un nouvel essai est automatique.");
  /* « Répondre » depuis la messagerie de l'équipe écrit directement au client. */
  queue_("Avis Wisy Safety", CONFIG.NOTIFY_EMAIL, team.subject, team.html, w.ref, c.email);
}

/** Envoie un e-mail : Microsoft 365 (boîte dédiée) si configuré, sinon Gmail (MailApp). Lève une erreur en cas d'échec.
    `replyTo` : adresse du bouton « Répondre » (défaut : CONFIG.NOTIFY_EMAIL) ; `calendar` : rendez-vous à joindre (facultatif). */
function sendEmail_(to, subject, html, replyTo, calendar) {
  /* La cellule garde des retours à la ligne simples ; la norme iCalendar demande CR LF. */
  var ics = /^BEGIN:VCALENDAR/.test(calendar || "") ? calendar.replace(/\r?\n/g, "\r\n") + "\r\n" : "";
  var reply = EMAIL_RE.test(String(replyTo || "")) ? String(replyTo) : CONFIG.NOTIFY_EMAIL;
  var ms = msConfig_();
  if (ms) {
    var res = graph_(ms, "post", "/users/" + encodeURIComponent(ms.mailbox) + "/sendMail", {
      message: {
        subject: subject, body: { contentType: "HTML", content: html },
        toRecipients: [{ emailAddress: { address: to } }],
        replyTo: reply ? [{ emailAddress: { address: reply } }] : [],
        attachments: ics ? [{ "@odata.type": "#microsoft.graph.fileAttachment", name: CALENDAR_FILE, contentType: "text/calendar", contentBytes: Utilities.base64Encode(ics, Utilities.Charset.UTF_8) }] : []
      },
      saveToSentItems: true
    });
    if (res.code !== 202 && res.code !== 200) throw new Error("Microsoft 365 a refusé l'envoi (" + res.code + ") " + graphError_(res));
    return;
  }
  if (MailApp.getRemainingDailyQuota() < 1) throw new Error("quota d'e-mails Google du jour épuisé");
  var mail = { to: to, subject: subject, htmlBody: html, name: "Wisy Safety", replyTo: reply || undefined };
  if (ics) mail.attachments = [Utilities.newBlob(ics, "text/calendar", CALENDAR_FILE)];
  MailApp.sendEmail(mail);
}

/** Délai avant le prochain essai : 5 min, 15 min, 1 h, 3 h, 12 h, puis 24 h. */
function backoffMinutes_(tries) { return [5, 15, 60, 180, 720, 1440][Math.min(Math.max(tries - 1, 0), 5)]; }

/** Envoie les e-mails « À envoyer » dont l'heure est venue (au plus `limit`). */
function processOutbox_(limit) {
  var t = table_(TAB.OUTBOX);
  if (!t) return 0;
  var now = now_(), sent = 0;
  for (var r = 1; r < t.values.length && sent < (limit || 20); r++) {
    var row = t.values[r];
    if (clean_(get_(t, row, "status")) !== Q_TODO) continue;
    var next = get_(t, row, "next");
    if (isDate_(next) && next.getTime() > now.getTime()) continue;
    var line = r + 1, tries = (int_(get_(t, row, "tries")) || 0) + 1;
    try {
      sendEmail_(clean_(get_(t, row, "to")), String(get_(t, row, "subject")), String(get_(t, row, "body")), clean_(get_(t, row, "reply")), String(get_(t, row, "calendar") || ""));
      setCell_(t, line, "status", Q_SENT);
      setCell_(t, line, "tries", tries);
      setCell_(t, line, "error", "");
      sent++;
    } catch (err) {
      var msg = String(err && err.message || err).slice(0, 300);
      setCell_(t, line, "tries", tries);
      setCell_(t, line, "error", asText_(msg));
      if (tries >= CONFIG.MAX_SEND_TRIES) {
        setCell_(t, line, "status", Q_FAILED);
        log_("E-mail", clean_(get_(t, row, "ref")), "Erreur", "Abandon après " + tries + " essais vers " + clean_(get_(t, row, "to")) + " : " + msg);
      } else {
        setCell_(t, line, "next", new Date(now.getTime() + backoffMinutes_(tries) * 60000));
      }
    }
  }
  return sent;
}

/* ======================================================================= Microsoft 365 / Outlook (Microsoft Graph) */

var GRAPH = "https://graph.microsoft.com/v1.0";
/* Propriété invisible posée sur chaque événement créé : retrouve l'événement d'une session même si son ID est perdu
   (aucun doublon). */
var PROP_ID = "String {6f0f2e8c-3b7a-4d2e-9c51-8a4f1d2b7e90} Name WisySessionId";

/** Identifiants Microsoft (propriétés du script) ou null si Outlook n'est pas configuré. */
function msConfig_() {
  var p = PropertiesService.getScriptProperties();
  var c = { tenant: p.getProperty("MS_TENANT_ID"), client: p.getProperty("MS_CLIENT_ID"), secret: p.getProperty("MS_CLIENT_SECRET"), mailbox: p.getProperty("MS_MAILBOX") };
  return c.tenant && c.client && c.secret && c.mailbox ? c : null;
}

function graphError_(res) {
  var e = res && res.json && res.json.error;
  return e ? clean_((e.code || "") + " " + (e.message || e.error_description || ""), 240) : "";
}

function graphToken_(ms) {
  var cache = CacheService.getScriptCache(), key = "ms:token:" + ms.client;
  var hit = cache.get(key);
  if (hit) return hit;
  var res = UrlFetchApp.fetch("https://login.microsoftonline.com/" + encodeURIComponent(ms.tenant) + "/oauth2/v2.0/token", {
    method: "post", muteHttpExceptions: true,
    payload: { client_id: ms.client, client_secret: ms.secret, scope: "https://graph.microsoft.com/.default", grant_type: "client_credentials" }
  });
  var json = null;
  try { json = JSON.parse(res.getContentText()); } catch (e) { json = null; }
  if (res.getResponseCode() !== 200 || !json || !json.access_token) {
    throw new Error("connexion Microsoft refusée (" + res.getResponseCode() + ") " + clean_(json && (json.error_description || json.error) || "", 240));
  }
  cache.put(key, json.access_token, Math.max(60, Math.min(3300, (Number(json.expires_in) || 3600) - 300)));
  return json.access_token;
}

/** Appel Microsoft Graph → { code, json }. Les heures sont lues et écrites à l'heure de Bruxelles. */
function graph_(ms, method, path, body) {
  var opts = {
    method: method, muteHttpExceptions: true, contentType: "application/json",
    headers: { Authorization: "Bearer " + graphToken_(ms), Prefer: 'outlook.timezone="' + CONFIG.OUTLOOK_TIMEZONE + '"' }
  };
  if (body) opts.payload = JSON.stringify(body);
  var res = UrlFetchApp.fetch(GRAPH + path, opts);
  var text = res.getContentText(), json = null;
  try { json = text ? JSON.parse(text) : null; } catch (e) { json = null; }
  return { code: res.getResponseCode(), json: json };
}

function addHour_(time) { var h = +time.slice(0, 2) + 1; return h > 23 ? "23:59" : pad_(h) + time.slice(2); }

/** Dates de l'événement Outlook d'une session : "AAAA-MM-JJTHH:MM|AAAA-MM-JJTHH:MM". */
/* Formation sur plusieurs jours : UN événement Outlook du 1er au dernier jour (les jours exacts sont dans la feuille). */
function eventDates_(s) {
  var last = s.lastDate || s.date;
  if (!s.start) return s.date + "T00:00|" + nextDay_(last) + "T00:00";
  return s.date + "T" + s.start + "|" + last + "T" + (s.end || addHour_(s.start));
}

function eventPayload_(s, taken, withDates) {
  var booked = taken[s.id] || 0;
  var cancelled = s.status === "cancelled";
  var d = eventDates_(s).split("|");
  var body = "<p><b>" + esc_(s.trainingName) + "</b></p><p>Places réservées : " + booked + " / " + s.capacity +
    "<br>Statut sur le site : " + (cancelled ? "annulée" : s.published ? (s.status === "closed" ? "inscriptions fermées" : "publiée") : "non publiée") +
    "<br>Session : " + esc_(s.id) + "</p><p>Créé et mis à jour automatiquement par la feuille « " + esc_(CONFIG.FILE_NAME) + " ». " +
    "Les inscriptions et les places se gèrent dans la feuille, pas dans Outlook.</p>";
  var ev = {
    subject: (cancelled ? "ANNULÉE — " : "") + s.trainingName + " — " + booked + "/" + s.capacity + " inscrits",
    body: { contentType: "HTML", content: body },
    categories: [CONFIG.OUTLOOK_CATEGORY],
    showAs: cancelled ? "free" : "busy",
    isReminderOn: false,
    location: { displayName: s.location || "" }
  };
  if (withDates) {
    ev.isAllDay = !s.start;
    ev.start = { dateTime: d[0] + ":00", timeZone: CONFIG.OUTLOOK_TIMEZONE };
    ev.end = { dateTime: d[1] + ":00", timeZone: CONFIG.OUTLOOK_TIMEZONE };
  }
  return ev;
}

/** Empreinte de ce qui doit figurer dans Outlook (un changement ⇒ mise à jour). */
function eventKey_(s, taken) {
  return [eventDates_(s), s.trainingName, s.capacity, taken[s.id] || 0, s.status, s.published ? 1 : 0, s.location].join("~");
}

function sentOf_(s) { try { var o = JSON.parse(s.outlookSent || "{}"); return o && typeof o === "object" ? o : {}; } catch (e) { return {}; } }

/** Onglet « Écarts Outlook », créé au premier écart (sans Outlook, il n'existe pas). */
function gapsTab_() {
  var gt = setupTab_(SpreadsheetApp.getActiveSpreadsheet(), TAB.GAPS);
  gt.sheet.getRange(2, gt.col.decision + 1, Math.max(1, gt.sheet.getMaxRows() - 1), 1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList([G_TODO, G_APPLY, G_IGNORE], true).setAllowInvalid(true).build());
  return gt;
}

function openGap_(gaps, sessionId, kind) {
  if (!gaps) return null;
  for (var r = 1; r < gaps.values.length; r++) {
    var row = gaps.values[r];
    if (clean_(get_(gaps, row, "session")) === sessionId && clean_(get_(gaps, row, "kind")) === kind && !get_(gaps, row, "done")) return r + 1;
  }
  return null;
}

/**
 * Synchronise le calendrier Outlook dédié avec l'onglet Sessions (la feuille fait référence).
 *  - crée / met à jour l'événement de chaque session publiée (ou annulée après publication) ;
 *  - un événement DÉPLACÉ ou SUPPRIMÉ directement dans Outlook n'écrase jamais la feuille : il est signalé dans
 *    « Écarts Outlook » (Appliquer / Ignorer) — les réservations ne sont jamais touchées ;
 *  - un échec est réessayé plus tard (5 min, 15 min, 1 h…) et noté dans la colonne « Outlook » de la session.
 */
function syncOutlook_() {
  var ms = msConfig_();
  if (!ms) return { configured: false, done: 0, errors: 0 };
  var now = now_();
  var formations = readFormations_(), sessions = readSessions_(formations), bookings = readBookings_();
  var taken = taken_(bookings.rows, now), t = sessions.t, gaps = table_(TAB.GAPS);
  var done = 0, errors = 0, mb = "/users/" + encodeURIComponent(ms.mailbox);
  var candidates = sessions.list.filter(function (s) {
    return s.valid && (s.published || s.outlookId) && endOf_(s).getTime() > now.getTime() - 86400000;
  }).slice(0, CONFIG.MAX_OUTLOOK_PER_RUN);
  candidates.forEach(function (s) {
    if (s.syncNext && s.syncNext.getTime() > now.getTime()) return;
    var sent = sentOf_(s), key = eventKey_(s, taken);
    try {
      var datesLocked = false;
      if (s.outlookId) {
        var cur = graph_(ms, "get", mb + "/events/" + encodeURIComponent(s.outlookId) + "?$select=start,end,isAllDay,subject");
        if (cur.code === 404) {
          if (!openGap_(gaps, s.id, "Supprimé dans Outlook")) {
            gaps = gaps || gapsTab_();
            appendRows_(gaps, [rowFor_(gaps, { detected: now, session: s.id, training: s.trainingName, kind: "Supprimé dans Outlook", sheet: whenText_(s), outlook: "(supprimé)", decision: G_TODO })]);
            log_("Outlook", s.id, "Écart", "Événement supprimé dans Outlook : à décider (onglet Écarts Outlook).");
          }
          setCell_(t, s.line, "outlook", "⚠ Supprimé dans Outlook — voir Écarts");
          return;
        }
        if (cur.code !== 200) throw new Error("lecture refusée (" + cur.code + ") " + graphError_(cur));
        var remote = String(cur.json.start.dateTime).slice(0, 16) + "|" + String(cur.json.end.dateTime).slice(0, 16);
        if (sent.dates && remote !== sent.dates) {
          datesLocked = true;
          var p = remote.split("|");
          var outlookText = frDate_(p[0].slice(0, 10)) + (cur.json.isAllDay ? " (journée)" : " · " + p[0].slice(11) + "–" + p[1].slice(11));
          if (!openGap_(gaps, s.id, "Déplacé dans Outlook")) {
            gaps = gaps || gapsTab_();
            appendRows_(gaps, [rowFor_(gaps, { detected: now, session: s.id, training: s.trainingName, kind: "Déplacé dans Outlook", sheet: whenText_(s), outlook: asText_(outlookText), decision: G_TODO })]);
            log_("Outlook", s.id, "Écart", "Horaire modifié dans Outlook (" + outlookText + ") : à décider (onglet Écarts Outlook).");
          }
        }
      }
      if (key === sent.key && !datesLocked) return;
      if (datesLocked && key === sent.keyNoDates) { setCell_(t, s.line, "outlook", "⚠ Modifié dans Outlook — voir Écarts"); return; }
      var id = s.outlookId;
      if (!id) {
        /* Avant de créer : un événement portant déjà l'identifiant de cette session ? (reprise après un échec) */
        var filter = "singleValueExtendedProperties/Any(ep: ep/id eq '" + PROP_ID + "' and ep/value eq '" + s.id + "')";
        var found = graph_(ms, "get", mb + "/events?$select=id&$filter=" + encodeURIComponent(filter));
        if (found.code === 200 && found.json && found.json.value && found.json.value.length) id = found.json.value[0].id;
      }
      if (!id) {
        var ev = eventPayload_(s, taken, true);
        ev.transactionId = "wisy-" + s.id + "-" + s.generation;   // un nouvel essai ne crée pas un second événement
        ev.singleValueExtendedProperties = [{ id: PROP_ID, value: s.id }];
        var created = graph_(ms, "post", mb + "/events", ev);
        if (created.code !== 201 && created.code !== 200) throw new Error("création refusée (" + created.code + ") " + graphError_(created));
        id = created.json.id;
      } else {
        var upd = graph_(ms, "patch", mb + "/events/" + encodeURIComponent(id), eventPayload_(s, taken, !datesLocked));
        if (upd.code !== 200) throw new Error("mise à jour refusée (" + upd.code + ") " + graphError_(upd));
      }
      var record = { key: datesLocked ? sent.key : key, keyNoDates: key, dates: datesLocked ? sent.dates : eventDates_(s) };
      setCell_(t, s.line, "outlook_id", id);
      setCell_(t, s.line, "outlook_sent", JSON.stringify(record));
      setCell_(t, s.line, "sync_tries", 0);
      setCell_(t, s.line, "sync_next", "");
      setCell_(t, s.line, "outlook", datesLocked ? "⚠ Modifié dans Outlook — voir Écarts" : "✓ Synchronisée le " + fmt_(now, "dd/MM HH:mm"));
      done++;
    } catch (err) {
      errors++;
      var tries = s.syncTries + 1, msg = String(err && err.message || err).slice(0, 300);
      setCell_(t, s.line, "sync_tries", tries);
      setCell_(t, s.line, "sync_next", new Date(now.getTime() + backoffMinutes_(tries) * 60000));
      setCell_(t, s.line, "outlook", "⚠ Erreur (essai " + tries + ") : " + msg.slice(0, 120));
      log_("Outlook", s.id, "Erreur", msg);
    }
  });
  return { configured: true, done: done, errors: errors };
}

/* ======================================================================= tâche automatique */

/** Toutes les 10 minutes : e-mails en attente, réservations expirées, compteurs, Outlook. */
function tick() {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) return;
  try {
    var now = now_(), b = readBookings_();
    if (b.t) {
      b.rows.forEach(function (r) {
        if (r.status === "pending" && r.expires && r.expires.getTime() <= now.getTime()) {
          setCell_(b.t, r.line, "status", B_EXPIRED);
          log_("Réservation", r.ref, "Info", "Réservation en attente expirée : places libérées.");
        }
      });
    }
    refreshAll_();
    fillPeopleDates_();
    splitNames_();
    SpreadsheetApp.flush();
  } finally {
    lock.releaseLock();
  }
  clearCache_();
  processOutbox_(20);
  syncOutlook_();
  try { purgeOldRequests_(); } catch (err) { log_("Demande", "", "Erreur", "Anonymisation : " + String(err && err.message || err).slice(0, 200)); }
  try { refreshHome_(); } catch (err) { log_("Accueil", "", "Erreur", String(err && err.message || err).slice(0, 200)); }
}

/* ======================================================================= menu « Wisy Safety » */

function onOpen() {
  var ui = SpreadsheetApp.getUi(), outlook = false;
  try { outlook = !!msConfig_(); } catch (e) { /* réglages illisibles : menu sans Outlook */ }
  var tools = ui.createMenu("⚙ Réglages et outils")
    .addItem("🔄 Renvoyer maintenant les e-mails non partis", "synchroniserMaintenant")
    .addItem("✉ Envoyer un e-mail de test à l'équipe", "envoyerUnEmailDeTest")
    .addItem("🌐 Voir ce que le site affiche", "voirLeSite")
    .addItem("🔎 Vérifier la cohérence", "verifierLaCoherence")
    .addItem("🔁 Regrouper le CP3 en cycles de 7 jours…", "regrouperLesCycles")
    .addSeparator()
    .addItem("Configurer Microsoft 365 (Outlook)…", "configurerMicrosoft");
  if (outlook) tools.addItem("Tester la connexion Outlook", "testerOutlook").addItem("↔ Traiter les écarts Outlook décidés", "traiterLesEcarts");
  tools.addSeparator().addItem("🛠 Installer / réparer la feuille", "installer");
  ui.createMenu("Wisy Safety")
    .addItem("🧹 Ranger la feuille…", "rangerLaFeuille")
    .addSeparator()
    .addItem("➕ Nouvelle session", "nouvelleSession")
    .addItem("📅 Ouvrir les sessions du planning…", "ouvrirLePlanning")
    .addItem("📋 Liste des participants (session sélectionnée)", "listeDesParticipants")
    .addItem("📣 Prévenir les inscrits d'un changement d'horaire…", "prevenirLesInscrits")
    .addItem("🔒 Fermer les inscriptions (session sélectionnée)", "fermerLesInscriptions")
    .addItem("🔓 Rouvrir les inscriptions (session sélectionnée)", "rouvrirLesInscriptions")
    .addItem("⛔ Annuler la session sélectionnée…", "annulerLaSession")
    .addItem("👁 Afficher aussi les sessions passées et annulées", "afficherToutesLesSessions")
    .addSeparator()
    .addItem("✔ Confirmer la réservation sélectionnée", "confirmerLaReservation")
    .addItem("✖ Annuler la réservation sélectionnée…", "annulerLaReservation")
    .addSeparator()
    .addSubMenu(tools)
    .addToUi();
  /* À l'ouverture : chiffres à jour, sessions passées ou annulées masquées (feuille rangée seulement). */
  try { if (refreshHome_()) hideOldSessions_(); } catch (e) { /* la page d'accueil sera renouvelée par la tâche automatique */ }
  try { splitNames_(); } catch (e) { /* repris par la tâche automatique */ }
}

/** Modification à la main : identifiants complétés, compteurs recalculés, liste publique renouvelée. */
function onEdit(e) {
  try {
    var sheet = e && e.range ? e.range.getSheet() : null;
    if (!sheet) return;
    var name = sheet.getName();
    if (name !== TAB.SESSIONS && name !== TAB.BOOKINGS && name !== TAB.FORMATIONS) return;
    if (name === TAB.SESSIONS) completeSessionIds_();
    refreshAll_();
    clearCache_();
  } catch (err) { /* une modification ne doit jamais être bloquée */ }
}

/** Donne un identifiant (date-formation) aux sessions qui n'en ont pas encore. */
function completeSessionIds_() {
  var formations = readFormations_(), sessions = readSessions_(formations), t = sessions.t;
  if (!t) return;
  var used = {};
  sessions.list.forEach(function (s) { if (s.id) used[s.id] = true; });
  sessions.list.forEach(function (s) {
    if (s.id || !s.training || !s.date) return;
    var base = s.date + "-" + s.training, id = base, n = 2;
    while (used[id]) id = base + "-" + n++;
    used[id] = true;
    setCell_(t, s.line, "id", id);
    if (!s.statusRaw) setCell_(t, s.line, "status", S_OPEN);
  });
}

function ui_() { return SpreadsheetApp.getUi(); }

/** Session de la ligne sélectionnée dans l'onglet Sessions (ou null, avec un message). */
function selectedSession_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), sheet = ss.getActiveSheet();
  if (sheet.getName() !== TAB.SESSIONS) { ui_().alert("Cliquez d'abord sur la ligne de la session, dans l'onglet « " + TAB.SESSIONS + " »."); return null; }
  var line = sheet.getActiveRange().getRow();
  var formations = readFormations_(), sessions = readSessions_(formations);
  var s = sessions.list.filter(function (x) { return x.line === line; })[0];
  if (!s || !s.id) { ui_().alert("Cette ligne n'est pas une session complète (formation, date et places)."); return null; }
  return { s: s, sessions: sessions, formations: formations };
}

function nouvelleSession() {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), t = table_(TAB.SESSIONS);
  if (!t) { installer(); t = table_(TAB.SESSIONS); }
  var line = firstFreeLine_(t);
  if (line > t.sheet.getMaxRows()) t.sheet.insertRowsAfter(t.sheet.getMaxRows(), 50);
  setCell_(t, line, "status", S_OPEN);
  setCell_(t, line, "published", false);
  ss.setActiveSheet(t.sheet);
  t.sheet.getRange(line, (t.col.training || 0) + 1).activate();
  ss.toast("Choisissez la formation, puis la date, les heures et le nombre de places. Cochez « Publiée sur le site » quand tout est prêt.", "Nouvelle session", 12);
}

/* ----------------------------------------------------------------------- planning des sessions */

/** Jour de la semaine d'une date AAAA-MM-JJ (0 = dimanche … 6 = samedi), sans dépendre du fuseau horaire. */
function weekday_(day) { var p = day.split("-"); return new Date(Date.UTC(+p[0], +p[1] - 1, +p[2], 12)).getUTCDay(); }

/** Sessions prévues par le planning entre deux dates incluses : [{ date, training }] (ordre chronologique). */
function planDates_(from, to, week) {
  var out = [], day = from, guard = 0;
  while (day <= to && guard++ < 800) {
    (week[weekday_(day)] || []).forEach(function (training) { out.push({ date: day, training: training }); });
    day = nextDay_(day);
  }
  return out;
}

/** JJ/MM/AAAA → AAAA-MM-JJ (ou null si la date n'existe pas). */
function parseFrDay_(text) {
  var m = /^\s*(\d{1,2})\/(\d{1,2})\/(\d{4})\s*$/.exec(String(text || ""));
  if (!m) return null;
  var day = m[3] + "-" + pad_(+m[2]) + "-" + pad_(+m[1]);
  var d = new Date(Date.UTC(+m[3], +m[2] - 1, +m[1]));
  return d.getUTCFullYear() === +m[3] && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[1] ? day : null;
}

/** Formations et services du site absents de l'onglet « Formations » : ajoutés (les lignes existantes sont gardées). Le tarif et
    la page (information) sont remis à jour. « Réservable en ligne » n'est jamais modifiée sur une ligne existante. Renvoie le
    nombre de lignes ajoutées. */
function ensureFormations_() {
  var ft = table_(TAB.FORMATIONS), known = {};
  for (var r = 1; r < ft.values.length; r++) {
    var id = clean_(get_(ft, ft.values[r], "id")).toLowerCase();
    if (!id) continue;
    known[id] = true;
    var f = FORMATIONS.filter(function (x) { return x[0] === id; })[0];
    if (!f) continue;
    if (ft.col.price !== undefined && get_(ft, ft.values[r], "price") !== f[3]) setCell_(ft, r + 1, "price", f[3]);
    if (ft.col.page !== undefined && get_(ft, ft.values[r], "page") !== CONFIG.SITE_URL + f[5]) setCell_(ft, r + 1, "page", CONFIG.SITE_URL + f[5]);
    /* Durée (information) : complétée seulement si la case est vide — une durée saisie à la main n'est jamais écrasée. */
    if (f[4] && ft.col.duration !== undefined && String(get_(ft, ft.values[r], "duration")).trim() === "") setCell_(ft, r + 1, "duration", f[4]);
  }
  var missing = FORMATIONS.filter(function (f) { return !known[f[0]]; });
  var first = writeRowsAtFree_(ft, missing.map(function (f) {
    return rowFor_(ft, { id: f[0], name: f[1], kind: f[2], price: f[3], duration: f[4], page: CONFIG.SITE_URL + f[5], bookable: f[6] });
  }));
  /* Cases à cocher : seulement sur les lignes ajoutées, valeurs réécrites ensuite (les cases existantes ne sont jamais touchées). */
  if (missing.length && ft.col.bookable !== undefined) {
    ft.sheet.getRange(first, ft.col.bookable + 1, missing.length, 1).insertCheckboxes().setValues(missing.map(function (f) { return [f[6]]; }));
  }
  if (missing.length && ft.col.id !== undefined) ft.sheet.getRange(first, ft.col.id + 1, missing.length, 1).setFontColor("#5E6D6A");
  return missing.length;
}

/** Liste déroulante « Formation » de l'onglet Sessions = formations réservables de l'onglet « Formations ». */
function trainingValidation_() {
  var st = table_(TAB.SESSIONS), rows = Math.max(1, st.sheet.getMaxRows() - 1);
  if (st.col.training === undefined) return;
  var names = readFormations_().list.filter(function (f) { return f.bookable; }).map(function (f) { return f.name; });
  st.sheet.getRange(2, st.col.training + 1, rows, 1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(names, true)
    .setAllowInvalid(false).setHelpText("Choisissez une formation de l'onglet « Formations ».").build());
}

/**
 * Crée les sessions du planning entre `from` et `to` (AAAA-MM-JJ, inclus) : publiées, ouvertes, `capacity` places,
 * sans horaire. Jamais de doublon (formation + date déjà présente, même annulée) ni de date passée.
 * Renvoie { created, existing, past, unknown, byTraining, first, last }.
 */
function openPlanning_(from, to, capacity) {
  ensureFormations_();
  trainingValidation_();
  ensureDaysColumn_();
  var formations = readFormations_(), sessions = readSessions_(formations), t = sessions.t;
  var today = fmt_(now_(), "yyyy-MM-dd"), have = {}, used = {}, slot = {};
  sessions.list.forEach(function (s) {
    if (s.id) used[s.id] = true;
    if (s.training && s.date) {
      var k = s.training + "|" + s.date;
      have[k] = true;
      if (!slot[k] || slot[k].status === "cancelled") slot[k] = s;
    }
  });
  var res = { created: 0, existing: 0, past: 0, converted: 0, cycles: 0, unknown: [], byTraining: {}, first: null, last: null }, rows = [];
  function add(date, f, days) {
    var id = date + "-" + f.id, n = 2;
    while (used[id]) id = date + "-" + f.id + "-" + n++;
    used[id] = true;
    have[f.id + "|" + date] = true;
    rows.push(rowFor_(t, { id: id, training: f.name, date: at_(date, "12:00"), days: days ? daysText_(days) : "", start: "", end: "",
      capacity: capacity, status: S_OPEN, published: true }));
    res.created++;
    var label = days ? f.name + " (cycles de " + days.length + " jours)" : f.name;
    res.byTraining[label] = (res.byTraining[label] || 0) + 1;
    if (!res.first || date < res.first) res.first = date;
    if (!res.last || date > res.last) res.last = date;
  }
  planDates_(from, to, PLANNING.WEEK).forEach(function (p) {
    var f = formations.byId[p.training];
    if (!f) { if (res.unknown.indexOf(p.training) < 0) res.unknown.push(p.training); return; }
    if (p.date < today) { res.past++; return; }
    if (have[p.training + "|" + p.date]) { res.existing++; return; }
    add(p.date, f, null);
  });
  /* Cycles (formations sur plusieurs jours) dont le 1er jour tombe dans la période. */
  (PLANNING.CYCLES || []).forEach(function (c) {
    var first = c.days[0], f = formations.byId[c.training];
    if (first < from || first > to) return;
    if (!f) { if (res.unknown.indexOf(c.training) < 0) res.unknown.push(c.training); return; }
    if (first < today) { res.past++; return; }
    var s = slot[c.training + "|" + first];
    if (s) {
      /* Session d'UN jour déjà ouverte le 1er jour du cycle (ancien planning) : elle DEVIENT le cycle (même identifiant,
         mêmes réservations). Une session annulée ou déjà sur plusieurs jours est laissée telle quelle. */
      if (s.status !== "cancelled" && !isMultiDay_(s) && t.col.days !== undefined) {
        setCell_(t, s.line, "days", daysText_(c.days));
        res.converted++; res.cycles++;
      } else res.existing++;
      return;
    }
    add(first, f, c.days);
    res.cycles++;
  });
  writeRowsAtFree_(t, rows);
  if (rows.length || res.converted) {
    refreshAll_();
    clearCache_();
    log_("Planning", from + " → " + to, "Info", res.created + " session(s) créée(s), " + res.converted + " session(s) devenue(s) un cycle, " +
      capacity + " places, sans horaire");
  }
  return res;
}

/** Ajoute la colonne « Jours de la formation » si la feuille a été installée avec une version précédente (texte brut :
    Google Sheets ne doit pas transformer « 30/11/2026, 04/12/2026 » en autre chose). */
function ensureDaysColumn_() {
  var t = table_(TAB.SESSIONS);
  if (!t) return;
  if (t.col.days === undefined) { setupTab_(SpreadsheetApp.getActiveSpreadsheet(), TAB.SESSIONS); t = table_(TAB.SESSIONS); }
  if (t.col.days !== undefined) t.sheet.getRange(2, t.col.days + 1, Math.max(1, t.sheet.getMaxRows() - 1), 1).setNumberFormat("@");
}

/** Passage aux cycles (PLANNING.CYCLES, ex. CP3 sur 7 jours) : les sessions d'UN jour de ces formations, à venir, dans la
    période du planning et qui ne sont pas le 1er jour d'un cycle, sont ANNULÉES — sauf si quelqu'un y a réservé (laissées
    telles quelles et signalées). Puis les cycles sont ouverts (openPlanning_ : le 1er jour existant devient le cycle).
    `apply` = false : simple décompte, rien n'est modifié. Relançable : la 2e fois, il n'y a plus rien à faire. */
function regroupCycles_(apply) {
  ensureDaysColumn_();
  var formations = readFormations_(), sessions = readSessions_(formations), t = sessions.t;
  var now = now_(), today = fmt_(now, "yyyy-MM-dd"), b = readBookings_();
  var inCycles = {}, firsts = {};
  (PLANNING.CYCLES || []).forEach(function (c) { inCycles[c.training] = true; firsts[c.training + "|" + c.days[0]] = true; });
  var res = { cancel: [], keep: [], planning: null };
  sessions.list.forEach(function (s) {
    if (!s.training || !inCycles[s.training] || !s.date || s.status === "cancelled" || isMultiDay_(s)) return;
    if (s.date < today || s.date < PLANNING.FROM || s.date > PLANNING.TO || firsts[s.training + "|" + s.date]) return;
    (s.id && activeBookingsOf_(s.id, b.rows, now).length ? res.keep : res.cancel).push(s);
  });
  if (apply) {
    res.cancel.forEach(function (s) { setCell_(t, s.line, "status", S_CANCELLED); });
    if (res.cancel.length) log_("Planning", "cycles", "Info", res.cancel.length + " session(s) d'un jour annulée(s) : remplacées par les cycles");
    res.planning = openPlanning_(PLANNING.FROM, PLANNING.TO, PLANNING.CAPACITY);
    refreshAll_();
    clearCache_();
  }
  return res;
}

/** Menu : passer le CP3 en cycles de 7 jours (une fois). Montre ce qui va changer et demande confirmation. */
function regrouperLesCycles() {
  var ui = ui_();
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) { ui.alert("La feuille est occupée (une réservation est en cours). Réessayez dans quelques secondes."); return null; }
  try {
    var dry = regroupCycles_(false);
    var cycles = (PLANNING.CYCLES || []).map(function (c) {
      return "• " + frDate_(c.days[0]) + " → " + frDate_(c.days[c.days.length - 1]) + " : " + c.days.map(function (d) { return frDate_(d).slice(0, 5); }).join(", ");
    }).join("\n");
    var answer = ui.alert("🔁 CP3 : cycles de 7 jours",
      "Cycles prévus (" + PLANNING.CAPACITY + " places par cycle ; une inscription = tout le cycle) :\n" + cycles + "\n\n" +
      dry.cancel.length + " session(s) CP3 d'un seul jour seront ANNULÉES et retirées du site (aucune réservation).\n" +
      (dry.keep.length ? "⚠ " + dry.keep.length + " session(s) ont déjà des réservations : laissées telles quelles (" + dry.keep.map(whenText_).join(", ") + ").\n" : "") +
      "La session du 1er jour de chaque cycle devient le cycle (même identifiant, mêmes réglages).\n\nContinuer ?", ui.ButtonSet.YES_NO);
    if (answer !== ui.Button.YES) return null;
    var res = regroupCycles_(true), p = res.planning;
    ui.alert("Cycles en place ✔\n\n" + res.cancel.length + " session(s) d'un jour annulée(s).\n" +
      p.converted + " session(s) devenue(s) un cycle, " + (p.cycles - p.converted) + " cycle(s) créé(s).\n" +
      (res.keep.length ? "⚠ Laissées telles quelles (réservations) : " + res.keep.map(whenText_).join(", ") + ".\n" : "") +
      "\nLes jours de chaque cycle sont dans la colonne « Jours de la formation » de l'onglet Sessions.");
    return res;
  } finally {
    lock.releaseLock();
  }
}

/** Menu : ouvre les sessions du planning (période par défaut : PLANNING.FROM → PLANNING.TO). */
function ouvrirLePlanning() {
  var ui = ui_();
  var resp = ui.prompt("📅 Ouvrir les sessions du planning",
    "Période proposée : du " + frDate_(PLANNING.FROM) + " au " + frDate_(PLANNING.TO) + ", " + PLANNING.CAPACITY + " places par session, sans horaire.\n\n" +
    "• Lundi : Nacelles élévatrices\n• Mardi et jeudi : BA4\n• Mercredi et dimanche : VCA Base\n" +
    "• Vendredi : Diisocyanates (risque chimique)\n• Samedi : Nacelles élévatrices\n" +
    "• CP3 : un cycle de 7 jours par mois (lundis et vendredis), à partir du " + (PLANNING.CYCLES || []).map(function (c) { return frDate_(c.days[0]).slice(0, 5); }).join(", ") + "\n\n" +
    "Cliquez OK pour cette période, ou tapez une autre période sous la forme « 01/04/2027 30/06/2027 ».\n" +
    "Les sessions déjà présentes ne sont jamais recréées.", ui.ButtonSet.OK_CANCEL);
  if (resp.getSelectedButton() !== ui.Button.OK) return null;
  var text = String(resp.getResponseText() || "").trim(), from = PLANNING.FROM, to = PLANNING.TO;
  if (text) {
    var parts = text.match(/\d{1,2}\/\d{1,2}\/\d{4}/g) || [];   // « 01/04/2027 30/06/2027 », « du 01/04/2027 au 30/06/2027 »…
    from = parseFrDay_(parts[0]); to = parseFrDay_(parts[1]);
    if (!from || !to || to < from) { ui.alert("Période illisible. Exemple : 01/04/2027 30/06/2027 (date de début, puis date de fin)."); return null; }
  }
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) { ui.alert("La feuille est occupée (une réservation est en cours). Réessayez dans quelques secondes."); return null; }
  var res;
  try { res = openPlanning_(from, to, PLANNING.CAPACITY); } finally { lock.releaseLock(); }
  var detail = Object.keys(res.byTraining).map(function (k) { return "• " + k + " : " + res.byTraining[k]; }).join("\n");
  ui.alert("Planning du " + frDate_(from) + " au " + frDate_(to) + "\n\n" +
    res.created + " session(s) créée(s)" + (res.created ? " (" + PLANNING.CAPACITY + " places chacune, publiées sur le site)" : "") + ".\n" +
    (res.converted ? res.converted + " session(s) devenue(s) un cycle de plusieurs jours.\n" : "") +
    (detail ? detail + "\n" : "") +
    (res.existing ? res.existing + " déjà présente(s) : laissée(s) telle(s) quelle(s).\n" : "") +
    (res.past ? res.past + " date(s) passée(s) ignorée(s).\n" : "") +
    (res.unknown.length ? "⚠ Formation(s) absente(s) de l'onglet Formations : " + res.unknown.join(", ") + ".\n" : "") +
    "\nHoraires : complétez les colonnes « Début » et « Fin » quand vous les connaissez (le site affiche « Horaire à confirmer » d'ici là).");
  return res;
}

function setSessionStatus_(status, message) {
  var sel = selectedSession_();
  if (!sel) return;
  setCell_(sel.sessions.t, sel.s.line, "status", status);
  refreshAll_();
  clearCache_();
  SpreadsheetApp.getActiveSpreadsheet().toast(message, sel.s.trainingName + " · " + whenText_(sel.s), 8);
}

function fermerLesInscriptions() { setSessionStatus_(S_CLOSED, "Inscriptions fermées : la session reste visible, sans bouton de réservation."); }
function rouvrirLesInscriptions() { setSessionStatus_(S_OPEN, "Inscriptions rouvertes (dans la limite des places restantes)."); }

/** Réservations actives (Confirmée / En attente) d'une session, une par référence. */
/** Inscription concernée par une session : elle occupe des places, ou c'est une ancienne inscription « En attente de
    paiement » (version 1.4.0, sans place prise) : on la prévient aussi. */
function concerned_(b, now) { return holdsSeats_(b, now) || b.status === "awaiting"; }

function activeBookingsOf_(sessionId, rows, now) {
  var byRef = {};
  rows.forEach(function (b) { if (b.session === sessionId && concerned_(b, now) && !byRef[b.ref]) byRef[b.ref] = b; });
  return Object.keys(byRef).map(function (k) { return byRef[k]; });
}

function annulerLaSession() {
  var sel = selectedSession_();
  if (!sel) return;
  var ui = ui_(), s = sel.s, now = now_();
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) { ui.alert("Une réservation est en cours d'enregistrement : réessayez dans quelques secondes."); return; }
  var notified = 0;
  try {
    var b = readBookings_(), active = activeBookingsOf_(s.id, b.rows, now);
    var answer = ui.alert("Annuler la session " + s.trainingName + " du " + whenText_(s) + " ?",
      active.length + " réservation(s) active(s). Elles passeront au statut « Annulée » et chaque client recevra un e-mail. Continuer ?", ui.ButtonSet.YES_NO);
    if (answer !== ui.Button.YES) return;
    setCell_(sel.sessions.t, s.line, "status", S_CANCELLED);
    b.rows.forEach(function (r) {
      if (r.session !== s.id || !concerned_(r, now)) return;
      setCell_(b.t, r.line, "status", B_CANCELLED);
      setCell_(b.t, r.line, "cancelled", now);
    });
    active.forEach(function (r) {
      var lang = mailLang_(r.lang), name = trainingName_(s.training, lang, s.trainingName);
      queue_("Session annulée", r.email, t_(lang, "offTitle") + (lang === "fr" ? " : " : ": ") + name + ", " + frDate_(s.date) + " (" + r.ref + ")", emailFrame_(t_(lang, "offTitle"),
        "<p>" + t_(lang, "hello", { name: "" }) + "</p><p>" + t_(lang, "offText", { name: "<b>" + esc_(name) + "</b>", date: esc_(longWhen_(s, lang)) }) + "</p>" +
        "<p>" + t_(lang, "offNext", { ref: esc_(r.ref) }) + "</p>", { ref: r.ref, lang: lang }), r.ref);
      notified++;
    });
    log_("Session", s.id, "Info", "Session annulée (" + active.length + " réservation(s) annulée(s)).");
    refreshAll_();
    SpreadsheetApp.flush();
  } finally {
    lock.releaseLock();
  }
  clearCache_();
  processOutbox_(20);
  ui.alert("Session annulée. " + notified + " e-mail(s) d'annulation préparé(s)." + (msConfig_() ? " Outlook sera mis à jour à la prochaine synchronisation." : ""));
}

function prevenirLesInscrits() {
  var sel = selectedSession_();
  if (!sel) return;
  var ui = ui_(), s = sel.s, active = activeBookingsOf_(s.id, readBookings_().rows, now_());
  if (!active.length) { ui.alert("Aucune réservation active pour cette session."); return; }
  var answer = ui.alert("Prévenir " + active.length + " client(s) ?", "Un e-mail annonce l'horaire actuel de la feuille : " + longWhen_(s) + (s.start ? ", " + s.start + (s.end ? "–" + s.end : "") : "") + ". Continuer ?", ui.ButtonSet.YES_NO);
  if (answer !== ui.Button.YES) return;
  ensureOutboxColumns_();
  active.forEach(function (r) {
    /* Sert aussi à annoncer l'horaire d'une session réservée quand il n'était pas encore connu : jamais « a changé ». */
    var mail = scheduleEmail_(r, s);
    queue_("Horaire de la session", r.email, mail.subject, mail.html, r.ref, "", mail.calendar);
  });
  processOutbox_(20);
  ui.alert(active.length + " e-mail(s) préparé(s). Un e-mail non parti est signalé sur la page « " + TAB.HOME + " ».");
}

function listeDesParticipants() {
  var sel = selectedSession_();
  if (!sel) return;
  var ss = SpreadsheetApp.getActiveSpreadsheet(), s = sel.s, now = now_();
  var b = readBookings_(), people = table_(TAB.PEOPLE);
  var name = ("Liste " + s.id).slice(0, 90);
  var old = ss.getSheetByName(name);
  if (old) ss.deleteSheet(old);
  var sh = ss.insertSheet(name);
  var rows = [[s.trainingName + " — " + longWhen_(s) + (s.start ? ", " + s.start + (s.end ? "–" + s.end : "") : ""), "", "", "", "", "", ""],
    ["Places réservées : " + (taken_(b.rows, now)[s.id] || 0) + " / " + s.capacity + " · liste créée le " + fmt_(now, "dd/MM/yyyy HH:mm") +
      " · « " + B_AWAITING + " » = ancienne inscription, aucune place prise (menu ✔ Confirmer)", "", "", "", "", "", ""],
    ["", "", "", "", "", "", ""],
    ["Référence", "Statut", "Demandeur", "Entreprise", "E-mail", "Téléphone", "Places / participants"]];
  b.rows.forEach(function (r) {
    if (r.session !== s.id || !concerned_(r, now)) return;
    rows.push([r.ref, r.statusRaw, r.name, r.company, r.email, r.phone, r.seats + " — " + r.participants.join(", ")]);
  });
  rows.push(["", "", "", "", "", "", ""]);
  rows.push(["Participants nommés", "", "", "", "", "", ""]);
  rows.push(["Référence", "Prénom", "Nom", "E-mail", "", "", ""]);
  if (people) {
    var active = {};
    b.rows.forEach(function (r) { if (r.session === s.id && concerned_(r, now)) active[r.ref] = true; });
    for (var i = 1; i < people.values.length; i++) {
      var p = people.values[i];
      if (clean_(get_(people, p, "session")) !== s.id || !active[clean_(get_(people, p, "ref"))]) continue;
      rows.push([clean_(get_(people, p, "ref")), clean_(get_(people, p, "first")), clean_(get_(people, p, "last")), clean_(get_(people, p, "email")), "", "", ""]);
    }
  }
  sh.getRange(1, 1, rows.length, 7).setValues(rows.map(function (r) { return r.map(function (v) { return typeof v === "string" ? asText_(v) : v; }); }));
  sh.getRange(1, 1).setFontSize(14).setFontWeight("bold");
  sh.getRange(4, 1, 1, 7).setFontWeight("bold").setBackground("#16302A").setFontColor("#FFFFFF");
  [130, 110, 180, 180, 220, 130, 320].forEach(function (w, i) { sh.setColumnWidth(i + 1, w); });
  ss.setActiveSheet(sh);
  ss.toast("Pour l'enregistrer : Fichier › Télécharger › CSV, Excel ou PDF. Vous pouvez supprimer cet onglet ensuite.", "Liste des participants", 12);
}

/** Lignes sélectionnées dans l'onglet Réservations → lignes de réservation. */
function selectedBookings_() {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  if (sheet.getName() !== TAB.BOOKINGS) { ui_().alert("Cliquez d'abord sur la ligne de la réservation, dans l'onglet « " + TAB.BOOKINGS + " »."); return null; }
  var lines = {};
  sheet.getActiveRangeList().getRanges().forEach(function (rg) {
    for (var l = rg.getRow(); l < rg.getRow() + rg.getNumRows(); l++) if (l > 1) lines[l] = true;
  });
  var b = readBookings_();
  var rows = b.rows.filter(function (r) { return lines[r.line]; });
  if (!rows.length) { ui_().alert("Aucune réservation sélectionnée."); return null; }
  return { b: b, rows: rows };
}

function annulerLaReservation() {
  var ui = ui_(), sel = selectedBookings_();
  if (!sel) return;
  var now = now_(), targets = sel.rows.filter(function (r) { return r.status !== "cancelled"; });
  if (!targets.length) { ui.alert("Ces lignes sont déjà annulées."); return; }
  var answer = ui.alert("Annuler " + targets.length + " ligne(s) de réservation ?", targets.map(function (r) { return r.ref + " — " + r.training + " (" + r.seats + " place(s))"; }).join("\n") +
    "\n\nLes places seront libérées immédiatement.", ui.ButtonSet.YES_NO);
  if (answer !== ui.Button.YES) return;
  var mail = ui.alert("Prévenir le client par e-mail ?", "", ui.ButtonSet.YES_NO) === ui.Button.YES;
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) { ui.alert("Une réservation est en cours d'enregistrement : réessayez dans quelques secondes."); return; }
  try {
    targets.forEach(function (r) {
      setCell_(sel.b.t, r.line, "status", B_CANCELLED);
      setCell_(sel.b.t, r.line, "cancelled", now);
      log_("Réservation", r.ref, "Info", "Ligne annulée (" + r.training + ", " + r.seats + " place(s)).");
    });
    refreshAll_();
    SpreadsheetApp.flush();
  } finally {
    lock.releaseLock();
  }
  clearCache_();
  if (mail) {
    var done = {}, formations = readFormations_(), sessions = readSessions_(formations);
    targets.forEach(function (r) {
      if (done[r.ref + r.email]) return;
      done[r.ref + r.email] = true;
      var lang = mailLang_(r.lang), sess = sessions.byId[r.session], what = trainingName_((formations.find(r.training) || {}).id, lang, r.training);
      var when = !sess ? (lang === "fr" ? r.when : "") : isMultiDay_(sess) ? longWhen_(sess, lang) : whenText_(sess);
      queue_("Réservation annulée", r.email, t_(lang, "cancelTitle") + (lang === "fr" ? " : " : ": ") + what + " (" + r.ref + ")", emailFrame_(t_(lang, "cancelTitle"),
        "<p>" + t_(lang, "hello", { name: "" }) + "</p><p>" + t_(lang, "cancelText", { ref: "<b>" + esc_(r.ref) + "</b>", name: esc_(what) + (when ? ", " + esc_(when) : "") }) + "</p>" +
        "<p>" + t_(lang, "cancelNext") + "</p>", { ref: r.ref, lang: lang }), r.ref);
    });
    processOutbox_(20);
  }
  ui.alert("Réservation annulée : places libérées." + (mail ? " E-mail préparé." : ""));
}

/**
 * ✔ CONFIRMER — lignes « En attente » (validation manuelle), et anciennes lignes « En attente de paiement » (virement de la
 * version 1.4.0, supprimé le 17/12/2026). Ces dernières ne prenaient aucune place : elles ne sont confirmées que s'il en
 * reste (vérifié SOUS VERROU, sur une lecture fraîche). Le client reçoit un e-mail « réservation confirmée ».
 */
function confirmerLaReservation() {
  var ui = ui_(), sel = selectedBookings_();
  if (!sel) return;
  var lines = {};
  sel.rows.forEach(function (r) { if (r.status === "pending" || r.status === "awaiting") lines[r.line] = true; });
  if (!Object.keys(lines).length) { ui.alert("Sélectionnez une ligne « " + B_PENDING + " » (ou « " + B_AWAITING + " », ancien statut)."); return; }
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) { ui.alert("Une réservation est en cours d'enregistrement : réessayez dans quelques secondes."); return; }
  var targets = [], refused = [];
  try {
    var now = now_(), sessions = readSessions_(readFormations_()), fresh = readBookings_();
    var taken = taken_(fresh.rows, now);
    fresh.rows.forEach(function (r) {
      if (!lines[r.line] || (r.status !== "pending" && r.status !== "awaiting")) return;
      if (r.status === "awaiting") {
        var s = sessions.byId[r.session];
        if (!s || s.status === "cancelled") { refused.push({ r: r, why: "session annulée ou introuvable" }); return; }
        var left = Math.max(0, s.capacity - (taken[s.id] || 0));
        if (r.seats > left) { refused.push({ r: r, why: left ? "il ne reste que " + left + " place(s)" : "session complète" }); return; }
        taken[s.id] = (taken[s.id] || 0) + r.seats;
      }
      setCell_(fresh.t, r.line, "status", B_CONFIRMED);
      setCell_(fresh.t, r.line, "expires", "");
      targets.push(r);
      var sess = sessions.byId[r.session] || null;
      var mail = clientEmail_(r.ref, "", [{ training: sess ? sess.training : "", name: r.training, session: sess, when: r.when, seats: r.seats, status: "confirmed" }], r.lang);
      queue_("Confirmation client", r.email, mail.subject, mail.html, r.ref, "", mail.calendar);
    });
    refreshAll_();
    SpreadsheetApp.flush();
  } finally {
    lock.releaseLock();
  }
  clearCache_();
  processOutbox_(20);
  var msg = targets.length + " ligne(s) confirmée(s), e-mail préparé.";
  if (refused.length) msg += "\n\n⚠ NON confirmé :\n" + refused.map(function (x) { return x.r.ref + " — " + x.r.training + ", " + x.r.when + " : " + x.why; }).join("\n") +
    "\n\nProposez une autre date au client, ou augmentez « Places (total) » de la session (onglet Sessions) puis relancez ce menu.";
  ui.alert(msg);
}

/** Menu : renvoie tout de suite les e-mails en attente ou abandonnés, puis fait la tâche automatique. */
function synchroniserMaintenant() {
  var t = table_(TAB.OUTBOX);
  if (t) for (var r = 1; r < t.values.length; r++) {
    var status = clean_(get_(t, t.values[r], "status"));
    if (status !== Q_FAILED && status !== Q_TODO) continue;
    if (status === Q_FAILED) { setCell_(t, r + 1, "status", Q_TODO); setCell_(t, r + 1, "tries", 0); }
    setCell_(t, r + 1, "next", now_());
  }
  tick();
  var ms = msConfig_();
  SpreadsheetApp.getActiveSpreadsheet().toast(ms ? "E-mails et Outlook synchronisés (détail : colonne Outlook de l'onglet Sessions)." : "C'est fait. Un e-mail encore non parti est signalé sur la page d'accueil.", "Synchronisation", 8);
}

function traiterLesEcarts() {
  var ui = ui_(), gaps = table_(TAB.GAPS);
  if (!gaps) { ui.alert("Aucun écart."); return; }
  var formations = readFormations_(), sessions = readSessions_(formations), t = sessions.t, now = now_(), n = 0;
  for (var r = 1; r < gaps.values.length; r++) {
    var row = gaps.values[r], line = r + 1;
    var decision = clean_(get_(gaps, row, "decision"));
    if (get_(gaps, row, "done") || (decision !== G_APPLY && decision !== G_IGNORE)) continue;
    var s = sessions.byId[clean_(get_(gaps, row, "session"))];
    var kind = clean_(get_(gaps, row, "kind"));
    if (!s) { setCell_(gaps, line, "done", now); continue; }
    var sent = sentOf_(s);
    if (kind === "Supprimé dans Outlook") {
      if (decision === G_APPLY) {
        setCell_(t, s.line, "status", S_CANCELLED);
        setCell_(t, s.line, "outlook_id", "");
        setCell_(t, s.line, "outlook_sent", "");
        setCell_(t, s.line, "outlook", "Annulée (supprimée dans Outlook) — prévenez les inscrits");
      } else {
        setCell_(t, s.line, "outlook_id", "");
        setCell_(t, s.line, "outlook_sent", "");
        setCell_(t, s.line, "generation", s.generation + 1);
        setCell_(t, s.line, "outlook", "À recréer dans Outlook");
      }
    } else if (kind === "Déplacé dans Outlook") {
      if (decision === G_APPLY) {
        var txt = String(get_(gaps, row, "outlook"));
        var m = txt.match(/^(\d{2}\/\d{2}\/\d{4})(?: · (\d{2}:\d{2})–(\d{2}:\d{2}))?/);
        if (m) {
          var day = cellDate_(m[1]);
          setCell_(t, s.line, "date", at_(day, "12:00"));
          setCell_(t, s.line, "start", m[2] || "");
          setCell_(t, s.line, "end", m[3] || "");
          var moved = { date: day, start: m[2] || "", end: m[3] || "" };
          sent.dates = eventDates_(moved);
          sent.key = "";
          setCell_(t, s.line, "outlook_sent", JSON.stringify(sent));
          setCell_(t, s.line, "outlook", "Horaire repris d'Outlook — prévenez les inscrits");
        }
      } else {
        sent.dates = "";   // la feuille fait foi : l'horaire d'Outlook sera remplacé
        sent.key = "";
        setCell_(t, s.line, "outlook_sent", JSON.stringify(sent));
        setCell_(t, s.line, "outlook", "À resynchroniser");
      }
    }
    setCell_(gaps, line, "done", now);
    setCell_(gaps, line, "decision", G_DONE + " (" + decision + ")");
    log_("Outlook", s.id, "Info", kind + " : " + decision);
    n++;
  }
  refreshAll_();
  clearCache_();
  ui.alert(n ? n + " écart(s) traité(s). Pensez à prévenir les inscrits si l'horaire a changé (menu › Prévenir les inscrits)." : "Aucun écart avec la décision « Appliquer » ou « Ignorer ».");
}

/** Contrôle de cohérence (rien n'est modifié). */
function verifierLaCoherence() {
  var problems = [], now = now_();
  var formations = readFormations_(), sessions = readSessions_(formations), bookings = readBookings_();
  var taken = taken_(bookings.rows, now);
  sessions.list.forEach(function (s) {
    if (!s.valid) problems.push("Sessions ligne " + s.line + " : " + s.problems.join(" ; ") + (s.published ? " — NON affichée sur le site." : "."));
    if (s.valid && taken[s.id] > s.capacity) problems.push("Sessions ligne " + s.line + " (" + s.id + ") : " + taken[s.id] + " places réservées pour " + s.capacity + " places au total (capacité réduite après coup ?).");
  });
  bookings.rows.forEach(function (b) {
    if (b.status === null) problems.push("Réservations ligne " + b.line + " : statut « " + b.statusRaw + " » incompris.");
    if (b.session && !sessions.byId[b.session]) problems.push("Réservations ligne " + b.line + " : session « " + b.session + " » introuvable dans l'onglet Sessions.");
    if (!(b.seats >= 1)) problems.push("Réservations ligne " + b.line + " : nombre de places invalide.");
  });
  var outbox = table_(TAB.OUTBOX);
  if (outbox) for (var r = 1; r < outbox.values.length; r++) if (clean_(get_(outbox, outbox.values[r], "status")) === Q_FAILED) problems.push("E-mail non parti vers " + clean_(get_(outbox, outbox.values[r], "to"), 160) + " (" + clean_(get_(outbox, outbox.values[r], "error"), 120) + ").");
  ui_().alert(problems.length ? "À corriger :\n\n" + problems.slice(0, 40).join("\n") : "Tout est cohérent : " + sessions.list.length + " session(s), " + bookings.rows.length + " ligne(s) de réservation.");
}

function voirLeSite() {
  var out = publicSessions_();
  var LABEL = { open: "réservable", full: "COMPLÈTE", closed: "inscriptions fermées" };
  ui_().alert("Ce que le site affiche", out.sessions.length ? out.sessions.map(function (s) {
    return frDate_(s.date) + (s.days ? " → " + frDate_(s.days[s.days.length - 1]) + " (" + s.days.length + " jours)" : "") + (s.startTime ? " " + s.startTime : "") + " — " + ((readFormations_().byId[s.training] || {}).name || s.training) + " — " + s.seatsLeft + " place(s) disponible(s) sur " + s.capacity + " — " + LABEL[s.status];
  }).join("\n") : "Aucune session publiée à venir.", ui_().ButtonSet.OK);
}

function configurerMicrosoft() {
  var ui = ui_(), p = PropertiesService.getScriptProperties();
  var ask = function (title, help) {
    var r = ui.prompt(title, help, ui.ButtonSet.OK_CANCEL);
    return r.getSelectedButton() === ui.Button.OK ? clean_(r.getResponseText(), 400) : null;
  };
  var tenant = ask("1/4 — ID de l'annuaire (tenant)", "Microsoft Entra › Inscriptions d'applications › votre application › « ID de l'annuaire (locataire) ».");
  if (!tenant) return;
  var client = ask("2/4 — ID de l'application (client)", "Même page : « ID d'application (client) ».");
  if (!client) return;
  var secret = ask("3/4 — Secret client (valeur)", "Certificats et secrets › la VALEUR du secret (pas son ID). Elle est rangée dans les propriétés du script, jamais dans la feuille.");
  if (!secret) return;
  var mailbox = ask("4/4 — Boîte du calendrier des formations", "Adresse de la boîte partagée dédiée, par ex. formations@wisysafety.be.");
  if (!mailbox || !EMAIL_RE.test(mailbox)) { ui.alert("Adresse invalide : rien n'a été enregistré."); return; }
  p.setProperties({ MS_TENANT_ID: tenant, MS_CLIENT_ID: client, MS_CLIENT_SECRET: secret, MS_MAILBOX: mailbox });
  CacheService.getScriptCache().remove("ms:token:" + client);
  testerOutlook();
}

/** Vérifie la chaîne d'envoi réelle (Microsoft 365 si configuré, sinon Gmail) vers CONFIG.NOTIFY_EMAIL. */
function envoyerUnEmailDeTest() {
  var ui = ui_();
  if (!CONFIG.NOTIFY_EMAIL) { ui.alert("Aucune adresse d'équipe : renseignez CONFIG.NOTIFY_EMAIL en haut du script."); return; }
  try {
    sendEmail_(CONFIG.NOTIFY_EMAIL, "Wisy Safety — e-mail de test (" + fmt_(now_(), "dd/MM/yyyy HH:mm") + ")",
      emailFrame_("E-mail de test", "<p>Si vous lisez ce message dans la boîte " + esc_(CONFIG.NOTIFY_EMAIL) + ", les demandes du site vous parviennent.</p>" +
        "<p>Expéditeur utilisé : " + (msConfig_() ? "Microsoft 365 (" + esc_(msConfig_().mailbox) + ")" : "compte Google du script (Gmail)") + ".</p>"));
    ui.alert("E-mail de test envoyé à " + CONFIG.NOTIFY_EMAIL + ". S'il n'arrive pas dans les 5 minutes, regardez dans les indésirables.");
  } catch (err) {
    ui.alert("L'envoi a échoué : " + String(err && err.message || err).slice(0, 400));
  }
}

function testerOutlook() {
  var ui = ui_(), ms = msConfig_();
  if (!ms) { ui.alert("Outlook n'est pas configuré : menu Wisy Safety › Configurer Microsoft 365."); return; }
  try {
    var res = graph_(ms, "get", "/users/" + encodeURIComponent(ms.mailbox) + "/calendar?$select=name");
    if (res.code !== 200) throw new Error("accès au calendrier refusé (" + res.code + ") " + graphError_(res));
    ui.alert("Connexion Outlook réussie : calendrier « " + (res.json.name || "Calendrier") + " » de " + ms.mailbox + ".");
  } catch (err) {
    ui.alert("La connexion Outlook a échoué : " + String(err && err.message || err).slice(0, 400) + "\n\nVérifiez les 4 valeurs (menu › Configurer Microsoft 365) et les autorisations décrites dans docs/README-RESERVATIONS.md.");
  }
}

/* ======================================================================= une feuille simple : accueil et rangement */

var FONT = "Inter", FONT_TITLE = "Poppins";   // polices du site (disponibles dans Google Sheets)

function n_(n, one, many) { return n + " " + (n > 1 ? many : one); }
function cut_(text, max) { return text.length > max ? text.slice(0, max - 1) + "…" : text; }

/** Accès à une colonne par son nom de champ : columnRange_(t)("status") → la zone sous l'en-tête. */
function columnRange_(t) {
  var rows = Math.max(1, t.sheet.getMaxRows() - 1);
  return function (f) { return t.sheet.getRange(2, t.col[f] + 1, rows, 1); };
}

/** « aujourd'hui », « demain », « dans 12 jours », « en cours » (cycle commencé). */
function inDays_(day, today) {
  var utc = function (d) { var p = d.split("-"); return Date.UTC(+p[0], +p[1] - 1, +p[2]); }, n = Math.round((utc(day) - utc(today)) / 86400000);
  return n < 0 ? "en cours" : n === 0 ? "aujourd'hui" : n === 1 ? "demain" : "dans " + n + " jours";
}

/** Places prises en points (●●○○○), lisibles d'un coup d'œil ; au-delà de 12 places, seulement le nombre. */
function dots_(taken, capacity) {
  if (capacity > 12) return "";
  var out = "";
  for (var i = 0; i < Math.max(capacity, taken); i++) out += i < taken ? "●" : "○";
  return out + "  ";
}

/**
 * Contenu du tableau de bord : { cards: { onglet: [chiffre, légende] }, mail, todo: [[quoi, détail, onglet]],
 * sessions: [[date, formation, inscrits, participants, horaire]] }.
 */
function homeData_() {
  var now = now_(), today = fmt_(now, "yyyy-MM-dd"), formations = readFormations_(), sessions = readSessions_(formations), bookings = readBookings_().rows;
  var taken = taken_(bookings, now), people = table_(TAB.PEOPLE), requests = table_(TAB.REQUESTS), outbox = table_(TAB.OUTBOX);
  var lines = function (t) { return t ? t.values.slice(1).filter(function (row) { return !emptyRow_(row); }) : []; };

  var names = {};   // "référence|session" → noms transmis
  lines(people).forEach(function (row) {
    var key = clean_(get_(people, row, "ref")) + "|" + clean_(get_(people, row, "session")), n = clean_(get_(people, row, "first") + " " + get_(people, row, "last"));
    if (n) (names[key] = names[key] || []).push(n);
  });
  var upcoming = sessions.list.filter(function (s) { return s.valid && s.published && s.status !== "cancelled" && endOf_(s).getTime() > now.getTime(); });
  var booked = upcoming.filter(function (s) { return taken[s.id] > 0; }).sort(function (a, b) { return a.date + a.start < b.date + b.start ? -1 : 1; });
  var seats = 0, known = 0, unscheduled = [], unnamed = [], todo = [];

  var rows = booked.map(function (s) {
    var who = bookings.filter(function (b) { return b.session === s.id && holdsSeats_(b, now); }).map(function (b) {
      var list = names[b.ref + "|" + s.id] || [], missing = Math.max(0, (b.seats || 0) - list.length);
      known += Math.min(list.length, b.seats || 0);
      if (missing) unnamed.push(b.name + " (" + frDate_(s.date).slice(0, 5) + ")");
      return list.length ? list.join("\n") + (missing ? "\n+ " + n_(missing, "nom à demander", "noms à demander") : "") : b.name + " : " + n_(missing, "nom à demander", "noms à demander");
    });
    seats += taken[s.id];
    if (!s.start) unscheduled.push(frDate_(s.date).slice(0, 5) + " " + s.trainingName);
    return [longDate_(s.date, "fr") + "\n" + inDays_(s.date, today) + (isMultiDay_(s) ? ", " + s.days.length + " jours" : ""), s.trainingName,
      dots_(taken[s.id], s.capacity) + taken[s.id] + " sur " + s.capacity, who.join("\n"), s.start ? s.start + (s.end ? " à " + s.end : "") : HOME_NO_TIME];
  });

  /* À faire : d'abord ce qui bloque un client. */
  var recent = now.getTime() - 30 * 86400000, failed = lines(outbox).filter(function (row) {
    var created = get_(outbox, row, "created");
    return clean_(get_(outbox, row, "status")) === Q_FAILED && (!isDate_(created) || created.getTime() > recent);
  });
  failed.forEach(function (row) { todo.push(["E-mail non parti", clean_(get_(outbox, row, "to")) + " : " + clean_(get_(outbox, row, "subject")), "Menu › Renvoyer"]); });
  if (unscheduled.length) todo.push(["Fixer l'horaire", unscheduled.join("  ·  "), TAB.SESSIONS]);
  bookings.forEach(function (b) {
    var s = sessions.byId[b.session];
    if (b.status === "request") todo.push(["Proposer une date", [b.name, b.phone, b.training].filter(Boolean).join("  ·  "), TAB.BOOKINGS]);
    else if ((b.status === "awaiting" || b.status === "pending" && holdsSeats_(b, now)) && s && s.date && endOf_(s).getTime() > now.getTime()) {
      todo.push(["Confirmer ou annuler", [b.name, b.phone, b.training + " du " + frDate_(s.date)].filter(Boolean).join("  ·  "), TAB.BOOKINGS]);
    }
  });
  if (unnamed.length) todo.push(["Demander les noms", unnamed.join("  ·  "), TAB.BOOKINGS]);
  var messages = lines(requests);
  messages.forEach(function (row) {
    var when = get_(requests, row, "received");
    todo.push(["Répondre", clean_(get_(requests, row, "name")) + "  ·  " + clean_(get_(requests, row, "subject")) + (isDate_(when) ? "  ·  reçu le " + fmt_(when, "dd/MM") : ""), TAB.REQUESTS]);
  });

  var online = formations.list.filter(function (f) { return f.bookable; }).length, cards = {};
  cards[TAB.BOOKINGS] = [seats, seats ? (seats > 1 ? "inscrits" : "inscrit") + " pour " + n_(booked.length, "session", "sessions") + " à venir" : "aucune inscription à venir"];
  cards[TAB.PEOPLE] = [known, seats > known ? n_(seats - known, "nom à demander", "noms à demander") : seats ? "tous les noms sont connus" : "aucun nom attendu"];
  cards[TAB.SESSIONS] = [upcoming.length, upcoming.length > 1 ? "dates en ligne sur le site" : "date en ligne sur le site"];
  cards[TAB.REQUESTS] = [messages.length, messages.length > 1 ? "messages à traiter" : messages.length ? "message à traiter" : "aucun message en attente"];
  cards[TAB.FORMATIONS] = [formations.list.length, "dont " + online + " réservables en ligne"];
  return { cards: cards, todo: todo, sessions: rows, mail: failed.length ? "⚠ " + n_(failed.length, "e-mail non parti", "e-mails non partis") : "E-mails de confirmation : tous partis" };
}

/* Tableau de bord : colonnes B à F (A et G = marges), en-tête (lignes 1 à 5), boutons et chiffres (7 à 9), listes à partir de la 11. */
var HOME_BRAND = "WISY SAFETY", HOME_LIST_ROW = 11, HOME_LIST_ROWS = 60, HOME_MAX_TODO = 12, HOME_MAX_SESSIONS = 25, HOME_NO_TIME = "À compléter";
var HOME_LOOK = {   // [couleur du texte, taille, graisse, police, hauteur minimale de la ligne]
  title: ["#1F6F64", 14, "bold", FONT_TITLE, 38], head: ["#5E6D6A", 9, "bold", FONT, 26], row: ["#1B2D28", 10, "normal", FONT, 40],
  todo: ["#1B2D28", 10, "normal", FONT, 32], good: ["#1F6F64", 10, "normal", FONT, 32], blank: ["#1B2D28", 10, "normal", FONT, 21]
};

/** Renouvelle le tableau de bord (à l'ouverture, puis toutes les 10 minutes). Page absente ou d'une ancienne version : ne fait rien. */
function refreshHome_() {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(TAB.HOME);
  if (!sh || sh.getRange(2, 2).getValue() !== HOME_BRAND) return false;
  var data = homeData_(), pages = TAB_ORDER.slice(1), list = [], add = function (look, cells) { while (cells.length < 5) cells.push(""); list.push([look, cells]); };

  add("title", ["À faire"]);
  data.todo.slice(0, HOME_MAX_TODO).forEach(function (t) { add("todo", [t[0], cut_(t[1], 100), "", "", t[2]]); });
  if (data.todo.length > HOME_MAX_TODO) add("todo", ["Et " + n_(data.todo.length - HOME_MAX_TODO, "autre point", "autres points"), "Voir les onglets « " + TAB.BOOKINGS + " » et « " + TAB.REQUESTS + " »"]);
  if (!data.todo.length) add("good", ["✔ Rien à faire", "Horaires, noms et messages sont à jour."]);
  add("blank", []);
  add("title", ["Prochaines sessions avec des inscrits"]);
  add("head", ["DATE", "FORMATION", "INSCRITS", "PARTICIPANTS", "HORAIRE"]);
  data.sessions.slice(0, HOME_MAX_SESSIONS).forEach(function (cells) { add("row", cells); });
  if (!data.sessions.length) add("row", ["Aucune inscription à venir"]);
  while (list.length < HOME_LIST_ROWS) add("blank", []);

  sh.getRange(4, 2).setValue("Mis à jour le " + fmt_(now_(), "dd/MM/yyyy 'à' HH:mm") + "   ·   " + data.mail);
  sh.getRange(8, 2, 2, 5).setValues([0, 1].map(function (i) { return pages.map(function (p) { return data.cards[p[0]][i]; }); }));

  var zone = sh.getRange(HOME_LIST_ROW, 2, HOME_LIST_ROWS, 5);
  var matrix = function (of) { return list.map(function (line) { return line[1].map(function (v, c) { return of(HOME_LOOK[line[0]], line[0], c, v); }); }); };
  zone.setValues(list.map(function (line) { return line[1].map(asText_); }));
  zone.setFontColors(matrix(function (look, kind, c, v) { return kind === "todo" && c === 0 || v === HOME_NO_TIME ? "#B86E00" : kind === "todo" && c === 4 ? "#5E6D6A" : look[0]; }));
  zone.setFontSizes(matrix(function (look) { return look[1]; }));
  zone.setFontWeights(matrix(function (look, kind, c) { return (kind === "todo" || kind === "good") && c === 0 || kind === "row" && c < 2 ? "bold" : look[2]; }));
  zone.setFontFamilies(matrix(function (look) { return look[3]; }));
  /* Le détail d'une chose à faire continue sur les cellules vides de droite ; les autres textes passent à la ligne. */
  zone.setWrapStrategies(matrix(function (look, kind) { return kind === "row" ? SpreadsheetApp.WrapStrategy.WRAP : SpreadsheetApp.WrapStrategy.OVERFLOW; }));
  zone.setBorder(false, false, false, false, false, false);
  list.forEach(function (line, i) {
    var kind = line[0], row = HOME_LIST_ROW + i;
    if (kind === "blank" && list[Math.max(0, i - 1)][0] === "blank") return;
    sh.setRowHeight(row, HOME_LOOK[kind][4]);
    if (kind === "blank" || kind === "title") return;
    sh.getRange(row, 2, 1, 5).setBorder(null, null, true, null, null, null, kind === "head" ? "#1F6F64" : "#DCE7E4", SpreadsheetApp.BorderStyle.SOLID);
  });
  return true;
}

/** Crée (ou refait) la page d'accueil. Elle est entièrement écrite par le script : ne rien y noter à la main. */
function setupHome_(ss) {
  var sh = ss.getSheetByName(TAB.HOME) || ss.insertSheet(TAB.HOME), pages = TAB_ORDER.slice(1), last = HOME_LIST_ROW + HOME_LIST_ROWS;
  sh.clear();
  if (sh.getMaxColumns() > 7) sh.deleteColumns(8, sh.getMaxColumns() - 7);
  if (sh.getMaxRows() > last) sh.deleteRows(last + 1, sh.getMaxRows() - last);
  if (sh.getMaxRows() < last) sh.insertRowsAfter(sh.getMaxRows(), last - sh.getMaxRows());
  sh.setHiddenGridlines(true);
  [24, 210, 210, 210, 210, 210, 24].forEach(function (w, i) { sh.setColumnWidth(i + 1, w); });
  sh.getRange(1, 1, last, 7).setFontFamily(FONT).setFontColor("#1B2D28").setVerticalAlignment("middle").setHorizontalAlignment("left");

  sh.getRange(1, 1, 5, 7).setBackground("#16302A");
  sh.getRange(2, 2).setValue(HOME_BRAND).setFontFamily(FONT_TITLE).setFontSize(10).setFontWeight("bold").setFontColor("#48D6C2");
  sh.getRange(3, 2).setValue("Tableau de bord des formations").setFontFamily(FONT_TITLE).setFontSize(22).setFontWeight("bold").setFontColor("#FFFFFF");
  sh.getRange(4, 2).setFontSize(10).setFontColor("#CFE3DE");
  [14, 22, 42, 24, 14, 18, 38, 58, 30, 18].forEach(function (h, i) { sh.setRowHeight(i + 1, h); });

  /* Un bouton par page (lien), son chiffre et sa légende ; les traits blancs séparent les cinq cartes. */
  var white = SpreadsheetApp.newTextStyle().setForegroundColor("#FFFFFF").setUnderline(false).setBold(true).build();
  sh.getRange(8, 2, 2, 5).setBackground("#EAF3F1").setHorizontalAlignment("center");
  sh.getRange(8, 2, 1, 5).setFontFamily(FONT_TITLE).setFontSize(26).setFontWeight("bold");
  sh.getRange(9, 2, 1, 5).setFontSize(9).setFontColor("#5E6D6A").setWrap(true).setVerticalAlignment("top");
  pages.forEach(function (p, i) {
    var target = ss.getSheetByName(p[0]);
    if (!target) return;
    sh.getRange(7, 2 + i).setRichTextValue(SpreadsheetApp.newRichTextValue().setText(p[0]).setLinkUrl("#gid=" + target.getSheetId()).setTextStyle(white).build())
      .setBackground(p[1]).setFontFamily(FONT_TITLE).setFontSize(12).setFontWeight("bold").setFontColor("#FFFFFF").setFontLine("none").setHorizontalAlignment("center");
    sh.getRange(8, 2 + i).setFontColor(p[1]);
  });
  sh.getRange(7, 2, 3, 5).setBorder(null, null, null, null, true, null, "#FFFFFF", SpreadsheetApp.BorderStyle.SOLID_THICK);
  return sh;
}

/** Numéros de lignes → [[première, nombre]] (lignes qui se suivent). */
function runs_(lines) {
  var out = [];
  lines.slice().sort(function (a, b) { return a - b; }).forEach(function (l) {
    var last = out[out.length - 1];
    if (last && last[0] + last[1] === l) last[1]++; else out.push([l, 1]);
  });
  return out;
}

/** Lignes « fantômes » d'un onglet : vidées à la main, seules des colonnes secondaires restent. `fields` = colonnes qui comptent. */
function ghostLines_(t, fields) {
  var out = [], last = 1;
  for (var r = 1; r < t.values.length; r++) if (!emptyRow_(t.values[r])) last = r + 1;
  for (var line = 2; line <= last; line++) {
    var row = t.values[line - 1];
    if (fields.every(function (f) { return clean_(get_(t, row, f)) === ""; })) out.push(line);
  }
  return out;
}

var BOOKING_LEFT = ["ref", "session", "training", "when", "status", "name", "email", "phone"];
var BOOKING_RIGHT = ["participants", "lang", "request", "expires", "cancelled"];

/**
 * Répare un décalage de l'onglet « Réservations » : supprimer des CELLULES (et non des lignes entières) dans les colonnes de
 * gauche fait remonter les personnes inscrites, mais pas les colonnes « Participants », « Langue »… : elles ne sont plus en face.
 * Le décalage n'est corrigé que si l'onglet « Participants » (rattaché par la référence) le PROUVE pour chaque ligne vérifiable ;
 * au moindre doute, rien n'est modifié. Renvoie le nombre de lignes de décalage corrigées (0 = rien à faire).
 */
function realignBookings_() {
  var t = table_(TAB.BOOKINGS), p = table_(TAB.PEOPLE);
  if (!t || !p || t.col.participants === undefined) return 0;
  var names = {}, key = function (tab, row) { return ["ref", "session", "training"].map(function (f) { return clean_(get_(tab, row, f)); }).join("|"); };
  for (var i = 1; i < p.values.length; i++) {
    var n = clean_(clean_(get_(p, p.values[i], "first")) + " " + clean_(get_(p, p.values[i], "last"))), k = key(p, p.values[i]);
    if (n && clean_(get_(p, p.values[i], "ref"))) names[k] = names[k] ? names[k] + "\n" + n : n;
  }
  /* Le décalage s'arrête à la dernière ligne fantôme : les réservations arrivées ensuite sont bien rangées. */
  var ghosts = ghostLines_(t, BOOKING_LEFT), last = ghosts.length ? ghosts[ghosts.length - 1] : 0;
  var right = function (line) { return BOOKING_RIGHT.map(function (f) { return line > last ? "" : get_(t, t.values[line - 1], f); }); };
  var fits = function (shift) {
    var checked = 0;
    /* Les lignes de droite écrasées par la remontée ne contiennent rien, sauf d'anciennes clés techniques. */
    for (var top = 2; top < 2 + shift; top++) if (right(top).some(function (v, c) { return BOOKING_RIGHT[c] !== "request" && clean_(v) !== ""; })) return false;
    for (var l = 2; l <= last; l++) {
      var expected = names[key(t, t.values[l - 1])];
      if (!expected) continue;
      if (namesIn_(right(l + shift)[0]).join("\n") !== expected) return false;
      checked++;
    }
    return checked >= 2;
  };
  if (!last || fits(0)) return 0;
  for (var shift = 1; shift <= 20 && shift < last; shift++) {
    if (!fits(shift)) continue;
    var moved = [];
    for (var line = 2; line <= last; line++) moved.push(right(line + shift));
    BOOKING_RIGHT.forEach(function (f, c) {
      if (t.col[f] === undefined) return;
      t.sheet.getRange(2, t.col[f] + 1, moved.length, 1).setValues(moved.map(function (row) { return [typeof row[c] === "string" ? asText_(row[c]) : row[c]]; }));
    });
    return shift;
  }
  return 0;
}

/** Réservations écrites par une version précédente : un participant par ligne dans la case. Renvoie le nombre de cases modifiées. */
function splitNames_() {
  var t = table_(TAB.BOOKINGS), done = 0;
  if (!t || t.col.participants === undefined) return 0;
  for (var i = 1; i < t.values.length; i++) {
    var names = get_(t, t.values[i], "participants");
    if (typeof names !== "string" || names.indexOf(" · ") < 0) continue;
    setCell_(t, i + 1, "participants", asText_(namesIn_(names).join("\n")));
    done++;
  }
  return done;
}

/** Retire des colonnes d'après leur en-tête. `onlyIfEmpty` : une colonne qui contient quelque chose est gardée. */
function dropColumns_(name, headers, onlyIfEmpty) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name), values = sheet.getDataRange().getValues(), dropped = [];
  for (var c = values[0].length - 1; c >= 0; c--) {
    var title = String(values[0][c]).trim();
    if (headers.map(normalizeHeader_).indexOf(normalizeHeader_(title)) < 0) continue;
    if (onlyIfEmpty && values.slice(1).some(function (row) { return String(row[c]).trim() !== ""; })) continue;
    sheet.deleteColumn(c + 1);
    dropped.unshift(title);
  }
  return dropped;
}

/** Affiche toutes les sessions, puis masque celles qui sont passées ou annulées. Renvoie le nombre de lignes masquées. */
function hideOldSessions_() {
  var sessions = readSessions_(readFormations_()), t = sessions.t, now = now_();
  t.sheet.showRows(2, Math.max(1, t.sheet.getMaxRows() - 1));
  var old = sessions.list.filter(function (s) { return s.date && (s.status === "cancelled" || endOf_(s).getTime() <= now.getTime()); }).map(function (s) { return s.line; });
  runs_(old).forEach(function (g) { t.sheet.hideRows(g[0], g[1]); });
  return old.length;
}

/** Colonne « Date de la session » de « Participants » : ajoutée à côté de l'identifiant si elle manque, puis complétée d'après
    l'inscription. Une date déjà écrite n'est jamais modifiée. */
function fillPeopleDates_(create) {
  var t = table_(TAB.PEOPLE);
  if (!t) return;
  if (t.col.when === undefined) {
    if (!create) return;
    var after = (t.col.session === undefined ? t.width - 1 : t.col.session) + 1;
    t.sheet.insertColumnAfter(after);
    t.sheet.showColumns(after + 1);   // l'identifiant voisin est masqué : la nouvelle colonne ne doit pas l'être
    t.sheet.getRange(1, after + 1).setValue("Date de la session");
    t = table_(TAB.PEOPLE);
  }
  var blank = [];
  for (var r = 1; r < t.values.length; r++) if (!emptyRow_(t.values[r]) && get_(t, t.values[r], "when") === "") blank.push(r + 1);
  if (!blank.length) return;
  var b = table_(TAB.BOOKINGS), dates = {}, key = function (tab, row) { return clean_(get_(tab, row, "ref")) + "|" + clean_(get_(tab, row, "session")); };
  if (b) b.values.slice(1).forEach(function (row) { dates[key(b, row)] = get_(b, row, "when"); });
  blank.forEach(function (line) {
    var row = t.values[line - 1], day = clean_(get_(t, row, "session")).slice(0, 10);
    setCell_(t, line, "when", dates[key(t, row)] || (cellDate_(day) ? at_(day, "12:00") : "À convenir"));
  });
}

/**
 * Ce qui est AVANT le jour `limit` (AAAA-MM-JJ) : { sessions, dated, undated, people, requests, emails } = numéros de lignes, `kept` = lignes
 * d'inscription gardées. La date qui compte est celle de la SESSION (dernier jour d'un cycle) ; sans date, celle de réception.
 * Une date illisible n'est jamais considérée comme ancienne.
 */
function oldLines_(limit) {
  var sessions = readSessions_(readFormations_()), out = { sessions: [], dated: [], undated: [], people: [], requests: [], emails: [], kept: 0 }, gone = {};
  if (!limit) return out;
  var before = function (day) { return !!day && day < limit; };
  var receivedDay = function (v) { var d = cellDateTime_(v); return d ? fmt_(d, "yyyy-MM-dd") : ""; };
  var sessionDay = function (id, when) {
    var s = sessions.byId[id];
    return s && s.date ? s.lastDate || s.date : cellDate_(id.slice(0, 10)) || cellDate_(when);
  };
  var each = function (name, visit) {
    var t = table_(name);
    if (t) for (var r = 1; r < t.values.length; r++) if (!emptyRow_(t.values[r])) visit(t, t.values[r], r + 1);
  };
  sessions.list.forEach(function (s) { if (s.date && before(s.lastDate || s.date)) out.sessions.push(s.line); });
  each(TAB.BOOKINGS, function (t, row, line) {
    var id = clean_(get_(t, row, "session")), day = sessionDay(id, get_(t, row, "when"));
    if (day ? before(day) : !id && before(receivedDay(get_(t, row, "received")))) {
      (day ? out.dated : out.undated).push(line);
      gone[clean_(get_(t, row, "ref")) + "|" + id] = true;
    } else if (clean_(get_(t, row, "ref"))) out.kept++;
  });
  each(TAB.PEOPLE, function (t, row, line) {
    var id = clean_(get_(t, row, "session"));
    if (gone[clean_(get_(t, row, "ref")) + "|" + id] || id && before(sessionDay(id, ""))) out.people.push(line);
  });
  each(TAB.REQUESTS, function (t, row, line) { if (before(receivedDay(get_(t, row, "received")))) out.requests.push(line); });
  each(TAB.OUTBOX, function (t, row, line) { if (clean_(get_(t, row, "status")) !== Q_TODO && before(receivedDay(get_(t, row, "created")))) out.emails.push(line); });
  return out;
}

/** Supprime des lignes entières, en partant du bas (les numéros des autres lignes restent justes). */
function deleteLines_(name, lines) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name);
  runs_(lines).reverse().forEach(function (g) { sheet.deleteRows(g[0], g[1]); });
  return lines.length;
}

/**
 * Range la feuille. Relançable sans effet. Les places et ce que le site affiche ne changent pas.
 * `limit` (AAAA-MM-JJ) : supprime en plus tout ce qui est avant ce jour (oldLines_). Sans lui, aucune inscription n'est supprimée.
 * À appeler SOUS VERROU : des lignes et des colonnes de « Réservations » peuvent bouger.
 */
function tidy_(limit) {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), res = { tabs: [], columns: [], shift: 0, ghosts: 0, hidden: 0, added: 0, removed: null };
  res.added = ensureFormations_();
  trainingValidation_();

  /* Réservations et Participants : d'abord le décalage, puis les lignes fantômes, puis les colonnes. */
  res.shift = realignBookings_();
  [[TAB.BOOKINGS, BOOKING_LEFT], [TAB.PEOPLE, ["ref", "training", "first", "last", "email"]]].forEach(function (x) { res.ghosts += deleteLines_(x[0], ghostLines_(table_(x[0]), x[1])); });
  splitNames_();
  keepDetails_();
  res.columns = dropColumns_(TAB.BOOKINGS, RETIRED_BOOKING_COLUMNS, false).concat(dropColumns_(TAB.BOOKINGS, RETIRED_IF_EMPTY, true), dropColumns_(TAB.REQUESTS, RETIRED_REQUEST_COLUMNS, false));

  /* Ce qui est avant la date demandée. File d'envoi : lignes VIDÉES et masquées, jamais supprimées (un envoi en cours retient ses
     numéros de ligne) ; idem pour ses lignes fantômes. */
  var old = oldLines_(limit), ob = table_(TAB.OUTBOX);
  res.removed = { sessions: deleteLines_(TAB.SESSIONS, old.sessions), dated: old.dated.length, undated: old.undated.length, people: deleteLines_(TAB.PEOPLE, old.people),
    requests: deleteLines_(TAB.REQUESTS, old.requests), emails: old.emails.length };
  deleteLines_(TAB.BOOKINGS, old.dated.concat(old.undated));
  runs_(old.emails.concat(ghostLines_(ob, ["kind", "to", "subject", "status"]))).forEach(function (g) {
    ob.sheet.getRange(g[0], 1, g[1], ob.width).clearContent();
    ob.sheet.hideRows(g[0], g[1]);
  });
  fillPeopleDates_(true);

  /* Sessions : un statut resté seul sur une ligne vide (session commencée puis abandonnée) ferait écrire les suivantes en dessous. */
  var st = table_(TAB.SESSIONS), outlook = !!msConfig_();
  ghostLines_(st, ["id", "training", "date", "start", "end", "capacity", "language", "location", "days"]).forEach(function (line) {
    if (clean_(get_(st, st.values[line - 1], "status"))) setCell_(st, line, "status", "");
  });

  /* Même présentation partout, colonnes techniques masquées ; « Outlook » n'est utile que si Microsoft 365 est branché. */
  setupTabs_();
  formatBookingsTab_();
  formatSessionsTab_();
  formatRequestsTab_();
  var column = table_(TAB.SESSIONS).col.outlook + 1;
  if (outlook) st.sheet.showColumns(column); else st.sheet.hideColumns(column);
  res.hidden = hideOldSessions_();

  /* Onglets : les inutiles partent, les autres dans l'ordre, avec une couleur ; « File d'envoi » n'est plus visible. */
  RETIRED_TABS.concat(outlook ? [] : [TAB.GAPS]).forEach(function (name) {
    var retired = ss.getSheetByName(name);
    if (retired) { ss.deleteSheet(retired); res.tabs.push(name); }
  });
  setupHome_(ss);
  TAB_ORDER.forEach(function (o, i) {
    var sheet = ss.getSheetByName(o[0]);
    sheet.setTabColor(o[1]);
    ss.setActiveSheet(sheet);
    ss.moveActiveSheet(i + 1);
  });
  refreshAll_();
  refreshHome_();
  ss.setActiveSheet(ss.getSheetByName(TAB.HOME));
  ob.sheet.hideSheet();
  clearCache_();
  return res;
}

/** « Détails » d'une demande (services, phase du projet, Région…) : repris sous le message avant de retirer la colonne. */
function keepDetails_() {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(TAB.REQUESTS), values = sheet.getDataRange().getValues();
  var head = values[0].map(normalizeHeader_), from = head.indexOf("details"), to = head.indexOf("message");
  if (from < 0 || to < 0) return;
  for (var r = 1; r < values.length; r++) {
    var details = String(values[r][from]).trim(), message = String(values[r][to]).trim();
    if (details && message.indexOf(details) < 0) sheet.getRange(r + 1, to + 1).setValue(asText_([message, details].filter(Boolean).join("\n\n")));
  }
}

/** Ce qui sera ou a été supprimé, en clair (une ligne par sorte). */
function removedText_(n) {
  return [[n.dated, "inscription à une session passée", "inscriptions à des sessions passées"], [n.undated, "demande sans date", "demandes sans date"],
    [n.requests, "message des formulaires", "messages des formulaires"], [n.sessions, "session passée", "sessions passées"], [n.emails, "ancien e-mail envoyé", "anciens e-mails envoyés"]]
    .filter(function (x) { return x[0] > 0; }).map(function (x) { return "• " + n_(x[0], x[1], x[2]); }).join("\n");
}

/** Menu : range la feuille, après confirmation (la liste de ce qui sera supprimé est affichée avant). */
function rangerLaFeuille() {
  var ui = ui_();
  if (!table_(TAB.BOOKINGS) || !table_(TAB.SESSIONS)) { ui.alert("Cette feuille n'est pas encore installée : menu Wisy Safety › Réglages et outils › Installer."); return null; }
  var old = oldLines_(CLEAN_BEFORE), day = CLEAN_BEFORE ? frDate_(CLEAN_BEFORE) : "", counts = {};
  ["dated", "undated", "requests", "sessions", "emails"].forEach(function (k) { counts[k] = old[k].length; });
  var list = removedText_(counts);
  var answer = ui.alert("🧹 Ranger la feuille",
    (list ? "SUPPRIMÉ DÉFINITIVEMENT (avant le " + day + ") :\n" + list + "\n\n" +
      "GARDÉ : " + n_(old.kept, "inscription", "inscriptions") + " pour une session à partir du " + day + ", quelle que soit la date d'inscription.\n\n" +
      "Il vous faut une copie de la feuille avant de continuer (Fichier › Créer une copie).\n\n" : "") +
    "PRÉSENTATION : colonnes inutiles retirées, page « " + TAB.OUTBOX + " » masquée (les confirmations partent toujours), page d'accueil refaite.\n\n" +
    "Les sessions affichées sur le site ne changent pas.\n\nContinuer ?", ui.ButtonSet.YES_NO);
  if (answer !== ui.Button.YES) return null;
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) { ui.alert("Une réservation est en cours d'enregistrement : réessayez dans quelques secondes."); return null; }
  var res;
  try { ensureTab_(TAB.REQUESTS); ensureOutboxColumns_(); res = tidy_(CLEAN_BEFORE); SpreadsheetApp.flush(); } finally { lock.releaseLock(); }
  var removed = removedText_(res.removed);
  ui.alert("Feuille rangée ✔\n\n" + (removed ? "Supprimé :\n" + removed + "\n\n" : "") +
    (res.columns.length ? "Colonnes retirées : " + res.columns.join(", ") + "\n\n" : "") +
    (res.shift ? "Noms des participants remis en face de la bonne inscription.\n\n" : "") +
    "Commencez par la page « " + TAB.HOME + " ».");
  return res;
}

/** Menu : montre aussi les sessions passées et annulées (masquées à nouveau à la prochaine ouverture de la feuille). */
function afficherToutesLesSessions() {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), sheet = ss.getSheetByName(TAB.SESSIONS);
  if (!sheet) return;
  sheet.showRows(2, Math.max(1, sheet.getMaxRows() - 1));
  ss.setActiveSheet(sheet);
  ss.toast("Toutes les sessions sont affichées. Elles seront masquées à nouveau à la prochaine ouverture de la feuille.", "Sessions", 8);
}

/* ======================================================================= installation / mise en forme */

/** Présentation commune : en-tête foncé, lignes alternées, polices et largeurs. « File d'envoi » reste masqué. */
function dressTab_(t) {
  var sheet = t.sheet, rows = sheet.getMaxRows();
  sheet.setFrozenRows(1);
  if (t.name === TAB.OUTBOX) { sheet.hideSheet(); return; }
  sheet.getRange(1, 1, rows, t.width).setFontFamily(FONT).setFontSize(10).setVerticalAlignment("middle");
  sheet.getBandings().forEach(function (b) { b.remove(); });
  sheet.getRange(1, 1, rows, t.width).applyRowBanding(SpreadsheetApp.BandingTheme.LIGHT_GREY, true, false)
    .setHeaderRowColor("#16302A").setFirstRowColor("#FFFFFF").setSecondRowColor("#F4FAF9");
  sheet.setRowHeights(2, Math.max(1, rows - 1), 30);
  sheet.setRowHeight(1, 42);
  sheet.getRange(1, 1, 1, t.width).setFontFamily(FONT_TITLE).setFontWeight("bold").setFontColor("#FFFFFF").setBackground("#16302A").setWrap(true);
}

function setupTab_(ss, name) {
  var sheet = ss.getSheetByName(name) || ss.insertSheet(name);
  var cols = COLS[name];
  var header = sheet.getRange(1, 1, 1, Math.max(sheet.getLastColumn(), 1)).getValues()[0];
  if (header.every(function (h) { return String(h).trim() === ""; })) {
    sheet.getRange(1, 1, 1, cols.length).setValues([cols.map(function (c) { return c[1]; })]);
  } else {
    /* Colonnes manquantes ajoutées à droite (une feuille déjà utilisée n'est jamais réorganisée). */
    var have = {};
    header.forEach(function (h) { have[normalizeHeader_(h)] = true; });
    var next = sheet.getLastColumn() + 1;
    cols.forEach(function (c) { if (!have[normalizeHeader_(c[1])]) sheet.getRange(1, next++).setValue(c[1]); });
  }
  var t = table_(name);
  dressTab_(t);
  cols.forEach(function (c) {
    var i = t.col[c[0]];
    if (i === undefined) return;
    sheet.setColumnWidth(i + 1, c[3]);
    if (c[2]) sheet.getRange(1, i + 1).setNote(c[2]);
    if (c[4]) sheet.hideColumns(i + 1);
  });
  return t;
}

function setupTabs_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  [TAB.FORMATIONS, TAB.SESSIONS, TAB.BOOKINGS, TAB.PEOPLE, TAB.OUTBOX, TAB.REQUESTS].forEach(function (n) { setupTab_(ss, n); });
}

/** Règle de couleur « le texte est … ». */
function textRule_(text, bg, fg, range) { return SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo(text).setBackground(bg).setFontColor(fg).setRanges([range]).build(); }

/** Mise en forme de l'onglet « Sessions » : dates, listes, cases, couleurs des statuts. */
function formatSessionsTab_() {
  var t = table_(TAB.SESSIONS), column = columnRange_(t), status = column("status");
  column("date").setNumberFormat("ddd dd/mm/yyyy").setHorizontalAlignment("left").setFontWeight("bold").setDataValidation(SpreadsheetApp.newDataValidation().requireDate().setAllowInvalid(false).setHelpText("Date de la session, JJ/MM/AAAA.").build());
  /* « 10:00 » et « 30/11/2026, 04/12/2026… » restent du texte (jamais convertis par Google Sheets). */
  ["start", "end"].forEach(function (f) { column(f).setNumberFormat("@").setHorizontalAlignment("center"); });
  if (t.col.days !== undefined) column("days").setNumberFormat("@");
  column("capacity").setHorizontalAlignment("center").setDataValidation(SpreadsheetApp.newDataValidation().requireNumberBetween(1, 500).setAllowInvalid(false).setHelpText("Nombre de places, de 1 à 500.").build());
  column("booked").setHorizontalAlignment("center").setFontColor("#5E6D6A");
  column("remaining").setHorizontalAlignment("center").setFontWeight("bold");
  status.setHorizontalAlignment("center").setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(SESSION_STATUSES, true).setAllowInvalid(false).setHelpText("Ouverte · Fermée · Annulée").build());
  column("closes").setNumberFormat("dd/mm/yyyy hh:mm");
  column("language").setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(LANGUAGES.map(function (l) { return l[1]; }), true).setAllowInvalid(true).build());
  column("outlook").setFontColor("#5E6D6A");
  column("id").setFontColor("#5E6D6A");
  t.sheet.setConditionalFormatRules([textRule_(S_OPEN, "#DDF4EE", "#1F6F64", status), textRule_(S_CLOSED, "#FFF1D6", "#8A5A00", status), textRule_(S_CANCELLED, "#ECEFEE", "#5E6D6A", status),
    SpreadsheetApp.newConditionalFormatRule().whenNumberEqualTo(0).setBackground("#FDE2E1").setFontColor("#A3221B").setRanges([column("remaining")]).build()]);
}

/** Mise en forme de « Réservations » et de « Participants » : dates, statuts en couleur, noms sur plusieurs lignes. */
function formatBookingsTab_() {
  var t = table_(TAB.BOOKINGS), column = columnRange_(t), status = column("status"), people = table_(TAB.PEOPLE);
  status.setHorizontalAlignment("center").setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(BOOKING_STATUSES, true).setAllowInvalid(false).build());
  ["received", "expires", "cancelled"].forEach(function (f) { column(f).setNumberFormat("dd/mm/yyyy hh:mm").setHorizontalAlignment("left"); });
  column("when").setNumberFormat("ddd dd/mm/yyyy").setHorizontalAlignment("left").setFontWeight("bold");
  column("seats").setHorizontalAlignment("center");
  column("phone").setHorizontalAlignment("left");
  column("participants").setWrap(true);
  t.sheet.setConditionalFormatRules([textRule_(B_CONFIRMED, "#DDF4EE", "#1F6F64", status), textRule_(B_AWAITING, "#E3EEFC", "#1D4E89", status), textRule_(B_PENDING, "#FFF1D6", "#8A5A00", status),
    textRule_(B_REQUEST, "#FFF1D6", "#8A5A00", status), textRule_(B_CANCELLED, "#ECEFEE", "#5E6D6A", status), textRule_(B_EXPIRED, "#ECEFEE", "#5E6D6A", status)]);
  if (people && people.col.when !== undefined) columnRange_(people)("when").setNumberFormat("ddd dd/mm/yyyy").setHorizontalAlignment("left").setFontWeight("bold");
}

function installer() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  try { ss.setSpreadsheetTimeZone(CONFIG.TIMEZONE); } catch (e) { /* déjà réglé */ }
  try { ss.setSpreadsheetLocale(CONFIG.LOCALE); } catch (e) { /* déjà réglé */ }
  if (/^(Feuille de calcul sans titre|Untitled spreadsheet)$/.test(ss.getName())) ss.rename(CONFIG.FILE_NAME);
  setupTabs_();

  /* Formations : toutes celles du site (les lignes existantes sont gardées, les manquantes ajoutées). */
  ensureFormations_();

  /* Sessions : mise en forme, puis première session (seulement si l'onglet est vide et la date à venir). */
  formatSessionsTab_();
  var st = table_(TAB.SESSIONS), sh = st.sheet, rows = Math.max(1, sh.getMaxRows() - 1), c = st.col;
  if (st.values.length < 2 || st.values.slice(1).every(emptyRow_)) {
    var today = fmt_(now_(), "yyyy-MM-dd");
    appendRows_(st, SEED_SESSIONS.filter(function (s) { return s.date >= today; }).map(function (s) {
      return rowFor_(st, { id: s.date + "-" + s.training, training: (FORMATIONS.filter(function (f) { return f[0] === s.training; })[0] || [])[1] || s.training,
        date: at_(s.date, "12:00"), start: s.start, end: s.end, capacity: s.capacity, status: S_OPEN, published: true });   // colonnes déjà en texte
    }));
  }
  trainingValidation_();
  columnRange_(st)("published").insertCheckboxes();
  ["id", "booked", "remaining", "outlook"].forEach(function (f) {
    if (c[f] === undefined) return;
    sh.getProtections(SpreadsheetApp.ProtectionType.RANGE).forEach(function (p) { if (p.getDescription() === "Calculé : " + f) p.remove(); });
    sh.getRange(2, c[f] + 1, rows, 1).protect().setDescription("Calculé : " + f).setWarningOnly(true);
  });

  /* Réservations / Participants : écrits par le script — avertissement en cas de modification à la main. */
  [TAB.BOOKINGS, TAB.PEOPLE, TAB.OUTBOX].forEach(function (n) {
    var sheet = ss.getSheetByName(n);
    sheet.getProtections(SpreadsheetApp.ProtectionType.SHEET).forEach(function (p) { p.remove(); });
    sheet.protect().setDescription("Écrit par le script Wisy Safety : utilisez le menu pour annuler une réservation").setWarningOnly(true);
  });
  formatBookingsTab_();
  formatRequestsTab_();

  /* Tâche automatique toutes les 10 minutes (une seule). */
  ScriptApp.getProjectTriggers().forEach(function (tr) { if (tr.getHandlerFunction() === "tick") ScriptApp.deleteTrigger(tr); });
  ScriptApp.newTrigger("tick").timeBased().everyMinutes(CONFIG.SYNC_EVERY_MINUTES).create();

  completeSessionIds_();
  var lock = LockService.getScriptLock();
  if (lock.tryLock(30000)) { try { tidy_(); SpreadsheetApp.flush(); } finally { lock.releaseLock(); } }
  var done = "Feuille prête ✔ (version " + VERSION + ")\n\n• Formations : " + readFormations_().list.length + " formations et services du site.\n• Sessions : la liste des sessions (une ligne = une date).\n" +
    "• Les places restantes sont calculées automatiquement.\n• Paiement : sur place, le jour de la formation.\n\n" +
    "Pour créer les sessions du planning : menu Wisy Safety › 📅 Ouvrir les sessions du planning…\n" +
    "Après une mise à jour du script : Déployer › Gérer les déploiements › ✏ › Nouvelle version (voir docs/README-RESERVATIONS.md).";
  try { ui_().alert(done); } catch (e) { try { ss.toast("Feuille prête ✔ — voir docs/README-RESERVATIONS.md", "Wisy Safety", 10); } catch (e2) { /* lancé depuis l'éditeur */ } }
}
