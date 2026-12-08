/* =========================================================================
   WISY SAFETY — Paiement par VIREMENT (VCA Base, décision de Wisy Safety du 08/12/2026)
   -------------------------------------------------------------------------
   Après l'inscription, la feuille Google (google-sheets/reservations.gs) renvoie le montant, la COMMUNICATION
   STRUCTURÉE belge (+++123/4567/89012+++) et la date limite ; ce module affiche la carte « Dernière étape : le
   virement » : bénéficiaire, IBAN, montant, communication (boutons « Copier ») et un QR code de virement au format
   européen EPC (« QR code SEPA ») que les applications bancaires savent lire : tout est rempli d'un coup.

   La place N'EST PAS réservée tant que Wisy Safety n'a pas validé le paiement (menu de la feuille « 💶 Paiement reçu ») :
   la carte le dit clairement.

   Aucune donnée n'est envoyée nulle part : le QR code est dessiné ICI, dans le navigateur (aucun service externe).
   Module « dual-mode » (navigateur : window.WisyTransfer ; Node : require) — testé par tests/transfer.test.js. Le QR code
   a aussi été relu par un vrai lecteur (CoreImage de macOS, 08/12/2026) : versions 1 à 13, accents et émojis compris.
   ========================================================================= */
(function (root) {
  "use strict";

  /* ------------------------------------------------------------------ IBAN et communication structurée */

  function compactIban(v) { return String(v || "").replace(/\s+/g, "").toUpperCase(); }
  function formatIban(v) { return compactIban(v).replace(/(.{4})/g, "$1 ").trim(); }
  /** IBAN valide (clé ISO 13616 modulo 97) ? */
  function isIban(v) {
    var s = compactIban(v);
    if (!/^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/.test(s)) return false;
    var r = (s.slice(4) + s.slice(0, 4)).replace(/[A-Z]/g, function (c) { return String(c.charCodeAt(0) - 55); }), m = 0;
    for (var i = 0; i < r.length; i++) m = (m * 10 + Number(r.charAt(i))) % 97;
    return m === 1;
  }
  /** Communication structurée belge valide ? (+++123/4567/89012+++ : 10 chiffres, puis leur reste modulo 97, 0 → 97) */
  function isOgm(v) {
    var m = /^\+\+\+(\d{3})\/(\d{4})\/(\d{5})\+\+\+$/.exec(String(v || "").trim());
    if (!m) return false;
    var d = m[1] + m[2] + m[3], c = Number(d.slice(0, 10)) % 97;
    return (c === 0 ? 97 : c) === Number(d.slice(10));
  }

  /** Montant en centimes → « 300,00 € » (fr) / « €300.00 » (en)… selon la langue. */
  function money(cents, lang) {
    try {
      return new Intl.NumberFormat(lang || "fr-BE", { style: "currency", currency: "EUR", minimumFractionDigits: 2 }).format(cents / 100);
    } catch (e) { return (cents / 100).toFixed(2).replace(".", ",") + " €"; }
  }

  /** Échéance « 2026-12-11T18:00 » (heure de Bruxelles) → texte lisible dans la langue du visiteur. */
  function deadlineText(iso, lang) {
    var m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(String(iso || ""));
    if (!m) return "";
    var d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]));
    try {
      return new Intl.DateTimeFormat(lang || "fr-BE", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: "UTC" }).format(d);
    } catch (e) { return m[3] + "/" + m[2] + "/" + m[1] + " " + m[4] + ":" + m[5]; }
  }

  /**
   * Texte du QR code de virement européen (EPC069-12, version 002 : BIC facultatif ; jeu de caractères UTF-8 ; SCT).
   * La communication structurée va dans le champ « communication » (texte) : c'est ce que reprend l'application bancaire.
   */
  function epcPayload(o) {
    var name = String(o.beneficiary || "").slice(0, 70);
    var amount = o.amountCents > 0 ? "EUR" + (o.amountCents / 100).toFixed(2) : "";
    return ["BCD", "002", "1", "SCT", "", name, compactIban(o.iban), amount, "", "", String(o.text || "").slice(0, 140)].join("\n");
  }

  /* ------------------------------------------------------------------ QR code (mode octet, correction M, versions 1 à 13)
     Algorithme de la norme ISO/IEC 18004 (même structure que la bibliothèque de référence de Nayuki, réécrite ici pour
     n'avoir aucune dépendance). La recommandation EPC impose le niveau de correction M et la version 13 au plus. */
  var ECC_M = [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22];   // codes de correction par bloc
  var BLOCKS_M = [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9];             // nombre de blocs

  function rawModules(ver) {
    var r = (16 * ver + 128) * ver + 64;
    if (ver >= 2) { var n = Math.floor(ver / 7) + 2; r -= (25 * n - 10) * n - 55; if (ver >= 7) r -= 36; }
    return r;
  }
  function dataCodewords(ver) { return Math.floor(rawModules(ver) / 8) - ECC_M[ver] * BLOCKS_M[ver]; }
  function gfMul(x, y) {
    var z = 0;
    for (var i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11D); z ^= ((y >>> i) & 1) * x; }
    return z & 0xFF;
  }
  function rsDivisor(degree) {
    var res = [], root = 1, i, j;
    for (i = 0; i < degree - 1; i++) res.push(0);
    res.push(1);
    for (i = 0; i < degree; i++) {
      for (j = 0; j < res.length; j++) { res[j] = gfMul(res[j], root); if (j + 1 < res.length) res[j] ^= res[j + 1]; }
      root = gfMul(root, 0x02);
    }
    return res;
  }
  function rsRemainder(data, div) {
    var res = div.map(function () { return 0; });
    data.forEach(function (b) {
      var f = b ^ res.shift();
      res.push(0);
      div.forEach(function (c, i) { res[i] ^= gfMul(c, f); });
    });
    return res;
  }
  function utf8(text) {
    var s = unescape(encodeURIComponent(String(text))), out = [];
    for (var i = 0; i < s.length; i++) out.push(s.charCodeAt(i));
    return out;
  }
  function bit(x, i) { return ((x >>> i) & 1) !== 0; }

  /** Matrice du QR code : tableau de lignes de booléens (true = module foncé), SANS la marge. */
  function qrMatrix(text) {
    var bytes = utf8(text), ver, cap;
    for (ver = 1; ver <= 13; ver++) {
      cap = dataCodewords(ver) * 8;
      if (4 + (ver <= 9 ? 8 : 16) + bytes.length * 8 <= cap) break;
    }
    if (ver > 13) throw new Error("QR : texte trop long");
    /* Flux de bits : mode octet (0100), longueur, données, terminateur, octets de remplissage. */
    var bits = [];
    var push = function (val, len) { for (var i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
    push(4, 4); push(bytes.length, ver <= 9 ? 8 : 16);
    bytes.forEach(function (b) { push(b, 8); });
    push(0, Math.min(4, cap - bits.length));
    push(0, (8 - bits.length % 8) % 8);
    for (var pad = 0xEC; bits.length < cap; pad ^= 0xEC ^ 0x11) push(pad, 8);
    var data = [];
    for (var k = 0; k < bits.length; k += 8) { var v = 0; for (var q = 0; q < 8; q++) v = (v << 1) | bits[k + q]; data.push(v); }

    /* Blocs + correction d'erreurs, puis entrelacement. */
    var nb = BLOCKS_M[ver], ecl = ECC_M[ver], raw = Math.floor(rawModules(ver) / 8);
    var nShort = nb - raw % nb, shortLen = Math.floor(raw / nb), div = rsDivisor(ecl), blocks = [], at = 0;
    for (var b = 0; b < nb; b++) {
      var dat = data.slice(at, at + shortLen - ecl + (b < nShort ? 0 : 1));
      at += dat.length;
      var ecc = rsRemainder(dat, div);
      if (b < nShort) dat.push(0);
      blocks.push(dat.concat(ecc));
    }
    var words = [];
    for (var i = 0; i < blocks[0].length; i++) {
      for (var j = 0; j < blocks.length; j++) if (i !== shortLen - ecl || j >= nShort) words.push(blocks[j][i]);
    }

    /* Motifs fixes. */
    var size = ver * 4 + 17, mod = [], fn = [];
    for (var y = 0; y < size; y++) { mod.push([]); fn.push([]); for (var x = 0; x < size; x++) { mod[y].push(false); fn[y].push(false); } }
    var set = function (x, y, dark) { mod[y][x] = dark; fn[y][x] = true; };
    for (i = 0; i < size; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
    [[3, 3], [size - 4, 3], [3, size - 4]].forEach(function (c) {
      for (var dy = -4; dy <= 4; dy++) for (var dx = -4; dx <= 4; dx++) {
        var d = Math.max(Math.abs(dx), Math.abs(dy)), xx = c[0] + dx, yy = c[1] + dy;
        if (xx >= 0 && xx < size && yy >= 0 && yy < size) set(xx, yy, d !== 2 && d !== 4);
      }
    });
    if (ver > 1) {
      var na = Math.floor(ver / 7) + 2, step = Math.floor((ver * 8 + na * 3 + 5) / (na * 4 - 4)) * 2, pos = [6];
      for (var p = size - 7; pos.length < na; p -= step) pos.splice(1, 0, p);
      for (i = 0; i < na; i++) for (j = 0; j < na; j++) {
        if ((i === 0 && j === 0) || (i === 0 && j === na - 1) || (i === na - 1 && j === 0)) continue;
        for (var ay = -2; ay <= 2; ay++) for (var ax = -2; ax <= 2; ax++) set(pos[i] + ax, pos[j] + ay, Math.max(Math.abs(ax), Math.abs(ay)) !== 1);
      }
    }
    var drawFormat = function (mask) {
      var dataF = mask, rem = dataF;   // niveau M = 00
      for (var r = 0; r < 10; r++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
      var f = ((dataF << 10) | rem) ^ 0x5412, n;
      for (n = 0; n <= 5; n++) set(8, n, bit(f, n));
      set(8, 7, bit(f, 6)); set(8, 8, bit(f, 7)); set(7, 8, bit(f, 8));
      for (n = 9; n < 15; n++) set(14 - n, 8, bit(f, n));
      for (n = 0; n < 8; n++) set(size - 1 - n, 8, bit(f, n));
      for (n = 8; n < 15; n++) set(8, size - 15 + n, bit(f, n));
      set(8, size - 8, true);
    };
    drawFormat(0);
    if (ver >= 7) {
      var rv = ver;
      for (i = 0; i < 12; i++) rv = (rv << 1) ^ ((rv >>> 11) * 0x1F25);
      var vb = (ver << 12) | rv;
      for (i = 0; i < 18; i++) { var a = size - 11 + i % 3, bb = Math.floor(i / 3); set(a, bb, bit(vb, i)); set(bb, a, bit(vb, i)); }
    }

    /* Placement en zigzag des codes. */
    var n2 = 0;
    for (var right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (var vert = 0; vert < size; vert++) for (var c2 = 0; c2 < 2; c2++) {
        var xx2 = right - c2, up = ((right + 1) & 2) === 0, yy2 = up ? size - 1 - vert : vert;
        if (!fn[yy2][xx2] && n2 < words.length * 8) { mod[yy2][xx2] = bit(words[n2 >>> 3], 7 - (n2 & 7)); n2++; }
      }
    }

    /* Masque : les 8 sont essayés, le moins pénalisé est gardé (lisibilité). */
    var masks = [
      function (x, y) { return (x + y) % 2 === 0; }, function (x, y) { return y % 2 === 0; },
      function (x) { return x % 3 === 0; }, function (x, y) { return (x + y) % 3 === 0; },
      function (x, y) { return (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0; }, function (x, y) { return x * y % 2 + x * y % 3 === 0; },
      function (x, y) { return (x * y % 2 + x * y % 3) % 2 === 0; }, function (x, y) { return ((x + y) % 2 + x * y % 3) % 2 === 0; }
    ];
    var applyMask = function (m) {
      for (var yy = 0; yy < size; yy++) for (var xx = 0; xx < size; xx++) if (!fn[yy][xx] && masks[m](xx, yy)) mod[yy][xx] = !mod[yy][xx];
    };
    var best = 0, bestScore = Infinity;
    for (var m = 0; m < 8; m++) {
      applyMask(m); drawFormat(m);
      var sc = penalty(mod, size);
      if (sc < bestScore) { bestScore = sc; best = m; }
      applyMask(m);
    }
    applyMask(best); drawFormat(best);
    return mod;
  }

  /* Pénalités de la norme (règles 1 à 4) : séries, blocs 2×2, motifs de repérage, équilibre clair/foncé. */
  function penalty(mod, size) {
    var score = 0, dark = 0, x, y, run, i;
    var line = function (get) {
      var s = 0;
      run = 1;
      for (i = 1; i <= size; i++) {
        if (i < size && get(i) === get(i - 1)) { run++; continue; }
        if (run >= 5) s += 3 + run - 5;
        run = 1;
      }
      for (i = 0; i + 11 <= size; i++) {
        var w = "";
        for (var k = 0; k < 11; k++) w += get(i + k) ? "1" : "0";
        if (w === "10111010000" || w === "00001011101") s += 40;
      }
      return s;
    };
    for (y = 0; y < size; y++) score += line(function (k) { return mod[y][k]; });
    for (x = 0; x < size; x++) score += line(function (k) { return mod[k][x]; });
    for (y = 0; y < size - 1; y++) for (x = 0; x < size - 1; x++) {
      var c = mod[y][x];
      if (c === mod[y][x + 1] && c === mod[y + 1][x] && c === mod[y + 1][x + 1]) score += 3;
    }
    for (y = 0; y < size; y++) for (x = 0; x < size; x++) if (mod[y][x]) dark++;
    var total = size * size;
    score += (Math.ceil(Math.abs(dark * 20 - total * 10) / total) - 1) * 10;
    return score;
  }

  /** QR code en SVG (marge de 4 modules, net à toute taille). */
  function qrSvg(text, label) {
    var mod = qrMatrix(text), size = mod.length, d = "";
    for (var y = 0; y < size; y++) for (var x = 0; x < size; x++) if (mod[y][x]) d += "M" + (x + 4) + " " + (y + 4) + "h1v1h-1z";
    var w = size + 8;
    return '<svg class="wtr-qr__svg" viewBox="0 0 ' + w + " " + w + '" role="img" aria-label="' + esc(label || "QR code") + '" shape-rendering="crispEdges">' +
      '<rect width="' + w + '" height="' + w + '" fill="#fff"/><path fill="#0B1F1B" d="' + d + '"/></svg>';
  }

  /* ------------------------------------------------------------------ carte « Dernière étape : le virement » */

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; });
  }

  /** Virement renvoyé par la feuille → valeurs sûres, ou null. Bénéficiaire et IBAN : ceux du registre du site. */
  function normalize(p, bank) {
    if (!p || typeof p !== "object" || !bank) return null;
    var amount = Number(p.amountCents);
    if (!(amount >= 1 && amount <= 10000000) || Math.floor(amount) !== amount) return null;
    if (!isOgm(p.communication) || !isIban(bank.iban)) return null;
    return {
      amountCents: amount, communication: String(p.communication).trim(),
      deadline: /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(String(p.deadline || "")) ? String(p.deadline) : null,
      beneficiary: String(bank.beneficiary || ""), iban: formatIban(bank.iban)
    };
  }

  /**
   * HTML de la carte. `t(key, fallback)` = traductions du site ; chaque libellé porte aussi `data-i18n` (retraduit si la
   * langue change). `lang` sert aux formats de montant et de date.
   */
  function cardHtml(pay, t, lang) {
    var tt = function (k, fb) { return '<span data-i18n="' + k + '">' + esc(t(k, fb)) + "</span>"; };
    var amount = money(pay.amountCents, lang);
    /* chaque bouton « Copier » est décrit par son libellé (Bénéficiaire, IBAN…) : 4 boutons distincts au lecteur d'écran */
    var copy = function (value, what) {
      return '<button type="button" class="wtr-copy" data-wtr-copy="' + esc(value) + '" data-wtr-what="' + esc(what) + '" aria-describedby="' + idOf(what) + '">' +
        '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg>' +
        tt("tr.copy", "Copier") + "</button>";
    };
    var idOf = function (k) { return "wtr-" + String(k).replace(/[^a-z0-9]+/gi, "-"); };
    var row = function (k, fb, value, copyValue, cls) {
      return '<div class="wtr-row' + (cls ? " " + cls : "") + '"><dt id="' + idOf(k) + '">' + tt(k, fb) + '</dt><dd><span class="wtr-v">' + esc(value) + "</span>" +
        (copyValue ? copy(copyValue, k) : "") + "</dd></div>";
    };
    var qrText = epcPayload({ beneficiary: pay.beneficiary, iban: pay.iban, amountCents: pay.amountCents, text: pay.communication });
    var dl = pay.deadline ? deadlineText(pay.deadline, lang) : "";
    return '<section class="wtr" aria-labelledby="wtr-title">' +
      '<header class="wtr__head"><p class="wtr__eyebrow">' + tt("tr.eyebrow", "Dernière étape") + "</p>" +
        '<h3 class="wtr__title" id="wtr-title">' + tt("tr.title", "Faites votre virement") + "</h3>" +
        '<p class="wtr__amount">' + esc(amount) + "</p>" +
        (dl ? '<p class="wtr__deadline"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>' +
          tt("tr.before", "À payer avant le") + " <b>" + esc(dl) + "</b></p>" : "") +
      "</header>" +
      '<div class="wtr__body">' +
        '<dl class="wtr__fields">' +
          row("tr.k_benef", "Bénéficiaire", pay.beneficiary, pay.beneficiary) +
          row("tr.k_iban", "IBAN", pay.iban, pay.iban.replace(/\s+/g, ""), "wtr-row--mono") +
          row("tr.k_amount", "Montant", amount, (pay.amountCents / 100).toFixed(2).replace(".", ","), "wtr-row--mono") +
          row("tr.k_comm", "Communication structurée", pay.communication, pay.communication, "wtr-row--mono wtr-row--key") +
        "</dl>" +
        '<figure class="wtr-qr"><div class="wtr-qr__frame">' + qrSvg(qrText, t("tr.qr_alt", "QR code de virement")) + "</div>" +
          "<figcaption>" + tt("tr.qr", "Scannez avec l'app de votre banque : bénéficiaire, IBAN, montant et communication sont remplis pour vous.") + "</figcaption></figure>" +
      "</div>" +
      '<p class="wtr__warn"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l9 16H3z"/><path d="M12 10v4M12 17h.01"/></svg>' +
        tt("tr.comm_warn", "Indiquez exactement cette communication structurée : c'est elle qui relie votre virement à votre inscription.") + "</p>" +
      '<ol class="wtr__steps">' +
        "<li>" + tt("tr.step1", "Votre place n'est pas encore bloquée : elle est réservée à la réception de votre paiement, dans l'ordre des paiements reçus.") + "</li>" +
        "<li>" + tt("tr.step2", "Dès que votre virement est reçu, vous recevez un e-mail de confirmation.") + "</li>" +
        "<li>" + tt("tr.step3", "Si la session est complète avant votre paiement, nous vous prévenons par e-mail : ne payez pas, choisissez une autre date.") + "</li>" +
      "</ol>" +
      '<p class="wtr__mail">' + tt("tr.mail", "Ces informations vous ont aussi été envoyées par e-mail.") + "</p>" +
    "</section>";
  }

  /** Boutons « Copier » d'une carte (presse-papiers ; à défaut, le texte est sélectionné). */
  function wireCopy(host, t, announce) {
    if (!host) return;
    host.addEventListener("click", function (e) {
      var btn = e.target && e.target.closest ? e.target.closest("[data-wtr-copy]") : null;
      if (!btn) return;
      var value = btn.getAttribute("data-wtr-copy");
      var done = function () {
        btn.classList.add("is-copied");
        var lbl = btn.querySelector("[data-i18n]");
        if (lbl) { lbl.setAttribute("data-i18n", "tr.copied"); lbl.textContent = t("tr.copied", "Copié"); }
        if (announce) announce(t("tr.copied", "Copié") + " : " + value);
        setTimeout(function () {
          btn.classList.remove("is-copied");
          if (lbl) { lbl.setAttribute("data-i18n", "tr.copy"); lbl.textContent = t("tr.copy", "Copier"); }
        }, 2200);
      };
      var fallback = function () {
        var v = btn.parentNode && btn.parentNode.querySelector(".wtr-v");
        if (v && root.getSelection && root.document) {
          var r = root.document.createRange(); r.selectNodeContents(v);
          var sel = root.getSelection(); sel.removeAllRanges(); sel.addRange(r);
          /* ancienne méthode de copie (navigateurs sans accès au presse-papiers) ; sinon le texte reste SÉLECTIONNÉ */
          try { if (root.document.execCommand && root.document.execCommand("copy")) { sel.removeAllRanges(); done(); } } catch (e) { /* sélection seule */ }
        }
      };
      try {
        if (root.navigator && root.navigator.clipboard && root.navigator.clipboard.writeText) root.navigator.clipboard.writeText(value).then(done, fallback);
        else fallback();
      } catch (err) { fallback(); }
    });
  }

  var api = {
    compactIban: compactIban, formatIban: formatIban, isIban: isIban, isOgm: isOgm, money: money, deadlineText: deadlineText,
    epcPayload: epcPayload, qrMatrix: qrMatrix, qrSvg: qrSvg, normalize: normalize, cardHtml: cardHtml, wireCopy: wireCopy
  };
  root.WisyTransfer = api;
  if (typeof module === "object" && module.exports) module.exports = api;
})(typeof self !== "undefined" ? self : this);
