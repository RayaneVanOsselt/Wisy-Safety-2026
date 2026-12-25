"use strict";
/* Fiches d'information lues en ligne (docs/README-FICHES.md) : une fiche par page, trois langues au même contenu,
   fichiers générés à jour, aucun téléchargement possible depuis le site, contenu chargé seulement à l'ouverture. */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const Fiches = require("../scripts/build-fiches.js");

const ROOT = path.join(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const DOC = Object.fromEntries(Fiches.LANGS.map((l) => [l, JSON.parse(read("content/fiches/" + l + ".json"))]));
const LANGS = ["fr", "en", "nl", "af", "ar", "bg", "de", "ro", "it", "sl"];
const I18N = (() => { const ctx = { window: {} }; vm.runInNewContext(read("js/i18n-data-fiches.js"), ctx); return ctx.window.I18N; })();
const bloc = (html, a, b) => html.slice(html.indexOf("<!-- " + a), html.indexOf("<!-- " + b));

/* Toutes les phrases d'un document, avec leur chemin : « fiches.vca-base.faits.0.1 » → texte. */
function phrases(x, chemin = "", out = {}) {
  if (typeof x === "string") out[chemin] = x;
  else Object.keys(x).forEach((k) => phrases(x[k], chemin ? chemin + "." + k : k, out));
  return out;
}
const nombres = (s) => (s.replace(/(\d) (?=\d{3}\b)/g, "$1").replace(/,(?=\d)/g, ".").match(/\d+(?:\.\d+)?/g) || []).sort().join(" ");

test("11 fiches, une par page ; français, néerlandais et anglais ont les mêmes champs et les mêmes chiffres", () => {
  const ids = Fiches.FICHES.map((f) => f.id);
  assert.equal(ids.length, 11);
  assert.equal(new Set(Fiches.FICHES.map((f) => f.page)).size, 11);
  const fr = phrases(DOC.fr);
  Fiches.LANGS.forEach((l) => {
    assert.deepEqual(Object.keys(DOC[l].fiches), ids, l);
    const tr = phrases(DOC[l]);
    assert.deepEqual(Object.keys(tr), Object.keys(fr), l + " : mêmes champs que le français");
    Object.keys(fr).filter((k) => k !== "commun.horaires").forEach((k) => assert.equal(nombres(tr[k]), nombres(fr[k]), l + " " + k + " : « " + tr[k] + " »"));
  });
});

test("nl et en : aucune phrase restée en français", () => {
  const fr = phrases(DOC.fr);
  ["nl", "en"].forEach((l) => {
    const tr = phrases(DOC[l]);
    const oubli = Object.keys(fr).filter((k) => fr[k].split(" ").length > 4 && fr[k] === tr[k]);
    assert.deepEqual(oubli, [], l);
  });
});

test("textes : ni titre ni agrément promis, ni prix, ni formule interdite", () => {
  Fiches.LANGS.forEach((l) => {
    const tout = Object.values(phrases(DOC[l])).join("\n");
    [/€|\bTVAC?\b/, /brevet BEPS/i, /en dehors des heures/i, /Wisy[^.\n]*\bagréé/i].forEach((re) => assert.doesNotMatch(tout, re, l + " : " + re));
  });
});

test("fichiers générés à jour : js/fiches/*.js = content/fiches/ (sinon : node scripts/build-seo.js)", () => {
  const attendu = Fiches.scripts();
  assert.deepEqual(fs.readdirSync(path.join(ROOT, "js/fiches")).sort().map((f) => "js/fiches/" + f), Object.keys(attendu).sort());
  Object.entries(attendu).forEach(([f, s]) => assert.equal(read(f) === s, true, f + " n'est pas à jour"));
});

test("chaque page porte sa fiche, et une seule ; le catalogue les propose toutes", () => {
  Fiches.FICHES.forEach((f) => {
    const html = read(f.page), b = bloc(html, "fiche:start", "fiche:end");
    assert.equal(html.split("<!-- fiche:start").length, 2, f.page);
    assert.deepEqual([...b.matchAll(/data-fiche-open="([^"]+)"/g)].map((m) => m[1]).filter((v, i, a) => a.indexOf(v) === i), [f.id], f.page);
    ["css/fiches.css", "js/i18n-data-fiches.js", "js/fiches.js"].forEach((u) => assert.ok(html.includes(u), f.page + " charge " + u));
  });
  const liste = bloc(read("formations.html"), "fiches:start", "fiches:end");
  assert.deepEqual([...liste.matchAll(/data-fiche-open="([^"]+)"/g)].map((m) => m[1]).sort(), Fiches.FICHES.map((f) => f.id).sort());
});

test("lecture seulement : aucun PDF, aucun lien de téléchargement, aucune fiche chargée d'avance", () => {
  const pages = fs.readdirSync(ROOT).filter((f) => f.endsWith(".html"));
  pages.forEach((f) => {
    const html = read(f);
    assert.doesNotMatch(html, /(?:href|src)="(?!https?:)[^"]*\.pdf/i, f + " : lien vers un PDF du site (les sources officielles externes restent permises)");
    assert.doesNotMatch(html, /src="js\/fiches\//, f + " : la fiche ne se charge qu'à l'ouverture");
    ["fiche:start|fiche:end", "fiches:start|fiches:end"].forEach((p) => { const [a, b] = p.split("|"); if (html.includes("<!-- " + a)) assert.doesNotMatch(bloc(html, a, b), /<[^>]*\sdownload\b/, f); });   // l'attribut, pas le mot anglais « no download »
  });
  Object.entries(Fiches.scripts()).forEach(([f, s]) => assert.doesNotMatch(s, /\.pdf|\sdownload\b/i, f));
  const pdf = fs.readdirSync(path.join(ROOT, "assets"), { recursive: true }).filter((f) => /\.pdf$/i.test(f));
  assert.deepEqual(pdf, [], "aucun PDF dans assets/");
});

test("protections : clic droit, copie, glisser, Ctrl/Cmd + S, P, C, A, impression", () => {
  const js = read("js/fiches.js"), css = read("css/fiches.css");
  ["contextmenu", "copy", "cut", "dragstart"].forEach((e) => assert.ok(js.includes('"' + e + '"'), e));
  assert.match(js, /\^\[spca\]\$/);
  assert.match(css, /user-select:\s*none/);
  assert.match(css, /@media print/);
});

test("interface : 10 langues, mêmes clés, aucune valeur vide", () => {
  const cles = Object.keys(I18N.fr).sort();
  LANGS.forEach((l) => {
    assert.deepEqual(Object.keys(I18N[l]).sort(), cles, l);
    cles.forEach((k) => assert.ok(I18N[l][k].trim(), l + " " + k));
  });
});

test("poids : une fiche reste sous 120 Ko, un aperçu sous 30 Ko", () => {
  Object.keys(Fiches.scripts()).forEach((f) => assert.ok(fs.statSync(path.join(ROOT, f)).size < 120 * 1024, f));
  fs.readdirSync(path.join(ROOT, "assets/images/fiches")).forEach((f) => assert.ok(fs.statSync(path.join(ROOT, "assets/images/fiches", f)).size < 30 * 1024, f));
});
