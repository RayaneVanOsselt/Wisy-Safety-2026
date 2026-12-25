"use strict";
/* Feuille Google simple (demande de Wisy Safety du 25/12/2026, scripts 1.8.0 à 1.9.1) : menu « 🧹 Ranger la feuille ».
   Une FAUSSE feuille (tests/helpers/gas-fake.js) reproduit l'état de la feuille réelle ce jour-là, avec des noms inventés :
   onglets « Écarts Outlook » et « Journal », colonnes du virement, et participants décalés de 5 lignes parce que des CELLULES
   (pas des lignes entières) avaient été supprimées dans les colonnes de gauche.
   `node --test tests/*.test.js` — aucune dépendance. */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const { loadGas, fakeSheet } = require("./helpers/gas-fake.js");

const NOW = "2026-12-25T21:40:00Z";
const plain = (x) => JSON.parse(JSON.stringify(x));
const day = (d) => new Date(d + "T11:00:00Z");
const OLD_BOOKINGS = ["Reçue le", "Référence", "Session", "Formation", "Date de la session", "Places", "Statut", "Demandeur", "E-mail", "Téléphone",
  "Entreprise", "N° de TVA", "Adresse de facturation", "Participants", "Langue du site", "Clé de requête (technique)", "Montant à payer",
  "Communication structurée", "Paiement reçu le", "Expire le", "Annulée le", "Notes"];
const left = (ref, session, training, seats, name, status) => [day("2026-12-08"), ref, session, training, session.slice(0, 10) || "À convenir", seats,
  status || (session ? "Confirmée" : "Demande (date à convenir)"), name, name.toLowerCase() + "@exemple.be", "0470 00 00 00", "", "", ""];
const right = (names, lang, key, amount) => [names, lang, key, amount || "", amount ? "ancienne communication" : "", "", "", "", ""];
const none = (n) => Array(n).fill("");

/* Feuille d'avant : 2 essais effacés à gauche (lignes 6-7 et 8-9 après décalage de 2), 4 vraies inscriptions. */
function oldSheet(change) {
  const G = loadGas("google-sheets/reservations.gs", { now: NOW });
  const L = [left("WSR-2026-AAAAA", "", "Fibre optique", 1, "Alma"), left("WSR-2026-BBBBB", "2027-01-24-vca-base", "VCA Base", 2, "Bruno"),
    none(13), left("WSR-2026-CCCCC", "2027-01-13-vca-base", "VCA Base", 1, "Chloe"), none(13), none(13), left("WSR-2026-DDDDD", "2026-12-30-vca-base", "VCA Base", 1, "Denis")];
  const R = [none(9), ["", "", "cle-ancienne-1", "", "", "", "", "", ""], right("Alma Un", "nl", "cle-a"), right("Bruno Un · Bruno Deux", "en", "cle-b"),
    right("Essai Efface", "fr", "cle-x", 300), right("Chloe Un", "fr", "cle-c", 300), right("Denis Un", "fr", "cle-d")];
  const data = {
    Formations: [["Identifiant", "Formation", "Type", "Tarif", "Durée", "Page du site", "Réservable en ligne"],
      ["vca-base", "VCA Base", "Formation", "300 € TVAC — paiement le jour de la formation", "8 heures", "https://ancien.example/vca", true],
      ["beps", "BEPS — Premier secours", "Formation", "Paiement le jour de la formation", "", "https://ancien.example/beps", false],
      ["ba4", "BA4 — Personne avertie", "Formation", "Paiement le jour de la formation", "1 jour", "https://ancien.example/ba4", true]],
    Demandes: [["Reçue le", "Référence", "Formulaire", "Sujet", "Nom", "E-mail", "Statut"], [day("2026-12-16"), "WSC-2026-AAAAA", "Contact", "Question", "Eva", "eva@exemple.be", "Nouvelle"]],
    Sessions: [["Identifiant", "Formation", "Date", "Début", "Fin", "Places (total)", "Réservées", "Restantes", "Statut", "Fin des inscriptions", "Langue", "Lieu", "Publiée sur le site", "Outlook", "ID Outlook (technique)", "Jours de la formation"],
      ["2026-12-01-ba4", "BA4 — Personne avertie", day("2026-12-01"), "", "", 5, 0, 5, "Ouverte", "", "", "", true, "", "", ""],
      ["2026-12-30-vca-base", "VCA Base", day("2026-12-30"), "09:00", "17:00", 5, 1, 4, "Ouverte", "", "", "", true, "", "", ""],
      ["2027-01-05-ba4", "BA4 — Personne avertie", day("2027-01-05"), "", "", 5, 0, 5, "Annulée", "", "", "", true, "", "", ""],
      ["2027-01-13-vca-base", "VCA Base", day("2027-01-13"), "", "", 5, 1, 4, "Ouverte", "", "", "", true, "", "", ""],
      ["2027-01-24-vca-base", "VCA Base", day("2027-01-24"), "", "", 5, 2, 3, "Ouverte", "", "", "", true, "", "", ""],
      none(16), ["", "", "", "", "", "", "", "", "Ouverte", "", "", "", false, "", "", ""]],
    "Réservations": [OLD_BOOKINGS].concat(L.map((l, i) => l.concat(R[i]))),
    "Écarts Outlook": [["Détecté le", "Session"]],
    Participants: [["Référence", "Session", "Formation", "Prénom", "Nom", "E-mail"], none(6), none(6),
      ["WSR-2026-AAAAA", "", "Fibre optique", "Alma", "Un", ""], ["WSR-2026-BBBBB", "2027-01-24-vca-base", "VCA Base", "Bruno", "Un", ""], ["WSR-2026-BBBBB", "2027-01-24-vca-base", "VCA Base", "Bruno", "Deux", ""],
      ["WSR-2026-CCCCC", "2027-01-13-vca-base", "VCA Base", "Chloe", "Un", ""], ["WSR-2026-DDDDD", "2026-12-30-vca-base", "VCA Base", "Denis", "Un", ""]],
    "File d'envoi": [["Créé le", "Type", "Destinataire", "Objet", "Statut", "Essais", "Prochain essai", "Dernière erreur", "Référence", "Contenu (technique)", "Répondre à", "Rendez-vous (technique)"],
      none(9).concat("<p>essai</p>", "", ""), [day("2026-12-08"), "Confirmation client", "bruno@exemple.be", "Objet", "Envoyé", 1, "", "", "WSR-2026-BBBBB", "<p>b</p>", "", ""]],
    Journal: [["Date", "Type", "Session / référence", "Niveau", "Message"]]
  };
  if (change) change(data);
  Object.keys(data).forEach((n) => G.sheets.push(fakeSheet(n, data[n], G.env)));
  return G;
}
const site = (G) => { G.cache.clear(); return plain(G.get().sessions); };
const say = (G, answer) => vm.runInContext("ui_ = (function (o) { return function () { var u = o(); return { ButtonSet: u.ButtonSet, Button: u.Button, alert: function () { u.alert.apply(u, arguments); return '" + answer + "'; } }; }; })(ui_);", G.ctx);

const home = (G) => G.sheet("Accueil").grid.map((r) => r.slice(1, 6));
const homeRow = (G, first) => plain(home(G).find((r) => r[0] === first) || null);

test("ranger : onglets et colonnes inutiles retirés, page d'envoi masquée, liens de l'accueil ; le site affiche exactement la même chose", () => {
  const G = oldSheet(), before = site(G);
  assert.equal(before.length, 3);
  say(G, "YES");
  const res = plain(G.ctx.rangerLaFeuille());
  assert.deepEqual(G.sheets.map((s) => s.getName()), ["Accueil", "Réservations", "Participants", "Sessions", "Demandes", "Formations", "File d'envoi"]);
  assert.deepEqual(G.sheets.filter((s) => s.isSheetHidden()).map((s) => s.getName()), ["File d'envoi"], "masquée, pas supprimée : les confirmations passent par elle");
  assert.deepEqual(res.tabs, ["Journal", "Écarts Outlook"]);
  assert.deepEqual(res.columns, ["Montant à payer", "Communication structurée", "Paiement reçu le", "Notes", "N° de TVA", "Adresse de facturation", "Statut"]);
  assert.deepEqual(plain(G.sheet("Réservations").grid[0]).filter(Boolean), OLD_BOOKINGS.filter((h) => !res.columns.includes(h) || h === "Statut"));
  assert.deepEqual(plain(G.sheet("Demandes").grid[0]).filter(Boolean).sort(), ["Clé de requête (technique)", "E-mail", "Formulaire", "Message", "Nom", "Reçue le", "Référence", "Société", "Sujet", "Téléphone"]);
  assert.deepEqual(site(G), before, "aucun changement pour les visiteurs");
  assert.deepEqual(plain(home(G)[6]), ["Réservations", "Participants", "Sessions", "Demandes", "Formations"]);
  home(G)[6].forEach((n, i) => assert.equal(G.sheet("Accueil").links["7:" + (2 + i)], "#gid=" + G.sheet(n).getSheetId(), "lien vers " + n));
  assert.deepEqual(plain(home(G)[7]), [4, 4, 3, 0, 13]);
  assert.deepEqual(homeRow(G, "Fixer l'horaire"), ["Fixer l'horaire", "13/01 VCA Base  ·  24/01 VCA Base", "", "", "Sessions"]);
  assert.deepEqual(homeRow(G, "mercredi 30 décembre 2026\ndans 5 jours"), ["mercredi 30 décembre 2026\ndans 5 jours", "VCA Base", "●○○○○  1 sur 5", "Denis Un", "09:00 à 17:00"]);
  assert.deepEqual(homeRow(G, "dimanche 24 janvier 2027\ndans 30 jours"), ["dimanche 24 janvier 2027\ndans 30 jours", "VCA Base", "●●○○○  2 sur 5", "Bruno Un\nBruno Deux", "À compléter"]);
  assert.match(G.alerts[0], /AVANT|avant le 25\/12\/2026/); assert.match(G.alerts[0], /1 demande sans date/); assert.match(G.alerts[0], /GARDÉ : 3 inscriptions/); assert.match(G.alerts[0], /Créer une copie/);
  assert.match(G.alerts.pop(), /Feuille rangée/);
});

test("ranger : supprime ce qui est avant le 25/12/2026 selon la date de SESSION ; une inscription prise avant pour une session d'après reste", () => {
  const G = oldSheet((d) => {
    d.Formations.push(["conseiller-prevention", "Conseiller en prévention niveau III", "Formation", "Sur devis", "7 jours", "", true]);
    d["Réservations"].push(left("WSR-2026-EEEEE", "2026-12-13-vca-base", "VCA Base", 1, "Emma").concat(right("Emma Un", "fr", "cle-e")),
      left("WSR-2026-FFFFF", "", "Fibre optique", 1, "Farid").concat(right("Farid Un", "fr", "cle-f")),
      left("WSR-2026-GGGGG", "2026-12-21-conseiller-prevention", "Conseiller en prévention niveau III", 1, "Gina").concat(right("Gina Un", "fr", "cle-g")));
    d["Réservations"][9][0] = day("2026-12-26");   // Farid : demande sans date reçue APRÈS
    d.Sessions.splice(1, 0, ["2026-12-21-conseiller-prevention", "Conseiller en prévention niveau III", day("2026-12-21"), "", "", 5, 1, 4, "Ouverte", "", "", "", true, "", "", "21/12/2026, 28/12/2026"],
      ["2026-12-24-ba4", "BA4 — Personne avertie", day("2026-12-24"), "", "", 5, 0, 5, "Annulée", "", "", "", true, "", "", ""], ["2026-12-25-ba4", "BA4 — Personne avertie", day("2026-12-25"), "", "", 5, 0, 5, "Ouverte", "", "", "", true, "", "", ""]);
    d.Participants.push(["WSR-2026-EEEEE", "2026-12-13-vca-base", "VCA Base", "Emma", "Un", ""], ["WSR-2026-ZZZZZ", "2026-12-13-vca-base", "VCA Base", "Essai", "Orphelin", ""],
      ["WSR-2026-FFFFF", "", "Fibre optique", "Farid", "Un", ""], ["WSR-2026-GGGGG", "2026-12-21-conseiller-prevention", "Conseiller en prévention niveau III", "Gina", "Un", ""]);
    d.Demandes.push([day("2026-12-26"), "WSC-2026-BBBBB", "Contact", "Demande de devis", "Hugo", "hugo@exemple.be", "Nouvelle"], ["illisible", "WSC-2026-CCCCC", "Contact", "Autre", "Ines", "ines@exemple.be", "Nouvelle"]);
    d["File d'envoi"].push([day("2026-12-08"), "Avis", "info@wisysafety.be", "En attente", "À envoyer", 1, day("2027-01-01"), "", "WSR-2026-BBBBB", "<p>c</p>", "", ""],
      [day("2026-12-26"), "Confirmation client", "farid@exemple.be", "Objet", "Envoyé", 1, "", "", "WSR-2026-FFFFF", "<p>d</p>", "", ""]);
  });
  const before = site(G), res = plain(G.ctx.tidy_("2026-12-25"));
  assert.deepEqual(res.removed, { sessions: 2, dated: 1, undated: 1, people: 3, requests: 1, emails: 1 });
  assert.deepEqual(plain(G.sheet("Réservations").records().map((r) => r["Demandeur"])), ["Bruno", "Chloe", "Denis", "Farid", "Gina"], "le cycle de Gina finit le 28/12 : gardé");
  assert.deepEqual(plain(G.sheet("Participants").records().map((r) => r["Prénom"])), ["Bruno", "Bruno", "Chloe", "Denis", "Farid", "Gina"]);
  assert.deepEqual(plain(G.sheet("Sessions").records().map((r) => r["Identifiant"]).filter(Boolean)),
    ["2026-12-21-conseiller-prevention", "2026-12-25-ba4", "2026-12-30-vca-base", "2027-01-05-ba4", "2027-01-13-vca-base", "2027-01-24-vca-base"], "le 25/12 lui-même et les sessions annulées à venir restent");
  assert.deepEqual(plain(G.sheet("Demandes").records().map((r) => r["Nom"])), ["Hugo", "Ines"], "date illisible : jamais supprimée");
  const out = G.sheet("File d'envoi").grid;
  assert.ok(out[2].every((v) => v === ""), "ancien e-mail : ligne vidée, à sa place"); assert.equal(out[3][3], "En attente", "un e-mail pas encore parti n'est jamais effacé"); assert.equal(out[4][2], "farid@exemple.be");
  assert.deepEqual(site(G), before);
  /* Relancé : plus rien à supprimer. Sans date (installer) : rien n'est supprimé. */
  assert.deepEqual(plain(G.ctx.tidy_("2026-12-25")).removed, { sessions: 0, dated: 0, undated: 0, people: 0, requests: 0, emails: 0 });
  assert.deepEqual(plain(oldSheet().ctx.tidy_()).removed, { sessions: 0, dated: 0, undated: 0, people: 0, requests: 0, emails: 0 });
});

test("ranger : « Détails » d'une demande repris sous le message ; date de la session ajoutée dans « Participants »", () => {
  const G = oldSheet((d) => {
    d.Demandes = [["Reçue le", "Référence", "Nom", "Message", "Détails", "Page", "Langue du site", "Statut", "Notes", "E-mail à l'équipe"],
      [day("2026-12-26"), "WSC-2026-AAAAA", "Eva", "Bonjour", "Région : Bruxelles", "/peb.html", "fr", "Nouvelle", "", "Envoyé"], [day("2026-12-26"), "WSC-2026-BBBBB", "Hugo", "", "Phase du projet : Conception", "", "fr", "Nouvelle", "", "Envoyé"]];
  });
  G.ctx.tidy_();
  assert.deepEqual(plain(G.sheet("Demandes").records().map((r) => r["Message"])), ["Bonjour\n\nRégion : Bruxelles", "Phase du projet : Conception"]);
  assert.ok(!["Détails", "Page", "Langue du site", "Statut", "Notes", "E-mail à l'équipe"].some((h) => G.sheet("Demandes").grid[0].includes(h)));
  const P = G.sheet("Participants");
  assert.deepEqual(plain(P.grid[0].slice(0, 4)), ["Référence", "Session", "Date de la session", "Formation"]);
  assert.ok(P.hiddenCols.has(2) && !P.hiddenCols.has(3), "identifiant technique masqué, date visible");
  assert.equal(P.records()[1]["Date de la session"], "2027-01-24"); assert.equal(P.records()[0]["Date de la session"], "À convenir");
});

test("page d'envoi masquée : la confirmation part toujours ; un échec est signalé sur l'accueil, puis renvoyé par le menu", () => {
  const G = oldSheet();
  G.ctx.tidy_("2026-12-25");
  const book = (id, email) => G.post({ action: "book", requestId: id, lang: "fr", customer: { firstName: "Eva", lastName: "Zes", email, phone: "0470" }, items: [{ training: "vca-base", sessionId: "2027-01-13-vca-base", quantity: 2, participants: null }] });
  assert.equal(book("masquee-000001", "eva@exemple.be").status, "ok");
  assert.deepEqual(G.mails.map((m) => m.to), ["eva@exemple.be", "info@wisysafety.be"]);
  assert.ok(G.sheet("File d'envoi").isSheetHidden(), "elle ne réapparaît pas");
  G.ctx.tick();
  assert.match(home(G)[3][0], /E-mails de confirmation : tous partis/);
  assert.deepEqual(homeRow(G, "Demander les noms"), ["Demander les noms", "Eva Zes (13/01)", "", "", "Réservations"]);
  const q = G.sheet("File d'envoi"), last = q.getLastRow();
  q.grid[last - 1][4] = "Échec"; q.grid[last - 1][5] = 6;
  G.ctx.tick();
  assert.match(home(G)[3][0], /⚠ 1 e-mail non parti/); assert.match(homeRow(G, "E-mail non parti")[1], /^info@wisysafety\.be/);
  G.ctx.synchroniserMaintenant();
  assert.equal(G.mails.length, 3); assert.match(home(G)[3][0], /tous partis/); assert.equal(homeRow(G, "E-mail non parti"), null);
});

test("accueil : demandes sans date et messages à traiter en tête ; « Rien à faire » quand tout est en ordre ; ancienne page (1.8.0) laissée telle quelle", () => {
  const G = oldSheet();
  G.ctx.tidy_();
  assert.deepEqual(homeRow(G, "Proposer une date"), ["Proposer une date", "Alma  ·  0470 00 00 00  ·  Fibre optique", "", "", "Réservations"]);
  assert.deepEqual(homeRow(G, "Répondre"), ["Répondre", "Eva  ·  Question  ·  reçu le 16/12", "", "", "Demandes"]);
  G.sheet("Réservations").deleteRows(2, 1); G.sheet("Demandes").deleteRows(2, 1);
  const S = G.sheet("Sessions"); [5, 6].forEach((l) => { S.grid[l - 1][3] = "09:00"; });
  G.ctx.tick();
  assert.ok(homeRow(G, "✔ Rien à faire")); assert.equal(home(G)[7][3], 0);
  const O = oldSheet((d) => { d.Accueil = [["Wisy Safety : réservations des formations"], ["Cliquez sur un nom pour ouvrir la page."]]; }), old = JSON.stringify(O.sheet("Accueil").grid);
  assert.equal(O.ctx.refreshHome_(), false);
  assert.equal(JSON.stringify(O.sheet("Accueil").grid), old);
});

test("ranger : chaque participant est remis en face de SON inscription, aucune inscription perdue, lignes vides retirées", () => {
  const G = oldSheet();
  assert.equal(G.ctx.tidy_().shift, 2);
  const rows = G.sheet("Réservations").records();
  assert.deepEqual(plain(rows.map((r) => [r["Référence"], r["Demandeur"], r["Participants"], r["Langue du site"], r["Clé de requête (technique)"]])), [
    ["WSR-2026-AAAAA", "Alma", "Alma Un", "nl", "cle-a"], ["WSR-2026-BBBBB", "Bruno", "Bruno Un\nBruno Deux", "en", "cle-b"],
    ["WSR-2026-CCCCC", "Chloe", "Chloe Un", "fr", "cle-c"], ["WSR-2026-DDDDD", "Denis", "Denis Un", "fr", "cle-d"]]);
  assert.equal(G.sheet("Réservations").getLastRow(), 5); assert.equal(G.sheet("Participants").getLastRow(), 6);
  assert.deepEqual([...G.sheet("File d'envoi").hiddenRows], [2], "file d'envoi : ligne vide masquée, jamais supprimée");
  assert.equal(G.sheet("File d'envoi").getLastRow(), 3);
});

test("un participant par ligne : nouvelles inscriptions, puis anciennes à l'ouverture et par la tâche automatique", () => {
  const names = (G) => plain(G.sheet("Réservations").records().map((r) => r["Participants"]));
  ["onOpen", "tick"].forEach((run) => {
    const G = oldSheet();
    G.ctx.tidy_();
    const sheet = G.sheet("Réservations"), column = sheet.grid[0].indexOf("Participants");
    sheet.grid[2][column] = "Bruno Un · Bruno Deux";            // écrit par la version 1.9.0
    const others = () => JSON.stringify(sheet.grid.map((r) => r.filter((v, c) => c !== column)));
    const before = others();
    G.ctx[run]();
    assert.deepEqual(names(G), ["Alma Un", "Bruno Un\nBruno Deux", "Chloe Un", "Denis Un"], run);
    assert.equal(others(), before, run + " : rien d'autre ne change");
    assert.equal(G.ctx.splitNames_(), 0, "relançable sans effet");
  });
  const G = oldSheet();
  G.ctx.tidy_();
  assert.equal(G.post({ action: "book", requestId: "r-participants-ligne-1", lang: "fr",
    customer: { firstName: "Farid", lastName: "Essai", email: "farid@exemple.be", phone: "0470 00 00 01" }, billing: {},
    items: [{ training: "vca-base", sessionId: "2027-01-13-vca-base", quantity: 3,
      participants: [["Farid", "Essai"], ["Ines", "Jean-Marie"], ["=Hugo", "D'Essai"]].map((n) => ({ firstName: n[0], lastName: n[1], email: "" })) }] }).status, "ok");
  assert.equal(names(G).pop(), "Farid Essai\nInes Jean-Marie\n=Hugo D'Essai");
  assert.deepEqual(plain(G.ctx.readBookings_().rows.pop().participants), ["Farid Essai", "Ines Jean-Marie", "=Hugo D'Essai"]);
  assert.equal(G.ctx.realignBookings_(), 0, "les noms sur plusieurs lignes restent comparés à l'onglet Participants");
});

test("ranger : au moindre doute sur le décalage, les participants ne bougent pas ; une feuille bien alignée non plus", () => {
  const doubt = oldSheet((d) => { d.Participants[3][3] = "Quelqu'un"; });   // un nom ne correspond pas
  assert.equal(doubt.ctx.realignBookings_(), 0);
  assert.equal(doubt.sheet("Réservations").grid[3][13], "Alma Un", "laissé tel quel");
  const G = oldSheet();
  G.ctx.tidy_();
  const grid = JSON.stringify(G.sheets.map((s) => s.grid));
  const again = plain(G.ctx.tidy_());
  assert.deepEqual([again.shift, again.ghosts, again.added, again.tabs, again.columns], [0, 0, 0, [], []], "relançable sans effet");
  assert.equal(JSON.stringify(G.sheets.map((s) => s.grid)), grid);
});

test("ranger : une facturation saisie à la main est gardée ; les écarts restent si Outlook est branché ; « Non » ne change rien", () => {
  const G = oldSheet((d) => { d["Réservations"][2][11] = "BE0123456789"; });
  assert.ok(!plain(G.ctx.tidy_().columns).includes("N° de TVA"));
  assert.equal(G.sheet("Réservations").records()[1]["N° de TVA"], "BE0123456789");
  const O = oldSheet();
  ["MS_TENANT_ID", "MS_CLIENT_ID", "MS_CLIENT_SECRET", "MS_MAILBOX"].forEach((k) => O.props.set(k, "x"));
  O.ctx.tidy_();
  assert.ok(O.sheet("Écarts Outlook")); assert.equal(O.sheet("Journal"), null);
  const N = oldSheet(), before = JSON.stringify(N.sheets.map((s) => s.grid));
  say(N, "NO");
  assert.equal(N.ctx.rangerLaFeuille(), null);
  assert.equal(JSON.stringify(N.sheets.map((s) => s.grid)), before);
});

test("ranger : formations comme sur le site ; durée saisie et case « Réservable » jamais écrasées ; BA5, CP2, CP1 et accompagnement sans réservation", () => {
  const G = oldSheet();
  G.ctx.tidy_();
  const F = Object.fromEntries(G.sheet("Formations").records().map((r) => [r["Identifiant"], r]));
  assert.equal(Object.keys(F).length, 13);
  assert.equal(F["vca-base"]["Tarif"], "300 € TVAC"); assert.equal(F["vca-base"]["Durée"], "8 heures"); assert.equal(F["vca-base"]["Réservable en ligne"], true);
  assert.equal(F.beps["Réservable en ligne"], false, "décochée par l'équipe : reste décochée"); assert.equal(F.beps["Durée"], "15 heures");
  assert.equal(F.ba4["Page du site"], "https://wisysafety.be/formation-ba4-ba5.html");
  ["ba5", "cp2", "cp1", "accompagnement-securite"].forEach((id) => assert.equal(F[id]["Réservable en ligne"], false, id));
  const ask = (training) => G.post({ action: "book", requestId: "simple-" + training, lang: "fr", customer: { firstName: "A", lastName: "B", email: "a@exemple.be", phone: "0470" }, items: [{ training, sessionId: null, quantity: 1, participants: null }] });
  assert.equal(ask("ba5").status, "invalid"); assert.equal(ask("ba4").status, "ok");
});

test("ranger : sessions passées ou annulées masquées (jamais supprimées), nouvelle session juste sous la dernière, réservation suivante bien rangée", () => {
  const G = oldSheet();
  assert.equal(G.ctx.tidy_().hidden, 2);
  const S = G.sheet("Sessions");
  assert.deepEqual([...S.hiddenRows], [2, 4]); assert.ok(S.hiddenCols.has(1) && S.hiddenCols.has(14) && S.hiddenCols.has(15), "identifiant et colonnes Outlook masqués");
  assert.equal(S.records().filter((r) => r["Identifiant"]).length, 5);
  G.ctx.nouvelleSession();
  assert.equal(S.grid[6][8], "Ouverte", "ligne 7, sous la dernière session");
  G.ctx.afficherToutesLesSessions();
  assert.equal(S.hiddenRows.size, 0);
  G.ctx.onOpen();
  assert.deepEqual([...S.hiddenRows], [2, 4], "masquées à nouveau à la prochaine ouverture");
  const ok = G.post({ action: "book", requestId: "simple-apres-rangement", lang: "nl", customer: { firstName: "Eva", lastName: "Zes", email: "eva@exemple.be", phone: "0470" }, items: [{ training: "vca-base", sessionId: "2027-01-13-vca-base", quantity: 1, participants: [{ firstName: "Eva", lastName: "Zes" }] }] });
  assert.equal(ok.status, "ok");
  const last = G.sheet("Réservations").records().pop();
  assert.equal(last["Demandeur"], "Eva Zes"); assert.equal(last["Participants"], "Eva Zes"); assert.equal(last["Langue du site"], "nl");
  assert.equal(G.mails.length, 2);
  G.ctx.tick();
  assert.equal(homeRow(G, "mercredi 13 janvier 2027\ndans 19 jours")[2], "●●○○○  2 sur 5", "l'accueil suit les inscriptions");
});
