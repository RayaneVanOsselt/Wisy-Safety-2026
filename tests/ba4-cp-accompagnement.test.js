"use strict";
/* =========================================================================
   BA4 et BA5, conseiller en prévention CP1 / CP2 / CP3, accompagnement en sécurité (25/12/2026)
   formation-ba4-ba5.html · formations-conseiller-prevention.html · accompagnement-securite.html
   Protège les règles décidées avec Wisy Safety (docs/decisions.md, décisions 59 à 64) :
     • BA4 / BA5 : c'est l'employeur qui reconnaît le travailleur, jamais le centre de formation ;
     • CP2 et CP1 : « sur demande », jamais présentés comme des cours agréés de Wisy Safety ;
     • accompagnement : ne remplace ni le service interne ni le service externe de prévention ;
     • aucun prix, aucune durée BA5, aucune date inventés ; chaque règle porte un data-src vérifié ;
     • on y arrive depuis le menu, l'accueil, le catalogue et les tarifs, et les demandes arrivent avec le bon sujet.
   ========================================================================= */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");

const ROOT = path.join(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const Trainings = require("../js/trainings-data.js");
const Sources = require("../js/sources-data.js");
const Site = require("../js/site-content.js");
const LangPages = require("../scripts/lang-pages.js");

const BA = "formation-ba4-ba5.html", CPN = "formations-conseiller-prevention.html", ACC = "accompagnement-securite.html";
const PAGES = { [BA]: "ba", [CPN]: "cpn", [ACC]: "acc" };
const LANGS = ["en", "nl", "af", "ar", "bg", "de", "ro", "it", "sl"];

const decode = (s) => s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, " ");
const visible = (html) => decode(html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<!--[\s\S]*?-->/g, " ").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ");
const main = (f) => { const h = read(f); return h.slice(h.indexOf("<main"), h.indexOf("</main>")); };
const MAIN = {}, TEXT = {};
Object.keys(PAGES).forEach((f) => { MAIN[f] = main(f); TEXT[f] = visible(MAIN[f]); });
const dict = (d, l) => JSON.parse(read("content/i18n/" + d + "/" + l + ".json"));

test("BA4 et BA5 : la qualité est reconnue par l'employeur, jamais délivrée par Wisy Safety", () => {
  assert.match(TEXT[BA], /Aucun centre de formation ne peut attribuer lui-même la qualité BA4 ou BA5 : c'est toujours l'employeur qui la reconnaît/);
  assert.match(TEXT[BA], /Remise par l'employeur, par écrit/);
  assert.match(TEXT[BA], /Wisy Safety remet une attestation de participation/);
  assert.doesNotMatch(TEXT[BA], /agréé|agrément|certifi(é|cat|cation)|habilitation|diplôme (BA4|BA5)/i);
  assert.doesNotMatch(TEXT[BA], /obligatoire (par|selon) la loi/i);
});

test("BA4 et BA5 : 1 jour et agenda pour la BA4 ; BA5 sur demande, sans durée ni date inventées", () => {
  const T = Trainings.ba45;
  assert.equal(T.durationDays, null);
  assert.ok(T.unconfirmedClaims.some((c) => /BA5/.test(c)), "la durée de la BA5 reste signalée comme non confirmée");
  assert.equal(Trainings.ba4.durationDays, 1);
  assert.match(TEXT[BA], /La formation BA4 dure 1 jour\. Pour la BA5, la durée vous est communiquée avec notre offre\./);
  assert.ok(MAIN[BA].includes('href="agenda.html?formation=ba4#sessions-a-venir"'), "BA4 : sessions de l'agenda");
  assert.ok(MAIN[BA].includes('href="contact.html?subject=ba5"'), "BA5 : demande par le formulaire");
});

test("CP1 et CP2 : sur demande, cours agréé par le ministre ; seul le CP3 est donné avec des sessions ouvertes", () => {
  const block = (id) => { const h = MAIN[CPN], i = h.indexOf('<article class="pc-level' + (id === "cp3" ? " pc-level--open" : "") + '" id="' + id + '"'); assert.ok(i >= 0, id); return h.slice(i, h.indexOf("</article>", i)); };
  assert.match(visible(block("cp3")), /Sessions ouvertes à l'inscription/);
  ["cp2", "cp1"].forEach((id) => {
    assert.match(visible(block(id)), /Sur demande/, id);
    assert.doesNotMatch(visible(block(id)), /Sessions ouvertes|chez Wisy Safety/, id + " : aucune session annoncée");
    assert.ok(block(id).includes('href="contact.html?subject=' + id + '"'), id + " : formulaire de contact");
  });
  assert.match(TEXT[CPN], /Pour les niveaux II et I, le cours doit être agréé par le ministre de l'Emploi/);
  assert.doesNotMatch(TEXT[CPN], /Wisy Safety (est|sommes|, centre) agréé|nos cours agréés|notre agrément/i);
  assert.match(TEXT[CPN], /Wisy Safety figure sur la liste du SPF Emploi pour le cours de base \(niveau III\)/);
  assert.equal(Trainings.conseillerPrevention.official.spfListed, true, "l'affirmation suit le registre");
});

test("accompagnement : ne remplace ni le service interne ni le service externe ; aucune conformité garantie", () => {
  assert.match(TEXT[ACC], /Il ne remplace ni le service interne, ni le service externe de prévention/);
  assert.match(TEXT[ACC], /Non, pas à lui seul\. L'employeur reste responsable/);
  assert.doesNotMatch(TEXT[ACC], /garanti|100 ?%|conformité assurée|agréé/i);
});

test("les trois pages : aucun montant, dans aucune langue (tout est sur devis)", () => {
  Object.keys(PAGES).forEach((f) => {
    assert.doesNotMatch(TEXT[f], /\d\s?€|\bEUR\b/, f);
    LANGS.forEach((l) => assert.doesNotMatch(JSON.stringify(dict(PAGES[f], l)), /€|\bEUR\b/, f + " · " + l));
  });
  ["ba4", "ba4-ba5"].forEach((id) => assert.equal(Trainings.priceOf(id).price, null, id));
});

test("sources : chaque règle citée renvoie à une affirmation vérifiée, qui déclare la page", () => {
  Object.keys(PAGES).forEach((f) => {
    const ids = [...MAIN[f].matchAll(/data-src="([^"]+)"/g)].flatMap((m) => m[1].split(/\s+/));
    assert.ok(ids.length >= 4, f + " : " + ids.length + " affirmation(s)");
    ids.forEach((id) => {
      const c = Sources.claim(id);
      assert.ok(c && Sources.PUBLISHABLE[c.status], f + " : " + id);
      assert.ok(c.pages.includes(f), id + " ne déclare pas " + f);
    });
  });
});

test("traductions : 9 langues complètes, mêmes clés et mêmes liens que le français, dictionnaires générés à jour", () => {
  const { fr } = require("../scripts/build-i18n-fiches.js").build();
  const hrefs = (s) => [...String(s).matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
  Object.values(PAGES).forEach((d) => LANGS.forEach((l) => {
    const j = dict(d, l);
    assert.deepEqual(Object.keys(j).sort(), Object.keys(fr[d]).sort(), d + " · " + l);
    Object.keys(j).forEach((k) => assert.deepEqual(hrefs(j[k]), hrefs(fr[d][k]), l + " · " + k));
  }));
  /* content/i18n/<fiche>/<langue>.json est la source : une retouche faite dans js/i18n-data-*.js serait perdue à la génération suivante. */
  execFileSync(process.execPath, [path.join(ROOT, "scripts/build-i18n-fiches.js"), "--check"], { stdio: "pipe" });
});

test("on s'y retrouve : menu, accueil, catalogue, tarifs et pied de page mènent aux trois pages", () => {
  const index = read("index.html"), formations = read("formations.html");
  Object.keys(PAGES).forEach((f) => {
    /* menu généré (bureau et mobile) de toutes les pages */
    const withMenu = fs.readdirSync(ROOT).filter((x) => x.endsWith(".html") && read(x).includes("<!-- menu:start"));
    assert.ok(withMenu.length >= 25, "pages avec menu : " + withMenu.length);
    withMenu.forEach((x) => ["menu", "mmenu"].forEach((m) => {
      /* une page néerlandaise mène à la version néerlandaise quand elle existe */
      const to = LangPages.localPath(f, (read(x).match(/<html lang="([a-z]{2})"/) || [])[1]);
      const h = read(x), nav = h.slice(h.indexOf("<!-- " + m + ":start"), h.indexOf("<!-- " + m + ":end"));
      assert.ok(nav.includes('href="' + to + '"'), x + " · " + m + " → " + to);
    }));
    assert.ok(index.slice(index.indexOf("<main")).includes('href="' + f + '"'), "accueil → " + f);
    assert.ok(formations.slice(formations.indexOf("<main")).includes('href="' + f + '"'), "catalogue → " + f);
  });
  assert.ok(MAIN[ACC].includes('href="' + CPN + '"') && MAIN[CPN].includes('href="' + ACC + '"') && MAIN[BA].includes('href="' + ACC + '"'), "les pages se renvoient l'une à l'autre");
  assert.ok(read("formation-conseiller-prevention-niveau-3.html").includes('href="' + CPN + '"'), "fiche CP3 → les trois niveaux");
  Object.keys(PAGES).forEach((f) => assert.ok(Site.publicPaths().some((p) => p.replace(/^\//, "") === f), "sitemap : " + f));
});

test("contact : chaque lien « demander » des trois pages préremplit un sujet connu du formulaire", () => {
  const contact = read("contact.html");
  const subjects = new Set(Object.keys(PAGES).flatMap((f) => [...MAIN[f].matchAll(/href="contact\.html\?subject=([a-z0-9-]+)"/g)].map((m) => m[1])));
  ["ba5", "cp1", "cp2", "accompagnement"].forEach((s) => assert.ok(subjects.has(s), "lien vers ?subject=" + s));
  subjects.forEach((s) => assert.ok(new RegExp('["\']?' + s + '["\']?\\s*:').test(contact) || contact.includes('value="' + s + '"'), "sujet inconnu du formulaire : " + s));
});
