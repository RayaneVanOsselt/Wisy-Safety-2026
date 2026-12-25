"use strict";
/* =========================================================================
   WISY SAFETY — Menu du site (ordinateur + mobile) : SOURCE UNIQUE

   Le menu est affiché sur toutes les pages. Il est décrit UNE fois ici (TRAININGS, COMPANIES, LINKS) puis écrit en HTML statique dans
   chaque page (lisible sans JavaScript et par les moteurs de recherche) par scripts/build-seo.js, entre les repères
   « menu:start / menu:end » (navigation de l'en-tête) et « mmenu:start / mmenu:end » (panneau mobile).

       Ajouter, retirer ou déplacer une entrée : modifier ce fichier, puis `node scripts/build-seo.js`.

   • Textes : clés data-i18n (js/i18n-data-common.js, 10 langues) ; le français est lu dans le dictionnaire, jamais recopié.
   • Prix : repère data-price-of, réécrit depuis js/trainings-data.js (scripts/build-prices.js).
   • Style : css/site-menu.css · comportement : js/site-menu.js (ordinateur), script de chaque page + js/menu-a11y.js (mobile).
   ========================================================================= */

/* Pictogrammes 24 × 24, trait 1.7 — déclarés une fois par page (<symbol>), utilisés par les deux menus. */
const ICONS = {
  shield: '<path d="M12 3l7 2.8v5.4c0 4.5-3 8.1-7 9.8-4-1.7-7-5.3-7-9.8V5.8z"/><path d="M9 11.8l2.2 2.2L15.2 10"/>',
  team: '<rect x="9" y="3.5" width="6" height="5" rx="1.3"/><rect x="3" y="15.5" width="6" height="5" rx="1.3"/><rect x="15" y="15.5" width="6" height="5" rx="1.3"/><path d="M12 8.5v3.5M6 15.5V12h12v3.5"/>',
  compare: '<path d="M12 4v16M8 20h8M5 7h14"/><path d="M5 7l-2.5 6h5zM19 7l-2.5 6h5z"/><path d="M2.5 13a2.5 2.5 0 0 0 5 0M16.5 13a2.5 2.5 0 0 0 5 0"/>',
  lift: '<path d="M5 3.5v4h14v-4"/><path d="M7 7.5l10 4.7-10 4.7M17 7.5L7 12.2l10 4.7"/><path d="M4 16.9h16"/><circle cx="7.5" cy="19.3" r="1.5"/><circle cx="16.5" cy="19.3" r="1.5"/>',
  fibre: '<path d="M2.5 12H9M9 12c4.5 0 4-6 8.5-6M9 12h8.5M9 12c4.5 0 4 6 8.5 6"/><circle cx="19.3" cy="6" r="1.7"/><circle cx="19.3" cy="12" r="1.7"/><circle cx="19.3" cy="18" r="1.7"/>',
  home: '<path d="M3.5 11L12 4l8.5 7"/><path d="M5.5 9.5V20h13V9.5"/><path d="M12.7 10.5l-2.7 4h4l-2.7 3.5"/>',
  bolt: '<path d="M12 3.5l9 16H3z"/><path d="M12.8 8.5l-2.6 4.4h3.6l-2.4 4"/>',
  stairs: '<path d="M3 20.5h18M4.5 20.5v-5h5v-5h5v-5h5v15"/><path d="M4.5 9.5l5-5M6.5 4.2h3.3v3.3"/>',
  support: '<path d="M4 18.5V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v8.5a2 2 0 0 1-2 2H8.5z"/><path d="M8.7 10.4l2.3 2.3 4.3-4.6"/>',
  heart: '<path d="M12 20.3C7.5 17.3 4 13.9 4 9.8A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 8 2.2c0 4.1-3.5 7.5-8 10.5z"/><path d="M12 10.5v5M9.5 13h5"/>',
  clipboard: '<path d="M15.5 5H17a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h1.5"/><rect x="8.5" y="3" width="7" height="4" rx="1.2"/><path d="M9 14l2.2 2.2L15.2 12"/>',
  flask: '<path d="M9 3.5h6M10 3.5v5.7L4.9 17.6A2 2 0 0 0 6.6 20.5h10.8a2 2 0 0 0 1.7-2.9L14 9.2V3.5"/><path d="M7.5 14.5h9"/>',
  building: '<path d="M4 20.5V5.5a1.5 1.5 0 0 1 1.5-1.5h7A1.5 1.5 0 0 1 14 5.5v15M14 10h4.5a1.5 1.5 0 0 1 1.5 1.5v9M2.5 20.5h19"/><path d="M7.5 8h3M7.5 11.5h3M7.5 15h3M17 14h.01M17 17h.01"/>',
  helmet: '<path d="M3 17.5h18v1.5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"/><path d="M5 17.5V15a7 7 0 0 1 14 0v2.5"/><path d="M10 12.5V6.2h4v6.3"/>',
  award: '<circle cx="12" cy="9" r="5.5"/><path d="M9.7 9.2l1.6 1.6 3-3.2"/><path d="M8.5 13.8L7 21l5-2.5 5 2.5-1.5-7.2"/>',
  phone: '<path d="M21 16.5v2.7a1.8 1.8 0 0 1-2 1.8 17.8 17.8 0 0 1-7.7-2.8 17.5 17.5 0 0 1-5.4-5.4A17.8 17.8 0 0 1 3 5a1.8 1.8 0 0 1 1.8-2h2.7a1.8 1.8 0 0 1 1.8 1.5c.1.8.3 1.6.6 2.4a1.8 1.8 0 0 1-.4 1.9L8.4 9.9a14.4 14.4 0 0 0 5.4 5.4l1.1-1.1a1.8 1.8 0 0 1 1.9-.4c.8.3 1.6.5 2.4.6a1.8 1.8 0 0 1 1.8 2.1z"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2.2"/><path d="M20.5 7L12 13 3.5 7"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  chevron: '<path d="M6 9l6 6 6-6"/>'
};

const PHONE = { href: "tel:+3223188659", text: "+32 2 318 86 59" };
const MAIL = { href: "mailto:info@wisysafety.be", text: "info@wisysafety.be" };

/* Formations, rangées par thème : [icône, adresse, clé du titre, clé de la description]. */
const TRAININGS = [
  { title: "menu.g_vca", items: [
    ["shield", "formation-vca-base.html", "dd.vca_base", "dd.vca_base_desc"],
    ["team", "formation-vca-ligne-hierarchique.html", "dd.vca_hier", "dd.vca_hier_desc"],
    ["compare", "formation-vca-base.html#vca-ou-vol", "menu.compare", "menu.compare_desc"]
  ] },
  { title: "menu.g_field", items: [
    ["bolt", "formation-ba4-ba5.html", "dd.ba45", "dd.ba45_desc"],
    ["lift", "formation-nacelles-elevatrices.html", "dd.nacelle", "dd.nacelle_desc"],
    ["fibre", "formation-fibre-optique.html", "dd.fibre", "dd.fibre_desc"],
    ["home", "peb-wallonie-bruxelles.html", "nav.peb", "menu.peb_desc"]
  ] },
  { title: "menu.g_prev", items: [
    ["clipboard", "formation-conseiller-prevention-niveau-3.html", "dd.cp3", "dd.cp3_desc"],
    ["stairs", "formations-conseiller-prevention.html", "menu.cp_levels", "dd.cpn_desc"],
    ["heart", "formation-beps-premiers-secours.html", "dd.beps", "dd.beps_desc"],
    ["flask", "formation-diisocyanates.html", "dd.diiso", "dd.diiso_desc"]
  ] }
];
const COMPANIES = [
  ["support", "accompagnement-securite.html", "dd.acc", "dd.acc_desc"],
  ["building", "vca-entreprise.html", "nav.vca_entreprise", "dd.vca_entreprise_desc"],
  ["helmet", "coordination.html", "nav.coordination", "menu.coord_desc"],
  ["award", "certificats.html", "menu.check_cert", "menu.check_cert_desc"]
];
const LINKS = [["agenda.html", "nav.agenda"], ["certificats.html", "nav.certificat"], ["avis.html", "nav.avis"]];

/* Rubrique active (soulignée dans la barre) des pages qui ne sont pas elles-mêmes une entrée de premier niveau. */
const TRAINING_PAGES = TRAININGS.flatMap((g) => g.items.map((i) => i[1])).filter((u) => !u.includes("#"))
  .concat("article-fibre-devenir-expert.html", "article-fibre-parcours-professionnels.html");
const COMPANY_PAGES = ["accompagnement-securite.html", "vca-entreprise.html", "coordination.html"];

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const ic = (id, cls) => '<svg class="' + (cls || "nm-ic") + '" aria-hidden="true"><use href="#nm-' + id + '"/></svg>';

const NAV = ["<!-- menu:start — généré par scripts/build-menu.js ; ne pas éditer à la main -->", "<!-- menu:end -->"];
const PANEL = ["<!-- mmenu:start — généré par scripts/build-menu.js ; ne pas éditer à la main -->", "<!-- mmenu:end -->"];

function renderer(file, T) {
  const txt = (key, tag, cls) => "<" + tag + (cls ? ' class="' + cls + '"' : "") + ' data-i18n="' + key + '">' + esc(T(key)) + "</" + tag + ">";
  const cur = (href) => (href === file ? ' aria-current="page"' : "");
  const section = (id) => {
    if (id === "trainings") return file === "formations.html" ? ' aria-current="page"' : TRAINING_PAGES.includes(file) ? ' aria-current="true"' : "";
    return COMPANY_PAGES.includes(file) ? ' aria-current="true"' : "";
  };

  /* ---------- Ordinateur ---------- */
  const card = ([icon, href, t, d]) => '<li><a class="nm-item" href="' + href + '"' + cur(href) + '><span class="nm-item__ic">' + ic(icon) + '</span><span class="nm-item__tx">' +
    txt(t, "span", "nm-item__t") + txt(d, "span", "nm-item__d") + "</span></a></li>";
  const trigger = (id, key) => '<button class="nav-link" type="button" aria-expanded="false" aria-controls="nm-' + id + '"' + section(id) + "><span data-i18n=\"" + key + '">' + esc(T(key)) + "</span>" + ic("chevron", "nav-caret") + "</button>";
  const contacts = '<a class="nm-line" href="' + PHONE.href + '">' + ic("phone") + "<span>" + PHONE.text + '</span></a><a class="nm-line" href="' + MAIL.href + '">' + ic("mail") + "<span>" + MAIL.text + "</span></a>";

  const nav = [
    NAV[0],
    '<svg class="nm-sprite" width="0" height="0" aria-hidden="true" focusable="false">' + Object.keys(ICONS).map((k) => '<symbol id="nm-' + k + '" viewBox="0 0 24 24">' + ICONS[k] + "</symbol>").join("") + "</svg>",
    '    <nav class="main-nav" data-i18n-attr="aria-label:aria.main_nav" aria-label="' + esc(T("aria.main_nav")) + '">',
    '      <ul class="nav-list">',
    '        <li class="has-mega">' + trigger("trainings", "nav.formations"),
    '          <div class="nm" id="nm-trainings"><div class="nm__in nm__in--trainings">',
    ...TRAININGS.map((g) => '            <div class="nm-col">' + txt(g.title, "p", "nm-k") + "<ul>" + g.items.map(card).join("") + "</ul></div>"),
    '            <a class="nm-feat" href="agenda.html?formation=vca-base#sessions-a-venir"><span class="nm-feat__img" aria-hidden="true"></span><span class="nm-feat__tx">' + txt("dd.vca_base", "span", "nm-feat__t") +
      '<span class="nm-feat__m">' + txt("dd.vca_base_dur", "span") + " · " + txt("dd.vca_base_exam", "span") + '</span><span class="nm-feat__p" data-price-of="vca-base"></span><span class="nm-feat__cta">' + txt("menu.see_dates", "span") + ic("arrow") + "</span></span></a>",
    '            <p class="nm-foot"><a class="nm-foot__all" href="formations.html"' + cur("formations.html") + ">" + txt("nav.all_formations", "span") + ic("arrow") + '</a><a href="formations.html#tarifs" data-i18n="menu.prices">' + esc(T("menu.prices")) + '</a><a href="agenda.html#sessions-a-venir" data-i18n="menu.next_sessions">' + esc(T("menu.next_sessions")) + '</a><span class="nm-foot__tel">' + txt("menu.advice", "span") + ' <a href="' + PHONE.href + '">' + PHONE.text + "</a></span></p>",
    "          </div></div>",
    "        </li>",
    '        <li class="has-mega">' + trigger("companies", "menu.companies"),
    '          <div class="nm" id="nm-companies"><div class="nm__in nm__in--companies">',
    '            <div class="nm-intro">' + txt("menu.co_title", "p", "nm-intro__t") + txt("menu.co_text", "p", "nm-intro__d") + '<a class="btn btn--cta" href="contact.html" data-i18n="menu.quote">' + esc(T("menu.quote")) + "</a></div>",
    '            <div class="nm-col">' + txt("menu.co_services", "p", "nm-k") + "<ul>" + COMPANIES.map(card).join("") + "</ul></div>",
    '            <div class="nm-col nm-col--contact">' + txt("menu.advice", "p", "nm-k") + contacts + txt("menu.hours", "p", "nm-hours") + "</div>",
    "          </div></div>",
    "        </li>",
    ...LINKS.map(([href, key]) => '        <li><a class="nav-link" href="' + href + '"' + cur(href) + ' data-i18n="' + key + '">' + esc(T(key)) + "</a></li>"),
    "      </ul>",
    "    </nav>",
    "    " + NAV[1]
  ].join("\n");

  /* ---------- Mobile et tablette ---------- */
  const row = ([icon, href, t]) => '<li><a class="mm-item" href="' + href + '"' + cur(href) + ">" + ic(icon) + txt(t, "span") + "</a></li>";
  const acc = (id, key, body) => '    <li><button class="m-acc__trigger" type="button" aria-expanded="false" aria-controls="mm-' + id + '"' + section(id) + "><span data-i18n=\"" + key + '">' + esc(T(key)) + "</span>" + ic("chevron", "mm-caret") + "</button>\n" +
    '      <div class="m-acc__panel" id="mm-' + id + '"><div>' + body + "</div></div></li>";
  const option = (l, name) => '<a href="?lang=' + l + '" data-lang-option="' + l + '" role="menuitem">' + name + '<span class="lc">' + l.toUpperCase() + "</span></a>";
  const LANGS = [["fr", "Français"], ["nl", "Nederlands"], ["en", "English"], ["de", "Deutsch"], ["it", "Italiano"], ["ro", "Română"], ["bg", "Български"], ["ar", "العربية"], ["af", "Afrikaans"], ["sl", "Slovenščina"]];

  const panel = [
    PANEL[0],
    '<aside class="m-panel" id="m-panel" data-i18n-attr="aria-label:aria.mobile_menu" aria-label="' + esc(T("aria.mobile_menu")) + '">',
    '  <div class="m-head"><a class="m-logo" href="index.html" data-i18n-attr="aria-label:aria.home" aria-label="' + esc(T("aria.home")) + '"><img class="logo__img" src="assets/images/logo/logo-102.webp" srcset="assets/images/logo/logo-102.webp 102w, assets/images/logo/logo-204.webp 204w" sizes="40px" alt="Wisy Safety" width="40" height="44"></a><button class="m-close" type="button" data-i18n-attr="aria-label:aria.close_menu" aria-label="' + esc(T("aria.close_menu")) + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>',
    '  <nav data-i18n-attr="aria-label:aria.main_nav" aria-label="' + esc(T("aria.main_nav")) + '"><ul class="m-nav">',
    acc("trainings", "nav.formations", TRAININGS.map((g) => txt(g.title, "p", "nm-k") + "<ul>" + g.items.filter((i) => !i[1].includes("#")).map(row).join("") + "</ul>").join("") + '<a class="mm-all" href="formations.html"' + cur("formations.html") + ">" + txt("nav.all_formations", "span") + ic("arrow") + "</a>"),
    acc("companies", "menu.companies", "<ul>" + COMPANIES.map(row).join("") + '</ul><a class="mm-all" href="contact.html">' + txt("menu.quote", "span") + ic("arrow") + "</a>"),
    ...LINKS.map(([href, key]) => '    <li><a href="' + href + '"' + cur(href) + ' data-i18n="' + key + '">' + esc(T(key)) + "</a></li>"),
    "  </ul></nav>",
    '  <a class="m-help" href="faq.html"' + cur("faq.html") + '><span class="m-help__ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M9.1 9a3 3 0 0 1 5.82 1c0 2-3 3-3 3"/><path d="M12 17h.01"/></svg></span>' + txt("footer.faq", "span") + ic("arrow", "m-help__arrow") + "</a>",
    '  <div class="mm-contact">' + contacts + txt("menu.hours", "p", "nm-hours") + "</div>",
    '  <div class="m-lang"><p class="nm-k" data-i18n="aria.choose_lang">' + esc(T("aria.choose_lang")) + '</p><div class="lang-switch"><div class="lang-menu" role="menu">' + LANGS.map((l) => option(l[0], l[1])).join("") + "</div></div></div>",
    '  <div class="m-actions"><a class="btn btn--outline" href="contact.html" data-i18n="header.contact">' + esc(T("header.contact")) + '</a><a class="btn btn--cta" href="agenda.html#sessions-a-venir" data-i18n="header.book">' + esc(T("header.book")) + "</a></div>",
    "</aside>",
    PANEL[1]
  ].join("\n");
  return { nav, panel };
}

/* `fr` : fonction clé → texte français (dictionnaire).
   Remplace les deux blocs entre leurs repères (ils doivent exister dans chaque page dotée d'un en-tête). */
function inject(file, html, fr) {
  if (!html.includes('class="site-header"')) return html;
  const T = (k) => { const v = fr(k); if (!v) throw new Error("menu : clé « " + k + " » absente du dictionnaire français"); return v; };
  const r = renderer(file, T);
  [[NAV, r.nav], [PANEL, r.panel]].forEach(([mark, next]) => {
    const i = html.indexOf(mark[0]), j = html.indexOf(mark[1]);
    if (i < 0 || j < i) throw new Error(file + " : repères « " + mark[1] + " » introuvables");
    html = html.slice(0, i) + next + html.slice(j + mark[1].length);
  });
  return html;
}

module.exports = { NAV, PANEL, TRAININGS, COMPANIES, LINKS, inject };
