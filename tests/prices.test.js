"use strict";
/* Prix du site — grille de Wisy Safety (09/12/2026, réduite le 17/12/2026 à la VCA Base et aux Nacelles) et règle du 10/12/2026 :
   TOUS les prix sont TVA comprise (« TVAC » / « TVA comprise »), AUCUN montant hors TVA n'est affiché, nulle part.
   Source unique des montants : js/trainings-data.js ; affichage : js/prices.js ; texte des pages : scripts/build-prices.js.
   `node --test tests/` (aucune dépendance). */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const T = require("../js/trainings-data.js");
const Prices = require("../js/prices.js");
const PriceText = require("../scripts/build-prices.js");

const ROOT = path.join(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const LANGS = ["fr", "en", "nl", "af", "ar", "bg", "de", "ro", "it", "sl"];
const PAGES = fs.readdirSync(ROOT).filter((f) => f.endsWith(".html"));
const decode = (s) => s.replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&euro;/g, "€");
const visible = (html) => decode(html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<!--[\s\S]*?-->/g, " ").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ");
/* Dictionnaires du site (mêmes fichiers que le navigateur). */
const I18N = (() => {
  const ctx = { window: { I18N: {} } }; vm.createContext(ctx);
  fs.readdirSync(path.join(ROOT, "js")).filter((f) => /^i18n-data-.*\.js$/.test(f)).forEach((f) => vm.runInContext(read("js/" + f), ctx, { filename: f }));
  return ctx.window.I18N;
})();
const dictOf = (L) => (k) => I18N[L][k];
const PRICED = T.all().map((t) => t.id).concat(["ba4", "peb-brussels", "peb-wallonia"]).filter((id) => T.priceOf(id).price);

test("registre : grille de Wisy Safety (17/12/2026) — seules la VCA Base et les Nacelles ont un prix, TVA comprise", () => {
  /* Décision de Wisy Safety du 17/12/2026 : « tu gardes que le prix de la formation VCA et la formation nacelles ». */
  const GRID = { "vca-base": 30000, "nacelle": 32900 };
  assert.deepEqual(PRICED.slice().sort(), Object.keys(GRID).sort(), "offres à prix publié");
  Object.keys(GRID).forEach((id) => {
    const o = T.priceOf(id);
    assert.deepEqual(o.price, { amountCents: GRID[id], currency: "EUR", vatIncluded: true }, id);
    assert.equal(o.unit, "participant", id + " : unité");
  });
  ["vca-hierarchique", "ba4", "beps", "diisocyanates", "conseiller-prevention", "fibre-optique", "peb-brussels", "peb-wallonia"].forEach((id) => {
    assert.equal(T.priceOf(id).price, null, id + " : sur devis");
    assert.equal(Prices.label(id, "fr"), "Sur devis", id + " : « Sur devis » affiché");
  });
  assert.equal(T.priceOf("fibre-optique").unit, "day", "fibre : unité journalière conservée si un prix revient");
  assert.equal(T.priceOf("vca-entreprise").price, null, "VCA Entreprise : sur devis");
  assert.equal(Prices.label("vca-entreprise", "fr"), "Sur devis");
  assert.equal(Prices.label("coordination", "fr"), "Sur devis", "WiSy Coordination : sur devis");
  /* durées de la grille */
  assert.equal(T.vcaBase.durationDays, 1); assert.equal(T.vcaLigneHierarchique.durationDays, 2); assert.equal(T.nacelles.durationDays, 1);
  assert.equal(T.ba4.durationDays, 1); assert.equal(T.beps.durationHours, 15); assert.equal(T.diisocyanates.durationDays, 1);
  assert.equal(T.conseillerPrevention.durationDays, 7); assert.equal(T.fibreOptique.durationDays, 5); assert.equal(T.peb.brussels.approxDays, 5); assert.equal(T.peb.wallonia.approxDays, 7);
  assert.equal(T.vcaLigneHierarchique.exam.included, true, "VOL-VCA : examen inclus");
  /* VCA Base (décision de Wisy Safety du 17/12/2026) : 300 € TVAC, payée sur place le jour de l'examen. Plus de virement :
     aucun numéro de compte dans le registre ni dans le script Google. */
  assert.equal(T.priceOf("vca-base").payment, "exam-day");
  assert.ok(!("bankTransfer" in T), "plus de virement dans le registre");
  assert.doesNotMatch(read("google-sheets/reservations.gs"), /TRANSFER|IBAN|BENEFICIARY/, "script Google : plus de virement ni de compte");
  assert.ok(!("formatPriceExclVat" in T) && !("vatExcludedCents" in T), "aucun calcul hors TVA");
});

test("js/prices.js : rendu dans la langue (montant + mention TVA traduite) ; sans prix TVA comprise → « Sur devis »", () => {
  assert.equal(Prices.label("vca-base", "fr"), "300 € TVAC");
  assert.equal(Prices.label("vca-base", "en", dictOf("en")), "€300 incl. VAT");
  assert.equal(Prices.label("vca-base", "nl", dictOf("nl")), "€ 300 incl. btw");
  assert.equal(Prices.label("nacelle", "fr"), "329 € TVAC");
  assert.equal(Prices.label("fibre-optique", "fr"), "Sur devis", "fibre : sur devis depuis le 17/12/2026");
  assert.equal(Prices.full("vca-base", "fr"), "<b>300 €</b> TVAC");
  assert.equal(Prices.fill("{price:nacelle} et {amount:vca-base}", null, "fr"), "329 € TVAC et 300 €");
  assert.equal(Prices.fill("{price:peb-brussels} et {amount:peb-wallonia}", null, "fr"), "Sur devis et Sur devis", "sans prix : jamais un montant");
  assert.equal(Prices.renderOne({ "data-price-of": "inconnu" }, "fr"), "Sur devis", "identifiant inconnu : jamais un montant deviné");
  assert.equal(Prices.renderOne({ "data-price": "from" }, "fr"), "Formations à partir de <b>300 €</b> TVAC");
  LANGS.forEach((L) => {
    ["price.vat_incl", "price.vat_included", "price.unit_day", "price.quote"].forEach((k) => assert.ok(I18N[L][k], L + " · " + k));
    assert.equal(I18N[L]["price.vat_excl"], undefined, L + " : plus de libellé « hors TVA »");
    assert.equal(I18N[L]["price.htva_line"], undefined, L + " : plus de ligne « soit … HTVA »");
  });
});

test("pages : le texte des prix écrit dans le HTML = rendu de js/prices.js (scripts/build-prices.js à jour)", () => {
  const pages = PriceText.pages();
  ["formations.html", "formation-vca-base.html", "vca-basis-opleiding.html", "index.html", "peb-wallonie-bruxelles.html", "formation-fibre-optique.html"]
    .forEach((f) => assert.ok(pages.includes(f), f + " porte des repères de prix"));
  pages.forEach((f) => assert.equal(PriceText.inject(read(f)), read(f), f + " : lancer `node scripts/build-seo.js`"));
  /* chaque page à repères charge le script d'affichage (langue du visiteur) */
  pages.forEach((f) => assert.match(read(f), /<script src="js\/prices\.js"><\/script>/, f + " : js/prices.js chargé"));
});

test("aucun « HTVA » / « hors TVA » affiché : pages, dictionnaires (10 langues), Centre d'aide", () => {
  const BANNED = /\bHTVA\b|hors TVA|excl\. VAT|excl\. btw|exkl\. MwSt|ohne MwSt|IVA esclusa|fără TVA|без ДДС|brez DDV|بدون ضريبة/i;
  PAGES.forEach((f) => assert.doesNotMatch(visible(read(f)), BANNED, f));
  LANGS.forEach((L) => Object.keys(I18N[L]).forEach((k) => assert.doesNotMatch(String(I18N[L][k]), BANNED, L + " · " + k)));
  const FAQ = require("../js/faq-data.js");
  FAQ.items().forEach((it) => assert.doesNotMatch(it.question + " " + it.answer, BANNED, it.id));
});

test("chaque prix affiché est accompagné de « TVAC » / « TVA comprise » (pages françaises et page néerlandaise)", () => {
  const VAT = { fr: /TVAC|TVA comprise/, nl: /incl\. btw|inclusief btw|btw inbegrepen/i };
  const AMOUNT = { fr: /\d[\d.]*(?:,\d{2})?\s?€/g, nl: /€\s?\d[\d.]*(?:,\d{2})?/g };
  let checked = 0;
  PAGES.forEach((f) => {
    const html = read(f), L = PriceText.langOf(html);
    if (!VAT[L]) return;
    const text = visible(html.slice(html.indexOf("<body")));
    for (const m of text.matchAll(AMOUNT[L])) {
      const around = text.slice(Math.max(0, m.index - 120), m.index + m[0].length + 60);
      assert.match(around, VAT[L], f + " : prix sans mention TVA → « " + around.trim() + " »");
      checked++;
    }
  });
  assert.ok(checked >= 15, "prix contrôlés : " + checked + " (VCA Base et Nacelles seulement depuis le 17/12/2026)");
});

test("Centre d'aide « Tarifs » et « TVA » : montants du registre dans les 10 langues, chacun avec la mention TVA de la langue", () => {
  const FAQ = require("../js/faq-search.js");
  LANGS.filter((L) => L !== "fr").forEach((L) => vm.runInNewContext(read("js/faq-i18n/faq-" + L + ".js"), { WisyFAQ: FAQ }));
  LANGS.forEach((L) => {
    const items = L === "fr" ? FAQ.items() : FAQ.items(L), get = (id) => items.find((x) => x.id === id);
    const prix = get("faq-tarifs-prix").answer, tva = get("faq-tarifs-tva").answer;
    PRICED.forEach((id) => assert.ok(prix.includes(Prices.label(id, L, dictOf(L))), L + " · Tarifs : « " + Prices.label(id, L, dictOf(L)) + " »"));
    assert.ok(tva.includes(Prices.label("vca-base", L, dictOf(L))), L + " · TVA : exemple VCA Base");
    assert.ok(prix.includes("WiSy Coordination"), L + " : Coordination sur devis");
  });
});

test("tableau « Nos tarifs » (formations.html) : montant pour la VCA Base et les Nacelles seulement, « Sur devis » ailleurs (17/12/2026)", () => {
  const html = read("formations.html");
  const rows = [...html.matchAll(/<tr\b([^>]*)data-tarif="([a-z0-9-]+)"[^>]*>([\s\S]*?)<\/tr>/g)].map((m) => ({ cls: m[1], id: m[2], text: visible(m[3]) }));
  assert.ok(rows.length >= 10, "toutes les formations listées");
  rows.forEach((r) => {
    if (r.id === "vca-base" || r.id === "nacelle") {
      assert.ok(r.text.includes(Prices.label(r.id, "fr").replace(" / ", " ")) || r.text.includes(T.formatAmount(T.priceOf(r.id).price)), r.id + " : montant du registre");
      assert.doesNotMatch(r.cls, /is-quote/, r.id);
    } else {
      assert.match(r.text, /Sur devis/, r.id + " : sur devis");
      assert.doesNotMatch(r.text, /\d\s?€/, r.id + " : aucun montant");
      assert.match(r.cls, /is-quote/, r.id);
    }
  });
  /* paiement : celui du registre, même sans prix affiché */
  const pay = (id) => rows.find((r) => r.id === id).text;
  assert.match(pay("vca-base"), /Sur place, le jour de l'examen/);
  ["nacelle", "beps", "vca-hierarchique"].forEach((id) => assert.match(pay(id), /Sur place, le jour de la formation/, id));
  assert.match(pay("vca-entreprise"), /Devis sur demande/);
});

test("« Sur devis » n'est jamais suivi de « TVA comprise » (cartes du catalogue, tableaux, fiches)", () => {
  /* Une offre sans prix n'a pas de mention TVA : « Prix par personne · Sur devis · TVA comprise » serait trompeur. */
  PAGES.forEach((f) => {
    const html = read(f);
    for (const m of html.matchAll(/data-price-of="([a-z0-9-]+)"[^>]*>([^<]*)<\/[a-z]+>([\s\S]{0,160})/g)) {
      if (T.priceOf(m[1]) && T.priceOf(m[1]).price) continue;
      assert.doesNotMatch(m[3].split(/<\/p>|<\/div>|<\/td>|<\/dd>|<\/li>/)[0], /price\.vat_incl|TVA comprise|TVAC/, f + " · " + m[1] + " : sur devis sans mention TVA");
    }
  });
});
