#!/usr/bin/env node
"use strict";
/* =========================================================================
   WISY SAFETY — Générateur SEO (aucune dépendance, aucun build de production)

       node scripts/build-seo.js           → (ré)écrit sitemap.xml, robots.txt et le bloc SEO du <head>
       node scripts/build-seo.js --check   → échoue si l'un d'eux n'est plus à jour (utilisé par les tests)

   Ce que ça produit, à partir d'UNE source — js/site-content.js (pages, formations), js/faq-data.js
   (coordonnées, horaires, position) et js/trainings-data.js (faits de la formation à page dédiée) :

     • sitemap.xml   les pages publiques (URLs canoniques absolues) — jamais les pages techniques
     • robots.txt    tout est explorable ; référence du sitemap
     • dans le <head> de chaque page, entre les marqueurs « seo:start / seo:end » :
         canonical absolu · Open Graph · Twitter · theme-color · données structurées JSON-LD
       (les pages techniques — 404, admin, maquettes — reçoivent uniquement `noindex`)
     • une page publique marquée `noindex: true` dans DOCS (formulaire d'inscription) garde son bloc complet,
       reçoit `noindex,follow` et sort du sitemap
     • dans formations.html, la section « Nos tarifs » (#tarifs), générée depuis js/trainings-data.js (scripts/build-tarifs.js)
     • dans toutes les pages, le menu (ordinateur et mobile), généré depuis scripts/build-menu.js
     • dans les 11 pages de formation ou de service et dans formations.html, l'encart « fiche », et js/fiches/*.js (scripts/build-fiches.js)
     • dans toutes les pages, le texte des prix (repères data-price-of / data-price-tpl), réécrit depuis le registre dans la
       langue de la page (scripts/build-prices.js) : tous TVA comprise, jamais un montant hors TVA

   Le <title> et la meta description restent écrits À LA MAIN dans chaque page (ils sont traduits par
   l'i18n) : le générateur les lit pour en faire le titre/la description de partage. Rien n'est inventé :
   chaque donnée structurée reprend un fait déjà affiché sur le site (tests/seo.test.js le vérifie).

   Ajouter une page publique : l'ajouter à js/site-content.js (PAGES) ET à DOCS ci-dessous, puis relancer.
   (Article : `kind: "article"` + `published` / `modified` dans PAGES ; `ogType: "article"` + `image` dans DOCS.)
   ========================================================================= */
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const Tarifs = require("./build-tarifs.js");
const PriceText = require("./build-prices.js");
const Menu = require("./build-menu.js");
const Fiches = require("./build-fiches.js");

const ROOT = path.join(__dirname, "..");
const Site = require("../js/site-content.js");
const FAQ = require("../js/faq-data.js");
const Trainings = require("../js/trainings-data.js");
const Peb = require("../js/peb-data.js");
const Sources = require("../js/sources-data.js");
/* Versions linguistiques indexables (ex. vca-basis-opleiding.html, néerlandais) : rendu statique + hreflang. */
const LangPages = require("./lang-pages.js");

const ORIGIN = Site.ORIGIN;
const C = FAQ.CONTACT;
const ORG_ID = ORIGIN + "/#organization";
const WEBSITE_ID = ORIGIN + "/#website";
/* Identité légale AFFICHÉE : « Wisy Safety ASBL » (mentions-legales.html) et « TVA BE 1027.725.391 » (pied de page de
   chaque page) — tests/seo.test.js vérifie qu'elles restent visibles. */
const LEGAL = { legalName: "Wisy Safety ASBL", vatID: "BE1027725391", vatDisplay: "BE 1027.725.391" };
const HEAD_START = "<!-- seo:start — bloc généré par scripts/build-seo.js (registre du site + coordonnées) ; ne pas éditer à la main -->";
const HEAD_END = "<!-- seo:end -->";

/* Carte de partage par défaut (générée par scripts/optimize-images.py --og). */
const OG_DEFAULT = {
  file: "assets/images/partage/wisy-safety-1200x630.jpg", width: 1200, height: 630,
  alt: "Wisy Safety — La sécurité comme une référence. Formations sécurité à Anderlecht, Bruxelles"
};
const N = Trainings.nacelles;
const OG_NACELLES = { file: N.images.og, width: 1200, height: 630, alt: N.imageAlt };
const B = Trainings.beps;
const OG_BEPS = { file: B.images.og, width: 1200, height: 630, alt: "Wisy Safety — La sécurité comme une référence. Formations sécurité à Anderlecht, Bruxelles" };
const V = Trainings.vcaBase;
const OG_VCA = { file: V.images.og, width: 1200, height: 630, alt: V.imageAlt };
const VE = Trainings.vcaEntreprise;
const OG_VCAE = { file: VE.images.og, width: 1200, height: 630, alt: VE.imageAlt };
/* Articles « Conseils & ressources VCA » : image de partage propre à chaque article (photo de l'article + logo). */
const OG_ART_COST = { file: "assets/images/partage/article-cout-financement-1200x630.jpg", width: 1200, height: 630, alt: "Équipe en gilets de sécurité réunie autour d'une table de travail, avec des documents et un panneau d'évaluation des risques" };
const OG_ART_EXAM = { file: "assets/images/partage/article-erreurs-examen-1200x630.jpg", width: 1200, height: 630, alt: "Homme casqué en gilet haute visibilité qui prend des notes sur un chantier" };
/* Fiches formation (2026-10-01) : cartes de partage générées par scripts/optimize-images.py (fiches()). */
const LH = Trainings.vcaLigneHierarchique, DI = Trainings.diisocyanates, FI = Trainings.fibreOptique;
const OG_VLH = { file: LH.images.og, width: 1200, height: 630, alt: LH.imageAlt };
const OG_DII = { file: DI.images.og, width: 1200, height: 630, alt: DI.imageAlt };
const OG_FIB = { file: FI.images.og, width: 1200, height: 630, alt: FI.imageAlt };
const CP = Trainings.conseillerPrevention;
const OG_CP3 = { file: CP.images.og, width: 1200, height: 630, alt: CP.imageAlt };
const B4 = Trainings.ba45;
const OG_BA = { file: B4.images.og, width: 1200, height: 630, alt: B4.imageAlt };
const OG_ART_FIB1 = { file: "assets/images/partage/article-fibre-parcours-1200x630.jpg", width: 1200, height: 630, alt: "Illustration : un technicien casqué en veste orange, devant un décor de câbles lumineux" };
const OG_ART_FIB2 = { file: "assets/images/partage/article-fibre-expert-1200x630.jpg", width: 1200, height: 630, alt: "Illustration : une technicienne casquée en gilet haute visibilité travaille sur un coffret de câbles en extérieur" };
/* Articles en français du 2026-12-26 (scripts/optimize-images.py, ARTICLE_CARDS). */
const OG_ART_VCA = { file: "assets/images/partage/article-cest-quoi-vca-1200x630.jpg", width: 1200, height: 630, alt: "Casque, gants, lunettes, protection auditive, gilet et chaussures de sécurité posés sur une table en bois" };
const OG_ART_BEPS = { file: "assets/images/partage/article-cest-quoi-beps-1200x630.jpg", width: 1200, height: 630, alt: "Une participante s'exerce au massage cardiaque sur un mannequin, guidée par un formateur" };
const OG_ART_HAR = { file: "assets/images/partage/article-harnais-nacelle-1200x630.jpg", width: 1200, height: 630, alt: "Nacelle élévatrice à bras articulé, panier déployé vers l'avant" };
const OG_ART_CP3 = { file: "assets/images/partage/article-conseiller-niveau-3-1200x630.jpg", width: 1200, height: 630, alt: "Deux personnes casquées discutent sur un chantier, carnet de notes en main" };
/* Coordination : pas de carte de partage dédiée (aucun visuel de chantier fourni pour l'instant) —
   repli volontaire sur OG_DEFAULT, comme agenda.html / contact.html / avis.html / faq.html. */

/* Fil d'Ariane d'une version linguistique : libellés AFFICHÉS sur la copie (clés du dictionnaire), adresses de la même
   langue quand elles existent (le catalogue néerlandais pour une fiche néerlandaise). */
const crumbs = (file, keys) => {
  const p = LangPages.PAGES.find((x) => x.file === file);
  const list = LangPages.PAGES.find((x) => x.source === "formations.html" && x.lang === p.lang);
  const files = ["index.html", list ? list.file : "formations.html", file];
  return keys.map((k, i) => [LangPages.text(p.source, p.lang, k), files[i]]);
};

/* Pages indexables. `graph` = nœuds JSON-LD ; `breadcrumb` = fil d'Ariane AFFICHÉ sur la page (les
   données structurées ne décrivent que ce que le visiteur voit). */
const DOCS = [
  { file: "index.html", lastmod: "2026-12-08", graph: ["organization", "website"] },
  { file: "formations.html", lastmod: "2026-12-26", graph: ["organization", "courseList"] },
  { file: "formation-vca-base.html", lastmod: "2026-12-26", graph: ["organization", "breadcrumb", "course"], image: OG_VCA,
    breadcrumb: [["Accueil", "index.html"], ["Formations", "formations.html"], ["VCA Base", "formation-vca-base.html"]] },
  /* VCA Entreprise : SERVICE d'accompagnement (nœud `service`, jamais `course`) — le tarif du registre y figure parce qu'il est affiché sur la page. */
  { file: "vca-entreprise.html", lastmod: "2026-12-26", graph: ["organization", "breadcrumb", "service"], image: OG_VCAE,
    breadcrumb: [["Accueil", "index.html"], ["VCA Entreprise", "vca-entreprise.html"]] },
  /* Fiches formation : `course` sans prix ni durée (non confirmés), `articles` = articles lus en modale sur la page. */
  { file: "formation-vca-ligne-hierarchique.html", graph: ["organization", "breadcrumb", "course", "articles"], image: OG_VLH, lastmod: "2026-12-25",
    breadcrumb: [["Accueil", "index.html"], ["Formations", "formations.html"], ["VCA ligne hiérarchique", "formation-vca-ligne-hierarchique.html"]] },
  { file: "formation-diisocyanates.html", graph: ["organization", "breadcrumb", "course", "articles"], image: OG_DII, lastmod: "2026-12-26",
    breadcrumb: [["Accueil", "index.html"], ["Formations", "formations.html"], ["Diisocyanates & substances dangereuses", "formation-diisocyanates.html"]] },
  /* Conseiller en prévention niveau III (2026-11-19) : `course` sans prix ni durée exacte (non confirmés). */
  { file: "formation-conseiller-prevention-niveau-3.html", graph: ["organization", "breadcrumb", "course"], image: OG_CP3, lastmod: "2026-12-26",
    breadcrumb: [["Accueil", "index.html"], ["Formations", "formations.html"], ["Conseiller en prévention niveau III", "formation-conseiller-prevention-niveau-3.html"]] },
  /* BA4 et BA5 : page commune, `course` sans prix ni durée (la BA5 n'a pas de durée confirmée). */
  { file: "formation-ba4-ba5.html", graph: ["organization", "breadcrumb", "course"], image: OG_BA, lastmod: "2026-12-25",
    breadcrumb: [["Accueil", "index.html"], ["Formations", "formations.html"], ["BA4 et BA5", "formation-ba4-ba5.html"]] },
  /* CP1 / CP2 / CP3 : page d'orientation. Aucun nœud `course` : le CP3 a sa page, CP2 et CP1 ne sont pas des cours agréés de Wisy Safety. */
  { file: "formations-conseiller-prevention.html", graph: ["organization", "breadcrumb"], image: OG_CP3, lastmod: "2026-12-25",
    breadcrumb: [["Accueil", "index.html"], ["Formations", "formations.html"], ["Conseiller en prévention CP1, CP2, CP3", "formations-conseiller-prevention.html"]] },
  { file: "formation-fibre-optique.html", graph: ["organization", "breadcrumb", "course"], image: OG_FIB, lastmod: "2026-12-26",
    breadcrumb: [["Accueil", "index.html"], ["Formations", "formations.html"], ["Fibre optique", "formation-fibre-optique.html"]] },
  { file: "formation-nacelles-elevatrices.html", lastmod: "2026-12-26", graph: ["organization", "breadcrumb", "course"], image: OG_NACELLES,
    breadcrumb: [["Accueil", "index.html"], ["Formations", "formations.html"], ["Nacelles élévatrices", "formation-nacelles-elevatrices.html"]] },
  { file: "formation-beps-premiers-secours.html", lastmod: "2026-12-26", graph: ["organization", "breadcrumb", "course"], image: OG_BEPS,
    breadcrumb: [["Accueil", "index.html"], ["Formations", "formations.html"], ["BEPS — Premier secours", "formation-beps-premiers-secours.html"]] },
  /* Formulaire d'inscription : on y arrive DEPUIS une session de l'agenda (décision du 07/12/2026). `noindex` :
     Google ne l'affiche plus en résultat (le visiteur passerait à côté des dates) et elle sort du sitemap ;
     `follow` : ses liens restent suivis. Le bloc de partage (Open Graph) reste, pour un lien envoyé à un collègue. */
  { file: "inscription.html", graph: ["organization"], noindex: true },
  { file: "contact.html", graph: ["organization", "contactPage"] },
  { file: "avis.html", lastmod: "2026-12-26", graph: ["organization"] },
  { file: "faq.html", graph: ["organization"] },   /* FAQPage : injecté par js/faq-page.js depuis les questions affichées */
  { file: "agenda.html", lastmod: "2026-12-08", graph: ["organization", "breadcrumb"], breadcrumb: [["Accueil", "index.html"], ["Agenda", "agenda.html"]] },
  { file: "peb-wallonie-bruxelles.html", lastmod: "2026-12-25", graph: ["organization", "breadcrumb", "pebCourses"],
    breadcrumb: [["Accueil", "index.html"], ["Certificateur PEB", "peb-wallonie-bruxelles.html"]] },
  /* Accompagnement en sécurité : SERVICE pour les entreprises (nœud dédié `supportService`), zone et public affichés sur la page. */
  { file: "accompagnement-securite.html", graph: ["organization", "breadcrumb", "supportService"], image: OG_VLH, lastmod: "2026-12-25",
    breadcrumb: [["Accueil", "index.html"], ["Accompagnement en sécurité", "accompagnement-securite.html"]] },
  /* WiSy Coordination : SERVICE de coordination sécurité-santé de chantier (nœud dédié `coordinationService`,
     pas le `service` générique ci-dessus qui reste propre à VCA Entreprise). Aucun tarif, aucune zone
     géographique : rien n'est affiché sur la page à ce sujet, donc rien dans les données structurées. */
  { file: "coordination.html", lastmod: "2026-12-25", graph: ["organization", "breadcrumb", "coordinationService"],
    breadcrumb: [["Accueil", "index.html"], ["WiSy Coordination", "coordination.html"]] },
  /* Vérification des certificats : outil en ligne (aucune donnée de personne dans le <head>, rien d'indexable au-delà du formulaire). */
  { file: "certificats.html", graph: ["organization", "breadcrumb"],
    breadcrumb: [["Accueil", "index.html"], ["Certificats", "certificats.html"]] },
  { file: "mentions-legales.html", graph: ["organization", "breadcrumb"],
    breadcrumb: [["Accueil", "index.html"], ["Mentions légales", "mentions-legales.html"]] },
  /* Pages juridiques (suite « Documents juridiques ») : mêmes nœuds que les mentions légales — aucune donnée
     structurée inventée (pas de type « PrivacyPolicy » non standard), seulement l'organisation et le fil d'Ariane affiché. */
  { file: "politique-de-confidentialite.html", lastmod: "2026-12-26", graph: ["organization", "breadcrumb"],
    breadcrumb: [["Accueil", "index.html"], ["Politique de confidentialité", "politique-de-confidentialite.html"]] },
  { file: "conditions-generales-utilisation.html", lastmod: "2026-12-26", graph: ["organization", "breadcrumb"],
    breadcrumb: [["Accueil", "index.html"], ["Conditions générales d'utilisation", "conditions-generales-utilisation.html"]] },
  /* Articles : og:type « article », dates lues dans le registre (js/site-content.js → `published` / `modified`). */
  { file: "article-vca-cout-financement.html", graph: ["organization", "breadcrumb", "article"], image: OG_ART_COST, ogType: "article",
    breadcrumb: [["Accueil", "index.html"], ["Formations", "formations.html"], ["VCA Base", "formation-vca-base.html"], ["Coût et financement d'une formation VCA", "article-vca-cout-financement.html"]] },
  { file: "article-vca-erreurs-examen.html", graph: ["organization", "breadcrumb", "article"], image: OG_ART_EXAM, ogType: "article",
    breadcrumb: [["Accueil", "index.html"], ["Formations", "formations.html"], ["VCA Base", "formation-vca-base.html"], ["Erreurs à l'examen VCA", "article-vca-erreurs-examen.html"]] },
  /* Articles en français uniquement (2026-12-26) : une question tapée dans Google = une page. */
  { file: "article-cest-quoi-le-vca.html", graph: ["organization", "breadcrumb", "article"], image: OG_ART_VCA, ogType: "article", lastmod: "2026-12-26",
    breadcrumb: [["Accueil", "index.html"], ["Formations", "formations.html"], ["VCA Base", "formation-vca-base.html"], ["C'est quoi le VCA ?", "article-cest-quoi-le-vca.html"]] },
  { file: "article-cest-quoi-le-beps.html", graph: ["organization", "breadcrumb", "article"], image: OG_ART_BEPS, ogType: "article", lastmod: "2026-12-26",
    breadcrumb: [["Accueil", "index.html"], ["Formations", "formations.html"], ["Premiers secours", "formation-beps-premiers-secours.html"], ["C'est quoi le BEPS ?", "article-cest-quoi-le-beps.html"]] },
  { file: "article-harnais-nacelle-obligatoire.html", graph: ["organization", "breadcrumb", "article"], image: OG_ART_HAR, ogType: "article", lastmod: "2026-12-26",
    breadcrumb: [["Accueil", "index.html"], ["Formations", "formations.html"], ["Nacelles élévatrices", "formation-nacelles-elevatrices.html"], ["Harnais en nacelle", "article-harnais-nacelle-obligatoire.html"]] },
  { file: "article-devenir-conseiller-prevention-niveau-3.html", graph: ["organization", "breadcrumb", "article"], image: OG_ART_CP3, ogType: "article", lastmod: "2026-12-26",
    breadcrumb: [["Accueil", "index.html"], ["Formations", "formations.html"], ["Conseiller en prévention niveau III", "formation-conseiller-prevention-niveau-3.html"], ["Devenir conseiller", "article-devenir-conseiller-prevention-niveau-3.html"]] },
  /* Articles fibre (reprise des URL de l'ancien site) : page autonome canonique ; la page de formation les propose aussi en modale. */
  { file: "article-fibre-parcours-professionnels.html", graph: ["organization", "breadcrumb", "article"], image: OG_ART_FIB1, ogType: "article", lastmod: "2026-10-01",
    breadcrumb: [["Accueil", "index.html"], ["Formations", "formations.html"], ["Fibre optique", "formation-fibre-optique.html"], ["Parcours professionnels", "article-fibre-parcours-professionnels.html"]] },
  { file: "article-fibre-devenir-expert.html", graph: ["organization", "breadcrumb", "article"], image: OG_ART_FIB2, ogType: "article", lastmod: "2026-10-01",
    breadcrumb: [["Accueil", "index.html"], ["Formations", "formations.html"], ["Fibre optique", "formation-fibre-optique.html"], ["Devenir expert", "article-fibre-devenir-expert.html"]] },
  /* Versions linguistiques INDEXABLES (registre ALTERNATES), rendues depuis la page française déjà régénérée ci-dessus
     (scripts/lang-pages.js). `lang` → <html lang>, og:locale, inLanguage. Les articles lus en modale ne sont décrits que sur la page française. */
  { file: "veiligheidsopleidingen.html", lang: "nl", source: "formations.html", lastmod: "2026-12-26", graph: ["organization", "courseList"] },
  { file: "vca-basis-opleiding.html", lang: "nl", source: "formation-vca-base.html", lastmod: "2026-12-26", graph: ["organization", "breadcrumb", "course"], image: OG_VCA,
    breadcrumb: crumbs("vca-basis-opleiding.html", ["vca.bc_home", "vca.bc_formations", "vca.bc_current"]) },
  { file: "vca-training-brussels.html", lang: "en", source: "formation-vca-base.html", lastmod: "2026-12-26", graph: ["organization", "breadcrumb", "course"], image: OG_VCA,
    breadcrumb: crumbs("vca-training-brussels.html", ["vca.bc_home", "vca.bc_formations", "vca.bc_current"]) },
  ...["vca-schulung-bruessel.html", "corso-vca-bruxelles.html", "curs-vca-bruxelles.html", "vca-obuchenie-bryuksel.html", "vca-dawra-bruxelles.html"].map((file) => (
    { file, lang: LangPages.PAGES.find((p) => p.file === file).lang, source: "formation-vca-base.html", lastmod: "2026-12-26", graph: ["organization", "breadcrumb", "course"], image: OG_VCA,
      breadcrumb: crumbs(file, ["vca.bc_home", "vca.bc_formations", "vca.bc_current"]) })),
  { file: "vol-vca-opleiding.html", lang: "nl", source: "formation-vca-ligne-hierarchique.html", lastmod: "2026-12-25", graph: ["organization", "breadcrumb", "course"], image: OG_VLH,
    breadcrumb: crumbs("vol-vca-opleiding.html", ["fx.bc_home", "fx.bc_formations", "dd.vca_hier"]) },
  { file: "vol-vca-training-brussels.html", lang: "en", source: "formation-vca-ligne-hierarchique.html", lastmod: "2026-12-26", graph: ["organization", "breadcrumb", "course"], image: OG_VLH,
    breadcrumb: crumbs("vol-vca-training-brussels.html", ["fx.bc_home", "fx.bc_formations", "dd.vca_hier"]) },
  { file: "hoogwerker-opleiding.html", lang: "nl", source: "formation-nacelles-elevatrices.html", lastmod: "2026-12-26", graph: ["organization", "breadcrumb", "course"], image: OG_NACELLES,
    breadcrumb: crumbs("hoogwerker-opleiding.html", ["search.page_home_t", "nav.formations", "dd.nacelle"]) },
  { file: "ba4-ba5-opleiding.html", lang: "nl", source: "formation-ba4-ba5.html", lastmod: "2026-12-25", graph: ["organization", "breadcrumb", "course"], image: OG_BA,
    breadcrumb: crumbs("ba4-ba5-opleiding.html", ["fx.bc_home", "fx.bc_formations", "dd.ba45"]) },
  { file: "diisocyanaten-opleiding.html", lang: "nl", source: "formation-diisocyanates.html", lastmod: "2026-12-26", graph: ["organization", "breadcrumb", "course"], image: OG_DII,
    breadcrumb: crumbs("diisocyanaten-opleiding.html", ["fx.bc_home", "fx.bc_formations", "dd.diiso"]) }
];
/* Pages techniques : jamais indexées, jamais dans le sitemap. */
const TECHNICAL = ["404.html", "docs/maquettes/wisy-safety-header.html", "docs/maquettes/wisy-safety-footer.html"];

/* ------------------------------------------------------------------ utilitaires */
const decode = (s) => String(s || "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'");
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const exists = (f) => fs.existsSync(path.join(ROOT, f));

/* Textes français AFFICHÉS sur le site (clés i18n) : les données structurées reprennent ces libellés
   mot pour mot (ex. « VCA de base », titre visible de la carte), pas ceux de l'assistant. */
let FR = null, ALL = null;
function fr(key) {
  if (!FR) {
    const ctx = { window: {} }; ctx.window.I18N = {}; vm.createContext(ctx);
    ["common", "search", "formations", "home", "nacelles", "vca", "fiches"].forEach((n) => vm.runInContext(read("js/i18n-data-" + n + ".js"), ctx));
    ALL = ctx.window.I18N; FR = ALL.fr;
  }
  return FR[key];
}
/* Même chose dans la langue d'une version linguistique (texte AFFICHÉ sur cette version). */
function trl(lang, key) {
  if (!lang || lang === "fr") return fr(key);
  fr("meta.title");
  const v = ALL[lang] && ALL[lang][key];
  if (v == null) throw new Error("clé « " + key + " » absente en " + lang);
  return v;
}

function metaOf(html) {
  const title = decode(((html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || "").trim());
  const tag = (html.match(/<meta\s[^>]*name="description"[^>]*>/i) || [])[0] || "";
  const description = decode((tag.match(/\scontent="([^"]*)"/i) || [])[1] || "");
  const h1 = decode(((html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) || [])[1] || "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim());
  return { title, description, h1 };
}

/* ------------------------------------------------------------------ JSON-LD */
function organization() {
  return {
    "@type": ["EducationalOrganization", "LocalBusiness"],
    "@id": ORG_ID,
    name: C.company,
    legalName: LEGAL.legalName,
    vatID: LEGAL.vatID,
    url: ORIGIN + "/",
    logo: ORIGIN + "/assets/images/logo/logo.png",
    image: ORIGIN + "/" + OG_DEFAULT.file,
    email: C.email,
    telephone: C.phone.replace(/\s+/g, ""),
    address: { "@type": "PostalAddress", streetAddress: C.street, postalCode: C.postalCode, addressLocality: C.city, addressCountry: "BE" },
    geo: { "@type": "GeoCoordinates", latitude: C.geo.latitude, longitude: C.geo.longitude },
    hasMap: C.map,
    openingHoursSpecification: C.openingHours.map((h) => ({ "@type": "OpeningHoursSpecification", dayOfWeek: h.days, opens: h.opens, closes: h.closes })),
    areaServed: (C.areaServed || []).map((name) => ({ "@type": "AdministrativeArea", name })),
    contactPoint: { "@type": "ContactPoint", contactType: "customer service", email: C.email, telephone: C.phone.replace(/\s+/g, ""), url: ORIGIN + "/" + C.contactUrl }
  };
}
const providerOf = () => ({ "@type": "EducationalOrganization", name: C.company, url: ORIGIN + "/" });

/* Offre schema.org d'un prix du registre (js/trainings-data.js). Décision de Wisy Safety du 10/12/2026 : tous les prix sont
   TVA comprise → `valueAddedTaxIncluded: true` ; un prix qui ne serait pas TVA comprise n'est jamais publié (null).
   Tarif journalier (fibre optique) : UnitPriceSpecification « par jour de formation » (unitCode DAY). */
function offerOf(price, unit, url) {
  if (!price || price.vatIncluded !== true) return null;
  const amount = String(price.amountCents / 100);
  const spec = unit === "day"
    ? { "@type": "UnitPriceSpecification", price: amount, priceCurrency: price.currency, valueAddedTaxIncluded: true, unitCode: "DAY", unitText: "jour de formation" }
    : { "@type": "PriceSpecification", price: amount, priceCurrency: price.currency, valueAddedTaxIncluded: true };
  return { "@type": "Offer", category: "Paid", url: url, price: amount, priceCurrency: price.currency, priceSpecification: spec };
}

const NODES = {
  organization,
  website: () => ({ "@type": "WebSite", "@id": WEBSITE_ID, url: ORIGIN + "/", name: Site.SITE_NAME, inLanguage: "fr", publisher: { "@id": ORG_ID } }),
  /* Page web (ajoutée à CHAQUE page publique, sauf la page Contact qui a déjà son nœud ContactPage) : relie la page au site,
     à son fil d'Ariane, à son image de partage et — pour une page de formation — à la formation décrite (`mainEntity`).
     `dateModified` uniquement quand une date réelle de modification est connue (DOCS → lastmod). */
  webPage: (doc, meta) => {
    const url = Site.absoluteUrl(doc.file), img = doc.image || OG_DEFAULT;
    const node = {
      "@type": "WebPage",
      "@id": url + "#webpage",
      url,
      name: meta.title,
      description: meta.description,
      inLanguage: doc.lang || "fr",
      isPartOf: { "@id": WEBSITE_ID },
      primaryImageOfPage: { "@type": "ImageObject", url: ORIGIN + "/" + img.file, width: img.width, height: img.height }
    };
    if (doc.breadcrumb) node.breadcrumb = { "@id": url + "#breadcrumb" };
    if (doc.graph.includes("course")) node.mainEntity = { "@id": url + "#course" };
    if (doc.lastmod) node.dateModified = doc.lastmod;
    return node;
  },
  breadcrumb: (doc) => ({
    "@type": "BreadcrumbList",
    "@id": Site.absoluteUrl(doc.file) + "#breadcrumb",
    itemListElement: doc.breadcrumb.map(([name, file], i) => ({ "@type": "ListItem", position: i + 1, name, item: Site.absoluteUrl(file) }))
  }),
  /* Généralisé à TOUTES les formations à page dédiée (registre js/trainings-data.js) : la fiche
     correspond au fichier de la page (doc.file), pas à une formation figée. */
  course: (doc, meta) => {
    /* Version linguistique : même formation que sa page source, textes dans la langue de la page. */
    const t = Trainings.all().filter((x) => x.url === (doc.source || doc.file))[0];
    const L = doc.lang || "fr", T = (k) => trl(L, k);
    const node = {
      "@type": "Course",
      "@id": Site.absoluteUrl(doc.file) + "#course",
      name: L === "fr" ? t.fullTitle : T(t.fullTitleKey),
      description: meta.description,
      url: Site.absoluteUrl(doc.file),
      image: ORIGIN + "/" + t.images.og
    };
    /* Autres noms affichés sur le site (VCA Base : « VCA de base », « B-VCA »). */
    /* (dans une autre langue : seuls les sigles, identiques partout — « B-VCA ») */
    const alt = (t.alternateNames || []).filter((n) => L === "fr" || /^[A-Z0-9-]+$/.test(n));
    if (alt.length) node.alternateName = alt;
    /* Langues : uniquement si confirmées (VCA Base : `languages: null` → aucune `inLanguage`, jamais devinée). */
    if (t.languages && t.languages.length) node.inLanguage = t.languages.slice();
    /* Durée et prix : uniquement s'ils sont confirmés (fiches 2026-10-01 : null → aucun timeRequired, aucune offre). */
    if (t.durationDays != null) node.timeRequired = "P" + t.durationDays + "D";
    else if (t.durationHours != null) node.timeRequired = "PT" + t.durationHours + "H";
    node.provider = providerOf();
    /* Format CONFIRMÉ (présentiel, dans le centre Wisy Safety) : une `CourseInstance` qui décrit le mode et le lieu — JAMAIS de
       date (les sessions datées viennent de la feuille de réservation et sont décrites à l'exécution par js/formation-vca.js). */
    if (t.format === "in-person" && t.venue === "centre") {
      const instance = {
        "@type": "CourseInstance",
        courseMode: "Onsite",
        location: { "@type": "Place", name: C.company, address: { "@type": "PostalAddress", streetAddress: C.street, postalCode: C.postalCode, addressLocality: C.city, addressCountry: "BE" } }
      };
      if (t.durationDays != null) instance.courseWorkload = "P" + t.durationDays + "D";
      node.hasCourseInstance = [instance];
    }
    /* Ce que la formation prépare / délivre, tel qu'AFFICHÉ (« Certification VCA après réussite de l'examen »). */
    /* (autre langue : seulement si le libellé affiché est traduit — VCA Base) */
    if (t.exam && t.exam.included === true && t.certification && (L === "fr" || t.id === "vca-base")) node.educationalCredentialAwarded = L === "fr" ? t.certification : T("vca.gl_cert_v");
    /* Programme officiel (VCA Base : 4 chapitres, 12 sujets) — libellés FRANÇAIS affichés (clés vca.prog_*). */
    if (t.id === "vca-base" && t.programme) {
      node.syllabusSections = t.programme.map((ch) => ({
        "@type": "Syllabus",
        name: ch.id + " — " + T("vca.prog_" + ch.id.toLowerCase() + "_t"),
        description: ch.subjects.map((s) => T("vca.prog_" + s.id.toLowerCase().replace(".", "") + "_t")).join(" · ")
      }));
      node.teaches = t.programme.reduce((all, ch) => all.concat(ch.subjects.map((s) => T("vca.prog_" + s.id.toLowerCase().replace(".", "") + "_t"))), []);
    }
    /* Formation payante réglée sur place (aucun montant publié) : offre de catégorie « Paid », sans prix inventé. */
    if (!t.price && t.payment === "on-site") {
      node.offers = { "@type": "Offer", category: "Paid", url: Site.absoluteUrl(t.signupUrl || doc.file) };
    }
    const offer = offerOf(t.price, t.priceUnit, Site.absoluteUrl(t.signupUrl || doc.file));
    if (offer) node.offers = offer;
    return node;
  },
  /* Service « VCA Entreprise » — faits du registre js/trainings-data.js (`vcaEntreprise`), tous affichés sur la page. Offre
     uniquement si un prix TVA comprise est publié (aujourd'hui : sur devis → aucune offre). Aucun `areaServed`, aucune note,
     aucun avis : rien qui ne soit établi. */
  service: (doc, meta) => {
    const S = Trainings.vcaEntreprise;
    return {
      "@type": "Service",
      "@id": Site.absoluteUrl(doc.file) + "#service",
      name: S.fullTitle,
      serviceType: "Accompagnement à la certification VCA (LSC) d'une entreprise",
      description: meta.description,
      url: Site.absoluteUrl(doc.file),
      image: ORIGIN + "/" + S.images.og,
      provider: { "@id": ORG_ID },
      audience: { "@type": "BusinessAudience", audienceType: "Entreprises qui interviennent chez des donneurs d'ordre" },
      ...(offerOf(S.price, S.priceUnit, Site.absoluteUrl(doc.file)) ? { offers: offerOf(S.price, S.priceUnit, Site.absoluteUrl(doc.file)) } : {})
    };
  },
  /* WiSy Coordination — service générique décrit sur la page, aucun fait propre à Wisy Safety
     (agrément, niveau A/B couvert, zone) n'est encore confirmé : ni `offers`, ni `areaServed`, ni `audience`. */
  coordinationService: (doc, meta) => ({
    "@type": "Service",
    "@id": Site.absoluteUrl(doc.file) + "#service",
    name: "WiSy Coordination",
    serviceType: "Coordination sécurité-santé de chantiers temporaires ou mobiles",
    description: meta.description,
    url: Site.absoluteUrl(doc.file),
    provider: { "@id": ORG_ID }
  }),
  /* Accompagnement en sécurité (2026-12-25) — faits affichés sur la page : zone d'intervention et public ; sur devis → aucune offre. */
  supportService: (doc, meta) => ({
    "@type": "Service",
    "@id": Site.absoluteUrl(doc.file) + "#service",
    name: "Accompagnement en sécurité",
    serviceType: "Accompagnement en prévention et sécurité au travail",
    description: meta.description,
    url: Site.absoluteUrl(doc.file),
    provider: { "@id": ORG_ID },
    areaServed: ["Bruxelles", "Wallonie"],
    audience: { "@type": "BusinessAudience", audienceType: "Entreprises" }
  }),
  /* Article : titre = H1 affiché, dates = celles du registre ET affichées sur la page, auteur/éditeur =
     l'organisation Wisy (aucune personne inventée). */
  article: (doc, meta) => {
    const p = Site.pages().filter((x) => x.url === doc.file)[0];
    return {
      "@type": "Article",
      headline: meta.h1,
      description: meta.description,
      url: Site.absoluteUrl(doc.file),
      mainEntityOfPage: Site.absoluteUrl(doc.file),
      image: ORIGIN + "/" + doc.image.file,
      inLanguage: "fr",
      datePublished: p.published,
      dateModified: p.modified || p.published,
      author: { "@id": ORG_ID },
      publisher: { "@id": ORG_ID },
      ...citationOf(p.id)
    };
  },
  /* Articles lus en modale sur une page de formation (#article-<slug>) : mêmes règles, URL avec ancre. */
  articles: (doc) => ({
    "@type": "ItemList",
    name: "Articles",
    itemListElement: Site.pages().filter((p) => p.kind === "article" && p.url.indexOf(doc.file + "#") === 0).map((p, i) => ({
      "@type": "ListItem", position: i + 1,
      item: Object.assign({ "@type": "Article", headline: p.title, url: Site.absoluteUrl(doc.file) + p.url.slice(doc.file.length), inLanguage: "fr",
        datePublished: p.published, dateModified: p.modified || p.published, author: { "@id": ORG_ID }, publisher: { "@id": ORG_ID } }, citationOf(p.id))
    }))
  }),
  courseList: (doc) => ({
    "@type": "ItemList",
    name: doc.lang ? trl(doc.lang, "nav.formations") + " Wisy Safety" : "Formations Wisy Safety",
    itemListElement: Site.formations().map((f, i) => ({
      "@type": "ListItem", position: i + 1,
      item: { "@type": "Course", name: trl(doc.lang, f.titleKey), description: trl(doc.lang, f.descKey), url: Site.absoluteUrl(LangPages.localPath(f.url, doc.lang)), provider: providerOf() }
    }))
  }),
  contactPage: (doc, meta) => ({ "@type": "ContactPage", url: Site.absoluteUrl(doc.file), name: meta.title }),
  /* Les deux parcours régionaux de la page Certificateur PEB — SOURCE UNIQUE js/peb-data.js. Offre = prix de la formation
     seule, par personne, TVA comprise (registre : WisyTrainings.peb) ; sur devis depuis le 17/12/2026 → aucune offre. Les frais administratifs régionaux,
     fixés par l'autorité, n'en font pas partie. */
  pebCourses: (doc, meta) => ({
    "@type": "ItemList",
    name: "Certificateur PEB — Wisy Safety",
    itemListElement: [[Peb.brussels, "peb-brussels"], [Peb.wallonia, "peb-wallonia"]].map(([r, id], i) => {
      const o = Trainings.priceOf(id), offer = o ? offerOf(o.price, o.unit, Site.absoluteUrl(doc.file) + "#tarifs") : null;
      return {
        "@type": "ListItem", position: i + 1,
        item: {
          "@type": "Course",
          name: r.scope,
          description: meta.description,
          url: Site.absoluteUrl(doc.file),
          inLanguage: ["fr"],
          provider: providerOf(),
          ...(offer ? { offers: offer } : {})
        }
      };
    })
  })
};

/* Sources officielles citées par un article (js/sources-data.js) → propriété schema.org `citation`. */
function citationOf(pageId) {
  const ids = Sources.ARTICLE_SOURCES[pageId];
  if (!ids || !ids.length) return {};
  return { citation: ids.map((id) => { const d = Sources.doc(id); return { "@type": "CreativeWork", name: d.title, url: d.url, publisher: { "@type": "Organization", name: d.org } }; }) };
}

function graphFor(doc, meta) {
  /* Nœud WebPage ajouté à chaque page (juste après l'organisation), sauf si la page a déjà son type de page (ContactPage). */
  const keys = doc.graph.includes("contactPage") ? doc.graph : [doc.graph[0], "webPage"].concat(doc.graph.slice(1));
  return { "@context": "https://schema.org", "@graph": keys.map((k) => NODES[k](doc, meta)) };
}

/* ------------------------------------------------------------------ bloc <head> */
/* Balises propres aux articles (Open Graph « article ») : dates du registre. */
function articleMeta(doc) {
  if (doc.ogType !== "article") return [];
  const p = Site.pages().filter((x) => x.url === doc.file)[0];
  return [
    '<meta property="article:published_time" content="' + p.published + '">',
    '<meta property="article:modified_time" content="' + (p.modified || p.published) + '">'
  ];
}
/* hreflang RÉCIPROQUES (URLs absolues) entre une page et ses versions linguistiques indexables + x-default (français) ;
   og:locale:alternate pour les autres langues du groupe. Aucune autre page n'en reçoit : les 10 langues du sélecteur sont
   la MÊME adresse traduite en JavaScript, pas des pages distinctes. */
function alternateTags(doc) {
  const group = LangPages.alternatesOf(doc.file);
  if (!group) return [];
  const self = group.find((g) => g.file === doc.file);
  return group.map((g) => '<link rel="alternate" hreflang="' + g.hreflang + '" href="' + Site.absoluteUrl(g.file) + '">')
    .concat(['<link rel="alternate" hreflang="x-default" href="' + Site.absoluteUrl(group[0].file) + '">'])
    .concat(group.filter((g) => g !== self).map((g) => '<meta property="og:locale:alternate" content="' + g.ogLocale + '">'));
}
function headBlock(doc, meta) {
  const url = Site.absoluteUrl(doc.file);
  const img = doc.image || OG_DEFAULT;
  const imgUrl = ORIGIN + "/" + img.file;
  return [
    HEAD_START,
    ...(doc.noindex ? ['<meta name="robots" content="noindex,follow">'] : []),
    '<link rel="canonical" href="' + url + '">',
    '<meta name="theme-color" content="#F4FAF9">',
    '<meta property="og:type" content="' + (doc.ogType || "website") + '">',
    '<meta property="og:site_name" content="' + esc(Site.SITE_NAME) + '">',
    '<meta property="og:locale" content="' + ((LangPages.PAGES.find((p) => p.file === doc.file) || {}).ogLocale || "fr_BE") + '">',
    ...alternateTags(doc),
    '<meta property="og:title" content="' + esc(meta.title) + '">',
    '<meta property="og:description" content="' + esc(meta.description) + '">',
    '<meta property="og:url" content="' + url + '">',
    '<meta property="og:image" content="' + imgUrl + '">',
    '<meta property="og:image:width" content="' + img.width + '">',
    '<meta property="og:image:height" content="' + img.height + '">',
    '<meta property="og:image:alt" content="' + esc(img.alt) + '">',
    ...articleMeta(doc),
    '<meta name="twitter:card" content="summary_large_image">',
    '<meta name="twitter:title" content="' + esc(meta.title) + '">',
    '<meta name="twitter:description" content="' + esc(meta.description) + '">',
    '<meta name="twitter:image" content="' + imgUrl + '">',
    '<meta name="twitter:image:alt" content="' + esc(img.alt) + '">',
    '<script type="application/ld+json">' + JSON.stringify(graphFor(doc, meta)).replace(/</g, "\\u003c") + "</script>",
    HEAD_END
  ].join("\n");
}
const technicalBlock = () => [HEAD_START, '<meta name="robots" content="noindex,nofollow">', HEAD_END].join("\n");

/* Balises SEO écrites à la main AVANT la génération : retirées une fois (jamais de doublon). */
const LEGACY = [
  /[ \t]*<link rel="canonical"[^>]*>\n?/g,
  /[ \t]*<link rel="alternate" hreflang="[^"]*"[^>]*>\n?/g,
  /[ \t]*<meta property="og:[^"]*"[^>]*>\n?/g,
  /[ \t]*<meta name="twitter:[^"]*"[^>]*>\n?/g,
  /[ \t]*<meta name="theme-color"[^>]*>\n?/g,
  /[ \t]*<meta name="robots"[^>]*>\n?/g,
  /[ \t]*<script type="application\/ld\+json">[\s\S]*?<\/script>\n?/g
];
const MARKERS = /[ \t]*<!-- seo:start[^>]*-->[\s\S]*?<!-- seo:end -->\n?/;

function withBlock(html, block) {
  if (MARKERS.test(html)) return html.replace(MARKERS, () => block + "\n");
  const i = html.indexOf("<head>"), j = html.indexOf("</head>");
  if (i < 0 || j < 0) throw new Error("<head> introuvable");
  let head = html.slice(i, j);
  LEGACY.forEach((re) => { head = head.replace(re, ""); });
  const anchor = head.match(/<meta\s[^>]*name="description"[^>]*>\n?/i) || head.match(/<title[^>]*>[\s\S]*?<\/title>\n?/i);
  if (!anchor) throw new Error("ni description ni titre : point d'insertion introuvable");
  const at = head.indexOf(anchor[0]) + anchor[0].length;
  const glue = anchor[0].endsWith("\n") ? "" : "\n";
  head = head.slice(0, at) + glue + block + "\n" + head.slice(at);
  return html.slice(0, i) + head + html.slice(j);
}

/* ------------------------------------------------------------------ sitemap + robots */
function sitemap() {
  /* <lastmod> seulement quand une date RÉELLE de modification est connue (jamais une date inventée). */
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    DOCS.filter((d) => !d.noindex).map((d) => "  <url><loc>" + Site.absoluteUrl(d.file) + "</loc>" + (d.lastmod ? "<lastmod>" + d.lastmod + "</lastmod>" : "") + "</url>").join("\n") + "\n</urlset>\n";
}
function robots() {
  return [
    "# Wisy Safety — tout le site public est explorable (CSS, JS et images compris : ils servent au rendu).",
    "# Les pages techniques (admin, 404, maquettes) et le formulaire d'inscription portent `noindex` ; rien n'est bloqué ici pour que",
    "# les moteurs puissent lire cette consigne.",
    "User-agent: *",
    "Allow: /",
    "",
    "Sitemap: " + ORIGIN + "/sitemap.xml",
    ""
  ].join("\n");
}

/* ------------------------------------------------------------------ orchestration */
function generate() {
  const out = {};
  DOCS.forEach((doc) => {
    /* Version linguistique : TOUJOURS rendue depuis sa page source (déjà régénérée plus haut dans DOCS). */
    let html = doc.source ? LangPages.render(LangPages.PAGES.find((p) => p.file === doc.file), out[doc.source] || read(doc.source)) : Menu.inject(doc.file, read(doc.file), fr);
    /* Section « Nos tarifs » (formations.html#tarifs) : régénérée depuis le registre des prix (scripts/build-tarifs.js). */
    if (doc.file === "formations.html") html = Tarifs.inject(html, fr);
    /* Fiches d'information lues en ligne : encart de la page, depuis scripts/build-fiches.js (la version linguistique vient de sa source). */
    if (!doc.source) html = LangPages.langLinks(Fiches.inject(doc.file, html, fr), doc.file);
    /* Texte des prix de la page (TVA comprise), dans la langue de la page : registre → scripts/build-prices.js. */
    html = PriceText.inject(html);
    out[doc.file] = withBlock(html, headBlock(doc, metaOf(html)));
  });
  TECHNICAL.forEach((f) => { if (exists(f)) out[f] = withBlock(read(f), technicalBlock()); });
  out["sitemap.xml"] = sitemap();
  out["robots.txt"] = robots();
  Object.assign(out, Fiches.scripts());
  return out;
}

if (require.main === module) {
  const next = generate();
  const check = process.argv.includes("--check");
  let stale = 0;
  Object.keys(next).forEach((f) => {
    const cur = exists(f) ? read(f) : null;
    if (cur === next[f]) return;
    stale++;
    if (check) console.error("✗ " + f + " n'est plus à jour.");
    else { fs.writeFileSync(path.join(ROOT, f), next[f], "utf8"); console.log("✓ " + f); }
  });
  if (check) {
    if (stale) { console.error("→ lancez `node scripts/build-seo.js`."); process.exit(1); }
    console.log("✓ SEO à jour (" + Object.keys(next).length + " fichiers).");
  } else if (!stale) console.log("✓ déjà à jour.");
}

module.exports = { generate, DOCS, TECHNICAL, HEAD_START, HEAD_END, metaOf, ORG_ID, LEGAL };
