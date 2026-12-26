"use strict";
/* Recherche du site (js/search.js) — refonte VCA Base : groupes Articles et Sessions, accès rapides, état de chargement,
   groupes nommés pour les lecteurs d'écran, tarif issu du registre, traductions dans les 10 langues.
   Le composant vit dans le navigateur : ces tests vérifient son câblage et ses données (sans DOM).
   `node --test tests/*.test.js` — aucune dépendance. */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const Site = require("../js/site-content.js");

const ROOT = path.join(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const SRC = read("js/search.js");
const LANGS = ["fr", "en", "nl", "af", "ar", "bg", "de", "ro", "it", "sl"];
const I18N = (() => { const ctx = { window: {} }; ["common", "search", "formations"].forEach((n) => vm.runInNewContext(read("js/i18n-data-" + n + ".js"), ctx)); return ctx.window.I18N; })();

test("registre : les articles (VCA Base + fiches 2026-10-01) sont indexés comme « articles » (groupe à part), avec titres et descriptions traduits", () => {
  const arts = Site.pages().filter((p) => p.kind === "article");
  ["article-vca-cout-financement.html", "article-vca-erreurs-examen.html", "article-fibre-parcours-professionnels.html", "article-fibre-devenir-expert.html",
    "formation-vca-ligne-hierarchique.html#article-communication-hierarchique", "formation-diisocyanates.html#article-diisocyanates-reglementation"]
    .forEach((u) => assert.ok(arts.some((a) => a.url === u), "article indexé : " + u));
  assert.equal(arts.length, 14, "2 articles VCA Base + 3 VCA Ligne hiérarchique + 3 diisocyanates + 2 fibre optique + 4 en français (26/12/2026)");
  arts.forEach((a) => LANGS.forEach((l) => { assert.ok(I18N[l][a.titleKey], l + " " + a.titleKey); assert.ok(I18N[l][a.descKey], l + " " + a.descKey); }));
  assert.match(SRC, /\(p\.kind === "article" \? ARTICLES : PAGES\)\.push/, "les articles ne se mélangent pas aux pages");
  assert.match(SRC, /groupHTML\(t\("search\.group_articles"\)/);
});

test("groupes de résultats nommés (WAI-ARIA) : role=group + aria-labelledby → en-tête ; résultats annoncés ; ESC / flèches / Entrée conservés", () => {
  assert.match(SRC, /role="group" aria-labelledby="' \+ gid/);
  assert.match(SRC, /class="wsy-search__grouphd" id="' \+ gid/);
  assert.match(SRC, /role="combobox" aria-autocomplete="list"/); assert.match(SRC, /aria-controls="wsy-search-listbox"/);
  assert.match(SRC, /case "Escape"/); assert.match(SRC, /case "ArrowDown"/); assert.match(SRC, /case "ArrowUp"/); assert.match(SRC, /case "Enter"/);
  assert.match(SRC, /aria-activedescendant/); assert.match(SRC, /announce\(total \+ " " \+ t\("search\.results_word"\)\)/);
  assert.match(SRC, /e\.key === "\/"/, "raccourci « / » + ⌘K / Ctrl+K");
});

test("sessions : chargées À LA DEMANDE (jamais sur le chemin critique), lues dans WisySessions, lien = inscription à CETTE session", () => {
  assert.match(SRC, /function ensureSessions\(\)/);
  assert.match(SRC, /input\.addEventListener\("focus", function \(\) \{ ensureExtras\(\); ensureSessions\(\);/);
  assert.match(SRC, /W\.upcoming\(W\.peek\(\)\)/);
  assert.match(SRC, /full \? "agenda\.html" : W\.signupUrl\(s, s\.training\)/, "session complète → agenda ; sinon inscription formation + session");
  ["formation-vca-base.html", "agenda.html", "inscription.html", "index.html"].forEach((f) => assert.doesNotMatch(read(f), /<script[^>]+js\/sessions\.js[^>]*>[\s\S]*?js\/search\.js/, "sessions.js ne précède pas search.js sur le chemin critique de " + f));
  assert.doesNotMatch(SRC, /\b20[2-9]\d-\d{2}-\d{2}\b/, "aucune date dans le code de la recherche");
});

test("état de chargement : « Chargement… » plutôt que « Aucun résultat » tant que le Centre d'aide / les sessions arrivent", () => {
  assert.match(SRC, /extras === "loading" \|\| sessionsState === "loading"/);
  assert.match(SRC, /t\("search\.loading"\)/);
  LANGS.forEach((l) => assert.ok(I18N[l]["search.loading"], l));
});

test("accès rapides (état vide) : VCA Base, prix, dates, examen, adresse — des OPTIONS navigables au clavier ; ancres existantes", () => {
  const vca = read("formation-vca-base.html");
  ["pop_vca", "pop_price", "pop_dates", "pop_exam", "pop_address"].forEach((k) => {
    assert.ok(SRC.includes('"search.' + k + '"'), k);
    LANGS.forEach((l) => assert.ok(I18N[l]["search." + k], l + " " + k));
  });
  [["#apercu", "apercu"], ["#disponibilites", "disponibilites"], ["#examen", "examen"]].forEach(([a, id]) => { assert.ok(SRC.includes('"' + a + '"'), a); assert.match(vca, new RegExp('id="' + id + '"')); });
  assert.match(SRC, /itemHTML\(\{ icon: IC\[q\.icon\], title: esc\(t\(q\.labelKey\)\), href: q\.href\s*[,}]/, "chaque accès rapide est une option (role=option)");
});

test("tarif : celui du registre dans les résultats (« 300 € TVAC / personne », mention TVA traduite) — TVA comprise uniquement, jamais hors TVA", () => {
  /* Décision du 10/12/2026 : tous les prix sont TVA comprise ; aucune mention « HTVA » (la clé price.vat_excl n'existe plus). */
  const T = require("../js/trainings-data.js");
  const f = Site.formation("vca-base");
  assert.equal(f.priceLabel, T.formatPrice(T.vcaBase.price)); assert.ok(!f.pricePending); assert.equal(f.priceUnit, "participant"); assert.equal(f.price.vatIncluded, true);
  assert.match(SRC, /price: f\.price, priceLabel: f\.priceLabel, priceUnit: f\.priceUnit, pricePending: f\.pricePending === true/);
  assert.match(SRC, /perPerson\(f\) \? \[esc\(perPerson\(f\)\)\] : \[\]/, "liste : même rendu que l'aperçu");
  assert.match(SRC, /p && p\.vatIncluded === true \? \(P \? P\.amount\(p\.amountCents, L\)/, "montant affiché seulement s'il est TVA comprise, au format de la langue");
  assert.doesNotMatch(SRC, /vat_excl|HTVA/, "jamais de mention hors TVA");
  LANGS.forEach((l) => { assert.ok(I18N[l]["price.vat_incl"], l + " price.vat_incl"); assert.equal(I18N[l]["price.vat_excl"], undefined, l + " : plus de « hors TVA »"); });
  assert.equal(I18N.fr["price.vat_incl"], "TVAC");
  LANGS.forEach((l) => { assert.ok(I18N[l]["search.per_person"], l + " search.per_person"); assert.ok(I18N[l]["price.unit_day"], l + " price.unit_day"); });
  Site.formations().filter((x) => x.price).forEach((x) => {
    assert.equal(x.price.vatIncluded, true, x.id + " : TVA comprise");
    assert.ok(["participant", "day"].includes(x.priceUnit), x.id + " : unité du registre");
  });
  assert.equal(Site.formation("fibre-optique").priceUnit, "day", "fibre : tarif par jour de formation");
});

test("mots-clés de recherche : prix / examen / adresse dans plusieurs langues (dont bulgare et arabe) ; aucun mot de prix côté assistant", () => {
  const kw = Site.formation("vca-base").searchKeywords;
  ["prix", "tarif", "price", "prijs", "preis", "prezzo", "examen", "exam", "esame", "цена", "изпит", "سعر", "امتحان"].forEach((w) => assert.ok(kw.includes(w), "mot-clé de recherche : " + w));
  assert.ok(!Site.formation("vca-base").keywords.some((k) => /\b(prix|tarif)\b/.test(k)), "les mots de prix ne désignent pas la VCA Base pour l'assistant");
  assert.ok(!Site.formation("nacelle").searchKeywords.includes("prix"));
});

test("traductions : tous les libellés des nouveaux groupes existent dans les 10 langues (variable {n} conservée)", () => {
  ["search.group_articles", "search.group_sessions", "search.session_seats", "search.session_full", "search.sessions_all", "search.popular", "search.loading", "search.per_person"].forEach((k) =>
    LANGS.forEach((l) => assert.ok(I18N[l][k] && I18N[l][k].trim(), l + " " + k)));
  LANGS.forEach((l) => assert.ok(I18N[l]["search.session_seats"].includes("{n}"), l + " : {n}"));
  assert.match(SRC, /t\("search\.session_seats"\)\.replace\("\{n\}", s\.seatsLeft\)/);
});
