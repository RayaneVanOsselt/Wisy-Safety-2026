"use strict";
/* =========================================================================
   WISY SAFETY — Versions linguistiques INDEXABLES (HTML statique dans une autre langue que le français)

   Le site traduit ses pages en JavaScript sur la MÊME adresse : Google n'en voit que le français. Pour une page
   stratégique, on publie donc AUSSI une copie servie directement dans une autre langue, à sa propre adresse
   (ex. vca-basis-opleiding.html en néerlandais), reliée à l'originale par des balises hreflang réciproques.

   Cette copie n'est JAMAIS éditée à la main : scripts/build-seo.js la régénère à partir de la page française et des
   dictionnaires js/i18n-data-*.js que la page charge (exactement ce que js/i18n.js ferait dans le navigateur), puis y
   pose son bloc SEO. Les tests échouent si elle n'est plus à jour (`node scripts/build-seo.js`).

   Rendu : chaque élément data-i18n (texte) / data-i18n-html (fragment) / data-i18n-attr (attributs) reçoit la valeur
   de la langue cible ; + <html lang>, <title>, meta description, sélecteur de langue et libellés statiques du bandeau
   de recherche. Aucune dépendance (petit analyseur HTML ci-dessous, suffisant pour le HTML bien formé du site).
   ========================================================================= */
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT = path.join(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");

/* Versions linguistiques : adresse, langue et page source = registre js/site-content.js (ALTERNATES) ; ici seulement ce
   qui est propre au rendu. `description` = meta description de la copie (écrite ici, une fois : pas de clé i18n). */
const Site = require("../js/site-content.js");
const NL = { hreflang: "nl-BE", ogLocale: "nl_BE" }, EN = { hreflang: "en", ogLocale: "en_GB" };
const inLang = (hreflang, ogLocale, description) => ({ hreflang, ogLocale, description });
const RTL = ["ar"];
const EXTRA = {
  "veiligheidsopleidingen.html": { ...NL,
    description: "Veiligheidsopleidingen in Anderlecht (Brussel): VCA Basis, VOL-VCA, BA4 en BA5, hoogwerker, eerste hulp, preventieadviseur en glasvezel. Prijzen, data en offerte." },
  "vca-basis-opleiding.html": { ...NL,
    description: "Opleiding VCA Basis (B-VCA) in Brussel: 1 dag in Anderlecht, € 300 incl. btw, examen inbegrepen, in 8 talen. Beperkte plaatsen, online inschrijven, betalen op de examendag." },
  "vca-training-brussels.html": { ...EN,
    description: "VCA Basic (B-VCA) course in Brussels: 1 day in Anderlecht, €300 incl. VAT, exam included, in 8 languages. Limited seats, online booking, pay on the day of the exam." },
  "vca-schulung-bruessel.html": inLang("de", "de_DE",
    "VCA-Schulung (B-VCA) in Brüssel: 1 Tag in Anderlecht, 300 € inkl. MwSt., Prüfung inklusive, in 8 Sprachen. Begrenzte Plätze, online anmelden, Zahlung am Prüfungstag."),
  "corso-vca-bruxelles.html": inLang("it", "it_IT",
    "Corso VCA base (B-VCA) a Bruxelles: 1 giorno ad Anderlecht, 300 € IVA inclusa, esame incluso, in 8 lingue. Posti limitati, iscrizione online, pagamento il giorno dell'esame."),
  "curs-vca-bruxelles.html": inLang("ro", "ro_RO",
    "Curs VCA de bază (B-VCA) la Bruxelles: 1 zi la Anderlecht, 300 € cu TVA inclus, examen inclus, în 8 limbi. Locuri limitate, înscriere online, plata în ziua examenului."),
  "vca-obuchenie-bryuksel.html": inLang("bg", "bg_BG",
    "Обучение VCA основи (B-VCA) в Брюксел: 1 ден в Андерлехт, 300 € с ДДС, изпитът е включен, на 8 езика. Ограничени места, онлайн записване, плащане в деня на изпита."),
  "vca-dawra-bruxelles.html": inLang("ar", "ar_AR",
    "دورة VCA الأساسي (B-VCA) في بروكسل: يوم واحد في أندرلخت، 300 يورو شاملة الضريبة، الامتحان مشمول، بثماني لغات. أماكن محدودة، والتسجيل عبر الإنترنت، والدفع يوم الامتحان."),
  "vol-vca-opleiding.html": { ...NL,
    description: "VOL-VCA opleiding in Anderlecht (Brussel) voor ploegbazen en leidinggevenden: 2 dagen, examen inbegrepen, de 14 officiële thema's. Prijs op offerte." },
  "vol-vca-training-brussels.html": { ...EN,
    description: "VOL-VCA course in Anderlecht (Brussels) for team leaders, foremen and supervisors: 2 days, exam included, the 14 official topics. Price on quotation." },
  "hoogwerker-opleiding.html": { ...NL,
    description: "Opleiding hoogwerker in Brussel: 1 dag theorie en praktijk, € 329 incl. btw per type hoogwerker. In het Nederlands, Frans of Engels. Data en online inschrijving." },
  "ba4-ba5-opleiding.html": { ...NL,
    description: "Opleiding BA4 (gewaarschuwde persoon) en BA5 (vakbekwame persoon) in Anderlecht: het verschil, het programma, het attest van de werkgever en de data." },
  "diisocyanaten-opleiding.html": { ...NL,
    description: "Opleiding diisocyanaten in Brussel: vereist sinds 24 augustus 2023 voor beroepsmatig gebruik van producten met 0,1 % of meer (Verordening (EU) 2020/1149)." }
};
const PAGES = Site.alternates().map((a) => {
  if (!EXTRA[a.url]) throw new Error("scripts/lang-pages.js : rendu non décrit pour " + a.url);
  return Object.assign({ file: a.url, lang: a.lang, source: a.of }, EXTRA[a.url]);
});
const SOURCE_HREFLANG = { lang: "fr", hreflang: "fr-BE", ogLocale: "fr_BE" };

/* Dictionnaire tel que la page le charge (mêmes fichiers, même ordre que les <script src="js/i18n-data-…">). */
function dictOf(html) {
  const ctx = { window: {} }; ctx.window.I18N = {}; vm.createContext(ctx);
  [...html.matchAll(/<script[^>]*\bsrc="\/?(js\/i18n-data-[^"]+)"/g)].forEach((m) => vm.runInContext(read(m[1]), ctx, { filename: m[1] }));
  return ctx.window.I18N;
}

const VOID = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"]);
const escText = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const escAttr = (s) => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

/* Liste des remplacements à faire dans `html` pour la langue `lang` : [{ start, end, text }] sans chevauchement
   (le remplacement le plus EXTÉRIEUR l'emporte, comme innerHTML dans le navigateur). */
function replacementsFor(html, get) {
  const out = [], stack = [];
  const re = /<!--[\s\S]*?-->|<(script|style|noscript|template|textarea)\b[^>]*>[\s\S]*?<\/\1\s*>|<\/([a-zA-Z][\w:-]*)\s*>|<([a-zA-Z][\w:-]*)((?:\s+(?:"[^"]*"|'[^']*'|[^>"'])*)?)\s*(\/?)>/g;
  let m;
  while ((m = re.exec(html))) {
    if (m[0].startsWith("<!--") || m[1]) continue;
    if (m[2]) {                                                     // balise fermante : referme l'élément ouvert du même nom
      const tag = m[2].toLowerCase();
      for (let i = stack.length - 1; i >= 0; i--) {
        if (stack[i].tag !== tag) continue;
        const el = stack[i]; stack.length = i;
        if (el.key) out.push({ start: el.innerStart, end: m.index, text: el.html ? get(el.key) : escText(get(el.key)), owner: el });
        break;
      }
      continue;
    }
    const tag = m[3].toLowerCase(), attrs = m[4] || "", self = m[5] === "/" || VOID.has(tag);
    const a = (name) => { const x = attrs.match(new RegExp("\\s" + name + '="([^"]*)"')); return x ? x[1] : null; };
    /* Attributs traduits : « attr:clé,attr2:clé2 » */
    const map = a("data-i18n-attr");
    if (map) {
      let open = m[0];
      map.split(",").forEach((pair) => {
        const i = pair.indexOf(":"); if (i < 0) return;
        const name = pair.slice(0, i).trim(), key = pair.slice(i + 1).trim(), v = get(key);
        if (v == null) return;
        const reAttr = new RegExp("(\\s" + name.replace(/[-]/g, "\\-") + '=")[^"]*(")');
        open = reAttr.test(open) ? open.replace(reAttr, (all, p1, p2) => p1 + escAttr(v) + p2) : open.replace(/\s*\/?>$/, (end) => " " + name + '="' + escAttr(v) + '"' + end);
      });
      if (open !== m[0]) out.push({ start: m.index, end: m.index + m[0].length, text: open });
    }
    if (self) continue;
    const t = a("data-i18n"), h = a("data-i18n-html");
    stack.push({ tag, innerStart: m.index + m[0].length, key: h || t || null, html: !!h, start: m.index });
  }
  /* Le plus extérieur l'emporte : on écarte tout remplacement situé DANS le contenu d'un élément remplacé. */
  const inner = out.filter((r) => r.owner);
  return out.filter((r) => !inner.some((o) => o !== r && r.start >= o.start && r.end <= o.end && !(r.start === o.start && r.end === o.end)))
    .sort((x, y) => x.start - y.start);
}

function applyAll(html, reps) {
  let s = "", at = 0;
  reps.forEach((r) => { if (r.start < at) throw new Error("remplacements qui se chevauchent à " + r.start); s += html.slice(at, r.start) + r.text; at = r.end; });
  return s + html.slice(at);
}

/* Liens internes d'une version linguistique : une page qui existe aussi dans la langue `lang` est liée à CETTE version
   (ancre et paramètres gardés). Un visiteur, et Google, passent ainsi d'une page néerlandaise à l'autre. */
function localLinks(html, lang) {
  return PAGES.filter((p) => p.lang === lang)
    .reduce((s, p) => s.replace(new RegExp('(\\shref=")' + p.source.replace(/\./g, "\\.") + '(?=["#?])', "g"), (all, a) => a + p.file), html);
}
/* Même règle pour une adresse seule (données structurées). */
function localPath(url, lang) {
  const p = PAGES.find((x) => x.lang === lang && x.source === url);
  return p ? p.file : url;
}
/* Sélecteur de langue : une langue qui a sa propre adresse y mène par un vrai lien (suivi par Google, et sans JavaScript). */
function langLinks(html, file) {
  (alternatesOf(file) || []).forEach((g) => {
    const L = g.lang;
    html = html.replace(new RegExp('href="[^"]*" data-lang-option="' + L + '"', "g"), 'href="' + g.file + '" data-lang-option="' + L + '"');
  });
  return html;
}

/* Rendu complet de la copie `page` à partir du HTML français `srcHtml`. */
function render(page, srcHtml) {
  const I = dictOf(srcHtml), L = page.lang;
  const get = (key) => {
    const v = I[L] && I[L][key] != null ? I[L][key] : I.fr && I.fr[key];
    if (v == null) throw new Error(page.file + " : clé « " + key + " » absente du dictionnaire");
    return v;
  };
  let html = applyAll(srcHtml, replacementsFor(srcHtml, get));
  const must = (re, to, what) => { if (!re.test(html)) throw new Error(page.file + " : " + what + " introuvable dans " + page.source); html = html.replace(re, to); };
  must(/<html lang="fr">/, '<html lang="' + L + (RTL.includes(L) ? '" dir="rtl">' : '">'), "<html lang=fr>");
  must(/<title>[^<]*<\/title>/, "<title>" + escText(get("meta.title")) + "</title>", "<title>");
  must(/(<meta name="description" content=")[^"]*(">)/, (all, a, b) => a + escAttr(page.description) + b, "meta description");
  /* Sélecteur de langue : langue affichée + liens SANS JavaScript vers la bonne adresse de chaque version. */
  const names = I.__names__ || {};
  must(/(data-lang-current>)[^<]*(<)/, (all, a, b) => a + escText(names[L] || L) + b, "langue affichée");
  must(/(data-lang-current-code>)[^<]*(<)/, (all, a, b) => a + L.toUpperCase() + b, "code de langue affiché");
  html = langLinks(localLinks(html, L), page.file);
  /* Langue sans adresse propre : le lien part de la page française, pour ne pas créer une variante ?lang= de chaque copie. */
  html = html.replace(/href="(\?lang=[a-z]{2}" data-lang-option)/g, (all, q) => 'href="' + page.source + q);
  /* Recherche (dépliée sous l'en-tête par la loupe) : libellés posés à l'exécution par js/search.js (refreshStatic) —
     servis ici dans la langue. */
  const S = (k) => escAttr(get(k));
  html = html.replace(/placeholder="Rechercher une formation, un thème…"/g, 'placeholder="' + S("search.placeholder") + '"')
    .replace(/aria-label="Rechercher sur le site"/g, 'aria-label="' + S("search.aria_label") + '"')
    .replace(/aria-label="Effacer la recherche"/g, 'aria-label="' + S("search.clear") + '"');
  return html;
}

/* Groupes d'adresses équivalentes (page française + ses versions) — pour hreflang. */
function alternatesOf(file) {
  const p = PAGES.find((x) => x.file === file || x.source === file);
  if (!p) return null;
  return [Object.assign({ file: p.source }, SOURCE_HREFLANG)].concat(PAGES.filter((x) => x.source === p.source));
}

/* Texte d'une clé dans `lang`, tel que la page `file` le charge (ex. libellés du fil d'Ariane d'une version). */
const DICTS = {};
function text(file, lang, key) {
  const I = DICTS[file] || (DICTS[file] = dictOf(read(file)));
  const v = I[lang] && I[lang][key];
  if (v == null) throw new Error(file + " : clé « " + key + " » absente en " + lang);
  return v;
}

module.exports = { PAGES, render, alternatesOf, dictOf, replacementsFor, text, localLinks, localPath, langLinks };
