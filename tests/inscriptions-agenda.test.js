"use strict";
/* Les inscriptions passent par l'AGENDA (décision de Wisy Safety du 07/12/2026).

   • Les boutons « S'inscrire » d'une formation qui a des sessions planifiées mènent à l'agenda filtré sur elle
     (agenda.html?formation=<id>#sessions-a-venir) : on choisit une date, PUIS on s'inscrit à cette session.
   • Sans date ouverte pour la formation, l'agenda le dit et propose une demande (inscription « date à convenir »).
   • Le formulaire exige une date quand la formation a des sessions réservables ; « Date à convenir » ne reste
     possible que pour les formations sans session publiée (BEPS, fibre, VCA ligne hiérarchique, VCA Entreprise).
   • La page Inscription sort de Google (noindex, hors sitemap) : tests/seo.test.js.
   `node --test tests/*.test.js` — aucune dépendance. */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { loadGas } = require("./helpers/gas-fake.js");

const ROOT = path.join(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const LANGS = ["fr", "en", "nl", "af", "ar", "bg", "de", "ro", "it", "sl"];
const Site = require("../js/site-content.js");
const Trainings = require("../js/trainings-data.js");
const agendaUrl = (id) => "agenda.html?formation=" + id + "#sessions-a-venir";

/* Formations que le planning de la feuille ouvre en sessions (google-sheets/reservations.gs, PLANNING). */
const PLANNED = (() => {
  const G = loadGas("google-sheets/reservations.gs", { now: "2026-12-07T09:00:00Z", answers: [] });
  const P = G.ctx.PLANNING, ids = new Set();
  Object.keys(P.WEEK).forEach((d) => P.WEEK[d].forEach((id) => ids.add(id)));
  P.CYCLES.forEach((c) => ids.add(c.training));
  return ids;
})();
const i18n = (...files) => { const ctx = { window: {} }; files.forEach((n) => vm.runInNewContext(read("js/i18n-data-" + n + ".js"), ctx)); return ctx.window.I18N; };

/* ------------------------------------------------------------------ boutons « S'inscrire » */
test("formations à sessions planifiées : « S'inscrire » = agenda filtré ; sans session : inscription « date à convenir »", () => {
  assert.ok(PLANNED.has("vca-base") && PLANNED.has("nacelle"), "le planning ouvre bien VCA Base et Nacelles");
  Site.formations().forEach((f) => {
    if (f.sessionIds) { assert.ok(f.sessionIds.every((id) => PLANNED.has(id)), f.id); assert.equal(f.signupUrl, agendaUrl(f.sessionIds[0]), f.id + " : sessions portées par « " + f.sessionIds[0] + " »"); return; }
    if (PLANNED.has(f.id)) assert.equal(f.signupUrl, agendaUrl(f.id), f.id + " : sessions planifiées → agenda filtré");
    else assert.equal(f.signupUrl, "inscription.html?formation=" + f.id, f.id + " : aucune session → demande « date à convenir »");
  });
  ["vca-base", "nacelle", "diisocyanates", "conseiller-prevention"].forEach((id) => assert.equal(Trainings.get(id).signupUrl, agendaUrl(id), "registre : " + id));
});

test("pages du site : plus aucun lien direct vers le formulaire pour une formation à sessions (en-tête, menus, CTA, articles)", () => {
  const pages = fs.readdirSync(ROOT).filter((f) => f.endsWith(".html") && !["404.html", "inscription.html"].includes(f));
  const planned = [...PLANNED].join("|");
  pages.forEach((f) => {
    const html = read(f);
    assert.doesNotMatch(html, new RegExp('href="inscription\\.html\\?formation=(' + planned + ')"'), f + " : lien direct vers le formulaire");
    /* « S'inscrire » sans formation (en-tête, menu mobile, pied de page) → les sessions de l'agenda */
    const bare = [...html.matchAll(/<[^>]*href="inscription\.html"[^>]*>/g)].map((m) => m[0]);
    if (f === "politique-de-confidentialite.html") assert.deepEqual(bare, ['<a href="inscription.html">'], "exception : la page où les données sont collectées");
    else if (f === "agenda.html") assert.deepEqual(bare, ['<a class="ag-link" data-ag-sess-note-link href="inscription.html">'], "exception : la demande « date à convenir » du message de l'agenda");
    else assert.deepEqual(bare, [], f + " : lien « S'inscrire » vers le formulaire");
  });
  const idx = read("index.html");
  assert.match(idx, /<a class="btn btn--cta" href="agenda\.html#sessions-a-venir" data-i18n="header\.book">Réserver une place<\/a>/, "menu mobile → sessions de l'agenda");
  assert.match(idx, /<a class="btn btn--cta header-book" href="agenda\.html#sessions-a-venir">/, "en-tête → sessions de l'agenda");
});

test("Centre d'aide et assistant : « comment s'inscrire ? » mène à l'agenda (10 langues)", () => {
  const FAQ = require("../js/faq-data.js");
  assert.deepEqual(FAQ.ACTIONS.inscription, { label: "Choisir une date dans l'agenda", href: "agenda.html#sessions-a-venir" });
  const it = FAQ.items().find((x) => x.id === "faq-inscription-comment");
  assert.match(it.answer, /^Choisissez d'abord une date dans l'agenda des sessions/);
  assert.doesNotMatch(it.answer, /page Inscription/, "plus de renvoi vers la page Inscription");
  assert.match(read("js/assistant/responder.js"), /if \(a === "agenda" \|\| a === "inscription"\) \{ var ag = agendaCard\(\);/, "carte de l'assistant → agenda");
  LANGS.filter((l) => l !== "fr").forEach((l) => {
    const src = read("js/faq-i18n/faq-" + l + ".js");
    const block = src.slice(src.indexOf('"faq-inscription-comment"'), src.indexOf('"faq-inscription-prerequis"'));
    assert.ok(block.length > 50, l + " : réponse traduite présente");
  });
});

/* ------------------------------------------------------------------ agenda : filtre d'adresse + message */
test("agenda : ?formation=<id> filtre la liste (identifiant du registre seulement) ; sans date ouverte → message + demande", () => {
  const html = read("agenda.html"), js = read("js/agenda.js");
  assert.match(html, /<div class="ag-sessions reveal" id="sessions-a-venir" data-ag-sessions/, "ancre des boutons « S'inscrire »");
  assert.match(html, /<p class="ag-sessions__note" data-ag-sess-note role="status" hidden><span data-ag-sess-note-text><\/span> <a class="ag-link" data-ag-sess-note-link href="inscription\.html">/, "message masqué par défaut, annoncé poliment");
  assert.match(js, /new URLSearchParams\(location\.search\)\.get\("formation"\)/);
  assert.match(js, /if \(asked && \/\^\[a-z0-9-\]\{1,40\}\$\/\.test\(asked\) && formationOf\(asked\)\) \{ requested = asked; filter = asked; \}/, "identifiant borné ET connu du registre");
  assert.match(js, /\.textContent =\s*t\("ag\.sess_none_for"/, "message écrit en texte (jamais en HTML)");
  assert.match(js, /setAttribute\("href", "inscription\.html\?formation=" \+ encodeURIComponent\(requested\)\)/, "lien de demande encodé");
  assert.doesNotMatch(js, /innerHTML[^;]*(asked|requested|location)/, "rien de l'adresse n'est injecté en HTML");
  assert.match(read("css/agenda.css"), /\.ag-sessions \{[^}]*scroll-margin-top: var\(--ag-hh, 9\.5rem\)/, "l'ancre arrive sous l'en-tête collant");
  const I = i18n("agenda");
  LANGS.forEach((l) => {
    assert.match(I[l]["ag.sess_none_for"], /\{training\}/, l + " : nom de la formation dans le message");
    assert.ok(I[l]["ag.sess_request"], l + " : lien « Demander une date »");
  });
});

/* ------------------------------------------------------------------ formulaire : date obligatoire */
test("inscription : date OBLIGATOIRE quand la formation a des sessions réservables (étape 1, envoi, réservation)", () => {
  const js = read("js/registration.js");
  assert.match(js, /function missingSessions\(\) \{\s*return selectedIds\(\)\.filter\(function \(id\) \{ return !sessionOf\(id\) && sessionsFor\(id\)\.length > 0; \}\);/,
    "manquante = formation avec sessions réservables, aucune choisie (sans session publiée : date à convenir)");
  assert.match(js, /return selectedIds\(\)\.length > 0 && !over\.length && !missing\.length;/);
  assert.equal((js.match(/if \(!validateStep\(1, false\)\) \{ goToStep\(1\); validateStep\(1, true\); return; \}/g) || []).length, 2, "garde-fou à l'envoi : demande ET réservation");
  /* liste des sessions : « Choisissez une date » (désactivé), plus de « Date à convenir » ; requise et signalée */
  const picker = js.slice(js.indexOf("function sessionPickerHtml"), js.indexOf("\n  }\n", js.indexOf("function sessionPickerHtml")));
  assert.match(picker, /'<option value="" disabled' \+ \(cur \? "" : " selected"\) \+ ">" \+ escapeHtml\(t\("sess\.pick_required", "Choisissez une date"\)\)/);
  assert.doesNotMatch(picker, /sess\.pick_none/, "« Date à convenir » n'est plus proposée quand des sessions existent");
  assert.match(picker, /data-session-select="' \+ id \+ '" required' \+ \(cur \? "" : ' aria-invalid="true"'\)/);
  assert.match(js, /' <a href="' \+ escapeAttr\(agendaHref\(id\)\) \+ '">' \+ escapeHtml\(t\("reg\.session_see_agenda", "Voir l'agenda"\)\)/, "lien échappé vers l'agenda filtré");
  assert.match(js, /function agendaHref\(regId\) \{ return "agenda\.html\?formation=" \+ encodeURIComponent\(siteIdOf\(regId\)\) \+ "#sessions-a-venir"; \}/);
  assert.match(read("css/registration.css"), /\.reg-line__select\[aria-invalid="true"\] \{ border-color: #9A6700; \}/);
  const I = i18n("sessions", "inscription");
  LANGS.forEach((l) => {
    ["sess.pick_required", "reg.session_note_gone_pick", "reg.session_pick_hint", "reg.session_see_agenda"].forEach((k) => assert.ok(I[l][k], l + " · " + k));
    assert.match(I[l]["reg.session_required"], /\{training\}/, l + " : nom de la formation dans l'alerte");
    assert.notEqual(I[l]["sess.pick_required"], I[l]["sess.pick_none"], l + " : « Choisissez une date » ≠ « Date à convenir »");
  });
});
