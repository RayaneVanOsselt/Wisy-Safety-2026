"use strict";
/* Menu du site (ordinateur + mobile) : une seule source, scripts/build-menu.js, écrite dans chaque page.
   Vérifie que les pages sont à jour, que chaque lien mène quelque part et que le menu reste utilisable au clavier. */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const Menu = require("../scripts/build-menu.js");
const Trainings = require("../js/trainings-data.js");

const ROOT = path.join(__dirname, "..");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");
const PAGES = fs.readdirSync(ROOT).filter((f) => f.endsWith(".html") && read(f).includes('class="site-header"'));
const between = (html, [a, b]) => html.slice(html.indexOf(a) + a.length, html.indexOf(b));
const LANGS = ["fr", "en", "nl", "af", "ar", "bg", "de", "ro", "it", "sl"];
const I18N = (() => {
  const ctx = { window: { I18N: {} } };
  vm.createContext(ctx);
  vm.runInContext(read("js/i18n-data-common.js"), ctx);
  return ctx.window.I18N;
})();

test("chaque page à en-tête porte les deux menus, leur style et leur script, une seule fois", () => {
  assert.ok(PAGES.length >= 26, PAGES.length + " pages");
  PAGES.forEach((f) => {
    const html = read(f), count = (s) => html.split(s).length - 1;
    [...Menu.NAV, ...Menu.PANEL, 'href="css/site-menu.css"', 'src="js/site-menu.js"', 'id="nm-trainings"', 'id="nm-companies"', 'id="m-panel"']
      .forEach((s) => assert.equal(count(s), 1, f + " : " + s));
    assert.ok(html.indexOf("css/site-menu.css") > html.indexOf("css/site-header.css"), f + " : site-menu.css après site-header.css");
    assert.doesNotMatch(html, /has-dropdown|class="dropdown/, f + " : ancien menu déroulant");
  });
});

test("menu des pages françaises = rendu de scripts/build-menu.js (sinon : node scripts/build-seo.js)", () => {
  PAGES.filter((f) => /<html lang="fr"/.test(read(f))).forEach((f) => {
    /* le montant est posé ensuite par scripts/build-prices.js */
    /* …et les liens du sélecteur de langue par scripts/lang-pages.js (page qui a une version linguistique) */
    const strip = (h) => h.replace(/(data-price-of="[^"]+">)[^<]*/g, "$1").replace(/href="[^"]*"( data-lang-option=)/g, 'href=""$1');
    assert.equal(strip(Menu.inject(f, read(f), (k) => I18N.fr[k])), strip(read(f)), f);
  });
});

test("toutes les formations en ligne sont dans le menu, et chaque lien du menu mène à une page et une ancre qui existent", () => {
  const html = read("index.html"), nav = between(html, Menu.NAV), panel = between(html, Menu.PANEL);
  Trainings.all().filter((t) => t.url).forEach((t) => {
    assert.ok(nav.includes('href="' + t.url + '"'), "menu ordinateur : " + t.url);
    assert.ok(panel.includes('href="' + t.url + '"'), "menu mobile : " + t.url);
  });
  const links = [...(nav + panel).matchAll(/href="([^"]+)"/g)].map((m) => m[1]).filter((h) => !/^(tel:|mailto:|\?|#)/.test(h));
  assert.ok(links.length > 30);
  links.forEach((h) => {
    const [, file, hash] = h.match(/^([^?#]+)(?:\?[^#]*)?(?:#(.+))?$/);
    assert.ok(fs.existsSync(path.join(ROOT, file)), h);
    if (hash) assert.ok(read(file).includes('id="' + hash + '"'), "ancre : " + h);
  });
});

test("menu : chaque texte existe dans les 10 langues ; le prix vient du registre", () => {
  const html = read("index.html"), nav = between(html, Menu.NAV), panel = between(html, Menu.PANEL);
  const keys = new Set([...(nav + panel).matchAll(/data-i18n="([^"]+)"/g)].map((m) => m[1]));
  assert.ok(keys.size > 35);
  LANGS.forEach((L) => keys.forEach((k) => assert.ok(I18N[L][k], L + " · " + k)));
  const price = Trainings.formatAmount(Trainings.get("vca-base").price);
  PAGES.filter((f) => /<html lang="fr"/.test(read(f))).forEach((f) => assert.ok(between(read(f), Menu.NAV).includes('data-price-of="vca-base">' + price + " TVAC<"), f + " : " + price));
});

test("accessibilité : vrais boutons reliés à leur panneau, page en cours annoncée, repli sans JavaScript, mouvement réduit", () => {
  const nav = between(read("formation-nacelles-elevatrices.html"), Menu.NAV);
  ["trainings", "companies"].forEach((id) => assert.match(nav, new RegExp('<button class="nav-link" type="button" aria-expanded="false" aria-controls="nm-' + id + '"')));
  assert.match(nav, /aria-controls="nm-trainings" aria-current="true"/, "rubrique active");
  assert.equal((nav.match(/aria-current="page"/g) || []).length, 1, "une seule page en cours");
  const css = read("css/site-menu.css"), js = read("js/site-menu.js");
  assert.match(css, /html:not\(\.js\) \.has-mega:is\(:hover, :focus-within\) > \.nm/, "sans JavaScript : survol et clavier");
  assert.match(css, /prefers-reduced-motion/);
  ['"Escape"', '"ArrowDown"', '"focusout"', "aria-expanded"].forEach((s) => assert.ok(js.includes(s), s));
});
