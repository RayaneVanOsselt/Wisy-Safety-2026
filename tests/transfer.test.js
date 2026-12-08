"use strict";
/* VIREMENT — VCA Base (décision de Wisy Safety du 08/12/2026) : l'inscription est enregistrée « En attente de paiement »
   SANS bloquer de place ; la place est confirmée quand Wisy Safety valide le paiement (menu « 💶 Paiement reçu »), dans
   l'ordre des paiements, s'il en reste. Script de la feuille (google-sheets/reservations.gs, sur une FAUSSE feuille Google),
   client du site (js/reservations.js), module du virement (js/transfer.js : communication structurée, QR code EPC, carte).
   `node --test tests/*.test.js` — aucune dépendance.
   Le QR code a en plus été relu par un vrai lecteur (CoreImage de macOS) le 08/12/2026 : ce test vérifie sa structure. */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { loadGas } = require("./helpers/gas-fake.js");

const ROOT = path.join(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const R = require("../js/reservations.js");
const T = require("../js/transfer.js");
const Trainings = require("../js/trainings-data.js");
const NOW = "2026-10-15T08:00:00Z";                    // jeudi 15/10/2026, 10 h à Bruxelles
const VCA = "2026-10-21-vca-base";                     // mercredi 21/10, 9 h → fin des inscriptions lundi 19/10, 9 h
const NAC = "2026-10-18-nacelle";
const plain = (x) => JSON.parse(JSON.stringify(x));

function sheetGas(opts) {
  const G = loadGas("google-sheets/reservations.gs", Object.assign({ now: NOW, answers: [] }, opts || {}));
  G.ctx.installer();
  addSession(G, "2026-10-21", "09:00", "17:00", 2);
  G.alerts.length = 0;
  return G;
}
function addSession(G, day, start, end, capacity) {
  const st = G.ctx.table_("Sessions");
  G.ctx.writeRowsAtFree_(st, [G.ctx.rowFor_(st, { id: day + "-vca-base", training: "VCA Base", date: G.ctx.at_(day, "12:00"), start, end, capacity, status: "Ouverte", published: true })]);
  G.ctx.refreshAll_(); G.ctx.clearCache_();
}
let seq = 0;
function order(items, who) {
  seq++;
  return {
    action: "book", requestId: "transfer-req-" + String(seq).padStart(6, "0"), lang: "fr",
    customer: { firstName: who || "Marie", lastName: "Dupont", email: "client" + seq + "@exemple.be", phone: "0470 00 00 00" },
    items
  };
}
const vca = (q) => ({ training: "vca-base", sessionId: VCA, quantity: q || 1, participants: null });
const sessionOf = (G, id) => G.get().sessions.find((s) => s.id === id);
const rows = (G) => G.sheet("Réservations").records();
function select(G, line) { G.sheet("Réservations").select(line, 1); }

/* ------------------------------------------------------------------ mêmes valeurs partout */
test("bénéficiaire, IBAN, délai et formations : identiques dans le registre du site et dans le script ; IBAN valide", () => {
  const G = sheetGas(), C = G.ctx.CONFIG.TRANSFER, B = Trainings.bankTransfer;
  assert.equal(B.beneficiary, "Wisy Safety ASBL", "nom EXACT du titulaire (décision du 08/12/2026)");
  assert.equal(C.BENEFICIARY, B.beneficiary); assert.equal(C.IBAN, B.iban); assert.equal(C.DAYS, B.deadlineDays);
  assert.deepEqual(plain(Object.keys(C.TRAININGS)), B.trainings);
  assert.deepEqual(B.trainings, ["vca-base"], "VCA Base seulement");
  assert.equal(C.TRAININGS["vca-base"], Trainings.vcaBase.price.amountCents, "montant = prix TVAC du registre (300 €)");
  assert.equal(Trainings.vcaBase.payment, "transfer");
  assert.ok(T.isIban(B.iban), "IBAN BE55 7350 8023 4344 : clé modulo 97 correcte");
  assert.equal(T.formatIban(B.iban), "BE55 7350 8023 4344");
});

/* ------------------------------------------------------------------ inscription : aucune place bloquée */
test("VCA Base : « En attente de paiement », AUCUNE place prise, communication structurée valide, échéance 3 jours", () => {
  const G = sheetGas();
  assert.equal(sessionOf(G, VCA).seatsLeft, 2);
  const r = G.post(order([vca(2)]));
  assert.equal(r.status, "ok");
  assert.deepEqual(plain(r.items), [{ training: "vca-base", sessionId: VCA, seats: 2, status: "awaiting_payment" }]);
  assert.equal(r.payment.method, "transfer"); assert.equal(r.payment.amountCents, 60000, "2 × 300 €");
  assert.ok(T.isOgm(r.payment.communication), "communication structurée belge valide : " + r.payment.communication);
  assert.equal(r.payment.deadline, "2026-10-18T10:00", "3 jours après l'inscription");
  assert.equal(r.payment.beneficiary, "Wisy Safety ASBL"); assert.equal(r.payment.iban, "BE55735080234344");
  assert.equal(sessionOf(G, VCA).seatsLeft, 2, "la place n'est PAS bloquée tant que le paiement n'est pas validé");
  assert.equal(sessionOf(G, VCA).status, "open");
  const b = rows(G)[0];
  assert.equal(b["Statut"], "En attente de paiement"); assert.equal(b["Montant à payer"], 600);
  assert.equal(b["Communication structurée"], r.payment.communication, "écrite comme du TEXTE (apostrophe : « +++ » n'est pas lu comme une formule)");
  assert.ok(b["Expire le"] instanceof Date);
  assert.equal(G.sheet("Sessions").records().find((s) => s["Identifiant"] === VCA)["Restantes"], 2);
  /* e-mails : instructions au client, avis à l'équipe */
  const client = G.mails.find((m) => m.to === "client" + seq + "@exemple.be");
  assert.match(client.subject, /virement à effectuer/);
  ["Wisy Safety ASBL", "BE55 7350 8023 4344", "600,00 €", r.payment.communication, "18/10/2026", "ne payez pas"].forEach((x) => assert.ok(client.htmlBody.includes(x), "e-mail client : " + x));
  assert.doesNotMatch(client.htmlBody, /sur place, le jour de la formation/, "pas de « paiement sur place » pour la VCA Base");
  const team = G.mails.find((m) => m.to === "info@wisysafety.be");
  assert.match(team.subject, /virement attendu 600,00 €/); assert.ok(team.htmlBody.includes(r.payment.communication)); assert.match(team.htmlBody, /Paiement reçu/);
});

test("plus de demandes que de places : toutes acceptées (rien n'est bloqué) ; la limite s'applique au PAIEMENT", () => {
  const G = sheetGas();
  [1, 1, 1].forEach(() => assert.equal(G.post(order([vca(1)])).status, "ok"));
  assert.equal(sessionOf(G, VCA).seatsLeft, 2);
  assert.equal(G.post(order([vca(3)])).problems[0].reason, "insufficient", "jamais plus que la capacité dans UNE demande");
  const comms = rows(G).map((b) => b["Communication structurée"]);
  assert.equal(new Set(comms).size, 3, "une communication différente par inscription");
});

test("échéance : au plus tard à la fin des inscriptions ; les autres formations restent « Confirmée » (paiement sur place)", () => {
  const G = sheetGas();
  addSession(G, "2026-10-18", "09:00", "17:00", 5);                     // fin des inscriptions : vendredi 16/10, 9 h
  const r = G.post(order([{ training: "vca-base", sessionId: "2026-10-18-vca-base", quantity: 1, participants: null },
    { training: "nacelle", sessionId: NAC, quantity: 1, participants: null }]));
  assert.equal(r.payment.deadline, "2026-10-16T09:00", "pas après la fin des inscriptions");
  assert.equal(r.payment.amountCents, 30000, "seule la VCA Base se paie par virement");
  assert.deepEqual(plain(r.items.map((i) => i.status)), ["awaiting_payment", "confirmed"]);
  assert.equal(sessionOf(G, NAC).seatsLeft, 9, "Nacelles : place réservée tout de suite (paiement sur place)");
  const client = G.mails.find((m) => /virement/.test(m.subject));
  assert.match(client.htmlBody, /Paiement des autres formations :<\/b> sur place/);
});

test("double envoi (coupure réseau) : même référence ET même virement, rien de plus", () => {
  const G = sheetGas();
  const o = order([vca(1)]);
  const a = G.post(o), b = G.post(o);
  assert.equal(b.duplicate, true); assert.equal(b.reference, a.reference);
  assert.deepEqual(plain(b.payment), plain(a.payment));
  assert.deepEqual(plain(b.items), plain(a.items));
  assert.equal(rows(G).length, 1);
});

test("délai dépassé : la tâche automatique passe l'inscription en « Expirée » (sans e-mail) ; un paiement en retard reste acceptable", () => {
  let now = new Date(NOW);
  const answers = [];
  const G = sheetGas({ now: () => now, answers });
  G.post(order([vca(1)]));
  const mails = G.mails.length;
  now = new Date(new Date(NOW).getTime() + 73 * 3600000);
  G.ctx.tick();
  assert.equal(rows(G)[0]["Statut"], "Expirée"); assert.equal(G.mails.length, mails, "aucun e-mail automatique à l'expiration");
  select(G, 2); answers.push("YES");
  G.ctx.paiementRecu();
  assert.equal(rows(G)[0]["Statut"], "Confirmée", "virement arrivé en retard, place encore libre : confirmé");
  assert.equal(sessionOf(G, VCA).seatsLeft, 1);
});

/* ------------------------------------------------------------------ 💶 Paiement reçu */
test("💶 Paiement reçu : place confirmée, date du paiement, e-mail ; session complète → les non-payés sont prévenus", () => {
  const answers = [];
  const G = sheetGas({ answers });
  const a = G.post(order([vca(1)], "Alice")), b = G.post(order([vca(1)], "Bob")), c = G.post(order([vca(1)], "Chloé"));
  const before = G.mails.length;
  select(G, 3); answers.push("YES");                                    // Bob paie en premier
  G.ctx.paiementRecu();
  let r = rows(G);
  assert.equal(r[1]["Statut"], "Confirmée"); assert.ok(r[1]["Paiement reçu le"] instanceof Date); assert.equal(r[1]["Expire le"], "");
  assert.equal(r[0]["Statut"], "En attente de paiement"); assert.equal(sessionOf(G, VCA).seatsLeft, 1);
  const paid = G.mails.slice(before).find((m) => /paiement reçu/.test(m.subject));
  assert.match(paid.htmlBody, /300,00 €/); assert.match(paid.htmlBody, /confirmée/); assert.ok(paid.htmlBody.includes(b.reference));
  select(G, 4); answers.push("YES");                                    // Chloé paie : la session est complète
  G.ctx.paiementRecu();
  r = rows(G);
  assert.equal(r[2]["Statut"], "Confirmée"); assert.equal(sessionOf(G, VCA).status, "full");
  assert.equal(r[0]["Statut"], "Expirée", "Alice n'a pas payé : inscription expirée…");
  assert.match(r[0]["Notes"], /Session complète/);
  const full = G.mails.find((m) => /session complète/.test(m.subject));
  assert.ok(full, "…et prévenue par e-mail"); assert.match(full.htmlBody, /Ne faites pas le virement/); assert.ok(full.htmlBody.includes(a.reference));
  assert.match(full.htmlBody, /agenda\.html\?formation=vca-base/);
  /* Alice paie quand même : aucune place → refus clair au propriétaire, rien n'est confirmé */
  select(G, 2); answers.push("YES");
  G.ctx.paiementRecu();
  assert.equal(rows(G)[0]["Statut"], "Expirée");
  assert.match(G.alerts[G.alerts.length - 1], /NON confirmé[\s\S]*session complète[\s\S]*remboursez/);
  assert.equal(sessionOf(G, VCA).seatsLeft, 0, "jamais au-delà de la capacité");
  assert.ok(c.reference);
});

test("💶 Paiement reçu sur une ligne qui n'attend pas de virement : message, rien ne change", () => {
  const G = sheetGas();
  G.post(order([{ training: "nacelle", sessionId: NAC, quantity: 1, participants: null }]));
  select(G, 2);
  G.ctx.paiementRecu();
  assert.match(G.alerts[0], /En attente de paiement/);
  assert.equal(rows(G)[0]["Statut"], "Confirmée");
});

test("session annulée : les inscrits qui n'ont pas payé sont prévenus de NE PAS faire le virement", () => {
  const G = sheetGas();
  G.post(order([vca(1)]));
  const sline = G.sheet("Sessions").records().findIndex((s) => s["Identifiant"] === VCA) + 2;
  G.sheet("Sessions").select(sline, 1);
  G.ctx.SpreadsheetApp.getUi().alert = (...x) => { G.alerts.push(x.join(" | ")); return "YES"; };
  G.ctx.annulerLaSession();
  assert.equal(rows(G)[0]["Statut"], "Annulée");
  const m = G.mails.find((x) => /session annulée/.test(x.subject));
  assert.match(m.htmlBody, /Ne faites pas le virement/);
});

/* ------------------------------------------------------------------ client du site */
test("client : le virement de la réponse est vérifié (montant entier, communication et clé modulo 97) ; sinon ignoré", () => {
  const ok = R.normalizeBook({ status: "ok", reference: "WSR-2026-ABCDE", items: [{ training: "vca-base", sessionId: VCA, seats: 1, status: "awaiting_payment" }],
    payment: { method: "transfer", amountCents: 30000, communication: "+++090/9337/55493+++", deadline: "2026-10-18T10:00", iban: "XX" } });
  assert.equal(ok.items[0].status, "awaiting_payment");
  assert.deepEqual(ok.payment, { method: "transfer", amountCents: 30000, communication: "+++090/9337/55493+++", deadline: "2026-10-18T10:00" }, "l'IBAN de la réponse n'est jamais repris");
  assert.equal(R.normalizeBook({ status: "ok", items: [], payment: { method: "transfer", amountCents: 30000, communication: "+++090/9337/55494+++" } }).payment, null, "mauvaise clé");
  assert.equal(R.normalizeBook({ status: "ok", items: [], payment: { method: "transfer", amountCents: 300.5, communication: "+++090/9337/55493+++" } }).payment, null);
  assert.equal(R.normalizeBook({ status: "ok", items: [], payment: { method: "card", amountCents: 30000, communication: "+++090/9337/55493+++" } }).payment, null);
});

/* ------------------------------------------------------------------ module js/transfer.js */
test("communication structurée : format +++123/4567/89012+++ et clé modulo 97 (0 → 97)", () => {
  assert.ok(T.isOgm("+++090/9337/55493+++"));
  assert.ok(!T.isOgm("+++090/9337/55494+++"));
  assert.ok(!T.isOgm("090/9337/55493"));
  const G = sheetGas(), used = {};
  for (let i = 0; i < 300; i++) { const o = G.ctx.newOgm_(used); assert.ok(T.isOgm(o), o); assert.ok(!used[o]); used[o] = true; assert.ok(G.ctx.isOgm_(o)); }
  assert.equal(G.ctx.ogmCheck_("0000000097"), 97, "reste 0 → 97");
});

test("QR code EPC : texte normalisé (BCD/002/UTF-8/SCT, sans BIC, montant, communication), niveau M, version ≤ 13", () => {
  const p = T.epcPayload({ beneficiary: "Wisy Safety ASBL", iban: "BE55 7350 8023 4344", amountCents: 30000, text: "+++090/9337/55493+++" });
  assert.equal(p, "BCD\n002\n1\nSCT\n\nWisy Safety ASBL\nBE55735080234344\nEUR300.00\n\n\n+++090/9337/55493+++");
  const m = T.qrMatrix(p);
  assert.equal(m.length, 37, "81 octets → version 5 (37 × 37)");
  /* motifs de repérage aux trois coins + module sombre fixe */
  [[0, 0], [0, 30], [30, 0]].forEach(([y, x]) => { assert.equal(m[y][x], true); assert.equal(m[y + 1][x + 1], false); assert.equal(m[y + 3][x + 3], true); });
  assert.equal(m[37 - 8][8], true, "module sombre");
  assert.throws(() => T.qrMatrix("x".repeat(400)), /trop long/, "jamais au-delà de la version 13 (règle EPC)");
  const svg = T.qrSvg(p, "QR <test>");
  assert.match(svg, /^<svg class="wtr-qr__svg" viewBox="0 0 45 45"/); assert.match(svg, /aria-label="QR &lt;test&gt;"/);
});

test("carte « Dernière étape » : montant, IBAN, communication, échéance, QR ; tout est échappé ; libellés traduisibles", () => {
  const pay = T.normalize({ amountCents: 30000, communication: "+++090/9337/55493+++", deadline: "2026-10-18T10:00" }, Trainings.bankTransfer);
  assert.deepEqual(pay, { amountCents: 30000, communication: "+++090/9337/55493+++", deadline: "2026-10-18T10:00", beneficiary: "Wisy Safety ASBL", iban: "BE55 7350 8023 4344" });
  assert.equal(T.normalize({ amountCents: 30000, communication: "nope" }, Trainings.bankTransfer), null);
  const html = T.cardHtml(pay, (k, fb) => fb, "fr-BE");
  ["Wisy Safety ASBL", "BE55 7350 8023 4344", "+++090/9337/55493+++", "dimanche 18 octobre", "wtr-qr__svg", 'data-wtr-copy="BE55735080234344"', 'data-wtr-copy="300,00"'].forEach((x) => assert.ok(html.includes(x), x));
  assert.match(html, /300,00\s€/);
  ["tr.title", "tr.k_iban", "tr.k_comm", "tr.step1", "tr.qr", "tr.copy"].forEach((k) => assert.ok(html.includes('data-i18n="' + k + '"'), k));
  ["k-benef", "k-iban", "k-amount", "k-comm"].forEach((k) => assert.ok(html.includes('<dt id="wtr-tr-' + k + '">') && html.includes('aria-describedby="wtr-tr-' + k + '"'), "bouton « Copier » décrit par son libellé : " + k));
  const evil = T.cardHtml(Object.assign({}, pay, { beneficiary: "<img src=x onerror=alert(1)>" }), (k, fb) => fb, "fr-BE");
  assert.doesNotMatch(evil, /<img/, "jamais de HTML injecté");
});

test("inscription : la carte du virement est branchée (conteneur, script chargé AVANT le moteur, mode « transfer » de l'étape 4)", () => {
  const html = read("inscription.html"), js = read("js/registration.js");
  assert.match(html, /<div id="reg-transfer" class="reg-transfer" hidden><\/div>/);
  assert.ok(html.indexOf('src="js/transfer.js"') < html.indexOf('src="js/registration.js"'));
  assert.match(js, /transfer: \{ label: "sess\.step_booking", sub: "sess\.s4_sub_tr"/);
  assert.match(js, /showTransfer\(pay\)/);
  assert.match(read("css/registration.css"), /\.wtr__amount/);
});

test("10 langues : tous les textes du virement existent, et plus aucun « paiement sur place » pour la VCA Base", () => {
  const ctx = { window: {} }; ctx.self = ctx.window;
  const vm = require("node:vm");
  ["js/i18n-data-vca.js", "js/i18n-data-inscription.js", "js/i18n-data-sessions.js", "js/i18n-data-art-cost.js"].forEach((f) => vm.runInNewContext(read(f), ctx));
  const I = ctx.window.I18N;
  const keys = ["tr.eyebrow", "tr.title", "tr.before", "tr.k_benef", "tr.k_iban", "tr.k_amount", "tr.k_comm", "tr.copy", "tr.copied", "tr.qr_alt", "tr.qr", "tr.comm_warn", "tr.step1", "tr.step2", "tr.step3", "tr.mail",
    "sess.s4_sub_tr", "sess.book_title_tr", "sess.book_desc_tr", "sess.book_action_tr", "sess.journey_s_tr", "sess.book_status_tr", "sess.book_ok_tr", "sess.book_sent_btn_tr", "sess.book_line_awaiting", "sess.indicative_tr",
    "reg.settle_transfer", "reg.pay_transfer_note", "reg.pay_others_note"];
  ["fr", "en", "nl", "af", "ar", "bg", "de", "ro", "it", "sl"].forEach((l) => {
    keys.forEach((k) => assert.ok(I[l][k] && I[l][k].trim(), l + " · " + k));
    ["{ref}"].forEach((ph) => assert.ok(I[l]["sess.book_ok_tr"].includes(ph), l + " · {ref}"));
    ["{training}", "{n}", "{date}"].forEach((ph) => assert.ok(I[l]["sess.book_line_awaiting"].includes(ph), l + " · " + ph));
  });
  ["vca.hero_c3", "vca.gl_pay_v", "vca.gl_note", "vca.faq_3_a", "vca.faq_16_a", "vca.cta_incl2", "vca.ld_ev_desc", "a1.tarif_p2"].forEach((k) =>
    assert.doesNotMatch(I.fr[k], /sur place/, "VCA Base payée par virement : " + k));
});
