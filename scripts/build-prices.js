#!/usr/bin/env node
"use strict";
/* =========================================================================
   WISY SAFETY — Texte des PRIX écrit dans les pages, GÉNÉRÉ depuis le registre (js/trainings-data.js).

   Chaque prix affiché porte un repère (data-price-of / data-price / data-price-tpl, voir js/prices.js). Dans le navigateur,
   js/prices.js le réécrit dans la langue du visiteur ; mais le HTML doit déjà contenir le bon texte (lisible sans JavaScript,
   et par Google). Ce script réécrit donc ce texte dans chaque page, dans la langue de la page (<html lang>), avec exactement
   le rendu de js/prices.js : un changement de prix dans le registre se propage partout avec `node scripts/build-seo.js`
   (qui appelle ce script), sans rien retaper à la main.

   tests/prices.test.js échoue si une page n'est plus à jour, si un « HTVA » / « hors TVA » apparaît, ou si un prix est
   affiché sans « TVAC » / « TVA comprise ».

   Usage seul : `node scripts/build-prices.js` (écrit les pages) ou `node scripts/build-prices.js --check` (vérifie).
   ========================================================================= */
const fs = require("node:fs");
const path = require("node:path");
const Prices = require("../js/prices.js");
const LangPages = require("./lang-pages.js");

const ROOT = path.join(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const ATTRS = ["data-price-of", "data-price", "data-price-tpl"];
const VOID = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"]);

/* Éléments à prix de `html` : [{ start, end, attrs }] (start/end = contenu intérieur ; le plus extérieur l'emporte). */
function pricedElements(html) {
  const out = [], stack = [];
  const re = /<!--[\s\S]*?-->|<(script|style|noscript|template|textarea)\b[^>]*>[\s\S]*?<\/\1\s*>|<\/([a-zA-Z][\w:-]*)\s*>|<([a-zA-Z][\w:-]*)((?:\s+(?:"[^"]*"|'[^']*'|[^>"'])*)?)\s*(\/?)>/g;
  let m;
  while ((m = re.exec(html))) {
    if (m[0].startsWith("<!--") || m[1]) continue;
    if (m[2]) {
      const tag = m[2].toLowerCase();
      for (let i = stack.length - 1; i >= 0; i--) {
        if (stack[i].tag !== tag) continue;
        const el = stack[i]; stack.length = i;
        if (el.attrs) out.push({ start: el.innerStart, end: m.index, attrs: el.attrs });
        break;
      }
      continue;
    }
    const tag = m[3].toLowerCase(), raw = m[4] || "";
    if (m[5] === "/" || VOID.has(tag)) continue;
    let attrs = null;
    ATTRS.forEach((name) => {
      const x = raw.match(new RegExp("\\s" + name + '="([^"]*)"'));
      if (x) (attrs = attrs || {})[name] = x[1];
    });
    stack.push({ tag, innerStart: m.index + m[0].length, attrs });
  }
  return out.filter((r) => !out.some((o) => o !== r && r.start >= o.start && r.end <= o.end)).sort((a, b) => a.start - b.start);
}

/* Langue de la page (<html lang="…">) et dictionnaire qu'elle charge (mêmes fichiers js/i18n-data-*.js que le navigateur). */
const langOf = (html) => ((html.match(/<html[^>]*\blang="([a-z]{2})"/) || [])[1]) || "fr";
function dictFor(html, L) {
  const I = LangPages.dictOf(html);
  return (key) => {
    const v = I[L] && I[L][key] != null ? I[L][key] : I.fr && I.fr[key];
    if (v == null) throw new Error("clé « " + key + " » absente du dictionnaire (" + L + ")");
    return v;
  };
}

/* Réécrit le texte de chaque prix de `html` (langue de la page). Rien à faire → html inchangé. */
function inject(html) {
  const els = pricedElements(html);
  if (!els.length) return html;
  const L = langOf(html), dict = dictFor(html, L);
  let s = "", at = 0;
  els.forEach((e) => {
    const text = Prices.renderOne(e.attrs, L, dict);
    if (text == null) throw new Error("prix impossible à rendre : " + JSON.stringify(e.attrs));
    s += html.slice(at, e.start) + text; at = e.end;
  });
  return s + html.slice(at);
}

/* Pages du site (HTML à plat, à la racine) qui affichent au moins un prix. */
function pages() {
  return fs.readdirSync(ROOT).filter((f) => f.endsWith(".html") && /\sdata-price(-of|-tpl)?="/.test(read(f))).sort();
}

module.exports = { inject, pages, pricedElements, langOf };

if (require.main === module) {
  const check = process.argv.includes("--check");
  let stale = 0;
  pages().forEach((f) => {
    const cur = read(f), next = inject(cur);
    if (cur === next) return;
    stale++;
    if (check) console.error("✗ " + f + " : texte des prix différent du registre.");
    else { fs.writeFileSync(path.join(ROOT, f), next, "utf8"); console.log("✓ " + f); }
  });
  if (check && stale) { console.error("→ lancez `node scripts/build-seo.js`."); process.exit(1); }
  if (!stale) console.log("✓ prix des pages à jour.");
}
