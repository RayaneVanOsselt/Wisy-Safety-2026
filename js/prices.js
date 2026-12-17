/* =========================================================================
   WISY SAFETY — Affichage des prix (grille de Wisy Safety, décisions des 09 et 10/12/2026)
   -------------------------------------------------------------------------
   Les montants ne sont écrits QU'UNE fois : dans js/trainings-data.js (registre, chargé avant ce fichier sur
   toutes les pages). Ce script les AFFICHE, dans la langue du visiteur, partout où une page le demande :

     <span data-price-of="nacelle">329 € TVAC</span>             → « 329 € TVAC » (texte)
     <span data-price-of="nacelle" data-price="full">…</span>     → « <b>329 €</b> TVAC » (+ <small class="wp-unit">/ jour de formation</small> pour la fibre)
     <span data-price-of="nacelle" data-price="amount">…</span>   → « 329 € » (montant seul : la mention « TVA comprise » est écrite juste à côté)
     <span data-price="from">…</span>                             → « Formations à partir de <b>300 €</b> TVAC »
     <p data-price-of="vca-base" data-price-tpl="vca.faq_3_a">…</p> → phrase du dictionnaire avec ses repères :
        {price} « 300 € TVAC » et {amount} « 300 € » (offre de data-price-of),
        {price:ID} et {amount:ID} (n'importe quelle offre du registre : « {price:peb-brussels} »).

   RÈGLE (décision de Wisy Safety du 10/12/2026) : TOUS les prix sont TVA comprise (TVAC) et AUCUN montant hors TVA
   n'est affiché, nulle part. Un prix dont la TVA ne serait pas comprise n'est jamais affiché : « Sur devis » à la place.

   Le HTML contient le texte FRANÇAIS déjà rendu (lisible sans JavaScript et par les moteurs de recherche) : il est
   réécrit depuis le registre par scripts/build-prices.js (lancé par scripts/build-seo.js), et tests/prices.test.js
   vérifie qu'il est identique à ce que produit ce script. Libellés traduits : clés `price.*` (js/i18n-data-common.js).
   Identifiant inconnu ou sans prix → « Sur devis », jamais un montant deviné.

   Module « dual-mode » (navigateur : window.WisyPrices ; Node : require, pour les tests et les générateurs).
   ========================================================================= */
(function (root, factory) {
  "use strict";
  var T = (typeof module === "object" && module.exports) ? require("./trainings-data.js") : root.WisyTrainings;
  var api = factory(root, T);
  if (typeof module === "object" && module.exports) module.exports = api;
  root.WisyPrices = api;
})(typeof self !== "undefined" ? self : this, function (root, T) {
  "use strict";

  /* Textes français de repli (= dictionnaire français) : utilisés sous Node et si une clé manque. */
  var FR = {
    "price.vat_incl": "TVAC", "price.vat_included": "TVA comprise", "price.quote": "Sur devis",
    "price.unit_day": "/ jour de formation", "price.from": "Formations à partir de {price}"
  };
  /* Place du symbole € selon la langue (mêmes formes que les traductions du site) : « 300 € », « €300 », « € 300 ». */
  var PREFIX = { en: "€", af: "€", nl: "€ " };

  function lang() {
    var I = root.WisyI18N;
    return (I && I.current && I.current()) || (root.document && root.document.documentElement.getAttribute("lang")) || "fr";
  }
  /* Libellé traduit : dictionnaire `d` s'il est fourni (Node : scripts/build-prices.js, tests), sinon celui du site. */
  function t(key, L, d) {
    var I = root.WisyI18N, v = null;
    if (d) { try { v = d(key); } catch (e) { v = null; } } else if (I && I.get) v = I.get(L, key);
    return v == null || v === "" ? FR[key] : v;
  }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  /* 30000 → « 300 € » ; 21405 → « 214,05 € » (point décimal en anglais). */
  function amount(cents, L) {
    L = L || "fr";
    var e = cents / 100, n = e % 1 === 0 ? String(e) : e.toFixed(2);
    if (L !== "en") n = n.replace(".", ",");
    return PREFIX[L] ? PREFIX[L] + n : n + " €";
  }
  /* Prix AFFICHABLE d'un identifiant du registre (formation, « ba4 », « peb-brussels », « peb-wallonia ») : uniquement s'il
     existe ET si la TVA est comprise (décision du 10/12/2026). Sinon null → « Sur devis ». */
  function info(id) {
    var o = T && T.priceOf ? T.priceOf(id) : null;
    return o && o.price && o.price.vatIncluded === true ? o : null;
  }

  /* « 329 € TVAC » (+ « / jour de formation » pour un tarif journalier) ; sans prix → « Sur devis ». */
  function label(id, L, d) {
    var o = info(id); L = L || lang();
    if (!o) return t("price.quote", L, d);
    return amount(o.price.amountCents, L) + " " + t("price.vat_incl", L, d) + (o.unit === "day" ? " " + t("price.unit_day", L, d) : "");
  }
  function full(id, L, d) {
    var o = info(id); L = L || lang();
    if (!o) return esc(t("price.quote", L, d));
    return "<b>" + esc(amount(o.price.amountCents, L)) + "</b> " + esc(t("price.vat_incl", L, d)) + (o.unit === "day" ? ' <small class="wp-unit">' + esc(t("price.unit_day", L, d)) + "</small>" : "");
  }
  function amountOf(id, L, d) { var o = info(id); L = L || lang(); return o ? amount(o.price.amountCents, L) : t("price.quote", L, d); }
  /* « Formations à partir de 300 € TVAC » : plus petit prix par participant du registre (calculé, jamais écrit en dur). */
  function from(L, d) {
    var p = T && T.lowestPrice ? T.lowestPrice() : null; L = L || lang();
    if (!p || p.vatIncluded !== true) return "";
    return esc(t("price.from", L, d)).replace("{price}", "<b>" + esc(amount(p.amountCents, L)) + "</b> " + esc(t("price.vat_incl", L, d)));
  }
  /* Phrase traduite avec repères : {price} / {amount} (offre `id`), {price:ID} / {amount:ID} (n'importe quelle offre).
     Le dictionnaire peut contenir des balises (liens) : seules les valeurs insérées sont échappées. */
  function fill(tpl, id, L, d) {
    L = L || lang();
    return String(tpl)
      .replace(/\{price(?::([a-z0-9-]+))?\}/g, function (_, other) { return esc(label(other || id, L, d)); })
      .replace(/\{amount(?::([a-z0-9-]+))?\}/g, function (_, other) { return esc(amountOf(other || id, L, d)); });
  }

  /* Rendu HTML d'un élément (même logique sous Node pour les tests et scripts/build-prices.js :
     renderOne(attrs, lang, dict) → innerHTML attendu ; dict(clé) = texte du dictionnaire de la page, facultatif : sans lui,
     dictionnaire du site, puis français). label/full/amountOf/from/fill acceptent le même `dict` en dernier argument. */
  function renderOne(a, L, dict) {
    var id = a["data-price-of"], mode = a["data-price"] || "label", tpl = a["data-price-tpl"];
    if (tpl) {
      var I = root.WisyI18N, s = dict ? dict(tpl) : I && I.get ? I.get(L, tpl) : null;
      return s ? fill(s, id, L, dict) : null;
    }
    if (mode === "from") return from(L, dict);
    if (mode === "full") return full(id, L, dict);
    if (mode === "amount") return esc(amountOf(id, L, dict));
    return esc(label(id, L, dict));
  }
  function render(scope) {
    if (!root.document) return;
    var L = lang(), nodes = (scope || root.document).querySelectorAll("[data-price-of],[data-price]");
    Array.prototype.forEach.call(nodes, function (n) {
      var a = {};
      ["data-price-of", "data-price", "data-price-tpl"].forEach(function (k) { if (n.hasAttribute(k)) a[k] = n.getAttribute(k); });
      var html = renderOne(a, L);
      if (html != null && n.innerHTML !== html) n.innerHTML = html;
    });
  }

  if (root.document) {
    if (root.document.readyState === "loading") root.document.addEventListener("DOMContentLoaded", function () { render(); });
    else render();
    root.document.addEventListener("i18n:changed", function () { render(); });
  }

  return { amount: amount, amountOf: amountOf, label: label, full: full, from: from, fill: fill, renderOne: renderOne, render: render };
});
