"use strict";
/* PAIEMENT — décision de Wisy Safety du 17/12/2026 : le paiement par virement de la VCA Base et le numéro de compte sont
   SUPPRIMÉS. La VCA Base coûte 300 € TVAC par participant (examen inclus) et se paie SUR PLACE, LE JOUR DE L'EXAMEN ; les
   autres formations se règlent sur place, le jour de la formation. Aucun paiement en ligne.
   Vérifie : le registre du site, l'absence de tout module de virement et de tout numéro de compte dans le dépôt, et le script
   de la feuille Google 1.9.0 (sur une FAUSSE feuille — tests/helpers/gas-fake.js), y compris les anciennes lignes
   « En attente de paiement » écrites par la version 1.4.0.
   `node --test tests/*.test.js` — aucune dépendance. */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { loadGas } = require("./helpers/gas-fake.js");
const T = require("../js/trainings-data.js");

const ROOT = path.join(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const exists = (f) => fs.existsSync(path.join(ROOT, f));
const plain = (x) => JSON.parse(JSON.stringify(x));
const LANGS = ["fr", "en", "nl", "af", "ar", "bg", "de", "ro", "it", "sl"];
const I18N = (() => {
  const ctx = { window: { I18N: {} } }; vm.createContext(ctx);
  fs.readdirSync(path.join(ROOT, "js")).filter((f) => /^i18n-data-.*\.js$/.test(f)).forEach((f) => vm.runInContext(read("js/" + f), ctx, { filename: f }));
  return ctx.window.I18N;
})();

/* ------------------------------------------------------------------ registre du site */
test("VCA Base : 300 € TVAC par participant, examen inclus, payée sur place le jour de l'examen", () => {
  const o = T.priceOf("vca-base");
  assert.deepEqual(o.price, { amountCents: 30000, currency: "EUR", vatIncluded: true });
  assert.equal(T.formatPrice(o.price), "300 € TVAC");
  assert.equal(o.unit, "participant");
  assert.equal(o.payment, "exam-day");
  assert.equal(T.vcaBase.exam.included, true, "examen inclus dans les 300 €");
  assert.ok(!("bankTransfer" in T), "plus de virement dans le registre");
  T.all().forEach((t) => assert.ok(["on-site", "exam-day", undefined, null].includes(t.payment), t.id + " : " + t.payment));
});

/* ------------------------------------------------------------------ aucun numéro de compte, nulle part */
const SKIP_DIR = new Set([".git", "node_modules"]);
const BINARY = /\.(png|jpe?g|webp|avif|gif|ico|woff2?|ttf|otf|eot|pdf|mp4|webm|zip)$/i;
function* files(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIR.has(e.name)) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) yield* files(p);
    else if (!BINARY.test(e.name)) yield p;
  }
}

test("aucun numéro de compte (IBAN), aucune communication structurée dans tout le dépôt (site, script, docs, archives)", () => {
  const IBAN = /\b[A-Z]{2}\d{2}(?: ?\d{4}){3,7}\b/;                 // code pays, clé, puis 3 à 7 groupes de 4 chiffres
  const IBAN_LABEL = /IBAN\s*:?\s*[A-Z]{2}\d{2}/;                    // le mot IBAN suivi d'un numéro (même collé)
  const OGM = /\+\+\+\d{3}\/\d{4}\/\d{5}\+\+\+/;                     // communication structurée belge (3/4/5 chiffres)
  const found = [];
  for (const f of files(ROOT)) {
    const text = fs.readFileSync(f, "utf8"), rel = path.relative(ROOT, f);
    [IBAN, IBAN_LABEL, OGM].forEach((re) => { const m = re.exec(text); if (m) found.push(rel + " : « " + m[0] + " »"); });
  }
  assert.deepEqual(found, [], "numéro de compte trouvé");
});

/* ------------------------------------------------------------------ plus aucun module de virement */
test("site : plus de module de virement (carte, QR code, communication structurée) ; textes « jour de l'examen » en 10 langues", () => {
  assert.ok(!exists("js/transfer.js"), "module js/transfer.js supprimé");
  fs.readdirSync(ROOT).filter((f) => f.endsWith(".html")).forEach((f) => {
    const h = read(f);
    assert.doesNotMatch(h, /transfer\.js|id="reg-transfer"|WisyTransfer/, f);
  });
  ["js/registration.js", "js/reservations.js", "js/sessions-ui.js", "js/assistant/responder.js", "scripts/build-tarifs.js", "scripts/sync-edge.js"].forEach((f) =>
    assert.doesNotMatch(read(f), /WisyTransfer|bankTransfer|"transfer"|\biban\b/i, f));
  ["css/registration.css", "css/prices.css"].forEach((f) => assert.doesNotMatch(read(f), /\.wtr|is-transfer|--transfer/, f));
  LANGS.forEach((l) => {
    const d = I18N[l];
    assert.ok(d, "langue " + l);
    const gone = Object.keys(d).filter((k) => /^tr\.|^sess\..*_tr$|^sess\.book_line_awaiting$|^(fo|reg|price|sess)\..*transfer/.test(k));
    assert.deepEqual(gone, [], l + " : clés du virement supprimées");
    ["fo.tar_pay_exam", "reg.pay_exam_note"].forEach((k) => assert.ok(d[k] && d[k].trim(), l + " · " + k));
  });
  assert.equal(I18N.fr["fo.tar_pay_exam"], "Sur place, le jour de l'examen");
  assert.match(I18N.fr["reg.pay_exam_note"], /VCA Base : vous payez sur place, le jour de l'examen/);
});

test("pages servies : la VCA Base affiche 300 € TVAC et le paiement le jour de l'examen, sans virement", () => {
  const visible = (h) => h.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<!--[\s\S]*?-->/g, " ").replace(/<[^>]+>/g, " ")
    .replace(/&#0?39;|&rsquo;/g, "'").replace(/&amp;/g, "&").replace(/\s+/g, " ");
  const vca = visible(read("formation-vca-base.html"));
  assert.match(vca, /300 € TVAC/);
  assert.match(vca, /Paiement sur place, le jour de l'examen/);
  ["formation-vca-base.html", "formations.html", "inscription.html", "article-vca-cout-financement.html", "vca-basis-opleiding.html", "agenda.html"].forEach((f) =>
    assert.doesNotMatch(visible(read(f)), /communication structurée|numéro de compte|IBAN|par virement|overschrijving/i, f));
  assert.match(visible(read("formations.html")), /Sur place, le jour de l'examen/, "tableau des tarifs");
});

/* ------------------------------------------------------------------ script de la feuille Google 1.9.0 */
const NOW = "2026-10-15T08:00:00Z";                    // jeudi 15/10/2026, 10 h à Bruxelles
const VCA = "2026-10-21-vca-base";

function sheetGas() {
  const G = loadGas("google-sheets/reservations.gs", { now: NOW, answers: [] });
  G.ctx.installer();
  const st = G.ctx.table_("Sessions");
  G.ctx.writeRowsAtFree_(st, [G.ctx.rowFor_(st, { id: VCA, training: "VCA Base", date: G.ctx.at_("2026-10-21", "12:00"), start: "09:00", end: "17:00", capacity: 2, status: "Ouverte", published: true })]);
  G.ctx.refreshAll_(); G.ctx.clearCache_();
  G.alerts.length = 0;
  return G;
}
let seq = 0;
function order(q) {
  seq++;
  return {
    action: "book", requestId: "vca-exam-req-" + String(seq).padStart(6, "0"), lang: "fr",
    customer: { firstName: "Marie", lastName: "Dupont", email: "client" + seq + "@exemple.be", phone: "0470 00 00 00" },
    items: [{ training: "vca-base", sessionId: VCA, quantity: q, participants: null }]
  };
}
const sessionOf = (G) => G.get().sessions.find((s) => s.id === VCA);
const rows = (G) => G.sheet("Réservations").records();

test("script 1.9.0 : plus de virement ni de compte ; « Paiement reçu » retiré du menu", () => {
  const src = read("google-sheets/reservations.gs");
  assert.match(src, /var VERSION = "1\.9\.0";/);
  assert.doesNotMatch(src, /TRANSFER|IBAN|BENEFICIARY|paiementRecu|transferBoxHtml_|newOgm_|paymentOut_/);
  const G = sheetGas();
  assert.ok(!("TRANSFER" in G.ctx.CONFIG));
  assert.ok(!plain(G.get({ action: "health" }).features).includes("transfer"));
  const headers = plain(G.ctx.table_("Réservations").values[0]);
  ["Montant à payer", "Communication structurée", "Paiement reçu le"].forEach((h) => assert.ok(!headers.includes(h), "colonne retirée : " + h));
});

test("script 1.9.0 : réservation VCA Base confirmée tout de suite (place prise), e-mails « sur place, le jour de la formation »", () => {
  const G = sheetGas();
  assert.equal(sessionOf(G).seatsLeft, 2);
  const r = G.post(order(1));
  assert.equal(r.status, "ok");
  assert.ok(!("payment" in r), "aucune donnée de paiement renvoyée au site");
  assert.deepEqual(plain(r.items), [{ training: "vca-base", sessionId: VCA, seats: 1, status: "confirmed" }]);
  assert.equal(sessionOf(G).seatsLeft, 1, "la place est prise dès l'inscription");
  assert.equal(rows(G)[0]["Statut"], "Confirmée");
  const client = G.mails.find((m) => m.to === "client" + seq + "@exemple.be");
  assert.match(client.subject, /^Inscription confirmée : VCA Base, 21\/10\/2026 \(WSR-/);
  assert.match(client.htmlBody, /Le paiement se fait sur place, le jour de la formation\./);
  assert.match(client.htmlBody, /pièce d'identité valide/, "VCA Base : à apporter (page formation-vca-base.html)");
  const team = G.mails.find((m) => m.to === "info@wisysafety.be");
  assert.match(team.htmlBody, /Sur place, le jour de la formation\./);
  assert.doesNotMatch(team.htmlBody, /Détail dans la feuille|onglet Réservations/, "ligne retirée le 25/12/2026");
  /* Demande de Wisy Safety du 25/12/2026 : ne plus parler de virement ni de paiement en ligne, même pour dire qu'il n'y en a pas. */
  [client, team].forEach((m) => assert.doesNotMatch(m.subject + m.htmlBody, /virement|en ligne|jour de l'examen|IBAN|BE\d{2} \d{4}|communication structurée|virement à effectuer|Paiement reçu/));
  assert.equal(G.post(order(2)).problems[0].reason, "insufficient", "jamais au-delà de la capacité");
});

test("anciennes lignes « En attente de paiement » (1.4.0) : aucune place prise ; « ✔ Confirmer » les confirme s'il reste de la place", () => {
  const G = sheetGas();
  const bt = G.ctx.table_("Réservations");
  const legacy = (ref, seats) => G.ctx.rowFor_(bt, { received: G.ctx.now_(), ref, session: VCA, training: "VCA Base", when: "21/10/2026", seats,
    status: "En attente de paiement", name: "Ancien Client", email: ref.toLowerCase() + "@exemple.be", phone: "0470 00 00 00", request: "legacy-" + ref });
  G.ctx.appendRows_(bt, [legacy("WSR-2026-OLDA1", 1), legacy("WSR-2026-OLDB2", 2)]);
  G.ctx.refreshAll_(); G.ctx.clearCache_();
  assert.equal(sessionOf(G).seatsLeft, 2, "une ancienne ligne ne prend aucune place");
  /* le site reçoit « en attente » (jamais « awaiting_payment ») pour un double envoi d'une ancienne inscription */
  const dup = G.post({ action: "book", requestId: "legacy-WSR-2026-OLDA1", lang: "fr", customer: { firstName: "A", lastName: "B", email: "a@exemple.be", phone: "0470 00 00 00" },
    items: [{ training: "vca-base", sessionId: VCA, quantity: 1, participants: null }] });
  assert.equal(dup.duplicate, true); assert.equal(dup.items[0].status, "pending");
  /* 1re ligne (1 place) : confirmée */
  const lineA = rows(G).findIndex((r) => r["Référence"] === "WSR-2026-OLDA1") + 2;
  G.sheet("Réservations").select(lineA, 1);
  G.ctx.confirmerLaReservation();
  assert.equal(rows(G).find((r) => r["Référence"] === "WSR-2026-OLDA1")["Statut"], "Confirmée");
  assert.equal(sessionOf(G).seatsLeft, 1);
  const mail = G.mails.find((m) => m.to === "wsr-2026-olda1@exemple.be");
  assert.match(mail.subject, /^Inscription confirmée : VCA Base, 21\/10\/2026/);
  assert.match(mail.htmlBody, /sur place, le jour de la formation/); assert.doesNotMatch(mail.htmlBody, /IBAN|virement|en ligne/);
  /* 2e ligne (2 places, 1 seule restante) : refusée, rien n'est changé */
  const lineB = rows(G).findIndex((r) => r["Référence"] === "WSR-2026-OLDB2") + 2;
  G.sheet("Réservations").select(lineB, 1);
  G.alerts.length = 0;
  G.ctx.confirmerLaReservation();
  assert.equal(rows(G).find((r) => r["Référence"] === "WSR-2026-OLDB2")["Statut"], "En attente de paiement");
  assert.equal(sessionOf(G).seatsLeft, 1);
  assert.match(G.alerts.join("\n"), /NON confirmé[\s\S]*il ne reste que 1 place/);
});
