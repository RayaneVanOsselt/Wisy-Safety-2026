"use strict";
/* Feuille Google simple (demande de Wisy Safety du 25/12/2026, script 1.8.0) : menu « 🧹 Ranger la feuille ».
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

test("ranger : onglets et colonnes inutiles retirés, ordre et liens de l'accueil ; le site affiche exactement la même chose", () => {
  const G = oldSheet(), before = site(G);
  assert.equal(before.length, 3);
  say(G, "YES");
  const res = plain(G.ctx.rangerLaFeuille());
  assert.deepEqual(G.sheets.map((s) => s.getName()), ["Accueil", "Réservations", "Participants", "Sessions", "Demandes", "Formations", "File d'envoi"]);
  assert.deepEqual(res.tabs, ["Journal", "Écarts Outlook"]);
  assert.deepEqual(res.columns, ["Montant à payer", "Communication structurée", "Paiement reçu le", "N° de TVA", "Adresse de facturation"]);
  assert.deepEqual(plain(G.sheet("Réservations").grid[0]).filter(Boolean), OLD_BOOKINGS.filter((h) => !res.columns.includes(h)));
  assert.deepEqual(site(G), before, "aucun changement pour les visiteurs");
  const home = G.sheet("Accueil");
  assert.deepEqual(home.grid.slice(4, 10).map((r) => r[0]), ["Réservations", "Participants", "Sessions", "Demandes", "Formations", "File d'envoi"]);
  home.grid.slice(4, 10).forEach((r, i) => assert.equal(home.links[(5 + i) + ":1"], "#gid=" + G.sheet(r[0]).getSheetId(), "lien vers " + r[0]));
  assert.equal(home.grid[4][2], "4 inscrits aux prochaines sessions, 1 demande sans date à rappeler");
  assert.deepEqual(plain(home.grid.slice(14, 18).map((r) => r.slice(0, 4))), [
    ["mercredi 30 décembre 2026", "VCA Base", "1 sur 5", "09:00 à 17:00"],
    ["mercredi 13 janvier 2027", "VCA Base", "1 sur 5", "À compléter (onglet Sessions, colonnes Début et Fin)"],
    ["dimanche 24 janvier 2027", "VCA Base", "2 sur 5", "À compléter (onglet Sessions, colonnes Début et Fin)"], ["", "", "", ""]]);
  assert.doesNotMatch(JSON.stringify(home.grid), /Alma|Bruno|Chloe|Denis|exemple\.be/, "aucun nom sur l'accueil");
  assert.match(G.alerts.pop(), /Feuille rangée/);
});

test("ranger : chaque participant est remis en face de SON inscription, aucune inscription perdue, lignes vides retirées", () => {
  const G = oldSheet();
  assert.equal(G.ctx.tidy_().shift, 2);
  const rows = G.sheet("Réservations").records();
  assert.deepEqual(plain(rows.map((r) => [r["Référence"], r["Demandeur"], r["Participants"], r["Langue du site"], r["Clé de requête (technique)"]])), [
    ["WSR-2026-AAAAA", "Alma", "Alma Un", "nl", "cle-a"], ["WSR-2026-BBBBB", "Bruno", "Bruno Un · Bruno Deux", "en", "cle-b"],
    ["WSR-2026-CCCCC", "Chloe", "Chloe Un", "fr", "cle-c"], ["WSR-2026-DDDDD", "Denis", "Denis Un", "fr", "cle-d"]]);
  assert.equal(G.sheet("Réservations").getLastRow(), 5); assert.equal(G.sheet("Participants").getLastRow(), 6);
  assert.deepEqual([...G.sheet("File d'envoi").hiddenRows], [2], "file d'envoi : ligne vide masquée, jamais supprimée");
  assert.equal(G.sheet("File d'envoi").getLastRow(), 3);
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
  assert.deepEqual([...S.hiddenRows], [2, 4]); assert.ok(S.hiddenCols.has(14) && S.hiddenCols.has(15), "colonnes Outlook masquées");
  assert.equal(S.records().filter((r) => r["Identifiant"]).length, 5);
  G.ctx.nouvelleSession();
  assert.equal(S.grid[6][8], "Ouverte", "ligne 7, sous la dernière session");
  G.ctx.afficherToutesLesSessions();
  assert.equal(S.hiddenRows.size, 0);
  const ok = G.post({ action: "book", requestId: "simple-apres-rangement", lang: "nl", customer: { firstName: "Eva", lastName: "Zes", email: "eva@exemple.be", phone: "0470" }, items: [{ training: "vca-base", sessionId: "2027-01-13-vca-base", quantity: 1, participants: [{ firstName: "Eva", lastName: "Zes" }] }] });
  assert.equal(ok.status, "ok");
  const last = G.sheet("Réservations").records().pop();
  assert.equal(last["Demandeur"], "Eva Zes"); assert.equal(last["Participants"], "Eva Zes"); assert.equal(last["Langue du site"], "nl");
  assert.equal(G.mails.length, 2);
  G.ctx.tick();
  assert.equal(G.sheet("Accueil").grid[15][2], "2 sur 5", "l'accueil suit les inscriptions");
});
