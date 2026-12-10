#!/usr/bin/env node
"use strict";
/* =========================================================================
   WISY SAFETY — Section « Nos tarifs » de formations.html (#tarifs), GÉNÉRÉE depuis le registre des prix.

   Appelé par scripts/build-seo.js (la commande habituelle `node scripts/build-seo.js` régénère donc aussi ce tableau) ;
   tests/prices.test.js échoue si la section de formations.html n'est plus celle que produit ce script.

   Source unique : js/trainings-data.js (montants, unité, mode de paiement) — rendus en français par js/prices.js, qui
   les retraduit ensuite dans la langue du visiteur. Tous les prix sont TVA comprise (« TVAC », rappelé sous chaque montant) :
   aucun montant hors TVA n'est affiché (décision du 10/12/2026). Les libellés viennent des dictionnaires (`fo.tar_*`, `dd.*`, `price.*`) :
   le français est écrit dans la page (lisible sans JavaScript, et par Google), les autres langues sont posées par js/i18n.js.

   Ajouter une ligne : une entrée dans ROWS (+ ses clés fo.tar_* dans js/i18n-data-formations.js, 10 langues), puis
   `node scripts/build-seo.js`.
   ========================================================================= */
const Trainings = require("../js/trainings-data.js");
const Prices = require("../js/prices.js");

const START = "<!-- tarifs:start — section générée par scripts/build-tarifs.js depuis js/trainings-data.js ; ne pas éditer à la main -->";
const END = "<!-- tarifs:end -->";

/* Ordre d'affichage. `name` / `dur` = clés du dictionnaire ; `id` = identifiant du registre (prix, paiement). */
const ROWS = [
  { id: "vca-base", name: "dd.vca_base", href: "formation-vca-base.html", dur: "fo.tar_d_vca" },
  { id: "vca-hierarchique", name: "dd.vca_hier", href: "formation-vca-ligne-hierarchique.html", dur: "fo.tar_d_vlh" },
  { id: "nacelle", name: "dd.nacelle", href: "formation-nacelles-elevatrices.html", dur: "fo.tar_d_nac" },
  { id: "ba4", name: "dd.ba4", href: "agenda.html?formation=ba4#sessions-a-venir", dur: "fo.tar_d_ba4" },
  { id: "beps", name: "dd.beps", href: "formation-beps-premiers-secours.html", dur: "fo.tar_d_beps" },
  { id: "diisocyanates", name: "dd.diiso", href: "formation-diisocyanates.html", dur: "fo.tar_d_dii" },
  { id: "conseiller-prevention", name: "dd.cp3", href: "formation-conseiller-prevention-niveau-3.html", dur: "fo.tar_d_cp3" },
  { id: "fibre-optique", name: "dd.fibre", href: "formation-fibre-optique.html", dur: "fo.tar_d_fib" },
  { id: "peb-brussels", name: "fo.tar_peb_bxl", href: "peb-wallonie-bruxelles.html#tarifs", dur: "fo.tar_d_peb_bxl" },
  { id: "peb-wallonia", name: "fo.tar_peb_wal", href: "peb-wallonie-bruxelles.html#tarifs", dur: "fo.tar_d_peb_wal" },
  /* Sur devis (aucun prix : décision du 09/12/2026) */
  { id: "vca-entreprise", name: "nav.vca_entreprise", href: "vca-entreprise.html", dur: "fo.tar_d_vcae" },
  { id: "coordination", name: "fo.tar_coord", href: "coordination.html", dur: "fo.tar_d_coord" }
];

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/* fr : (clé) → texte français du dictionnaire (fourni par build-seo.js). */
function render(fr) {
  const T = (k) => { const v = fr(k); if (v == null) throw new Error("clé « " + k + " » absente du dictionnaire français"); return v; };
  const rows = ROWS.map((r) => {
    const info = Trainings.priceOf(r.id), priced = !!(info && info.price);
    const pay = priced ? info.payment : null;
    const cls = !priced ? "is-quote" : pay === "transfer" ? "is-transfer" : "";
    const payCell = !priced
      ? '<span class="wp-pay wp-pay--none" data-i18n="fo.tar_pay_quote">' + esc(T("fo.tar_pay_quote")) + "</span>"
      : pay === "transfer" ? '<span class="wp-pay wp-pay--transfer" data-i18n="fo.tar_pay_transfer">' + esc(T("fo.tar_pay_transfer")) + "</span>"
      : pay === "on-site" ? '<span class="wp-pay" data-i18n="fo.tar_pay_onsite">' + esc(T("fo.tar_pay_onsite")) + "</span>"
      : '<span class="wp-pay wp-pay--none" data-i18n="fo.tar_pay_contact">' + esc(T("fo.tar_pay_contact")) + "</span>";
    const price = priced
      ? '<span class="wp-big" data-price-of="' + r.id + '" data-price="full">' + Prices.full(r.id, "fr") + "</span>" +
        '<span class="wp-small" data-i18n="price.vat_included">' + esc(T("price.vat_included")) + "</span>"
      : '<span class="wp-big" data-i18n="price.quote">' + esc(T("price.quote")) + "</span>";
    return '          <tr' + (cls ? ' class="' + cls + '"' : "") + ' data-tarif="' + r.id + '">' +
      '<th scope="row" class="wp-name"><a href="' + r.href + '" data-i18n="' + r.name + '">' + esc(T(r.name)) + "</a></th>" +
      '<td class="wp-dur" data-i18n="' + r.dur + '">' + esc(T(r.dur)) + "</td>" +
      '<td class="wp-amount">' + price + "</td>" +
      '<td class="wp-paycell">' + payCell + "</td>" +
      '<td class="wp-gocell"><a class="wp-go" href="' + r.href + '" tabindex="-1" aria-hidden="true">→</a></td></tr>';
  });
  const fib = '<li data-price-of="fibre-optique" data-price-tpl="fo.tar_note_fib">' + Prices.fill(T("fo.tar_note_fib"), "fibre-optique", "fr") + "</li>";
  return [
    START,
    '  <section class="wp-tarifs" id="tarifs" aria-labelledby="tarifs-title">',
    '    <div class="container">',
    '      <div class="wp-tarifs__head reveal">',
    '        <p class="wp-tarifs__eyebrow" data-i18n="fo.tar_eyebrow">' + esc(T("fo.tar_eyebrow")) + "</p>",
    '        <h2 class="wp-tarifs__title" id="tarifs-title" data-i18n="fo.tar_title">' + esc(T("fo.tar_title")) + "</h2>",
    '        <p class="wp-tarifs__lead" data-i18n="fo.tar_lead">' + esc(T("fo.tar_lead")) + "</p>",
    "      </div>",
    '      <table class="wp-table">',
    '        <caption data-i18n="fo.tar_caption">' + esc(T("fo.tar_caption")) + "</caption>",
    '        <thead><tr><th scope="col" data-i18n="fo.tar_h_name">' + esc(T("fo.tar_h_name")) + '</th><th scope="col" data-i18n="fo.tar_h_dur">' + esc(T("fo.tar_h_dur")) +
      '</th><th scope="col" class="wp-num" data-i18n="fo.tar_h_price">' + esc(T("fo.tar_h_price")) + '</th><th scope="col" data-i18n="fo.tar_h_pay">' + esc(T("fo.tar_h_pay")) +
      '</th><th scope="col"><span class="wp-vh" data-i18n="fo.tar_h_go">' + esc(T("fo.tar_h_go")) + "</span></th></tr></thead>",
    "        <tbody>",
    rows.join("\n"),
    "        </tbody>",
    "      </table>",
    '      <ul class="wp-tarifs__notes">',
    '        <li data-i18n="fo.tar_note_vca">' + esc(T("fo.tar_note_vca")) + "</li>",
    "        " + fib,
    '        <li data-i18n="fo.tar_note_peb">' + esc(T("fo.tar_note_peb")) + "</li>",
    "      </ul>",
    '      <p class="wp-group" data-i18n-html="price.group">' + T("price.group") + "</p>",
    "    </div>",
    "  </section>",
    END
  ].join("\n");
}

/* Remplace la section entre les marqueurs (ils doivent exister dans formations.html). */
function inject(html, fr) {
  const i = html.indexOf(START.slice(0, 20)), j = html.indexOf(END);
  if (i < 0 || j < 0) throw new Error("formations.html : marqueurs « tarifs:start / tarifs:end » introuvables");
  return html.slice(0, i) + render(fr) + html.slice(j + END.length);
}

module.exports = { ROWS, START, END, render, inject };
