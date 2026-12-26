"use strict";
/* Garde-fous de performance et d'images (Core Web Vitals) : poids des images, dimensions déclarées
   (anti-CLS), attributs alt, chargement différé, vidéo d'accueil, iframes, polices, JS partagé.
   Ces seuils reflètent l'état OPTIMISÉ : ils échouent si une image lourde ou non dimensionnée revient.
   `node --test tests/*.test.js` — aucune dépendance. */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const PAGES = ["index", "formations", "formation-nacelles-elevatrices", "inscription", "contact", "avis", "faq", "agenda", "peb-wallonie-bruxelles", "formation-beps-premiers-secours", "formation-vca-base", "vca-entreprise", "article-vca-cout-financement", "article-vca-erreurs-examen", "coordination", "mentions-legales", "politique-de-confidentialite", "conditions-generales-utilisation", "formation-vca-ligne-hierarchique", "formation-diisocyanates", "formation-conseiller-prevention-niveau-3", "formation-ba4-ba5", "formations-conseiller-prevention", "accompagnement-securite", "formation-fibre-optique", "article-fibre-parcours-professionnels", "article-fibre-devenir-expert", "article-cest-quoi-le-vca", "article-cest-quoi-le-beps", "article-harnais-nacelle-obligatoire", "article-devenir-conseiller-prevention-niveau-3", "certificats", "vca-basis-opleiding", "vca-training-brussels", "veiligheidsopleidingen", "vol-vca-opleiding", "vol-vca-training-brussels", "hoogwerker-opleiding", "ba4-ba5-opleiding", "diisocyanaten-opleiding"].map((n) => n + ".html");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const size = (f) => fs.statSync(path.join(ROOT, f)).size;
const noScripts = (html) => html.replace(/<!--[\s\S]*?-->/g, "").replace(/<script\b[\s\S]*?<\/script>/gi, "").replace(/<style\b[\s\S]*?<\/style>/gi, "");
const attrOf = (tag, name) => { const m = tag.match(new RegExp("\\s" + name + '="([^"]*)"')); return m ? m[1] : null; };
const KB = 1024;

/* Toutes les images que le navigateur peut charger : <img src|srcset>, <source srcset>, poster, preload, JS. */
function referencedImages() {
  const set = new Map();                                    // fichier → « où »
  const add = (u, where) => { u = decodeURI(u.split("?")[0]); if (/\.(png|jpe?g|webp|avif|gif)$/i.test(u) && !u.startsWith("data:") && !/^https?:/.test(u)) set.set(u, (set.get(u) || []).concat(where)); };
  PAGES.forEach((f) => {
    const html = noScripts(read(f));
    for (const m of html.matchAll(/<(img|source|video|link)\b[^>]*>/gi)) {
      ["src", "poster", "href"].forEach((a) => { const v = attrOf(m[0], a); if (v) add(v, f); });
      ["srcset", "imagesrcset"].forEach((a) => { const v = attrOf(m[0], a); if (v) v.split(",").forEach((s) => add(s.trim().split(/\s+/)[0], f)); });
    }
  });
  const reg = read("js/registration-data.js");
  for (const m of reg.matchAll(/image:\s*"([^"]+)"/g)) add(m[1], "registration-data.js");
  return set;
}

test("aucune image chargée par le site ne dépasse 200 Ko ; les visuels par défaut restent légers", () => {
  const heavy = [];
  referencedImages().forEach((where, file) => {
    assert.ok(fs.existsSync(path.join(ROOT, file)), "image introuvable : " + file);
    const kb = size(file) / KB;
    if (kb > 200) heavy.push(file + " " + Math.round(kb) + " Ko (" + where[0] + ")");
  });
  assert.deepEqual(heavy, [], "originaux lourds à remplacer par un dérivé optimisé (python3 scripts/optimize-images.py)");
});

test("logos, icônes et logos partenaires : formats modernes et poids minimal", () => {
  assert.ok(size("assets/images/logo/logo-102.webp") < 12 * KB, "logo 102 px");
  assert.ok(size("assets/images/logo/logo-204.webp") < 25 * KB, "logo 204 px");
  fs.readdirSync(path.join(ROOT, "assets/images/partenaires")).filter((f) => /-240\.webp$/.test(f)).forEach((f) => assert.ok(size("assets/images/partenaires/" + f) < 10 * KB, "partenaire " + f));
  assert.equal(fs.readdirSync(path.join(ROOT, "assets/images/partenaires")).filter((f) => /-240\.webp$/.test(f)).length, 7, "7 logos partenaires optimisés");
  PAGES.forEach((f) => assert.doesNotMatch(noScripts(read(f)), /src="assets\/logo\.png"/, f + " : le logo PNG de 76 Ko n'est plus chargé"));
});

test("chaque <img> : alt présent (vide si décorative) ; largeur ET hauteur déclarées (aucun décalage de mise en page)", () => {
  const bad = [];
  PAGES.forEach((f) => {
    for (const m of noScripts(read(f)).matchAll(/<img\b[^>]*>/gi)) {
      const t = m[0], src = (attrOf(t, "src") || "").slice(0, 50);
      if (attrOf(t, "alt") === null) bad.push(f + " : alt manquant → " + src);
      if (!attrOf(t, "width") || !attrOf(t, "height")) bad.push(f + " : width/height manquants → " + src);
    }
  });
  assert.deepEqual(bad, []);
});

test("images sous la ligne de flottaison : chargement différé (pied de page, partenaires, cartes)", () => {
  const bad = [];
  PAGES.forEach((f) => {
    for (const m of noScripts(read(f)).matchAll(/<img\b[^>]*>/gi)) {
      const t = m[0], cls = attrOf(t, "class") || "";
      const below = /f-brand__logo|fo-card__img|nac-card|hex__face/.test(cls) || /partenaires\//.test(attrOf(t, "src") || "");
      if (below && attrOf(t, "loading") !== "lazy" && !/nacelles-hero/.test(t)) bad.push(f + " : " + (attrOf(t, "src") || "").slice(0, 50));
    }
  });
  assert.deepEqual(bad, []);
});

test("image LCP des pages : jamais en lazy (nacelles) ; index : affiche du logo animé (WebP) préchargée en priorité haute", () => {
  const nac = noScripts(read("formation-nacelles-elevatrices.html"));
  const hero = nac.match(/<img\b[^>]*nacelles-hero-800[^>]*>/)[0];
  assert.doesNotMatch(hero, /loading="lazy"/, "l'image principale n'est pas différée");
  assert.match(hero, /fetchpriority="high"/);
  /* Accueil : l'élément principal est l'écran de la vidéo du logo — son affiche (1re image) est peinte sans attendre le média. */
  const idx = read("index.html");
  assert.match(idx, /<link rel="preload" href="assets\/videos\/accueil\/logo-animation-debut\.webp" as="image" type="image\/webp" fetchpriority="high">/);
  assert.match(idx, /poster="assets\/videos\/accueil\/logo-animation-debut\.webp"/);
  assert.equal((idx.match(/rel="preload"[^>]*as="image"/g) || []).length, 1, "une seule image préchargée");
  ["logo-animation-debut.webp", "logo-animation-fin.webp", "poster.webp"].forEach((f) => assert.ok(size("assets/videos/accueil/" + f) < 100 * KB, "affiche < 100 Ko : " + f));
  /* sous 0,05 bit/pixel affiché, Chrome ignore une image « de faible entropie » pour le LCP : l'affiche doit rester au-dessus */
  assert.ok(size("assets/videos/accueil/logo-animation-debut.webp") * 8 / (960 * 1200) > 0.05, "affiche assez détaillée pour compter comme LCP (écran 2x)");
});

test("vidéo d'accueil (logo animé) : jamais préchargée d'office, jamais en mouvement réduit / économie de données, sans son, légère", () => {
  const idx = read("index.html");
  /* le choix est fait AVANT le premier affichage par le script du <head> : html.home-still = aucune vidéo */
  const head = idx.slice(0, idx.indexOf("</head>"));
  assert.match(head, /prefers-reduced-motion: reduce[^;]*\|\|c\.saveData\)\{r\.classList\.add\("home-still"\);return;\}/, "mouvement réduit / économie de données → image fixe");
  /* vidéo du logo : ses sources ne sont posées qu'après l'événement load, pour ne pas concurrencer le contenu critique —
     y compris à la 1re visite (l'entrée de marque est vectorielle et en ligne : elle ne charge rien) */
  const tag = idx.match(/<video[^>]*id="homeLogoVideo"[^>]*>/)[0];
  assert.match(tag, /preload="none"/, "aucun préchargement dans le HTML");
  assert.match(tag, /aria-hidden="true"/); assert.match(tag, /muted/); assert.match(tag, /playsinline/);
  const script = idx.slice(idx.indexOf("Vidéo du logo : l'AFFICHE"), idx.indexOf("})();", idx.indexOf("Vidéo du logo : l'AFFICHE")));
  assert.match(script, /classList\.contains\('home-still'\)\)return;/, "rien n'est chargé en mouvement réduit / économie de données");
  assert.match(script, /addEventListener\('load',start/, "chargement après l'événement load");
  assert.doesNotMatch(script, /preload='auto'|home-intro/, "aucun chargement anticipé, même à la 1re visite");
  assert.match(script, /logo-animation-480\.mp4/, "petits écrans : version 480 px");
  assert.equal((idx.match(/<video\b/g) || []).length, 1, "une seule vidéo sur l'accueil (le logo animé)");
  /* poids : versions web du logo animé (8 s, sans piste audio) */
  assert.ok(size("assets/videos/accueil/logo-animation-720.mp4") < 1000 * KB, "logo animé 720 px < 1 Mo");
  assert.ok(size("assets/videos/accueil/logo-animation-480.mp4") < 550 * KB, "logo animé 480 px < 550 Ko");
});

test("iframes : chargement différé, titre accessible et politique de référent", () => {
  PAGES.forEach((f) => {
    for (const m of noScripts(read(f)).matchAll(/<iframe\b[^>]*>/gi)) {
      assert.equal(attrOf(m[0], "loading"), "lazy", f + " : iframe en lazy");
      assert.ok((attrOf(m[0], "title") || "").length > 10, f + " : iframe titrée");
      assert.ok(attrOf(m[0], "referrerpolicy"), f + " : referrerpolicy");
    }
  });
});

test("JS et CSS partagés : budgets non minifiés (chemin critique de chaque page)", () => {
  /* site-content (+ 2 articles, VCA Base) 16 → 20 Ko, (+ services : VCA Entreprise) 20 → 22 Ko, (+ page Mentions légales) 22 → 23 Ko,
     (+ Politique de confidentialité et CGU : contenu et mots-clés lus par la recherche et l'assistant) 23 → 26 Ko ;
     trainings-data (+ fiche VCA Base : programme, sources officielles) 14 → 18 Ko, (+ service VCA Entreprise : niveaux, faits officiels, mots-clés en 10 langues) 18 → 28 Ko ;
     search.js 42 → 46 Ko (groupes Articles / Sessions, suggestions, état de chargement), 46 → 53 Ko et search.css 17 → 20 Ko
     (barre « suggestive » : suggestions animées, bouton d'envoi, dissolution du texte à l'envoi — d'après Aceternity UI),
     puis 53 → 62 Ko et 20 → 29 Ko (mode « Spotlight » : voile, filtres par type, aperçu du résultat actif, pastilles « Essayez »). */
  /* Fiches formation du 2026-10-01 (VCA Ligne hiérarchique, Diisocyanates, Fibre optique) : trainings-data 28 → 40 Ko (3 formations à page
     dédiée : faits OFFICIELS sourcés, mots-clés, affirmations interdites) ; site-content 26 → 31 Ko (8 articles indexés par la recherche et
     l'assistant). Non minifié ; ~3 Ko de plus une fois compressé, et ces fichiers sont mis en cache d'une page à l'autre.
     Tarifs retirés du site (« En cours de préparation », champ `pricePending`) : site-content 31 → 32 Ko.
     Fiche Conseiller en prévention niveau III (2026-11-19) : trainings-data 40 → 46 Ko (7e formation à page dédiée : groupes A–D,
     base légale, sources SPF, mots-clés FR/NL/EN, affirmations interdites tant que l'inscription sur la liste du SPF n'est pas confirmée). */
  /* Versions linguistiques indexables (2026-12-03 : page VCA Base en néerlandais) : i18n.js 8 → 9 Ko (langue de la page servie +
     bascule vers l'adresse hreflang d'une langue) ; site-content 32 → 33 Ko (registre ALTERNATES). */
  /* Grille de prix de Wisy Safety (09-10/12/2026) : trainings-data 46 → 49 Ko — prix TVA comprise des 7 formations, BA4 et
     Certificateur PEB (Bruxelles / Wallonie, durées), mode de paiement de la VCA Base (jour de l'examen), priceOf / lowestPrice
     lus par toutes les pages, l'inscription, l'agenda, la recherche et l'assistant (source unique des montants). */
  /* Recherche simplifiée + bouton « Réserver une place » à toutes les tailles (20/12/2026) : search.js 62 → 51 Ko et search.css
     29 → 11 Ko (barre animée, filtres et aperçu retirés : la loupe déplie un champ unique) ; site-header.css 12 → 17 Ko (loupe,
     bouton de réservation dans les 10 langues de 320 à 1536 px, en-tête resserré sur les écrans peu hauts). Bilan : −26 Ko. */
  /* Nouveau menu (25/12/2026) : css/site-menu.css + js/site-menu.js (panneaux et menu mobile) remplacent ~28 règles et ~25 lignes de script
     recopiées dans chaque page ; i18n.js 9 → 10 Ko (espaces insécables devant la ponctuation : plus de « ? » seul en début de ligne). */
  /* BA4 et BA5, page des niveaux CP1 / CP2 / CP3, accompagnement en sécurité (25/12/2026) : site-content 33 → 36 Ko (3 pages décrites pour
     la recherche et l'assistant), trainings-data 49 → 53 Ko (8e formation : faits sourcés, mots-clés, affirmations interdites). ~2 Ko de plus
     une fois compressé, pour l'ensemble du site. */
  /* VCA Base à sa propre adresse dans les 8 langues confirmées, renvoi des liens ?lang= vers ces adresses (26/12/2026) : i18n.js 10 → 11 Ko,
     site-content 36 → 37 Ko (5 lignes du registre ALTERNATES). */
  /* 4 articles de fond en français + page VOL-VCA en anglais (26/12/2026) : site-content 37 → 40 Ko (4 articles décrits pour la recherche
     et l'assistant), moins de 1 Ko de plus une fois compressé. */
  const budget = { "css/site-menu.css": 15, "js/site-menu.js": 5, "js/site-content.js": 40, "js/search.js": 51, "js/i18n.js": 11, "js/trainings-data.js": 53, "js/assistant/launcher.js": 30, "css/search.css": 11, "css/site-header.css": 17, "css/assistant.css": 18, "css/fonts.css": 6 };
  Object.keys(budget).forEach((f) => assert.ok(size(f) <= budget[f] * KB, f + " : " + Math.round(size(f) / KB) + " Ko > " + budget[f] + " Ko"));
  /* le FAQ (37 Ko) n'est JAMAIS sur le chemin critique : il ne se charge qu'à la première utilisation de la recherche */
  PAGES.filter((f) => f !== "faq.html").forEach((f) => assert.doesNotMatch(read(f), /<script[^>]+js\/faq-data\.js/, f + " : faq-data.js chargé d'emblée"));
});

test("polices : poids raisonnable, seul le critique est préchargé", () => {
  const fonts = fs.readdirSync(path.join(ROOT, "assets/fonts")).filter((f) => f.endsWith(".woff2"));
  assert.ok(fonts.length <= 9, "au plus 9 fichiers de police (sous-ensembles)");
  const critical = ["inter-latin.woff2", "poppins-600-latin.woff2", "poppins-700-latin.woff2"].reduce((n, f) => n + size("assets/fonts/" + f), 0);
  assert.ok(critical < 70 * KB, "polices critiques préchargées : " + Math.round(critical / KB) + " Ko");
});
