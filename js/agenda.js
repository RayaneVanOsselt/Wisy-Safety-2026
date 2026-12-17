/* =========================================================================
   WISY SAFETY — Page Agenda · comportements de page (agenda.html)
   -------------------------------------------------------------------------
   Petit script « colle » (le calendrier des sessions vit dans js/sessions-ui.js ;
   en-tête, révélations au scroll et compteurs sont dans le script commun de la page).

     • --ag-hh : hauteur réelle de l'en-tête collant → scroll-margin-top des ancres,
       pour qu'un saut vers #agenda n'arrive jamais sous l'en-tête ;
     • [data-ag-jump] : défilement doux vers l'ancre PUIS focus sur son titre
       (les lecteurs d'écran et le clavier arrivent au bon endroit) ;
     • [data-ag-assistant] : ouvre l'Assistant Wisy (repli : page Contact si indisponible) ;
     • [data-ag-sessions] : liste des sessions PUBLIÉES (js/sessions.js, source unique des dates) — filtre par
       formation, places (« 9 places disponibles sur 10 » quand la feuille de réservation les a calculées, sinon la
       capacité), inscription à UNE session (?formation=…&session=…), état vide honnête ; rafraîchie à chaque
       « wisy:sessions » (places relues toutes les 45 s). Aucune date n'est écrite dans la page.
     • agenda.html?formation=<id>#sessions-a-venir : PORTE D'ENTRÉE des inscriptions (décision du 07/12/2026) — les boutons
       « S'inscrire » du site arrivent ici, filtrés sur la formation de la page. Identifiant retenu seulement s'il désigne
       une formation du registre (js/site-content.js) ; sans date ouverte pour elle, un message honnête propose une
       demande d'inscription (inscription.html?formation=<id>, « date à convenir »).
   ========================================================================= */
(function () {
  "use strict";

  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* Hauteur de l'en-tête collant EN COURS DE DÉFILEMENT (barre utilitaire repliée, recherche incluse),
     pour que l'ancre atterrisse juste sous lui — pas 50 px trop bas une fois la barre repliée. */
  var header = document.querySelector(".site-header");
  function setHeaderHeight() {
    if (!header) return;
    var util = header.querySelector(".util-bar");
    var h = header.getBoundingClientRect().height - (util && !header.classList.contains("is-scrolled") ? util.getBoundingClientRect().height : 0);
    document.documentElement.style.setProperty("--ag-hh", Math.round(h + 12) + "px");
  }
  setHeaderHeight();
  if (header && "ResizeObserver" in window) new ResizeObserver(setHeaderHeight).observe(header);
  else window.addEventListener("resize", setHeaderHeight, { passive: true });

  /* Sauts d'ancre accessibles */
  document.addEventListener("click", function (e) {
    var a = e.target.closest ? e.target.closest("a[data-ag-jump]") : null;
    if (!a) return;
    var id = (a.getAttribute("href") || "").replace(/^#/, "");
    var target = id && document.getElementById(id);
    if (!target) return;
    e.preventDefault();
    target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    var focusable = target.querySelector("[data-ag-focus]") || target;
    if (!focusable.hasAttribute("tabindex")) focusable.setAttribute("tabindex", "-1");
    try { focusable.focus({ preventScroll: true }); } catch (err) { /* silencieux */ }
    if (history.replaceState) history.replaceState(null, "", "#" + id);
  });

  /* ------------------------------------------------------------------ sessions publiées */
  var Sessions = window.WisySessions, Site = window.WisySite;
  var box = document.querySelector("[data-ag-sessions]");
  if (box && Sessions) {
    var elFilters = box.querySelector("[data-ag-sess-filters]"), elLoading = box.querySelector("[data-ag-sess-loading]"),
      elList = box.querySelector("[data-ag-sess-list]"), elEmpty = box.querySelector("[data-ag-sess-empty]"),
      elNote = box.querySelector("[data-ag-sess-note]");
    var filter = "all", ready = false, requested = null;

    var lang = function () { return (window.WisyI18N && WisyI18N.current && WisyI18N.current()) || document.documentElement.getAttribute("lang") || "fr"; };
    var t = function (key, fb) { var v = window.WisyI18N && WisyI18N.get ? WisyI18N.get(lang(), key) : null; return v == null || v === "" ? fb : v; };
    var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
    var formationOf = function (id) { return Site && Site.formation ? Site.formation(id) : null; };
    var titleOf = function (id) { var f = formationOf(id); return f ? t(f.fullTitleKey || f.titleKey, f.fullTitle || f.title) : id; };
    /* Prix publié de la formation (registre js/trainings-data.js, BA4 comprise), TOUJOURS TVA comprise : « 300 € TVAC / personne »,
       « … TVAC / jour de formation » pour un tarif journalier. Depuis le 17/12/2026, seules la VCA Base et les Nacelles ont un
       prix publié. Formation sans tarif publié (sur devis, ou dont la TVA ne serait pas comprise) → rien :
       jamais de montant deviné, jamais de montant hors TVA (décision du 10/12/2026). */
    var priceHtml = function (f) {
      var T = window.WisyTrainings, o = f && T && T.priceOf ? T.priceOf(f.id) : null, p = o && o.price;
      if (!p || p.vatIncluded !== true || !T.formatAmount) return "";
      var unit = o.unit === "day" ? t("price.unit_day", "/ jour de formation") : t("search.per_person", "/ personne");
      /* Montant au format de la langue (« €300 » en anglais) via js/prices.js s'il est chargé ; sinon format du registre. */
      var P = window.WisyPrices, I = window.WisyI18N, amount = P ? P.amount(p.amountCents, I && I.current ? I.current() : "fr") : T.formatAmount(p);
      return '<p class="ag-sess-card__price"><b>' + esc(amount) + "</b> " + esc(t("price.vat_incl", "TVAC")) + ' <span>' + esc(unit) + "</span></p>";
    };

    /* Formation demandée par l'adresse (?formation=…) : simple identifiant, jamais affiché tel quel ; ignoré s'il ne
       désigne pas une formation du registre. Elle devient le filtre de départ. */
    try {
      var asked = new URLSearchParams(location.search).get("formation");
      if (asked && /^[a-z0-9-]{1,40}$/.test(asked) && formationOf(asked)) { requested = asked; filter = asked; }
    } catch (e) { /* navigateur sans URLSearchParams : liste complète */ }

    /* Aucune date ouverte à l'inscription pour la formation demandée : on le dit, et on propose une demande. */
    var renderNote = function (all) {
      if (!elNote) return;
      var open = requested && all.some(function (s) { return s.training === requested && Sessions.isBookable(s); });
      if (!requested || open) { elNote.hidden = true; return; }
      elNote.querySelector("[data-ag-sess-note-text]").textContent =
        t("ag.sess_none_for", "Aucune date n'est ouverte à l'inscription pour « {training} » pour le moment.").replace("{training}", titleOf(requested));
      elNote.querySelector("[data-ag-sess-note-link]").setAttribute("href", "inscription.html?formation=" + encodeURIComponent(requested));
      elNote.hidden = false;
    };

    var render = function () {
      if (!ready) return;
      var all = Sessions.upcoming(Sessions.peek());
      elLoading.hidden = true;
      renderNote(all);
      if (!all.length) { elList.hidden = true; elFilters.hidden = true; elEmpty.hidden = false; return; }
      elEmpty.hidden = true;

      /* Filtres : une puce par formation qui a au moins une session (affichés s'il y en a plusieurs) */
      var ids = []; all.forEach(function (s) { if (ids.indexOf(s.training) < 0) ids.push(s.training); });
      if (ids.indexOf(filter) < 0) filter = "all";
      if (ids.length > 1) {
        elFilters.innerHTML = ["all"].concat(ids).map(function (id) {
          return '<button type="button" class="ag-chipbtn" data-ag-filter="' + esc(id) + '" aria-pressed="' + (id === filter) + '">' +
            esc(id === "all" ? t("ag.sess_filter_all", "Toutes les formations") : titleOf(id)) + "</button>";
        }).join("");
        elFilters.hidden = false;
      } else elFilters.hidden = true;

      elList.innerHTML = all.filter(function (s) { return filter === "all" || s.training === filter; }).map(function (s) {
        var f = formationOf(s.training), fmt = Sessions.format(s, lang());
        var full = !Sessions.isBookable(s);   // complète, inscriptions clôturées ou annulée : plus de bouton d'inscription
        var place = s.location || (f && f.venue === "centre" ? t("ag.sess_place_default", "Wisy Safety, Anderlecht") : "");
        var meta = [fmt.time, fmt.language, place].filter(Boolean);
        var UI = window.WisySessionsUI;
        var days = UI && UI.daysText ? UI.daysText(fmt) : "";   // formation sur plusieurs jours (ex. CP3) : chaque jour
        var seats = UI ? UI.seatsText(Sessions, s, t) : (full ? t("search.session_full", "Complet") : (s.seatsLeft != null ? t("search.session_seats", "Places disponibles : {n}").replace("{n}", s.seatsLeft) : ""));
        var action = full
          ? '<a class="ag-link" href="contact.html">' + esc(t("ag.enda_a2", "Nous contacter")) + "</a>"
          : '<a class="btn btn--outline ag-sess__cta" href="' + esc(Sessions.signupUrl(s, s.training)) + '">' + esc(t("ag.sess_signup", "S'inscrire à cette session")) + "</a>";
        return '<li class="ag-sess-card' + (full ? " is-full" : "") + '">' +
          '<span class="ag-sess-card__date" aria-hidden="true"><b>' + esc(fmt.day) + "</b><span>" + esc(fmt.month) + "</span></span>" +
          '<div class="ag-sess-card__body">' +
            '<h3 class="ag-sess-card__title">' + esc(titleOf(s.training)) + "</h3>" +
            '<p class="ag-sess-card__when"><time datetime="' + esc(s.date) + '">' + esc(fmt.dateLong) + "</time></p>" +
            (days ? '<p class="ag-sess-card__meta">' + esc(days) + "</p>" : "") +
            (meta.length ? '<p class="ag-sess-card__meta">' + meta.map(esc).join(" · ") + "</p>" : "") +
            (seats ? '<p class="ag-sess-card__seats' + (full ? " is-full" : "") + '">' + esc(seats) + "</p>" : "") +
            priceHtml(f) +
          "</div>" +
          '<div class="ag-sess-card__actions">' + action +
            (f ? '<a class="ag-link ag-sess-card__more" href="' + esc(f.url) + '">' + esc(t("ag.sess_view", "Voir la formation")) + "</a>" : "") +
          "</div></li>";
      }).join("");
      elList.hidden = false;
    };

    box.addEventListener("click", function (e) {
      var b = e.target.closest ? e.target.closest("[data-ag-filter]") : null;
      if (!b) return;
      filter = b.getAttribute("data-ag-filter");
      render();
      var again = elFilters.querySelector('[data-ag-filter="' + filter + '"]'); if (again) again.focus();
    });
    /* Arrivée par un bouton « S'inscrire » (…#sessions-a-venir) : le navigateur saute à l'ancre AVANT que le calendrier et
       la liste soient remplis, puis la page grandit au-dessus — la liste finit sous l'en-tête. Une fois la liste affichée,
       on réaligne la section (scroll-margin-top = en-tête collant), sauf si le visiteur a déjà fait défiler la page. */
    var moved = false;
    ["wheel", "touchstart", "keydown", "mousedown"].forEach(function (ev) { window.addEventListener(ev, function () { moved = true; }, { once: true, passive: true }); });
    var align = function () {
      if (moved || location.hash !== "#" + box.id) return;
      var root = document.documentElement, was = root.style.scrollBehavior;
      var y = box.getBoundingClientRect().top + window.pageYOffset - (parseFloat(getComputedStyle(box).scrollMarginTop) || 0);
      root.style.scrollBehavior = "auto";            // saut direct (le défilement doux du site suivrait une cible qui bouge)
      window.scrollTo(0, Math.max(0, Math.round(y)));
      root.style.scrollBehavior = was;
    };

    document.addEventListener("i18n:changed", render);
    document.addEventListener("wisy:sessions", render);
    Sessions.load().then(function () {
      ready = true; render();
      requestAnimationFrame(align);
      setTimeout(align, 700);                         // après le repli de l'en-tête collant (« is-scrolled »)
      if (document.readyState !== "complete") window.addEventListener("load", function () { requestAnimationFrame(align); }, { once: true });
      if (Sessions.startLive) Sessions.startLive();
    });
  }

  /* Assistant Wisy */
  document.addEventListener("click", function (e) {
    var b = e.target.closest ? e.target.closest("[data-ag-assistant]") : null;
    if (!b) return;
    e.preventDefault();
    var c = window.WisyAssistant && window.WisyAssistant.controller;
    if (c && c.open) c.open();
    else window.location.href = "contact.html";                 // assistant indisponible : jamais d'impasse
  });
})();
