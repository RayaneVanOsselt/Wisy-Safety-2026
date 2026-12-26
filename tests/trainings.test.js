"use strict";
/* Registre central des formations à page dédiée (js/trainings-data.js) et
   cohérence de TOUS ses consommateurs : page, recherche, assistant, miroir
   serveur, inscription, catalogue, navigation, i18n.
   `node --test tests/` (aucune dépendance). */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Trainings = require("../js/trainings-data.js");

const N = Trainings.nacelles;
const ROOT = path.join(__dirname, "..");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");
const exists = (p) => fs.existsSync(path.join(ROOT, p));
const BANNED = /CACES|R486|certifi|agr[ée]{1,2}|reconnu|obligatoire/i;

test("nacelle : faits confirmés par Wisy Safety (durée, langues, format, public) ; tarif de la grille (329 € TVA comprise, par type)", () => {
  assert.equal(N.durationDays, 1);
  assert.deepEqual(N.price, { amountCents: 32900, currency: "EUR", vatIncluded: true }, "grille de Wisy Safety (09/12/2026)");
  assert.ok(!N.pricePending, "plus « en cours de préparation »");
  assert.equal(N.priceUnit, "participant"); assert.equal(N.priceNote, "per-type", "prix par type de nacelle");
  assert.equal(Trainings.formatPrice(N.price), "329 € TVAC");
  assert.equal(Trainings.formatDuration(N.durationDays), "1 jour");
  assert.deepEqual(N.languages, ["fr", "nl", "en"]);
  assert.deepEqual(N.languageLabels, ["Français", "Néerlandais", "Anglais"]);
  assert.equal(N.formatLabel, "Théorie + pratique");
  assert.equal(N.audience.length, 4);
  assert.equal(N.types.length, 7);
});

test("formatPrice : centimes → « … TVAC » ; un prix qui n'est pas TVA comprise n'est jamais formaté (aucun montant hors TVA)", () => {
  /* Décision de Wisy Safety du 10/12/2026 : tous les prix affichés sont TVA comprise, jamais « HTVA ». */
  assert.equal(Trainings.formatPrice({ amountCents: 9500, currency: "EUR", vatIncluded: true }), "95 € TVAC");
  assert.equal(Trainings.formatPrice({ amountCents: 24550, currency: "EUR", vatIncluded: false }), null, "hors TVA : jamais affiché");
  assert.equal(Trainings.formatPrice({ amountCents: 9500, currency: "EUR" }), null, "statut TVA inconnu : jamais affiché");
  assert.ok(!("formatPriceExclVat" in Trainings) && !("vatExcludedCents" in Trainings), "plus aucun calcul hors TVA");
  assert.equal(Trainings.formatAmount({ amountCents: 24550, currency: "EUR", vatIncluded: false }), "245,50 €");
  assert.equal(Trainings.formatPrice(null), null); assert.equal(Trainings.formatAmount(null), null);
  assert.equal(Trainings.formatDuration(2), "2 jours");
});

test("route : page HTML à plat qui existe ; visuels référencés présents", () => {
  assert.equal(Trainings.hasDedicatedPage(N), true);
  assert.ok(exists(N.url), N.url);
  Object.keys(N.images).forEach((k) => assert.ok(exists(N.images[k]), "image " + k + " : " + N.images[k]));
  N.types.forEach((t) => ["640", "960"].forEach((w) => {
    assert.ok(exists("assets/images/nacelles/nacelle-" + t.id + "-" + w + ".webp"), t.id + " " + w);
  }));
});

test("VÉRACITÉ : aucune certification / CACES / agrément dans les faits du registre", () => {
  const text = [N.title, N.fullTitle, N.summary, N.objective, N.formatLabel, N.audience.join(" "),
    N.types.map((t) => t.name).join(" "), N.imageAlt].join(" ");
  assert.doesNotMatch(text, BANNED);
  assert.doesNotMatch(N.keywords.join(" "), /caces|r486|certif/i);
  ["CACES", "certification", "agrément", "obligatoire"].forEach((w) => assert.ok(N.unconfirmed.indexOf(w) !== -1, w));
});

test("page : les faits affichés (tarif TVA comprise, durée, langues, format) = registre", () => {
  const html = read(N.url);
  assert.ok(html.includes('data-price-of="nacelle" data-price="full"><b>' + Trainings.formatAmount(N.price) + "</b> TVAC<"), "tarif du registre (rendu de js/prices.js)");
  assert.ok(html.includes('data-i18n="price.vat_included">TVA comprise<'), "« TVA comprise » sous le montant");
  /* le menu, commun à toutes les pages, met la VCA de base en avant : son prix n'est pas un fait de cette fiche */
  const amounts = [...html.replace(/<script[\s\S]*?<\/script>|<!-- menu:start[\s\S]*?<!-- menu:end -->/g, " ").matchAll(/\d[\d.,]*\s*(?:€|&euro;)/g)].map((m) => m[0]);
  assert.ok(amounts.length && amounts.every((a) => a === Trainings.formatAmount(N.price)), "seul montant de la page : le registre — " + amounts.join(" | "));
  assert.doesNotMatch(html, /HTVA|hors TVA|En cours de préparation/i);
  assert.ok(html.includes('data-i18n="dd.nacelle_dur">' + Trainings.formatDuration(N.durationDays) + "<"), "durée");
  N.languageLabels.forEach((l) => assert.ok(html.includes(">" + l + "<"), "langue " + l));
  assert.ok(html.includes('data-i18n="dd.nacelle_fmt">' + N.formatLabel + "<"), "format");
});

test("page : JSON-LD exact (Course + BreadcrumbList) — durée, langues, offre = registre (TVA comprise), aucune note ni certification", () => {
  const html = read(N.url);
  const ld = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  const course = ld["@graph"].filter((x) => x["@type"] === "Course")[0];
  assert.equal(course.offers.price, String(N.price.amountCents / 100), "offre = registre");
  assert.equal(course.offers.priceCurrency, "EUR");
  assert.equal(course.offers.priceSpecification.valueAddedTaxIncluded, true, "TVA comprise");
  assert.equal(course.timeRequired, "P" + N.durationDays + "D");
  assert.deepEqual(course.inLanguage, N.languages);
  assert.ok(!("aggregateRating" in course) && !("review" in course) && !("educationalCredentialAwarded" in course));
  const crumbs = ld["@graph"].filter((x) => x["@type"] === "BreadcrumbList")[0].itemListElement;
  assert.equal(crumbs.length, 3);
  assert.match(crumbs[2].item, /formation-nacelles-elevatrices\.html$/);
});

test("page : SEO (title, description, canonical, Open Graph) et image OG existante", () => {
  const html = read(N.url);
  assert.match(html, /<title>Formation nacelles élévatrices \(PEMP\) à Bruxelles \| Wisy Safety<\/title>/);   /* titre enrichi (PEMP, Bruxelles) le 03/12/2026 */
  assert.match(html, /<meta name="description" content="Formation nacelles élévatrices \(PEMP\) à Bruxelles : 1 jour, théorie et pratique, 329 € TVAC/);   /* durée et prix visibles dans Google (25/12/2026) */
  [N.url, "hoogwerker-opleiding.html"].forEach((f) => assert.ok(read(f).match(/<meta name="description" content="([^"]*)"/)[1].includes(String(N.price.amountCents / 100)), f + " : le prix de la description = registre"));
  assert.match(html, /<link rel="canonical" href="https:\/\/wisysafety\.be\/formation-nacelles-elevatrices\.html">/);
  assert.ok(html.includes('<meta property="og:image" content="https://wisysafety.be/' + N.images.og + '">'), "og:image = image de partage du registre");
  assert.equal(N.images.og, "assets/images/partage/formation-nacelles-1200x630.jpg");
  assert.ok(exists(N.images.og), "l'image de partage existe");
});

test("VÉRACITÉ : le contenu de la page (main + modal) n'affirme aucune certification / CACES / agrément", () => {
  const html = read(N.url);
  const main = html.slice(html.indexOf("<main"), html.indexOf("</main>"));
  /* le lien « À lire aussi » porte le titre d'un article sous forme de question (« Harnais en nacelle : est-il obligatoire ? ») : ce n'est
     pas une affirmation sur la formation */
  const visible = main.replace(/<a class="fi-read[\s\S]*?<\/a>/g, " ").replace(/<[^>]+>/g, " ");
  assert.doesNotMatch(visible, BANNED, "texte de la page");
  const js = read("js/formation-nacelles.js");
  assert.doesNotMatch(js.slice(js.indexOf("const nacelles"), js.indexOf("HEADER — sticky")), BANNED, "contenu du modal");
});

test("témoignages : section prête mais MASQUÉE tant qu'aucun témoignage réel n'est fourni", () => {
  const html = read(N.url);
  const sec = html.slice(html.indexOf('id="temoignages"') - 120, html.indexOf('id="faq"'));
  assert.match(sec, /<section[^>]*id="temoignages"[^>]*\shidden>/);
  assert.ok(sec.includes("[Nom du participant]") && sec.includes("[Entreprise]") && sec.includes("[Témoignage à renseigner]"));
});

test("miroir serveur (Edge Function) : la nacelle du fichier généré .ts = registre", () => {
  const ts = read("supabase/functions/chat/site.generated.ts");
  const start = ts.indexOf("=", ts.indexOf("export const SITE_FORMATIONS")) + 1;
  const formations = JSON.parse(ts.slice(start, ts.indexOf("];", start) + 1));
  const n = formations.find((f) => f.id === "nacelle");
  assert.ok(n, "entrée nacelle trouvée");
  assert.equal(n.title, N.title); assert.equal(n.url, N.url); assert.equal(n.signupUrl, N.signupUrl);
  assert.equal(n.duration, Trainings.formatDuration(N.durationDays)); assert.equal(n.priceLabel, Trainings.formatPrice(N.price), "tarif de la copie serveur = registre");
  assert.equal(n.format, N.formatLabel); assert.equal(n.category, N.category);
  assert.deepEqual(n.languages, N.languageLabels); assert.deepEqual(n.audience, N.audience); assert.deepEqual(n.subtypes, N.types.map((t) => t.name));
  assert.match(n.content, /AUCUNE certification, CACES, agrément ou reconnaissance officielle n'est confirmé : ne jamais l'affirmer/, "consigne d'interdiction");
  assert.doesNotMatch(n.content.replace(/AUCUNE certification[^.]*\./i, ""), /caces|certifi/i, "aucune affirmation non confirmée");
  assert.doesNotMatch(n.keywords.join(" "), /caces|certifi/i, "mots-clés");
  /* Grille de Wisy Safety (09-10/12/2026) : copie serveur = registre, TVA comprise, jamais hors TVA. */
  formations.forEach((f) => {
    const reg = Trainings.get(f.id);
    if (reg && reg.price) assert.equal(f.priceLabel, Trainings.formatPrice(reg.price), "prix de la copie serveur = registre : " + f.id);
    else assert.ok(!("priceLabel" in f), "aucun prix dans la copie serveur : " + f.id);
    assert.doesNotMatch(f.content, /EN COURS DE PRÉPARATION|\(hors TVA\)|HTVA/, f.id);
  });
  assert.ok(n.content.includes("Tarif : " + Trainings.formatPrice(N.price) + " par personne, TVA comprise (TVAC)"), "consigne : tarif du registre, TVA comprise");
  assert.match(n.content, /Paiement sur place, le jour de la formation/);
  /* Décision de Wisy Safety du 17/12/2026 : seules la VCA Base et la Nacelle gardent un prix ; les autres sont « sur devis ». */
  assert.deepEqual(formations.filter((f) => "priceLabel" in f).map((f) => f.id).sort(), ["nacelle", "vca-base"], "copie serveur : deux prix seulement");
  ["fibre-optique", "vca-hierarchique", "beps", "diisocyanates", "conseiller-prevention"].forEach((id) => {
    const c = formations.find((f) => f.id === id).content;
    assert.match(c, /Formation sur devis : aucun tarif n'est publié/, id + " : consigne « sur devis »");
    assert.doesNotMatch(c.split("NON CONFIRMÉ")[0], /\d\s?€/, id + " : aucun montant");
    assert.doesNotMatch(c, /tarifs? \d|\d\s?€ au bordereau|\(bordereau\)/, id + " : aucun ancien tarif, même « non confirmé »");
  });
  /* VCA Base : tarif publié du registre (TVA comprise) ; agrément non affirmé */
  const v = formations.find((f) => f.id === "vca-base"), V = Trainings.vcaBase;
  assert.ok(v, "entrée VCA Base trouvée"); assert.equal(v.url, V.url);
  assert.ok(v.content.includes("Tarif : " + Trainings.formatPrice(V.price) + " par personne, TVA comprise (TVAC)"), "consigne : tarif du registre, TVA comprise");
  assert.match(v.content, /Paiement sur place, le jour de l'examen/, "VCA Base : payée sur place, le jour de l'examen (17/12/2026)");
  assert.doesNotMatch(v.content, /IBAN|BE\d{2} ?\d{4}|communication structurée/, "aucun numéro de compte transmis à l'assistant");
  assert.doesNotMatch(v.content.replace("ne jamais citer de montant hors TVA", ""), /EN COURS DE PRÉPARATION|hors TVA|HTVA/, "seule mention : l'interdiction donnée au modèle");
  assert.match(v.content, /L'examen est inclus/);
  assert.match(v.content, new RegExp(V.official.exam.questions + " questions, " + V.official.exam.minutes + " minutes"));
  assert.match(v.content, /NON CONFIRMÉ \(ne jamais l'affirmer\) : agréé/);
});

test("inscription : le tarif de la nacelle vient du registre (aucune valeur figée), TVA comprise", () => {
  const reg = read("js/registration-data.js");
  assert.match(reg, /priceCents:\s*registryPriceCents\("nacelles"\)/);
  assert.match(reg, /vatIncluded:\s*registryVatIncluded\("nacelles"\)/);
  assert.doesNotMatch(reg, /24500|35000/);
});

test("recherche : l'entrée nacelle est bâtie sur le registre (page dédiée, miniature, faits)", () => {
  const f = require("../js/site-content.js").formation(N.id);
  assert.equal(f.url, N.url, "page dédiée");
  assert.equal(f.thumb, N.images.thumb, "miniature");
  assert.equal(f.fullTitleKey, N.fullTitleKey, "titre complet");
  assert.deepEqual(f.factKeys, ["dd.nacelle_dur", "dd.nacelle_fmt", "dd.nacelle_langs"], "faits clés");
  const s = read("js/search.js");
  assert.match(s, /Site\.formations\(\)/, "la recherche lit le registre commun js/site-content.js");
  assert.doesNotMatch(s, /TRAINING_NACELLE|id: "vca-base"/, "plus aucune formation redéfinie dans search.js");
});

test("navigation : chaque page du site lie la nacelle vers la page dédiée (plus vers l'ancre du catalogue)", () => {
  ["index.html", "formations.html", "contact.html", "avis.html", "inscription.html", N.url].forEach((f) => {
    const h = read(f);
    assert.ok(h.indexOf('href="formations.html#nacelle"') === -1, f + " : ancre du catalogue résiduelle");
    assert.ok(h.indexOf('href="' + N.url + '"') !== -1, f + " : lien vers la page dédiée");
    assert.ok(h.indexOf('<script src="js/trainings-data.js"></script>') !== -1, f + " : registre chargé");
    assert.ok(h.indexOf("Nacelle élévatrice<") === -1, f + " : ancien libellé");
  });
});

test("catalogue : la carte mène à la page dédiée, garde l'ancre #nacelle, sans CACES", () => {
  const h = read("formations.html");
  const card = h.slice(h.indexOf('id="nacelle"'), h.indexOf('id="fibre-optique"'));
  assert.ok(card.indexOf('href="' + N.url + '"') !== -1);
  assert.ok(card.indexOf('src="' + N.images.card + '"') !== -1);
  assert.doesNotMatch(card, /CACES|certifi/i);
  assert.ok(card.indexOf('data-i18n="dd.nacelle_summary"') !== -1);
});

/* ---------------------------- intégrité i18n ---------------------------- */
function loadDictionaries() {
  const w = {};
  ["common", "search", "assistant", "nacelles", "formations", "sessions", "fiches"].forEach((n) => {
    new Function("window", read("js/i18n-data-" + n + ".js"))(w);
  });
  return w.I18N;
}
const decode = (s) => s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'");
const norm = (s) => decode(s).replace(/\s+/g, " ").trim();

test("i18n : toutes les clés de la page existent en français, et en/nl pour les clés « nac. »", () => {
  const I = loadDictionaries();
  const html = read(N.url);
  const body = html.slice(html.indexOf("<body"));
  const keys = [];
  body.replace(/data-i18n(?:-html)?="([^"]+)"/g, (_, k) => keys.push(k));
  body.replace(/data-i18n-attr="([^"]+)"/g, (_, v) => v.split(",").forEach((p) => keys.push(p.split(":").slice(1).join(":"))));
  assert.ok(keys.length > 150, "clés trouvées : " + keys.length);
  keys.forEach((k) => {
    assert.ok(I.fr[k] != null, "clé absente du français : " + k);
    if (k.indexOf("nac.") === 0 || k.indexOf("dd.nacelle") === 0) {
      assert.ok(I.en[k] != null, "clé absente de l'anglais : " + k);
      assert.ok(I.nl[k] != null, "clé absente du néerlandais : " + k);
    }
  });
});

test("i18n : le français du dictionnaire est IDENTIQUE au texte inline du HTML (aucune dérive)", () => {
  const I = loadDictionaries();
  const html = read(N.url);
  const body = html.slice(html.indexOf("<body"), html.indexOf("<script src="));
  let checked = 0;
  body.replace(/<([a-z0-9]+)\b[^>]*\sdata-i18n="((?:nac\.|dd\.nacelle)[^"]+)"[^>]*>([^<]*)</g, (_, tag, key, text) => {
    assert.equal(norm(text), norm(I.fr[key]), "dérive FR pour " + key);
    checked++;
    return "";
  });
  assert.ok(checked > 120, "textes comparés : " + checked);
});

test("i18n : les dictionnaires nacelles couvrent le modal (7 types × desc/principe/usages/avantages/limites) en en/nl", () => {
  const I = loadDictionaries();
  N.types.forEach((t) => ["desc", "principle", "uses", "pros", "cons"].forEach((f) => {
    ["en", "nl"].forEach((l) => assert.ok(I[l]["nac.t_" + t.id + "_" + f], l + " nac.t_" + t.id + "_" + f));
  }));
  /* mêmes nombres d'éléments par liste dans toutes les langues (usages / avantages / limites) */
  const js = read("js/formation-nacelles.js");
  N.types.forEach((t) => ["uses", "pros", "cons"].forEach((f) => {
    assert.equal(I.en["nac.t_" + t.id + "_" + f].split("|").length, I.nl["nac.t_" + t.id + "_" + f].split("|").length, t.id + " " + f);
  }));
  assert.ok(js.indexOf("const nacelles = {") !== -1);
});

test("i18n : titre complet et résumé de la formation traduits dans les 10 langues du site", () => {
  const I = loadDictionaries();
  ["fr", "en", "nl", "af", "ar", "bg", "de", "ro", "it", "sl"].forEach((l) => {
    ["dd.nacelle_full", "dd.nacelle_summary", "dd.nacelle_dur", "dd.nacelle_fmt", "dd.nacelle_langs"].forEach((k) => {
      assert.ok(I[l][k] && I[l][k].length > 2, l + " " + k);
    });
  });
});

test("inscription : VCA Ligne hiérarchique, diisocyanates et fibre optique — prix lus dans le registre (« Sur devis » sans prix, cas depuis le 17/12/2026)", () => {
  const reg = read("js/registration-data.js");
  [["vcaLigneHierarchique", "vca-hierarchique"], ["diisocyanates", "diisocyanates"], ["fibreOptique", "fibre-optique"]].forEach(([key, id]) => {
    assert.match(reg, new RegExp('priceCents: registryPriceCents\\("' + key + '"\\)'), key + " : prix lu dans le registre");
    assert.match(reg, new RegExp('onQuote: !registryPriceCents\\("' + key + '"\\)'), key + " : « Sur devis » sans prix");
    assert.equal(Trainings.get(id).price, null, id + " : sur devis (décision du 17/12/2026)");
  });
  /* plus aucune valeur de l'ancien bordereau, contredite par les pages de l'ancien site */
  assert.doesNotMatch(reg, /priceCents:\s*(29500|9500|65000)\b/);
  assert.doesNotMatch(reg, /Formation obligatoire \(REACH\)/, "pas d'« obligatoire » sans nuance");
});
