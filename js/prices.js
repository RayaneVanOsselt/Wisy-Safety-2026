/* =========================================================================
   WISY SAFETY — Affichage des prix (grille validée par Wisy Safety le 09/12/2026)
   -------------------------------------------------------------------------
   Les montants ne sont écrits QU'UNE fois : dans js/trainings-data.js (registre, chargé avant ce fichier sur
   toutes les pages). Ce script les AFFICHE, dans la langue du visiteur, partout où une page le demande :

     <span data-price-of="nacelle">329 € TVAC</span>             → « 329 € TVAC » (texte)
     <span data-price-of="nacelle" data-price="full">…</span>     → « <b>329 €</b> TVAC » (+ <small class="wp-unit">/ jour de formation</small> pour la fibre)
     <span data-price-of="nacelle" data-price="amount">…</span>   → « 329 € »
     <small data-price-of="nacelle" data-price="htva">…</small>   → « soit 271,90 € HTVA » (montant HTVA CALCULÉ : TVAC / 1,21)
     <span data-price="from">…</span>                             → « Formations à partir de <b>99 €</b> TVAC »
     <p data-price-of="vca-base" data-price-tpl="vca.faq_3_a">…</p> → phrase du dictionnaire avec {price} {amount} {htva}

   Le HTML contient le texte FRANÇAIS déjà rendu (lisible sans JavaScript et par les moteurs de recherche) ;
   tests/prices.test.js vérifie qu'il est identique à ce que produit ce script avec le registre. Libellés traduits :
   clés `price.*` (js/i18n-data-common.js). Identifiant inconnu ou sans prix → « Sur devis », jamais un montant deviné.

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
    "price.vat_incl": "TVAC", "price.vat_excl": "HTVA", "price.htva_line": "soit {amount} HTVA", "price.quote": "Sur devis",
    "price.unit_day": "/ jour de formation", "price.from": "Formations à partir de {price}"
  };
  /* Place du symbole € selon la langue (mêmes formes que les traductions du site) : « 259 € », « €259 », « € 259 ». */
  var PREFIX = { en: "€", af: "€", nl: "€ " };

  function lang() {
    var I = root.WisyI18N;
    return (I && I.current && I.current()) || (root.document && root.document.documentElement.getAttribute("lang")) || "fr";
  }
  function t(key, L) {
    var I = root.WisyI18N, v = I && I.get ? I.get(L, key) : null;
    return v == null || v === "" ? FR[key] : v;
  }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  /* 25900 → « 259 € » ; 21405 → « 214,05 € » (point décimal en anglais). */
  function amount(cents, L) {
    L = L || "fr";
    var e = cents / 100, n = e % 1 === 0 ? String(e) : e.toFixed(2);
    if (L !== "en") n = n.replace(".", ",");
    return PREFIX[L] ? PREFIX[L] + n : n + " €";
  }
  function vatOf(p, L) { return p.vatIncluded === true ? t("price.vat_incl", L) : p.vatIncluded === false ? t("price.vat_excl", L) : ""; }
  function info(id) { return T && T.priceOf ? T.priceOf(id) : null; }

  /* Libellés d'un identifiant du registre (formation, « ba4 », « peb-brussels », « peb-wallonia »). */
  function label(id, L) {
    var o = info(id); L = L || lang();
    if (!o || !o.price) return t("price.quote", L);
    var v = vatOf(o.price, L);
    return amount(o.price.amountCents, L) + (v ? " " + v : "") + (o.unit === "day" ? " " + t("price.unit_day", L) : "");
  }
  function full(id, L) {
    var o = info(id); L = L || lang();
    if (!o || !o.price) return esc(t("price.quote", L));
    var v = vatOf(o.price, L);
    return "<b>" + esc(amount(o.price.amountCents, L)) + "</b>" + (v ? " " + esc(v) : "") + (o.unit === "day" ? ' <small class="wp-unit">' + esc(t("price.unit_day", L)) + "</small>" : "");
  }
  function htva(id, L) {
    var o = info(id), c = o && o.price && T.vatExcludedCents ? T.vatExcludedCents(o.price) : null; L = L || lang();
    return c == null ? "" : t("price.htva_line", L).replace("{amount}", amount(c, L));
  }
  /* « Formations à partir de 99 € TVAC » : plus petit prix par participant du registre (calculé, jamais écrit en dur). */
  function from(L) {
    var p = T && T.lowestPrice ? T.lowestPrice() : null, v; L = L || lang();
    if (!p) return "";
    v = vatOf(p, L);
    return esc(t("price.from", L)).replace("{price}", "<b>" + esc(amount(p.amountCents, L)) + "</b>" + (v ? " " + esc(v) : ""));
  }
  /* Phrase traduite avec repères : {price} « 259 € TVAC », {amount} « 259 € », {htva} « 214,05 € HTVA ». Le dictionnaire
     peut contenir des balises (liens) : seules les valeurs insérées sont échappées. */
  function fill(tpl, id, L) {
    var o = info(id), c = o && o.price && T.vatExcludedCents ? T.vatExcludedCents(o.price) : null; L = L || lang();
    return String(tpl)
      .replace(/\{price\}/g, esc(label(id, L)))
      .replace(/\{amount\}/g, o && o.price ? esc(amount(o.price.amountCents, L)) : "")
      .replace(/\{htva\}/g, c == null ? "" : esc(amount(c, L) + " " + t("price.vat_excl", L)));
  }

  /* Rendu HTML d'un élément (même logique sous Node pour les tests : renderOne(attrs, lang) → innerHTML attendu). */
  function renderOne(a, L) {
    var id = a["data-price-of"], mode = a["data-price"] || "label", tpl = a["data-price-tpl"];
    if (tpl) { var I = root.WisyI18N, s = I && I.get ? I.get(L, tpl) : null; return s ? fill(s, id, L) : null; }
    if (mode === "from") return from(L);
    if (mode === "full") return full(id, L);
    if (mode === "amount") { var o = info(id); return o && o.price ? esc(amount(o.price.amountCents, L)) : esc(t("price.quote", L)); }
    if (mode === "htva") return esc(htva(id, L));
    return esc(label(id, L));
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

  return { amount: amount, label: label, full: full, htva: htva, from: from, fill: fill, renderOne: renderOne, render: render };
});
