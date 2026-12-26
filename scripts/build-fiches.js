"use strict";
/* =========================================================================
   WISY SAFETY — Fiches d'information des formations et des services (lecture en ligne, sans téléchargement)

   UNE source : content/fiches/<langue>.json (textes, mêmes champs dans chaque langue) et content/fiches/dessins/*.svg.
   Appelé par scripts/build-seo.js, qui écrit :
     • js/fiches/<fiche>.js            la fiche complète (HTML, une version par langue), chargée SEULEMENT à l'ouverture
     • dans chaque page de FICHES      l'encart « fiche » entre les marqueurs « fiche:start / fiche:end »
     • dans formations.html            la rangée des 11 fiches entre « fiches:start / fiches:end »

   Affichage : css/fiches.css · comportement et protections : js/fiches.js · textes de l'interface : js/i18n-data-fiches.js.
   Mode d'emploi : docs/README-FICHES.md. Vérifications : tests/fiches.test.js.
   ========================================================================= */
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const DIR = path.join(ROOT, "content/fiches");
const LANGS = ["fr", "nl", "en"];                      // les autres langues du site affichent la version française

/* Une ligne par fiche, dans l'ordre des PDF et des e-mails : page, nom affiché (clé du dictionnaire commun),
   sessions ouvertes dans l'agenda, adresse du formulaire. */
const FICHES = [
  { id: "vca-base", page: "formation-vca-base.html", nom: "dd.vca_base", agenda: "vca-base" },
  { id: "vca-ligne-hierarchique", page: "formation-vca-ligne-hierarchique.html", nom: "dd.vca_hier" },
  { id: "nacelles", page: "formation-nacelles-elevatrices.html", nom: "dd.nacelle", agenda: "nacelle" },
  { id: "ba4-ba5", page: "formation-ba4-ba5.html", nom: "dd.ba45", agenda: "ba4" },
  { id: "fibre-optique", page: "formation-fibre-optique.html", nom: "dd.fibre" },
  { id: "premiers-secours", page: "formation-beps-premiers-secours.html", nom: "dd.beps" },
  { id: "diisocyanates", page: "formation-diisocyanates.html", nom: "dd.diiso", agenda: "diisocyanates" },
  { id: "conseiller-prevention", page: "formation-conseiller-prevention-niveau-3.html", nom: "dd.cp3", agenda: "conseiller-prevention" },
  { id: "vca-entreprise", page: "vca-entreprise.html", nom: "nav.vca_entreprise", service: true, contact: "contact.html?subject=vca-entreprise" },
  { id: "etat-des-lieux", page: "accompagnement-securite.html", nom: "fiche.nom_etat", service: true, contact: "contact.html?subject=etat-des-lieux" },
  { id: "coordination", page: "coordination.html", nom: "nav.coordination", service: true, contact: "contact.html?subject=coordination" }
];

const START = "<!-- fiche:start — généré par scripts/build-fiches.js ; ne pas éditer à la main -->";
const END = "<!-- fiche:end -->";
const LIST_START = "<!-- fiches:start — généré par scripts/build-fiches.js ; ne pas éditer à la main -->";
const LIST_END = "<!-- fiches:end -->";

const textes = (lang) => JSON.parse(fs.readFileSync(path.join(DIR, lang + ".json"), "utf8"));
const svg = (nom) => fs.readFileSync(path.join(DIR, "dessins", nom + ".svg"), "utf8").trim();
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const attr = (s) => esc(s).replace(/"/g, "&quot;");

/* Typographie d'affichage : apostrophe courbe ; en français, espaces insécables devant la ponctuation
   double et dans les nombres ; en anglais, virgule des milliers. */
function typo(lang) {
  return (s) => {
    let t = String(s).replace(/'/g, "’");
    if (lang === "fr") t = t.replace(/ (?=[:;?!»%€])/g, "\u00a0").replace(/« /g, "«\u00a0");
    if (lang === "en") t = t.replace(/(\d) (?=\d{3}\b)/g, "$1,");
    return esc(t.replace(/(\d) (?=\d{3}\b|m²|°C|h\b|mm\b)/g, "$1\u00a0"));
  };
}

/* ------------------------------------------------------------------ schémas de la fiche */
const NACELLES = ["ciseaux", "verticale", "telescopique", "articulee", "araignee", "camion", "automotrice"];
const URGENCE = ["haute", "haute", "moyenne", "basse"];

function bloc(b, t) {
  const cellules = (tete, r) => r.map((x, i) => (i === 0 ? '<th scope="row">' : '<td data-label="' + attr(t(tete[i] || "")).replace(/&amp;/g, "&") + '">') + t(x) + (i === 0 ? "</th>" : "</td>")).join("");
  switch (b.type) {
    case "table":
      return '<table class="fi-table"><thead><tr>' + b.tete.map((x) => (x ? '<th scope="col">' + t(x) + "</th>" : "<td></td>")).join("") + "</tr></thead><tbody>" +
        b.lignes.map((r) => "<tr>" + cellules(b.tete, r) + "</tr>").join("") + "</tbody></table>";
    case "plan":
      return '<table class="fi-table fi-table--plan"><thead><tr>' + b.tete.map((x) => '<th scope="col">' + t(x) + "</th>").join("") + "</tr></thead><tbody>" +
        b.lignes.map((r, n) => '<tr class="is-' + URGENCE[n] + '" data-n="' + (n + 1) + '">' + cellules(b.tete, r) + "</tr>").join("") + "</tbody></table>";
    case "legende": return '<p class="fi-legende">' + t(b.texte) + "</p>";
    case "etapes": return '<ol class="fi-etapes">' + b.items.map(([a, c]) => "<li><b>" + t(a) + "</b><span>" + t(c) + "</span></li>").join("") + "</ol>";
    case "niveaux": return '<div class="fi-trois">' + b.items.map(([a, qui, c]) => "<div><h4>" + t(a) + "</h4>" + (qui ? "<em>" + t(qui) + "</em>" : "") + "<p>" + t(c) + "</p></div>").join("") + "</div>";
    case "nacelles":
      return '<svg class="fi-def" width="0" height="0" aria-hidden="true"><defs>' + svg("_fleche") + '</defs></svg><ul class="fi-sept">' + b.items.map(([n, c], i) => "<li>" + svg("nacelle-" + NACELLES[i]) + "<b>" + t(n) + "</b><span>" + t(c) + "</span></li>").join("") + "</ul>";
    case "examen":
      return '<div class="fi-examen"><ul class="fi-carres">' + b.groupes.map(([a, n], i) => '<li class="is-' + (i + 1) + '"><span class="fi-carres__g" aria-hidden="true">' + "<i></i>".repeat(parseInt(n, 10)) + "</span><b>" + t(n) + "</b><span>" + t(a) + "</span></li>").join("") +
        '</ul><ul class="fi-examen__faits">' + b.faits.map(([a, c]) => "<li><b>" + t(a) + "</b> " + t(c) + "</li>").join("") + "</ul></div>";
    default: throw new Error("content/fiches : schéma inconnu « " + b.type + " »");
  }
}

/* ------------------------------------------------------------------ la fiche complète, dans une langue */
function rendre(fiche, doc, lang) {
  const f = doc.fiches[fiche.id], c = doc.commun, t = typo(lang);
  const liste = (L) => (L.length > 1 ? "<ul>" + L.map((x) => "<li>" + t(x) + "</li>").join("") + "</ul>" : "<p>" + t(L[0]) + "</p>");
  const boutons = (fiche.agenda ? '<a class="btn btn--cta" href="agenda.html?formation=' + fiche.agenda + '#sessions-a-venir">' + t(c.dates) + "</a>" : "") +
    '<a class="btn ' + (fiche.agenda ? "btn--light" : "btn--cta") + '" href="' + (fiche.contact || "contact.html") + '">' + t(c.offre) + "</a>";
  return '<header class="fi-top"><div class="fi-top__tx"><p class="fi-genre">' + t(fiche.service ? c.service : c.formation) + '</p><h2 class="fi-titre" id="fi-titre" tabindex="-1">' + t(f.titre) + '</h2><p class="fi-sous">' + t(f.sous) + "</p></div>@@DESSIN@@</header>" +
    '<dl class="fi-faits">' + f.faits.map(([a, b]) => "<div><dt>" + t(a) + "</dt><dd>" + t(b) + "</dd></div>").join("") + "</dl>" +
    '<div class="fi-corps"><p class="fi-lead">' + t(f.lead) + '</p><div class="fi-grille"><section class="fi-prog"><h3>' + t(f.programme.titre) + "</h3>" +
    f.programme.parties.map(([a, L]) => '<div class="fi-prog__l"><h4>' + t(a) + "</h4>" + liste(L) + "</div>").join("") + (f.programme.note ? '<p class="fi-legende">' + t(f.programme.note) + "</p>" : "") + "</section>" +
    '<aside class="fi-cote">' + f.cote.map(([a, L]) => "<section><h4>" + t(a) + "</h4>" + liste(L) + "</section>").join("") + "</aside></div>" +
    '<section class="fi-pq"><h3>' + t(f.pourquoi.titre) + "</h3><div>" + f.pourquoi.textes.map((x) => "<p>" + t(x) + "</p>").join("") + "</div></section>" +
    '<section class="fi-schema"><h3>' + t(f.schema.titre) + "</h3>" + f.schema.blocs.map((b) => bloc(b, t)).join("") + "</section></div>" +
    '<section class="fi-choix"><h3>' + t(f.questions.titre) + '</h3><p class="fi-choix__s">' + t(c.reponses) + "</p><dl>" + f.questions.items.map(([q, a, d]) => "<div><dt>" + t(q) + "</dt><dd><strong>" + t(a) + "</strong> " + t(d) + "</dd></div>").join("") + "</dl></section>" +
    '<section class="fi-offre"><div><h3>' + t(fiche.service ? c.offreTitreService : c.offreTitre) + "</h3><p>" + t(f.offre) + '</p></div><div class="fi-offre__c"><p class="fi-offre__b">' + boutons + '</p><p class="fi-offre__t"><a href="tel:+3223188659">02 318 86 59</a><span>' + t(c.horaires) + "</span></p></div></section>" +
    '<p class="fi-bas">Wisy Safety ASBL, Avenue d’Itterbeek 378, 1070 Anderlecht. ' + t(c.edition) + " " + t(c.sources) + " " + t(f.sources) + "</p>";
}

/* js/fiches/<id>.js : le dessin (commun) + un rendu par langue. */
function script(fiche, docs) {
  const dessin = '<div class="fi-dessin">' + svg(fiche.id) + "</div>";
  const L = LANGS.map((l) => "    " + l + ": " + JSON.stringify(rendre(fiche, docs[l], l)));
  return "/* Fiche « " + docs.fr.fiches[fiche.id].titre + " » — généré par scripts/build-fiches.js depuis content/fiches/ ; ne pas éditer à la main */\n" +
    "(window.WISY_FICHES = window.WISY_FICHES || {})[" + JSON.stringify(fiche.id) + "] = {\n  dessin: " + JSON.stringify(dessin) + ",\n  textes: {\n" + L.join(",\n") + "\n  }\n};\n";
}

/* ------------------------------------------------------------------ encarts dans les pages */
const vue = (id, dos) => '<span class="fi-vue" aria-hidden="true">' +
  (dos ? '<img class="fi-vue__dos" src="assets/images/fiches/' + id + '-verso.webp" alt="" width="420" height="594" loading="lazy" decoding="async" draggable="false">' : "") +
  '<img class="fi-vue__face" src="assets/images/fiches/' + id + '-recto.webp" alt="" width="420" height="594" loading="lazy" decoding="async" draggable="false"></span>';

function encart(fiche, fr) {
  const T = (k) => esc(fr(k)), g = fiche.service ? "service" : "formation";
  return [START,
    '<section class="fi-band" id="fiche" aria-labelledby="fiche-t">',
    '  <div class="fi-wrap"><div class="fi-card">',
    "    " + vue(fiche.id, true),
    '    <div class="fi-card__tx">',
    '      <h2 class="fi-card__t" id="fiche-t" data-i18n="fiche.t_' + g + '">' + T("fiche.t_" + g) + "</h2>",
    '      <p class="fi-card__p" data-i18n="fiche.p_' + g + '">' + T("fiche.p_" + g) + "</p>",
    '      <p class="fi-card__a"><button class="btn btn--cta" type="button" data-fiche-open="' + fiche.id + '" aria-haspopup="dialog" data-i18n="fiche.btn">' + T("fiche.btn") + '</button><span class="fi-card__n" data-i18n="fiche.note">' + T("fiche.note") + "</span></p>",
    "    </div>",
    "  </div></div>",
    "</section>", END].join("\n");
}

function rangee(fr) {
  const T = (k) => esc(fr(k));
  return [LIST_START,
    '<section class="fi-band fi-band--liste" id="fiches" aria-labelledby="fiches-t">',
    '  <div class="fi-wrap">',
    '    <h2 class="fi-card__t" id="fiches-t" data-i18n="fiche.g_t">' + T("fiche.g_t") + "</h2>",
    '    <p class="fi-card__p" data-i18n="fiche.g_p">' + T("fiche.g_p") + "</p>",
    '    <ul class="fi-liste">',
    FICHES.map((f) => '      <li><a class="fi-mini" href="' + f.page + '#fiche" data-fiche-open="' + f.id + '" aria-haspopup="dialog">' + vue(f.id) + '<span class="fi-mini__k" data-i18n="fiche.k_' + (f.service ? "service" : "formation") + '">' + T("fiche.k_" + (f.service ? "service" : "formation")) + '</span><span class="fi-mini__t" data-i18n="' + f.nom + '">' + T(f.nom) + "</span></a></li>").join("\n"),
    "    </ul>",
    "  </div>",
    "</section>", LIST_END].join("\n");
}

function entre(html, debut, fin, texte, file) {
  const i = html.indexOf(debut.slice(0, debut.indexOf(" — "))), j = html.indexOf(fin);
  if (i < 0 || j < i) throw new Error(file + " : marqueurs « " + fin + " » introuvables");
  return html.slice(0, i) + texte + html.slice(j + fin.length);
}
function inject(file, html, fr) {
  if (file === "formations.html") return entre(html, LIST_START, LIST_END, rangee(fr), file);
  const f = FICHES.find((x) => x.page === file);
  return f ? entre(html, START, END, encart(f, fr), file) : html;
}

/* { "js/fiches/<id>.js": contenu } */
function scripts() {
  const docs = Object.fromEntries(LANGS.map((l) => [l, textes(l)]));
  return Object.fromEntries(FICHES.map((f) => ["js/fiches/" + f.id + ".js", script(f, docs)]));
}

module.exports = { FICHES, LANGS, textes, scripts, inject, START, END };
