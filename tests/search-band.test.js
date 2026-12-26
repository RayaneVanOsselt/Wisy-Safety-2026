"use strict";
/* Recherche du site, version simplifiée (20/12/2026, demande du propriétaire : « elle prend trop de place, je veux
   quelque chose de beaucoup plus simple »). Plus de bande permanente sous l'en-tête : une LOUPE dans l'en-tête, à côté
   du Centre d'aide ; un clic déplie sous l'en-tête un champ unique + les résultats, la même loupe (devenue ✕) referme.
   La zone dépliée est écrite dans l'en-tête de CHAQUE page (rendu immédiat, aucun saut de mise en page) ; js/search.js
   l'anime. Ce test garde le HTML statique et le gabarit JS de repli synchronisés.
   `node --test tests/*.test.js` — aucune dépendance. */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT = path.join(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const PAGES = ["index", "formations", "formation-nacelles-elevatrices", "inscription", "contact", "avis", "faq", "agenda", "peb-wallonie-bruxelles", "formation-beps-premiers-secours", "formation-vca-base", "vca-entreprise", "article-vca-cout-financement", "article-vca-erreurs-examen", "coordination", "mentions-legales", "politique-de-confidentialite", "conditions-generales-utilisation", "formation-vca-ligne-hierarchique", "formation-diisocyanates", "formation-conseiller-prevention-niveau-3", "formation-ba4-ba5", "formations-conseiller-prevention", "accompagnement-securite", "formation-fibre-optique", "article-fibre-parcours-professionnels", "article-fibre-devenir-expert", "article-cest-quoi-le-vca", "article-cest-quoi-le-beps", "article-harnais-nacelle-obligatoire", "article-devenir-conseiller-prevention-niveau-3", "certificats"].map((n) => n + ".html");
const LANGS = ["fr", "en", "nl", "af", "ar", "bg", "de", "ro", "it", "sl"];
const SRC = read("js/search.js");
const CSS = read("css/search.css");

/* Gabarit JS de repli : on exécute bandHTML() tel qu'écrit dans search.js. */
function jsBand() {
  const body = SRC.slice(SRC.indexOf("function bandHTML() {"), SRC.indexOf("function triggerHTML() {"));
  const ctx = { svg: (inner) => "<svg>" + inner + "</svg>", IC: { search: "S", clear: "C" } };
  vm.createContext(ctx);
  vm.runInContext(body + "\nthis.out = bandHTML();", ctx);
  return ctx.out;
}
/* Squelette comparable : sans icônes ni libellés (posés par refreshStatic), attributs normalisés. */
const skeleton = (html) => html
  .replace(/<svg[\s\S]*?<\/svg>/g, "<svg/>")
  .replace(/\s(placeholder|aria-label)="[^"]*"/g, "")
  .replace(/\s*\/>/g, ">")
  .replace(/\s+/g, " ").trim();

const OPEN = '<div class="wsy-search" id="wsy-search">';
function staticBand(html) {
  const i = html.indexOf(OPEN);
  assert.ok(i > 0, "zone de recherche statique absente");
  const j = html.indexOf("</header>", i);
  const band = html.slice(i, j).trim();                       // <div class="wsy-search" id="wsy-search">…</div>
  return band.slice(OPEN.length, -"</div>".length);          // contenu seul, comme bandHTML()
}
const I18N = (() => {
  const ctx = { window: {} }; ctx.window.I18N = {}; vm.createContext(ctx);
  ["common", "search"].forEach((n) => vm.runInContext(read("js/i18n-data-" + n + ".js"), ctx));
  return ctx.window.I18N;
})();
const fr = I18N.fr;

test("chaque page : UNE zone de recherche statique (dernier enfant de l'en-tête) et UNE loupe juste avant le Centre d'aide", () => {
  PAGES.forEach((f) => {
    const html = read(f);
    assert.equal((html.match(/class="wsy-search"/g) || []).length, 1, f + " : une seule zone de recherche");
    const head = html.slice(html.indexOf('<header class="site-header"'), html.indexOf("</header>", html.indexOf('<header class="site-header"')));
    assert.ok(head.trimEnd().endsWith("</div></div></div>") && head.includes(OPEN), f + " : zone = dernier enfant de .site-header");
    const btn = head.match(/<button class="header-search" type="button" aria-controls="wsy-search" aria-expanded="false" data-i18n-attr="aria-label:search\.open,data-tip:search\.open" aria-label="([^"]*)" data-tip="([^"]*)">/);
    assert.ok(btn, f + " : loupe = bouton nommé qui contrôle la zone (aria-controls / aria-expanded)");
    assert.equal(btn[1], fr["search.open"], f + " : nom accessible = dictionnaire");
    assert.equal((head.match(/class="header-search"/g) || []).length, 1, f + " : une seule loupe");
    assert.ok(head.indexOf('class="header-search"') < head.indexOf('class="header-help"'), f + " : loupe avant le Centre d'aide (ordre DOM = ordre visuel)");
    assert.match(head, /<svg class="header-search__open"[\s\S]*?<svg class="header-search__close"/, f + " : loupe et croix");
  });
});

test("le HTML statique = le gabarit JS de repli (mêmes classes, rôles et attributs ARIA)", () => {
  const expected = skeleton(jsBand());
  PAGES.forEach((f) => assert.equal(skeleton(staticBand(read(f))), expected, f + " : zone statique divergente de search.js → bandHTML()"));
});

test("libellés statiques = français du dictionnaire (traduits ensuite par js/search.js) ; libellés de la loupe dans les 10 langues", () => {
  PAGES.forEach((f) => {
    const band = staticBand(read(f));
    assert.ok(band.includes('placeholder="' + fr["search.placeholder"] + '"'), f + " : placeholder");
    assert.equal((band.match(new RegExp('aria-label="' + fr["search.aria_label"] + '"', "g")) || []).length, 2, f + " : nom accessible du champ et de la zone de recherche");
    assert.ok(band.includes('aria-label="' + fr["search.clear"] + '"'), f + " : bouton d'effacement");
  });
  LANGS.forEach((l) => ["search.open", "search.close", "search.placeholder", "search.aria_label", "search.clear"].forEach((k) =>
    assert.ok(I18N[l][k] && I18N[l][k].trim(), l + " : " + k)));
});

test("version simple : plus de suggestions animées, de filtres, d'aperçu ni de bouton d'envoi (code, styles et textes retirés)", () => {
  PAGES.forEach((f) => {
    const band = staticBand(read(f));
    assert.doesNotMatch(band, /wsy-search__(fx|go|tries|scopes|main|preview)/, f + " : éléments de l'ancienne barre retirés");
  });
  assert.doesNotMatch(SRC, /fxStart|fxStop|is-fx|wsy-search__preview|wsy-search__scopes/, "search.js sans l'ancienne barre animée");
  assert.doesNotMatch(CSS, /wsy-search__(fx|go|tries|scopes|preview)|--wsy-search-h/, "search.css sans styles morts ni réserve d'espace");
  LANGS.forEach((l) => ["search.fx_list", "search.fx_try", "search.go", "search.scope_all", "search.pv_open", "search.try", "search.hint_navigate"].forEach((k) =>
    assert.equal(I18N[l][k], undefined, l + " : " + k + " retiré")));
});

test("js/search.js anime la zone existante (sans doublon) et ne l'injecte — loupe comprise — qu'en repli", () => {
  assert.match(SRC, /root = header\.querySelector\("\.wsy-search"\);\s*if \(!root\) \{[\s\S]*?header\.appendChild\(root\);/, "zone injectée seulement si absente");
  assert.match(SRC, /trigger = header\.querySelector\("\.header-search"\);\s*if \(!trigger\) \{[\s\S]*?inner\.insertBefore\(trigger, inner\.querySelector\("\.header-help"\)\);/, "loupe injectée seulement si absente");
});

test("ouverture / fermeture : un seul état, la loupe devient ✕, Échap et clic extérieur referment, focus rendu à la loupe", () => {
  assert.match(SRC, /function isOpen\(\) \{ return !!header && header\.classList\.contains\("is-search-open"\); \}/);
  assert.match(SRC, /trigger\.addEventListener\("click", function \(\) \{\s*if \(isOpen\(\)\) close\(true\); else focusSearch\(\);/, "même bouton pour ouvrir et fermer");
  assert.match(SRC, /trigger\.setAttribute\("aria-expanded", on \? "true" : "false"\);/, "état annoncé aux lecteurs d'écran");
  assert.match(SRC, /var label = t\(on \? "search\.close" : "search\.open"\);/, "nom de la loupe = action disponible");
  assert.match(SRC, /case "Escape":\s*e\.preventDefault\(\);\s*close\(true\);/, "Échap referme et rend le focus");
  assert.match(SRC, /if \(returnFocus && trigger\) trigger\.focus\(\);/);
  assert.match(SRC, /var path = e\.composedPath \? e\.composedPath\(\) : \[e\.target\];/, "clic extérieur (chemin figé au moment du clic)");
  assert.match(SRC, /document\.body\.appendChild\(scrim\)/, "voile au niveau du <body> (un backdrop-filter d'ancêtre piégerait un position:fixed)");
  assert.match(SRC, /\(e\.metaKey \|\| e\.ctrlKey\) && \(e\.key === "k" \|\| e\.key === "K"\)/, "⌘K / Ctrl+K");
  /* CSS : repliée = rien à l'écran (aucune place prise) ; dépliée sous l'en-tête collant */
  assert.match(CSS, /\.wsy-search\s*\{[^}]*display:\s*none/, "repliée par défaut");
  assert.match(CSS, /\.site-header\.is-search-open \.wsy-search\s*\{[^}]*display:\s*block/, "dépliée par l'état de l'en-tête");
  assert.match(CSS, /prefers-reduced-motion: reduce/, "mouvement réduit respecté");
});
