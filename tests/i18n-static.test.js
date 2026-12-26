"use strict";
/* Le HTML servi EST le français du dictionnaire : chaque texte, fragment HTML et attribut lié par
   data-i18n / data-i18n-html / data-i18n-attr est identique à la valeur française de js/i18n-data-*.js.
   Conséquences (toutes testées ici) :
     • ce que voient les robots (HTML brut) = ce que voit un visiteur francophone (après JS) ;
     • js/i18n.js peut ne PAS réécrire ~1 000 nœuds au premier affichage en français (moins de travail
       au chargement, aucun « nouveau premier affichage » du texte, donc un LCP plus stable).
   `node --test tests/*.test.js` — aucune dépendance. */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT = path.join(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const PAGES = ["index", "formations", "formation-nacelles-elevatrices", "inscription", "contact", "avis", "faq", "agenda", "formation-beps-premiers-secours", "peb-wallonie-bruxelles", "formation-vca-base", "vca-entreprise", "article-vca-cout-financement", "article-vca-erreurs-examen", "coordination", "politique-de-confidentialite", "conditions-generales-utilisation", "404", "formation-vca-ligne-hierarchique", "formation-diisocyanates", "formation-conseiller-prevention-niveau-3", "formation-ba4-ba5", "formations-conseiller-prevention", "accompagnement-securite", "formation-fibre-optique", "article-fibre-parcours-professionnels", "article-fibre-devenir-expert", "article-cest-quoi-le-vca", "article-cest-quoi-le-beps", "article-harnais-nacelle-obligatoire", "article-devenir-conseiller-prevention-niveau-3", "certificats"];

const NAMED = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", mdash: "—", ndash: "–", hellip: "…", rsquo: "’", lsquo: "‘", laquo: "«", raquo: "»", eacute: "é", egrave: "è", agrave: "à", ccedil: "ç", euro: "€", times: "×", middot: "·", bull: "•", rarr: "→", check: "✓" };
const decode = (s) => String(s).replace(/&(?:#(\d+)|#x([0-9a-f]+)|([a-z]+));/gi, (m, d, x, n) => d ? String.fromCodePoint(+d) : x ? String.fromCodePoint(parseInt(x, 16)) : (NAMED[n] !== undefined ? NAMED[n] : m));
const norm = (s) => decode(s).replace(/\s+/g, " ").trim();
const text = (html) => norm(html.replace(/<[^>]+>/g, ""));

/* Dictionnaire français tel que la page le charge (mêmes fichiers, même ordre). */
function frOf(html) {
  const ctx = { window: {} }; ctx.window.I18N = {}; vm.createContext(ctx);
  [...html.matchAll(/<script[^>]*\bsrc="\/?(js\/i18n-data-[^"]+)"/g)].forEach((m) => vm.runInContext(read(m[1]), ctx, { filename: m[1] }));
  return ctx.window.I18N.fr || {};
}

PAGES.forEach((name) => {
  test("[" + name + ".html] HTML statique = français du dictionnaire (texte, HTML, attributs)", () => {
    const html = read(name + ".html").replace(/<!--[\s\S]*?-->/g, ""), fr = frOf(html), bad = [];
    /* data-i18n : le texte de l'élément */
    for (const m of html.matchAll(/<([a-z0-9]+)\b[^>]*?\sdata-i18n="([^"]+)"[^>]*>([\s\S]*?)<\/\1>/gi)) {
      const want = fr[m[2]];
      if (want == null) bad.push("[texte] clé absente du dictionnaire : " + m[2]);
      else if (text(String(want)) !== text(m[3])) bad.push("[texte] " + m[2] + " : « " + text(m[3]).slice(0, 50) + " » ≠ « " + text(String(want)).slice(0, 50) + " »");
    }
    /* data-i18n-html : le fragment HTML */
    for (const m of html.matchAll(/<([a-z0-9]+)\b[^>]*?\sdata-i18n-html="([^"]+)"[^>]*>([\s\S]*?)<\/\1>/gi)) {
      const want = fr[m[2]];
      if (want == null) bad.push("[html] clé absente : " + m[2]);
      else if (norm(String(want)) !== norm(m[3])) bad.push("[html] " + m[2] + " : « " + norm(m[3]).slice(0, 50) + " » ≠ « " + norm(String(want)).slice(0, 50) + " »");
    }
    /* data-i18n-attr : « attr:cle,attr2:cle2 » */
    for (const m of html.matchAll(/<[a-z0-9]+\b[^>]*\sdata-i18n-attr="([^"]+)"[^>]*>/gi)) {
      for (const pair of m[1].split(",")) {
        const [attr, ...k] = pair.split(":"), key = k.join(":").trim(), a = attr.trim();
        const got = m[0].match(new RegExp("\\s" + a + '="([^"]*)"')), want = fr[key];
        if (want == null) bad.push("[attr " + a + "] clé absente : " + key);
        else if (!got || decode(got[1]) !== String(want)) bad.push("[attr " + a + "] " + key + " : « " + (got ? decode(got[1]).slice(0, 50) : "∅") + " » ≠ « " + String(want).slice(0, 50) + " »");
      }
    }
    assert.deepEqual(bad, [], name + ".html : corriger le HTML (ou le dictionnaire) — ils doivent dire la même chose en français");
  });
});

/* ------------------------------------------------------------------ comportement de js/i18n.js */
const SRC = read("js/i18n.js");
function boot({ languages = ["fr-BE"], search = "" } = {}) {
  const calls = [], attrs = {};
  const doc = {
    readyState: "complete", title: "",
    documentElement: { setAttribute: (k, v) => { attrs[k] = v; }, getAttribute: (k) => attrs[k] },
    querySelectorAll: (sel) => { calls.push(sel); return []; }, addEventListener: () => {}, dispatchEvent: () => {}
  };
  const win = { I18N: { fr: { "meta.title": "Titre" }, en: { "meta.title": "Title" }, __names__: {} } };
  const ctx = { window: win, document: doc, CustomEvent: function () {}, navigator: { userAgent: "Mozilla/5.0", languages },
    location: { search, href: "https://x/index.html" + search }, history: { replaceState: () => {} },
    localStorage: { getItem: () => null, setItem: () => {} }, URL, URLSearchParams };
  vm.createContext(ctx); vm.runInContext(SRC, ctx);
  return { calls, attrs, win, doc };
}

test("premier affichage en FRANÇAIS : aucun nœud n'est réécrit (le HTML est déjà le dictionnaire)", () => {
  const r = boot({ languages: ["fr-BE"] });
  assert.equal(r.attrs.lang, "fr");
  assert.ok(!r.calls.some((s) => /data-i18n(?!-lang)/.test(s) && !/data-lang/.test(s)), "aucune requête data-i18n / -html / -attr au premier rendu français : " + r.calls.join(" ; "));
  assert.equal(r.doc.title, "Titre", "le titre de l'onglet reste posé");
});

test("premier affichage dans une autre langue : le contenu est bien traduit", () => {
  const r = boot({ languages: ["en-GB"] });
  assert.equal(r.attrs.lang, "en");
  ["[data-i18n]", "[data-i18n-html]", "[data-i18n-attr]"].forEach((s) => assert.ok(r.calls.includes(s), "réécriture attendue : " + s));
});

test("retour au français APRÈS une autre langue : le DOM (devenu étranger) est bien restauré", () => {
  const r = boot({ languages: ["en-GB"] });
  r.calls.length = 0;
  r.win.WisyI18N.set("fr");
  ["[data-i18n]", "[data-i18n-html]", "[data-i18n-attr]"].forEach((s) => assert.ok(r.calls.includes(s), "restauration attendue : " + s));
});

/* ------------------------------------------------------------------ versions linguistiques indexables (2026-12-03) */
/* La copie servie dans une autre langue (ex. vca-basis-opleiding.html) = dictionnaire de CETTE langue, binding par binding. */
const Alternates = require("../js/site-content.js").alternates();
const LangPages = require("../scripts/lang-pages.js");
Alternates.forEach((alt) => {
  test("[" + alt.url + "] HTML statique = dictionnaire « " + alt.lang + " » (texte, HTML, attributs) ; même structure que " + alt.of, () => {
    const html = read(alt.url).replace(/<!--[\s\S]*?-->/g, ""), src = read(alt.of).replace(/<!--[\s\S]*?-->/g, "");
    const ctx = { window: {} }; ctx.window.I18N = {}; vm.createContext(ctx);
    [...html.matchAll(/<script[^>]*\bsrc="\/?(js\/i18n-data-[^"]+)"/g)].forEach((m) => vm.runInContext(read(m[1]), ctx, { filename: m[1] }));
    const D = ctx.window.I18N[alt.lang], bad = [];
    for (const m of html.matchAll(/<([a-z0-9]+)\b[^>]*?\sdata-i18n="([^"]+)"[^>]*>([\s\S]*?)<\/\1>/gi)) if (text(String(D[m[2]])) !== text(m[3])) bad.push("[texte] " + m[2]);
    for (const m of html.matchAll(/<([a-z0-9]+)\b[^>]*?\sdata-i18n-html="([^"]+)"[^>]*>([\s\S]*?)<\/\1>/gi)) if (norm(LangPages.localLinks(String(D[m[2]]), alt.lang)) !== norm(m[3])) bad.push("[html] " + m[2]);
    for (const m of html.matchAll(/<[a-z0-9]+\b[^>]*\sdata-i18n-attr="([^"]+)"[^>]*>/gi)) for (const pair of m[1].split(",")) {
      const [attr, ...k] = pair.split(":"), got = m[0].match(new RegExp("\\s" + attr.trim() + '="([^"]*)"'));
      if (!got || decode(got[1]) !== String(D[k.join(":").trim()])) bad.push("[attr] " + pair);
    }
    assert.deepEqual(bad, [], alt.url + " : régénérer avec `node scripts/build-seo.js`");
    /* même page, autre langue : mêmes liaisons i18n, mêmes scripts, même nombre d'éléments */
    const keys = (h) => [...h.matchAll(/data-i18n(?:-html|-attr)?="([^"]+)"/g)].map((m) => m[1]).join("|");
    assert.equal(keys(html), keys(src), "mêmes textes liés, dans le même ordre");
    assert.equal((html.match(/<script\b/g) || []).length, (src.match(/<script\b/g) || []).length, "mêmes scripts");
    assert.match(html, new RegExp('<html lang="' + alt.lang + '"[^>]*>'));
    assert.ok(html.includes('<span class="lang-btn__name" data-lang-current>' + ctx.window.I18N.__names__[alt.lang] + "</span>"), "sélecteur : langue servie affichée sans JavaScript");
    assert.match(html, new RegExp('href="' + alt.of.replace(".", "\\.") + '" data-lang-option="fr"'), "sans JavaScript, « FR » mène à la page française");
    assert.doesNotMatch(html, /placeholder="Rechercher|aria-label="Rechercher sur le site"/, "bandeau de recherche servi dans la langue");
  });
});

/* js/i18n.js : une page servie en néerlandais reste en néerlandais (robots compris) ; les langues qui ont leur propre
   adresse (hreflang) ouvrent cette adresse au lieu de traduire sur place. */
function bootPage({ served = "fr", path = "/formation-vca-base.html", search = "", hash = "", stored = null, ua = "Mozilla/5.0", languages = ["fr-BE"] } = {}) {
  const calls = [], attrs = { lang: served }, loc = { search, hash, pathname: path, href: "https://wisysafety.be" + path + search, replace: (to) => { loc.moved = to; } };
  const links = [["fr-BE", "https://wisysafety.be/formation-vca-base.html"], ["nl-BE", "https://wisysafety.be/vca-basis-opleiding.html"], ["x-default", "https://wisysafety.be/formation-vca-base.html"]]
    .map(([h, href]) => ({ getAttribute: (k) => (k === "hreflang" ? h : href) }));
  const doc = {
    readyState: "complete", title: "",
    documentElement: { setAttribute: (k, v) => { attrs[k] = v; }, getAttribute: (k) => attrs[k] },
    querySelectorAll: (sel) => { calls.push(sel); return /hreflang/.test(sel) ? links : []; }, addEventListener: () => {}, dispatchEvent: () => {}
  };
  const win = { I18N: { fr: { "meta.title": "Titre" }, nl: { "meta.title": "Titel" }, de: { "meta.title": "Titel DE" }, __names__: {} } };
  const store = { v: stored };
  const ctx = { window: win, document: doc, CustomEvent: function () {}, navigator: { userAgent: ua, languages },
    location: loc, history: { replaceState: () => {} },
    localStorage: { getItem: () => store.v, setItem: (k, v) => { store.v = v; } }, URL, URLSearchParams };
  vm.createContext(ctx); vm.runInContext(SRC, ctx);
  return { calls, attrs, win, doc, loc, store };
}

test("page servie en néerlandais : reste en néerlandais (choix mémorisé « fr », navigateur français, robot) sans réécrire le DOM", () => {
  [{ stored: "fr" }, { languages: ["fr-BE"] }, { ua: "Mozilla/5.0 (compatible; Googlebot/2.1)" }].forEach((o) => {
    const r = bootPage(Object.assign({ served: "nl", path: "/vca-basis-opleiding.html" }, o));
    assert.equal(r.attrs.lang, "nl", JSON.stringify(o));
    assert.ok(!r.calls.includes("[data-i18n]"), "HTML déjà néerlandais : aucune réécriture au premier rendu");
    assert.equal(r.doc.title, "Titel");
  });
  const de = bootPage({ served: "nl", path: "/vca-basis-opleiding.html", search: "?lang=de" });
  assert.equal(de.attrs.lang, "de", "?lang=xx reste prioritaire");
  assert.ok(de.calls.includes("[data-i18n]"), "autre langue : traduction sur place");
});

test("sélecteur : une langue qui a sa propre adresse (hreflang) l'ouvre ; les autres traduisent sur place", () => {
  const nl = bootPage({ served: "nl", path: "/vca-basis-opleiding.html" });
  nl.win.WisyI18N.set("fr");
  assert.equal(nl.loc.href, "/formation-vca-base.html", "NL → FR : page française"); assert.equal(nl.store.v, "fr", "choix mémorisé");
  const fr = bootPage({ served: "fr", path: "/formation-vca-base.html" });
  fr.win.WisyI18N.set("nl");
  assert.equal(fr.loc.href, "/vca-basis-opleiding.html", "FR → NL : page néerlandaise");
  const same = bootPage({ served: "fr", path: "/formation-vca-base" });   // adresse sans « .html » (GitHub Pages)
  same.win.WisyI18N.set("fr");
  assert.equal(same.loc.href, "https://wisysafety.be/formation-vca-base", "FR sur la page française : aucune navigation");
  const de = bootPage({ served: "fr", path: "/formation-vca-base.html" });
  de.calls.length = 0; de.win.WisyI18N.set("de");
  assert.equal(de.attrs.lang, "de"); assert.ok(de.calls.includes("[data-i18n]"), "allemand : traduit sur place (pas d'adresse dédiée)");
});

test("?lang=xx sur une page qui a sa propre adresse dans cette langue : renvoi vers cette adresse, sinon traduction sur place", () => {
  const nl = bootPage({ search: "?session=2027-01-13-vca&lang=nl", hash: "#inscription", ua: "Mozilla/5.0 (compatible; Googlebot/2.1)", languages: ["en-US"] });
  assert.equal(nl.loc.moved, "/vca-basis-opleiding.html?session=2027-01-13-vca#inscription", "robots compris ; autres paramètres et ancre gardés");
  assert.equal(nl.store.v, "nl");
  assert.ok(!nl.calls.includes("[data-i18n]"), "page quittée : rien n'est traduit pour rien");
  const back = bootPage({ served: "nl", path: "/vca-basis-opleiding.html", search: "?lang=fr" });
  assert.equal(back.loc.moved, "/formation-vca-base.html");
  assert.equal(back.store.v, "fr", "la page française s'ouvre donc en français");
  [["fr", "/formation-vca-base.html", "?lang=fr"], ["fr", "/formation-vca-base", "?lang=fr"], ["nl", "/vca-basis-opleiding.html", "?lang=nl"], ["fr", "/formation-vca-base.html", "?lang=de"], ["fr", "/formation-vca-base.html", ""]]
    .forEach(([served, path, search]) => assert.equal(bootPage({ served, path, search }).loc.moved, undefined, path + search + " : on reste"));
});

test("copies : arabe servi de droite à gauche ; une langue sans adresse propre part de la page française", () => {
  Alternates.forEach((alt) => {
    const html = read(alt.url);
    assert.match(html, new RegExp('<html lang="' + alt.lang + '"' + (alt.lang === "ar" ? ' dir="rtl"' : "") + ">"), alt.url);
    assert.doesNotMatch(html, /href="\?lang=/, alt.url + " : pas de variante ?lang= de la copie");
    assert.ok(html.includes('href="' + alt.of + '?lang=sl" data-lang-option="sl"'), alt.url);
  });
});
