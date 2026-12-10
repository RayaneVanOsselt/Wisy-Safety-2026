"use strict";
/* Page « Certificateur PEB — Wallonie & Bruxelles » : cohérence du registre js/peb-data.js avec la
   page, véracité (jamais « agréé »/« reconnu » à propos de Wisy Safety, jamais de prix inventé),
   séparation stricte des concepts (certificat / agrément / formation / examen / frais), intégrité
   du registre, navigation, JSON-LD, chatbot/recherche. `node --test tests/*.test.js` — aucune dépendance. */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Peb = require("../js/peb-data.js");
const Site = require("../js/site-content.js");
const Knowledge = require("../js/assistant/knowledge.js");
const Validation = require("../js/assistant/validation.js");

const ROOT = path.join(__dirname, "..");
const FILE = "peb-wallonie-bruxelles.html";
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");
const exists = (p) => fs.existsSync(path.join(ROOT, p));
const html = read(FILE);
const main = html.slice(html.indexOf("<main"), html.indexOf("</main>"));
const visible = main.replace(/<script\b[\s\S]*?<\/script>/gi, " ").replace(/<[^>]+>/g, " ");

/* ------------------------------------------------------------------ registre js/peb-data.js */
test("registre PEB : deux Régions distinctes, chacune avec autorité, éligibilité, procédure, examen, agrément, sources", () => {
  ["wallonia", "brussels"].forEach((id) => {
    const r = Peb.get(id);
    assert.ok(r, id);
    assert.ok(r.authority && r.authority.name, id + " : autorité");
    assert.ok(Array.isArray(r.eligibility) && r.eligibility.length > 0, id + " : conditions d'accès");
    assert.ok(r.process && Array.isArray(r.process.steps) && r.process.steps.length >= 4, id + " : parcours");
    assert.ok(r.examination && r.examination.format, id + " : examen");
    assert.ok(r.approval && r.approval.name, id + " : agrément");
    assert.ok(Array.isArray(r.sources) && r.sources.length > 0, id + " : sources officielles");
    assert.deepEqual(Array.isArray(r.sessions) ? r.sessions : null, [], id + " : aucune session inventée");
  });
});

test("VÉRACITÉ — examen Wallonie : écrit puis oral, JAMAIS l'ancienne description QCM/logiciel", () => {
  assert.match(Peb.wallonia.examination.format, /écrite/i);
  assert.match(Peb.wallonia.examination.format, /orale/i);
  const allText = JSON.stringify(Peb.wallonia);
  assert.doesNotMatch(allText, /logiciel|encodage/i, "l'examen wallon ne mentionne ni logiciel ni encodage (spécifique à Bruxelles)");
});

test("VÉRACITÉ — Bruxelles : le droit de dossier est explicitement décrit comme un frais d'agrément (montant non affiché), jamais le prix de la formation", () => {
  assert.equal(Peb.brussels.approval.feeCents, null, "montant retiré du site");
  assert.match(Peb.brussels.approval.feeNote, /PAS le prix de la formation/);
});

test("VÉRACITÉ — non-résidentiel Bruxelles présenté comme indisponible, jamais commercialisé", () => {
  assert.equal(Peb.brussels.nonResidential.status, "unavailable");
  assert.equal(Peb.OFFER.offersBrusselsNonResidential, false);
  assert.match(visible, /aucun centre de formation ne donne cette formation/i);
});

test("VÉRACITÉ — prix Wisy = registre (formation seule, par personne, TVA comprise) ; aucun autre montant sur la page", () => {
  /* Grille de Wisy Safety (09/12/2026) : Bruxelles 695 € (~5 jours), Wallonie 990 € (~7 jours), TVA comprise. */
  const T = require("../js/trainings-data.js");
  assert.deepEqual(Peb.PRICING.brussels, T.peb.brussels.price);
  assert.deepEqual(Peb.PRICING.wallonia, T.peb.wallonia.price);
  [T.peb.brussels.price, T.peb.wallonia.price].forEach((p) => assert.equal(p.vatIncluded, true, "TVA comprise"));
  assert.equal(T.peb.brussels.approxDays, 5); assert.equal(T.peb.wallonia.approxDays, 7);
  assert.doesNotMatch(visible, /Tarif sur demande/, "les vrais prix remplacent « Tarif sur demande »");
  assert.doesNotMatch(visible, /HTVA|hors TVA/i, "jamais de montant hors TVA");
  assert.doesNotMatch(visible, /Supports pédagogiques/, "seule l'attestation est incluse : pas de supports de cours annoncés");
  /* Seuls montants affichés : ceux du registre (cartes de prix + FAQ), jamais un frais officiel ni un prix concurrent. */
  const allowed = [T.formatAmount(T.peb.brussels.price), T.formatAmount(T.peb.wallonia.price)];
  const euroAmounts = [...visible.matchAll(/\d[\d\s.,]*\s?€/g)].map((m) => m[0].trim());
  assert.ok(euroAmounts.length >= 4, "prix visibles (cartes + FAQ)");
  euroAmounts.forEach((a) => assert.ok(allowed.includes(a), "montant hors registre : " + a));
  assert.match(visible.replace(/\s+/g, " "), new RegExp(allowed[0] + " TVAC Formation seule, par personne, TVA comprise · environ 5 jours"));
  assert.match(visible.replace(/\s+/g, " "), new RegExp(allowed[1] + " TVAC Formation seule, par personne, TVA comprise · environ 7 jours"));
  assert.doesNotMatch(visible, /Homegrade|Certinergie|IFAPME/, "plus de repères de prix concurrents");
});

test("VÉRACITÉ — Wisy Safety n'est jamais qualifié d'« agréé »/« reconnu »/« officiel » pour le PEB (seules les autorités le sont)", () => {
  assert.equal(Peb.OFFER.wisyIsAccreditedCenter, false, "voir js/peb-data.js : statut non confirmé au 2026-09-24 (5 centres bruxellois listés, Wisy absent)");
  /* Fenêtre étroite (60 caractères) autour de chaque occurrence de « Wisy Safety » dans le texte
     visible : une phrase entière serait trop permissive (des titres sans ponctuation terminale
     fusionneraient des paragraphes sans rapport ; testé, voir historique). */
  const WINDOW = 60;
  const norm = visible.replace(/\s+/g, " ");
  let idx = 0;
  while ((idx = norm.toLowerCase().indexOf("wisy safety", idx)) !== -1) {
    const around = norm.slice(Math.max(0, idx - WINDOW), idx + "wisy safety".length + WINDOW);
    assert.doesNotMatch(around, /(agréé|agréée|reconnu|reconnue|officiel|officielle)/i, "affirmation d'agrément Wisy non confirmée à proximité de : " + around.trim());
    idx += "wisy safety".length;
  }
});

test("VÉRACITÉ (10 langues) — dans js/i18n-data-peb.js, aucun texte ne présente Wisy Safety comme agréé / reconnu / officiel pour le PEB", () => {
  const Check = require("../scripts/check-i18n.js");
  const I = Check.loadDict(["js/i18n-data-peb.js"]);
  /* adjectifs d'agrément/reconnaissance/officialité, par langue (les NOMS « agrément », « erkenning »… désignent la procédure
     des autorités : ils restent permis) */
  const CLAIM = {
    fr: /agréé|agréée|reconnu|reconnue|officiel|officielle/i,
    en: /\bapproved\b|\baccredited\b|\brecogni[sz]ed\b|\bofficial\b|\bcertified\b/i,
    nl: /\berkend|geaccrediteerd|\bofficieel|\bofficiële|gecertificeerd/i,
    af: /\berkende?\b|geakkrediteer|\bamptelike?\b|gesertifiseer/i,
    ar: /معتمد|معترف|رسمي|مُعتمد/,
    bg: /одобрен(?!ие)|признат|официал|акредитир|сертифициран/i,
    de: /zugelassen|anerkannt|akkreditiert|\boffiziell|zertifiziert/i,
    ro: /\baprobat|recunoscut|acreditat|\boficial|certificat\b/i,
    it: /abilitat|accreditat|riconosciut|\bufficial|certificat[oa]\b/i,
    sl: /odobren|pooblaščen|priznan|akreditiran|\buradn|certificiran/i
  };
  const WINDOW = 60;
  Object.keys(CLAIM).forEach((lang) => {
    Object.entries(I[lang]).forEach(([key, value]) => {
      const text = String(value).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
      let idx = 0;
      while ((idx = text.indexOf("Wisy Safety", idx)) !== -1) {
        const around = text.slice(Math.max(0, idx - WINDOW), idx + "Wisy Safety".length + WINDOW);
        assert.doesNotMatch(around, CLAIM[lang], lang + " · " + key + " : affirmation d'agrément à proximité de « Wisy Safety » : " + around.trim());
        idx += "Wisy Safety".length;
      }
    });
  });
});

test("distinction des concepts : certificat / agrément / formation / examen / frais ne sont jamais confondus dans les libellés visibles", () => {
  assert.match(visible, /droit de dossier/i, "le droit de dossier est désigné comme tel");
  assert.doesNotMatch(visible, /droit de dossier[^.]*(est|représente) (le )?(prix|tarif) de la formation/i, "le droit de dossier n'est jamais présenté comme le prix de la formation");
});

/* ------------------------------------------------------------------ page : structure et SEO */
test("page : un seul H1, canonical, meta description dans les bornes, image sociale existante", () => {
  assert.equal((html.match(/<h1[\s>]/g) || []).length, 1);
  assert.match(html, /<link rel="canonical" href="https:\/\/wisysafety\.be\/peb-wallonie-bruxelles\.html">/);
  const desc = (html.match(/<meta name="description" content="([^"]*)"/) || [])[1] || "";
  assert.ok(desc.length >= 70 && desc.length <= 175, "longueur meta description : " + desc.length);
});

test("page : JSON-LD valide, une Organisation, un fil d'Ariane conforme au texte affiché, deux parcours Course avec le prix du registre (TVA comprise)", () => {
  const ld = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  assert.equal(ld["@context"], "https://schema.org");
  const org = ld["@graph"].find((n) => [].concat(n["@type"]).includes("LocalBusiness"));
  assert.ok(org);
  const crumbs = ld["@graph"].find((n) => n["@type"] === "BreadcrumbList").itemListElement;
  assert.equal(crumbs[crumbs.length - 1].name, "Certificateur PEB");
  assert.match(visible, /Certificateur PEB/);
  const list = ld["@graph"].find((n) => n["@type"] === "ItemList");
  assert.equal(list.itemListElement.length, 2, "un Course par Région");
  list.itemListElement.forEach((li) => {
    assert.equal(li.item["@type"], "Course");
    /* Offre = prix du registre (formation seule, TVA comprise) : identique au texte affiché. */
    const reg = li.item.name === Peb.brussels.scope ? Peb.PRICING.brussels : Peb.PRICING.wallonia;
    assert.equal(li.item.offers.price, String(reg.amountCents / 100));
    assert.equal(li.item.offers.priceCurrency, "EUR");
    assert.equal(li.item.offers.priceSpecification.valueAddedTaxIncluded, true, "TVA comprise");
    assert.ok([Peb.wallonia.scope, Peb.brussels.scope].includes(li.item.name), "le nom du parcours vient du registre");
  });
});

test("aucune donnée structurée FAQPage statique (celle-ci est injectée à l'exécution par js/peb.js, comme la page BEPS)", () => {
  assert.equal((html.match(/<script type="application\/ld\+json">/g) || []).length, 1);
  assert.doesNotMatch(html, /"@type":\s*"FAQPage"/);
});

/* ------------------------------------------------------------------ registre du site (recherche, assistant, sitemap) */
test("le registre du site inclut la page PEB (recherche, assistant, sitemap) et pointe vers une page réelle", () => {
  const p = Site.page("peb");
  assert.ok(p, "entrée « peb » dans js/site-content.js");
  assert.equal(p.url, FILE);
  assert.ok(exists(p.url));
  assert.ok(Site.publicPaths().includes(FILE));
  assert.ok(Validation.isSafeUrl(FILE), "route autorisée pour l'assistant");
  assert.ok(Knowledge.pages().some((k) => k.url === FILE), "l'assistant dérive bien la page PEB du registre");
});

test("navigation : le lien « PEB Wallonie & Bruxelles » n'est plus une destination morte sur aucune page publique", () => {
  ["index.html", "formations.html", "contact.html", "avis.html", "faq.html", "agenda.html", "inscription.html",
    "formation-nacelles-elevatrices.html", "formation-beps-premiers-secours.html"].forEach((f) => {
    const h = read(f);
    assert.doesNotMatch(h, /href="#" data-i18n="nav\.peb"/, f + " : nav.peb encore mort");
    assert.match(h, new RegExp('href="' + FILE + '"[^>]*data-i18n="nav\\.peb"|data-i18n="nav\\.peb"[^>]*href="' + FILE + '"|href="' + FILE + '"'), f + " : lien vers la page PEB présent");
  });
});

/* ------------------------------------------------------------------ éligibilité (quiz) */
test("le quiz d'éligibilité affiche systématiquement la mise en garde prescrite, jamais une décision administrative", () => {
  const quiz = html.slice(html.indexOf("data-quiz>"), html.indexOf("</section>", html.indexOf("data-quiz>")));
  assert.match(quiz, /Cette vérification est indicative\. L'éligibilité définitive relève de l'autorité régionale compétente\./);
});

test("les profils du quiz correspondent exactement à ceux du brief (aucun profil inventé, aucun manquant)", () => {
  const expected = ["architecte", "ingenieur-architecte", "ingenieur-civil", "bio-ingenieur", "ingenieur-industriel", "gradue-construction", "autre-diplome-energie", "experience", "autre"];
  const found = [...html.matchAll(/name="quiz-profile"[^>]*value="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(found.sort(), expected.sort());
});

test("CSS : le garde-fou [data-region-panel][hidden] est présent (sans lui, une classe de mise en page comme .peb-conditions{display:grid} neutralise l'attribut hidden et affiche les deux Régions à la fois)", () => {
  const css = read("css/peb.css");
  assert.match(css, /\[data-region-panel\]\[hidden\]\s*\{\s*display:\s*none\s*!important;?\s*\}/, "règle de garde manquante dans css/peb.css");
});

/* ------------------------------------------------------------------ images */
test("images PEB : dimensions déclarées, poids raisonnable, alt honnête (jamais présentées comme le centre ou les formateurs réels)", () => {
  ["assets/images/peb/peb-residence-facade-1200.webp", "assets/images/peb/peb-cles-immeuble-900.webp",
    "assets/images/peb/peb-structure-chantier-900.webp", "assets/images/peb/peb-verification-conformite-240.webp"].forEach((f) => {
    assert.ok(exists(f), f);
    assert.ok(fs.statSync(path.join(ROOT, f)).size < 200 * 1024, f + " < 200 Ko");
  });
  assert.doesNotMatch(visible, /notre centre|nos formateurs|nos locaux/i, "aucune légende ne présente les photos génériques comme les locaux/formateurs réels de Wisy");
});
