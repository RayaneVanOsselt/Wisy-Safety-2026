/* =========================================================================
   WISY SAFETY — Moteur du parcours d'inscription
   -------------------------------------------------------------------------
   • État central (registration) + persistance localStorage VERSIONNÉE
   • Calculs en CENTIMES (entiers) ; affichage via Intl.NumberFormat
   • Rendu des « composants » : catalogue, modules, sélecteur de quantité,
     récapitulatif, barre mobile, participants, facturation, paiement
   • Abstraction PaymentProvider + initializePayment(order) SANS service réel
   • Accessibilité : aria-live, focus, aria-current, reduced-motion
   Dépend de : window.WisyRegistrationData (registration-data.js) et,
   pour les libellés, de window.WisyI18N (i18n.js). Fonctionne en repli si
   l'i18n n'est pas prêt (textes français par défaut).
   Sessions : `inscription.html?formation=<id>&session=<id>` — la session est VÉRIFIÉE auprès de
   window.WisySessions (js/sessions.js, source unique des dates) : jamais une date lue dans l'adresse.
   Le récapitulatif propose aussi les sessions à venir de chaque formation (liste déroulante, places restantes).
   Date OBLIGATOIRE (décision du 07/12/2026 : les inscriptions passent par l'agenda) : une formation qui a au moins une
   session réservable ne peut pas être envoyée sans session choisie ; « Date à convenir » ne reste proposée qu'aux
   formations sans session publiée (VCA ligne hiérarchique, fibre, BEPS, VCA Entreprise…).
   Réservation : si la feuille de réservation est branchée (WISY_CONFIG.RESERVATIONS_API_URL, js/reservations.js),
   l'étape 4 RÉSERVE les places — la feuille les vérifie sous verrou, sa réponse seule fait foi ; sinon, la demande
   part par e-mail (EmailJS) comme avant. Aucun paiement en ligne.
   Événements d'analyse (bus `wisy:analytics`, consentement géré par js/cookie-consent.js) :
   vca_registration_start (arrivée avec la VCA Base) · vca_registration_complete (réservation ou demande bien transmise).
   ========================================================================= */
(function () {
  "use strict";

  var DATA = window.WisyRegistrationData;
  if (!DATA) return; /* garde-fou : données absentes */
  var CONFIG = DATA.CONFIG;

  var prefersReduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ======================================================================
     0. i18n — helper de traduction avec repli français
     ====================================================================== */
  function lang() {
    return (window.WisyI18N && window.WisyI18N.current && window.WisyI18N.current()) || "fr";
  }
  function t(key, fallback) {
    if (window.WisyI18N && window.WisyI18N.get) {
      var v = window.WisyI18N.get(lang(), key);
      if (v != null) return v;
    }
    return fallback != null ? fallback : key;
  }
  /* Champ localisé {fr,en,nl} avec repli fr */
  function loc(field) {
    if (field == null) return "";
    if (typeof field === "string") return field;
    return field[lang()] || field.fr || Object.values(field)[0] || "";
  }

  /* Formatage monétaire — centimes -> devise, selon la langue (les 10 langues du site ; chiffres latins
     partout, y compris en arabe : « ar-MA » suit la convention belge 1.000,50 €).
     narrowSymbol : « € » plutôt que « EUR » (le roumain affiche sinon le code de la devise). */
  var LOCALE_MAP = { fr: "fr-BE", nl: "nl-BE", en: "en-BE", de: "de-BE", af: "af-ZA", ar: "ar-MA", bg: "bg-BG", ro: "ro-RO", it: "it-IT", sl: "sl-SI" };
  function money(cents) {
    var locale = LOCALE_MAP[lang()] || CONFIG.locale;
    var value = (cents || 0) / 100;
    try {
      return new Intl.NumberFormat(locale, { style: "currency", currency: CONFIG.currency, currencyDisplay: "narrowSymbol" }).format(value);
    } catch (e) {
      return value.toFixed(2) + " €";
    }
  }

  /* ======================================================================
     0 bis. Sessions (window.WisySessions — source unique des dates) + analytics
     ====================================================================== */
  var Sessions = window.WisySessions || null;
  var pendingSession = null;      /* { trainingId, sessionId } demandé par l'adresse, à vérifier */
  var sessionNote = null;         /* { kind: "ok" | "gone", sessionId } — message affiché sous l'en-tête */

  /* Événements de conversion : bus du site (js/cookie-consent.js ne les relaie qu'avec le consentement). */
  function track(name, detail) {
    try { document.dispatchEvent(new CustomEvent("wisy:analytics", { detail: Object.assign({ event: name, lang: lang() }, detail || {}) })); } catch (e) { /* silencieux */ }
  }
  var startTracked = false;
  /* Un événement PAR produit : la VCA Base (formation individuelle) et VCA Entreprise (accompagnement) ne se mélangent jamais. */
  var START_EVENT = { "vca-base": "vca_registration_start", "vca-entreprise": "vcae_registration_start" };
  var COMPLETE_EVENT = { "vca-base": "vca_registration_complete", "vca-entreprise": "vcae_registration_complete" };
  function trackStart(trainingId, via) {
    if (!START_EVENT[trainingId] || startTracked) return;
    startTracked = true;
    track(START_EVENT[trainingId], { via: via, session: !!(state.sessions[trainingId] || pendingSession) });
  }

  function findSession(id) {
    var found = null;
    if (Sessions) Sessions.peek().forEach(function (s) { if (s.id === id) found = s; });
    return found;
  }
  function sessionOf(trainingId) { return state.sessions[trainingId] ? findSession(state.sessions[trainingId]) : null; }
  /* Identifiant de la formation sur le SITE (registre js/site-content.js) — celui des sessions et de la feuille. */
  function siteIdOf(regId) {
    var list = window.WisySite && window.WisySite.formations ? window.WisySite.formations() : [];
    if (window.WisySite && window.WisySite.services) list = list.concat(window.WisySite.services());
    for (var i = 0; i < list.length; i++) if (list[i].registrationId === regId) return list[i].id;
    return regId;
  }
  /* Sessions réservables d'une formation du catalogue (ordre chronologique). */
  function sessionsFor(regId) {
    if (!Sessions) return [];
    return Sessions.upcoming(Sessions.peek()).filter(function (s) { return DATA.resolveTrainingId(s.training) === regId && Sessions.isBookable(s); });
  }
  /* Formations du panier qui ONT des sessions réservables mais aucune session choisie : une date y est obligatoire.
     Sans session publiée (liste vide), la demande « date à convenir » reste possible. */
  function missingSessions() {
    return selectedIds().filter(function (id) { return !sessionOf(id) && sessionsFor(id).length > 0; });
  }
  /* Lien vers l'agenda filtré sur la formation (identifiant du SITE, celui des sessions). */
  function agendaHref(regId) { return "agenda.html?formation=" + encodeURIComponent(siteIdOf(regId)) + "#sessions-a-venir"; }
  /* Places restantes CALCULÉES par la feuille pour la session choisie (null = inconnu : pas de limite côté navigateur). */
  function seatsLimit(regId) {
    var s = sessionOf(regId);
    return s && s.live && s.seatsLeft != null ? s.seatsLeft : null;
  }
  /* Formations dont le nombre de participants dépasse les places restantes de la session choisie. */
  function overbooked() {
    return selectedIds().filter(function (id) { var lim = seatsLimit(id); return lim != null && state.trainings[id] > lim; });
  }
  var Booking = window.WisyReservations || null;
  function bookingMode() { return !!(Booking && Booking.isConfigured(window.WISY_CONFIG || {})); }
  /* VIREMENT (VCA Base, décision du 08/12/2026 — registre js/trainings-data.js → bankTransfer) : la formation se paie par
     virement APRÈS l'inscription ; la place n'est réservée qu'au paiement validé par Wisy Safety. */
  function bank() { return window.WisyTrainings && window.WisyTrainings.bankTransfer || null; }
  function isTransfer(regId) { var b = bank(); return !!b && b.trainings.indexOf(siteIdOf(regId)) >= 0; }
  function transferIds() { return selectedIds().filter(isTransfer); }
  function hasOnSiteItems() { return selectedIds().some(function (id) { return !isTransfer(id); }); }
  /* « Jeudi 5 novembre 2026 · 09:00 – 16:30 · Français » (Intl, langue du site) */
  function sessionText(s) {
    var f = Sessions.format(s, lang()), UI = window.WisySessionsUI;
    var parts = [f.dateLong + (f.dayCount > 1 && UI && UI.daysText ? " (" + UI.daysText(f) + ")" : "")];   // cycle : chaque jour
    if (f.time) parts.push(f.time);
    if (f.language) parts.push(f.language);
    if (s.location) parts.push(s.location);
    return parts.join(" · ");
  }
  function renderSessionNote() {
    var box = document.getElementById("reg-session-note");
    if (!box) return;
    var txt = box.querySelector("[data-session-note-text]");
    if (!sessionNote || !txt) { box.hidden = true; return; }
    var s = sessionNote.kind === "ok" ? findSession(sessionNote.sessionId) : null;
    txt.textContent = sessionNote.kind === "ok" && s
      ? t("reg.session_note_ok", "Session sélectionnée : {date}. Elle figure dans votre récapitulatif.").replace("{date}", sessionText(s))
      : missingSessions().length
        ? t("reg.session_note_gone_pick", "La session demandée n'est plus disponible. Choisissez une autre date dans votre récapitulatif.")
        : t("reg.session_note_gone", "La session demandée n'est plus disponible. Vous pouvez poursuivre votre inscription : l'équipe Wisy Safety vous proposera une date.");
    box.hidden = false;
  }
  /* Vérifie la session demandée par l'adresse et les sessions déjà mémorisées : une session inconnue, passée,
     complète ou annulée est retirée (jamais affichée comme réservée). */
  function initSessions() {
    if (!Sessions) return;
    Sessions.load().then(function () {
      var dropped = false;
      if (pendingSession) {
        var s = findSession(pendingSession.sessionId);
        if (s && Sessions.isBookable(s) && DATA.resolveTrainingId(s.training) === pendingSession.trainingId && state.trainings[pendingSession.trainingId]) {
          state.sessions[pendingSession.trainingId] = s.id;
          sessionNote = { kind: "ok", sessionId: s.id };
        } else { sessionNote = { kind: "gone" }; }
        pendingSession = null;
      }
      Object.keys(state.sessions).forEach(function (id) {
        var s2 = findSession(state.sessions[id]);
        if (!s2 || !Sessions.isBookable(s2)) { delete state.sessions[id]; dropped = true; }
      });
      if (dropped && !sessionNote) sessionNote = { kind: "gone" };
      save();
      renderSessionNote();
      renderAll();
      if (Sessions.startLive) Sessions.startLive();
    });
    /* Places relues toutes les 45 s : une session devenue complète ou clôturée est retirée ; seuls le récapitulatif et
       la barre sont redessinés (jamais les formulaires en cours de saisie). */
    document.addEventListener("wisy:sessions", function () {
      if (transmitted) return;   // demande déjà envoyée : le récapitulatif affiché reste celui de l'envoi
      var dropped = false;
      Object.keys(state.sessions).forEach(function (id) {
        var s2 = findSession(state.sessions[id]);
        if (!s2 || !Sessions.isBookable(s2)) { delete state.sessions[id]; dropped = true; }
      });
      if (dropped) { sessionNote = { kind: "gone" }; save(); renderSessionNote(); }
      renderSummary();
      updateBarAndCtas();
      if (state.step === 4) renderFinalSummary();
    });
  }

  /* ======================================================================
     1. Registre d'icônes (SVG linéaire personnalisé)
     ====================================================================== */
  var P = { fill: "none", sw: "1.8" };
  var ICONS = {
    /* formations */
    shield: '<path d="M12 3l7 3v5c0 4.4-3 8-7 10-4-2-7-5.6-7-10V6l7-3z"/>',
    hierarchy: '<circle cx="12" cy="5" r="2"/><circle cx="5" cy="19" r="2"/><circle cx="19" cy="19" r="2"/><path d="M12 7v4M12 11H6.5A1.5 1.5 0 0 0 5 12.5V17M12 11h5.5A1.5 1.5 0 0 1 19 12.5V17"/>',
    hazard: '<path d="M10.3 3.6 2.5 17a2 2 0 0 0 1.7 3h15.6a2 2 0 0 0 1.7-3L13.7 3.6a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 16.5h.01"/>',
    lift: '<path d="M4 21h6v-3H4zM7 18V5l11 3v5"/><path d="M13 13h6"/>',
    fiber: '<path d="M3 12c4-6 14-6 18 0M6.5 12c2.4-3.6 8.6-3.6 11 0"/><circle cx="12" cy="12" r="2.2"/>',
    building: '<rect x="4" y="3" width="16" height="18" rx="1.5"/><path d="M8 7h2M14 7h2M8 11h2M14 11h2M8 15h2M14 15h2M10 21v-3h4v3"/>',
    clipboard: '<rect x="6" y="4" width="12" height="17" rx="2"/><path d="M9 4V3h6v1M9 10h6M9 14h6M9 18h3"/>',
    "shield-check": '<path d="M12 3l7 3v5c0 4.4-3 8-7 10-4-2-7-5.6-7-10V6l7-3z"/><path d="M9 11.5l2 2 4-4"/>',
    trainer: '<circle cx="9" cy="8" r="3"/><path d="M4 20a5 5 0 0 1 10 0"/><path d="M17 4l3 1.5L17 7M17 4v6"/>',
    draft: '<path d="M12 3v18M3 12h18" opacity=".35"/><path d="M6 6l4 4-4 4M18 6l-4 4 4 4"/>',
    signal: '<path d="M4 16a10 10 0 0 1 16 0M7 16a6 6 0 0 1 10 0"/><circle cx="12" cy="16" r="2"/>',
    aid: '<path d="M12 21c-4-2.5-7-6-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 11c0 4-3 7.5-7 10z"/><path d="M12 9.3v4M10 11.3h4"/>',
    bolt: '<path d="M13 2 4.5 13.5H11L10 22l8.5-11.5H12L13 2z"/>',
    /* interface */
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    trash: '<path d="M4 7h16M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M6 7l1 13a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-13M10 11v6M14 11v6"/>',
    check: '<path d="M5 12l4 4 10-10"/>',
    edit: '<path d="M4 20h4L18.5 9.5a2.1 2.1 0 0 0-3-3L5 17v3z"/>',
    "arrow-right": '<path d="M5 12h14M13 6l6 6-6 6"/>',
    "arrow-left": '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    users: '<circle cx="9" cy="8" r="3"/><path d="M3.5 20a5.5 5.5 0 0 1 11 0"/><path d="M16 5.2a3 3 0 0 1 0 5.6M20.5 20a5.5 5.5 0 0 0-4-5.3"/>',
    receipt: '<path d="M5 3v18l2.5-1.5L10 21l2-1.5L14 21l2.5-1.5L19 21V3l-2.5 1.5L14 3l-2 1.5L10 3 7.5 4.5 5 3z"/><path d="M9 8h6M9 12h6"/>',
    lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    card: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18M7 15h4"/>',
    up: '<path d="M6 15l6-6 6 6"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    sparkle: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3z"/>',
    clip2: '<rect x="4" y="5" width="16" height="16" rx="2"/><path d="M9 3h6v4H9zM8 12h8M8 16h5"/>',
    calendar: '<rect x="3" y="4.5" width="18" height="16" rx="2.5"/><path d="M8 2.5v4M16 2.5v4M3 9.5h18"/>'
  };
  function icon(name, cls) {
    var inner = ICONS[name] || ICONS.info;
    return '<svg class="' + (cls || "") + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + P.sw + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + inner + "</svg>";
  }
  function catLabel(catId) {
    var found = null;
    DATA.CATEGORIES.forEach(function (c) { if (c.id === catId) found = c; });
    return found ? t(found.i18n, catId) : catId;
  }

  /* ======================================================================
     2. ÉTAT CENTRAL + persistance
     ====================================================================== */
  function emptyState() {
    return {
      version: CONFIG.schemaVersion,
      step: 1,
      trainings: {},          /* { id: quantity } */
      participants: {},       /* { id: [ {firstName,lastName,email}, … ] } */
      participantsLater: {},  /* { id: bool } */
      customer: { firstName: "", lastName: "", email: "", phone: "" },
      /* Plus d'adresse de facturation (retirée le 27/11/2026 : paiement sur place, le jour de la formation). */
      consent: false,
      sessions: {}            /* { id formation: id session } — la session choisie (lien ?session=…) */
    };
  }
  var SESSION_ID_RE = /^[a-z0-9][a-z0-9-]{2,63}$/;
  var state = emptyState();
  var restored = false;
  var bannerDismissed = false;

  function updateRestoredBanner() {
    var banner = document.getElementById("reg-restored");
    if (banner) banner.hidden = !(restored && !bannerDismissed && state.step === 1);
  }

  /* Une fois la demande transmise (réservation ou e-mail), plus rien n'est écrit dans le navigateur : les données
     personnelles ne doivent pas y revenir (ex. actualisation des places juste après l'envoi). */
  var transmitted = false;
  function save() {
    if (transmitted) return;
    try { localStorage.setItem(CONFIG.storageKey, JSON.stringify(state)); } catch (e) {}
  }
  function load() {
    var raw;
    try { raw = localStorage.getItem(CONFIG.storageKey); } catch (e) { return; }
    if (!raw) return;
    var parsed;
    try { parsed = JSON.parse(raw); } catch (e) { clearStorage(); return; }
    /* Vérification de version : schéma incompatible => on repart proprement */
    if (!parsed || parsed.version !== CONFIG.schemaVersion) { clearStorage(); return; }

    var fresh = emptyState();
    /* Ne conserver que des formations encore existantes (migration-safe) */
    var trainings = {};
    if (parsed.trainings && typeof parsed.trainings === "object") {
      Object.keys(parsed.trainings).forEach(function (id) {
        if (DATA.getTraining(id)) {
          var q = parseInt(parsed.trainings[id], 10);
          if (isFinite(q) && q > 0) trainings[id] = clampQty(q);
        }
      });
    }
    fresh.trainings = trainings;
    if (parsed.participants && typeof parsed.participants === "object") fresh.participants = parsed.participants;
    if (parsed.participantsLater && typeof parsed.participantsLater === "object") fresh.participantsLater = parsed.participantsLater;
    if (parsed.customer) fresh.customer = Object.assign(fresh.customer, parsed.customer);
    /* parsed.billing (anciennes versions) est volontairement ignoré : il disparaît à la prochaine sauvegarde. */
    fresh.consent = !!parsed.consent;
    if (parsed.sessions && typeof parsed.sessions === "object") {
      Object.keys(parsed.sessions).forEach(function (id) {
        if (trainings[id] && SESSION_ID_RE.test(String(parsed.sessions[id]))) fresh.sessions[id] = String(parsed.sessions[id]);
      });
    }
    /* On revient toujours à l'étape 1 au chargement (parcours guidé). */
    fresh.step = 1;
    state = fresh;
    restored = Object.keys(trainings).length > 0;
  }
  function clearStorage() {
    try { localStorage.removeItem(CONFIG.storageKey); } catch (e) {}
  }
  function clampQty(q) {
    q = parseInt(q, 10);
    if (!isFinite(q)) q = CONFIG.minQuantity;
    return Math.max(CONFIG.minQuantity, Math.min(CONFIG.maxQuantity, q));
  }

  /* ======================================================================
     3. MÉTHODES MÉTIER (API demandée)
     ====================================================================== */
  function addTraining(id, quantity) {
    if (!DATA.getTraining(id)) return;
    if (!state.trainings[id]) state.trainings[id] = clampQty(quantity || 1);
    syncParticipants(id);
    save();
  }
  function removeTraining(id) {
    delete state.trainings[id];
    delete state.participants[id];
    delete state.participantsLater[id];
    delete state.sessions[id];
    save();
  }
  function updateQuantity(id, quantity) {
    if (!state.trainings[id]) return;
    var q = clampQty(quantity);
    state.trainings[id] = q;
    syncParticipants(id);
    save();
  }
  function syncParticipants(id) {
    var q = state.trainings[id] || 0;
    var list = state.participants[id] || [];
    while (list.length < q) list.push({ firstName: "", lastName: "", email: "" });
    if (list.length > q) list = list.slice(0, q);
    state.participants[id] = list;
  }
  function selectedIds() {
    return DATA.getCatalogue()
      .map(function (x) { return x.id; })
      .filter(function (id) { return !!state.trainings[id]; });
  }
  /* Tarif affichable : publié ET TVA comprise (décision du 10/12/2026 : aucun montant hors TVA n'est jamais affiché). */
  function isPriced(item) { return !!item && item.priceCents != null && item.vatIncluded === true; }
  /* Tarif PAR JOUR de formation (fibre optique) : le nombre de jours dépend du parcours → jamais additionné au total. */
  function isPerDay(item) { return isPriced(item) && item.unit === "day"; }
  function lineTotalCents(id) {
    var tr = DATA.getTraining(id);
    return isPriced(tr) && !isPerDay(tr) ? tr.priceCents * (state.trainings[id] || 0) : 0;
  }
  function hasPerDayItems() { return selectedIds().some(function (id) { return isPerDay(DATA.getTraining(id)); }); }
  function calculateSubtotal() {
    return selectedIds().reduce(function (sum, id) { return sum + lineTotalCents(id); }, 0);
  }
  function hasQuoteItems() {
    return selectedIds().some(function (id) { return !isPriced(DATA.getTraining(id)); });
  }
  function participantsCount() {
    return selectedIds().reduce(function (s, id) { return s + (state.trainings[id] || 0); }, 0);
  }
  function computeTotals() {
    var subtotal = calculateSubtotal();
    var vat = null;
    var total = subtotal;
    if (typeof CONFIG.vatRate === "number") {
      vat = Math.round(subtotal * CONFIG.vatRate);
      total = subtotal + vat;
    }
    return { subtotalCents: subtotal, vatCents: vat, totalCents: total, hasQuote: hasQuoteItems() };
  }
  /* PAIEMENT SUR PLACE (décision de Wisy Safety du 27/11/2026) : aucun paiement en ligne ; le participant règle sa
     formation le jour de la formation. Une formation sans tarif publié affiche « Paiement le jour de la formation »
     (jamais « Sur devis » ni « En cours de préparation » dans le parcours d'inscription). */
  function onSiteLabel() { return t("reg.pay_onsite", "Paiement le jour de la formation"); }
  function onSiteTotalLabel() { return t("reg.pay_onsite_total", "Sur place, le jour de la formation"); }
  /* Libellé de prix unitaire : le tarif s'il est publié, sinon « Paiement le jour de la formation » */
  function priceLabel(item) { return isPriced(item) ? money(item.priceCents) : onSiteLabel(); }
  /* Mention TVA d'un tarif publié : toujours « TVAC » (TVA comprise) — un tarif sans TVA comprise n'est pas affiché (isPriced). */
  function vatFlag(item) { return isPriced(item) && typeof item.vatIncluded === "boolean" ? item.vatIncluded : null; }
  function totalVatFlag() {
    var f = selectedIds().map(function (id) { return DATA.getTraining(id); }).filter(isPriced).map(vatFlag);
    return f.length && f.every(function (x) { return x !== null && x === f[0]; }) ? f[0] : null;
  }
  function vatText(flag) { return flag === true ? t("price.vat_incl", "TVAC") : ""; }
  function vatTextFr(flag) { return flag === true ? " TVAC" : ""; }
  function unitText(item) { return isPerDay(item) ? t("price.unit_day", "/ jour de formation") : "/ " + t("reg.unit_participant", "participant"); }
  function vatMention(item) { return vatText(vatFlag(item)); }
  function totalVatMention() { return vatText(totalVatFlag()); }
  /* Libellé du total général : montant indicatif s'il existe des tarifs publiés, sinon « Sur place, le jour de la formation » */
  /* Règlement du panier : virement (VCA Base), sur place (autres formations), ou les deux. */
  function settlementLabel() {
    var tr = transferIds().length > 0, os = hasOnSiteItems();
    if (tr && os) return t("reg.settle_transfer", "Par virement, après l'envoi") + " · " + onSiteTotalLabel();
    return tr ? t("reg.settle_transfer", "Par virement, après l'envoi") : onSiteTotalLabel();
  }
  function settlementNote() {
    if (!transferIds().length) return t("reg.pay_onsite_note", "Aucun paiement en ligne : vous réglez votre formation sur place, le jour de la formation.");
    return t("reg.pay_transfer_note", "VCA Base : paiement par virement. Après l'envoi, vous recevez l'IBAN et une communication structurée ; votre place est réservée à la réception du paiement.") +
      (hasOnSiteItems() ? " " + t("reg.pay_others_note", "Les autres formations se règlent sur place, le jour de la formation.") : "");
  }
  function grandTotalLabel(totals) {
    if (totals.subtotalCents > 0) return money(totals.totalCents);
    return onSiteTotalLabel();
  }
  function clearRegistration() {
    state = emptyState();
    restored = false;
    clearStorage();
    renderAll();
    goToStep(1);
    announce(t("reg.a11y_cleared", "Inscription réinitialisée."));
  }

  /* ======================================================================
     4. VALIDATION
     ====================================================================== */
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  function isEmail(v) { return EMAIL_RE.test(String(v || "").trim()); }

  /* validateStep(n[, focus]) -> bool. focus=true affiche/pointe les erreurs. */
  function validateStep(n, focus) {
    if (n === 1) {
      var over = overbooked(), missing = missingSessions();
      if (missing.length && focus) {
        announce(t("reg.session_required", "Choisissez une date pour « {training} » : les dates ouvertes sont dans la liste Session de votre récapitulatif et dans l'agenda.")
          .replace("{training}", loc(DATA.getTraining(missing[0]).name)));
        var pick = document.querySelector('#reg-summary [data-session-select="' + missing[0] + '"]');
        if (pick && pick.offsetParent !== null) pick.focus();
        else { openSheet(); pick = document.querySelector('#reg-sheet-body [data-session-select="' + missing[0] + '"]'); if (pick) pick.focus(); }
      } else if (over.length && focus) {
        announce(t("sess.qty_over", "Il ne reste que {n} place(s) pour cette session : réduisez le nombre de participants ou choisissez une autre date.").replace("{n}", String(seatsLimit(over[0]))));
        var sel = document.querySelector('#reg-summary [data-session-select="' + over[0] + '"]');
        if (sel) sel.focus();
      }
      return selectedIds().length > 0 && !over.length && !missing.length;
    }
    if (n === 2) return true; /* participants : facultatifs (voir bascule) */
    if (n === 3) return validateBilling(focus);
    if (n === 4) return validateBilling(false) && selectedIds().length > 0;
    return true;
  }

  /* Champs requis de l'étape Coordonnées */
  var REQUIRED_FIELDS = [
    { id: "reg-cust-firstname", path: ["customer", "firstName"], type: "text" },
    { id: "reg-cust-lastname", path: ["customer", "lastName"], type: "text" },
    { id: "reg-cust-email", path: ["customer", "email"], type: "email" },
    { id: "reg-cust-phone", path: ["customer", "phone"], type: "text" }
  ];
  function fieldValue(path) { return (state[path[0]] || {})[path[1]] || ""; }
  function validateBilling(focus) {
    var firstInvalid = null;
    REQUIRED_FIELDS.forEach(function (f) {
      var el = document.getElementById(f.id);
      if (!el) return;
      var val = String(fieldValue(f.path)).trim();
      var invalid = !val || (f.type === "email" && !isEmail(val));
      setFieldError(f.id, invalid, focus);
      if (invalid && !firstInvalid) firstInvalid = el;
    });
    if (focus && firstInvalid) firstInvalid.focus();
    return !firstInvalid;
  }
  function setFieldError(inputId, invalid, show) {
    var el = document.getElementById(inputId);
    if (!el) return;
    var err = document.getElementById(inputId + "-err");
    if (invalid && show) {
      el.setAttribute("aria-invalid", "true");
      if (err) err.classList.add("is-shown");
    } else {
      el.removeAttribute("aria-invalid");
      if (err) err.classList.remove("is-shown");
    }
  }

  /* ======================================================================
     5. NAVIGATION entre étapes
     ====================================================================== */
  var TOTAL_STEPS = 4;
  function canEnter(n) {
    if (n <= 1) return true;
    if (selectedIds().length === 0) return false;         /* il faut au moins 1 formation */
    if (n >= 4 && !validateStep(3, false)) return false;  /* coordonnées requises avant paiement */
    return true;
  }
  function goToStep(n, opts) {
    opts = opts || {};
    n = Math.max(1, Math.min(TOTAL_STEPS, n));
    if (!canEnter(n)) {
      /* rediriger vers la première étape bloquante */
      if (selectedIds().length === 0) n = 1;
      else if (n >= 4) { goToStep(3, { focusInvalid: true }); return; }
    }
    state.step = n;
    save();
    /* Panneaux */
    document.querySelectorAll(".reg-step").forEach(function (panel) {
      var s = parseInt(panel.getAttribute("data-step"), 10);
      var active = s === n;
      panel.hidden = !active;
      if (active && !prefersReduce) { panel.classList.remove("reg-anim"); void panel.offsetWidth; panel.classList.add("reg-anim"); }
    });
    /* Layout : étape 4 en pleine largeur (finalisation) */
    var layout = document.getElementById("reg-layout");
    if (layout) layout.classList.toggle("is-full", n === 4);

    if (n === 2) renderParticipants();
    if (n === 3) fillBillingInputs();
    if (n === 4) renderFinalSummary();

    renderSummary();   /* met à jour le libellé du CTA selon l'étape */
    renderStepper();
    updateBarAndCtas();
    updateRestoredBanner();

    /* Focus sur le titre de l'étape (accessibilité) */
    var head = document.querySelector('.reg-step[data-step="' + n + '"] .reg-step__title');
    if (head) { head.setAttribute("tabindex", "-1"); if (!opts.noFocus) head.focus({ preventScroll: false }); }
    if (opts.focusInvalid) validateBilling(true);

    /* Remonter en haut de la scène en douceur */
    var stage = document.getElementById("reg-stage");
    if (stage && !opts.noScroll) {
      var y = stage.getBoundingClientRect().top + window.scrollY - (parseInt(getComputedStyle(document.documentElement).getPropertyValue("--header-h"), 10) || 76) - 60;
      window.scrollTo({ top: Math.max(0, y), behavior: prefersReduce ? "auto" : "smooth" });
    }
  }

  /* ======================================================================
     6. RENDU — Stepper
     ====================================================================== */
  function renderStepper() {
    document.querySelectorAll(".reg-step-btn").forEach(function (btn) {
      var s = parseInt(btn.getAttribute("data-goto"), 10);
      var isActive = s === state.step;
      var isDone = s < state.step && canEnter(s);
      btn.classList.toggle("is-active", isActive);
      btn.classList.toggle("is-done", isDone);
      btn.setAttribute("aria-current", isActive ? "step" : "false");
      btn.disabled = !canEnter(s) && s !== state.step;
      var item = btn.closest(".reg-step-item");
      if (item) item.classList.toggle("is-done-line", s < state.step);
    });
  }

  /* ======================================================================
     7. RENDU — Catalogue (filtres + recherche + modules)
     ====================================================================== */
  var activeFilter = "all";
  var searchQuery = "";

  function renderFilters() {
    var wrap = document.getElementById("reg-filters");
    if (!wrap) return;
    var cats = DATA.getCatalogue();
    var counts = {};
    cats.forEach(function (x) { counts[x.category] = (counts[x.category] || 0) + 1; });
    var html = '<button type="button" class="reg-chip' + (activeFilter === "all" ? " is-active" : "") + '" data-filter="all" aria-pressed="' + (activeFilter === "all") + '">' +
      t("reg.filter_all", "Toutes") + ' <span class="reg-chip__count">' + cats.length + "</span></button>";
    DATA.CATEGORIES.forEach(function (c) {
      if (!counts[c.id]) return;
      html += '<button type="button" class="reg-chip' + (activeFilter === c.id ? " is-active" : "") + '" data-filter="' + c.id + '" aria-pressed="' + (activeFilter === c.id) + '">' +
        catLabel(c.id) + ' <span class="reg-chip__count">' + counts[c.id] + "</span></button>";
    });
    wrap.innerHTML = html;
  }

  function moduleHtml(item) {
    var selected = !!state.trainings[item.id];
    var qty = state.trainings[item.id] || 1;
    var priced = isPriced(item);
    var media = item.image
      ? '<img class="reg-module__img" src="' + escapeAttr(item.image) + '" alt="' + escapeAttr(loc(item.name)) + '" loading="lazy" decoding="async">'
      : '<span class="reg-module__imgph">' + icon(item.icon) + "</span>";
    return '' +
      '<article class="reg-module' + (selected ? " is-selected" : "") + '" data-module="' + item.id + '">' +
      '<div class="reg-module__media">' + media +
        '<span class="reg-module__cat">' + escapeHtml(catLabel(item.category)) + "</span>" +
        '<span class="reg-module__badge">' + icon("check") + t("reg.added_badge", "Ajoutée") + "</span>" +
      "</div>" +
      '<div class="reg-module__content">' +
        '<div class="reg-module__top">' +
          '<span class="reg-module__ref">' + t("reg.ref", "RÉF") + ' <span class="sep">·</span> ' + escapeHtml(item.code || "") + "</span>" +
          '<span class="reg-module__price">' +
            '<span class="reg-module__amount' + (priced ? "" : " is-quote") + '">' + priceLabel(item) + "</span>" +
            (priced ? '<span class="reg-module__unit">' + (vatMention(item) ? escapeHtml(vatMention(item)) + " " : "") + escapeHtml(unitText(item)) + "</span>" : "") +
          "</span>" +
        "</div>" +
        '<h3 class="reg-module__name">' + escapeHtml(loc(item.name)) + "</h3>" +
        '<p class="reg-module__desc">' + escapeHtml(loc(item.description)) + "</p>" +
        '<div class="reg-module__foot">' +
          '<button type="button" class="reg-add" data-add="' + item.id + '">' + icon("plus") + t("reg.add", "Ajouter à mon inscription") + "</button>" +
          '<div class="reg-module__selected">' + qtyHtml(item.id, qty, "module") +
            '<button type="button" class="reg-remove" data-remove="' + item.id + '" aria-label="' + t("reg.remove", "Retirer") + " — " + escapeHtml(loc(item.name)) + '">' + icon("trash") + "</button>" +
          "</div>" +
        "</div>" +
      "</div>" +
    "</article>";
  }

  function qtyHtml(id, qty, ctx) {
    var minus = qty <= CONFIG.minQuantity;
    var plus = qty >= CONFIG.maxQuantity;
    return '<div class="reg-qty" data-qty-for="' + id + '">' +
      '<button type="button" class="reg-qty__btn" data-qty="dec" data-id="' + id + '"' + (minus ? " disabled" : "") + ' aria-label="' + t("reg.decrease", "Diminuer le nombre de participants") + '">' + icon("minus") + "</button>" +
      '<span class="reg-qty__val" role="status" aria-live="off"><span aria-hidden="true">' + qty + "</span>" +
        '<small>' + participantsWord(qty) + "</small>" +
        '<span class="visually-hidden">' + qty + " " + participantsWord(qty) + "</span></span>" +
      '<button type="button" class="reg-qty__btn" data-qty="inc" data-id="' + id + '"' + (plus ? " disabled" : "") + ' aria-label="' + t("reg.increase", "Augmenter le nombre de participants") + '">' + icon("plus") + "</button>" +
    "</div>";
  }
  /* Mot accordé au nombre, selon les règles de pluriel de la langue (Intl.PluralRules) : « un » → clé au
     singulier, « autre » → clé au pluriel. Les langues à formes supplémentaires (slovène : duel/paucal ;
     roumain : « 20 de… » ; arabe : 6 catégories) les déclarent par des clés FACULTATIVES
     « <clé pluriel>_zero | _two | _few | _many » ; sans elles, le pluriel est utilisé. */
  function countWord(singularKey, pluralKey, n, fbOne, fbMany) {
    var cat;
    try { cat = new Intl.PluralRules(lang()).select(n); } catch (e) { cat = n > 1 ? "other" : "one"; }
    if (cat === "one") return t(singularKey, fbOne);
    if (cat !== "other" && window.WisyI18N && window.WisyI18N.get) {
      var extra = window.WisyI18N.get(lang(), pluralKey + "_" + cat);
      if (extra != null) return extra;
    }
    return t(pluralKey, fbMany);
  }
  function participantsWord(q) { return countWord("reg.participant", "reg.participants", q, "participant", "participants"); }
  function formationsWord(q) { return countWord("reg.formation", "reg.formations", q, "formation", "formations"); }

  function renderCatalogue() {
    var grid = document.getElementById("reg-catalogue");
    if (!grid) return;
    var q = searchQuery.trim().toLowerCase();
    var items = DATA.getCatalogue().filter(function (x) {
      if (activeFilter !== "all" && x.category !== activeFilter) return false;
      if (!q) return true;
      return (loc(x.name) + " " + loc(x.description) + " " + catLabel(x.category)).toLowerCase().indexOf(q) >= 0;
    });
    if (!items.length) {
      grid.innerHTML = '<div class="reg-empty" style="grid-column:1/-1">' +
        '<div class="reg-empty__ic">' + icon("search") + "</div>" +
        '<p class="reg-empty__title">' + t("reg.no_result_title", "Aucune formation trouvée") + "</p>" +
        '<p class="reg-empty__text">' + t("reg.no_result_text", "Essayez un autre mot-clé ou une autre catégorie.") + "</p></div>";
      return;
    }
    grid.innerHTML = items.map(moduleHtml).join("");
  }

  /* ======================================================================
     8. RENDU — Récapitulatif « Votre inscription » (aside + bottom sheet)
     ====================================================================== */
  function summaryInnerHtml(compact) {
    var ids = selectedIds();
    var count = ids.length;
    var head = '<div class="reg-summary__head">' +
      '<h2 class="reg-summary__title">' + icon("clip2") + t("reg.summary_title", "Votre inscription") + "</h2>" +
      '<span class="reg-summary__count">' + count + " " + formationsWord(count) + "</span></div>";

    if (!count) {
      return head + '<div class="reg-summary__inner"><div class="reg-empty">' +
        '<div class="reg-empty__ic">' + icon("clip2") + "</div>" +
        '<p class="reg-empty__title">' + t("reg.empty_title", "Votre parcours est vide") + "</p>" +
        '<p class="reg-empty__text">' + t("reg.empty_text", "Sélectionnez une formation dans le catalogue pour construire votre inscription.") + "</p></div></div>";
    }

    var lines = ids.map(function (id) {
      var tr = DATA.getTraining(id);
      var qty = state.trainings[id];
      var priced = isPriced(tr);
      var options = state.step < 4 ? sessionsFor(id) : [];
      var picker = options.length > 0;
      var lim = seatsLimit(id);
      return '<div class="reg-line" data-line="' + id + '">' +
        '<span class="reg-line__node">' + icon(tr.icon) + "</span>" +
        '<span class="reg-line__ref">' + escapeHtml(tr.code || "") + "</span>" +
        '<span class="reg-line__name">' + escapeHtml(loc(tr.name)) + "</span>" +
        (picker ? sessionPickerHtml(id, tr, options, compact) : "") +
        (picker && !sessionOf(id) ? '<span class="reg-line__warn reg-line__warn--pick">' + icon("calendar") + "<span>" + escapeHtml(t("reg.session_pick_hint", "Choisissez une date pour continuer.")) +
          ' <a href="' + escapeAttr(agendaHref(id)) + '">' + escapeHtml(t("reg.session_see_agenda", "Voir l'agenda")) + "</a></span></span>" : "") +
        (!picker && sessionOf(id) ? '<span class="reg-line__session">' + icon("calendar") + '<span><b>' + t("reg.session_label", "Session") + "</b> · " + escapeHtml(sessionText(sessionOf(id))) + "</span></span>" : "") +
        (lim != null && qty > lim ? '<span class="reg-line__warn" role="alert">' + icon("info") + escapeHtml(t("sess.qty_over", "Il ne reste que {n} place(s) pour cette session : réduisez le nombre de participants ou choisissez une autre date.").replace("{n}", String(lim))) + "</span>" : "") +
        '<span class="reg-line__meta">' +
          '<span class="reg-line__calc">' + (isPerDay(tr) ? money(tr.priceCents) + " " + escapeHtml(vatMention(tr) + " " + unitText(tr)) + " · " + qty + " " + participantsWord(qty)
            : priced ? money(tr.priceCents) + " × " + qty : qty + " " + participantsWord(qty)) + "</span>" +
          '<span class="reg-line__total' + (priced && !isPerDay(tr) ? "" : " is-text") + '">' + (priced && !isPerDay(tr) ? money(lineTotalCents(id)) : onSiteLabel()) + "</span>" +
        "</span>" +
        '<span class="reg-line__actions">' +
          '<span class="reg-line__qty">' +
            '<button type="button" class="reg-line__qtybtn" data-qty="dec" data-id="' + id + '"' + (qty <= CONFIG.minQuantity ? " disabled" : "") + ' aria-label="' + t("reg.decrease", "Diminuer") + '">' + icon("minus") + "</button>" +
            '<span class="reg-line__qtyval" aria-hidden="true">' + qty + "</span>" +
            '<button type="button" class="reg-line__qtybtn" data-qty="inc" data-id="' + id + '"' + (qty >= CONFIG.maxQuantity || (lim != null && qty >= lim) ? " disabled" : "") + ' aria-label="' + t("reg.increase", "Augmenter") + '">' + icon("plus") + "</button>" +
          "</span>" +
          (!picker && sessionOf(id) && state.step < 4 ? '<button type="button" class="reg-line__mini" data-remove-session="' + id + '">' + icon("calendar") + t("reg.session_remove", "Retirer la session") + "</button>" : "") +
          '<button type="button" class="reg-line__mini reg-line__mini--danger" data-remove="' + id + '">' + icon("trash") + t("reg.remove", "Retirer") + "</button>" +
        "</span>" +
      "</div>";
    }).join("");

    /* Cartouche : participants + règlement sur place (aucun sous-total « 0,00 € », aucune TVA « à déterminer »). */
    var totals = computeTotals(), pcount = participantsCount();
    var cartouche = '<dl class="reg-cartouche">' +
      '<div class="reg-cartouche__row"><dt>' + t("reg.journey_2", "Participants") + "</dt><dd>" + pcount + "</dd></div>" +
      (totals.subtotalCents > 0 && !hasPerDayItems() ? '<div class="reg-cartouche__row"><dt>' + t("reg.total", "Total") + "</dt><dd>" + money(totals.totalCents) + (totalVatMention() ? " " + escapeHtml(totalVatMention()) : "") + "</dd></div>" : "") +
      '<div class="reg-cartouche__row reg-cartouche__row--total"><dt>' + t("reg.settlement", "Règlement") + '</dt><dd class="is-text" data-grandtotal>' + settlementLabel() + "</dd></div>" +
    "</dl>" +
    '<p class="reg-quote-note">' + icon("info") + settlementNote() + "</p>";

    var cta = compact ? "" : (
      '<div class="reg-summary__cta">' +
        '<button type="button" class="reg-cta" data-advance>' + ctaLabel() + icon("arrow-right") + "</button>" +
        '<p class="reg-secure">' + icon("check") + t("reg.secure_note", "Aucun paiement en ligne · règlement le jour de la formation") + "</p>" +
      "</div>"
    );

    return head + '<div class="reg-summary__inner">' +
      '<div class="reg-summary__list">' + lines + "</div>" + cartouche + cta +
    "</div>";
  }

  /* Liste déroulante des sessions d'une formation : chaque session réservable, avec ses places. Elle n'existe que si la
     formation a des sessions : la date y est donc OBLIGATOIRE (« Choisissez une date », jamais « Date à convenir »). */
  function sessionPickerHtml(id, tr, options, compact) {
    var cur = state.sessions[id] || "", UI = window.WisySessionsUI;
    var fid = "reg-sess-" + id + (compact ? "-c" : "");
    var opts = '<option value="" disabled' + (cur ? "" : " selected") + ">" + escapeHtml(t("sess.pick_required", "Choisissez une date")) + "</option>" + options.map(function (s) {
      var f = Sessions.format(s, lang()), seats = UI ? UI.seatsText(Sessions, s, t) : "";
      return '<option value="' + escapeHtml(s.id) + '"' + (s.id === cur ? " selected" : "") + ">" +
        escapeHtml([f.dateShort, f.time, seats].filter(Boolean).join(" · ")) + "</option>";
    }).join("");
    return '<span class="reg-line__pick">' +
      '<label class="reg-line__pick-k" for="' + fid + '">' + icon("calendar") + "<span>" + escapeHtml(t("sess.pick_label", "Session")) + "</span></label>" +
      '<select class="reg-line__select" id="' + fid + '" data-session-select="' + id + '" required' + (cur ? "" : ' aria-invalid="true"') + ' aria-label="' +
        escapeHtml(t("sess.pick_aria", "Choisir la session pour {training}").replace("{training}", loc(tr.name))) + '">' + opts + "</select></span>";
  }

  function ctaLabel() {
    if (state.step === 1) return t("reg.cta_continue", "Continuer l'inscription");
    if (state.step === 2) return t("reg.cta_next", "Continuer");
    if (state.step === 3) return t("reg.cta_review", "Vérifier et réserver");
    return t("reg.cta_finalize", "Finaliser");
  }

  function renderSummary() {
    var el = document.getElementById("reg-summary");
    if (el) el.innerHTML = summaryInnerHtml(false);
    var sheetBody = document.getElementById("reg-sheet-body");
    if (sheetBody) sheetBody.innerHTML = summaryInnerHtml(true);
  }

  /* ======================================================================
     9. RENDU — Barre mobile + CTAs + état
     ====================================================================== */
  function updateBarAndCtas() {
    var totals = computeTotals();
    var count = selectedIds().length;
    var pcount = participantsCount();

    /* Barre mobile */
    var bar = document.getElementById("reg-mobilebar");
    var showBar = count > 0 && state.step < 4;
    if (bar) {
      bar.querySelector("[data-bar-count]").textContent = count + " " + formationsWord(count) +
        " · " + pcount + " " + participantsWord(pcount);
      bar.querySelector("[data-bar-total]").textContent = grandTotalLabel(totals);
      bar.querySelector("[data-bar-total]").classList.toggle("is-text", !(totals.subtotalCents > 0));
      bar.querySelector("[data-bar-cta-label]").textContent = state.step === 3 ? t("reg.cta_review", "Vérifier et réserver") : t("reg.cta_next_short", "Continuer");
      bar.classList.toggle("is-shown", showBar);
    }
    document.body.classList.toggle("reg-bar-active", showBar);

    /* CTA du résumé + barre (désactivés si panier vide) */
    document.querySelectorAll("[data-advance]").forEach(function (b) {
      b.disabled = count === 0;
    });
  }

  /* ======================================================================
     10. RENDU — Participants (étape 2)
     ====================================================================== */
  function renderParticipants() {
    var wrap = document.getElementById("reg-participants");
    if (!wrap) return;
    var ids = selectedIds();
    if (!ids.length) {
      wrap.innerHTML = emptyStepHtml(t("reg.part_empty", "Aucune formation sélectionnée. Revenez à l'étape précédente pour en choisir une."));
      return;
    }
    wrap.innerHTML = ids.map(function (id) {
      var tr = DATA.getTraining(id);
      var qty = state.trainings[id];
      var later = !!state.participantsLater[id];
      syncParticipants(id);
      var list = state.participants[id];

      var fields = "";
      for (var i = 0; i < qty; i++) {
        var p = list[i] || { firstName: "", lastName: "", email: "" };
        fields += participantFieldsHtml(id, i, p);
      }
      return '<div class="reg-block" data-part-block="' + id + '">' +
        '<div class="reg-block__head">' +
          '<span class="reg-block__ic">' + icon(tr.icon) + "</span>" +
          "<div><h3 class=\"reg-block__title\">" + escapeHtml(loc(tr.name)) + "</h3>" +
          '<p class="reg-block__sub">' + qty + " " + participantsWord(qty) + (sessionOf(id) ? " · " + escapeHtml(sessionText(sessionOf(id))) : "") + "</p></div>" +
          '<span class="reg-block__ref">' + escapeHtml(tr.code || "") + "</span>" +
        "</div>" +
        '<label class="reg-toggle"><input type="checkbox" data-later="' + id + '"' + (later ? " checked" : "") + '>' +
          '<span class="reg-toggle__txt"><b>' + t("reg.later_title", "Communiquer les participants plus tard") + "</b><br>" +
          '<span>' + t("reg.later_text", "Vous pourrez transmettre les noms après confirmation de l'inscription.") + "</span></span></label>" +
        '<div class="reg-participants-fields"' + (later ? " hidden" : "") + ">" + fields + "</div>" +
      "</div>";
    }).join("");
  }
  function participantFieldsHtml(id, i, p) {
    var n = i + 1;
    var base = "p-" + id + "-" + i;
    return '<div class="reg-participant">' +
      '<span class="reg-participant__k"><span class="reg-participant__num">' + n + "</span>" + t("reg.participant_n", "Participant") + " " + (n < 10 ? "0" + n : n) + "</span>" +
      '<div class="reg-fields"><div class="reg-row">' +
        field(base + "-fn", t("reg.f_firstname", "Prénom"), "text", p.firstName, id, i, "firstName") +
        field(base + "-ln", t("reg.f_lastname", "Nom"), "text", p.lastName, id, i, "lastName") +
      "</div>" +
        field(base + "-em", t("reg.f_email", "E-mail"), "email", p.email, id, i, "email", true) +
      "</div></div>";
  }
  function field(fid, label, type, val, pid, pidx, pfield, wide) {
    return '<div class="reg-field' + (wide ? " reg-field--wide" : "") + '">' +
      '<label class="reg-label" for="' + fid + '">' + label + " <span class=\"reg-optlabel\">" + t("reg.optional", "facultatif") + "</span></label>" +
      '<input class="reg-input" id="' + fid + '" type="' + type + '" value="' + escapeAttr(val || "") + '" ' +
        'data-p-training="' + pid + '" data-p-index="' + pidx + '" data-p-field="' + pfield + '" autocomplete="off">' +
    "</div>";
  }
  function emptyStepHtml(msg) {
    return '<div class="reg-block"><div class="reg-empty">' +
      '<div class="reg-empty__ic">' + icon("info") + "</div>" +
      '<p class="reg-empty__text">' + msg + "</p></div></div>";
  }

  /* ======================================================================
     11. Coordonnées (étape 3) — liaison des valeurs
     ====================================================================== */
  function fillBillingInputs() {
    setVal("reg-cust-firstname", state.customer.firstName);
    setVal("reg-cust-lastname", state.customer.lastName);
    setVal("reg-cust-email", state.customer.email);
    setVal("reg-cust-phone", state.customer.phone);
  }
  function setVal(id, v) { var el = document.getElementById(id); if (el) el.value = v || ""; }

  /* ======================================================================
     12. Récap final (étape 4) — réservation (aucun paiement en ligne)
     ====================================================================== */
  function renderFinalSummary() {
    var host = document.getElementById("reg-final-summary");
    if (host) host.innerHTML = summaryInnerHtml(true);
    var totals = computeTotals();
    var tv = document.getElementById("reg-final-total");
    if (tv) { tv.textContent = grandTotalLabel(totals); tv.classList.toggle("is-text", !(totals.subtotalCents > 0)); }
    var booking = bookingMode(), transfer = booking && transferIds().some(function (id) { return !!state.sessions[id]; });
    applyStep4Mode(transfer ? "transfer" : booking ? "booking" : "request");
    var st = document.getElementById("reg-pay-status");
    if (st) {
      st.innerHTML = icon(booking ? "check" : "info") + (transfer
        ? escapeHtml(t("sess.book_status_tr", "Place réservée à la réception de votre virement"))
        : booking ? escapeHtml(t("sess.book_status", "Places vérifiées en direct au moment de l'envoi"))
        : t("reg.req_status", "Réponse de l'équipe par e-mail"));
    }
    var btn = document.getElementById("reg-pay-btn");
    if (btn && !requestSent && !bookingSent) btn.disabled = selectedIds().length === 0;
  }

  /* Étape 4 : feuille de réservation branchée → elle RÉSERVE les places (libellés « Réservation ») ; sinon elle ENVOIE
     la demande à l'équipe par e-mail (libellés « Envoi »). Chaque libellé de l'étape porte `data-step4="<rôle>"` ; on lui
     donne la clé de traduction du mode — le moteur i18n la retraduit ensuite à chaque changement de langue. */
  var STEP4_MODES = {
    request: { label: "reg.step_request", sub: "reg.req_sub", title: "reg.req_title", desc: "reg.req_desc", action: "reg.req_action", journeySub: "reg.req_journey_s" },
    booking: { label: "sess.step_booking", sub: "sess.s4_sub", title: "sess.book_title", desc: "sess.book_desc", action: "sess.book_action", journeySub: "sess.journey_s" },
    /* VCA Base (virement) dans le panier : l'envoi INSCRIT, la place est réservée au paiement validé. */
    transfer: { label: "sess.step_booking", sub: "sess.s4_sub_tr", title: "sess.book_title_tr", desc: "sess.book_desc_tr", action: "sess.book_action_tr", journeySub: "sess.journey_s_tr" }
  };
  function applyStep4Mode(mode) {
    var map = STEP4_MODES[mode] || STEP4_MODES.request;
    document.querySelectorAll("[data-step4]").forEach(function (el) {
      var to = map[el.getAttribute("data-step4")];
      if (!to || el.getAttribute("data-i18n") === to) return;
      el.setAttribute("data-i18n", to);
      el.textContent = t(to, el.textContent);
    });
  }

  /* ======================================================================
     13. Commande transmise (paiement en ligne SUPPRIMÉ le 27/11/2026)
     ====================================================================== */
  /* Aucun prestataire de paiement : isReady() est toujours faux, l'étape 4 réserve ou envoie la demande. */
  var PaymentProvider = {
    get id() { return null; },
    isReady: function () { return false; }
  };

  /* Construit la commande normalisée (formations, quantités, sessions, coordonnées). N'appelle AUCUN service externe.
     Aucun montant n'est encaissé : le règlement se fait sur place, le jour de la formation. */
  function initializePayment(order) {
    var src = order || state;
    var items = selectedIds().map(function (id) {
      var tr = DATA.getTraining(id);
      return { id: id, quantity: state.trainings[id], unitPriceCents: tr.priceCents, sessionId: state.sessions[id] || null };
    });
    var totals = computeTotals();
    var payload = {
      reference: "WISY-" + Date.now().toString(36).toUpperCase(),
      createdAt: new Date().toISOString(),
      currency: CONFIG.currency,
      locale: CONFIG.locale,
      items: items,                 /* le serveur RECALCULE à partir de items[].id */
      amounts: {                    /* indicatif — jamais source de vérité */
        subtotalCents: totals.subtotalCents,
        vatCents: totals.vatCents,
        totalCents: totals.totalCents
      },
      customer: src.customer,
      settlement: "on_site",       /* règlement sur place, le jour de la formation */
      _note: "No online payment. Amounts are indicative only."
    };
    return {
      status: PaymentProvider.isReady() ? "ready" : "unavailable",
      provider: PaymentProvider.id,
      order: payload
    };
  }
  /* Exposé pour un futur module de checkout / tests. */
  window.WisyRegistration = {
    getState: function () { return JSON.parse(JSON.stringify(state)); },
    addTraining: function (id, q) { addTraining(id, q); renderAll(); },
    removeTraining: function (id) { removeTraining(id); renderAll(); },
    updateQuantity: function (id, q) { updateQuantity(id, q); renderAll(); },
    calculateSubtotal: calculateSubtotal,
    computeTotals: computeTotals,
    clearRegistration: clearRegistration,
    goToStep: goToStep,
    validateStep: validateStep,
    initializePayment: initializePayment,
    PaymentProvider: PaymentProvider,
    setCatalogue: function (list) { DATA.setCatalogue(list); renderAll(); }
  };

  /* ----------------------------------------------------------------------
     ENVOI DE LA DEMANDE (tant que le paiement en ligne n'est pas actif)
     Même canal que les formulaires Contact, Coordination et PEB : EmailJS, gabarit à champs
     user_name / user_email / user_phone / subject / message (clés publiques, js/supabase-config.js).
     Le message est rédigé en français pour l'équipe, quelle que soit la langue du visiteur.
     ---------------------------------------------------------------------- */
  var requestSent = false;
  function moneyFr(cents) {
    try { return new Intl.NumberFormat("fr-BE", { style: "currency", currency: CONFIG.currency, currencyDisplay: "narrowSymbol" }).format((cents || 0) / 100); }
    catch (e) { return ((cents || 0) / 100).toFixed(2) + " €"; }
  }
  function requestMessage(order) {
    var lines = ["Demande d'inscription en ligne — référence " + order.reference, "", "FORMATIONS"];
    selectedIds().forEach(function (id) {
      var tr = DATA.getTraining(id), q = state.trainings[id], s = sessionOf(id);
      lines.push("- " + (tr.name && tr.name.fr || id) + " (" + (tr.code || id) + ") × " + q + " — " +
        (isPriced(tr) ? moneyFr(tr.priceCents) + vatTextFr(vatFlag(tr)) + (isPerDay(tr) ? " par jour de formation et par participant (nombre de jours selon le parcours)" : " par participant") + (isTransfer(id) ? ", par virement (instructions à envoyer au client)" : "") : "paiement sur place le jour de la formation") +
        (s ? " — session : " + Sessions.format(s, "fr").dateLong + (s.location ? ", " + s.location : "") : " — session : à convenir"));
    });
    var totals = computeTotals();
    if (totals.subtotalCents && !hasPerDayItems()) lines.push("Total indicatif : " + moneyFr(totals.subtotalCents) + vatTextFr(totalVatFlag()));
    lines.push(transferIds().length
      ? "RÈGLEMENT : VCA Base par VIREMENT (" + bank().beneficiary + ", " + bank().iban + ") — place réservée à la réception du paiement ; envoyez au client le montant et une communication." +
        (hasOnSiteItems() ? " Autres formations : sur place, le jour de la formation." : "")
      : "RÈGLEMENT : sur place, le jour de la formation (aucun paiement en ligne).");
    lines.push("", "PARTICIPANTS");
    selectedIds().forEach(function (id) {
      var tr = DATA.getTraining(id);
      if (state.participantsLater[id]) { lines.push("- " + (tr.name && tr.name.fr || id) + " : communiqués plus tard"); return; }
      (state.participants[id] || []).forEach(function (p, i) {
        var who = [p.firstName, p.lastName].filter(Boolean).join(" ");
        lines.push("- " + (tr.name && tr.name.fr || id) + " #" + (i + 1) + " : " + (who || "—") + (p.email ? " <" + p.email + ">" : ""));
      });
    });
    var c = state.customer;
    lines.push("", "DEMANDEUR", [c.firstName, c.lastName].join(" ").trim() + " — " + c.email + " — " + c.phone);
    lines.push("", "Langue du site : " + lang() + " · Aucun paiement en ligne.");
    return lines.join("\n");
  }
  function requestBox() { return document.getElementById("reg-pay-message"); }
  function showRequestResult(ok, ref, mailBody) {
    var box = requestBox();
    if (!box) return;
    box.hidden = false;
    box.textContent = "";
    box.setAttribute("data-state", ok ? "ok" : "error");
    var p = document.createElement("span");
    p.textContent = (ok ? t("reg.req_sent", "Demande envoyée. Votre référence : {ref}. L'équipe Wisy Safety vous répond par e-mail pour confirmer la session et la facturation.")
      : t("reg.req_error", "L'envoi automatique n'a pas abouti. Envoyez-nous votre demande par e-mail ou appelez le +32 2 318 86 59 en indiquant la référence {ref}.")).replace("{ref}", ref);
    box.appendChild(p);
    if (!ok) {
      var a = document.createElement("a");
      a.className = "reg-req-mail";
      a.href = "mailto:info@wisysafety.be?subject=" + encodeURIComponent("Demande d'inscription — " + ref) + "&body=" + encodeURIComponent(mailBody.slice(0, 1800));
      a.textContent = t("reg.req_mail", "Envoyer la demande par e-mail");
      box.appendChild(document.createElement("br"));
      box.appendChild(a);
    }
    announce(p.textContent);
  }
  function submitRequest(order) {
    if (requestSent) return;
    if (!validateStep(4)) { goToStep(3); return; }
    if (!validateStep(1, false)) { goToStep(1); validateStep(1, true); return; }
    var btn = document.getElementById("reg-pay-btn");
    var label = btn && btn.querySelector("[data-i18n]");
    var body = requestMessage(order);
    var cfg = window.WISY_CONFIG || {};
    var c = state.customer;
    var params = {
      user_name: [c.firstName, c.lastName].join(" ").trim(),
      user_email: c.email,
      user_phone: c.phone || "Non renseigné",
      subject: "Demande d'inscription — " + order.reference,
      message: body,
      time: new Date().toLocaleString("fr-BE", { timeZone: "Europe/Brussels" })
    };
    if (!window.emailjs || !cfg.EMAILJS_PUBLIC_KEY || !cfg.EMAILJS_SERVICE_ID || !cfg.EMAILJS_TEMPLATE_ID_CONTACT) {
      showRequestResult(false, order.reference, body);
      return;
    }
    if (btn) { btn.disabled = true; btn.setAttribute("aria-busy", "true"); }
    if (label) label.textContent = t("reg.req_sending", "Envoi en cours…");
    try { window.emailjs.init({ publicKey: cfg.EMAILJS_PUBLIC_KEY }); } catch (e) { /* déjà initialisé */ }
    window.emailjs.send(cfg.EMAILJS_SERVICE_ID, cfg.EMAILJS_TEMPLATE_ID_CONTACT, params).then(function () {
      requestSent = true;
      transmitted = true;
      if (btn) btn.removeAttribute("aria-busy");
      if (label) { label.setAttribute("data-i18n", "reg.req_sent_btn"); label.textContent = t("reg.req_sent_btn", "Demande envoyée"); }
      showRequestResult(true, order.reference, body);
      clearStorage();   /* les données personnelles ne restent pas dans le navigateur une fois transmises */
      track("registration_request_sent", { items: order.items.length });
      trackComplete(order);
    }, function () {
      if (btn) { btn.disabled = false; btn.removeAttribute("aria-busy"); }
      if (label) label.textContent = t("reg.req_action", "Envoyer ma demande");
      showRequestResult(false, order.reference, body);
    });
  }

  /* ----------------------------------------------------------------------
     RÉSERVATION (feuille Google branchée) — la feuille vérifie les places SOUS VERROU et répond ; l'affichage du
     navigateur n'est jamais une garantie. Un même identifiant de requête accompagne les nouveaux essais : après une
     coupure réseau, la feuille renvoie la même référence au lieu de réserver deux fois.
     ---------------------------------------------------------------------- */
  var bookingSent = false, bookingRequestId = null;
  function bookingItems() {
    return selectedIds().map(function (id) {
      return {
        training: siteIdOf(id), sessionId: state.sessions[id] || null, quantity: state.trainings[id],
        participants: state.participantsLater[id] ? null : (state.participants[id] || []).filter(function (p) { return p && (p.firstName || p.lastName); })
          .map(function (p) { return { firstName: p.firstName || "", lastName: p.lastName || "", email: p.email || "" }; })
      };
    });
  }
  function trainingLabel(siteId) { var tr = DATA.getTraining(DATA.resolveTrainingId(siteId) || siteId); return tr ? loc(tr.name) : siteId; }
  function bookingBox(stateName, lines, action) {
    var box = requestBox();
    if (!box) return;
    box.hidden = false;
    box.textContent = "";
    box.setAttribute("data-state", stateName);
    lines.forEach(function (txt, i) {
      var el = document.createElement(i === 0 ? "span" : "span");
      el.className = i === 0 ? "reg-book__lead" : "reg-book__line";
      el.textContent = txt;
      if (i > 0) box.appendChild(document.createElement("br"));
      box.appendChild(el);
    });
    if (action) { box.appendChild(document.createElement("br")); box.appendChild(action); }
    announce(lines.join(" "));
  }
  function submitBooking(order) {
    if (bookingSent) return;
    if (!validateStep(4)) { goToStep(3); return; }
    if (!validateStep(1, false)) { goToStep(1); validateStep(1, true); return; }
    var btn = document.getElementById("reg-pay-btn");
    var label = btn && btn.querySelector("[data-i18n]");
    if (btn) { btn.disabled = true; btn.setAttribute("aria-busy", "true"); }
    if (label) label.textContent = t("sess.book_sending", "Réservation en cours…");
    if (!bookingRequestId) bookingRequestId = Booking.newRequestId();
    var restore = function () {
      if (btn) { btn.disabled = false; btn.removeAttribute("aria-busy"); }
      if (label) label.textContent = t(label.getAttribute("data-i18n"), label.textContent);
    };
    Booking.book({
      config: window.WISY_CONFIG || {}, fetch: window.fetch ? window.fetch.bind(window) : null,
      order: { requestId: bookingRequestId, lang: lang(), customer: state.customer, items: bookingItems() }
    }).then(function (res) {
      if (res.kind === "ok") {
        bookingSent = true;
        transmitted = true;
        trackComplete(order);
        if (btn) btn.removeAttribute("aria-busy");
        /* Aucune date choisie (toutes les lignes « date à convenir ») : c'est une DEMANDE, pas une réservation. */
        var onlyRequests = res.items.length > 0 && res.items.every(function (it) { return it.status === "request"; });
        if (label) {
          if (onlyRequests) { label.setAttribute("data-i18n", "reg.req_sent_btn"); label.textContent = t("reg.req_sent_btn", "Demande envoyée"); }
          else { label.setAttribute("data-i18n", "sess.book_sent_btn"); label.textContent = t("sess.book_sent_btn", "Réservation enregistrée"); }
        }
        var pay = res.payment && window.WisyTransfer ? window.WisyTransfer.normalize(res.payment, bank()) : null;
        if (pay && label) { label.setAttribute("data-i18n", "sess.book_sent_btn_tr"); label.textContent = t("sess.book_sent_btn_tr", "Inscription enregistrée"); }
        var lines = [(pay
          ? t("sess.book_ok_tr", "Inscription enregistrée. Votre référence : {ref}. Il reste une étape : le virement.")
          : onlyRequests
          ? t("sess.book_ok_request", "Demande enregistrée. Votre référence : {ref}. L'équipe vous propose une date par e-mail ; un accusé de réception vous est envoyé.")
          : t("sess.book_ok", "Réservation enregistrée. Votre référence : {ref}. Un e-mail de confirmation vous est envoyé.")).replace("{ref}", res.reference || "—")];
        res.items.forEach(function (it) {
          var s = it.sessionId ? findSession(it.sessionId) : null;
          var key = { confirmed: "sess.book_line_confirmed", pending: "sess.book_line_pending", awaiting_payment: "sess.book_line_awaiting" }[it.status] || "sess.book_line_request";
          var fb = { confirmed: "{training} — {n} place(s) réservée(s) · {date}", pending: "{training} — {n} place(s) en attente de confirmation · {date}",
            awaiting_payment: "{training} — {n} place(s) · {date} : réservée(s) à la réception du paiement" }[it.status] || "{training} — demande enregistrée ({n} participant(s)), date à convenir";
          lines.push(t(key, fb).replace("{training}", trainingLabel(it.training)).replace("{n}", String(it.seats || "")).replace("{date}", s ? sessionText(s) : ""));
        });
        bookingBox("ok", lines);
        showTransfer(pay);
        clearStorage();   /* les données personnelles ne restent pas dans le navigateur une fois transmises */
        track("registration_booked", { items: res.items.length, sessions: res.items.filter(function (i) { return i.sessionId; }).length });
        if (Sessions && Sessions.refresh) Sessions.refresh();
        return;
      }
      restore();
      if (res.kind === "seats") {
        bookingRequestId = null;   // rien n'a été écrit : le prochain essai est une nouvelle demande
        var plines = [t("sess.book_seats", "Les places ont changé entre-temps : rien n'a été réservé.")];
        res.problems.forEach(function (p) {
          var s = findSession(p.sessionId), name = s ? trainingLabel(s.training) : "", date = s ? sessionText(s) : "";
          var key = { insufficient: "sess.book_insufficient", full: "sess.book_full", closed: "sess.book_closed" }[p.reason] || "sess.book_gone";
          var fb = { insufficient: "{training} · {date} : il ne reste que {n} place(s).", full: "{training} · {date} : la session est complète.", closed: "{training} · {date} : les inscriptions sont clôturées." }[p.reason] || "{training} : cette session n'est plus disponible.";
          plines.push(t(key, fb).replace("{training}", name).replace("{date}", date).replace("{n}", String(p.remaining == null ? 0 : p.remaining)));
        });
        var fix = document.createElement("button");
        fix.type = "button"; fix.className = "reg-book__fix"; fix.setAttribute("data-goto", "1");
        fix.textContent = t("sess.book_fix", "Modifier ma sélection");
        bookingBox("error", plines, fix);
        if (Sessions && Sessions.refresh) Sessions.refresh();
        return;
      }
      if (res.kind === "invalid") { bookingRequestId = null; bookingBox("error", [t("sess.book_invalid", "Certaines coordonnées sont incomplètes : vérifiez-les puis réessayez.")]); goToStep(3, { focusInvalid: true }); validateBilling(true); return; }
      if (res.kind === "rate_limited") { bookingRequestId = null; bookingBox("error", [t("sess.book_rate", "Trop de demandes envoyées depuis cette adresse e-mail. Réessayez plus tard ou appelez-nous au +32 2 318 86 59.")]); return; }
      if (res.kind === "busy") { bookingRequestId = null; bookingBox("error", [t("sess.book_busy", "Beaucoup de réservations en même temps : réessayez dans quelques secondes. Rien n'a été réservé.")]); return; }
      if (res.kind === "not_configured") { submitRequest(order); return; }   /* feuille retirée : la demande part par e-mail */
      /* Coupure réseau : on ne sait pas si la feuille a enregistré — le même identifiant est gardé pour le nouvel essai. */
      bookingBox("error", [t("sess.book_error", "La réservation n'a pas pu être confirmée (problème de connexion). Réessayez : vous ne serez pas inscrit deux fois.")]);
    });
  }

  /* Carte « Dernière étape : le virement » (js/transfer.js) : montant, IBAN, communication structurée, QR code bancaire. */
  var shownTransfer = null;     // dernier virement affiché : redessiné au changement de langue (date + montant)
  function renderTransfer(host, pay) {
    host.innerHTML = window.WisyTransfer.cardHtml(pay, t, LOCALE_MAP[lang()] || CONFIG.locale);
  }
  function showTransfer(pay) {
    var host = document.getElementById("reg-transfer");
    if (!host || !pay || !window.WisyTransfer) return;
    shownTransfer = pay;
    renderTransfer(host, pay);
    host.hidden = false;
    if (!host.getAttribute("data-wired")) { window.WisyTransfer.wireCopy(host, t, announce); host.setAttribute("data-wired", "1"); }
    var title = host.querySelector(".wtr__title");
    if (title) { title.setAttribute("tabindex", "-1"); try { title.focus({ preventScroll: true }); } catch (e) { /* ancien navigateur */ } }
    /* Défiler jusqu'à la référence + la carte, SOUS l'en-tête et la barre des étapes, qui restent collés en haut. */
    var anchor = document.getElementById("reg-pay-message") || host, covered = 0;
    [".site-header", ".reg-stepper-wrap"].forEach(function (sel) {
      var el = document.querySelector(sel);
      /* bas de l'élément UNE FOIS collé (top CSS + hauteur), quelle que soit la position actuelle de la page */
      if (el && el.offsetParent !== null) covered = Math.max(covered, (parseFloat(getComputedStyle(el).top) || 0) + el.getBoundingClientRect().height);
    });
    var y = anchor.getBoundingClientRect().top + window.scrollY - covered - 16;
    try { window.scrollTo({ top: Math.max(0, y), behavior: prefersReduce ? "auto" : "smooth" }); } catch (e) { window.scrollTo(0, Math.max(0, y)); }
    track("registration_transfer_shown", { amount: pay.amountCents / 100 });
  }

  /* Conversion comptée quand la réservation (ou la demande) est BIEN transmise — il n'y a plus d'étape de paiement. */
  function trackComplete(order) {
    Object.keys(COMPLETE_EVENT).forEach(function (pid) {
      if (order.items.some(function (it) { return it.id === pid; })) track(COMPLETE_EVENT[pid], { session: order.items.some(function (it) { return it.id === pid && it.sessionId; }) });
    });
  }

  function handlePayClick() {
    var res = initializePayment();
    if (res.status !== "ready") {
      /* Sans prestataire : AUCUNE simulation de paiement. Feuille branchée → réservation ; sinon demande par e-mail. */
      if (bookingMode()) submitBooking(res.order); else submitRequest(res.order);
      return;
    }
    /* Inaccessible : le paiement en ligne est supprimé (PaymentProvider.isReady() est toujours faux). */
  }

  /* ======================================================================
     14. Rendu global + annonces
     ====================================================================== */
  function announce(msg) {
    var live = document.getElementById("reg-live");
    if (live) { live.textContent = ""; setTimeout(function () { live.textContent = msg; }, 30); }
  }
  function renderAll() {
    renderFilters();
    renderCatalogue();
    renderSummary();
    renderStepper();
    updateBarAndCtas();
    if (state.step === 2) renderParticipants();
    if (state.step === 4) renderFinalSummary();
  }

  /* Après une modification du panier : re-rendu ciblé + annonce */
  function afterCartChange(msg) {
    /* Met à jour les modules concernés sans reconstruire toute la grille
       si possible ; sinon re-render complet du catalogue. */
    renderCatalogue();
    renderSummary();
    updateBarAndCtas();
    renderStepper();
    if (state.step === 2) renderParticipants();
    if (state.step === 4) renderFinalSummary();
    if (msg) announce(msg);
  }

  /* ======================================================================
     15. ÉVÉNEMENTS (délégation)
     ====================================================================== */
  function onClick(e) {
    var el;

    if ((el = e.target.closest("[data-add]"))) {
      var id = el.getAttribute("data-add");
      addTraining(id, 1);
      trackStart(id, "catalogue");
      var tr = DATA.getTraining(id);
      afterCartChange(t("reg.a11y_added", "Formation ajoutée :") + " " + loc(tr.name) + ". " + t("reg.a11y_total", "Total") + " : " + grandTotalLabel(computeTotals()));
      return;
    }
    if ((el = e.target.closest("[data-remove-session]"))) {
      delete state.sessions[el.getAttribute("data-remove-session")];
      save();
      renderSummary();
      if (state.step === 2) renderParticipants();
      if (state.step === 4) renderFinalSummary();
      announce(t("reg.a11y_session_removed", "Session retirée."));
      return;
    }
    if ((el = e.target.closest("[data-remove]"))) {
      var rid = el.getAttribute("data-remove");
      var rtr = DATA.getTraining(rid);
      /* petite animation de sortie sur la ligne du récap si présente */
      var line = document.querySelector('.reg-line[data-line="' + rid + '"]');
      removeTraining(rid);
      afterCartChange(t("reg.a11y_removed", "Formation retirée :") + " " + (rtr ? loc(rtr.name) : ""));
      return;
    }
    if ((el = e.target.closest("[data-qty]"))) {
      var qid = el.getAttribute("data-id");
      var dir = el.getAttribute("data-qty");
      var cur = state.trainings[qid] || 1;
      updateQuantity(qid, dir === "inc" ? cur + 1 : cur - 1);
      afterCartChange(t("reg.a11y_qty", "Quantité mise à jour :") + " " + (state.trainings[qid] || 0) + " " + participantsWord(state.trainings[qid] || 0));
      flashTotals();
      return;
    }
    if ((el = e.target.closest("[data-filter]"))) {
      activeFilter = el.getAttribute("data-filter");
      renderFilters();
      renderCatalogue();
      return;
    }
    if ((el = e.target.closest("[data-goto]"))) {
      var g = parseInt(el.getAttribute("data-goto"), 10);
      if (g > state.step && !validateStep(state.step, true)) return;
      goToStep(g);
      return;
    }
    if (e.target.closest("[data-advance]")) {
      if (!validateStep(state.step, true)) { if (state.step === 3) closeSheet(); return; }
      goToStep(state.step + 1);
      closeSheet();
      return;
    }
    if (e.target.closest("[data-back]")) { goToStep(state.step - 1); return; }
    if (e.target.closest("[data-open-sheet]")) { openSheet(); return; }
    if (e.target.closest("[data-close-sheet]") || e.target.classList.contains("reg-sheet-scrim")) { closeSheet(); return; }
    if (e.target.closest("[data-pay]")) { handlePayClick(); return; }
    if (e.target.closest("[data-restart]")) { clearRegistration(); return; }
    if ((el = e.target.closest("[data-dismiss-restore]"))) {
      bannerDismissed = true;
      updateRestoredBanner();
      return;
    }
  }

  function flashTotals() {
    if (prefersReduce) return;
    document.querySelectorAll("[data-grandtotal],[data-bar-total]").forEach(function (n) {
      n.classList.remove("reg-total-flash"); void n.offsetWidth; n.classList.add("reg-total-flash");
    });
  }

  /* Saisie dans les formulaires (participants + facturation) */
  function onInput(e) {
    var el = e.target;
    if (el.hasAttribute("data-p-training")) {
      var pid = el.getAttribute("data-p-training");
      var idx = parseInt(el.getAttribute("data-p-index"), 10);
      var f = el.getAttribute("data-p-field");
      syncParticipants(pid);
      if (!state.participants[pid][idx]) state.participants[pid][idx] = { firstName: "", lastName: "", email: "" };
      state.participants[pid][idx][f] = el.value;
      save();
      return;
    }
    if (el.id === "reg-search") { searchQuery = el.value; renderCatalogue(); return; }
    /* Facturation / responsable */
    var map = {
      "reg-cust-firstname": ["customer", "firstName"], "reg-cust-lastname": ["customer", "lastName"],
      "reg-cust-email": ["customer", "email"], "reg-cust-phone": ["customer", "phone"]
    };
    if (map[el.id]) {
      var pth = map[el.id];
      state[pth[0]][pth[1]] = el.value;
      save();
      /* Retire l'erreur dès que le champ redevient valide */
      var val = String(el.value).trim();
      var ok = val && (el.type !== "email" || isEmail(val));
      if (ok) setFieldError(el.id, false, true);
    }
  }
  function onChange(e) {
    var el = e.target;
    if (el.hasAttribute("data-later")) {
      var id = el.getAttribute("data-later");
      state.participantsLater[id] = el.checked;
      save();
      var block = document.querySelector('[data-part-block="' + id + '"] .reg-participants-fields');
      if (block) block.hidden = el.checked;
      return;
    }
    if (el.id === "reg-consent") { state.consent = el.checked; save(); return; }
    if (el.hasAttribute("data-session-select")) {
      var sid = el.getAttribute("data-session-select"), v = el.value, where = el.closest("#reg-sheet-body") ? "#reg-sheet-body" : "#reg-summary";
      if (v && SESSION_ID_RE.test(v) && findSession(v)) state.sessions[sid] = v; else delete state.sessions[sid];
      sessionNote = null;
      save();
      renderSessionNote();
      renderSummary();
      updateBarAndCtas();
      if (state.step === 2) renderParticipants();
      var again = document.querySelector(where + ' [data-session-select="' + sid + '"]');
      if (again) again.focus();
      var chosen = sessionOf(sid);
      announce(chosen ? t("sess.a11y_picked", "Session choisie : {date}.").replace("{date}", sessionText(chosen)) : t("sess.a11y_unpicked", "Date à convenir."));
      return;
    }
  }

  /* Bottom sheet */
  function openSheet() {
    var sheet = document.getElementById("reg-sheet");
    var scrim = document.getElementById("reg-sheet-scrim");
    var trigger = document.getElementById("reg-mobilebar");
    if (!sheet) return;
    renderSummary();
    sheet.classList.add("is-open");
    if (scrim) scrim.classList.add("is-open");
    sheet.setAttribute("aria-hidden", "false");
    sheet.removeAttribute("inert");                     // ouvert : redevient atteignable au clavier et au lecteur d'écran
    if (trigger) trigger.setAttribute("aria-expanded", "true");
    document.body.style.overflow = "hidden";
    var close = sheet.querySelector("[data-close-sheet]");
    if (close) close.focus();
  }
  function closeSheet() {
    var sheet = document.getElementById("reg-sheet");
    var scrim = document.getElementById("reg-sheet-scrim");
    var trigger = document.getElementById("reg-mobilebar");
    if (!sheet || !sheet.classList.contains("is-open")) return;
    sheet.classList.remove("is-open");
    if (scrim) scrim.classList.remove("is-open");
    sheet.setAttribute("aria-hidden", "true");
    sheet.setAttribute("inert", "");                    // fermé : hors focus clavier (le panneau reste hors écran)
    if (trigger) trigger.setAttribute("aria-expanded", "false");
    document.body.style.overflow = "";
  }

  /* Effet 2.5D — activé uniquement pointeur fin + hover, hors reduced-motion */
  function setupTilt() {
    var fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (!fine || prefersReduce) return;
    document.body.classList.add("reg-tilt-ok");
    document.addEventListener("pointermove", function (e) {
      var card = e.target.closest(".reg-module");
      if (!card) return;
      var r = card.getBoundingClientRect();
      var px = (e.clientX - r.left) / r.width - 0.5;
      var py = (e.clientY - r.top) / r.height - 0.5;
      var MAX = 1.5; /* degrés — limite volontairement très faible */
      card.style.setProperty("--reg-ry", (px * MAX).toFixed(2) + "deg");
      card.style.setProperty("--reg-rx", (-py * MAX).toFixed(2) + "deg");
    });
    document.addEventListener("pointerleave", function (e) {
      var card = e.target && e.target.closest && e.target.closest(".reg-module");
      if (card) { card.style.removeProperty("--reg-rx"); card.style.removeProperty("--reg-ry"); }
    }, true);
  }

  /* ======================================================================
     16. Utilitaires HTML sûrs
     ====================================================================== */
  function escapeHtml(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function escapeAttr(s) { return escapeHtml(s); }

  /* ======================================================================
     17. INITIALISATION
     ====================================================================== */
  /* Lien profond `inscription.html?formation=<id>[&qty=<n>]` : la formation choisie est présélectionnée (1 participant, ou `qty`
     participants : entier de 1 à 99, borné). Sans effet si elle l'est déjà (inscription restaurée : la ligne existante et sa
     quantité sont conservées — jamais de doublon) ou si l'identifiant est inconnu. */
  function preselectFromUrl() {
    var wanted, sess, qty;
    try { var qs = new URLSearchParams(location.search); wanted = qs.get("formation"); sess = qs.get("session"); qty = qs.get("qty"); } catch (e) { return; }
    var id = wanted && DATA.resolveTrainingId ? DATA.resolveTrainingId(wanted) : null;
    if (!id) return;
    /* `session` : simple identifiant, VÉRIFIÉ ensuite auprès de WisySessions (initSessions) — jamais une date. */
    if (sess && SESSION_ID_RE.test(sess)) pendingSession = { trainingId: id, sessionId: sess };
    trackStart(id, "link");
    if (state.trainings[id]) return;
    state.trainings[id] = clampQty(qty && /^\d{1,2}$/.test(qty) ? qty : 1);
    syncParticipants(id);
    save();
  }

  function init() {
    load();
    preselectFromUrl();
    initSessions();
    /* Bannière « inscription restaurée » (affichée seulement à l'étape 1) */
    if (restored) {
      updateRestoredBanner();
      announce(t("reg.a11y_restored", "Votre inscription précédente a été restaurée."));
    }
    renderAll();
    applyStep4Mode(bookingMode() ? "booking" : "request");
    goToStep(state.step, { noFocus: true, noScroll: true });
    setupTilt();

    document.addEventListener("click", onClick);
    document.addEventListener("input", onInput);
    document.addEventListener("change", onChange);
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closeSheet();
    });
    var payBtn = document.getElementById("reg-pay-btn");
    if (payBtn) payBtn.setAttribute("data-pay", "1");

    /* Re-rendu complet au changement de langue (libellés + montants) */
    document.addEventListener("i18n:changed", function () {
      renderSessionNote();
      renderAll();
      if (state.step === 3) fillBillingInputs();
      var tr = document.getElementById("reg-transfer");
      if (tr && shownTransfer && !tr.hidden && window.WisyTransfer) renderTransfer(tr, shownTransfer);
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
