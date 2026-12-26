"use strict";
/* Redirections des anciennes adresses du site WordPress (même domaine jusqu'au 22/10/2026) — docs/redirects.md.
   GitHub Pages n'envoie pas de 301 : chaque ancienne adresse a une page dossier/index.html avec un renvoi immédiat (meta
   refresh 0 s + canonical + location.replace) ; la page 404 contient la même table, en secours. */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const STUBS = fs.readdirSync(ROOT).filter((d) => fs.existsSync(path.join(ROOT, d, "index.html")) && !/^(docs|tests|content|assets)$/.test(d));
const MAP = JSON.parse(read("404.html").match(/<script>\(function\(\)\{var m=(\{[^}]*\});/)[1]);

test("chaque page de redirection : même cible partout (canonical absolu, meta refresh 0 s, location.replace), cible existante", () => {
  assert.ok(STUBS.length >= 23, "pages de redirection : " + STUBS.join(", "));
  STUBS.forEach((d) => {
    const html = read(d + "/index.html");
    const canon = (html.match(/<link rel="canonical" href="https:\/\/wisysafety\.be\/([a-z0-9-]+\.html|)">/) || [])[1];   // vide = accueil
    assert.ok(canon != null, d + " : canonical absolu sur le domaine officiel");
    assert.ok(fs.existsSync(path.join(ROOT, canon || "index.html")), d + " → " + canon + " existe");
    assert.match(html, new RegExp('<meta http-equiv="refresh" content="0; url=/' + canon.replace(/\./g, "\\.") + '">'), d + " : renvoi immédiat");
    assert.match(html, new RegExp('location\\.replace\\("/' + canon.replace(/\./g, "\\.") + '"'), d + " : même cible en JavaScript");
    assert.doesNotMatch(html, /noindex/, d + " : pas de noindex (la redirection doit transmettre le référencement)");
    /* Même nom qu'une page actuelle (/formations/ et formations.html) : le renvoi ne peut mener qu'à cette page. */
    if (fs.existsSync(path.join(ROOT, d + ".html"))) assert.equal(canon, d + ".html", d + " : renvoi vers la page du même nom");
    assert.equal(MAP["/" + d], "/" + canon, d + " : même cible dans la table de la page 404");
  });
});

test("page 404 : table de secours complète, cibles existantes, chaque ancienne adresse a aussi sa page de redirection", () => {
  Object.keys(MAP).forEach((k) => {
    assert.match(k, /^\/[a-z0-9-]+$/, "clé normalisée (minuscules, sans barre finale) : " + k);
    assert.ok(fs.existsSync(path.join(ROOT, MAP[k].slice(1))), k + " → " + MAP[k]);
  });
  assert.deepEqual(Object.keys(MAP).map((k) => k.slice(1)).sort(), STUBS.slice().sort(), "Google ne lit pas la table de la 404 : il lui faut la page");
  assert.doesNotMatch(read("404.html"), /certificat\//, "les anciennes fiches personnelles /certificat/… ne sont JAMAIS redirigées");
  assert.ok(!MAP["/wisy-expertise"], "/wisy-expertise/ : aucune page équivalente");
});

test("docs/redirects.md documente chaque ancienne adresse", () => {
  const doc = read("docs/redirects.md");
  Object.keys(MAP).forEach((k) => assert.ok(doc.includes("`" + k + "/`"), "docs/redirects.md : " + k + "/"));
});
